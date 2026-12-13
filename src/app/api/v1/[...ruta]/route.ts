import {leerJsonLimitado,limitarEscritura} from '../../../../servidor/infraestructura/solicitudes/proteccion';
import {configuracionPagos} from '../../../../servidor/modulos/pagos/infraestructura/configuracion';
import { NextRequest,NextResponse } from 'next/server';
import {registrarErrorApi} from '../../../../servidor/infraestructura/observabilidad/errores';
import { ZodError,z } from 'zod';
import { servicios } from '../../../../servidor/composicion';
import { AppError,exigir } from '../../../../compartido/dominio/errores';
import { intervalo,reservaSchema,recursoSchema,pagoSchema,motivoSchema,bloqueoSchema,reprogramacionSchema,reporteSchema,paginaReservas,paginaAlquileres,paginaPagos,paginaNotificaciones,paginaCatalogo,paginaBloqueos,reportePagoManualSchema,revisionPagoManualSchema,uuid } from '../../../../servidor/modulos/reservas/presentacion/schemas';
import { openapi } from '../../../../servidor/documentacion/openapi';
import {solicitudAlquilerSchema,accionAlquilerSchema,observacionesSchema} from '../../../../servidor/modulos/alquileres/presentacion/schemas';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const body=leerJsonLimitado;
async function dispatch(req:NextRequest,context:{params:Promise<{ruta:string[]}>}) {
  try {
    const {ruta}=await context.params; const path=ruta.join('/'),method=req.method;
    const ok=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
    if(method==='GET'&&path==='pagos/configuracion')return ok(configuracionPagos());
    if(method==='GET'&&path==='openapi') return ok(openapi);
    if(method==='GET'&&path==='health') {
      await servicios().db.query('SELECT 1');
      return ok({status:'ok',pagos:configuracionPagos().modo==='manual'?'manual':'simulados',mensajeria:'simulada'});
    }
    const s=servicios();
    if(method==='GET'&&(path==='salas'||path==='equipos')) return ok(await s.catalogo.listar(path,req.nextUrl.searchParams.get('categoria')??undefined));
    if(method==='GET'&&path==='disponibilidad') {
      const input=intervalo.parse(Object.fromEntries(req.nextUrl.searchParams));
      return ok(await s.catalogo.disponibilidad(input.inicio,input.fin));
    }
    if(method==='GET'&&path==='calendario') {
      const input=z.object({salaId:uuid,fecha:z.iso.date()}).strict().parse(Object.fromEntries(req.nextUrl.searchParams));
      return ok(await s.catalogo.calendario(input.salaId,input.fecha));
    }
    if(method==='GET'&&path==='instrumentos')return ok(await s.alquileres.instrumentos());
    if(method==='GET'&&path==='instrumentos/disponibilidad'){const i=intervalo.parse(Object.fromEntries(req.nextUrl.searchParams));return ok(await s.alquileres.disponibilidad(i.inicio,i.fin));}
    const actor=await s.usuarios.autenticar(req.headers.get('authorization'));
    if(method!=='GET')limitarEscritura(actor.id);
    if(method==='GET'&&path==='yo') return ok(actor);
    if(path==='alquileres'&&method==='GET')return ok(await s.alquileres.pagina(actor,paginaAlquileres.parse(Object.fromEntries(req.nextUrl.searchParams))));
    if(path==='alquileres'&&method==='POST')return ok(await s.alquileres.crear(actor,solicitudAlquilerSchema.parse(await body(req))),201);
    if(ruta[0]==='alquileres'&&ruta.length===2&&method==='GET')return ok(await s.alquileres.obtener(actor,uuid.parse(ruta[1])));
    if(ruta[0]==='alquileres'&&ruta.length===3&&ruta[2]==='cancelar'&&method==='POST')return ok(await s.alquileres.actuar(actor,uuid.parse(ruta[1]),'cancelar',observacionesSchema.parse(await body(req)).observaciones));
    if(path==='reservas') {
      if(method==='GET') return ok(await s.reservas.pagina(actor,paginaReservas.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(method==='POST') return ok(await s.reservas.crear(actor,reservaSchema.parse(await body(req))),201);
    }
    if(ruta[0]==='reservas'&&ruta[1]) {
      const id=uuid.parse(ruta[1]);
      if(ruta.length===2&&method==='GET') return ok(await s.reservas.obtener(actor,id));
      if(ruta.length===3&&ruta[2]==='reprogramacion'&&method==='POST') return ok(await s.reservas.reprogramar(actor,id,reprogramacionSchema.parse(await body(req))));
      if(ruta.length===3&&ruta[2]==='inasistencia'&&method==='POST') return ok(await s.reservas.registrarInasistencia(actor,id));
      if(ruta.length===3&&ruta[2]==='cancelacion'&&method==='POST') return ok(await s.reservas.cancelar(actor,id,motivoSchema.parse(await body(req)).motivo));
      if(ruta.length===3&&ruta[2]==='pago'&&method==='GET')return ok(await s.reservas.estadoPago(actor,id));
      if(ruta.length===3&&ruta[2]==='pago-manual'&&method==='POST'){
        const config=configuracionPagos();exigir(config.modo==='manual',403,'PAGO_MANUAL_NO_HABILITADO','El pago manual no está habilitado.');
        const clave=z.string().min(8).max(120).parse(req.headers.get('idempotency-key'));
        return ok(await s.pagosManuales.reportar(actor,id,clave,reportePagoManualSchema.parse(await body(req,4200000)),config));
      }
      if(ruta.length===3&&ruta[2]==='pago'&&method==='POST') {
        exigir(configuracionPagos().modo==='simulado',403,'SIMULADOR_DESHABILITADO','Utiliza el reporte de pago manual.');
        const clave=z.string().min(8).max(120).parse(req.headers.get('idempotency-key'));
        const input=pagoSchema.parse(await body(req));
        const dbUrl=s.db.pool.options.connectionString;
        const demo=process.env.DEMO_ESCENARIOS==='true'&&!!dbUrl&&['localhost','127.0.0.1'].includes(new URL(dbUrl).hostname);
        exigir(demo||(input.escenario==='aprobado'&&input.mensaje==='normal'),403,'DEMO_NO_HABILITADA','Los escenarios avanzados solo están disponibles en la demo local.');
        return ok(await s.reservas.pagar(actor,id,clave,input.escenario,input.mensaje));
      }
    }
    if(ruta[0]==='admin') {
      exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');
      if(ruta[1]==='catalogo'&&ruta.length===3&&method==='GET')return ok(await s.listadosAdmin.pagina(actor,z.enum(['salas','equipos']).parse(ruta[2]),paginaCatalogo.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(path==='admin/bloqueos/pagina'&&method==='GET')return ok(await s.listadosAdmin.pagina(actor,'bloqueos',paginaBloqueos.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(path==='admin/operacion'&&method==='GET') {
        const worker=(await s.db.query('SELECT ultimo_inicio,ultimo_exito,tareas FROM operacion_worker WHERE nombre=$1',['principal'])).rows[0]??null;
        return ok({worker,pool:{total:s.db.pool.totalCount,libres:s.db.pool.idleCount,esperando:s.db.pool.waitingCount,maximo:s.db.maxConexiones},fecha:new Date().toISOString()});
      }
      if(path==='admin/alquileres'&&method==='GET')return ok(await s.alquileres.pagina(actor,paginaAlquileres.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(ruta[1]==='alquileres'&&ruta.length===4&&method==='POST')return ok(await s.alquileres.actuar(actor,uuid.parse(ruta[2]),accionAlquilerSchema.parse(ruta[3]),observacionesSchema.parse(await body(req)).observaciones));
      if(path==='admin/reportes'&&method==='GET') {const input=reporteSchema.parse(Object.fromEntries(req.nextUrl.searchParams));return ok(await s.admin.reportes(actor,input.desde,input.hasta));}
      if(ruta[1]==='salas'||ruta[1]==='equipos') {
        const tipo=ruta[1];
        if(ruta.length===2&&method==='GET') return ok(await s.catalogo.listar(tipo,undefined,true));
        if(ruta.length===2&&method==='POST') return ok(await s.catalogo.guardar(actor,tipo,recursoSchema.parse(await body(req))),201);
        if(ruta.length===3) {
          const id=uuid.parse(ruta[2]);
          if(method==='PUT') return ok(await s.catalogo.guardar(actor,tipo,recursoSchema.parse(await body(req)),id));
          if(method==='DELETE') { await s.catalogo.eliminar(actor,tipo,id); return new NextResponse(null,{status:204}); }
        }
      }
      if(path==='admin/reservas'&&method==='GET') return ok(await s.reservas.pagina(actor,paginaReservas.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(path==='admin/bloqueos'&&method==='GET') return ok(await s.admin.bloqueos(actor));
      if(path==='admin/bloqueos'&&method==='POST') return ok(await s.admin.crearBloqueo(actor,bloqueoSchema.parse(await body(req))),201);
      if(ruta[1]==='bloqueos'&&ruta.length===3&&method==='DELETE') { await s.admin.desbloquear(actor,uuid.parse(ruta[2])); return new NextResponse(null,{status:204}); }
      if(ruta[1]==='pagos'&&ruta.length===4&&ruta[3]==='comprobante'&&method==='GET')return ok({imagen:await s.pagosManuales.comprobante(actor,uuid.parse(ruta[2]))});
      if(ruta[1]==='pagos'&&ruta.length===4&&ruta[3]==='revision-manual'&&method==='POST')return ok(await s.pagosManuales.revisar(actor,uuid.parse(ruta[2]),revisionPagoManualSchema.parse(await body(req))));
      if(path==='admin/pagos/pagina'&&method==='GET')return ok(await s.admin.paginaPagos(actor,paginaPagos.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(path==='admin/notificaciones/pagina'&&method==='GET')return ok(await s.admin.paginaNotificaciones(actor,paginaNotificaciones.parse(Object.fromEntries(req.nextUrl.searchParams))));
      if(path==='admin/pagos'&&method==='GET') return ok(await s.admin.pagos(actor));
      if(ruta[1]==='pagos'&&ruta[3]==='conciliacion'&&ruta.length===4&&method==='POST') return ok(await s.admin.conciliar(actor,uuid.parse(ruta[2]),z.object({aprobado:z.boolean()}).strict().parse(await body(req)).aprobado));
      if(path==='admin/notificaciones'&&method==='GET') return ok(await s.admin.notificaciones(actor));
    }
    throw new AppError(404,'RUTA_NO_ENCONTRADA','Ruta o método no disponible.');
  } catch(error) {
    if(error instanceof ZodError) return NextResponse.json({error:{code:'VALIDACION',message:'Revisa los datos enviados.',detalles:error.issues}},{status:400});
    if(error instanceof AppError) return NextResponse.json({error:{code:error.code,message:error.message}},{status:error.status});
    const code=(error as {code?:string})?.code;
    if(code==='23P01') return NextResponse.json({error:{code:'SALA_OCUPADA',message:'El horario se superpone con una reserva o bloqueo.'}},{status:409});
    registrarErrorApi(error);
    return NextResponse.json({error:{code:'SERVICIO_NO_DISPONIBLE',message:'No fue posible completar la operación. Revisa la conexión y configuración del servidor.'}},{status:503});
  }
}
export {dispatch as GET,dispatch as POST,dispatch as PUT,dispatch as DELETE};
