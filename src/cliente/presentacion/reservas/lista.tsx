'use client';
import { permiteCambios } from '../../../compartido/dominio/ensayo';
import Link from 'next/link';
import {Paginador} from '../compartido/paginador';
import {Pestanas} from '../compartido/pestanas';
import {useState} from 'react';
import type {Reserva} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {diaLima,dinero,fecha} from '../compartido/formatos';
import {useAccion,useRecurso,usePaginado} from '../compartido/hooks';
import {useSesion} from '../compartido/sesion';
import {Avisos,CabeceraPagina,Cargando,EnlaceReserva,Estado,LimiteLista,Vacio} from '../compartido/ui';
import {PagoReserva} from './pago';
import {ReprogramarReserva} from './reprogramar';
export function ListaReservas({admin=false}:{admin?:boolean}){
  const [estado,setEstado]=useState(''),[dia,setDia]=useState(''),[sala,setSala]=useState(''),[vista,setVista]=useState(admin?'agenda':'proximas');
  const filtros=new URLSearchParams();if(estado)filtros.set('estado',estado);if(dia){filtros.set('desde',dia);filtros.set('hasta',dia);}if(sala)filtros.set('salaId',sala);
  const r=usePaginado<Reserva>((admin?'admin/reservas':'reservas')+'?'+filtros);
  const datos=r.datos??[],hoy=diaLima(new Date().toISOString());
  const grupos={proximas:datos.filter(x=>['CONFIRMADA','PROCESANDO'].includes(x.estado)&&Date.parse(x.fin)>Date.now()),pendientes:datos.filter(x=>x.estado==='PENDIENTE'),historial:datos.filter(x=>['CANCELADA','EXPIRADA'].includes(x.estado)||Date.parse(x.fin)<=Date.now())};
  const base=admin?datos:grupos[vista as keyof typeof grupos]??datos;
  function enDia(x:Reserva,d:string){const inicio=Date.parse(d+'T00:00:00-05:00');return Date.parse(x.inicio)<inicio+86400000&&Date.parse(x.fin)>inicio;}
  const lista=base.filter(x=>(!estado||x.estado===estado)&&(!dia||(admin&&vista==='agenda'?enDia(x,dia):diaLima(x.inicio)===dia))&&(!sala||x.sala_id===sala));
  const fechaAgenda=dia||hoy;
  const salas=Array.from(new Map(datos.map(x=>[x.sala_id,x.sala_nombre])).entries()).filter(([id])=>!sala||id===sala);
  return <><CabeceraPagina ceja={admin?'ORGANIZA LOS ENSAYOS':'TU MÚSICA, ORGANIZADA'} titulo={admin?'Reservas':'Mis reservas'} descripcion={admin?'Alterna agenda diaria y listado. Horarios en Lima; resultados por páginas y filtros de servidor.':'Consulta tus horarios, completa pagos pendientes o revisa tu historial.'}><button className="boton secundario" disabled={r.cargando} onClick={()=>void r.recargar()}>Actualizar</button></CabeceraPagina><div className="tarjeta"><Pestanas valor={vista} cambiar={setVista} opciones={admin?[{id:'agenda',nombre:'Agenda diaria'},{id:'lista',nombre:'Listado'}]:[{id:'proximas',nombre:'Próximas',cantidad:grupos.proximas.length},{id:'pendientes',nombre:'Pendientes de pago',cantidad:grupos.pendientes.length},{id:'historial',nombre:'Historial',cantidad:grupos.historial.length}]}/><div className="filtros"><label>Estado<select value={estado} onChange={e=>setEstado(e.target.value)}><option value="">Todos los estados</option>{['PENDIENTE','PROCESANDO','CONFIRMADA','CANCELADA','EXPIRADA'].map(x=><option key={x}>{x}</option>)}</select></label><label>Fecha del ensayo<input type="date" value={admin&&vista==='agenda'?fechaAgenda:dia} onChange={e=>setDia(e.target.value)}/></label>{admin&&<label>Sala<select value={sala} onChange={e=>setSala(e.target.value)}><option value="">Todas las salas</option>{Array.from(new Map(datos.map(x=>[x.sala_id,x.sala_nombre])).entries()).map(([id,nombre])=><option key={id} value={id}>{nombre??'Sala'}</option>)}</select></label>}<button className="boton texto" onClick={()=>{setEstado('');setDia('');setSala('');}}>Limpiar filtros</button></div><Avisos error={r.error}/>{r.cargando?<Cargando/>:admin&&vista==='agenda'?<><p className="nota">{fechaAgenda} · Ensayos activos por sala. Los bloqueos manuales se consultan en Horarios no disponibles.</p><div className="agenda-diaria">{salas.map(([id,nombre])=>{const eventos=lista.filter(x=>x.sala_id===id&&enDia(x,fechaAgenda)&&['PENDIENTE','PROCESANDO','CONFIRMADA'].includes(x.estado)).sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio));return <section className="agenda-sala" key={id}><h2>{nombre??'Sala'}</h2>{eventos.length?eventos.map(x=><Link className="agenda-evento" key={x.id} href={`/admin/reservas/${x.id}`}><strong>{fecha(x.inicio)}</strong><small>Hasta {fecha(x.fin)}</small><Estado estado={x.estado}/></Link>):<p className="nota">Sin ensayos activos para esta fecha y filtros.</p>}</section>;})}</div>{!salas.length&&<Vacio titulo="No hay coincidencias" descripcion="Consulta otra sala o vuelve a cargar las reservas."/>}</>:lista.length?<TablaReservas lista={lista} admin={admin}/>:<Vacio titulo={datos.length?'No hay coincidencias':'Todavía no hay ensayos'} descripcion={datos.length?'Prueba otra pestaña, fecha o estado.':'Reserva tu próxima sesión para verla aquí.'} href={admin?undefined:'/reservar'}/>}<Paginador recurso={r}/></div></>;
}

export function TablaReservas({lista,admin=false}:{lista:Reserva[];admin?:boolean}){return <div className="tabla-scroll reservas-adaptables"><table><thead><tr><th>Sala y horario</th><th>Estado</th><th>Importe</th><th aria-label="Acciones"/></tr></thead><tbody>{lista.map(r=><tr key={r.id}><td><strong>{r.sala_nombre??'Sala de ensayo'}</strong><small>{fecha(r.inicio)}</small><small>Hasta {fecha(r.fin)}</small></td><td data-etiqueta="Estado"><Estado estado={r.estado}/></td><td data-etiqueta="Total" className="importe-tabla">{dinero(r.total_centimos)}</td><td><EnlaceReserva reserva={r} admin={admin}/></td></tr>)}</tbody></table></div>;}
export function DetalleReserva({id,admin=false}:{id:string;admin?:boolean}){
  const r=useRecurso<Reserva>(`reservas/${id}`),a=useAccion();const {actor}=useSesion();
  const [motivo,setMotivo]=useState(''),[cancelar,setCancelar]=useState(false);
  if(r.cargando&&!r.datos)return <Cargando/>;
  if(!r.datos)return <><CabeceraPagina titulo="Detalle de reserva"/><Avisos error={r.error}/><button className="boton secundario" onClick={()=>void r.recargar()}>Volver a cargar</button></>;
  const x=r.datos;
  const cancelable=['PENDIENTE','CONFIRMADA'].includes(x.estado)&&!x.inasistencia_en&&(admin||permiteCambios(x.inicio));
  async function registrarAusencia(){
    if(!window.confirm('¿Registrar que el cliente no asistió? El pago se conservará sin cambios.'))return;
    await a.ejecutar(async()=>{
      await api(`reservas/${id}/inasistencia`,'POST');
      await r.recargar();
      a.setMensaje('Inasistencia registrada sin penalización.');
    });
  }
  async function confirmarCancelacion(e:React.FormEvent){e.preventDefault();await a.ejecutar(async()=>{await api(`reservas/${id}/cancelacion`,'POST',{motivo});setCancelar(false);a.setMensaje('Reserva cancelada. Los recursos se liberaron. Los pagos aprobados quedan registrados para gestión manual del reembolso.');await r.recargar();});}
  return <><CabeceraPagina ceja={admin?'AGENDA DEL ESTUDIO':'TU PRÓXIMO ENSAYO'} titulo={x.sala_nombre??'Detalle de reserva'} descripcion={`Reserva ${x.id}`}><button className="boton secundario" disabled={r.cargando} onClick={()=>void r.recargar()}>Actualizar reserva</button></CabeceraPagina><Avisos error={r.error||a.error} mensaje={a.mensaje}/><div className="detalle-layout"><section className="tarjeta"><div className="linea-titulo"><h2>Tu sesión, al detalle</h2><Estado estado={x.estado}/></div><div className="detalle-horario"><span aria-hidden="true">◷</span><div><strong>{fecha(x.inicio)}</strong><p>Hasta {fecha(x.fin)} · hora de Lima</p></div></div><h3>Instrumentos históricos de esta reserva</h3>{x.equipos?.length?x.equipos.map(e=><div className="fila-resumen" key={e.equipo_id}><span>{e.cantidad} × {e.nombre??'Equipo adicional'}</span><strong>{dinero(e.precio_centimos*e.cantidad)}</strong></div>):<p>Reserva de sala sin alquiler de instrumentos.</p>}<div className="total-reserva"><span>Total de la reserva</span><strong>{dinero(x.total_centimos)}</strong></div>{x.motivo&&<p className="aviso informativo">Motivo: {x.motivo}</p>}<p className="nota">Los clientes pueden cancelar o reprogramar con al menos dos horas de anticipación.</p>
  {x.inasistencia_en?<p className="aviso informativo">Inasistencia registrada el {fecha(x.inasistencia_en)}</p>:
    admin&&actor?.role==='ADMIN'&&x.tipo==='RESERVA'&&x.estado==='CONFIRMADA'&&Date.parse(x.fin)<=Date.now()&&
    <button className="boton secundario" disabled={a.ocupado} onClick={registrarAusencia}>Registrar inasistencia</button>}
  <ReprogramarReserva reserva={x} actualizar={r.recargar}/>{cancelable&&!cancelar&&<button className="boton peligro secundario" onClick={()=>setCancelar(true)}>Cancelar reserva</button>}{cancelar&&<form className="formulario-cancelacion" onSubmit={confirmarCancelacion}><h3>¿Necesitas cancelar este ensayo?</h3><p>Se liberarán la sala y los equipos. Si existe pago aprobado, su reembolso se gestiona manualmente.</p><label>Motivo de cancelación<textarea minLength={3} maxLength={300} required value={motivo} onChange={e=>setMotivo(e.target.value)}/></label><div className="acciones"><button className="boton peligro" disabled={a.ocupado}>Confirmar cancelación</button><button type="button" className="boton secundario" disabled={a.ocupado} onClick={()=>setCancelar(false)}>Conservar reserva</button></div></form>}</section><aside className="tarjeta"><PagoReserva reserva={x} completado={async()=>{await r.recargar();}}/></aside></div></>;
}
