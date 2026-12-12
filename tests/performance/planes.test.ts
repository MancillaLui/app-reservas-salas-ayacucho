import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpus,totalmem} from 'node:os';
import {Database} from '../../src/servidor/infraestructura/persistencia/database';
import {esquemaPruebas} from '../integration/esquema';
import {exigirBasePruebas} from '../../scripts/validacion/entorno-seguro';
import {dataset,idSintetico} from '../../scripts/carga/dataset';
import {planesAplicacion} from '../../scripts/carga/planes';
import {Pool} from 'pg';
import {PgReservaRepository} from '../../src/servidor/modulos/reservas/infraestructura/pg-reserva-repository';
import {PgAlquilerRepository} from '../../src/servidor/modulos/alquileres/infraestructura/pg-alquiler-repository';

test('rechaza una conexión remota antes de abrir clientes',async()=>{
  const pool=new Pool({connectionString:'postgresql://example.com/no_usar'});
  try{
    await expect(planesAplicacion(pool,idSintetico(30000000,1))).rejects.toThrow('base sintética local');
    expect(pool.totalCount).toBe(0);
  }finally{await pool.end();}
});

test('registra planes reales de listados en un dataset grande sin modificar sus registros',async()=>{
  const db=new Database(exigirBasePruebas(), 'disable');
  try{
    await esquemaPruebas(db,'202612060001_operacion.sql');
    const counts=await dataset(db.pool);
    const actor={id:idSintetico(30000000,1),role:'ADMIN' as const};
    const reservas=new PgReservaRepository(db),alquileres=new PgAlquilerRepository(db);
    const paginas=async()=>{
      const r=await reservas.pagina(actor,{limit:25}),a=await alquileres.pagina(actor,{limit:25});
      return {reservas:r,alquileres:a,
        segundaReservas:await reservas.pagina(actor,{limit:25,cursor:r.nextCursor!}),
        segundaAlquileres:await alquileres.pagina(actor,{limit:25,cursor:a.nextCursor!})};
    };
    const paginasAntes=await paginas();
    await planesAplicacion(db.pool,actor.id); // Calentamiento para ambas fases.
    const antes=await planesAplicacion(db.pool,actor.id);
    await esquemaPruebas(db);
    await db.query('ANALYZE reservas');await db.query('ANALYZE alquileres');
    // La migración añade una marca opcional, sin atribuir ausencias a reservas históricas.
    const conMarcaVacia=(pagina:typeof paginasAntes.reservas)=>({
      ...pagina,items:pagina.items.map(r=>({...r,inasistencia_en:null}))
    });
    expect(await paginas()).toEqual({
      ...paginasAntes,
      reservas:conMarcaVacia(paginasAntes.reservas),
      segundaReservas:conMarcaVacia(paginasAntes.segundaReservas)
    });
    expect(new Set([...paginasAntes.reservas.items,...paginasAntes.segundaReservas.items].map(x=>x.id)).size).toBe(50);
    expect(new Set([...paginasAntes.alquileres.items,...paginasAntes.segundaAlquileres.items].map(x=>x.id)).size).toBe(50);
    await planesAplicacion(db.pool,actor.id);
    const planes=await planesAplicacion(db.pool,idSintetico(30000000,1));
    expect(planes.consultas).toHaveLength(6);
    for(const consulta of planes.consultas){expect(consulta.plan[0].Plan).toBeDefined();expect(consulta.resumen.ejecucionMs).toBeGreaterThanOrEqual(0);}
    expect((await db.query('SELECT count(*)::int AS n FROM reservas')).rows[0].n).toBe(100000);
    expect((await db.query('SELECT count(*)::int AS n FROM alquileres')).rows[0].n).toBe(10000);
    await mkdir('test-results/planes',{recursive:true});
    await writeFile('test-results/planes/resumen.json',JSON.stringify({
      sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
      arbol:execFileSync('git',['status','--short'],{encoding:'utf8'}),
      lockfileSha256:createHash('sha256').update(await readFile('package-lock.json')).digest('hex'),
      fuentes:Object.fromEntries(await Promise.all([
        'scripts/carga/planes.ts','src/servidor/infraestructura/persistencia/paginacion.ts',
        'src/servidor/modulos/reservas/infraestructura/pg-reserva-repository.ts',
        'src/servidor/modulos/alquileres/infraestructura/pg-alquiler-repository.ts',
        'supabase/migrations/20261211022604_optimizar_listados_admin.sql'
      ].map(async file=>[file,createHash('sha256').update(await readFile(file)).digest('hex')]))),
      node:process.version,cpu:cpus()[0]?.model,hilos:cpus().length,memoria:totalmem(),dataset:counts,...planes,
      comparacion:{antes,despues:planes,limite:'Mismo dataset y proceso; índices añadidos entre fases, calentamiento previo en ambas. Una muestra por consulta; no es una prueba estadística ni de carga.'}
    },null,2));
  }finally{await db.pool.end();}
},120000);
