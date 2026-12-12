import {spawn} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {Pool} from 'pg';
import {detenerProceso} from '../validacion/procesos';
const env={...process.env};
const active=new Set<ReturnType<typeof spawn>>();
let stopping=false,closing:Promise<unknown>|undefined;
const close=()=>closing??=Promise.all([...active].map(detenerProceso));
async function run(args:string[],capture=false){
 return new Promise<string>((resolve,reject)=>{
  const child=spawn(process.execPath,args,{env,windowsHide:true,stdio:capture?['ignore','pipe','inherit']:'inherit'});active.add(child);let out='';
  if(capture)child.stdout!.on('data',d=>{out+=d;});
  child.once('error',reject);child.once('exit',code=>{active.delete(child);code===0?resolve(out):reject(new Error('Comando local falló: '+args.slice(0,3).join(' ')));});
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
  Object.assign(env,{E2E_SERVICE_ROLE_KEY:local.SERVICE_ROLE_KEY,NEXT_PUBLIC_SUPABASE_URL:local.API_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:local.ANON_KEY,DATABASE_URL:local.DB_URL,DATABASE_SSL:'disable',ASSET_PREFIX:'',E2E_PASSWORD:'Ensaya-local-2026!',DEMO_ESCENARIOS:'true',NEXT_PUBLIC_DEMO_ESCENARIOS:'true'});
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
  if(process.argv.includes('--usabilidad')||process.argv.includes('--usabilidad-check')){
   const stop=()=>{stopping=true;void close().catch(()=>{});};process.once('SIGINT',stop);process.once('SIGTERM',stop);
   console.log('Demo aislada: http://127.0.0.1:3108 · cliente@ensayaya.test / admin@ensayaya.test · contraseña sintética: '+env.E2E_PASSWORD+' · Ctrl+C para detener y esperar el cierre.');
   let failure:unknown;const execution=Promise.all([run(['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3108']),run(['--import','tsx','scripts/operacion/worker.ts'])]).catch(e=>{failure=e;});
   if(process.argv.includes('--usabilidad-check')){
    let healthy=false;for(let i=0;i<90;i++){if(failure)throw failure;try{healthy=(await fetch('http://127.0.0.1:3108/api/v1/health',{signal:AbortSignal.timeout(2000)})).ok;if(healthy)break;}catch{}await new Promise(r=>setTimeout(r,500));}
    if(!healthy)throw new Error('Demo no inició');
    const client=createClient(local.API_URL,local.ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await client.auth.signInWithPassword({email:'cliente@ensayaya.test',password:env.E2E_PASSWORD!});if(error||!data.session)throw new Error('Auth de demo falló');
    const r=await fetch('http://127.0.0.1:3108/api/v1/yo',{headers:{Authorization:'Bearer '+data.session.access_token},signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error('API de demo falló');
    if(failure)throw failure;console.log('Demo verificada: Auth local, API persistida y cierre de procesos.');stopping=true;await close();
   }
   await execution;if(failure&&!stopping)throw failure;
  }else await run(['node_modules/@playwright/test/cli.js','test','--config','playwright.e2e.config.ts']);
 }finally{await close();if(started)await sb(['stop']);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
