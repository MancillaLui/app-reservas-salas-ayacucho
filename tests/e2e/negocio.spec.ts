import {test,expect,type APIRequestContext} from '@playwright/test';
import {Pool} from 'pg';
const SALA='10000000-0000-4000-8000-000000000001',EQUIPO='20000000-0000-4000-8000-000000000001';
async function token(request:APIRequestContext,nombre:string){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;
 if(!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw new Error('Auth E2E debe ser local');
 const r=await request.post(url+'/auth/v1/token?grant_type=password',{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},data:{email:nombre+'@ensayaya.test',password:process.env.E2E_PASSWORD}});
 expect(r.ok()).toBeTruthy();return (await r.json()).access_token as string;
}
test('cliente accede, reserva, paga, reprograma y cancela con persistencia real',async({page,request})=>{
 await page.goto('/ingresar');await page.getByLabel('Correo electrónico').fill('cliente@ensayaya.test');await page.getByLabel('Contraseña',{exact:true}).fill(process.env.E2E_PASSWORD!);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page).toHaveURL('/cliente');
 await page.goto('/reservar');const dia=new Date(Date.now()+5*86400000).toISOString().slice(0,10);await page.getByLabel('Inicio',{exact:true}).fill(dia+'T12:00');await page.getByLabel('Fin',{exact:true}).fill(dia+'T13:00');
 await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:/Sala E2E/}).click();await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:'Reservar mi horario'}).click();await page.getByRole('button',{name:'Confirmar pago simulado'}).click();await expect(page).toHaveURL(/\/cliente\/reservas\/[0-9a-f-]+$/);
 const id=page.url().split('/').at(-1)!,headers={Authorization:'Bearer '+await token(request,'cliente')};
 const read=await request.get('/api/v1/reservas/'+id,{headers});expect(read.status()).toBe(200);const reserva=await read.json();expect(reserva.estado).toBe('CONFIRMADA');expect(reserva.total_centimos).toBe(2000);
 const ajeno={Authorization:'Bearer '+await token(request,'otro')};expect((await request.get('/api/v1/reservas/'+id,{headers:ajeno})).status()).toBe(403);
 expect((await request.post('/api/v1/reservas',{headers:ajeno,data:{salaId:SALA,inicio:reserva.inicio,fin:reserva.fin,equipos:[]}})).status()).toBe(409);
 expect((await request.get('/api/v1/admin/reservas',{headers})).status()).toBe(403);
 expect((await request.get('/api/v1/reservas',{headers:{Authorization:'Bearer inválido'}})).status()).toBe(401);
 await page.getByRole('button',{name:'Reprogramar ensayo'}).click();await page.getByLabel('Nuevo inicio',{exact:true}).fill(dia+'T15:00');await page.getByLabel('Motivo de reprogramación').fill('Cambio E2E real');await page.getByRole('button',{name:'Confirmar nuevo horario'}).click();await expect(page.locator('.historial-horario')).toContainText('Cambio E2E real');
 await page.getByRole('button',{name:'Cancelar reserva',exact:true}).click();await page.getByLabel('Motivo de cancelación').fill('Fin del recorrido E2E');await page.getByRole('button',{name:'Confirmar cancelación'}).click();await expect(page.locator('.estado-cancelada')).toBeVisible();
 expect((await (await request.get('/api/v1/reservas/'+id,{headers})).json()).estado).toBe('CANCELADA');
});
test('alquiler real conserva stock, permisos e historial durante el ciclo completo',async({request})=>{
 const headers={Authorization:'Bearer '+await token(request,'cliente')},admin={Authorization:'Bearer '+await token(request,'admin')};
 const t=Date.now()+7*86400000,data={retiro:new Date(t).toISOString(),devolucion:new Date(t+6*3600000).toISOString(),instrumentos:[{equipoId:EQUIPO,cantidad:1}]};
 const created=await request.post('/api/v1/alquileres',{headers,data});expect(created.status()).toBe(201);const a=await created.json();
 const b=await (await request.post('/api/v1/alquileres',{headers,data})).json();
 const actuar=(id:string,accion:string)=>request.post(`/api/v1/admin/alquileres/${id}/${accion}`,{headers:admin,data:{observaciones:'Prueba E2E local real'}});
 expect((await actuar(a.id,'aprobar')).status()).toBe(200);expect((await actuar(b.id,'aprobar')).status()).toBe(409);
 for(const accion of ['pago','entregar'])expect((await actuar(a.id,accion)).status()).toBe(200);
 // Advance this synthetic fixture's schedule instead of waiting seven real days.
 const url=process.env.DATABASE_URL;
 if(!url||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw new Error('La simulación temporal exige base local');
 const db=new Pool({connectionString:url,connectionTimeoutMillis:5000,statement_timeout:5000});
 try{await db.query("UPDATE alquileres SET retiro=now()-interval '7 hours',devolucion=now()-interval '1 hour' WHERE id=$1",[a.id]);}finally{await db.end();}
 expect((await (await request.get('/api/v1/alquileres/'+a.id,{headers})).json()).atrasado).toBe(true);
 expect((await actuar(b.id,'aprobar')).status()).toBe(409);
 expect((await actuar(a.id,'devolver')).status()).toBe(200);
 const final=await (await request.get('/api/v1/alquileres/'+a.id,{headers})).json();expect(final.estado).toBe('DEVUELTO');expect(final.historial.map((x:{accion:string})=>x.accion)).toEqual(['solicitar','aprobar','pago','entregar','devolver']);
 expect((await actuar(b.id,'aprobar')).status()).toBe(200);
});

for(const [i,aprobado] of [true,false].entries())test(`pago incierto se recupera tras conciliación ${aprobado?'aprobada':'rechazada'}`,async({page,request})=>{
 const headers={Authorization:'Bearer '+await token(request,'cliente')},admin={Authorization:'Bearer '+await token(request,'admin')};
 const t=new Date(Date.now()+(15+i)*86400000).setUTCHours(15,0,0,0);const c=await request.post('/api/v1/reservas',{headers,data:{salaId:SALA,inicio:new Date(t).toISOString(),fin:new Date(t+3600000).toISOString(),equipos:[]}});expect(c.status()).toBe(201);const id=(await c.json()).id;
 expect((await request.post(`/api/v1/reservas/${id}/pago`,{headers:{...headers,'Idempotency-Key':'web-'+id},data:{escenario:'fallo',mensaje:'normal'}})).status()).toBe(503);
 await page.goto('/ingresar');await page.getByLabel('Correo electrónico').fill('cliente@ensayaya.test');await page.getByLabel('Contraseña',{exact:true}).fill(process.env.E2E_PASSWORD!);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page).toHaveURL('/cliente');await page.goto('/cliente/reservas/'+id);
 await expect(page.getByText('El resultado del pago requiere conciliación del administrador.',{exact:false})).toBeVisible();await expect(page.getByRole('timer')).toHaveCount(0);await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toHaveCount(0);
 const pagos=await (await request.get('/api/v1/admin/pagos',{headers:admin})).json();const pago=pagos.find((p:{reserva_id:string})=>p.reserva_id===id);
 expect((await request.post(`/api/v1/admin/pagos/${pago.id}/conciliacion`,{headers:admin,data:{aprobado}})).status()).toBe(200);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await expect(page.getByText(aprobado?'Tu ensayo está confirmado.':'El pago fue rechazado y la reserva se canceló.',{exact:true})).toBeVisible();
 const snap=await(await request.get(`/api/v1/reservas/${id}/pago`,{headers})).json();expect(snap.pago).toEqual({estado:aprobado?'APROBADO':'RECHAZADO'});
 if(aprobado)await request.post(`/api/v1/reservas/${id}/cancelacion`,{headers,data:{motivo:'Fin de prueba de recuperación'}});
});
