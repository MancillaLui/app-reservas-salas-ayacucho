import {exigir} from '../../../../compartido/dominio/errores';
import {validarIntervalo} from '../../../../compartido/dominio/intervalo';
import type {Actor,Alquiler,AccionAlquiler} from '../../../../compartido/contratos/tipos';
import type {SolicitudAlquiler} from './puertos';
export function validarSolicitud(input:SolicitudAlquiler){
 validarIntervalo(input.retiro,input.devolucion);
 exigir(input.instrumentos.length>0&&input.instrumentos.length<=50&&new Set(input.instrumentos.map(x=>x.equipoId)).size===input.instrumentos.length&&input.instrumentos.every(x=>x.equipoId&&Number.isInteger(x.cantidad)&&x.cantidad>0&&x.cantidad<=1000),400,'INSTRUMENTOS_INVALIDOS','Selecciona instrumentos distintos y cantidades válidas.');
}
export function verAlquiler(actor:Actor,a:Pick<Alquiler,'cliente_id'>){exigir(actor.role==='ADMIN'||a.cliente_id===actor.id,403,'PROHIBIDO','No tienes permiso sobre este alquiler.');}
export function validarAccion(actor:Actor,a:Alquiler,accion:AccionAlquiler,ahora:number){
 verAlquiler(actor,a);
 exigir(accion==='cancelar'||actor.role==='ADMIN',403,'PROHIBIDO','Esta operación requiere administrador.');
 const estados:Record<AccionAlquiler,string[]>={aprobar:['SOLICITADO'],rechazar:['SOLICITADO'],pago:['APROBADO'],entregar:['APROBADO'],devolver:['ENTREGADO'],cancelar:['SOLICITADO','APROBADO'],reembolso:['CANCELADO']};
 exigir(estados[accion].includes(a.estado),409,'ESTADO_INVALIDO','La acción no corresponde al estado actual del alquiler.');
 if(accion==='aprobar')exigir(Date.parse(a.retiro)>ahora,409,'RETIRO_PASADO','El retiro ya pasó. Solicita un nuevo intervalo.');
 if(accion==='cancelar'&&a.estado==='APROBADO')exigir(actor.role==='ADMIN'||Date.parse(a.retiro)>ahora,409,'CANCELACION_TARDIA','Cancela antes del retiro o contacta con administración.');
 if(accion==='pago')exigir(!a.pago_registrado,409,'PAGO_REGISTRADO','El pago manual ya está registrado.');
 if(accion==='entregar'){exigir(a.pago_registrado,409,'PAGO_PENDIENTE','Registra el pago manual antes de entregar.');exigir(Date.parse(a.devolucion)>ahora,409,'PLAZO_VENCIDO','El plazo de devolución ya pasó; no se puede entregar.');}
 if(accion==='reembolso')exigir(a.reembolso_pendiente,409,'SIN_REEMBOLSO','No hay devolución de dinero pendiente.');
}
