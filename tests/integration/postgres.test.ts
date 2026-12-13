import {esquemaPruebas} from './esquema';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { Database } from '../../src/servidor/infraestructura/persistencia/database';
import { crearServicios } from '../../src/servidor/composicion';
import { UsuariosService } from '../../src/servidor/modulos/usuarios';
import { tick } from '../../src/servidor/infraestructura/tareas/worker';
import type { Actor,Reserva } from '../../src/compartido/contratos/tipos';
import {leerReserva} from '../../src/servidor/modulos/reservas/infraestructura/pg-reserva-repository';
import { AppError } from '../../src/compartido/dominio/errores';
let mockServices:ReturnType<typeof crearServicios>;
jest.mock('../../src/servidor/composicion',()=>{const actual=jest.requireActual('../../src/servidor/composicion');return {...actual,servicios:()=>mockServices};});
import { GET,POST,DELETE,PUT } from '../../src/app/api/v1/[...ruta]/route';
const cliente:Actor={id:'30000000-0000-4000-8000-000000000001',role:'CLIENTE'},otro:Actor={id:'30000000-0000-4000-8000-000000000002',role:'CLIENTE'},admin:Actor={id:'30000000-0000-4000-8000-000000000003',role:'ADMIN'};
const s1='10000000-0000-4000-8000-000000000001',s2='10000000-0000-4000-8000-000000000002',eq='20000000-0000-4000-8000-000000000001';
let db:Database;
function input(salaId=s1,equipos:{equipoId:string;cantidad:number}[]=[]) {const start=new Date(Date.now()+86400000*2);start.setUTCHours(15,0,0,0);return {salaId,inicio:start.toISOString(),fin:new Date(start.getTime()+3600000).toISOString(),equipos};}
async function request(path:string,method='GET',data?:unknown,token?:string,headers:Record<string,string>={}) {
  const req=new NextRequest(`http://localhost/api/v1/${path}`,{method,headers:{...(token?{Authorization:`Bearer ${token}`} :{}),...(data?{'Content-Type':'application/json'}:{}),...headers},...(data?{body:JSON.stringify(data)}:{})});
  const route={GET,POST,DELETE,PUT}[method as 'GET'];
  return route(req,{params:Promise.resolve({ruta:path.split('?')[0].split('/')})});
}
beforeAll(async()=>{
  const url=process.env.TEST_DATABASE_URL;
  if(!url||!new URL(url).pathname.endsWith('_test'))throw new Error('Usa npm run test:integration:local o configura TEST_DATABASE_URL con una base desechable cuyo nombre termine en _test.');
  db=new Database(url,process.env.TEST_DATABASE_SSL);
  await esquemaPruebas(db);
  mockServices=crearServicios(db);
  mockServices.usuarios=new UsuariosService({autenticar:async token=>{if(token==='cliente')return cliente;if(token==='otro')return otro;if(token==='admin')return admin;throw new AppError(401,'TOKEN_INVALIDO','Token inválido de prueba.');}});
});
beforeEach(async()=>{
 process.env.DEMO_ESCENARIOS='true';
  await db.query('TRUNCATE notificaciones,pagos,reserva_equipos,reservas,equipos,salas,perfiles CASCADE');
  for(const a of [cliente,otro,admin])await db.query('INSERT INTO perfiles(id,rol) VALUES($1,$2)',[a.id,a.role]);
  await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES($1,'Wari',3000),($2,'Huamanga',4500)",[s1,s2]);
  await db.query("INSERT INTO equipos(id,nombre,categoria,precio_centimos,stock) VALUES($1,'Micrófono','Voces',1000,1)",[eq]);
  // Each test gets a fresh per-process cache and the same deterministic identity adapter.
  const usuarios=mockServices.usuarios;mockServices={...crearServicios(db),usuarios};
});
afterAll(async()=>{if(db)await db.pool.end();});

// Fixture de compatibilidad: representa datos guardados antes de separar los instrumentos.
// No es una vía de creación de reservas del producto ni prueba de asignación actual.
async function crearHistorica(actor:Actor,i:ReturnType<typeof input>) {return db.transaction(async c=>{
 const id=randomUUID(),total=Math.round((Date.parse(i.fin)-Date.parse(i.inicio))/3600000*3000)+i.equipos.reduce((n,x)=>n+x.cantidad*1000,0);
 await c.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos,vence_en) VALUES($1,$2,$3,$4,$5,'PENDIENTE',$6,now()+interval '10 minutes')",[id,actor.id,i.salaId,i.inicio,i.fin,total]);
 for(const e of i.equipos)await c.query('INSERT INTO reserva_equipos VALUES($1,$2,$3,1000)',[id,e.equipoId,e.cantidad]);return leerReserva(c,id);
});}
test('sala a S20 calcula 90 minutos S30 y conserva vencimiento',async()=>{await db.query('UPDATE salas SET precio_centimos=2000 WHERE id=$1',[s1]);const i=input();i.fin=new Date(Date.parse(i.inicio)+5400000).toISOString();const r=await mockServices.reservas.crear(cliente,i);expect(r.total_centimos).toBe(3000);expect(r.estado).toBe('PENDIENTE');expect(Date.parse(r.vence_en!)-Date.now()).toBeGreaterThan(590000);});
test('20 solicitudes simultáneas a la misma sala: exactamente una gana',async()=>{const resultados=await Promise.allSettled(Array.from({length:20},()=>mockServices.reservas.crear(cliente,input())));expect(resultados.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect((await db.query('SELECT count(*)::int AS n FROM reservas')).rows[0].n).toBe(1);});
test('nuevas reservas rechazan instrumentos en servicio y REST',async()=>{const i=input(s1,[{equipoId:eq,cantidad:1}]);expect(()=>mockServices.reservas.crear(cliente,i)).toThrow();expect((await request('reservas','POST',i,'cliente')).status).toBe(400);});
test('la restricción SQL impide cruces incluso sin el servicio',async()=>{const r=await mockServices.reservas.crear(cliente,input());await expect(db.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos) VALUES($1,$2,$3,$4,$5,'CONFIRMADA',3000)",[randomUUID(),cliente.id,s1,r.inicio,r.fin])).rejects.toMatchObject({code:'23P01'});});
test('intervalos consecutivos comparten sala sin conflicto',async()=>{const i=input();await mockServices.reservas.crear(cliente,i);const siguiente={...i,inicio:i.fin,fin:new Date(Date.parse(i.fin)+3600000).toISOString()};expect((await mockServices.reservas.crear(cliente,siguiente)).estado).toBe('PENDIENTE');});
test('ocupación de equipos históricos usa el pico y no suma consecutivos',async()=>{await db.query('UPDATE equipos SET stock=2 WHERE id=$1',[eq]);const i=input(s1,[{equipoId:eq,cantidad:1}]);await crearHistorica(cliente,i);await crearHistorica(cliente,{...i,inicio:i.fin,fin:new Date(Date.parse(i.fin)+3600000).toISOString()});const d=await mockServices.catalogo.disponibilidad(i.inicio,new Date(Date.parse(i.fin)+3600000).toISOString());expect(d.equipos[0].disponible).toBe(1);});
test('pago aprobado persiste confirmación y comprobante atómicamente',async()=>{const r=await mockServices.reservas.crear(cliente,input());expect((await mockServices.reservas.pagar(cliente,r.id,'clave-123','aprobado','normal')).estado).toBe('CONFIRMADA');expect((await db.query('SELECT estado FROM notificaciones WHERE reserva_id=$1',[r.id])).rows[0].estado).toBe('PENDIENTE');});
test('pago rechazado libera sala y equipo',async()=>{const i=input(s1,[{equipoId:eq,cantidad:1}]),r=await crearHistorica(cliente,i);expect((await mockServices.reservas.pagar(cliente,r.id,'clave-123','rechazado','normal')).estado).toBe('CANCELADA');expect((await mockServices.reservas.crear(otro,{...i,equipos:[]})).estado).toBe('PENDIENTE');});
test('pagos simultáneos e idempotencia producen un único intento',async()=>{const r=await mockServices.reservas.crear(cliente,input());await Promise.allSettled(Array.from({length:10},()=>mockServices.reservas.pagar(cliente,r.id,'clave-123','aprobado','normal')));expect((await db.query('SELECT count(*)::int AS n FROM pagos')).rows[0].n).toBe(1);expect((await mockServices.reservas.pagar(cliente,r.id,'clave-123','fallo','normal')).estado).toBe('CONFIRMADA');});
test('resultado incierto no libera ni repite el cobro; admin concilia',async()=>{const r=await mockServices.reservas.crear(cliente,input());await expect(mockServices.reservas.pagar(cliente,r.id,'clave-123','fallo','normal')).rejects.toMatchObject({code:'PAGO_INCIERTO'});await expect(mockServices.reservas.crear(otro,input())).rejects.toMatchObject({status:409});await expect(mockServices.reservas.pagar(cliente,r.id,'otra-clave','aprobado','normal')).rejects.toMatchObject({status:409});const pago=(await mockServices.admin.pagos(admin))[0];expect((await mockServices.admin.conciliar(admin,pago.id,true)).estado).toBe('CONFIRMADA');});
test('worker expira pendientes y libera cantidades',async()=>{const i=input(s1,[{equipoId:eq,cantidad:1}]),r=await crearHistorica(cliente,i);await db.query("UPDATE reservas SET vence_en=now()-interval '1 second' WHERE id=$1",[r.id]);await tick(db);expect((await mockServices.reservas.obtener(cliente,r.id)).estado).toBe('EXPIRADA');await expect(mockServices.reservas.crear(cliente,{...i,equipos:[]})).resolves.toBeDefined();});
test('worker no expira pagos en proceso tras un reinicio del servicio',async()=>{const r=await mockServices.reservas.crear(cliente,input());await expect(mockServices.reservas.pagar(cliente,r.id,'clave-123','fallo','normal')).rejects.toBeDefined();await tick(db);const reabierto=crearServicios(db);expect((await reabierto.reservas.obtener(cliente,r.id)).estado).toBe('PROCESANDO');});
test('fallo de mensajería no altera reserva y registra fallo de entrega',async()=>{const r=await mockServices.reservas.crear(cliente,input());await mockServices.reservas.pagar(cliente,r.id,'clave-123','aprobado','fallo');await tick(db);expect((await mockServices.reservas.obtener(cliente,r.id)).estado).toBe('CONFIRMADA');expect((await mockServices.admin.notificaciones(admin))[0].estado).toBe('FALLIDA');});
test('demora de mensajería ocurre después de responder al pago',async()=>{const r=await mockServices.reservas.crear(cliente,input());const t=Date.now();await mockServices.reservas.pagar(cliente,r.id,'clave-123','aprobado','demora');expect(Date.now()-t).toBeLessThan(1500);expect((await mockServices.admin.notificaciones(admin))[0].estado).toBe('PENDIENTE');await tick(db);expect((await mockServices.admin.notificaciones(admin))[0].estado).toBe('ENVIADA');});
test('cancelación de pago confirmado libera recursos y registra reembolso',async()=>{const i=input(s1,[{equipoId:eq,cantidad:1}]),r=await crearHistorica(cliente,i);await mockServices.reservas.pagar(cliente,r.id,'clave-123','aprobado','normal');await mockServices.reservas.cancelar(cliente,r.id,'Cambio de planes');expect((await mockServices.admin.pagos(admin))[0].reembolso_pendiente).toBe(true);expect((await mockServices.reservas.crear(otro,{...i,equipos:[]})).estado).toBe('PENDIENTE');});
test('cliente ajeno no ve ni cancela ni paga la reserva',async()=>{const r=await mockServices.reservas.crear(cliente,input());await expect(mockServices.reservas.obtener(otro,r.id)).rejects.toMatchObject({status:403});await expect(mockServices.reservas.cancelar(otro,r.id,'Motivo')).rejects.toMatchObject({status:403});await expect(mockServices.reservas.pagar(otro,r.id,'clave-123','aprobado','normal')).rejects.toMatchObject({status:403});});
test('bloqueo manual impide reservar; desbloquear vuelve a habilitar',async()=>{const i=input(),b=await mockServices.admin.crearBloqueo(admin,{...i,motivo:'Mantenimiento'});await expect(mockServices.reservas.crear(cliente,i)).rejects.toMatchObject({status:409});await mockServices.admin.desbloquear(admin,b.id);expect((await mockServices.reservas.crear(cliente,i)).estado).toBe('PENDIENTE');});
test('no bloquea una sala con reservas existentes',async()=>{const i=input();await mockServices.reservas.crear(cliente,i);await expect(mockServices.admin.crearBloqueo(admin,{...i,motivo:'Mantenimiento'})).rejects.toMatchObject({code:'23P01'});});
test('CRUD invalida caché y no desactiva recursos comprometidos',async()=>{await mockServices.catalogo.listar('salas');const datos={nombre:'Sala renovada',categoria:'Sala',precio_centimos:5000,stock:1,activo:true,descripcion:'Actualizada'};await mockServices.catalogo.guardar(admin,'salas',datos,s1);expect((await mockServices.catalogo.listar('salas')).find(r=>r.id===s1)?.precio_centimos).toBe(5000);await mockServices.reservas.crear(cliente,input());await expect(mockServices.catalogo.eliminar(admin,'salas',s1)).rejects.toMatchObject({status:409});});
test('REST rechaza sesión ausente e inválida',async()=>{expect((await request('reservas')).status).toBe(401);expect((await request('reservas','GET',undefined,'invalid')).status).toBe(401);});
test('REST rechaza cliente en ruta administrativa',async()=>{expect((await request('admin/pagos','GET',undefined,'cliente')).status).toBe(403);});
test('REST crea reserva, consulta y devuelve conflicto sobre el mismo horario',async()=>{const response=await request('reservas','POST',input(),'cliente');expect(response.status).toBe(201);const r=await response.json() as Reserva;expect((await request(`reservas/${r.id}`,'GET',undefined,'cliente')).status).toBe(200);expect((await request(`reservas/${r.id}`,'GET',undefined,'otro')).status).toBe(403);expect((await request('reservas','POST',input(),'otro')).status).toBe(409);});
test('REST rechaza suplantación y precio enviado por el navegador',async()=>{expect((await request('reservas','POST',{...input(),clienteId:otro.id,total:1},'cliente')).status).toBe(400);});
test('REST publica Swagger y disponibilidad con cantidades reales',async()=>{expect((await request('openapi')).status).toBe(200);const i=input(s1,[{equipoId:eq,cantidad:1}]);await crearHistorica(cliente,i);const result=await request(`disponibilidad?${new URLSearchParams({inicio:i.inicio,fin:i.fin})}`);expect(result.status).toBe(200);const data=await result.json();expect(data.salas.find((s:{id:string})=>s.id===s1).disponible).toBe(false);expect(data.equipos[0].disponible).toBe(0);});
test('todas las tablas de negocio tienen RLS habilitado',async()=>{const rows=(await db.query("SELECT relname,relrowsecurity FROM pg_class WHERE relname=ANY($1::text[])",[['perfiles','salas','equipos','reservas','reserva_equipos','pagos','notificaciones']])).rows;expect(rows).toHaveLength(7);expect(rows.every(r=>r.relrowsecurity)).toBe(true);});

test('REST salud, identidad y listados públicos funcionan',async()=>{expect((await request('health')).status).toBe(200);expect((await (await request('yo','GET',undefined,'admin')).json()).role).toBe('ADMIN');expect((await (await request('salas')).json())).toHaveLength(2);expect((await (await request('equipos?categoria=Voces')).json())).toHaveLength(1);expect((await (await request('equipos?categoria=Otra')).json())).toHaveLength(0);});
test('REST lista solo las reservas propias y permite agenda administrativa',async()=>{await mockServices.reservas.crear(cliente,input());await mockServices.reservas.crear(otro,input(s2));expect((await (await request('reservas','GET',undefined,'cliente')).json()).items).toHaveLength(1);expect((await (await request('admin/reservas','GET',undefined,'admin')).json()).items).toHaveLength(2);});
test('REST paga con clave, devuelve confirmación y permite cancelar',async()=>{const r=await mockServices.reservas.crear(cliente,input());expect((await request(`reservas/${r.id}/pago`,'POST',{},'cliente')).status).toBe(400);const pagado=await request(`reservas/${r.id}/pago`,'POST',{escenario:'aprobado',mensaje:'normal'},'cliente',{'Idempotency-Key':'clave-http-123'});expect((await pagado.json()).estado).toBe('CONFIRMADA');const cancelado=await request(`reservas/${r.id}/cancelacion`,'POST',{motivo:'Cambio de planes'},'cliente');expect((await cancelado.json()).estado).toBe('CANCELADA');});
test('REST administra salas y equipos con baja lógica',async()=>{for(const tipo of ['salas','equipos']){const datos={nombre:`Recurso ${tipo}`,categoria:'Prueba',precio_centimos:1500,stock:1,activo:true,descripcion:'Nuevo'};const response=await request(`admin/${tipo}`,'POST',datos,'admin');expect(response.status).toBe(201);const r=await response.json();expect((await request(`admin/${tipo}/${r.id}`,'PUT',{...datos,nombre:'Actualizado'},'admin')).status).toBe(200);expect((await request(`admin/${tipo}/${r.id}`,'DELETE',undefined,'admin')).status).toBe(204);expect((await (await request(`admin/${tipo}`,'GET',undefined,'admin')).json()).find((x:{id:string})=>x.id===r.id).activo).toBe(false);}});
test('REST permite bloquear y desbloquear una sala',async()=>{const response=await request('admin/bloqueos','POST',{...input(),equipos:undefined,motivo:'Mantenimiento'},'admin');expect(response.status).toBe(201);const b=await response.json();expect(await (await request('admin/bloqueos','GET',undefined,'admin')).json()).toHaveLength(1);expect((await request(`admin/bloqueos/${b.id}`,'DELETE',undefined,'admin')).status).toBe(204);});
test('REST muestra conflicto SQL en un bloqueo que se superpone',async()=>{await mockServices.reservas.crear(cliente,input());const i=input();const response=await request('admin/bloqueos','POST',{salaId:i.salaId,inicio:i.inicio,fin:i.fin,motivo:'Mantenimiento'},'admin');expect(response.status).toBe(409);});
test('REST concilia pago incierto y lista comprobantes',async()=>{const r=await mockServices.reservas.crear(cliente,input());expect((await request(`reservas/${r.id}/pago`,'POST',{escenario:'fallo'},'cliente',{'Idempotency-Key':'clave-http-123'})).status).toBe(503);const pagos=await (await request('admin/pagos','GET',undefined,'admin')).json();const res=await request(`admin/pagos/${pagos[0].id}/conciliacion`,'POST',{aprobado:false},'admin');expect((await res.json()).estado).toBe('CANCELADA');expect((await request('admin/notificaciones','GET',undefined,'admin')).status).toBe(200);});
test('REST rechaza JSON roto, cuerpos grandes y UUID inválido',async()=>{const context={params:Promise.resolve({ruta:['reservas']})};expect((await POST(new NextRequest('http://localhost/api/v1/reservas',{method:'POST',headers:{Authorization:'Bearer cliente'},body:'{'}),context)).status).toBe(400);expect((await POST(new NextRequest('http://localhost/api/v1/reservas',{method:'POST',headers:{Authorization:'Bearer cliente'},body:'x'.repeat(33000)}),context)).status).toBe(413);expect((await request('reservas/no-uuid','GET',undefined,'cliente')).status).toBe(400);});
test('REST devuelve 404 en rutas desconocidas y recursos ausentes',async()=>{expect((await request('ruta-inexistente','GET',undefined,'cliente')).status).toBe(404);expect((await request(`reservas/${randomUUID()}`,'GET',undefined,'cliente')).status).toBe(404);});
test('calendario público entrega ocupación sin identidades ni motivos',async()=>{const i=input(),r=await mockServices.reservas.crear(cliente,i);const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(new Date(i.inicio));const response=await request(`calendario?${new URLSearchParams({salaId:s1,fecha:dia})}`);expect(response.status).toBe(200);expect(await response.json()).toEqual([{inicio:r.inicio,fin:r.fin}]);expect((await request(`calendario?${new URLSearchParams({salaId:randomUUID(),fecha:dia})}`)).status).toBe(404);expect((await request(`calendario?salaId=${s1}&fecha=ayer`)).status).toBe(400);});
test('REST traduce una caída de base de datos a 503',async()=>{const log=jest.spyOn(console,'error').mockImplementation(()=>{});jest.spyOn(db,'query').mockRejectedValueOnce(new Error('conexión perdida'));expect((await request('health')).status).toBe(503);jest.restoreAllMocks();log.mockRestore();});

// Evolución académica: datos aislados; pagos y mensajería siguen simulados.
async function confirmada(sala=s1,equipos:{equipoId:string;cantidad:number}[]=[]) {
  const r=await (equipos.length?crearHistorica(cliente,input(sala,equipos)):mockServices.reservas.crear(cliente,input(sala,equipos)));
  return mockServices.reservas.pagar(cliente,r.id,'evolucion-'+r.id,'aprobado','normal');
}
function cambio(r:Reserva,dias=1) {return {inicio:new Date(Date.parse(r.inicio)+dias*86400000).toISOString(),fin:new Date(Date.parse(r.fin)+dias*86400000).toISOString(),motivo:'Cambio de horario del ensayo'};}
test('reprograma sin segundo pago y conserva equipos, precio e historial autorizado',async()=>{
  const r=await confirmada(s1,[{equipoId:eq,cantidad:1}]),pago=(await db.query('SELECT * FROM pagos WHERE reserva_id=$1',[r.id])).rows[0];
  const res=await request(`reservas/${r.id}/reprogramacion`,'POST',cambio(r),'cliente');expect(res.status).toBe(200);const x=await res.json();
  expect(x).toMatchObject({estado:'CONFIRMADA',sala_id:r.sala_id,total_centimos:r.total_centimos,equipos:r.equipos,inicio:cambio(r).inicio});
  expect(x.historial).toHaveLength(1);expect(x.historial[0].actor_id).toBe(cliente.id);expect(Date.parse(x.historial[0].inicio_anterior)).toBe(Date.parse(r.inicio));expect(Date.parse(x.historial[0].inicio_nuevo)).toBe(Date.parse(cambio(r).inicio));
  expect((await db.query('SELECT * FROM pagos WHERE reserva_id=$1',[r.id])).rows[0]).toEqual(pago);
  expect((await db.query('SELECT count(*)::int AS n FROM notificaciones')).rows[0].n).toBe(1);
  expect((await mockServices.reservas.crear(otro,{salaId:r.sala_id,inicio:r.inicio,fin:r.fin,equipos:[]})).estado).toBe('PENDIENTE');
  expect((await request(`reservas/${r.id}`,'GET',undefined,'otro')).status).toBe(403);
});
test('ADMIN puede reprogramar y se audita su identidad',async()=>{const r=await confirmada();const x=await mockServices.reservas.reprogramar(admin,r.id,cambio(r));expect(x.historial![0].actor_id).toBe(admin.id);});
test('no permite reprogramación ajena, sin sesión, campos extra ni motivo vacío',async()=>{const r=await confirmada(),url=`reservas/${r.id}/reprogramacion`;
  expect((await request(url,'POST',cambio(r))).status).toBe(401);expect((await request(url,'POST',cambio(r),'otro')).status).toBe(403);
  expect((await request(url,'POST',{...cambio(r),total_centimos:1},'cliente')).status).toBe(400);
  expect((await request(url,'POST',{...cambio(r),motivo:' '},'cliente')).status).toBe(400);
});
test('conflicto de sala revierte horario e historial',async()=>{const r=await confirmada(),c=cambio(r);await mockServices.reservas.crear(otro,{salaId:s1,...c,equipos:[]});
  expect((await request(`reservas/${r.id}/reprogramacion`,'POST',c,'cliente')).status).toBe(409);
  const x=await mockServices.reservas.obtener(cliente,r.id);expect(x.inicio).toBe(r.inicio);expect(x.historial).toEqual([]);
});
test('conflicto de equipos en otra sala conserva reserva original',async()=>{const r=await confirmada(s1,[{equipoId:eq,cantidad:1}]),c=cambio(r);await crearHistorica(otro,{salaId:s2,...c,equipos:[{equipoId:eq,cantidad:1}]});
  await expect(mockServices.reservas.reprogramar(cliente,r.id,c)).rejects.toMatchObject({code:'STOCK_INSUFICIENTE'});
  expect((await mockServices.reservas.obtener(cliente,r.id)).inicio).toBe(r.inicio);
});
test('nuevo horario solapado con la propia reserva excluye su stock',async()=>{const r=await confirmada(s1,[{equipoId:eq,cantidad:1}]);const c={inicio:new Date(Date.parse(r.inicio)+1800000).toISOString(),fin:new Date(Date.parse(r.fin)+1800000).toISOString(),motivo:'Media hora después'};expect((await mockServices.reservas.reprogramar(cliente,r.id,c)).inicio).toBe(c.inicio);});
test('dos reprogramaciones compiten por sala: solo una gana',async()=>{const a=await confirmada(),b0={...input(),inicio:new Date(Date.parse(a.inicio)+6*86400000).toISOString(),fin:new Date(Date.parse(a.fin)+6*86400000).toISOString()};const b=await mockServices.reservas.crear(cliente,b0);await mockServices.reservas.pagar(cliente,b.id,'concurrente-b','aprobado','normal');
  const c=cambio(a);const xs=await Promise.allSettled([a,b].map(r=>mockServices.reservas.reprogramar(cliente,r.id,c)));expect(xs.filter(x=>x.status==='fulfilled')).toHaveLength(1);
  expect((await db.query('SELECT count(*)::int AS n FROM reserva_historial')).rows[0].n).toBe(1);
});
test('no cambia duración, horario idéntico ni fechas pasadas',async()=>{const r=await confirmada();
  for(const c of [{...cambio(r),fin:new Date(Date.parse(cambio(r).fin)+3600000).toISOString()},{inicio:r.inicio,fin:r.fin,motivo:'Sin cambiar horario'},cambio(r,-10)])expect((await request(`reservas/${r.id}/reprogramacion`,'POST',c,'cliente')).status).toBe(400);
});
test('rechaza pendiente, cancelada, procesando, expirada y ensayo iniciado incluso ADMIN',async()=>{const r=await confirmada();for(const estado of ['PENDIENTE','CANCELADA','PROCESANDO','EXPIRADA']){await db.query('UPDATE reservas SET estado=$2 WHERE id=$1',[r.id,estado]);await expect(mockServices.reservas.reprogramar(admin,r.id,cambio(r))).rejects.toMatchObject({status:409});}
  await db.query("UPDATE reservas SET estado='CONFIRMADA',inicio=now()-interval '2 hours',fin=now()-interval '1 hour' WHERE id=$1",[r.id]);await expect(mockServices.reservas.reprogramar(admin,r.id,cambio(r))).rejects.toMatchObject({code:'ENSAYO_INICIADO'});
});
test('reportes requiere ADMIN y valida rango y parámetros',async()=>{expect((await request('admin/reportes')).status).toBe(401);expect((await request('admin/reportes','GET',undefined,'cliente')).status).toBe(403);
  for(const q of ['desde=2026-01-01&hasta=2026-04-01','desde=2026-02-30','desde=ayer','otro=1'])expect((await request('admin/reportes?'+q,'GET',undefined,'admin')).status).toBe(400);
});
test('reportes agrega más de 200 reservas, excluye bloqueos y respeta límites Lima',async()=>{
  await db.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos) SELECT gen_random_uuid(),$1,$2,'2026-12-10T18:00:00-05:00'::timestamptz,'2026-12-10T19:00:00-05:00'::timestamptz,'CANCELADA',3000 FROM generate_series(1,205)",[cliente.id,s1]);
  for(const [inicio,fin] of [['2026-12-10T04:00:00Z','2026-12-10T04:59:00Z'],['2026-12-10T05:00:00Z','2026-12-10T06:00:00Z'],['2026-12-11T05:00:00Z','2026-12-11T06:00:00Z']])await db.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos) VALUES($1,$2,$3,$4,$5,'CONFIRMADA',3000)",[randomUUID(),cliente.id,s1,inicio,fin]);
  await db.query("INSERT INTO reservas(id,sala_id,inicio,fin,estado,tipo,total_centimos) VALUES($1,$2,'2026-12-10T15:00:00-05:00','2026-12-10T16:00:00-05:00','CONFIRMADA','BLOQUEO',0)",[randomUUID(),s2]);
  const res=await request('admin/reportes?desde=2026-12-10&hasta=2026-12-10','GET',undefined,'admin');expect(res.status).toBe(200);const d=await res.json();expect(d.total).toBe(206);expect(d.horas_confirmadas).toBe(1);expect(d.por_sala[0].reservas).toBe(206);expect(d.por_estado).toEqual(expect.arrayContaining([{estado:'CANCELADA',cantidad:205}]));
});
test('reportes conserva importe bruto simulado al cancelar y devuelve vacío en otro período',async()=>{const r=await confirmada();await mockServices.reservas.cancelar(cliente,r.id,'Cambio de planes');const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(new Date(r.inicio));const d=await mockServices.admin.reportes(admin,dia,dia);expect(d.pagos_aprobados_centimos).toBe(r.total_centimos);expect(d.horas_confirmadas).toBe(0);expect((await mockServices.admin.reportes(admin,'2090-01-01','2090-01-01')).total).toBe(0);});
test('historial tiene RLS',async()=>{expect((await db.query("SELECT relrowsecurity FROM pg_class WHERE relname='reserva_historial'")).rows[0].relrowsecurity).toBe(true);});

test('reprogramaciones en salas distintas compiten por el último equipo',async()=>{
  const a=await confirmada(s1,[{equipoId:eq,cantidad:1}]),i=input(s2,[{equipoId:eq,cantidad:1}]);i.inicio=new Date(Date.parse(a.inicio)+4*86400000).toISOString();i.fin=new Date(Date.parse(a.fin)+4*86400000).toISOString();const b=await crearHistorica(cliente,i);await mockServices.reservas.pagar(cliente,b.id,'pago-equipo-b','aprobado','normal');
  const c=cambio(a,2),rs=await Promise.allSettled([a,b].map(r=>mockServices.reservas.reprogramar(cliente,r.id,c)));expect(rs.filter(x=>x.status==='fulfilled')).toHaveLength(1);expect(rs.filter(x=>x.status==='rejected')).toHaveLength(1);
});

test('operación restringida a ADMIN muestra heartbeat y pool sin credenciales',async()=>{expect((await request('admin/operacion','GET',undefined,'cliente')).status).toBe(403);const r=await request('admin/operacion','GET',undefined,'admin');expect(r.status).toBe(200);expect(await r.json()).toMatchObject({worker:null,pool:{maximo:10}});});

 test('consulta de pago autoriza propietario/admin y omite claves internas',async()=>{
 const r=await mockServices.reservas.crear(cliente,input());
 expect((await request(`reservas/${r.id}/pago`)).status).toBe(401);
 expect((await request(`reservas/${r.id}/pago`,'GET',undefined,'otro')).status).toBe(403);
 const snapshot=await (await request(`reservas/${r.id}/pago`,'GET',undefined,'cliente')).json();expect(snapshot).toMatchObject({reserva:{estado:'PENDIENTE'},pago:null,comprobante:null});
 await mockServices.reservas.pagar(cliente,r.id,'estado-pago-test','aprobado','demora');
 const final=await (await request(`reservas/${r.id}/pago`,'GET',undefined,'admin')).json();expect(final).toMatchObject({reserva:{estado:'CONFIRMADA'},pago:{estado:'APROBADO'},comprobante:{estado:'PENDIENTE'}});expect(Object.keys(final.pago)).toEqual(['estado']);expect(Object.keys(final.comprobante)).toEqual(['estado']);
 });
 test('servidor bloquea escenarios avanzados sin habilitación explícita',async()=>{
 const r=await mockServices.reservas.crear(cliente,input());process.env.DEMO_ESCENARIOS='false';
 expect((await request(`reservas/${r.id}/pago`,'POST',{escenario:'fallo'},'cliente',{'Idempotency-Key':'simple-test'})).status).toBe(403);
 expect((await request(`reservas/${r.id}/pago`,'POST',{},'cliente',{'Idempotency-Key':'simple-test'})).status).toBe(200);
 });

test('bandera de demo no habilita escenarios sobre una base remota',async()=>{
 const r=await mockServices.reservas.crear(cliente,input());
 mockServices={...mockServices,db:Object.assign(Object.create(db),{pool:{options:{connectionString:'postgresql://postgres@remote.invalid/postgres'}}})};
 expect((await request(`reservas/${r.id}/pago`,'POST',{escenario:'rechazado'},'cliente',{'Idempotency-Key':'remoto-test'})).status).toBe(403);
});
test('fallo del comprobante no cambia el pago confirmado',async()=>{
 const r=await mockServices.reservas.crear(cliente,input());await mockServices.reservas.pagar(cliente,r.id,'mensaje-fallido','aprobado','fallo');await tick(db);
 const s=await mockServices.reservas.estadoPago(cliente,r.id);expect(s).toMatchObject({reserva:{estado:'CONFIRMADA'},pago:{estado:'APROBADO'},comprobante:{estado:'FALLIDA'}});
 await expect(mockServices.reservas.estadoPago(cliente,randomUUID())).rejects.toMatchObject({status:404});
});

test('REST páginas de operaciones mantienen permisos y rechazan filtros inválidos',async()=>{
 for(const recurso of ['pagos','notificaciones']){
   const path='admin/'+recurso+'/pagina';
   expect((await request(path)).status).toBe(401);
   expect((await request(path,'GET',undefined,'cliente')).status).toBe(403);
   const r=await request(path,'GET',undefined,'admin');expect(r.status).toBe(200);expect(await r.json()).toEqual({items:[],nextCursor:null});
   expect((await request(path+'?limit=101','GET',undefined,'admin')).status).toBe(400);
   expect((await request(path+'?cursor=incorrecto','GET',undefined,'admin')).status).toBe(400);
 }
});

test('Yape manual requiere revisión ADMIN y rechaza el simulador en modo manual',async()=>{
 const keys=['PAGOS_MODO','YAPE_TELEFONO','YAPE_TITULAR','PAGO_REVISION_MINUTOS'];const anteriores=keys.map(k=>process.env[k]);
 Object.assign(process.env,{PAGOS_MODO:'manual',YAPE_TELEFONO:'999999999',YAPE_TITULAR:'Titular sintético',PAGO_REVISION_MINUTOS:'120'});
 try{
  const r=await mockServices.reservas.crear(cliente,input());
  const sharp=(await import('sharp')).default;
  const comprobante=(await sharp({create:{width:10,height:10,channels:3,background:'red'}}).png().toBuffer()).toString('base64');
  const body={comprobante,referencia:'YAPE-123456',operadoEn:new Date(Date.now()-60000).toISOString(),nombrePagador:'Pagador sintético'};
  const headers={'Idempotency-Key':'manual-'+r.id};
  expect((await request(`reservas/${r.id}/pago`,'POST',{},'cliente',headers)).status).toBe(403);
  expect((await request(`reservas/${r.id}/pago-manual`,'POST',body,'otro',headers)).status).toBe(403);
  expect((await request(`reservas/${r.id}/pago-manual`,'POST',{...body,comprobante:'aaaaaaaaaaaaaaaa'},'cliente',headers)).status).toBe(400);
  const reportar=()=>request(`reservas/${r.id}/pago-manual`,'POST',body,'cliente',headers);
  expect((await reportar()).status).toBe(200);expect((await reportar()).status).toBe(200);
  const pago=(await db.query('SELECT * FROM pagos WHERE reserva_id=$1',[r.id])).rows[0];expect(pago.estado).toBe('EN_REVISION');expect(pago.origen).toBe('MANUAL');
  const status=await (await request(`reservas/${r.id}/pago`,'GET',undefined,'cliente')).json();expect(status.reserva.estado).toBe('PROCESANDO');expect(status.pago.manual.referencia_declarada).toBe(body.referencia);
  await tick(db);expect((await db.query('SELECT estado FROM pagos WHERE id=$1',[pago.id])).rows[0].estado).toBe('EN_REVISION');
  await db.query("UPDATE pagos_manuales SET reportado_en=now()-interval '3 hours',revision_hasta=now()-interval '1 hour' WHERE pago_id=$1",[pago.id]);
  await tick(db);expect((await mockServices.reservas.obtener(cliente,r.id)).estado).toBe('PROCESANDO');
  const decision={aprobado:true,motivo:'Ingreso verificado en cuenta receptora',requiereReembolso:false};
  const imagen=()=>request(`admin/pagos/${pago.id}/comprobante`,'GET',undefined,'admin');
  expect((await request(`admin/pagos/${pago.id}/comprobante`,'GET',undefined,'cliente')).status).toBe(403);
  const foto=await imagen();
  expect(foto.headers.get('cache-control')).toContain('no-store');
  expect((await foto.json()).imagen).toMatch(/^\/9j/);
  expect(JSON.stringify(status)).not.toContain('/9j');
  const path=`admin/pagos/${pago.id}/revision-manual`;
  expect((await request(path,'POST',decision,'cliente')).status).toBe(403);
  expect((await request(`admin/pagos/${pago.id}/conciliacion`,'POST',{aprobado:true},'admin')).status).toBe(409);
  expect((await request(path,'POST',decision,'admin')).status).toBe(200);
  expect((await request(path,'POST',decision,'admin')).status).toBe(200);
  expect((await request(path,'POST',{...decision,aprobado:false},'admin')).status).toBe(409);
  const final=await mockServices.reservas.obtener(cliente,r.id);expect(final.estado).toBe('CONFIRMADA');
  expect((await (await imagen()).json()).imagen).toBeNull();
  const audit=(await db.query('SELECT * FROM pagos_manuales WHERE pago_id=$1',[pago.id])).rows[0];expect(audit.revisado_por).toBe(admin.id);expect(audit.motivo_revision).toBe(decision.motivo);
  const aviso=(await db.query("SELECT comprobante FROM notificaciones WHERE reserva_id=$1 AND tipo='CONFIRMACION'",[r.id])).rows[0];expect(aviso.comprobante.simulado).toBe(false);
  await mockServices.reservas.cancelar(cliente,r.id,'Cancelación después de pago manual');
  expect((await db.query('SELECT reembolso_pendiente FROM pagos WHERE id=$1',[pago.id])).rows[0].reembolso_pendiente).toBe(true);
 }finally{keys.forEach((k,i)=>{if(anteriores[i]===undefined)delete process.env[k];else process.env[k]=anteriores[i];});}
});

test('rechazo manual auditado libera horario y una operación no puede reportarse dos veces',async()=>{
 const destino={modo:'manual' as const,telefono:'999999999',titular:'Titular sintético',revisionMinutos:120};
 const uno=await mockServices.reservas.crear(cliente,input());
 const dos=await mockServices.reservas.crear(otro,input(s2));
 const claim={referencia:'YAPE-654321',operadoEn:new Date(Date.now()-60000).toISOString(),nombrePagador:'Pagador sintético'};
 await mockServices.pagosManuales.reportar(cliente,uno.id,'manual-'+uno.id,claim,destino);
 await expect(mockServices.pagosManuales.reportar(otro,dos.id,'manual-'+dos.id,claim,destino)).rejects.toMatchObject({code:'OPERACION_YA_REPORTADA'});
 expect((await mockServices.reservas.obtener(otro,dos.id)).estado).toBe('PENDIENTE');
 expect((await db.query('SELECT * FROM pagos WHERE reserva_id=$1',[dos.id])).rowCount).toBe(0);
 await expect(mockServices.pagosManuales.reportar(cliente,uno.id,'manual-'+uno.id,{...claim,referencia:'OTRA-123456'},destino)).rejects.toMatchObject({code:'REPORTE_EXISTENTE'});
 const p=(await db.query('SELECT id FROM pagos WHERE reserva_id=$1',[uno.id])).rows[0];
 const final=await mockServices.pagosManuales.revisar(admin,p.id,{aprobado:false,motivo:'Monto recibido incompleto; devolución coordinada',requiereReembolso:true});expect(final.estado).toBe('CANCELADA');
 expect((await db.query('SELECT reembolso_pendiente FROM pagos WHERE id=$1',[p.id])).rows[0].reembolso_pendiente).toBe(true);
 expect((await mockServices.reservas.crear(cliente,input())).estado).toBe('PENDIENTE');
});

test('revisión manual concurrente registra un único resultado y rechaza reportes vencidos',async()=>{
 const destino={modo:'manual' as const,telefono:'999999999',titular:'Titular sintético',revisionMinutos:120};
 const r=await mockServices.reservas.crear(cliente,input());
 const claim={referencia:'YAPE-777777',operadoEn:new Date().toISOString(),nombrePagador:'Pagador sintético'};
 await mockServices.pagosManuales.reportar(cliente,r.id,'manual-'+r.id,claim,destino);
 const p=(await db.query('SELECT id FROM pagos WHERE reserva_id=$1',[r.id])).rows[0];
 const results=await Promise.allSettled([mockServices.pagosManuales.revisar(admin,p.id,{aprobado:true,motivo:'Ingreso verificado',requiereReembolso:false}),mockServices.pagosManuales.revisar(admin,p.id,{aprobado:false,motivo:'Operación no identificada',requiereReembolso:false})]);
 expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 const otra=await mockServices.reservas.crear(otro,input(s2));await db.query("UPDATE reservas SET vence_en=now()-interval '1 minute' WHERE id=$1",[otra.id]);
 await expect(mockServices.pagosManuales.reportar(otro,otra.id,'manual-'+otra.id,{...claim,referencia:'YAPE-888888'},destino)).rejects.toMatchObject({status:409});
 expect((await db.query('SELECT * FROM pagos WHERE reserva_id=$1',[otra.id])).rowCount).toBe(0);
});

test('REST listados secundarios exige ADMIN y valida opciones antes de consultar',async()=>{
 for(const path of ['admin/catalogo/salas','admin/catalogo/equipos','admin/bloqueos/pagina']){
  expect((await request(path,'GET',undefined,'cliente')).status).toBe(403);
  const r=await request(path+'?limit=1','GET',undefined,'admin');expect(r.status).toBe(200);const p=await r.json();expect(Array.isArray(p.items)).toBe(true);expect(p.items.length).toBeLessThanOrEqual(1);
  expect((await request(path+'?limit=101','GET',undefined,'admin')).status).toBe(400);
 }
});

test('solo ADMIN registra una inasistencia después del ensayo, sin duplicarla ni alterar el pago',async()=>{
  const s=mockServices.reservas;
  const r=await s.crear(cliente,input());
  await s.pagar(cliente,r.id,'inasistencia-001','aprobado','normal');
  await expect(s.registrarInasistencia(cliente,r.id)).rejects.toMatchObject({status:403});
  await expect(s.registrarInasistencia(admin,r.id)).rejects.toMatchObject({status:409});
  await db.query("UPDATE reservas SET inicio=now()-interval '2 hours', fin=now()-interval '1 hour' WHERE id=$1",[r.id]);
  const [a,b]=await Promise.all([s.registrarInasistencia(admin,r.id),s.registrarInasistencia(admin,r.id)]);
  expect(a.inasistencia_en).toBeTruthy();
  expect(b.inasistencia_en).toBe(a.inasistencia_en);
  expect(b.estado).toBe('CONFIRMADA');
  expect((await s.estadoPago(cliente,r.id)).pago?.estado).toBe('APROBADO');
});

test('los cambios del cliente respetan las dos horas y los límites de la jornada',async()=>{
  const s=mockServices.reservas;
  const datos=input();
  expect(()=>s.crear(cliente,{...datos,fin:new Date(Date.parse(datos.inicio)+3599000).toISOString()})).toThrow();
  const r=await s.crear(cliente,datos);
  await s.pagar(cliente,r.id,'plazo-cambios-001','aprobado','normal');
  await db.query("UPDATE reservas SET inicio=now()+interval '1 hour',fin=now()+interval '2 hours' WHERE id=$1",[r.id]);
  await expect(s.cancelar(cliente,r.id,'Cambio de planes')).rejects.toMatchObject({code:'CANCELACION_TARDIA'});
  await expect(s.reprogramar(cliente,r.id,{...datos,motivo:'Cambio de planes'})).rejects.toMatchObject({code:'REPROGRAMACION_TARDIA'});
});
