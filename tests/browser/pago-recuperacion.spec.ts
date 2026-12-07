import {test,expect} from '@playwright/test';
import {preparar,RESERVA} from './fixtures';
test('409 con datos antiguos recupera el intento y nunca vuelve a ofrecer cobro',async({page})=>{
 const f=await preparar(page,'CLIENTE');let posts=0;let r={...f.reserva,estado:'PENDIENTE',vence_en:new Date(Date.now()+600000).toISOString()};let pago:null|{estado:string}=null;let comprobante:null|{estado:string}=null;
 await page.route('**/api/v1/reservas/**',async route=>{const u=new URL(route.request().url());if(u.pathname.endsWith('/pago')){if(route.request().method()==='POST'){posts++;r={...r,estado:'PROCESANDO',vence_en:null as unknown as string};pago={estado:'INCIERTO'};return route.fulfill({status:409,json:{error:{code:'PAGO_EN_PROCESO',message:'Pago en proceso o incierto'}}});}return route.fulfill({json:{reserva:r,pago,comprobante}});}if(u.pathname.endsWith('/'+RESERVA))return route.fulfill({json:r});return route.fallback();});
 await page.goto('/cliente/reservas/'+RESERVA);await page.getByRole('button',{name:'Confirmar pago simulado'}).click();
 await expect(page.getByText('El resultado del pago requiere conciliación del administrador.',{exact:false})).toBeVisible();await expect(page.getByRole('timer')).toHaveCount(0);await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toHaveCount(0);
 await page.reload();await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toHaveCount(0);expect(posts).toBe(1);
 r={...r,estado:'CONFIRMADA'};pago={estado:'APROBADO'};comprobante={estado:'FALLIDA'};await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await expect(page.getByText('Tu ensayo está confirmado.',{exact:true})).toBeVisible();await expect(page.getByText('El comprobante no pudo enviarse.',{exact:false})).toBeVisible();expect(posts).toBe(1);
});
test('respuesta perdida se consulta por GET y no duplica el POST',async({page})=>{
 const f=await preparar(page,'CLIENTE');let posts=0;let confirmed=false;
 await page.route('**/api/v1/reservas/**',async route=>{const u=new URL(route.request().url());const r={...f.reserva,estado:confirmed?'CONFIRMADA':'PENDIENTE',vence_en:confirmed?null:new Date(Date.now()+600000).toISOString()};if(u.pathname.endsWith('/pago')){if(route.request().method()==='POST'){posts++;confirmed=true;return route.abort('failed');}return route.fulfill({json:{reserva:r,pago:confirmed?{estado:'APROBADO'}:null,comprobante:confirmed?{estado:'ENVIANDO'}:null}});}if(u.pathname.endsWith('/'+RESERVA))return route.fulfill({json:r});return route.fallback();});
 await page.goto('/cliente/reservas/'+RESERVA);await expect(page.getByText('Opciones de la demostración',{exact:false})).toHaveCount(0);await page.getByRole('button',{name:'Confirmar pago simulado'}).click();await expect(page.getByText('Tu ensayo está confirmado.',{exact:true})).toBeVisible();await expect(page.getByRole('timer')).toHaveCount(0);expect(posts).toBe(1);
});

test('doble clic genera un intento y la consulta automática termina al minuto',async({page})=>{
 const f=await preparar(page,'CLIENTE');let posts=0,gets=0,started=false;let liberar!:()=>void;const barrera=new Promise<void>(r=>{liberar=r;});
 const reserva=()=>({...f.reserva,estado:started?'PROCESANDO':'PENDIENTE',vence_en:started?null:new Date(Date.now()+600000).toISOString()});
 await page.route('**/api/v1/reservas/**',async route=>{const u=new URL(route.request().url());if(u.pathname.endsWith('/pago')){if(route.request().method()==='POST'){posts++;started=true;await barrera;return route.fulfill({status:409,json:{error:{code:'PAGO_EN_PROCESO',message:'En proceso'}}});}gets++;return route.fulfill({json:{reserva:reserva(),pago:started?{estado:'PROCESANDO'}:null,comprobante:null}});}if(u.pathname.endsWith('/'+RESERVA))return route.fulfill({json:reserva()});return route.fallback();});
 try{await page.goto('/cliente/reservas/'+RESERVA);await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toBeEnabled();await page.clock.install();
 await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent==='Confirmar pago simulado');b?.click();b?.click();});await expect.poll(()=>posts).toBe(1);await page.clock.runFor(2500);await expect.poll(()=>gets).toBeGreaterThan(2);await expect(page.getByRole('button',{name:'Actualizar estado',exact:true})).toBeEnabled();
 await page.clock.fastForward(65000);await expect(page.getByText('La actualización automática terminó.',{exact:false})).toBeVisible();const anteriores=gets;await page.clock.fastForward(10000);expect(gets).toBe(anteriores);expect(posts).toBe(1);await expect(page.getByRole('timer')).toHaveCount(0);
 }finally{liberar();}
});
