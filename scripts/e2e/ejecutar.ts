import {spawn} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {Pool} from 'pg';
import {detenerProceso} from '../validacion/procesos';
const env={...process.env};
let active:ReturnType<typeof spawn>|undefined;
async function run(args:string[],capture=false){
 return new Promise<string>((resolve,reject)=>{
  const child=spawn(process.execPath,args,{env,windowsHide:true,stdio:capture?['ignore','pipe','inherit']:'inherit'});active=child;let out='';
  if(capture)child.stdout!.on('data',d=>{out+=d;});
  child.once('error',reject);child.once('exit',code=>{active=undefined;code===0?resolve(out):reject(new Error('Comando local falló: '+args.slice(0,3).join(' ')));});
 });
}
async function main(){
 // Use the installed npm entry point, not an assumed node_modules/npm package.
 const npm=process.env.npm_execpath;if(!npm)throw new Error('Ejecuta mediante npm run test:e2e.');
 const sb=async(args:string[],capture=false)=>run([npm,'exec','--','supabase',...args],capture);
 let started=false;
 try{
  await sb(['start','--exclude','mailpit,studio,logflare,vector,edge-runtime,imgproxy,postgres-meta,supavisor'],true);started=true;
  const local=JSON.parse(await sb(['status','-o','json'],true));
  if(!['localhost','127.0.0.1'].includes(new URL(local.API_URL).hostname)||!['localhost','127.0.0.1'].includes(new URL(local.DB_URL).hostname))throw new Error('Supabase E2E debe ser local.');
  await sb(['db','reset','--local']);
  Object.assign(env,{NEXT_PUBLIC_SUPABASE_URL:local.API_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:local.ANON_KEY,DATABASE_URL:local.DB_URL,DATABASE_SSL:'disable',ASSET_PREFIX:'',E2E_PASSWORD:'Ensaya-local-2026!'});
  const auth=createClient(local.API_URL,local.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const db=new Pool({connectionString:local.DB_URL});
  try{
   for(const [nombre,rol] of [['cliente','CLIENTE'],['otro','CLIENTE'],['admin','ADMIN']]){
    const email=nombre+'@ensayaya.test';const {data,error}=await auth.auth.admin.createUser({email,password:env.E2E_PASSWORD,email_confirm:true});if(error||!data.user)throw new Error(error?.message??'No se pudo crear cuenta local');
    await db.query('INSERT INTO perfiles(id,email,rol) VALUES($1,$2,$3)',[data.user.id,email,rol]);
   }
   await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES('10000000-0000-4000-8000-000000000001','Sala E2E',2000)");
   await db.query("INSERT INTO equipos(id,nombre,categoria,precio_centimos,stock,precio_evento_centimos,alquiler_habilitado) VALUES('20000000-0000-4000-8000-000000000001','Guitarra E2E','Cuerdas',1000,1,5000,true)");
  }finally{await db.end();}
  await run(['node_modules/next/dist/bin/next','build','--webpack']);
  await run(['node_modules/@playwright/test/cli.js','test','--config','playwright.e2e.config.ts']);
 }finally{await detenerProceso(active);if(started)await sb(['stop']);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
