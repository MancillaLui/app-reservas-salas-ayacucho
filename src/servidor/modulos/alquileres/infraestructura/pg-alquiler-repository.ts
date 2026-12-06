import {consultarPagina} from '../../../infraestructura/persistencia/paginacion';
import type {ConsultaPagina} from '../../../../compartido/contratos/tipos';
import {bloquearRecursos,bloquearAlquiler} from '../../../infraestructura/persistencia/bloqueos';
import {randomUUID} from 'node:crypto';
import type {PoolClient} from 'pg';
import type {Database} from '../../../infraestructura/persistencia/database';
import {ocupado,expirar} from '../../../infraestructura/persistencia/ocupacion';
import {exigir} from '../../../../compartido/dominio/errores';
import type {Actor,Alquiler,Recurso,AccionAlquiler} from '../../../../compartido/contratos/tipos';
import type {AlquilerRepository,SolicitudAlquiler} from '../dominio/puertos';
import {validarSolicitud,validarAccion,verAlquiler} from '../dominio/reglas';
const seleccion=`SELECT a.*,(a.estado='ENTREGADO' AND a.devolucion<=now()) AS atrasado,
 (a.estado='APROBADO' AND EXISTS(SELECT 1 FROM alquiler_items propios JOIN alquiler_items otros ON otros.equipo_id=propios.equipo_id JOIN alquileres pendiente ON pendiente.id=otros.alquiler_id WHERE propios.alquiler_id=a.id AND pendiente.estado='ENTREGADO' AND pendiente.devolucion<=now())) AS riesgo_devolucion,
 coalesce((SELECT jsonb_agg(jsonb_build_object('equipo_id',i.equipo_id,'nombre',e.nombre,'cantidad',i.cantidad,'precio_evento_centimos',i.precio_evento_centimos) ORDER BY e.nombre) FROM alquiler_items i JOIN equipos e ON e.id=i.equipo_id WHERE i.alquiler_id=a.id),'[]') AS items,
 coalesce((SELECT jsonb_agg(to_jsonb(h)-'alquiler_id' ORDER BY h.creada_en,h.id) FROM alquiler_historial h WHERE h.alquiler_id=a.id),'[]') AS historial FROM alquileres a`;
const normalizar=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
async function leer(c:PoolClient,id:string){const r=await c.query<Alquiler>(seleccion+' WHERE a.id=$1',[id]);exigir(r.rowCount,404,'ALQUILER_NO_ENCONTRADO','Alquiler no encontrado.');return normalizar(r.rows[0]);}
export class PgAlquilerRepository implements AlquilerRepository {
 constructor(private readonly db:Database){}
 async instrumentos(){return (await this.db.query<Recurso>('SELECT * FROM equipos WHERE activo AND alquiler_habilitado AND precio_evento_centimos>0 ORDER BY nombre')).rows;}
 async disponibilidad(inicio:string,fin:string){
  return (await this.db.query<{equipo_id:string;disponible:number}>(`WITH activas AS (
    SELECT equipo_id,inicio,fin,cantidad FROM ocupaciones_equipos WHERE inicio<$2 AND fin>$1
  ), puntos AS (
    SELECT id AS equipo_id,$1::timestamptz AS t FROM equipos WHERE activo AND alquiler_habilitado AND precio_evento_centimos>0
    UNION SELECT equipo_id,greatest(inicio,$1::timestamptz) FROM activas
  ), picos AS (
    SELECT p.equipo_id,max((SELECT coalesce(sum(a.cantidad),0) FROM activas a WHERE a.equipo_id=p.equipo_id AND a.inicio<=p.t AND a.fin>p.t)) AS n FROM puntos p GROUP BY p.equipo_id
  ) SELECT e.id AS equipo_id,greatest(0,e.stock-coalesce(p.n,0))::int AS disponible
    FROM equipos e LEFT JOIN picos p ON p.equipo_id=e.id WHERE e.activo AND e.alquiler_habilitado AND e.precio_evento_centimos>0 ORDER BY e.nombre`,[inicio,fin])).rows;
 }
 pagina(actor:Actor,q:ConsultaPagina){const resumen=seleccion.split(",\n coalesce((SELECT jsonb_agg(to_jsonb(h)")[0]+' FROM alquileres a';return consultarPagina<Alquiler>(this.db,resumen,'a','retiro',actor,q);}
 async listar(actor:Actor){return normalizar((await this.db.query<Alquiler>(seleccion+" WHERE ($1='ADMIN' OR a.cliente_id=$2) ORDER BY a.creada_en DESC,a.id",[actor.role,actor.id])).rows);}
 obtener(actor:Actor,id:string){return this.db.transaction(async c=>{const a=await leer(c,id);verAlquiler(actor,a);return a;});}
 crear(actor:Actor,input:SolicitudAlquiler){return this.db.transaction(async c=>{
  validarSolicitud(input);await bloquearRecursos(c,input.instrumentos.map(i=>'equipo:'+i.equipoId));const items=[];let total=0;
  for(const i of input.instrumentos){const e=(await c.query('SELECT * FROM equipos WHERE id=$1 AND activo AND alquiler_habilitado AND precio_evento_centimos>0',[i.equipoId])).rows[0];exigir(e,409,'INSTRUMENTO_NO_DISPONIBLE','Un instrumento no tiene alquiler habilitado.');exigir(i.cantidad<=e.stock,409,'STOCK_INSUFICIENTE','La cantidad solicitada supera el inventario.');items.push({...i,precio:e.precio_evento_centimos});total+=e.precio_evento_centimos*i.cantidad;}
  exigir(Number.isSafeInteger(total)&&total>0&&total<=2147483647,400,'IMPORTE_INVALIDO','El importe supera el límite permitido.');
  const id=randomUUID();await c.query('INSERT INTO alquileres(id,cliente_id,retiro,devolucion,total_centimos) VALUES($1,$2,$3,$4,$5)',[id,actor.id,input.retiro,input.devolucion,total]);
  for(const i of items)await c.query('INSERT INTO alquiler_items VALUES($1,$2,$3,$4)',[id,i.equipoId,i.cantidad,i.precio]);
  await this.historia(c,id,actor,'solicitar','Solicitud recibida; aún no garantiza disponibilidad.');return leer(c,id);
 });}
 private historia(c:PoolClient,id:string,actor:Actor,accion:string,observaciones:string){return c.query('INSERT INTO alquiler_historial(id,alquiler_id,actor_id,accion,observaciones) VALUES($1,$2,$3,$4,$5)',[randomUUID(),id,actor.id,accion,observaciones]);}
 actuar(actor:Actor,id:string,accion:AccionAlquiler,observaciones:string){return this.db.transaction(async c=>{
  await bloquearAlquiler(c,id);await expirar(c);const a=await leer(c,id),ahora=(await c.query('SELECT clock_timestamp() AS t')).rows[0].t.getTime();validarAccion(actor,a,accion,ahora);
  if(accion==='aprobar'||accion==='entregar'){
   const inicio=accion==='entregar'?new Date(Math.min(ahora,Date.parse(a.retiro))).toISOString():a.retiro;
   for(const i of a.items){const e=(await c.query('SELECT * FROM equipos WHERE id=$1',[i.equipo_id])).rows[0];exigir(e?.activo&&(accion==='entregar'||e.alquiler_habilitado),409,'INSTRUMENTO_NO_DISPONIBLE','Un instrumento ya no está habilitado.');const usados=await ocupado(c,i.equipo_id,inicio,a.devolucion,undefined,id);exigir(e.stock-usados>=i.cantidad,409,'STOCK_INSUFICIENTE','No hay unidades suficientes; revisa reservas y devoluciones pendientes.');}
  }
  const estados:Partial<Record<AccionAlquiler,string>>={aprobar:'APROBADO',rechazar:'RECHAZADO',entregar:'ENTREGADO',devolver:'DEVUELTO',cancelar:'CANCELADO'};
  if(estados[accion])await c.query('UPDATE alquileres SET estado=$2 WHERE id=$1',[id,estados[accion]]);
  if(accion==='pago')await c.query('UPDATE alquileres SET pago_registrado=true WHERE id=$1',[id]);
  if(accion==='cancelar'&&a.pago_registrado)await c.query('UPDATE alquileres SET reembolso_pendiente=true WHERE id=$1',[id]);
  if(accion==='reembolso')await c.query('UPDATE alquileres SET reembolso_pendiente=false WHERE id=$1',[id]);
  if(accion==='entregar')await c.query('UPDATE alquileres SET entregado_en=clock_timestamp() WHERE id=$1',[id]);
  if(accion==='devolver')await c.query('UPDATE alquileres SET devuelto_en=clock_timestamp() WHERE id=$1',[id]);
  await this.historia(c,id,actor,accion,observaciones);return leer(c,id);
 });}
}
