import type {Pool} from 'pg';
import type {Database} from '../../src/servidor/infraestructura/persistencia/database';
import type {Actor,ConsultaPagina} from '../../src/compartido/contratos/tipos';
import {PgReservaRepository} from '../../src/servidor/modulos/reservas/infraestructura/pg-reserva-repository';
import {PgAlquilerRepository} from '../../src/servidor/modulos/alquileres/infraestructura/pg-alquiler-repository';

/** Diagnóstico local: genera el SQL mediante los repositorios de aplicación. */
export async function planesAplicacion(pool:Pool,clienteId:string){
  const raw=pool.options.connectionString;
  if(!raw||!['localhost','127.0.0.1','[::1]'].includes(new URL(raw).hostname))throw new Error('Planes restringidos a una base sintética local.');
  const consultas:{nombre:string;sql:string;args:unknown[]}[]=[];
  let nombre='';
  // Captura el SQL completo sin duplicarlo ni ejecutar la lectura de negocio.
  const captura={query:async(sql:string,args:unknown[]=[])=>{consultas.push({nombre,sql,args});return {rows:[]};}} as unknown as Database;
  const reservas=new PgReservaRepository(captura),alquileres=new PgAlquilerRepository(captura);
  for(const role of ['CLIENTE','ADMIN'] as const){
    const actor:Actor={id:clienteId,role};
    for(const [recurso,repo] of [['reservas',reservas],['alquileres',alquileres]] as const){
      const paginas:{nombre:string;q:ConsultaPagina}[]=[{nombre:'primera',q:{limit:25}}];
      if(recurso==='reservas')paginas.push({nombre:'proximas',q:{limit:25,estado:'ACTIVAS',orden:'proximas',desde:'2025-01-01'}});
      for(const pagina of paginas){nombre=`${recurso}-${role.toLowerCase()}-${pagina.nombre}`;await repo.pagina(actor,pagina.q);}
    }
  }
  const client=await pool.connect();
  try{
    await client.query('BEGIN READ ONLY');
    await client.query("SET LOCAL statement_timeout='15s'");
    const resultados=[];
    for(const consulta of consultas){
      const result=await client.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+consulta.sql,consulta.args);
      const plan=result.rows[0]['QUERY PLAN'];
      resultados.push({nombre:consulta.nombre,sql:consulta.sql,parametros:consulta.args,plan,
        resumen:{planificacionMs:plan[0]['Planning Time'],ejecucionMs:plan[0]['Execution Time'],filas:plan[0].Plan['Actual Rows'],bloquesHit:plan[0].Plan['Shared Hit Blocks'],bloquesLeidos:plan[0].Plan['Shared Read Blocks']}});
    }
    return {fecha:new Date().toISOString(),consultas:resultados,limites:[
      'Dataset sintético histórico; próximas puede devolver cero filas. No mide contención ni mezcla con compromisos futuros.',
      'Una muestra por consulta, en orden fijo y caché compartida; no demuestra una mejora causal ni capacidad del hosting.',
      'EXPLAIN ANALYZE ejecuta lecturas reales dentro de una transacción READ ONLY.'
    ]};
  }finally{try{await client.query('ROLLBACK');}finally{client.release();}}
}
