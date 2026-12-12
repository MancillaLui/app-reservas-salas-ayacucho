import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
test('enlace recovery local permite cambiar contraseña y volver a ingresar',async({page,request})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;if(!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw new Error('Auth de recuperación debe ser local');
 const admin=createClient(url,process.env.E2E_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await admin.auth.admin.generateLink({type:'recovery',email:'cliente@ensayaya.test',options:{redirectTo:'http://127.0.0.1:3108/ingresar'}});if(error)throw new Error('No se generó enlace de recuperación local');
 await page.goto(data.properties.action_link);await expect(page.getByRole('heading',{name:'Cambiar contraseña',exact:true})).toBeVisible();
 const clave='Cambio-local-verificado-2026!';await page.getByLabel('Nueva contraseña',{exact:true}).fill(clave);await page.getByLabel('Repite la contraseña').fill(clave);await page.getByRole('button',{name:'Guardar nueva contraseña'}).click();await expect(page.getByRole('status').filter({hasText:'Contraseña actualizada'})).toBeVisible();
 const headers={apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!};
 const nueva=await request.post(url+'/auth/v1/token?grant_type=password',{headers,data:{email:'cliente@ensayaya.test',password:clave}});expect(nueva.status()).toBe(200);
 const anterior=await request.post(url+'/auth/v1/token?grant_type=password',{headers,data:{email:'cliente@ensayaya.test',password:process.env.E2E_PASSWORD}});expect(anterior.status()).toBe(400);
});
