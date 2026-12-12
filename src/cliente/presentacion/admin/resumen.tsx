'use client';
import Link from 'next/link';
import type {Reserva} from '../../../compartido/contratos/tipos';
import {Icono,type Simbolo} from '../compartido/icono';
import {useRecurso,usePaginado} from '../compartido/hooks';
import {Avisos,CabeceraPagina,Cargando,Vacio} from '../compartido/ui';
import {TablaReservas} from '../reservas/lista';
export function ResumenAdmin(){
  const operacion=useRecurso<{worker:{ultimo_exito:string|null;tareas:number}|null}>('admin/operacion');
  const r=usePaginado<Reserva>('admin/reservas?estado=ACTIVAS&orden=proximas&desde='+new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(new Date()));const lista=r.datos??[];
  const proximas=lista.filter(x=>Date.parse(x.fin)>Date.now()&&['CONFIRMADA','PENDIENTE','PROCESANDO'].includes(x.estado)).sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio));
  const metricas:[string,number,Simbolo][]=[
    ['Reservas en la lista',lista.length,'agenda'],
    ['Confirmadas',lista.filter(x=>x.estado==='CONFIRMADA').length,'listo'],
    ['Pendientes de pago',lista.filter(x=>x.estado==='PENDIENTE').length,'reloj'],
    ['En procesamiento',lista.filter(x=>x.estado==='PROCESANDO').length,'onda']
  ];
  const accesos:[string,string,Simbolo][]=[
    ['/admin/reservas','Abrir agenda','agenda'],
    ['/admin/pagos','Revisar pagos pendientes','pago'],
    ['/admin/alquileres','Solicitudes y devoluciones','equipo'],
    ['/admin/reportes','Reportes de todo el período','reporte']
  ];
  return <>
    <CabeceraPagina ceja="EL ESTUDIO, EN UN VISTAZO" titulo="Todo a tiempo. Todo en su lugar." descripcion="Consulta los próximos ensayos y revisa los pagos de tu sala.">
      <button className="boton secundario" disabled={r.cargando||operacion.cargando} onClick={()=>{void r.recargar();void operacion.recargar();}}>Actualizar resumen</button>
    </CabeceraPagina>
    <Avisos error={r.error}/>
    {r.cargando?<Cargando/>:!r.error&&<>
      <section className="metricas pulso-admin" aria-label="Reservas activas de la página">
        {metricas.map(([nombre,n,icon])=>
          <article className="tarjeta metrica" key={nombre}>
            <div><p>{nombre}</p><strong>{n}</strong></div><span><Icono tipo={icon}/></span>
            <div className="nivel" aria-hidden="true"><i style={{width:(lista.length?n/lista.length*100:0)+'%'}}/></div>
          </article>)}
      </section>
      <p className="nota">Indicadores de la primera página de reservas activas, con un máximo de 25 registros.</p>
      <nav className="accesos-estudio" aria-label="Atajos del estudio">
        {accesos.map(([href,label,icon])=><Link key={href} href={href}><Icono tipo={icon}/><span>{label}</span><Icono tipo="flecha"/></Link>)}
      </nav>
      <div className="linea-titulo margen-seccion"><h2>Próximas reservas</h2><Link className="enlace" href="/admin/reservas">Ver agenda completa</Link></div>
      <section className="tarjeta">{proximas.length?<TablaReservas lista={proximas.slice(0,6)} admin/>:<Vacio titulo="La agenda está tranquila" descripcion="Las próximas reservas activas aparecerán aquí."/>}</section>
    </>}
    <section className="estado-operativo" aria-label="Estado operativo">
      <Icono tipo="onda"/><strong>Procesamiento periódico</strong>
      <span>{operacion.cargando?'Consultando…':operacion.error?'No se pudo consultar el estado del servicio.':operacion.datos?.worker?.ultimo_exito?'Última ejecución correcta: '+new Date(operacion.datos.worker.ultimo_exito).toLocaleString('es-PE',{timeZone:'America/Lima'}):'Sin ejecución registrada. Revisa la configuración del worker.'}</span>
    </section>
  </>;
}
