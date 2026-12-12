import {consultarPagina} from '../../../infraestructura/persistencia/paginacion';
import type {ConsultaPagina} from '../../../../compartido/contratos/tipos';
import {bloquearRecursos,bloquearReserva} from '../../../infraestructura/persistencia/bloqueos';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { Database } from '../../../infraestructura/persistencia/database';
import { exigir } from '../../../../compartido/dominio/errores';
import { expirar, ocupado } from '../../../infraestructura/persistencia/ocupacion';
import type { Actor, Reserva, EscenarioMensaje } from '../../../../compartido/contratos/tipos';
import { calcularTotal, puedeVer, validarCancelacion, validarPendiente, validarIntervalo, validarEquipos } from '../dominio/reglas';
import type { CrearReserva, ReservaRepository } from '../dominio/puertos';

import { exigirHorario, permiteCambios } from '../../../../compartido/dominio/ensayo';
export const normalizar = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export async function leerReserva(client: PoolClient, id: string): Promise<Reserva> {
  const { rows } = await client.query(`SELECT r.*,CASE WHEN r.estado='PENDIENTE' AND r.vence_en<=now() THEN 'EXPIRADA' ELSE r.estado END AS estado,s.nombre AS sala_nombre,
    coalesce((SELECT jsonb_agg(to_jsonb(h) - 'reserva_id' ORDER BY h.creada_en,h.id) FROM reserva_historial h WHERE h.reserva_id=r.id),'[]'::jsonb) AS historial,
    coalesce((SELECT jsonb_agg(jsonb_build_object('equipo_id',re.equipo_id,'cantidad',re.cantidad,'precio_centimos',re.precio_centimos,'nombre',e.nombre))
    FROM reserva_equipos re JOIN equipos e ON e.id=re.equipo_id WHERE re.reserva_id=r.id),'[]'::jsonb) AS equipos
    FROM reservas r JOIN salas s ON s.id=r.sala_id WHERE r.id=$1`, [id]);
  exigir(rows.length,404,'NO_ENCONTRADO','Reserva no encontrada.');
  return normalizar(rows[0]);
}
export class PgReservaRepository implements ReservaRepository {
  constructor(private readonly db: Database) {}
  async estadoPago(actor:Actor,id:string):Promise<import('../../../../compartido/contratos/tipos').EstadoPagoReserva>{
    const {rows}=await this.db.query<import('../../../../compartido/contratos/tipos').EstadoPagoReserva>(`SELECT to_jsonb(r)||jsonb_build_object('estado',CASE WHEN r.estado='PENDIENTE' AND r.vence_en<=now() THEN 'EXPIRADA' ELSE r.estado END,'sala_nombre',s.nombre) AS reserva,
      CASE WHEN p.id IS NULL THEN NULL WHEN p.origen='MANUAL' THEN jsonb_build_object('estado',p.estado,'origen',p.origen,'manual',to_jsonb(m)-'pago_id'-'revisado_por') ELSE jsonb_build_object('estado',p.estado) END AS pago,
      CASE WHEN n.id IS NULL THEN NULL ELSE jsonb_build_object('estado',n.estado) END AS comprobante
      FROM reservas r JOIN salas s ON s.id=r.sala_id LEFT JOIN pagos p ON p.reserva_id=r.id LEFT JOIN pagos_manuales m ON m.pago_id=p.id
      LEFT JOIN notificaciones n ON n.reserva_id=r.id AND n.tipo='CONFIRMACION' WHERE r.id=$1`,[id]);
    exigir(rows.length,404,'NO_ENCONTRADO','Reserva no encontrada.');puedeVer(actor,rows[0].reserva);return normalizar(rows[0]);
  }

  reprogramar(actor:Actor,id:string,input:import('../../../../compartido/contratos/tipos').Reprogramacion) {
    return this.db.transaction(async client=>{
      await bloquearReserva(client,id);
      await expirar(client);
      const r=await leerReserva(client,id);puedeVer(actor,r);
      const ahora=(await client.query('SELECT clock_timestamp() AS ahora')).rows[0].ahora.getTime();
      exigir(r.tipo==='RESERVA'&&r.estado==='CONFIRMADA',409,'NO_REPROGRAMABLE','Solo pueden reprogramarse reservas confirmadas.');
      exigir(Date.parse(r.inicio)>ahora,409,'ENSAYO_INICIADO','El ensayo ya comenzó.');
      validarIntervalo(input.inicio,input.fin); exigirHorario(input.inicio,input.fin);
      exigir(permiteCambios(r.inicio,ahora),409,'REPROGRAMACION_TARDIA','Reprograma con al menos dos horas de anticipación.');
      exigir(Date.parse(input.inicio)>ahora,400,'INTERVALO_INVALIDO','El nuevo horario debe ser futuro.');
      exigir(Date.parse(input.fin)-Date.parse(input.inicio)===Date.parse(r.fin)-Date.parse(r.inicio),400,'DURACION_DISTINTA','Conserva la duración del ensayo.');
      exigir(Date.parse(input.inicio)!==Date.parse(r.inicio),400,'SIN_CAMBIO','Elige un horario diferente.');
      exigir(input.motivo.trim().length>=3&&input.motivo.trim().length<=300,400,'MOTIVO_INVALIDO','Indica un motivo de 3 a 300 caracteres.');
      const cruce=await client.query("SELECT 1 FROM reservas WHERE id<>$1 AND sala_id=$2 AND estado IN ('PENDIENTE','PROCESANDO','CONFIRMADA') AND inicio<$4 AND fin>$3",[id,r.sala_id,input.inicio,input.fin]);
      exigir(!cruce.rowCount,409,'SALA_OCUPADA','La sala está ocupada en el nuevo horario.');
      for(const item of r.equipos??[]) {
        const equipo=(await client.query('SELECT stock,nombre FROM equipos WHERE id=$1',[item.equipo_id])).rows[0];
        const usados=await ocupado(client,item.equipo_id,input.inicio,input.fin,id);
        exigir(equipo&&equipo.stock-usados>=item.cantidad,409,'STOCK_INSUFICIENTE','Los equipos no están disponibles en el nuevo horario.');
      }
      await client.query('UPDATE reservas SET inicio=$2,fin=$3 WHERE id=$1',[id,input.inicio,input.fin]);
      await client.query('INSERT INTO reserva_historial(id,reserva_id,actor_id,inicio_anterior,fin_anterior,inicio_nuevo,fin_nuevo,motivo) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[randomUUID(),id,actor.id,r.inicio,r.fin,input.inicio,input.fin,input.motivo.trim()]);
      return leerReserva(client,id);
    });
  }
  async crear(actor: Actor, input: CrearReserva) {
    return this.db.transaction(async client => {
      await bloquearRecursos(client,['sala:'+input.salaId]);
      await expirar(client);
      validarIntervalo(input.inicio,input.fin); exigirHorario(input.inicio,input.fin); validarEquipos(input.equipos);exigir(input.equipos.length===0,400,'ALQUILER_SEPARADO','Los instrumentos se alquilan por separado.');
      const sala = (await client.query('SELECT * FROM salas WHERE id=$1 AND activo=true',[input.salaId])).rows[0];
      exigir(sala,404,'SALA_NO_ENCONTRADA','Sala no disponible.');
      const cruce = await client.query("SELECT 1 FROM reservas WHERE sala_id=$1 AND estado IN ('PENDIENTE','PROCESANDO','CONFIRMADA') AND inicio<$3 AND fin>$2",[input.salaId,input.inicio,input.fin]);
      exigir(!cruce.rowCount,409,'SALA_OCUPADA','La sala está reservada o bloqueada en ese horario.');
      const total = calcularTotal(input.inicio,input.fin,sala.precio_centimos,[]);
      const id = randomUUID();
      await client.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos,vence_en) VALUES($1,$2,$3,$4,$5,'PENDIENTE',$6,now()+interval '10 minutes')",[id,actor.id,input.salaId,input.inicio,input.fin,total]);
      return leerReserva(client,id);
    });
  }
  pagina(actor:Actor,q:ConsultaPagina){return consultarPagina<Reserva>(this.db,"SELECT r.*,CASE WHEN r.estado='PENDIENTE' AND r.vence_en<=now() THEN 'EXPIRADA' ELSE r.estado END AS estado,s.nombre AS sala_nombre FROM reservas r JOIN salas s ON s.id=r.sala_id",'r','inicio',actor,q);}
  async listar(actor: Actor): Promise<Reserva[]> {
    return this.db.transaction(async client => {
      const { rows } = await client.query("SELECT r.*,s.nombre AS sala_nombre FROM reservas r JOIN salas s ON s.id=r.sala_id WHERE r.tipo='RESERVA' AND ($1='ADMIN' OR r.cliente_id=$2) ORDER BY r.inicio DESC LIMIT 200",[actor.role,actor.id]);
      return normalizar(rows);
    });
  }
  obtener(id: string) { return this.db.transaction(async c => { return leerReserva(c,id); }); }
  registrarInasistencia(actor:Actor,id:string) {
    exigir(actor.role==='ADMIN',403,'PROHIBIDO','Solo administración puede registrar inasistencias.');
    return this.db.transaction(async client=>{
      await bloquearReserva(client,id);
      const reserva=await leerReserva(client,id);
      if(reserva.inasistencia_en) return reserva;
      const result=await client.query(
        `UPDATE reservas SET inasistencia_en=clock_timestamp()
         WHERE id=$1 AND tipo='RESERVA' AND estado='CONFIRMADA' AND fin<=clock_timestamp()`,[id]);
      exigir(result.rowCount===1,409,'INASISTENCIA_INVALIDA','Solo puedes registrar inasistencias de ensayos confirmados que ya terminaron.');
      return leerReserva(client,id);
    });
  }
  cancelar(actor: Actor,id: string,motivo: string) {
    return this.db.transaction(async client => {
      await bloquearReserva(client,id);
      await expirar(client);
      const reserva = await leerReserva(client,id); validarCancelacion(actor,reserva);
      await client.query("UPDATE reservas SET estado='CANCELADA',vence_en=NULL,motivo=$2 WHERE id=$1",[id,motivo]);
      await client.query("UPDATE pagos SET reembolso_pendiente=true WHERE reserva_id=$1 AND estado='APROBADO'",[id]);
      await client.query(`INSERT INTO notificaciones(id,reserva_id,tipo,escenario,comprobante) VALUES($1,$2,'CANCELACION','normal',$3) ON CONFLICT DO NOTHING`,[randomUUID(),id,JSON.stringify({reservaId:id,estado:'CANCELADA',motivo})]);
      return leerReserva(client,id);
    });
  }
  iniciarPago(actor: Actor,id: string,clave: string) {
    return this.db.transaction(async client => {
      await bloquearReserva(client,id);
      await expirar(client);
      const reserva = await leerReserva(client,id); puedeVer(actor,reserva);
      exigir(reserva.tipo==='RESERVA',400,'TIPO_INVALIDO','No se puede pagar un bloqueo.');
      const previo = (await client.query('SELECT * FROM pagos WHERE reserva_id=$1',[id])).rows[0];
      if (previo) {
        exigir(previo.clave===clave,409,'INTENTO_EXISTENTE','Ya existe un intento de pago. Reutiliza su Idempotency-Key.');
        exigir(['APROBADO','RECHAZADO'].includes(previo.estado),409,'PAGO_EN_PROCESO','Pago en proceso o incierto; espera la conciliación.');
        return {reserva,pagoId:previo.id,terminado:true};
      }
      validarPendiente(reserva);
      const pagoId = randomUUID();
      await client.query("INSERT INTO pagos(id,reserva_id,clave,monto_centimos,estado) VALUES($1,$2,$3,$4,'PROCESANDO')",[pagoId,id,clave,reserva.total_centimos]);
      await client.query("UPDATE reservas SET estado='PROCESANDO',vence_en=NULL WHERE id=$1",[id]);
      return {reserva:await leerReserva(client,id),pagoId,terminado:false};
    });
  }
  terminarPago(id: string,pagoId: string,aprobado: boolean,referencia: string,mensaje:EscenarioMensaje='normal') {
    return this.db.transaction(async client => {
      await bloquearReserva(client,id);
      const pago = (await client.query('SELECT * FROM pagos WHERE id=$1 AND reserva_id=$2',[pagoId,id])).rows[0];
      exigir(pago && ['PROCESANDO','INCIERTO'].includes(pago.estado),409,'ESTADO_INVALIDO','El intento ya fue resuelto.');
      const reserva = await leerReserva(client,id);
      exigir(reserva.estado==='PROCESANDO',409,'ESTADO_INVALIDO','La reserva no está procesando un pago.');
      await client.query('UPDATE pagos SET estado=$2,referencia=$3 WHERE id=$1',[pagoId,aprobado?'APROBADO':'RECHAZADO',referencia]);
      await client.query('UPDATE reservas SET estado=$2,motivo=$3 WHERE id=$1',[id,aprobado?'CONFIRMADA':'CANCELADA',aprobado?null:'Pago rechazado']);
      const final = await leerReserva(client,id);
      if (aprobado) await client.query("INSERT INTO notificaciones(id,reserva_id,escenario,comprobante) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",[randomUUID(),id,mensaje,JSON.stringify({reservaId:id,totalCentimos:final.total_centimos,inicio:final.inicio,fin:final.fin,estado:final.estado,referencia,simulado:true})]);
      return final;
    });
  }
  async marcarPagoIncierto(pagoId: string) {
    await this.db.transaction(async c => { await c.query("UPDATE pagos SET estado='INCIERTO' WHERE id=$1 AND estado='PROCESANDO'",[pagoId]); });
  }
}
