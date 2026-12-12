'use client';
import Link from 'next/link';
import type {Reserva} from '../../../compartido/contratos/tipos';
import {useRecurso,usePaginado} from '../compartido/hooks';
import {Estado,Avisos,CabeceraPagina,Cargando,Vacio} from '../compartido/ui';
import {TablaReservas} from '../reservas/lista';
import {Icono} from '../compartido/icono';
import {fecha} from '../compartido/formatos';
export function InicioCliente(){
  const r=usePaginado<Reserva>('reservas?estado=ACTIVAS&orden=proximas&desde='+new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(new Date()));const proximas=(r.datos??[]).filter(x=>Date.parse(x.fin)>Date.now()&&['PENDIENTE','PROCESANDO','CONFIRMADA'].includes(x.estado)).sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio));
  const pendiente=proximas.find(x=>x.estado==='PENDIENTE');
  return <><CabeceraPagina ceja="BIENVENIDO A TU ESPACIO" titulo="Hola, ¿cuándo ensayamos?" descripcion="Reserva tu sala y encuentra aquí todo lo necesario para tu próximo ensayo."/>{pendiente&&<section className="aviso aviso-pendiente"><div><strong>Tienes una reserva pendiente de pago</strong><p>Completa el pago antes de su vencimiento para conservar el horario.</p></div><Link className="boton" href={`/cliente/reservas/${pendiente.id}`}>Completar pago</Link></section>}{r.cargando||r.error?null:proximas[0]?<section className="proximo-ensayo"><div><p className="ceja">TU PRÓXIMO ENSAYO · LIMA</p><Estado estado={proximas[0].estado}/><h2>{proximas[0].sala_nombre??'Tu sala de ensayo'}</h2><p className="fecha-proxima">{fecha(proximas[0].inicio)}</p><p>Hasta {fecha(proximas[0].fin)}</p><div className="acciones"><Link className="boton lima" href={`/cliente/reservas/${proximas[0].id}`}>{proximas[0].estado==='PENDIENTE'?'Revisar y pagar':'Gestionar mi ensayo'}</Link><Link className="enlace" href="/reservar">Preparar otro ensayo →</Link></div></div></section>:<section className="cliente-destacado"><div><p className="ceja">TU PRÓXIMA CANCIÓN TE ESPERA</p><h2>Tu banda pone la música.<br/><em>Nosotros, el espacio.</em></h2><Link className="boton" href="/reservar">Reservar sala</Link></div></section>}
    <nav className="accesos-estudio" aria-label="Atajos del músico">
      <Link href="/cliente/reservas"><Icono tipo="agenda"/><span>Consultar agenda</span><Icono tipo="flecha"/></Link>
      <Link href="/instrumentos"><Icono tipo="nota"/><span>Alquilar instrumentos</span><Icono tipo="flecha"/></Link>
      <Link href="/cliente/alquileres"><Icono tipo="equipo"/><span>Seguir alquileres</span><Icono tipo="flecha"/></Link>
      <Link href="/#ritmo"><Icono tipo="onda"/><span>Crea tu ritmo</span><Icono tipo="flecha"/></Link>
    </nav>
    <div className="linea-titulo margen-seccion"><div><p className="ceja">LO QUE VIENE</p><h2>Tus próximos ensayos</h2></div><Link className="enlace" href="/cliente/reservas">Ver todas mis reservas</Link></div><section className="tarjeta"><Avisos error={r.error}/>{r.cargando?<Cargando/>:proximas.length?<TablaReservas lista={proximas.slice(0,5)}/>:<Vacio titulo="El próximo ensayo lo eliges tú" descripcion="Encuentra una sala libre y prepara tu primera sesión." href="/reservar"/>}<p className="nota">Se muestran hasta cinco ensayos de la primera página de reservas activas.</p></section></>;
}
