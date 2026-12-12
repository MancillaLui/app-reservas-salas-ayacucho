import {mkdir,writeFile} from 'node:fs/promises';
const web=process.env.DEPLOY_URL||'https://ensaya-web.onrender.com',cdn=process.env.ASSET_PREFIX||'https://ensayaya-assets.onrender.com';
if(![web,cdn].every(u=>new URL(u).protocol==='https:'))throw Error('Se exige HTTPS');
const checks=[];async function get(url){const start=performance.now();try{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();checks.push({url,status:r.status,ms:performance.now()-start,ok:true});return data;}catch{checks.push({url,ok:false,ms:performance.now()-start});return null;}}
const health=await get(web+'/api/v1/health'),w=await get(web+'/release-manifest.json'),c=await get(cdn+'/release-manifest.json');
const ok=health?.status==='ok'&&!!w&&!!c&&w.sha===c.sha&&w.buildId===c.buildId;
const reporte={fecha:new Date().toISOString(),ok,sha:w?.sha??null,checks,alerta:'deshabilitada',limite:'Comprobación puntual; no acredita uptime ni vigilancia continua.'};
if(!ok&&process.env.ALERTAS_HABILITADAS==='true'){
 const destino=process.env.ALERT_WEBHOOK_URL;
 if(!destino)reporte.alerta='sin_configurar';
 else try{if(new URL(destino).protocol!=='https:')throw Error();const r=await fetch(destino,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({servicio:'EnsayaYa',estado:'fallo',fecha:reporte.fecha}),signal:AbortSignal.timeout(10000)});reporte.alerta=r.ok?'enviada':'fallida';}catch{reporte.alerta='fallida';}
}
await mkdir('test-results/monitor',{recursive:true});await writeFile('test-results/monitor/resumen.json',JSON.stringify(reporte,null,2));
console.log(ok?'Salud y versiones web/CDN coherentes.':'Fallo de salud o coherencia de versiones; consultar reporte.');if(!ok)process.exitCode=1;
