import {test,expect} from '@playwright/test';
import {preparar} from './fixtures';

test('el sitio público y el músico no muestran enlaces técnicos',async({page})=>{
  await preparar(page,'CLIENTE');
  for(const ruta of ['/','/reservar','/instrumentos','/cliente','/cliente/ayuda']){
    await page.goto(ruta);
    await expect(page.locator(ruta.startsWith('/cliente')?'.contenido-panel h1':'footer.pie')).toBeVisible();
    await expect(page.locator('a[href="/docs"], a[href="/api/v1/openapi"]')).toHaveCount(0);
    await expect(page.getByText(/Swagger|Documentación API/i)).toHaveCount(0);
  }
});

test('la documentación se ofrece en el menú de administración',async({page})=>{
  await preparar(page,'ADMIN');
  await page.goto('/admin');
  await expect(page.getByRole('link',{name:'API / Swagger'})).toHaveAttribute('href','/docs');
});
