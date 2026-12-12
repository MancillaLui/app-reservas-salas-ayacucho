'use client';

import Link from 'next/link';
import {useEffect,useRef} from 'react';
import {OndaMarca} from '../compartido/ui';
import {useSesion} from '../compartido/sesion';
import {destino} from '../compartido/formatos';
import {iniciarEstudio} from './estudio-live';
import foto from './ensayo.webp';
import '../../estilos/live.css';

function Flecha(){
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" strokeWidth="2"/></svg>;
}

export function PortadaLive({precio,desde}:{precio?:number;desde:boolean}){
  const {actor,estado}=useSesion();
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>iniciarEstudio(root.current!),[]);
  return <div ref={root} className="ensaya-live">
    <section className="hero" id="inicio">
      <img className="scene" src={foto.src} alt="Ilustración de un baterista ensayando bajo luces azules" fetchPriority="high" width={foto.width} height={foto.height}/>
      <canvas aria-hidden="true"/>
      <header>
        <a className="logo" href="#inicio"><OndaMarca/>EnsayaYa</a>
        <nav aria-label="Principal">
          <Link className="active" href="#inicio">Inicio</Link>
          <Link href="#ritmo">Crea tu ritmo</Link>
          <Link href="#salas">La sala</Link>
          <Link href="/instrumentos">Instrumentos</Link>
        </nav>
        <Link className="pill" href={actor?destino(actor.role):'/ingresar'}>
          {actor?'Mi espacio':estado==='cargando'?'Mi cuenta':'Iniciar sesión'} <Flecha/>
        </Link>
      </header>
      <div className="intro">
        <div className="tag">Sala de ensayo · Ayacucho</div>
        <h1 aria-label="Tu banda. Tu espacio. Tu sonido.">Tu banda.<br/>Tu espacio.<br/><em>Tu sonido.</em></h1>
        <p>Elige la hora, reúne a tu banda y empieza a tocar.</p>
        <div className="actions">
          <Link className="pill cta" href="/reservar">Reservar sala <Flecha/></Link>
          <Link href="#salas" className="more">Conoce la sala ↓</Link>
        </div>
      </div>
      <aside className="instrument" aria-label="Batería interactiva">
        <div className="bar"><span><i className="dot"/> TOCA LA BATERÍA</span><Link href="#ritmo">Editar ritmo ↓</Link></div>
        <div className="pads"/>
      </aside>
      <div className="facts">
        <div><span className="label">{desde?'Desde':'Tarifa'}</span><strong>{precio==null?'Consultar':<>S/ {Number((precio/100).toFixed(2))} <small>por hora</small></>}</strong></div>
        <div><span className="label">Todos los días</span><strong>06:00 – 22:00</strong></div>
        <div><span className="label">Reserva mínima</span><strong>1 hora</strong></div>
        <button className="beat" aria-label="Reproducir ritmo de batería" aria-pressed="false" title="Escuchar ritmo de batería">
          <span className="play"><svg viewBox="0 0 20 20"><path d="M4 2L18 10 4 18Z"/></svg></span><span className="wave"/>
        </button>
      </div>
    </section>
    <section id="ritmo">
      <div className="tag">Estudio interactivo</div>
      <h2>Crea tu <em>ritmo.</em></h2>
      <p>Activa los golpes en la cuadrícula y pulsa reproducir. También puedes tocar encima con A, S, D y F.</p>
      <div className="console">
        <div className="tools">
          <button className="pill cta start">Reproducir</button>
          <label><output>108 BPM</output><input type="range" min="65" max="165" defaultValue="108" aria-label="Tempo en pulsos por minuto"/></label>
          <button className="pill reset">Restablecer</button>
        </div>
        <div className="grid" role="group" aria-label="Patrón de ocho pasos"/>
      </div>
      <Link className="more" href="#inicio">Volver a la portada ↑</Link>
    </section>
  </div>;
}
