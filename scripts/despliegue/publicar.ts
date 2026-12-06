import {spawn} from 'node:child_process';
import {createCipheriv,randomBytes,createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
async function main(){
 const prepareOnly=process.argv.includes('--prepare-only');
 const required=['DATABASE_URL','BACKUP_ENCRYPTION_KEY','RELEASE_SHA',...(prepareOnly?[]:['RENDER_API_KEY','RENDER_CDN_SERVICE','RENDER_WEB_SERVICE','ASSET_PREFIX','DEPLOY_URL'])];
 for(const key of required)if(!process.env[key])throw new Error('Falta configuración de producción: '+key);
 const key=Buffer.from(process.env.BACKUP_ENCRYPTION_KEY!,'base64');if(key.length!==32)throw new Error('BACKUP_ENCRYPTION_KEY debe contener 32 bytes base64.');
 const sha=process.env.RELEASE_SHA!;if(!/^[0-9a-f]{40}$/.test(sha))throw new Error('SHA inválido');
 const api=async(path:string,method='GET',body?:unknown)=>{
  const r=await fetch('https://api.render.com/v1/'+path,{method,headers:{Authorization:'Bearer '+process.env.RENDER_API_KEY,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw new Error('Render rechazó '+method+' '+path+' ('+r.status+')');return r.status===204?null:r.json();
 };
 const wait=async(id:string,deployId:string)=>{for(let n=0;n<120;n++){const d=await api(`services/${id}/deploys/${deployId}`);if(d.status==='live')return;if(['build_failed','update_failed','canceled','deactivated'].includes(d.status))throw new Error('Despliegue Render falló: '+d.status);await new Promise(r=>setTimeout(r,5000));}throw new Error('Timeout verificando Render');};
 // Backup encrypted in memory: plaintext is never persisted or uploaded.
 const conn=new URL(process.env.DATABASE_URL!);
 // pg_dump does not expand a connection URI supplied through PGDATABASE.
 const pgEnv={...process.env,PGHOST:conn.hostname,PGPORT:conn.port||'5432',PGUSER:decodeURIComponent(conn.username),PGPASSWORD:decodeURIComponent(conn.password),PGDATABASE:conn.pathname.slice(1),PGSSLMODE:'verify-full',PGSSLROOTCERT:'/cert.crt',PGCONNECT_TIMEOUT:'15'};
 const backupStarted=Date.now();
 const backupContainer='ensayaya-backup-'+process.pid+'-'+backupStarted;
 let dump:Buffer;
 try {
  dump=await new Promise<Buffer>((res,rej)=>{const chunks:Buffer[]=[];const p=spawn('docker',['run','--rm','--name',backupContainer,...['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE','PGSSLMODE','PGSSLROOTCERT','PGCONNECT_TIMEOUT'].flatMap(k=>['-e',k]),'-v',resolve('certs/supabase-prod-ca-2021.crt')+':/cert.crt:ro','postgres:17','pg_dump','-Fc'],{env:pgEnv,stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:180000});p.stdout.on('data',b=>chunks.push(b));p.stderr.on('data',()=>{});p.once('error',rej);p.once('exit',c=>c===0?res(Buffer.concat(chunks)):rej(new Error('Backup verificado por TLS falló; migración cancelada.')));});
 } finally {
  // Limit cleanup to the container created by this invocation, including timeout.
  await new Promise<void>(done=>{const p=spawn('docker',['rm','-f',backupContainer],{stdio:'ignore',windowsHide:true,timeout:15000});p.once('error',()=>done());p.once('exit',()=>done());});
 }
 if(dump.subarray(0,5).toString()!=='PGDMP')throw new Error('Backup no tiene formato PostgreSQL custom; migración cancelada.');
 const dumpBytes=dump.length;
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),encrypted=Buffer.concat([cipher.update(dump),cipher.final()]);dump.fill(0);
 const archive=Buffer.concat([Buffer.from('ENSAYAYA1'),iv,cipher.getAuthTag(),encrypted]);
 await mkdir('output/backup',{recursive:true});await writeFile(`output/backup/${sha}.dump.enc`,archive);
 await writeFile(`output/backup/${sha}.json`,JSON.stringify({fecha:new Date().toISOString(),sha,backupMs:Date.now()-backupStarted,dumpBytes,cipherBytes:archive.length,cipherSha256:createHash('sha256').update(archive).digest('hex'),tls:'verify-full',cifrado:'AES-256-GCM'},null,2));
 const migration=await new Promise<number>((res,rej)=>{const p=spawn(process.execPath,['--import','tsx','scripts/base-datos/migrate.ts'],{stdio:'inherit',windowsHide:true});p.once('error',rej);p.once('exit',c=>res(c??1));});if(migration)throw new Error('Migraciones fallaron; despliegue cancelado.');
 if(prepareOnly){console.log('Backup cifrado y migraciones completados; sin despliegue.');return;}
 for(const id of [process.env.RENDER_CDN_SERVICE!,process.env.RENDER_WEB_SERVICE!]){
  const service=await api('services/'+id);
  if(service.serviceDetails?.plan&&service.serviceDetails.plan!=='free')throw new Error('El servicio debe ser gratuito.');
  await api(`services/${id}/env-vars/RELEASE_SHA`,'PUT',{value:sha});
  const deploy=await api(`services/${id}/deploys`,'POST',{commitId:sha,clearCache:'do_not_clear'});await wait(id,deploy.id);
  if(id===process.env.RENDER_CDN_SERVICE){const r=await fetch(process.env.ASSET_PREFIX+'/release-manifest.json');if(!r.ok||(await r.json()).sha!==sha)throw new Error('CDN no tiene la compilación esperada');}
 }
 const check=await new Promise<number>((res,rej)=>{const p=spawn(process.execPath,['--import','tsx','scripts/despliegue/verificar.ts'],{stdio:'inherit',windowsHide:true});p.once('error',rej);p.once('exit',c=>res(c??1));});if(check)throw new Error('Verificación posterior falló');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
