import {randomUUID} from 'node:crypto';
import {Database} from '../../src/servidor/infraestructura/persistencia/database';
import {bloquearRecursos} from '../../src/servidor/infraestructura/persistencia/bloqueos';
import {crearServicios} from '../../src/servidor/composicion';
import {tick} from '../../src/servidor/infraestructura/tareas/worker';
import {esquemaPruebas} from './esquema';
import {paginaReservas,paginaAlquileres,paginaPagos,paginaNotificaciones} from '../../src/servidor/modulos/reservas/presentacion/schemas';
import type {Actor} from '../../src/compartido/contratos/tipos';
let db:Database;
const cliente:Actor={id:'30000000-0000-4000-8000-000000000001',role:'CLIENTE'};
const otro:Actor={id:'30000000-0000-4000-8000-000000000002',role:'CLIENTE'};
const sala='10000000-0000-4000-8000-000000000001';
const segunda='10000000-0000-4000-8000-000000000002';
beforeAll(async()=>{const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test'))throw new Error('Base _test requerida');db=new Database(url,process.env.TEST_DATABASE_SSL);await esquemaPruebas(db);});
afterAll(async()=>{await db.pool.end();});
beforeEach(async()=>{
 await db.query('TRUNCATE alquiler_historial,alquiler_items,alquileres,reserva_historial,notificaciones,pagos,reserva_equipos,reservas,equipos,salas,perfiles CASCADE');
 for(const a of [cliente,otro])await db.query('INSERT INTO perfiles(id) VALUES($1)',[a.id]);
 await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES($1,'Principal',2000),($2,'Segunda',2500)",[sala,segunda]);
});
function entrada(salaId=sala){const t=new Date(Date.now()+3*86400000).setUTCHours(15,0,0,0);return {salaId,inicio:new Date(t).toISOString(),fin:new Date(t+3600000).toISOString(),equipos:[]};}
test('dos instancias asignan una sola sala e idempotencia evita duplicar el pago',async()=>{
 const a=crearServicios(db),b=crearServicios(db),input=entrada();
 const rs=await Promise.allSettled([a.reservas.crear(cliente,input),b.reservas.crear(otro,input)]);
 expect(rs.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 const reserva=rs.find(r=>r.status==='fulfilled')! as PromiseFulfilledResult<{id:string;cliente_id:string}>;
 const actor=reserva.value.cliente_id===cliente.id?cliente:otro;
 await Promise.allSettled([a.reservas.pagar(actor,reserva.value.id,'misma-clave','aprobado','normal'),b.reservas.pagar(actor,reserva.value.id,'misma-clave','aprobado','normal')]);
 expect((await db.query('SELECT count(*)::int AS n FROM pagos')).rows[0].n).toBe(1);
 await Promise.all([tick(db),tick(db)]);
 expect((await db.query('SELECT estado,intentos FROM notificaciones')).rows).toEqual([{estado:'ENVIADA',intentos:1}]);
});
test('bloquear una sala no bloquea asignaciones independientes',async()=>{
 const lock=await db.pool.connect();await lock.query('BEGIN');
 try{
  await bloquearRecursos(lock,['sala:'+sala]);
  const result=await crearServicios(db).reservas.crear(cliente,entrada(segunda));
  expect(result.estado).toBe('PENDIENTE');
 }finally{await lock.query('ROLLBACK');lock.release();}
});
test('paginación estable sin duplicados, con permisos y filtros antes del límite',async()=>{
 await db.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos,creada_en) SELECT gen_random_uuid(),$1,$2,now()-g*interval '2 hours',now()-g*interval '2 hours'+interval '1 hour','CANCELADA',2000,'2026-01-01 00:00:00.123456+00' FROM generate_series(1,31) g",[cliente.id,sala]);
 const s=crearServicios(db),first=await s.reservas.pagina(cliente,{limit:25,estado:'CANCELADA',salaId:sala,desde:'2000-01-01',hasta:'2099-01-01'});
 expect(first.items).toHaveLength(25);expect(first.nextCursor).not.toBeNull();
 const second=await s.reservas.pagina(cliente,{limit:25,cursor:first.nextCursor!});
 expect(second.items).toHaveLength(6);expect(second.nextCursor).toBeNull();
 expect(new Set([...first.items,...second.items].map(x=>x.id)).size).toBe(31);
 expect((await s.reservas.pagina(otro,{})).items).toEqual([]);
 await expect(s.reservas.pagina(cliente,{cursor:'invalid'})).rejects.toMatchObject({status:400});
 await expect(s.reservas.pagina(cliente,{cursor:Buffer.from(JSON.stringify({fecha:'invalid',id:randomUUID()})).toString('base64url')})).rejects.toMatchObject({status:400});
 expect(paginaReservas.safeParse({limit:101}).success).toBe(false);
 expect(paginaReservas.safeParse({desde:'2026-02-02',hasta:'2026-01-01'}).success).toBe(false);
 expect(paginaAlquileres.safeParse({salaId:sala}).success).toBe(false);
 expect(paginaAlquileres.safeParse({desde:'2026-01-01',hasta:'2026-02-02'}).success).toBe(true);
});
test('NOTIFY invalida catálogos de dos instancias antes de vencer el TTL',async()=>{
 const a=crearServicios(db,true),b=crearServicios(db,true);
 try{
  await new Promise(r=>setTimeout(r,100));
  await Promise.all([a.catalogo.listar('salas'),b.catalogo.listar('salas')]);
  await db.query('UPDATE salas SET precio_centimos=3333 WHERE id=$1',[sala]);
  let precio=0;
  for(let n=0;n<30;n++){precio=(await b.catalogo.listar('salas')).find(x=>x.id===sala)!.precio_centimos;if(precio===3333)break;await new Promise(r=>setTimeout(r,20));}
  expect(precio).toBe(3333);
  expect((await a.catalogo.listar('salas')).find(x=>x.id===sala)!.precio_centimos).toBe(3333);
 }finally{a.detenerCache();b.detenerCache();}
});

test('bloqueos normalizan UUID en mayúsculas y vencimientos lógicos no esperan al worker',async()=>{
 const id='ABCDEFAB-0000-4000-8000-000000000001';await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES($1,'Mayúsculas',2000)",[id]);
 const a=crearServicios(db),b=crearServicios(db),i=entrada(id);
 const rs=await Promise.allSettled([a.reservas.crear(cliente,i),b.reservas.crear(otro,{...i,salaId:id.toLowerCase()})]);expect(rs.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 const row=(await db.query('SELECT id FROM reservas')).rows[0];await db.query("UPDATE reservas SET vence_en=now()-interval '1 minute' WHERE id=$1",[row.id]);
 expect((await a.reservas.pagina({...cliente,role:'ADMIN'},{estado:'ACTIVAS',orden:'proximas'})).items).toHaveLength(0);
 expect((await a.reservas.pagina({...cliente,role:'ADMIN'},{estado:'EXPIRADA'})).items[0].estado).toBe('EXPIRADA');
});

test('operaciones administrativas recorren más de 200 registros y filtran en SQL sin perder precisión',async()=>{
 await db.query("INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos) SELECT gen_random_uuid(),$1,$2,now()-g*interval '2 hours',now()-g*interval '2 hours'+interval '1 hour','CANCELADA',2000 FROM generate_series(1,231) g",[cliente.id,sala]);
 await db.query("INSERT INTO pagos(id,reserva_id,clave,monto_centimos,estado,creado_en) SELECT gen_random_uuid(),id,'prueba-paginacion',2000,'APROBADO','2026-01-02 05:00:00.123456+00' FROM reservas");
 await db.query("INSERT INTO notificaciones(id,reserva_id,escenario,comprobante,estado,creada_en) SELECT gen_random_uuid(),id,'normal','{}','ENVIADA','2026-01-02 05:00:00.123456+00' FROM reservas");
 const s=crearServicios(db),admin={...cliente,role:'ADMIN' as const};
 for(const consultar of [s.admin.paginaPagos.bind(s.admin),s.admin.paginaNotificaciones.bind(s.admin)]){
   const ids:string[]=[];let cursor:string|undefined;
   do{const pagina=await consultar(admin,{limit:25,cursor});expect(pagina.items.length).toBeLessThanOrEqual(25);ids.push(...pagina.items.map(x=>x.id));cursor=pagina.nextCursor??undefined;}while(cursor);
   expect(ids).toHaveLength(231);expect(new Set(ids).size).toBe(231);
   expect(()=>consultar(cliente,{})).toThrow('Se requiere administrador.');
   await expect(consultar(admin,{cursor:'incorrecto'})).rejects.toMatchObject({code:'CURSOR_INVALIDO'});
   expect((await consultar(admin,{desde:'2026-01-03'})).items).toHaveLength(0);
 }
 const viejo=(await db.query("UPDATE pagos SET estado='INCIERTO',reembolso_pendiente=true,creado_en='2020-01-01' WHERE id=(SELECT id FROM pagos LIMIT 1) RETURNING *")).rows[0];
 expect((await s.admin.paginaPagos(admin,{estado:'INCIERTO'})).items.map(x=>x.id)).toEqual([viejo.id]);
 expect((await s.admin.paginaPagos(admin,{estado:'REEMBOLSO'})).items.map(x=>x.id)).toEqual([viejo.id]);
 const aviso=(await db.query("UPDATE notificaciones SET estado='FALLIDA',creada_en='2020-01-01' WHERE id=(SELECT id FROM notificaciones LIMIT 1) RETURNING *")).rows[0];
 expect((await s.admin.paginaNotificaciones(admin,{estado:'FALLIDA',reservaId:aviso.reserva_id})).items.map(x=>x.id)).toEqual([aviso.id]);
 expect((await s.admin.paginaNotificaciones(admin,{desde:'2026-01-02',hasta:'2026-01-02',limit:100})).items).toHaveLength(100);
 expect(paginaPagos.safeParse({limit:101}).success).toBe(false);
 expect(paginaPagos.safeParse({estado:'FALLIDA'}).success).toBe(false);
 expect(paginaNotificaciones.safeParse({reservaId:'abc'}).success).toBe(false);
 expect(paginaNotificaciones.safeParse({desde:'2026-02-01',hasta:'2026-01-01'}).success).toBe(false);
});

test('catálogo recupera LISTEN tras perder su conexión y vuelve a invalidar antes del TTL',async()=>{
 const local=new Database(process.env.TEST_DATABASE_URL,process.env.TEST_DATABASE_SSL);local.pool.options.application_name='ensayaya-reconexion-test';
 const servicio=crearServicios(local,true);
 try{
  await servicio.catalogo.listar('salas');
  let pid=0;for(let n=0;n<30&&!pid;n++){pid=(await db.query("SELECT pid FROM pg_stat_activity WHERE application_name='ensayaya-reconexion-test' AND query LIKE 'LISTEN%ensayaya_catalogo%' LIMIT 1")).rows[0]?.pid??0;if(!pid)await new Promise(r=>setTimeout(r,50));}
  expect(pid).toBeGreaterThan(0);await db.query('SELECT pg_terminate_backend($1)',[pid]);
  await db.query('UPDATE salas SET precio_centimos=4321 WHERE id=$1',[sala]);
  let precio=0;for(let n=0;n<60;n++){precio=(await servicio.catalogo.listar('salas')).find(x=>x.id===sala)!.precio_centimos;if(precio===4321)break;await new Promise(r=>setTimeout(r,50));}expect(precio).toBe(4321);
 }finally{servicio.detenerCache();await local.pool.end();}
});

test('catálogos y bloqueos paginan sin duplicados y vinculan el cursor a los filtros',async()=>{
 const admin={...cliente,role:'ADMIN' as const},s=crearServicios(db);
 await db.query("INSERT INTO salas(id,nombre,precio_centimos) SELECT gen_random_uuid(),'Recurso paginado',2000 FROM generate_series(1,61)");
 let cursor:string|undefined;const ids:string[]=[];
 do{const p=await s.listadosAdmin.pagina<{id:string}>(admin,'salas',{limit:25,busqueda:'paginado',cursor});ids.push(...p.items.map(x=>x.id));cursor=p.nextCursor??undefined;}while(cursor);
 expect(ids).toHaveLength(61);expect(new Set(ids).size).toBe(61);
 const primera=await s.listadosAdmin.pagina(admin,'salas',{limit:25,busqueda:'paginado'});
 await expect(s.listadosAdmin.pagina(admin,'equipos',{cursor:primera.nextCursor!})).rejects.toMatchObject({status:400});
 await expect(s.listadosAdmin.pagina(cliente,'salas',{})).rejects.toMatchObject({status:403});
 expect((await s.listadosAdmin.pagina(admin,'salas',{busqueda:'%'})).items).toHaveLength(0);
 await db.query("INSERT INTO reservas(id,sala_id,inicio,fin,estado,tipo,total_centimos) SELECT gen_random_uuid(),$1,now()+g*interval '2 hours',now()+g*interval '2 hours'+interval '1 hour','CONFIRMADA','BLOQUEO',0 FROM generate_series(1,31) g",[sala]);
 const b=await s.listadosAdmin.pagina<{id:string}>(admin,'bloqueos',{limit:25});const siguiente=await s.listadosAdmin.pagina<{id:string}>(admin,'bloqueos',{limit:25,cursor:b.nextCursor!});expect(b.items).toHaveLength(25);expect(siguiente.items).toHaveLength(6);expect(new Set([...b.items,...siguiente.items].map(x=>x.id)).size).toBe(31);
});

test('pool real rechaza exceso de cola y vuelve a responder cuando se libera capacidad',async()=>{
 const prevMax=process.env.DATABASE_POOL_MAX,prevWait=process.env.DATABASE_POOL_MAX_WAITING;
 process.env.DATABASE_POOL_MAX='2';process.env.DATABASE_POOL_MAX_WAITING='1';
 const local=new Database(process.env.TEST_DATABASE_URL,process.env.TEST_DATABASE_SSL);
 if(prevMax===undefined)delete process.env.DATABASE_POOL_MAX;else process.env.DATABASE_POOL_MAX=prevMax;
 if(prevWait===undefined)delete process.env.DATABASE_POOL_MAX_WAITING;else process.env.DATABASE_POOL_MAX_WAITING=prevWait;
 let a:import('pg').PoolClient|undefined,b:import('pg').PoolClient|undefined;let pendiente:Promise<unknown>|undefined;
 try{
  a=await local.pool.connect();b=await local.pool.connect();pendiente=local.query('SELECT 1');
  for(let n=0;n<20&&local.pool.waitingCount!==1;n++)await new Promise(r=>setTimeout(r,10));
  expect(local.pool.waitingCount).toBe(1);expect(()=>local.query('SELECT 2')).toThrow('El servidor está ocupado.');
  a.release();a=undefined;await pendiente;expect((await local.query('SELECT 3 AS valor')).rows[0].valor).toBe(3);
 }finally{a?.release();b?.release();await pendiente?.catch(()=>{});await local.pool.end();}
});
