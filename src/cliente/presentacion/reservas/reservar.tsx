'use client';
import { APERTURA, CIERRE, horarioEnsayo, horarioValido } from '../../../compartido/dominio/ensayo';
import Link from 'next/link';
import {Icono} from '../compartido/icono';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import type {Recurso,Reserva} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {dinero,fecha,localISO,manana} from '../compartido/formatos';
import {useAccion,useRecurso} from '../compartido/hooks';
import {Publico} from '../compartido/navegacion';
import {useSesion} from '../compartido/sesion';
import {Avisos,CabeceraPagina,Cargando,Simulacion} from '../compartido/ui';
import {PagoReserva} from './pago';
type Disponibilidad={salas:{id:string;disponible:boolean}[];equipos:{id:string;disponible:number}[]};
type Seleccion={inicio:string;fin:string;salaId:string;paso:number;pendienteId?:string;propietario?:string;guardado:number};
const CLAVE='ensayaya.reserva.v3';
const pasos=['Fecha y horario','Sala','Revisar','Pago'];
export function Reservar(){
  const {actor,estado}=useSesion();const router=useRouter(),a=useAccion();
  const [resumenAbierto,setResumenAbierto]=useState(true);
  useEffect(()=>{
    const pantalla=window.matchMedia('(min-width:801px)');
    const sincronizar=()=>setResumenAbierto(pantalla.matches);
    sincronizar();
    pantalla.addEventListener('change',sincronizar);
    return ()=>pantalla.removeEventListener('change',sincronizar);
  },[]);
  const salas=useRecurso<Recurso[]>('salas');
  const [inicio,setInicio]=useState(''),[fin,setFin]=useState(''),[salaId,setSala]=useState(''),[paso,setPaso]=useState(0);
  const [listo,setListo]=useState(false),[disponibilidad,setDisponibilidad]=useState<Disponibilidad|null>(null),[ocupados,setOcupados]=useState<{inicio:string;fin:string}[]|null>(null),[pendiente,setPendiente]=useState<Reserva|null>(null),[errorCalendario,setErrorCalendario]=useState('');
  const restaurar=useRef<{id:string;propietario?:string}|null>(null);
  useEffect(()=>{
    let draft:Seleccion|null=null;
    try{const raw=sessionStorage.getItem(CLAVE);if(raw){const x=JSON.parse(raw);if(x&&typeof x.inicio==='string'&&typeof x.fin==='string'&&typeof x.salaId==='string'&&Date.now()-x.guardado<86400000)draft=x;}}catch{}
    const dia=manana();setInicio(draft?.inicio??`${dia}T18:00`);setFin(draft?.fin??`${dia}T20:00`);
    setSala(new URLSearchParams(window.location.search).get('sala')??draft?.salaId??'');
    setPaso(draft?Math.min(2,Math.max(0,Number(draft.paso)||0)):0);
    if(draft?.pendienteId)restaurar.current={id:draft.pendienteId,propietario:draft.propietario};
    setListo(true);
  },[]);
  useEffect(()=>{if(salas.datos?.length)setSala(id=>salas.datos!.some(s=>s.id===id)?id:salas.datos![0].id);},[salas.datos]);
  useEffect(()=>{
    if(!listo)return;
    // Persist only the selection, never a token, password, price, or payment code.
    try{sessionStorage.setItem(CLAVE,JSON.stringify({inicio,fin,salaId,paso,pendienteId:pendiente?.id??restaurar.current?.id,propietario:pendiente?actor?.id:restaurar.current?.propietario,guardado:Date.now()}));}catch{}
  },[listo,inicio,fin,salaId,paso,pendiente,actor?.id]);
  useEffect(()=>{
    if(estado!=='autenticado'||!actor||!restaurar.current)return;
    const guardada=restaurar.current;restaurar.current=null;
    if(guardada.propietario!==actor.id)return;
    let activo=true;
    api<Reserva>(`reservas/${guardada.id}`).then(r=>{if(activo){if(r.estado==='PENDIENTE'){setPendiente(r);setPaso(3);}else{try{sessionStorage.removeItem(CLAVE);}catch{}router.replace(`${actor.role==='ADMIN'?'/admin':'/cliente'}/reservas/${r.id}`);}}}).catch(()=>{});
    return()=>{activo=false;};
  },[estado,actor]);
  useEffect(()=>{setDisponibilidad(null);},[inicio,fin]);
  const dia=inicio.slice(0,10);
  useEffect(()=>{
    if(!salaId||!dia)return;let vigente=true;setOcupados(null);setErrorCalendario('');
    const cargar=()=>api<{inicio:string;fin:string}[]>(`calendario?${new URLSearchParams({salaId,fecha:dia})}`).then(r=>{if(vigente){setOcupados(r);setErrorCalendario('');}}).catch(e=>{if(vigente)setErrorCalendario(e.message);});
    void cargar();const timer=setInterval(cargar,30000);return()=>{vigente=false;clearInterval(timer);};
  },[salaId,dia]);
  const sala=salas.datos?.find(s=>s.id===salaId);

  const duracion=(Date.parse(localISO(fin))-Date.parse(localISO(inicio)))/3600000;
  const estimado=Number.isFinite(duracion)&&sala?Math.round(Math.max(0,duracion)*sala.precio_centimos):0;
  async function consultar(){const result=await api<Disponibilidad>(`disponibilidad?${new URLSearchParams({inicio:localISO(inicio),fin:localISO(fin)})}`);setDisponibilidad(result);return result;}
  async function continuar(){await a.ejecutar(async()=>{
    if(paso===0){if(!inicio||!fin||!horarioValido(localISO(inicio),localISO(fin))||Date.parse(localISO(inicio))<=Date.now())throw new Error('Elige un horario futuro. '+horarioEnsayo);await consultar();}
    if(paso===1){const d=disponibilidad??await consultar();if(!sala||!d.salas.some(s=>s.id===salaId&&s.disponible))throw new Error('La sala no está disponible en tu horario. Elige otro espacio u horario.');}

    setPaso(p=>Math.min(2,p+1));
  });}
  async function crear(){await a.ejecutar(async()=>{
    if(!actor){router.push('/ingresar?next=%2Freservar');return;}
    const r=await api<Reserva>('reservas','POST',{salaId,inicio:localISO(inicio),fin:localISO(fin),equipos:[]});
    setPendiente(r);setPaso(3);
  });}
  function pagado(r:Reserva){try{sessionStorage.removeItem(CLAVE);}catch{}router.push(`${actor?.role==='ADMIN'?'/admin':'/cliente'}/reservas/${r.id}`);}
  return <Publico><div className="contenedor pagina-reserva"><CabeceraPagina ceja="TU PRÓXIMO ENSAYO" titulo="Prepara tu próximo ensayo" descripcion="Elige lo que necesitas. Puedes volver atrás sin perder tu selección."/><ol className="pasos-reserva" aria-label="Progreso de reserva">{pasos.map((p,i)=><li key={p} className={i===paso?'actual':i<paso?'completo':''} aria-current={i===paso?'step':undefined}><span>{i<paso?'✓':i+1}</span>{p}</li>)}</ol><Simulacion/><Avisos error={a.error||salas.error}/>{!listo||salas.cargando?<Cargando/>:<div className="reserva-layout"><section className="tarjeta reserva-paso" key={paso}>
      {paso===0&&<><div className="horario-contexto"><span className="etiqueta">HORA DE LIMA</span><h3>{sala?.nombre??'Tu próximo ensayo'}</h3><p>{dia} · {Number.isFinite(duracion)&&duracion>0?`${duracion} horas seleccionadas`:'Elige la duración'}</p></div><p className="ceja">ENCUENTRA EL MOMENTO</p><h2>¿Cuándo ensayamos?</h2><p>Elige inicio y fin. Todos los horarios se muestran en hora de Perú.</p><div className="campos-dobles"><label>Inicio<input type="datetime-local" value={inicio} onChange={e=>setInicio(e.target.value)} required/></label><label>Fin<input type="datetime-local" value={fin} onChange={e=>setFin(e.target.value)} required/></label></div><div className="ayuda-reserva"><span aria-hidden="true">◷</span><p>Las salas se cobran por hora de uso. {horarioEnsayo}</p></div></>}
      {paso===1&&<><p className="ceja">DALE UN LUGAR A TU SONIDO</p><h2>Elige tu sala</h2><div className="opciones-sala">{salas.datos?.map(s=>{const libre=disponibilidad?.salas.find(x=>x.id===s.id)?.disponible;return <button key={s.id} className={`opcion-sala ${salaId===s.id?'elegida':''}`} disabled={libre===false} aria-pressed={salaId===s.id} onClick={()=>setSala(s.id)}><span className="opcion-inicial" aria-hidden="true">{s.nombre.replace(/^Sala\s+/i,'').charAt(0)}</span><div><h3>{s.nombre}</h3><p>{s.descripcion}</p><span className="etiqueta">{libre===false?'Horario ocupado':'Disponible en tu horario'}</span></div><strong>{dinero(s.precio_centimos)}<small>/hora</small></strong></button>;})}</div><div className="calendario"><h3>Horas de {sala?.nombre}</h3><p className="nota">{dia} · Lima. Seleccionar una hora ajusta la duración a una hora y vuelve a consultar los espacios.</p><Avisos error={errorCalendario}/><div className="leyenda-horario" aria-label="Leyenda de disponibilidad"><span>○ Libre</span><span>● Seleccionado</span><span>— Ocupado o no disponible</span></div><div className="horas">{Array.from({length:CIERRE-APERTURA},(_,i)=>i+APERTURA).map(h=>{const start=`${dia}T${String(h).padStart(2,'0')}:00`,a=Date.parse(localISO(start)),ocupado=ocupados?.some(r=>Date.parse(r.inicio)<a+3600000&&Date.parse(r.fin)>a);return <button key={h} className={inicio===start?'elegida':''} disabled={!ocupados||ocupado||a<=Date.now()} onClick={()=>{setInicio(start);setFin(new Date(a+3600000-5*3600000).toISOString().slice(0,16));setPaso(0);}}>{h}:00<small>{a<=Date.now()?'Pasado':ocupado?'Ocupado':!ocupados?'Consultando':'Libre'}</small></button>;})}</div></div></>}
      {paso===2&&<><p className="ceja">ANTES DE SUBIR EL VOLUMEN</p><h2>Todo listo para tu ensayo.</h2><div className="revision-sala"><span aria-hidden="true">♫</span><div><h3>{sala?.nombre}</h3><p>{fecha(localISO(inicio))}<br/>hasta {fecha(localISO(fin))}</p></div></div><p>Reserva exclusiva de la sala. Los instrumentos para llevar fuera del local se solicitan por separado.</p><Link className="enlace" href="/instrumentos">Consultar alquiler de instrumentos →</Link><div className="ayuda-reserva"><p>Al reservar protegemos la sala durante diez minutos. El servidor comprobará la disponibilidad y calculará el importe definitivo.</p></div><p className="nota">Para confirmar, paga el importe completo. Puedes cancelar o reprogramar con al menos dos horas de anticipación. Los reembolsos se gestionan manualmente.</p>{!actor&&<p className="aviso informativo">Inicia sesión para confirmar. Conservaremos tu selección.</p>}</>}
      {paso===3&&pendiente&&<PagoReserva reserva={pendiente} completado={pagado}/>}
      {paso<3&&<div className="acciones navegacion-pasos">{paso>0&&<button className="boton secundario" disabled={a.ocupado} onClick={()=>setPaso(p=>p-1)}>Anterior</button>}<button className="boton" disabled={a.ocupado||!salas.datos?.length||estado==='cargando'} onClick={()=>void(paso===2?crear():continuar())}>{a.ocupado?'Comprobando…':paso===2?(actor?'Reservar mi horario':'Iniciar sesión y continuar'):'Continuar'}</button></div>}
    </section><details className="tarjeta resumen-reserva" open={resumenAbierto} onToggle={e=>setResumenAbierto(e.currentTarget.open)}><summary>Resumen de tu ensayo</summary><div className="contenido-resumen"><p className="ceja">TU SESIÓN</p><h2>Tu reserva</h2><span className="resumen-icono" aria-hidden="true"><Icono tipo="onda"/></span><div className="fila-resumen"><span>Sala</span><strong>{sala?.nombre??'Por elegir'}</strong></div><p>{inicio&&fecha(localISO(inicio))}<br/>{Number.isFinite(duracion)&&duracion>0?`${duracion} horas de ensayo`:''}</p><div className="total-reserva"><span>{pendiente?'Total confirmado':'Total estimado'}</span><strong>{dinero(pendiente?.total_centimos??estimado)}</strong></div><p className="nota">El importe cubre solo la sala. Los instrumentos externos se alquilan aparte.</p>{pendiente&&<Link className="enlace" href={`${actor?.role==='ADMIN'?'/admin':'/cliente'}/reservas/${pendiente.id}`}>Ver estado de mi reserva</Link>}</div></details></div>}</div></Publico>;
}
