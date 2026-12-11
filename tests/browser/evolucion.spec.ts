import {test,expect} from '@playwright/test';
import {preparar,SALA,RESERVA} from './fixtures';

test('detalle de sala conserva datos reales del catálogo y acceso a reservar',async({page})=>{
  await preparar(page,'CLIENTE',false);await page.goto('/');await page.getByRole('link',{name:'Conocer la sala'}).click();
  await expect(page).toHaveURL('/salas/'+SALA);await expect(page.getByRole('heading',{name:'Sala principal',exact:true})).toBeVisible();
  await expect(page.getByRole('img',{name:'Ilustración musical de Sala principal'})).toBeVisible();
  await page.getByRole('link',{name:'Ver horarios y reservar',exact:true}).click();await expect(page).toHaveURL('/reservar?sala='+SALA);
});
test('músico reprograma y ve historial sin volver a pagar',async({page})=>{
  const f=await preparar(page,'CLIENTE');await page.goto('/cliente');await expect(page.locator('.proximo-ensayo')).toContainText('Sala principal');
  await page.getByRole('link',{name:'Gestionar mi ensayo'}).click();await page.getByRole('button',{name:'Reprogramar ensayo'}).click();
  const d=new Date(Date.now()+7*86400000).toISOString().slice(0,10);await page.getByLabel('Nuevo inicio',{exact:true}).fill(d+'T18:00');await page.getByLabel('Motivo de reprogramación').fill('Ensayo una semana después');await page.getByRole('button',{name:'Confirmar nuevo horario'}).click();
  await expect(page.getByRole('heading',{name:'Historial de horarios'})).toBeVisible();await expect(page.locator('.historial-horario')).toContainText('Ensayo una semana después');
  expect(f.pedidos.filter(p=>p.path.endsWith('/pago')&&p.method==='POST')).toHaveLength(0);expect(f.pedidos.filter(p=>p.path.endsWith('/reprogramacion'))).toHaveLength(1);
});
test('reprogramación con conflicto conserva el horario y permite corregir',async({page})=>{
  await preparar(page,'CLIENTE');await page.route('**/api/v1/reservas/*/reprogramacion',r=>r.fulfill({status:409,json:{error:{message:'La sala está ocupada en el nuevo horario.'}}}));
  await page.goto('/cliente/reservas/'+RESERVA);const antes=await page.locator('.detalle-horario').innerText();await page.getByRole('button',{name:'Reprogramar ensayo'}).click();
  await page.getByLabel('Nuevo inicio',{exact:true}).fill(new Date(Date.now()+7*86400000).toISOString().slice(0,10)+'T18:00');await page.getByLabel('Motivo de reprogramación').fill('Cambio de ensayo');await page.getByRole('button',{name:'Confirmar nuevo horario'}).click();
  await expect(page.locator('.contenido-panel .aviso.error')).toContainText('La sala está ocupada');expect(await page.locator('.detalle-horario').innerText()).toBe(antes);await expect(page.getByRole('button',{name:'Confirmar nuevo horario'})).toBeEnabled();
});
test('reportes por período muestran agregados y errores sin resultados anteriores',async({page})=>{
  const f=await preparar(page,'ADMIN');await page.goto('/admin/reportes');await expect(page.locator('.reportes-metricas')).toContainText('240');await expect(page.getByText('Pagos aprobados (todos los orígenes)',{exact:true})).toBeVisible();
  await page.getByLabel('Desde',{exact:true}).fill('2026-12-02');await page.getByLabel('Hasta',{exact:true}).fill('2026-12-10');const respuesta=page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/api/v1/admin/reportes'&&u.searchParams.get('desde')==='2026-12-02'&&u.searchParams.get('hasta')==='2026-12-10';});await page.getByRole('button',{name:'Consultar período'}).click();const url=new URL((await respuesta).url());expect(url.searchParams.get('desde')).toBe('2026-12-02');expect(url.searchParams.get('hasta')).toBe('2026-12-10');
  await expect.poll(()=>f.pedidos.some(x=>x.path==='admin/reportes')).toBe(true);await expect(page.locator('.barra-sala')).toContainText('126.5 h confirmadas');
  await page.route('**/api/v1/admin/reportes*',r=>r.fulfill({status:400,json:{error:{message:'El período debe comprender entre 1 y 90 días.'}}}));await page.getByRole('button',{name:'Actualizar reportes'}).click();await expect(page.locator('.contenido-panel .aviso.error')).toContainText('90 días');await expect(page.locator('.reportes-metricas')).toHaveCount(0);
});
test('nuevas pantallas y formulario mantienen ancho, teclado y capturas',async({page})=>{
  test.setTimeout(90000);await preparar(page,'ADMIN');
  for(const width of [1365,768,390]){await page.setViewportSize({width,height:1000});for(const path of ['/salas/'+SALA,'/admin/reportes','/admin/reservas/'+RESERVA]){await page.goto(path);await expect(page.locator('h1')).toBeVisible();await expect(page.locator('.cargando')).toHaveCount(0);if(path.includes('/reservas/')){await page.getByRole('button',{name:'Reprogramar ensayo'}).focus();await page.keyboard.press('Enter');const input=page.getByLabel('Nuevo inicio',{exact:true});await input.focus();await expect(input).toHaveCSS('outline-style','solid');await page.getByLabel('Motivo de reprogramación').focus();await page.keyboard.type('Ensayo reprogramado con teclado');await expect(page.getByLabel('Motivo de reprogramación')).toHaveValue('Ensayo reprogramado con teclado');}expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await page.screenshot({path:`test-results/evolucion-${path.includes('reportes')?'reportes':path.includes('reservas')?'reprogramacion':'sala'}-${width}.png`,fullPage:true});}}
});
