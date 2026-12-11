import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:3110';
test('Yape manual con Auth/API/BD locales: reporte protege horario y ADMIN confirma ingreso de prueba',async({page,request})=>{
 const auth=process.env.NEXT_PUBLIC_SUPABASE_URL!;if(!['127.0.0.1','localhost'].includes(new URL(auth).hostname))throw new Error('Auth debe ser local');
 const login=await request.post(auth+'/auth/v1/token?grant_type=password',{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},data:{email:'admin@ensayaya.test',password:process.env.E2E_PASSWORD}});expect(login.status()).toBe(200);
 const admin={Authorization:'Bearer '+(await login.json()).access_token};
 await page.goto(base+'/ingresar');await page.getByLabel('Correo electrónico').fill('cliente@ensayaya.test');await page.getByLabel('Contraseña',{exact:true}).fill(process.env.E2E_PASSWORD!);await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page).toHaveURL(base+'/cliente');
 await page.goto(base+'/reservar');const dia=new Date(Date.now()+12*86400000).toISOString().slice(0,10);await page.getByLabel('Inicio',{exact:true}).fill(dia+'T12:00');await page.getByLabel('Fin',{exact:true}).fill(dia+'T13:00');
 await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:/Sala E2E/}).click();await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:'Reservar mi horario'}).click();
 await expect(page.getByText('Titular E2E sintético',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toHaveCount(0);
 await page.getByLabel('Número completo de operación').fill('YAPE-E2E-123456');await page.getByLabel('Nombre del pagador').fill('Pagador E2E sintético');const ahora=new Date(Date.now()-5*3600000-60000).toISOString().slice(0,16);await page.getByLabel('Fecha y hora del pago (Lima)').fill(ahora);await page.getByRole('checkbox',{name:/Transferí/}).check();await page.getByRole('button',{name:'Reportar pago realizado'}).click();
 await expect(page).toHaveURL(new RegExp(base+'/cliente/reservas/[0-9a-f-]+$'));await expect(page.getByText('Pago en revisión. Tu horario sigue protegido; no vuelvas a transferir.')).toBeVisible();
 const id=page.url().split('/').at(-1)!;
 const lista=await (await request.get(base+'/api/v1/admin/pagos/pagina?estado=EN_REVISION',{headers:admin})).json();const pago=lista.items.find((p:{reserva_id:string})=>p.reserva_id===id);expect(pago.origen).toBe('MANUAL');expect(pago.monto_centimos).toBe(2000);
 const aprobado=await request.post(base+'/api/v1/admin/pagos/'+pago.id+'/revision-manual',{headers:admin,data:{aprobado:true,motivo:'Verificación sintética E2E; sin transferencia real',requiereReembolso:false}});expect(aprobado.status()).toBe(200);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await expect(page.getByText(/Pago verificado por el administrador/)).toBeVisible();expect((await (await request.get(base+'/api/v1/reservas/'+id,{headers:admin})).json()).estado).toBe('CONFIRMADA');
});
