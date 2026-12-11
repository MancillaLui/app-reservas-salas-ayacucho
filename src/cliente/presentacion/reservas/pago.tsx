'use client';
import Link from 'next/link';
import type {ConfiguracionPagos} from '../../../compartido/contratos/tipos';
import {useRecurso} from '../compartido/hooks';
import {PagoManual} from './pago-manual';
import {useEffect,useRef,useState} from 'react';
import type {Reserva,EscenarioPago,EscenarioMensaje,EstadoPagoReserva} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {dinero} from '../compartido/formatos';
export function PagoReserva(props:{reserva:Reserva;completado:(r:Reserva)=>void}){
 const config=useRecurso<ConfiguracionPagos>('pagos/configuracion');
 if(config.cargando)return <p role="status">Consultando medios de pago…</p>;
 if(!config.datos)return <div><p className="aviso error" role="alert">No pudimos consultar los medios de pago. Intenta actualizar antes de transferir.</p><button className="boton secundario" onClick={()=>void config.recargar()}>Actualizar medios de pago</button></div>;
 return config.datos.modo==='manual'?<PagoManual {...props} destino={config.datos}/>:<PagoSimulado {...props}/>;
}
function PagoSimulado({reserva,completado}:{reserva:Reserva;completado:(r:Reserva)=>void}){
 const [estado,setEstado]=useState<EstadoPagoReserva|null>(null),[error,setError]=useState(''),[verificando,setVerificando]=useState(true),[enviado,setEnviado]=useState(false),[ahora,setAhora]=useState(0),[ciclo,setCiclo]=useState(0),[agotado,setAgotado]=useState(false);
 const [escenario,setEscenario]=useState<EscenarioPago>('aprobado'),[mensaje,setMensaje]=useState<EscenarioMensaje>('normal');
 const lectura=useRef<AbortController|null>(null);
 const lock=useRef(false),revision=useRef(0),vivo=useRef(true),actual=useRef({reserva,completado});actual.current={reserva,completado};
 const demo=process.env.NEXT_PUBLIC_DEMO_ESCENARIOS==='true';
 async function consultar(){
  const turno=++revision.current;lectura.current?.abort();const control=new AbortController();lectura.current=control;const timeout=setTimeout(()=>control.abort(),10000);setVerificando(true);
  try{const result=await api<EstadoPagoReserva>(`reservas/${reserva.id}/pago`,'GET',undefined,{},control.signal);if(!vivo.current||turno!==revision.current)return;
   setEstado(result);setEnviado(false);setError('');
   if(result.reserva.estado!==actual.current.reserva.estado)actual.current.completado(result.reserva);
  }catch{if(vivo.current&&turno===revision.current)setError('No pudimos consultar el estado. Actualiza antes de intentar otra operación.');}
  finally{clearTimeout(timeout);if(lectura.current===control)lectura.current=null;if(vivo.current&&turno===revision.current)setVerificando(false);}
 }
 const consultarRef=useRef(consultar);consultarRef.current=consultar;
 useEffect(()=>{vivo.current=true;setEstado(prev=>prev?.reserva.id===reserva.id&&prev.reserva.estado===reserva.estado?prev:null);void consultarRef.current();const t=reserva.estado==='PENDIENTE'?setInterval(()=>setAhora(Date.now()),1000):undefined;setAhora(Date.now());return()=>{vivo.current=false;revision.current++;lectura.current?.abort();clearInterval(t);};},[reserva.id,reserva.estado]);
 const r=estado?.reserva??reserva;
 const sinResolver=enviado||estado?.pago?.estado==='PROCESANDO'||estado?.pago?.estado==='INCIERTO'||r.estado==='PROCESANDO'||((!estado||estado.reserva.estado==='PENDIENTE')&&reserva.estado==='PROCESANDO');
 const esperandoComprobante=r.estado==='CONFIRMADA'&&['PENDIENTE','ENVIANDO'].includes(estado?.comprobante?.estado??'');
 useEffect(()=>{
  if(!sinResolver&&!esperandoComprobante)return;let cerrado=false;let timer:ReturnType<typeof setTimeout>;const limite=Date.now()+60000;setAgotado(false);const fin=setTimeout(()=>{cerrado=true;clearTimeout(timer);revision.current++;lectura.current?.abort();setVerificando(false);setAgotado(true);},60000);
  const paso=async()=>{if(cerrado)return;if(Date.now()>=limite){setAgotado(true);return;}if(document.visibilityState!=='hidden')await consultarRef.current();if(!cerrado)timer=setTimeout(()=>void paso(),2000);};
  timer=setTimeout(()=>void paso(),2000);return()=>{cerrado=true;clearTimeout(timer);clearTimeout(fin);};
 },[sinResolver,esperandoComprobante,ciclo,reserva.id]);
 async function pagar(){
  if(lock.current||verificando||enviado||error||reserva.estado!=='PENDIENTE'||!estado||estado.reserva.id!==reserva.id||estado.pago||r.estado!=='PENDIENTE')return;
  lock.current=true;revision.current++;lectura.current?.abort();setEnviado(true);setError('');
  try{await api<Reserva>(`reservas/${reserva.id}/pago`,'POST',{escenario:demo?escenario:'aprobado',mensaje:demo?mensaje:'normal'},{'Idempotency-Key':`web-${reserva.id}`});}
  catch{if(vivo.current)setError('Estamos comprobando el resultado del intento.');}
  finally{if(vivo.current)await consultarRef.current();lock.current=false;}
 }
 const segundos=r.vence_en?Math.max(0,Math.ceil((Date.parse(r.vence_en)-ahora)/1000)):0;
 const pagable=!!estado&&!error&&reserva.estado==='PENDIENTE'&&!estado.pago&&!enviado&&r.estado==='PENDIENTE'&&segundos>0;
 return <section className="pago-reserva"><div className="pago-importe"><div><p className="ceja">PAGO SIMULADO</p><h2>{pagable?'Confirma tu ensayo':'Estado de tu pago'}</h2></div><strong>{dinero(r.total_centimos)}</strong></div><p>Pago simulado, sin cobro bancario.</p>
 {pagable&&<><div className="reloj" role="timer">Tiempo restante: {String(Math.floor(segundos/60)).padStart(2,'0')}:{String(segundos%60).padStart(2,'0')}</div>{demo&&<details className="opciones-demo"><summary>Opciones de la demostración local</summary><label>Resultado del pago<select value={escenario} onChange={e=>setEscenario(e.target.value as EscenarioPago)}><option value="aprobado">Aprobado</option><option value="rechazado">Rechazado</option><option value="demora">Aprobado con demora</option><option value="fallo">Resultado incierto</option></select></label><label>Envío del comprobante<select value={mensaje} onChange={e=>setMensaje(e.target.value as EscenarioMensaje)}><option value="normal">Normal</option><option value="demora">Con demora</option><option value="fallo">Con fallo</option></select></label></details>}<button className="boton ancho" onClick={()=>void pagar()} disabled={verificando||lock.current}>Confirmar pago simulado</button></>}
 <div role="status" aria-live="polite">{!estado&&verificando&&<p>Consultando estado del pago…</p>}{sinResolver&&<p className="aviso informativo">{estado?.pago?.estado==='INCIERTO'?'El resultado del pago requiere conciliación del administrador.':'Estamos comprobando el pago. Espera su resultado.'} Tu horario sigue protegido. No se iniciará otro cobro.</p>}
 {r.estado==='CONFIRMADA'&&<><p className="aviso exito">Tu ensayo está confirmado.</p><p>{estado?.comprobante?.estado==='ENVIADA'?'Comprobante simulado enviado.':estado?.comprobante?.estado==='FALLIDA'?'El comprobante no pudo enviarse. Tu reserva sigue confirmada.':estado?.comprobante?'El comprobante se está preparando; esto no afecta tu reserva.':'No hay un comprobante programado para esta reserva.'}</p></>}
 {r.estado==='CANCELADA'&&<p>{estado?.pago?.estado==='RECHAZADO'?'El pago fue rechazado y la reserva se canceló.':'La reserva está cancelada.'}</p>}{(r.estado==='EXPIRADA'||(!sinResolver&&estado&&r.estado==='PENDIENTE'&&!segundos&&ahora>0))&&<p>La reserva venció. Elige otro horario disponible.</p>}{agotado&&<p>La actualización automática terminó. Puedes consultar nuevamente el estado.</p>}{error&&<p className="aviso error" role="alert">{error}</p>}</div>
 {(!pagable||error)&&<button className="boton secundario" disabled={verificando} onClick={()=>{setCiclo(c=>c+1);void consultarRef.current();}}>Actualizar estado</button>}{['CANCELADA','EXPIRADA'].includes(r.estado)&&<Link className="enlace" href="/reservar">Elegir otro horario</Link>}
 </section>;
}
