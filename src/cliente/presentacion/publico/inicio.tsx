'use client';
import Link from 'next/link';
import type {Recurso} from '../../../compartido/contratos/tipos';
import {useRecurso} from '../compartido/hooks';
import {dinero} from '../compartido/formatos';
import {Avisos,Cargando,Simulacion,Vacio} from '../compartido/ui';
import {Marca} from '../compartido/ui';
import {PortadaLive} from './portada-live';
import {ArteMusical} from './arte';
import {EstudioArte} from './estudio';
export function Inicio(){
  const {datos:salas,cargando,error,recargar}=useRecurso<Recurso[]>('salas');
  const {datos:equipos}=useRecurso<Recurso[]>('instrumentos');
  const precio=salas?.length?Math.min(...salas.map(s=>s.precio_centimos)):undefined;
  return <><main><PortadaLive precio={precio} desde={(salas?.length??0)>1}/>
    <div className="cinta-musical" aria-hidden="true"><span>ENCUENTRA TU RITMO</span><i>✳</i><span>ARMA TU SET</span><i>✳</i><span>HAZLO SONAR</span><i>✳</i><span>EnsayaYa AYACUCHO</span></div>
    <section className="contenedor seccion" id="salas"><div className="titulo-seccion"><div><p className="ceja">UN ESPACIO PARA CADA SONIDO</p><h2>Aquí empieza<br/>tu próximo ensayo.</h2></div><p>Consulta los horarios y reserva tu sala por duración real. Los instrumentos externos se alquilan en un pedido independiente.</p></div><Avisos error={error}/>{error&&<button className="boton secundario" onClick={()=>void recargar()}>Volver a cargar salas</button>}{cargando?<Cargando texto="Preparando las salas…"/>:salas?.length?<div className="salas-inicio">{salas.map((s,i)=><article className={`sala-presentacion tono-${i%2}`} key={s.id}><EstudioArte nombre={s.nombre} tono={i}/><div className="sala-contenido"><p className="ceja">TU ESPACIO DE ENSAYO</p><div className="linea-titulo"><h3>{s.nombre}</h3><p><strong>{dinero(s.precio_centimos)}</strong><small>por hora</small></p></div><p>{s.descripcion||'Prepara tu próximo ensayo con tu banda.'}</p><Link className="enlace ficha-sala" href={`/salas/${s.id}`}>Conocer la sala →</Link><Link className="boton secundario" href={`/reservar?sala=${s.id}`}>Ver horarios y reservar</Link></div></article>)}</div>:<Vacio titulo="Estamos preparando los espacios" descripcion="El catálogo de salas aparecerá aquí cuando esté disponible."/>}</section>
    <section className="set-seccion"><div className="contenedor set-interior"><div><p className="ceja">DALE FORMA A TU SONIDO</p><h2>Tu sala.<br/>Tu banda.<br/><span>Tu set completo.</span></h2><p>Lleva instrumentos fuera del local con una solicitud independiente, tarifa por evento y retiro presencial.</p><Link className="boton" href="/instrumentos">Alquilar instrumentos</Link></div><div className="set-lista">{equipos?.length?equipos.map((e,i)=><div key={e.id}><span className="set-icono" aria-hidden="true">{['♩','♫','♬'][i%3]}</span><div><h3>{e.nombre}</h3><p>{e.categoria} · {dinero(e.precio_evento_centimos??0)} por evento de hasta 24 h</p></div></div>):<ArteMusical compacto/>}</div></div></section>
    <section className="contenedor seccion pasos-inicio"><div><p className="ceja">DE LA IDEA AL ENSAYO</p><h2>Menos mensajes.<br/>Más música.</h2></div><div><article><span>◷</span><h3>Encuentra el momento</h3><p>Consulta el calendario y elige un horario disponible para tu banda.</p></article><article><span>♫</span><h3>Completa tu set</h3><p>Selecciona la sala y revisa el importe antes de reservar. Los instrumentos se alquilan aparte.</p></article><article><span>✳</span><h3>Deja todo listo</h3><p>Completa el pago siguiendo las instrucciones y consulta el estado de tu reserva.</p></article></div><Simulacion/></section></main><footer className="pie"><Marca/><p>Tu espacio. Tu banda. Tu sonido.</p><Link href="/docs">Documentación API</Link></footer></>;
}
