import {spawn} from 'node:child_process';
import {createCipheriv,randomBytes} from 'node:crypto';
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
 const conn=new URL(process.env.DATABASE_URL!);conn.searchParams.set('sslmode','verify-full');conn.searchParams.set('sslrootcert','/cert.crt');
 const dump=await new Promise<Buffer>((res,rej)=>{const chunks:Buffer[]=[];const p=spawn('docker',['run','--rm','-e','PGDATABASE','-v',resolve('certs/supabase-prod-ca-2021.crt')+':/cert.crt:ro','postgres:17','pg_dump','-Fc'],{env:{...process.env,PGDATABASE:conn.toString()},stdio:['ignore','pipe','pipe'],windowsHide:true});p.stdout.on('data',b=>chunks.push(b));p.stderr.on('data',()=>{});p.once('error',rej);p.once('exit',c=>c===0?res(Buffer.concat(chunks)):rej(new Error('Backup verificado por TLS falló; migración cancelada.')));});
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),encrypted=Buffer.concat([cipher.update(dump),cipher.final()]);dump.fill(0);
 await mkdir('output/backup',{recursive:true});await writeFile(`output/backup/${sha}.dump.enc`,Buffer.concat([Buffer.from('ENSAYAYA1'),iv,cipher.getAuthTag(),encrypted]));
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
