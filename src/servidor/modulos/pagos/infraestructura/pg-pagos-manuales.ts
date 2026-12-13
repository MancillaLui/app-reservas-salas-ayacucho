import {randomUUID} from 'node:crypto';
import type {Actor,ReportePagoManual,RevisionPagoManual} from '../../../../compartido/contratos/tipos';
import {AppError,exigir} from '../../../../compartido/dominio/errores';
import type {Database} from '../../../infraestructura/persistencia/database';
import {bloquearReserva} from '../../../infraestructura/persistencia/bloqueos';
import {expirar} from '../../../infraestructura/persistencia/ocupacion';
import {leerReserva} from '../../reservas/infraestructura/pg-reserva-repository';
import {validarPendiente} from '../../reservas/dominio/reglas';
import type {PagoManualPort,DestinoManual} from '../dominio/manual-port';

import sharp from 'sharp';

async function normalizar(base64:string){
 const bytes=Buffer.from(base64,'base64');
 try{
  if(bytes.toString('base64')!==base64||!(bytes.subarray(0,3).equals(Buffer.from([255,216,255]))||bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'||(bytes.toString('latin1',0,4)==='RIFF'&&bytes.toString('latin1',8,12)==='WEBP')))throw Error();
  const img=sharp(bytes,{limitInputPixels:16000000});
  const meta=await img.metadata();
  if((meta.pages??1)>1)throw Error();
  const jpeg=await img.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'}).jpeg({quality:85}).toBuffer();
  if(jpeg.length>3145728)throw Error();
  return jpeg;
 }catch{throw new AppError(400,'COMPROBANTE_INVALIDO','Usa una imagen JPG, PNG o WebP de hasta 3 MB y 16 megapíxeles.');}
}

export class PgPagosManuales implements PagoManualPort {
 constructor(private readonly db:Database){}
 async comprobante(actor:Actor,id:string){
  exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');
  const row=(await this.db.query('SELECT imagen FROM comprobantes_pago WHERE pago_id=$1',[id])).rows[0];
  return row?.imagen.toString('base64')??null;
 }
 async reportar(actor:Actor,id:string,clave:string,input:ReportePagoManual,destino:DestinoManual){
  try{return await this.db.transaction(async c=>{
   await bloquearReserva(c,id);await expirar(c);
   const reserva=await leerReserva(c,id);
   exigir(reserva.cliente_id===actor.id,403,'PROHIBIDO','Solo el titular puede reportar el pago.');
   const previo=(await c.query('SELECT p.*,m.referencia_declarada,m.operado_en,m.nombre_pagador FROM pagos p LEFT JOIN pagos_manuales m ON m.pago_id=p.id WHERE p.reserva_id=$1',[id])).rows[0];
   if(previo){
    exigir(previo.origen==='MANUAL'&&previo.clave===clave&&previo.referencia_declarada===input.referencia&&new Date(previo.operado_en).getTime()===Date.parse(input.operadoEn)&&previo.nombre_pagador===input.nombrePagador,409,'REPORTE_EXISTENTE','Ya existe un reporte para esta reserva. Consulta su estado.');
    return reserva;
   }
   validarPendiente(reserva);
   const ahora=(await c.query('SELECT clock_timestamp() AS ahora')).rows[0].ahora.getTime();
   exigir(Date.parse(reserva.inicio)>ahora,409,'ENSAYO_INICIADO','El horario ya comenzó. Contacta al administrador si transferiste dinero.');
   exigir(Date.parse(input.operadoEn)<=ahora+300000,400,'FECHA_PAGO_INVALIDA','La fecha del pago no puede estar en el futuro.');
   const imagen=input.comprobante?await normalizar(input.comprobante):null;
   const pagoId=randomUUID();
   await c.query("INSERT INTO pagos(id,reserva_id,clave,monto_centimos,estado,origen) VALUES($1,$2,$3,$4,'EN_REVISION','MANUAL')",[pagoId,id,clave,reserva.total_centimos]);
   await c.query(`INSERT INTO pagos_manuales(pago_id,referencia_declarada,operado_en,nombre_pagador,destino_telefono,destino_titular,revision_hasta)
    VALUES($1,$2,$3,$4,$5,$6,least(now()+$7*interval '1 minute',$8::timestamptz))`,[pagoId,input.referencia,input.operadoEn,input.nombrePagador,destino.telefono,destino.titular,destino.revisionMinutos,reserva.inicio]);
   if(imagen)await c.query('INSERT INTO comprobantes_pago(pago_id,imagen) VALUES($1,$2)',[pagoId,imagen]);
   await c.query("UPDATE reservas SET estado='PROCESANDO',vence_en=NULL WHERE id=$1",[id]);
   return leerReserva(c,id);
  });}catch(error){if((error as {code?:string})?.code==='23505')throw new AppError(409,'OPERACION_YA_REPORTADA','Esta operación ya fue reportada. Contacta al administrador si necesitas corregirla.');throw error;}
 }
 revisar(actor:Actor,pagoId:string,input:RevisionPagoManual){
  exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');
  return this.db.transaction(async c=>{
   const locator=(await c.query("SELECT reserva_id FROM pagos WHERE id=$1 AND origen='MANUAL'",[pagoId])).rows[0];
   exigir(locator,404,'PAGO_NO_ENCONTRADO','Pago manual no encontrado.');
   await bloquearReserva(c,locator.reserva_id);
   const p=(await c.query('SELECT p.*,m.revisado_en,m.motivo_revision,m.referencia_declarada FROM pagos p JOIN pagos_manuales m ON m.pago_id=p.id WHERE p.id=$1 FOR UPDATE OF p,m',[pagoId])).rows[0];
   exigir(p,404,'PAGO_NO_ENCONTRADO','Pago manual no encontrado.');
   if(p.revisado_en){
    exigir(p.estado===(input.aprobado?'APROBADO':'RECHAZADO')&&p.motivo_revision===input.motivo&&p.reembolso_pendiente===input.requiereReembolso,409,'REVISION_EXISTENTE','Otro resultado ya fue registrado. Actualiza la pantalla.');
    return leerReserva(c,locator.reserva_id);
   }
   const reserva=await leerReserva(c,locator.reserva_id);
   exigir(p.estado==='EN_REVISION'&&reserva.estado==='PROCESANDO',409,'ESTADO_INVALIDO','El pago no está pendiente de revisión.');
   if(input.aprobado)exigir(Date.parse(reserva.inicio)>Date.now(),409,'ENSAYO_INICIADO','El horario ya comenzó. Resuelve el caso con el cliente antes de registrar el resultado.');
   await c.query('UPDATE pagos SET estado=$2,referencia=$3,reembolso_pendiente=$4 WHERE id=$1',[pagoId,input.aprobado?'APROBADO':'RECHAZADO',p.referencia_declarada,input.requiereReembolso]);
   await c.query('DELETE FROM comprobantes_pago WHERE pago_id=$1',[pagoId]);
   await c.query('UPDATE pagos_manuales SET revisado_en=now(),revisado_por=$2,motivo_revision=$3 WHERE pago_id=$1',[pagoId,actor.id,input.motivo]);
   await c.query('UPDATE reservas SET estado=$2,motivo=$3 WHERE id=$1',[reserva.id,input.aprobado?'CONFIRMADA':'CANCELADA',input.aprobado?null:input.motivo]);
   const final=await leerReserva(c,reserva.id);
   if(input.aprobado)await c.query("INSERT INTO notificaciones(id,reserva_id,escenario,comprobante) VALUES($1,$2,'normal',$3) ON CONFLICT DO NOTHING",[randomUUID(),reserva.id,JSON.stringify({reservaId:reserva.id,totalCentimos:final.total_centimos,inicio:final.inicio,fin:final.fin,estado:final.estado,referencia:p.referencia_declarada,metodo:'YAPE',simulado:false,validezTributaria:false})]);
   return final;
  });
 }
}
