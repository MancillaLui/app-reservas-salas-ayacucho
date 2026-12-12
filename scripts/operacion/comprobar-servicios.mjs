import {mkdir,writeFile} from 'node:fs/promises';
const web=process.env.DEPLOY_URL||'https://ensaya-web.onrender.com',cdn=process.env.ASSET_PREFIX||'https://ensayaya-assets.onrender.com';
if(![web,cdn].every(u=>new URL(u).protocol==='https:'))throw Error('Se exige HTTPS');
const checks=[];async function get(url){const start=performance.now(),r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Servicio no disponible: '+r.status);checks.push({url,status:r.status,ms:performance.now()-start});return r.json();}
const health=await get(web+'/api/v1/health'),w=await get(web+'/release-manifest.json'),c=await get(cdn+'/release-manifest.json');if(health.status!=='ok'||w.sha!==c.sha||w.buildId!==c.buildId)throw Error('Salud o versiones inconsistentes');
await mkdir('test-results/monitor',{recursive:true});await writeFile('test-results/monitor/resumen.json',JSON.stringify({fecha:new Date().toISOString(),sha:w.sha,checks,limite:'Comprobación puntual; no acredita uptime ni alertas externas.'},null,2));console.log('Salud y versiones web/CDN coherentes.');
