'use client';
import Link from 'next/link';
import type {Recurso} from '../../../compartido/contratos/tipos';
import {useRecurso} from '../compartido/hooks';
import {dinero} from '../compartido/formatos';
import {Avisos,Cargando,Simulacion,Vacio} from '../compartido/ui';
import {Publico} from '../compartido/navegacion';
import {EstudioArte} from './estudio';
export function DetalleSala({id}:{id:string}) {
  const r=useRecurso<Recurso[]>('salas'),s=r.datos?.find(x=>x.id===id);
  return <Publico><section className="contenedor seccion"><Link className="enlace" href="/#salas">← Todas las salas</Link><Avisos error={r.error}/>{r.error&&<button className="boton secundario" onClick={()=>void r.recargar()}>Volver a cargar sala</button>}{r.cargando?<Cargando/>:s?<><div className="sala-detalle"><EstudioArte nombre={s.nombre}/><div><p className="ceja">ENCUENTRA TU FRECUENCIA · AYACUCHO</p><h1>{s.nombre}</h1><p className="descripcion-amplia">{s.descripcion||'Elige un horario y prepara tu próximo ensayo.'}</p><span className="etiqueta">{s.categoria}</span><div className="tarifa-destacada"><strong>{dinero(s.precio_centimos)}</strong><span>por hora · duración real</span></div><Link className="boton lima" href={`/reservar?sala=${s.id}`}>Ver horarios y reservar</Link><p className="nota">La disponibilidad se comprueba para el horario que elijas.</p></div></div><section className="tarjeta sala-condiciones"><h2>Antes de subir el volumen</h2><div className="pasos-editoriales"><div><b>01 / Tu horario</b><p>Reserva desde una hora, de 06:00 a 22:00 todos los días.</p></div><div><b>02 / Tu sala</b><p>Reserva la sala por duración real. Los instrumentos para llevar fuera del local se alquilan por separado.</p></div><div><b>03 / Tu confirmación</b><p>Al crear la reserva dispones de diez minutos para iniciar el pago.</p></div></div><Simulacion/></section></>:!r.error?<Vacio titulo="Sala no disponible" descripcion="Este espacio no forma parte del catálogo activo." href="/#salas" accion="Explorar salas"/>:null}</section></Publico>;
}
