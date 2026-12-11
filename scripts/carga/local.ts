import {openSync,closeSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {mkdir,writeFile,readdir,readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {cpus,totalmem,platform} from 'node:os';
import {createClient} from '@supabase/supabase-js';
import {Pool} from 'pg';
import {dataset} from './dataset';
import {planesAplicacion} from './planes';
import {perfilesCarga} from './perfiles';
import {detenerProceso} from '../validacion/procesos';
const env={...process.env};
const root=resolve('.'),appDir=resolve(process.env.CARGA_APP_DIR||'.'),outDir=resolve(process.env.CARGA_RESULT_DIR||'test-results/carga');
if((appDir!==root&&!appDir.startsWith(root+sep))||!outDir.startsWith(resolve('test-results')+sep))throw new Error('Aplicación y resultados deben permanecer dentro del workspace de pruebas.');
async function run(exe:string,args:string[],capture=false,acceptFailure=false,logFile?:string){return new Promise<{out:string;code:number}>((res,rej)=>{const fd=logFile?openSync(logFile,'a'):undefined;const p=spawn(exe,args,{env,windowsHide:true,stdio:fd!==undefined?['ignore',fd,fd]:capture?['ignore','pipe','inherit']:'inherit'});let out='';if(capture)p.stdout!.on('data',d=>{out+=d;});p.once('error',rej);p.once('close',code=>{if(fd!==undefined)closeSync(fd);code===0||acceptFailure?res({out,code:code??1}):rej(new Error('Comando falló: '+args[0]));});});}
function countsDescription(){return 'Histórico mixto: 60.000 confirmadas, 20.000 canceladas y 20.000 expiradas; sin compromisos futuros preexistentes.';}
async function main(){
 const profiles=perfilesCarga(process.argv.slice(2));
 const npm=process.env.npm_execpath;if(!npm)throw new Error('Ejecuta npm run load:local.');
 const sb=(args:string[],capture=false)=>run(process.execPath,[npm,'exec','--','supabase',...args],capture);
 let web:ReturnType<typeof spawn>|undefined,started=false;let webLog:number|undefined;
 await mkdir(outDir,{recursive:true});await mkdir('tmp/carga',{recursive:true});
 await writeFile(resolve(outDir,'plan-ejecucion.json'),JSON.stringify({fecha:new Date().toISOString(),perfiles:profiles,umbrales:{p95Ms:3000,erroresInesperados:0.01,violacionesIntegridad:0}},null,2));
 try{
  await sb(['start','--exclude','mailpit,studio,logflare,vector,edge-runtime,imgproxy,postgres-meta,supavisor'],true);started=true;
  const local=JSON.parse((await sb(['status','-o','json'],true)).out);
  if(!['localhost','127.0.0.1'].includes(new URL(local.API_URL).hostname)||!['localhost','127.0.0.1'].includes(new URL(local.DB_URL).hostname))throw new Error('Carga exige Supabase local.');
  await sb(['db','reset','--local']);
  const auth=createClient(local.API_URL,local.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}),ids:string[]=[],accounts=[];
  for(let n=0;n<200;n++){
   const email=`carga-${n}@ensayaya.test`,password='Carga-local-2026!';
   const {data,error}=await auth.auth.admin.createUser({email,password,email_confirm:true});if(error||!data.user)throw new Error(error?.message??'Cuenta sintética falló');ids.push(data.user.id);accounts.push({email,password});
  }
  const adminAccount={email:'carga-admin@ensayaya.test',password:'Carga-admin-local-2026!'};
  const adminCreated=await auth.auth.admin.createUser({...adminAccount,email_confirm:true});
  if(adminCreated.error||!adminCreated.data.user)throw new Error('No se pudo crear administrador sintético');
  const db=new Pool({connectionString:local.DB_URL});
  try{
   const counts={...await dataset(db,ids),usuarios:201,clientes:200,administradores:1};
   await db.query("INSERT INTO perfiles(id,email,rol) VALUES($1,$2,'ADMIN')",[adminCreated.data.user.id,adminAccount.email]);
   const planes={reservas:(await db.query("EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) SELECT id,creada_en FROM reservas WHERE cliente_id=$1 ORDER BY creada_en DESC,id DESC LIMIT 26",[ids[0]])).rows,aplicacion:await planesAplicacion(db,ids[0])};
   await writeFile(resolve(outDir,'entorno.json'),JSON.stringify({fecha:new Date().toISOString(),sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),shaAplicacion:execFileSync('git',['-C',appDir,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),lockfileSha256:createHash('sha256').update(await readFile('package-lock.json')).digest('hex'),arbol:execFileSync('git',['status','--short'],{encoding:'utf8'}),node:process.version,os:platform(),cpu:cpus()[0]?.model,hilos:cpus().length,memoria:totalmem(),dataset:counts,planes,limites:['Generador, aplicación y BD comparten equipo; no acredita capacidad del alojamiento público.']},null,2));
  }finally{await db.end();}
  await writeFile('tmp/carga/cuentas.json',JSON.stringify(accounts));
  await writeFile('tmp/carga/admin.json',JSON.stringify(adminAccount));
  Object.assign(env,{NEXT_PUBLIC_SUPABASE_URL:local.API_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:local.ANON_KEY,DATABASE_URL:local.DB_URL,DATABASE_SSL:'disable',ASSET_PREFIX:''});
  await run(process.execPath,['node_modules/next/dist/bin/next','build',appDir,'--webpack']);
  const meta=JSON.parse(await readFile(resolve(outDir,'entorno.json'),'utf8'));meta.buildId=(await readFile(resolve(appDir,'.next/BUILD_ID'),'utf8')).trim();meta.perfilDataset=countsDescription();await writeFile(resolve(outDir,'entorno.json'),JSON.stringify(meta,null,2));
  webLog=openSync(resolve(outDir,'servidor.log'),'a');
  env.CARGA_TELEMETRIA=resolve(outDir,'telemetria.json');
  web=spawn(process.execPath,['--require',resolve('scripts/carga/telemetria.cjs'),'node_modules/next/dist/bin/next','start',appDir,'-H','127.0.0.1','-p','3210'],{env,windowsHide:true,stdio:['ignore',webLog,webLog]});
  let healthy=false;for(let n=0;n<90;n++){try{healthy=(await fetch('http://127.0.0.1:3210/api/v1/health')).ok;if(healthy)break;}catch{}await new Promise(r=>setTimeout(r,1000));}if(!healthy)throw new Error('Servidor de carga no arrancó');
  let k6=process.env.K6_BIN||'k6';if(process.platform==='win32'&&!process.env.K6_BIN){const folders=await readdir('tmp/tools/k6');k6=resolve('tmp/tools/k6',folders.find(x=>x.includes('windows-amd64'))!,'k6.exe');}
  Object.assign(env,{BASE_URL:'http://127.0.0.1:3210',AUTH_URL:local.API_URL,ANON_KEY:local.ANON_KEY,ACCOUNTS_FILE:resolve('tmp/carga/cuentas.json'),ADMIN_ACCOUNT_FILE:resolve('tmp/carga/admin.json')});
  await new Promise(r=>setTimeout(r,1100));
  const results=[];
  for(const config of profiles){
   const profile=config.nombre;
   const inicio=JSON.parse(await readFile(env.CARGA_TELEMETRIA!,'utf8'));
   Object.assign(env,{PROFILE:config.modo,VUS:String(config.vus),DURATION:config.duracion,SUMMARY_FILE:resolve(outDir,`k6-${profile}.json`)});
   const result=await run(k6,['run','--quiet','--log-output=none',config.script],false,true,resolve(outDir,`k6-${profile}.log`));
   results.push({perfil:profile,exitCode:result.code,vus:config.vus,duracion:config.duracion});
   await writeFile(resolve(outDir,'ejecuciones.json'),JSON.stringify(results,null,2));
   await new Promise(r=>setTimeout(r,1100));const fin=JSON.parse(await readFile(env.CARGA_TELEMETRIA!,'utf8'));
   if(fin.sql.count<=inicio.sql.count||fin.poolWait.count<=inicio.poolWait.count)throw new Error('No se registraron consultas y conexiones del proceso de aplicación');
   await writeFile(resolve(outDir,`telemetria-${profile}.json`),JSON.stringify({inicio,fin,limite:'Diferencias entre instantáneas de 1 s; tiempos SQL excluyen espera del pool. Instrumentación igual en ambas versiones.'},null,2));
   console.log(JSON.stringify({perfil:profile,exitCode:result.code}));
  }
  await writeFile(resolve(outDir,'ejecuciones.json'),JSON.stringify(results,null,2));if(results.some(x=>x.exitCode!==0))process.exitCode=1;
 }finally{await detenerProceso(web);if(webLog!==undefined)closeSync(webLog);if(started)await sb(['stop'],true);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
