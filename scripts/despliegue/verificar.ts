import {resolve4,resolveCname} from 'node:dns/promises';
import {mkdir,writeFile} from 'node:fs/promises';
async function main(){
 const web=process.env.DEPLOY_URL,cdn=process.env.ASSET_PREFIX;
 if(!web||!cdn)throw new Error('Configura DEPLOY_URL y ASSET_PREFIX.');
 if(![web,cdn].every(x=>new URL(x).protocol==='https:'))throw new Error('Se exige HTTPS.');
 const manifest=await (await fetch(cdn+'/release-manifest.json')).json();
 if(manifest.sha!==process.env.RELEASE_SHA)throw new Error('CDN no corresponde al SHA esperado');
 const webRelease=await fetch(web+'/release-manifest.json',{cache:'no-store'});
 if(!webRelease.ok)throw new Error('Web no publica su manifest verificable');
 const webManifest=await webRelease.json();
 if(webManifest.sha!==manifest.sha||webManifest.buildId!==manifest.buildId||JSON.stringify(webManifest.files)!==JSON.stringify(manifest.files))throw new Error('Web y CDN no corresponden a la misma compilación');
 const checks=[];
 for(const url of [web+'/api/v1/health',web+'/api/v1/openapi',cdn+manifest.probe,cdn+manifest.probe]){
  const t=performance.now(),r=await fetch(url);await r.arrayBuffer();checks.push({url,status:r.status,ms:performance.now()-t,headers:Object.fromEntries(['cache-control','age','etag','cf-cache-status','x-cache','content-type'].map(k=>[k,r.headers.get(k)]))});if(!r.ok)throw new Error('Verificación HTTP falló: '+url);
 }
 const dns=[];for(const url of [web,cdn]){const hostname=new URL(url).hostname;dns.push({hostname,A:await resolve4(hostname),CNAME:await resolveCname(hostname).catch(()=>[])});}
 await mkdir('test-results/despliegue',{recursive:true});await writeFile('test-results/despliegue/resumen.json',JSON.stringify({fecha:new Date().toISOString(),sha:manifest.sha,dns,checks,limite:'Cabeceras registradas; un HIT solo se acredita si lo informa el proveedor.'},null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
