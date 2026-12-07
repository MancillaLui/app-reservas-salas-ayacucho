import {readFile,writeFile} from 'node:fs/promises';
async function main(){
 const profiles=[];
 for(const nombre of ['antes','despues']){
  const root=`test-results/comparacion/${nombre}`;
  const env=JSON.parse(await readFile(root+'/entorno.json','utf8'));
  const k6=JSON.parse(await readFile(root+'/k6-comparison.json','utf8'));
  const t=JSON.parse(await readFile(root+'/telemetria-comparison.json','utf8'));
  const delta=(key:string,field:string)=>t.fin[key][field]-t.inicio[key][field];
  const consultas=delta('sql','count'),conexiones=delta('poolWait','count');
  profiles.push({nombre,shaAplicacion:env.shaAplicacion,shaHarness:env.sha,lockfileSha256:env.lockfileSha256,cpu:env.cpu,hilos:env.hilos,memoria:env.memoria,node:env.node,dataset:env.dataset,p95Ms:k6.metrics.http_req_duration.values['p(95)'],solicitudes:k6.metrics.http_reqs.values.count,erroresInesperados:k6.metrics.errores_inesperados.values.rate,violacionesObservadas:k6.metrics.violaciones_integridad.values.rate,consultas,sqlPromedioMs:delta('sql','totalMs')/consultas,sqlErrores:delta('sql','errors'),conexiones,poolEsperaPromedioMs:delta('poolWait','totalMs')/conexiones,poolTimeouts:delta('poolWait','errors'),maxEnColaObservado:t.fin.maxWaiting});
 }
 const a=profiles[0],b=profiles[1];
 const equivalentes=['cpu','hilos','memoria','node','lockfileSha256','dataset'].every(k=>JSON.stringify(a[k as keyof typeof a])===JSON.stringify(b[k as keyof typeof b]));
 if(!equivalentes)throw new Error('Las condiciones registradas no coinciden; no emitir comparación equivalente');
 const result={fecha:new Date().toISOString(),condicionesEquivalentes:true,perfil:'5 VUs durante 60 s por revisión, secuencialmente en el mismo runner; base restablecida para cada revisión',profiles,limites:['Comparación breve de rutas comunes de reserva, pago y cancelación; no sustituye perfiles sostenidos ni prueba todas las funciones añadidas.','Mismas dependencias instaladas desde el lockfile actual para aislar las fuentes de aplicación.','El listado anterior ignora limit=25 y devuelve hasta 200 registros; el actual devuelve la página solicitada de 25. Ese cambio funcional forma parte de la comparación.','SQL y pool medidos por el mismo preload en ambos procesos. Incluye consultas de la aplicación; sin SQL, parámetros, tokens ni credenciales.','Diferencias entre instantáneas de 1 s; medias observadas y cola máxima. No afirmar mejora general ni significancia estadística con una corrida breve.']};
 await writeFile('test-results/comparacion/comparacion.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
