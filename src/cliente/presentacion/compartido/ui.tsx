'use client';
import Link from 'next/link';
import {useRecurso} from './hooks';
import type {ConfiguracionPagos} from '../../../compartido/contratos/tipos';
import type {Reserva} from '../../../compartido/contratos/tipos';
export function OndaMarca(){
  return <svg viewBox="0 0 38 36" width="36" aria-hidden="true"><path d="M3 16v6m6-13v19m6-24v28m6-20v13m6-18v21m6-13v6" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/></svg>;
}

export function Marca(){return <Link href="/" className="marca" aria-label="EnsayaYa, inicio"><span className="marca-signo" aria-hidden="true"><OndaMarca/></span><span>EnsayaYa<small>AYACUCHO</small></span></Link>;}
export function Avisos({error,mensaje}:{error?:string;mensaje?:string}){return <div className="avisos" aria-live="polite">{error&&<p className="aviso error" role="alert">{error}</p>}{mensaje&&<p className="aviso exito" role="status">{mensaje}</p>}</div>;}
export function Cargando({texto='Cargando tu espacio…'}:{texto?:string}){return <div className="cargando" role="status"><span className="pulso"/>{texto}</div>;}
export function Vacio({titulo,descripcion,href,accion}:{titulo:string;descripcion:string;href?:string;accion?:string}){return <div className="vacio"><span aria-hidden="true">♬</span><h3>{titulo}</h3><p>{descripcion}</p>{href&&<Link className="boton" href={href}>{accion??'Reservar un ensayo'}</Link>}</div>;}
export function Estado({estado}:{estado:string}){return <span className={`estado estado-${estado.toLowerCase()}`}>{estado.replaceAll('_',' ')}</span>;}
export function CabeceraPagina({ceja,titulo,descripcion,children}:{ceja?:string;titulo:string;descripcion?:string;children?:React.ReactNode}){return <div className="cabecera-pagina"><div>{ceja&&<p className="ceja">{ceja}</p>}<h1>{titulo}</h1>{descripcion&&<p>{descripcion}</p>}</div>{children}</div>;}
export function LimiteLista(){return <p className="nota">Se muestran hasta 200 registros devueltos por la API. Los filtros y resúmenes se aplican a esta lista.</p>;}
export function EnlaceReserva({reserva,admin=false}:{reserva:Reserva;admin?:boolean}){return <Link className="enlace" href={`${admin?'/admin':'/cliente'}/reservas/${reserva.id}`}>Ver detalle</Link>;}
export function Simulacion(){const r=useRecurso<ConfiguracionPagos>('pagos/configuracion');return <p className="simulacion">{r.datos?.modo==='manual'?<><span>PAGO MANUAL</span> Yape con verificación del administrador · mensajes de confirmación simulados</>:r.datos?.modo==='simulado'?<><span>DEMO ACADÉMICA</span> Pago de sala y mensajes simulados · alquiler externo con registro manual, sin cobro en línea</>:'Consultando modalidad de pago…'}</p>;}
