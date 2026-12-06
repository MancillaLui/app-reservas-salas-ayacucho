import {Pool} from 'pg';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {Database} from '../../src/servidor/infraestructura/persistencia/database';
import {esquemaPruebas} from '../../tests/integration/esquema';
import {dataset} from '../carga/dataset';
async function main(){
 const port=await new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p));});});
 const password=randomUUID(),name='ensayaya-restore-'+randomUUID().replaceAll('-','');
 const image='public.ecr.aws/supabase/postgres:17.12.0.006';
 const run=(args:string[])=>new Promise<void>((res,rej)=>{const p=spawn('docker',args,{env:{...process.env,POSTGRES_PASSWORD:password,PGPASSWORD:password},windowsHide:true,stdio:'inherit'});p.once('error',rej);p.once('exit',c=>c===0?res():rej(new Error('Docker falló: '+args[0])));});
 const pools:Pool[]=[];let started=false;
 try{
  await run(['run','-d','--name',name,'-e','POSTGRES_PASSWORD','-p',`127.0.0.1:${port}:5432`,image]);started=true;
  const url=(db:string)=>`postgresql://postgres:${password}@127.0.0.1:${port}/${db}`;
  const control=new Pool({connectionString:url('postgres')});pools.push(control);
  let ready=false;for(let n=0;n<60;n++){try{await control.query('SELECT 1');ready=true;break;}catch{}await new Promise(r=>setTimeout(r,1000));}if(!ready)throw new Error('PostgreSQL de restauración no arrancó');
  await control.query('CREATE DATABASE origen_test');await control.query('CREATE DATABASE destino_test');
  const origin=new Database(url('origen_test'),'disable');pools.push(origin.pool);await esquemaPruebas(origin);await dataset(origin.pool);
  await mkdir('test-results/recuperacion',{recursive:true});
  let start=performance.now();await run(['exec','-e','PGPASSWORD',name,'pg_dump','-U','postgres','-d','origen_test','-Fc','-f','/tmp/sintetico.dump']);const backupMs=performance.now()-start;
  start=performance.now();await run(['exec','-e','PGPASSWORD',name,'pg_restore','-U','postgres','-d','destino_test','--no-owner','--no-privileges','/tmp/sintetico.dump']);const restoreMs=performance.now()-start;
  const target=new Pool({connectionString:url('destino_test')});pools.push(target);
  const fingerprint=async(p:Pool)=>{const rows=[];for(const table of ['perfiles','salas','equipos','reservas','alquileres','alquiler_items','schema_migrations'])rows.push({tabla:table,...(await p.query(`SELECT count(*)::int AS cantidad,md5(string_agg(to_jsonb(t)::text,'' ORDER BY to_jsonb(t)::text)) AS hash FROM ${table} t`)).rows[0]});return rows;};
  const antes=await fingerprint(origin.pool),despues=await fingerprint(target);if(JSON.stringify(antes)!==JSON.stringify(despues))throw new Error('La restauración no coincide con origen.');
  const report={fecha:new Date().toISOString(),entorno:'PostgreSQL 17 en contenedor efímero local; datos sintéticos',backupMs,restoreMs,coinciden:true,tablas:despues,limite:'Tiempo de restauración técnico; no acredita RTO/RPO de producción.'};await writeFile('test-results/recuperacion/resumen.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{for(const p of pools)await p.end();if(started&&/^ensayaya-restore-[0-9a-f]+$/.test(name))await run(['rm','-f',name]);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
