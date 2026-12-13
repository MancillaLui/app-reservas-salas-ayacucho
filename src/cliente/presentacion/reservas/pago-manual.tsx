'use client';
import Image from 'next/image';
import {useEffect,useState,type FormEvent} from 'react';
import type {ConfiguracionPagos,Reserva,EstadoPagoReserva} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {useAccion,useRecurso} from '../compartido/hooks';
import {useSesion} from '../compartido/sesion';
import {dinero,fecha,localISO} from '../compartido/formatos';
import {Avisos} from '../compartido/ui';

export function PagoManual({reserva,destino,completado}:{reserva:Reserva;destino:Extract<ConfiguracionPagos,{modo:'manual'}>;completado:(r:Reserva)=>void}){
 const [foto,setFoto]=useState(''),[leyendo,setLeyendo]=useState(false),[errorFoto,setErrorFoto]=useState('');
 function elegir(archivo?:File){
  if(!archivo)return;
  setFoto('');setErrorFoto('');
  if(!['image/jpeg','image/png','image/webp'].includes(archivo.type)||archivo.size>3145728||!archivo.size){
   setErrorFoto('Selecciona una imagen JPG, PNG o WebP de hasta 3 MB.');return;
  }
  const lector=new FileReader();
  setLeyendo(true);
  lector.onload=()=>setFoto(String(lector.result));
  lector.onerror=()=>setErrorFoto('No se pudo leer la imagen. Elige otra.');
  lector.onloadend=()=>setLeyendo(false);
  lector.readAsDataURL(archivo);
 }
 const r=useRecurso<EstadoPagoReserva>(`reservas/${reserva.id}/pago`),a=useAccion(),{actor}=useSesion();
 const [referencia,setReferencia]=useState(''),[nombre,setNombre]=useState(''),[momento,setMomento]=useState(''),[confirmo,setConfirmo]=useState(false),[ahora,setAhora]=useState(0);
 useEffect(()=>{setAhora(Date.now());const timer=setInterval(()=>setAhora(Date.now()),15000);return()=>clearInterval(timer);},[]);
 const actual=r.datos?.reserva??reserva,pago=r.datos?.pago,manual=pago?.manual;
 const esperando=pago?.estado==='EN_REVISION';
 useEffect(()=>{if(!esperando)return;const timer=setInterval(()=>{if(document.visibilityState!=='hidden')void r.recargar();},30000);return()=>clearInterval(timer);},[esperando,r.recargar]);
 useEffect(()=>{if(r.datos&&r.datos.reserva.estado!==reserva.estado)completado(r.datos.reserva);},[r.datos,reserva.estado,completado]);
 const pagable=!!r.datos&&!r.cargando&&!r.error&&!pago&&actual.estado==='PENDIENTE'&&!!actual.vence_en&&Date.parse(actual.vence_en)>ahora&&Date.parse(actual.inicio)>ahora&&actor?.id===actual.cliente_id;
 async function enviar(e:FormEvent){e.preventDefault();if(!pagable||!confirmo||leyendo||errorFoto)return;await a.ejecutar(async()=>{
  await api(`reservas/${reserva.id}/pago-manual`,'POST',{comprobante:foto.split(',')[1],referencia:referencia.trim(),operadoEn:localISO(momento),nombrePagador:nombre.trim()},{'Idempotency-Key':`manual-${reserva.id}`});
  setFoto('');a.setMensaje('Pago reportado. Falta la verificación del administrador.');await r.recargar();
 });}
 return <section className="pago-reserva"><p className="ceja">PAGO CON REVISIÓN MANUAL</p><h2>Yape</h2><strong>{dinero(actual.total_centimos)}</strong>
 <Avisos error={a.error||r.error} mensaje={a.mensaje}/>
 {pagable&&<><p>Comprueba el destinatario en Yape antes de transferir el importe exacto.</p><dl><dt>Número Yape</dt><dd><strong>{destino.telefono}</strong></dd><dt>Titular</dt><dd>{destino.titular}</dd></dl><p>Registra la operación antes del vencimiento: {fecha(actual.vence_en!)}. Si ya venció o no pudiste reportarla, contacta al administrador antes de volver a pagar.</p>
 <form onSubmit={enviar}><label>Número completo de operación<input required minLength={6} maxLength={80} pattern="[A-Za-z0-9-]+" value={referencia} onChange={e=>setReferencia(e.target.value)} autoComplete="off"/></label><label>Nombre del pagador<input required minLength={2} maxLength={100} value={nombre} onChange={e=>setNombre(e.target.value)}/></label><label>Fecha y hora del pago (Lima)<input type="datetime-local" required value={momento} onChange={e=>setMomento(e.target.value)}/></label><label>Comprobante de Yape (opcional)
 <input type="file" accept="image/jpeg,image/png,image/webp" disabled={leyendo||a.ocupado} onChange={e=>{elegir(e.target.files?.[0]);e.target.value='';}}/></label>
 <p className="nota">JPG, PNG o WebP de hasta 3 MB. Recorta los datos ajenos al pago. Solo el administrador podrá consultar la imagen hasta finalizar la revisión.</p>
 {leyendo&&<p role="status">Leyendo imagen…</p>}
 {errorFoto&&<p role="alert">{errorFoto}</p>}
 {foto&&<Image unoptimized src={foto} width={320} height={240} style={{objectFit:'contain',maxWidth:'100%'}} alt="Vista previa del comprobante" onError={()=>{setFoto('');setErrorFoto('Imagen dañada. Selecciona otra.');}}/>}
 {(foto||errorFoto)&&<button className="boton secundario" type="button" disabled={a.ocupado} onClick={()=>{setFoto('');setErrorFoto('');}}>{foto?'Quitar imagen':'Continuar sin imagen'}</button>}
 <label><input type="checkbox"  required checked={confirmo} onChange={e=>setConfirmo(e.target.checked)}/> Transferí {dinero(actual.total_centimos)} al destinatario indicado.</label><p className="nota">La referencia es una declaración. La reserva se confirma después de verificar el ingreso real. Plazo de revisión: hasta {destino.revisionMinutos/60} horas, antes del ensayo.</p><button className="boton ancho" disabled={a.ocupado||!confirmo||leyendo||!!errorFoto}>{a.ocupado?'Registrando…':'Reportar pago realizado'}</button></form></>}
 {esperando&&<div role="status"><p className="aviso informativo">Pago en revisión. Tu horario sigue protegido; no vuelvas a transferir.</p>{manual&&<><p>Operación: {manual.referencia_declarada}</p><p>Revisión prevista hasta {fecha(manual.revision_hasta)}.</p>{Date.parse(manual.revision_hasta)<ahora&&<p>La revisión está atrasada. Contacta al administrador. El plazo no confirma el pago ni libera automáticamente tu horario.</p>}</>}</div>}
 {pago?.estado==='APROBADO'&&<p className="aviso exito">{pago.origen==='MANUAL'?'Pago verificado por el administrador.':'Pago registrado anteriormente.'} {actual.estado==='CONFIRMADA'?'Tu ensayo está confirmado.':'Consulta el estado actual de tu reserva.'}</p>}
 {pago?.estado==='RECHAZADO'&&<p className="aviso error">El pago fue rechazado. {manual?.motivo_revision} Contacta al administrador si transferiste dinero; no vuelvas a pagar sin aclarar el resultado.</p>}
 {pago&&pago.origen!=='MANUAL'&&['PROCESANDO','INCIERTO'].includes(pago.estado)&&<p>Existe un intento anterior pendiente de conciliación. ADMIN debe resolverlo antes de cualquier pago nuevo.</p>}
 {['CANCELADA','EXPIRADA'].includes(actual.estado)&&<p>La reserva está {actual.estado==='EXPIRADA'?'vencida':'cancelada'}. Si transferiste dinero, contacta al administrador.</p>}
 <p className="nota">El registro de pago no es un comprobante tributario. Las devoluciones se gestionan fuera de la aplicación.</p><button className="boton secundario" disabled={r.cargando} onClick={()=>void r.recargar()}>Actualizar estado</button>
 </section>;
}
