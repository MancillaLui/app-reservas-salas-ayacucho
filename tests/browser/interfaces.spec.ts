import {test,expect} from '@playwright/test';
import {preparar,RESERVA} from './fixtures';
test('cliente tiene su espacio y no consulta endpoints administrativos',async({page})=>{
  const f=await preparar(page,'CLIENTE');await page.goto('/cliente');await expect(page.getByRole('heading',{name:'Hola, ¿cuándo ensayamos?'})).toBeVisible();await page.screenshot({path:'test-results/interfaz-cliente.png',fullPage:true});
  await page.goto('/admin/catalogo');await expect(page).toHaveURL(/\/cliente$/);expect(f.pedidos.filter(p=>p.path.startsWith('admin/'))).toHaveLength(0);
  await expect(page.getByRole('heading',{name:'Hola, ¿cuándo ensayamos?'})).toBeVisible();await page.getByRole('link',{name:'Mis reservas',exact:true}).click();await expect(page).toHaveURL(/\/cliente\/reservas$/);await page.getByRole('link',{name:'Ver detalle'}).click();await expect(page.getByRole('heading',{name:'Tu sesión, al detalle'})).toBeVisible();
});
test('sin sesión se redirige a ingresar sin cargar datos privados',async({page})=>{const calls:string[]=[];page.on('request',r=>{if(r.url().includes('/api/v1/'))calls.push(r.url());});await page.goto('/admin/pagos');await expect(page).toHaveURL(/\/ingresar\?next=/);expect(calls.some(x=>x.includes('/admin/'))).toBe(false);});
test('administrador tiene resumen y agenda con filtros',async({page})=>{
  await preparar(page,'ADMIN');await page.goto('/admin');await expect(page.getByRole('heading',{name:'Todo a tiempo. Todo en su lugar.'})).toBeVisible();await page.screenshot({path:'test-results/interfaz-admin.png',fullPage:true});
  await page.getByRole('link',{name:'Reservas',exact:true}).click();await expect(page.getByRole('heading',{name:'Reservas',exact:true})).toBeVisible();await page.getByRole('button',{name:'Listado',exact:true}).click();await page.getByRole('combobox',{name:'Estado',exact:true}).selectOption('CANCELADA');await expect(page.getByRole('heading',{name:'No hay coincidencias'})).toBeVisible();await page.getByRole('button',{name:'Limpiar filtros'}).click();await page.getByRole('link',{name:'Ver detalle'}).click();await expect(page).toHaveURL(new RegExp('/admin/reservas/'+RESERVA));
});
test('catálogo convierte soles a céntimos y tiene formularios independientes',async({page})=>{
  const f=await preparar(page,'ADMIN');await page.goto('/admin/catalogo');await page.getByRole('button',{name:'Crear sala',exact:true}).click();const modal=page.getByRole('dialog');await expect(modal).toBeVisible();await modal.getByLabel('Nombre',{exact:true}).fill('Sala nueva');await modal.getByLabel('Precio en soles (S/)',{exact:true}).fill('42.50');await modal.getByRole('button',{name:'Guardar recurso'}).click();await expect(modal).not.toBeVisible();expect(f.pedidos.find(p=>p.method==='POST'&&p.path==='admin/salas')?.body?.precio_centimos).toBe(4250);await page.getByRole('button',{name:'Instrumentos externos',exact:true}).click();await page.getByRole('button',{name:'Crear instrumento',exact:true}).click();await expect(modal.getByLabel('Unidades en stock')).toBeVisible();
});
test('bloqueos se crean y retiran desde su propio formulario',async({page})=>{
  const f=await preparar(page,'ADMIN');await page.goto('/admin/bloqueos');await page.getByLabel('Motivo',{exact:true}).fill('Mantenimiento de prueba');await page.getByRole('button',{name:'Bloquear horario',exact:true}).click();await expect(page.getByRole('button',{name:'Desbloquear horario',exact:true})).toBeVisible();expect(f.pedidos.find(p=>p.method==='POST'&&p.path==='admin/bloqueos')?.body?.motivo).toBe('Mantenimiento de prueba');await page.getByRole('button',{name:'Desbloquear horario',exact:true}).click();await page.getByRole('button',{name:'Confirmar desbloqueo'}).click();await expect(page.getByRole('heading',{name:'Sin horarios bloqueados'})).toBeVisible();
});
test('selección sobrevive al acceso y el cliente completa pago',async({page})=>{
  const f=await preparar(page,'CLIENTE',false);await page.goto('/reservar');await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.getByRole('button',{name:'Iniciar sesión y continuar'}).click();await page.getByLabel('Correo electrónico').fill('musico@example.test');await page.getByLabel('Contraseña',{exact:true}).fill('solo-fixture-sin-cuenta-real');await page.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page).toHaveURL(/\/reservar$/);await expect(page.getByRole('heading',{name:'Todo listo para tu ensayo.'})).toBeVisible();await page.getByRole('button',{name:'Reservar mi horario'}).click();await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toBeVisible();await expect.poll(()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ensayaya.reserva.v3')||'{}').pendienteId)).toBe(RESERVA);await page.reload();await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toBeVisible();await page.getByRole('button',{name:'Confirmar pago simulado'}).click();await expect(page).toHaveURL(new RegExp('/cliente/reservas/'+RESERVA));await expect(page.getByText('Tu ensayo está confirmado.',{exact:false})).toBeVisible();expect(f.pedidos.find(p=>p.path==='reservas'&&p.method==='POST')?.body).not.toHaveProperty('total_centimos');
});
test('cierre de sesión retira el panel y su acceso directo',async({page})=>{await preparar(page,'ADMIN');await page.goto('/admin');await expect(page.getByRole('heading',{name:'Todo a tiempo. Todo en su lugar.'})).toBeVisible();await page.getByRole('button',{name:'Salir',exact:true}).click();await expect(page).toHaveURL(/\/$/);await page.goto('/admin');await expect(page).toHaveURL(/\/ingresar\?next=/);});
test('panel y menú administrativo se adaptan a móvil',async({page})=>{await preparar(page,'ADMIN');await page.setViewportSize({width:390,height:844});await page.goto('/admin');await expect(page.getByRole('heading',{name:'Todo a tiempo. Todo en su lugar.'})).toBeVisible();expect(await page.evaluate(()=>({ancho:innerWidth,total:document.documentElement.scrollWidth,fuera:[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>({clase:e.className,x:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))}))).toMatchObject({ancho:390,total:390});await page.getByRole('button',{name:'Abrir menú'}).click();await page.getByRole('link',{name:'Horarios no disponibles',exact:true}).click();await expect(page.getByRole('heading',{name:'Horarios no disponibles',exact:true})).toBeVisible();expect(await page.evaluate(()=>({ancho:innerWidth,total:document.documentElement.scrollWidth,fuera:[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>({clase:e.className,x:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))}))).toMatchObject({ancho:390,total:390});await page.screenshot({path:'test-results/interfaz-admin-movil.png',fullPage:true});});
test('retorno externo se ignora al ingresar y se dirige por rol',async({page})=>{await preparar(page,'ADMIN');await page.goto('/ingresar?next=https%3A%2F%2Fevil.example');await expect(page).toHaveURL(/\/admin$/);});
test('cliente cancela desde el detalle con confirmación y motivo',async({page})=>{
  const f=await preparar(page,'CLIENTE');await page.goto('/cliente/reservas/'+RESERVA);await page.getByRole('button',{name:'Cancelar reserva',exact:true}).click();await page.getByLabel('Motivo de cancelación').fill('Cambio de planes de la banda');await page.getByRole('button',{name:'Confirmar cancelación'}).click();await expect(page.locator('.estado-cancelada')).toBeVisible();expect(f.pedidos.find(p=>p.path.endsWith('/cancelacion'))?.body?.motivo).toBe('Cambio de planes de la banda');
});
test('pagos y comprobantes usan sus pantallas y contratos',async({page})=>{
  const f=await preparar(page,'ADMIN');await page.goto('/admin/pagos');await expect(page.locator('.estado-incierto')).toBeVisible();await page.getByRole('button',{name:'Aprobar',exact:true}).click();await page.getByRole('button',{name:'Confirmar conciliación'}).click();await expect(page.getByRole('status').filter({hasText:'Resultado simulado conciliado'})).toBeVisible();expect(f.pedidos.find(p=>p.path.endsWith('/conciliacion'))?.body?.aprobado).toBe(true);await page.goto('/admin/comprobantes');await page.getByText('Ver comprobante',{exact:true}).click();await expect(page.locator('.contenido-comprobante')).toContainText('simulado');
});
test('error al verificar sesión no carga ni muestra datos administrativos',async({page})=>{
  const f=await preparar(page,'ADMIN');await page.route('**/api/v1/yo',r=>r.fulfill({status:503,json:{error:{message:'Servicio de identidad temporalmente no disponible'}}}));await page.goto('/admin');await expect(page.getByRole('button',{name:'Volver a comprobar sesión'})).toBeVisible();expect(f.pedidos.some(p=>p.path.startsWith('admin/'))).toBe(false);await expect(page.locator('.metricas')).toHaveCount(0);
});

test('pagos y comprobantes navegan páginas y envían filtros al servidor',async({page})=>{
 await preparar(page,'ADMIN');
 const consultas:string[]=[];
 await page.route('**/api/v1/admin/pagos/pagina**',async route=>{
   const url=new URL(route.request().url());consultas.push(url.search);
   const segunda=url.searchParams.has('cursor'),filtrada=url.searchParams.has('estado');
   await route.fulfill({json:{items:[{id:segunda?'segundo':'primero',reserva_id:RESERVA,estado:filtrada?'INCIERTO':'APROBADO',monto_centimos:2000,reembolso_pendiente:false,creado_en:new Date().toISOString(),referencia:segunda?'Página dos':'Página uno'}],nextCursor:segunda||filtrada?null:'cursor-sintetico'}});
 });
 await page.goto('/admin/pagos');await expect(page.getByText('Página uno',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Página siguiente'}).click();await expect(page.getByText('Página dos',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Por conciliar',exact:true}).click();await expect(page.locator('.estado-incierto')).toBeVisible();
 expect(consultas.some(q=>q.includes('cursor=cursor-sintetico'))).toBe(true);
 expect(new URLSearchParams(consultas.at(-1)).get('estado')).toBe('INCIERTO');expect(new URLSearchParams(consultas.at(-1)).has('cursor')).toBe(false);
 let filtro='';await page.route('**/api/v1/admin/notificaciones/pagina**',async route=>{filtro=new URL(route.request().url()).search;await route.fulfill({json:{items:[],nextCursor:null}});});
 await page.goto('/admin/comprobantes');await page.getByRole('searchbox',{name:'Buscar por reserva'}).fill(RESERVA);await page.getByRole('button',{name:'Buscar reserva',exact:true}).click();
 await expect.poll(()=>new URLSearchParams(filtro).get('reservaId')).toBe(RESERVA);
});

test('respuesta HTML en operaciones muestra un error legible y permite volver a cargar',async({page})=>{
 await preparar(page,'ADMIN');let fallo=true;
 await page.route('**/api/v1/admin/pagos/pagina**',async route=>{if(fallo)await route.fulfill({status:502,contentType:'text/html',body:'<html>Error interno privado</html>'});else await route.fulfill({json:{items:[],nextCursor:null}});});
 await page.goto('/admin/pagos');await expect(page.locator('.aviso.error')).toContainText('respuesta no válida');await expect(page.locator('body')).not.toContainText('Error interno privado');
 fallo=false;await page.getByRole('button',{name:'Actualizar',exact:true}).click();await expect(page.locator('.aviso.error')).toHaveCount(0);
});

const muestra='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
test('cliente reporta Yape y queda en revisión sin confirmar ni volver a cobrar',async({page})=>{
 const f=await preparar(page,'CLIENTE');let reportado=false,posts=0;
 const reserva={...f.reserva,estado:'PENDIENTE',vence_en:new Date(Date.now()+600000).toISOString()};
 const manual={metodo:'YAPE',referencia_declarada:'YAPE-123456',revision_hasta:new Date(Date.now()+7200000).toISOString()};
 await page.route('**/api/v1/pagos/configuracion',r=>r.fulfill({json:{modo:'manual',telefono:'999999999',titular:'Titular sintético',revisionMinutos:120}}));
 await page.route('**/api/v1/reservas/'+RESERVA+'**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.endsWith('/pago-manual')){expect(route.request().postDataJSON().comprobante).toBe(muestra);posts++;reportado=true;return route.fulfill({json:{...reserva,estado:'PROCESANDO',vence_en:null}});}
  const actual={...reserva,estado:reportado?'PROCESANDO':'PENDIENTE'};
  return route.fulfill({json:path.endsWith('/pago')?{reserva:actual,pago:reportado?{estado:'EN_REVISION',origen:'MANUAL',manual}:null,comprobante:null}:actual});
 });
 await page.goto('/cliente/reservas/'+RESERVA);await expect(page.getByText('Titular sintético',{exact:true})).toBeVisible();
 const adjunto=page.getByLabel('Comprobante de Yape');
 const imagen={name:'yape.png',mimeType:'image/png',buffer:Buffer.from(muestra,'base64')};
 await adjunto.setInputFiles(imagen);
 await expect(page.getByAltText('Vista previa del comprobante')).toBeVisible();
 await page.getByText('Quitar imagen').click();
 await adjunto.setInputFiles(imagen);
 await page.getByLabel('Número completo de operación').fill('YAPE-123456');await page.getByLabel('Nombre del pagador').fill('Pagador sintético');await page.getByLabel('Fecha y hora del pago (Lima)').fill('2026-12-01T10:30');
 await page.getByRole('checkbox',{name:/Transferí/}).check();await page.getByRole('button',{name:'Reportar pago realizado'}).click();
 await expect(page.getByText('Pago en revisión. Tu horario sigue protegido; no vuelvas a transferir.')).toBeVisible();expect(posts).toBe(1);await expect(page.getByRole('button',{name:'Reportar pago realizado'})).toHaveCount(0);await expect(page.getByRole('button',{name:'Confirmar pago simulado'})).toHaveCount(0);
});

test('ADMIN debe confirmar verificación del ingreso antes de aprobar Yape',async({page})=>{
 await preparar(page,'ADMIN');let aprobado=false;let enviado:unknown;
 const manual={metodo:'YAPE',referencia_declarada:'YAPE-123456',operado_en:new Date().toISOString(),nombre_pagador:'Pagador sintético',destino_telefono:'999999999',destino_titular:'Titular sintético',revision_hasta:new Date(Date.now()+7200000).toISOString()};
 await page.route('**/api/v1/admin/pagos/pagina**',r=>r.fulfill({json:{items:aprobado?[]:[{id:RESERVA,reserva_id:RESERVA,estado:'EN_REVISION',origen:'MANUAL',manual,monto_centimos:4000,creado_en:new Date().toISOString()}],nextCursor:null}}));
 await page.route('**/api/v1/admin/pagos/'+RESERVA+'/revision-manual',async r=>{enviado=r.request().postDataJSON();aprobado=true;await r.fulfill({json:{id:RESERVA,estado:'CONFIRMADA'}});});
 await page.goto('/admin/pagos');await page.route('**/api/v1/admin/pagos/'+RESERVA+'/comprobante',r=>r.fulfill({json:{imagen:muestra}}));
 await page.getByText('Revisar operación Yape',{exact:true}).click();
 await page.getByText('Ver comprobante',{exact:true}).click();
 await expect(page.getByAltText('Comprobante de Yape enviado por el cliente')).toBeVisible();
 await page.getByRole('button',{name:'Aprobar pago manual',exact:true}).click();
 await expect(page.getByRole('button',{name:'Guardar revisión manual'})).toBeDisabled();await page.getByLabel('Motivo de revisión').fill('Ingreso verificado en la cuenta receptora');await page.getByRole('checkbox',{name:/Verifiqué el ingreso real/}).check();await page.getByRole('button',{name:'Guardar revisión manual'}).click();
 await expect.poll(()=>aprobado).toBe(true);expect(enviado).toEqual({aprobado:true,motivo:'Ingreso verificado en la cuenta receptora',requiereReembolso:false});
});

test('recuperación y reenvío usan destino fijo y mensaje que no revela cuentas',async({page})=>{
 await preparar(page,'CLIENTE',false);const solicitudes:{url:string;body:unknown}[]=[];
 await page.route('**/auth/v1/recover**',async r=>{solicitudes.push({url:r.request().url(),body:r.request().postDataJSON()});await r.fulfill({json:{}});});
 await page.goto('/recuperar');await page.getByLabel('Correo electrónico').fill('musico@example.test');await page.getByRole('button',{name:'Solicitar correo'}).click();await expect(page.getByRole('status').filter({hasText:'Si la cuenta'})).toBeVisible();expect(solicitudes).toHaveLength(1);expect(solicitudes[0].url).toContain(encodeURIComponent('/ingresar'));
 await page.getByRole('button',{name:'Solicitar correo'}).click();await expect(page.locator('.aviso.error')).toContainText('Espera un minuto');expect(solicitudes).toHaveLength(1);
});
