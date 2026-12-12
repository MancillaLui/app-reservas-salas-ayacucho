'use client';
import { permiteCambios, horarioValido, horarioEnsayo } from '../../../compartido/dominio/ensayo';
import {useState} from 'react';
import type {Reserva} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {fecha,localISO} from '../compartido/formatos';
import {useAccion} from '../compartido/hooks';
import {useSesion} from '../compartido/sesion';
import {Avisos} from '../compartido/ui';
export function ReprogramarReserva({reserva,actualizar}:{reserva:Reserva;actualizar:()=>Promise<void>}){
  const {actor}=useSesion();
  const [abierto,setAbierto]=useState(false),[inicio,setInicio]=useState(''),[motivo,setMotivo]=useState('');const a=useAccion();
  const duracion=Date.parse(reserva.fin)-Date.parse(reserva.inicio),t=Date.parse(localISO(inicio));
  const fin=Number.isFinite(t)?new Date(t+duracion).toISOString():'';
  const habilitado=reserva.tipo==='RESERVA'&&reserva.estado==='CONFIRMADA'&&permiteCambios(reserva.inicio);
  async function enviar(e:React.FormEvent){e.preventDefault();await a.ejecutar(async()=>{if(!horarioValido(localISO(inicio),fin))throw new Error(horarioEnsayo);await api(`reservas/${reserva.id}/reprogramacion`,'POST',{inicio:localISO(inicio),fin,motivo});setAbierto(false);setMotivo('');a.setMensaje('Horario actualizado. Conservamos sala, equipos, duración, importe y pago. No se realizó otro cobro ni un envío externo.');await actualizar();});}
  return <section className="reprogramar-seccion"><Avisos error={a.error} mensaje={a.mensaje}/>{habilitado&&!abierto&&<button className="boton secundario" onClick={()=>{a.limpiar();setAbierto(true);}}>Reprogramar ensayo</button>}{abierto&&habilitado&&<form onSubmit={enviar} className="formulario-reprogramacion"><p className="ceja">MISMO ENSAYO, NUEVO MOMENTO</p><h3>Cambiar horario</h3><p>Conservaremos tu sala, equipos, duración e importe. El nuevo horario está sujeto a disponibilidad.</p><label>Nuevo inicio<input type="datetime-local" required value={inicio} onChange={e=>setInicio(e.target.value)}/></label>{fin&&<p>Nuevo fin: <strong>{fecha(fin)}</strong> · Lima</p>}<label>Motivo de reprogramación<textarea required minLength={3} maxLength={300} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label><div className="acciones"><button className="boton" disabled={a.ocupado||!fin}>{a.ocupado?'Comprobando horario…':'Confirmar nuevo horario'}</button><button type="button" className="boton secundario" disabled={a.ocupado} onClick={()=>setAbierto(false)}>Conservar horario</button></div></form>}{!!reserva.historial?.length&&<section className="historial-horario"><h3>Historial de horarios</h3><ol>{reserva.historial.map(h=><li key={h.id}><small>{fecha(h.creada_en)}</small><p><strong>{fecha(h.inicio_anterior)}</strong> hasta {fecha(h.fin_anterior)}<br/>→ <strong>{fecha(h.inicio_nuevo)}</strong> hasta {fecha(h.fin_nuevo)}</p><p>{h.motivo}</p><small>Registrado por {h.actor_id===actor?.id?'tu cuenta':'una cuenta autorizada'} · sin nuevo cobro</small></li>)}</ol></section>}</section>;
}
