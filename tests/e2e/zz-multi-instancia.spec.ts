import {test,expect,type APIRequestContext} from '@playwright/test';
import {Pool} from 'pg';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const bases=['http://127.0.0.1:3108','http://127.0.0.1:3109'];
const sala='10000000-0000-4000-8000-000000000001',equipo='20000000-0000-4000-8000-000000000001';
async function login(request:APIRequestContext,nombre:string){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;
 if(!['localhost','127.0.0.1'].includes(new URL(url).hostname))throw new Error('Auth de prueba debe ser local');
 const r=await request.post(url+'/auth/v1/token?grant_type=password',{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},data:{email:nombre+'@ensayaya.test',password:process.env.E2E_PASSWORD}});
 expect(r.status()).toBe(200);return {Authorization:'Bearer '+(await r.json()).access_token};
}
async function worker(){
 return new Promise<void>((resolve,reject)=>{
  const p=spawn(process.execPath,['--import','tsx','scripts/operacion/worker.ts','--once'],{env:process.env,windowsHide:true,stdio:'ignore',timeout:35000});
  p.once('error',reject);p.once('exit',code=>code===0?resolve():reject(new Error('Worker local terminó con código '+code)));
 });
}
test('dos procesos HTTP coordinan recursos, pagos, NOTIFY y workers sin duplicar operaciones',async({request})=>{
 test.setTimeout(90000);
 const url=process.env.DATABASE_URL;
 if(!url||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw new Error('Base desechable local requerida');
 const db=new Pool({connectionString:url,max:2,connectionTimeoutMillis:5000,statement_timeout:5000});
 const headers=await login(request,'cliente'),admin=await login(request,'admin');
 let nombreAnterior:string|undefined;
 const alquileres:string[]=[],reservas:string[]=[];
 const nombre=async(base:string)=>{const r=await request.get(base+'/api/v1/salas');expect(r.status()).toBe(200);return (await r.json()).find((s:{id:string})=>s.id===sala)?.nombre;};
 try{
  nombreAnterior=(await db.query('SELECT nombre FROM salas WHERE id=$1',[sala])).rows[0].nombre;
  expect(await nombre(bases[0])).toBe(nombreAnterior);expect(await nombre(bases[1])).toBe(nombreAnterior);
  await expect.poll(async()=>Number((await db.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname=current_database() AND state='idle' AND query LIKE 'LISTEN%ensayaya_catalogo%' ")).rows[0].n),{timeout:5000}).toBeGreaterThanOrEqual(2);
  const actualizado=nombreAnterior+' · dos procesos';await db.query('UPDATE salas SET nombre=$2 WHERE id=$1',[sala,actualizado]);
  for(const base of bases)await expect.poll(()=>nombre(base),{timeout:5000}).toBe(actualizado);

  const t=new Date(Date.now()+9*86400000).setUTCHours(15,0,0,0),inicio=new Date(t).toISOString(),fin=new Date(t+3600000).toISOString();
  const creadas=await Promise.all(bases.map(base=>request.post(base+'/api/v1/reservas',{headers,data:{salaId:sala,inicio,fin,equipos:[]}})));
  expect(creadas.map(r=>r.status()).sort()).toEqual([201,409]);
  const id=(await creadas.find(r=>r.status()===201)!.json()).id;reservas.push(id);
  expect((await db.query("SELECT count(*)::int AS n FROM reservas WHERE sala_id=$1 AND inicio=$2 AND fin=$3 AND estado='PENDIENTE'",[sala,inicio,fin])).rows[0].n).toBe(1);
  const pagos=await Promise.all(bases.map(base=>request.post(base+`/api/v1/reservas/${id}/pago`,{headers:{...headers,'Idempotency-Key':'multi-'+id},data:{escenario:'aprobado',mensaje:'normal'}})));
  expect(pagos.some(r=>r.status()===200)).toBe(true);for(const r of pagos)expect([200,409]).toContain(r.status());
  expect((await request.post(bases[1]+`/api/v1/reservas/${id}/pago`,{headers:{...headers,'Idempotency-Key':'multi-'+id},data:{escenario:'aprobado',mensaje:'normal'}})).status()).toBe(200);
  expect((await db.query("SELECT count(*)::int AS n FROM pagos WHERE reserva_id=$1 AND estado='APROBADO'",[id])).rows[0].n).toBe(1);
  expect((await request.post(bases[1]+`/api/v1/reservas/${id}/reprogramacion`,{headers,data:{inicio:new Date(t+86400000).toISOString(),fin:new Date(t+86400000+3600000).toISOString(),motivo:'Historial entre procesos'}})).status()).toBe(200);

  const datos={retiro:new Date(t+2*86400000).toISOString(),devolucion:new Date(t+2*86400000+6*3600000).toISOString(),instrumentos:[{equipoId:equipo,cantidad:1}]};
  for(const base of bases){const r=await request.post(base+'/api/v1/alquileres',{headers,data:datos});expect(r.status()).toBe(201);alquileres.push((await r.json()).id);}
  // Legacy room equipment remains part of the shared stock although new extras are disabled.
  const historica=randomUUID();reservas.push(historica);
  await db.query(`WITH r AS (INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos)
   SELECT $2,cliente_id,$3,$4,$5,'CONFIRMADA',3000 FROM reservas WHERE id=$1 RETURNING id)
   INSERT INTO reserva_equipos SELECT id,$6,1,1000 FROM r`,[id,historica,sala,datos.retiro,new Date(t+2*86400000+3600000).toISOString(),equipo]);
  for(let i=0;i<bases.length;i++)expect((await request.post(bases[i]+`/api/v1/admin/alquileres/${alquileres[i]}/aprobar`,{headers:admin,data:{observaciones:'Inventario ocupado por reserva histórica'}})).status()).toBe(409);
  expect((await request.post(bases[1]+`/api/v1/reservas/${historica}/cancelacion`,{headers,data:{motivo:'Liberar inventario histórico sintético'}})).status()).toBe(200);
  const aprobaciones=await Promise.all(bases.map((base,i)=>request.post(base+`/api/v1/admin/alquileres/${alquileres[i]}/aprobar`,{headers:admin,data:{observaciones:'Stock compartido entre procesos'}})));
  expect(aprobaciones.map(r=>r.status()).sort()).toEqual([200,409]);

  const pendiente=await request.post(bases[0]+'/api/v1/reservas',{headers,data:{salaId:sala,inicio:new Date(t+3*86400000).toISOString(),fin:new Date(t+3*86400000+3600000).toISOString(),equipos:[]}});
  expect(pendiente.status()).toBe(201);const vencida=(await pendiente.json()).id;reservas.push(vencida);await db.query("UPDATE reservas SET vence_en=now()-interval '1 minute' WHERE id=$1",[vencida]);
  const workers=await Promise.allSettled([worker(),worker()]);for(const w of workers)expect(w.status).toBe('fulfilled');
  expect((await db.query('SELECT estado FROM reservas WHERE id=$1',[vencida])).rows[0].estado).toBe('EXPIRADA');
  expect((await db.query("SELECT estado,intentos FROM notificaciones WHERE reserva_id=$1 AND tipo='CONFIRMACION'",[id])).rows).toEqual([{estado:'ENVIADA',intentos:1}]);
  expect((await db.query('SELECT count(*)::int AS n FROM reserva_historial WHERE reserva_id=$1',[id])).rows[0].n).toBe(1);
 }finally{
  try{
   for(const id of alquileres)await request.post(bases[0]+`/api/v1/alquileres/${id}/cancelar`,{headers,timeout:5000,data:{observaciones:'Fin de prueba aislada'}}).catch(()=>{});
   for(const id of reservas)await request.post(bases[0]+`/api/v1/reservas/${id}/cancelacion`,{headers,timeout:5000,data:{motivo:'Fin de prueba aislada'}}).catch(()=>{});
   if(nombreAnterior!==undefined)await db.query('UPDATE salas SET nombre=$2 WHERE id=$1',[sala,nombreAnterior]);
  }finally{await db.end();}
 }
});
