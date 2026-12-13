import {cifrarRespaldo,descifrarRespaldo} from './cifrado';
import {crearServicios} from '../../src/servidor/composicion';
import {Pool} from 'pg';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomBytes,randomUUID} from 'node:crypto';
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
  // Non-empty payments, receipts and histories, generated through business services.
  const servicios=crearServicios(origin);
  const actor={id:'30000000-0000-4000-8000-000000000001',role:'CLIENTE' as const};
  const inicio=new Date(Date.now()+7*86400000);
  inicio.setUTCHours(17,0,0,0); // Mediodía en Lima, independiente de la hora de ejecución.
  const fin=new Date(inicio.getTime()+3600000);
  const reserva=await servicios.reservas.crear(actor,{salaId:'10000000-0000-4000-8000-000000000001',inicio:inicio.toISOString(),fin:fin.toISOString(),equipos:[]});
  await servicios.reservas.pagar(actor,reserva.id,'restauracion-cifrada','aprobado','normal');
  await servicios.reservas.reprogramar(actor,reserva.id,{inicio:new Date(inicio.getTime()+86400000).toISOString(),fin:new Date(fin.getTime()+86400000).toISOString(),motivo:'Ensayo de recuperación'});
  await servicios.reservas.cancelar(actor,reserva.id,'Cancelación sintética de restauración');
  const alquiler=await servicios.alquileres.crear(actor,{retiro:inicio.toISOString(),devolucion:fin.toISOString(),instrumentos:[{equipoId:'20000000-0000-4000-8000-000000000001',cantidad:1}]});
  await servicios.alquileres.actuar(actor,alquiler.id,'cancelar','Solicitud sintética');
  const manual=await servicios.reservas.crear(actor,{salaId:'10000000-0000-4000-8000-000000000002',inicio:inicio.toISOString(),fin:fin.toISOString(),equipos:[]});
  await servicios.pagosManuales.reportar(actor,manual.id,'restore-manual-'+manual.id,{referencia:'YAPE-RESTORE-123456',operadoEn:new Date(Date.now()-60000).toISOString(),nombrePagador:'Pagador sintético'},{modo:'manual',telefono:'999999999',titular:'Titular sintético',revisionMinutos:120});
  const pagoManual=(await origin.query('SELECT id FROM pagos WHERE reserva_id=$1',[manual.id])).rows[0];
  const revisor={id:'30000000-0000-4000-8000-000000000002',role:'ADMIN' as const};await origin.query("UPDATE perfiles SET rol='ADMIN' WHERE id=$1",[revisor.id]);
  await servicios.pagosManuales.revisar(revisor,pagoManual.id,{aprobado:true,motivo:'Verificación sintética para restauración',requiereReembolso:false});
  await mkdir('test-results/recuperacion',{recursive:true});
  const binario=(args:string[],input?:Buffer)=>new Promise<Buffer>((res,rej)=>{
    const chunks:Buffer[]=[];
    const p=spawn('docker',args,{env:{...process.env,PGPASSWORD:password},windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:180000});
    p.stdout.on('data',b=>chunks.push(b));p.stderr.on('data',()=>{});p.stdin.on('error',()=>{});
    p.once('error',rej);p.once('close',c=>c===0?res(Buffer.concat(chunks)):rej(new Error('Operación de respaldo/restauración falló.')));
    p.stdin.end(input);
  });
  let start=performance.now();
  const dump=await binario(['exec','-e','PGPASSWORD',name,'pg_dump','-U','postgres','-d','origen_test','-Fc']);
  const key=randomBytes(32),archive=cifrarRespaldo(dump,key);dump.fill(0);
  const archivo='test-results/recuperacion/sintetico.dump.enc';await writeFile(archivo,archive);
  const guardado=await readFile(archivo);
  let rechazaClave=false,rechazaAlteracion=false;
  try{descifrarRespaldo(guardado,randomBytes(32));}catch{rechazaClave=true;}
  const alterado=Buffer.from(guardado);alterado[alterado.length-1]^=1;
  try{descifrarRespaldo(alterado,key);}catch{rechazaAlteracion=true;}
  if(!rechazaClave||!rechazaAlteracion)throw new Error('El cifrado no rechazó una entrada inválida.');
  const recuperado=descifrarRespaldo(guardado,key);key.fill(0);
  const backupMs=performance.now()-start;
  start=performance.now();
  try{await binario(['exec','-i','-e','PGPASSWORD',name,'pg_restore','-U','postgres','-d','destino_test','--no-owner','--no-privileges','--exit-on-error'],recuperado);}
  finally{recuperado.fill(0);}
  const restoreMs=performance.now()-start;
  const target=new Pool({connectionString:url('destino_test')});pools.push(target);
  const fingerprint=async(p:Pool)=>{
    const tablas=(await p.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows;
    const rows=[];
    for(const {tablename} of tablas){const quoted='"'+tablename.replaceAll('"','""')+'"';rows.push({tabla:tablename,...(await p.query(`SELECT count(*)::int AS cantidad,md5(string_agg(to_jsonb(t)::text,'' ORDER BY to_jsonb(t)::text)) AS hash FROM public.${quoted} t`)).rows[0]});}
    return rows;
  };
  const antes=await fingerprint(origin.pool),despues=await fingerprint(target);if(JSON.stringify(antes)!==JSON.stringify(despues))throw new Error('La restauración no coincide con origen.');
  const report={cifrado:'ENSAYAYA1 / AES-256-GCM',rechazaClave,rechazaAlteracion,alcance:'Todas las tablas public; pagos, notificaciones e historiales con datos sintéticos. No incluye recuperación del servicio Auth gestionado.',fecha:new Date().toISOString(),entorno:'PostgreSQL 17 en contenedor efímero local; datos sintéticos',backupMs,restoreMs,coinciden:true,tablas:despues,limite:'Tiempo de restauración técnico; no acredita RTO/RPO de producción.'};await writeFile('test-results/recuperacion/resumen.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{for(const p of pools)await p.end();if(started&&/^ensayaya-restore-[0-9a-f]+$/.test(name))await run(['rm','-f',name]);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
