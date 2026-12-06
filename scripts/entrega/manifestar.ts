import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,copyFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {cpus,totalmem,platform} from 'node:os';
async function main(){
 const fecha=new Date().toISOString(),id=fecha.replaceAll(/[:.]/g,'-');
 const dir='docs/entrega-integral/evidencias/'+id;await mkdir(dir,{recursive:true});
 const files=execFileSync('git',['ls-files','-co','--exclude-standard'],{encoding:'utf8'}).split(/\r?\n/).filter(x=>/^(src\/|tests\/|scripts\/|supabase\/|\.github\/)|^(package(?:-lock)?\.json|next\.config\.ts|playwright.*\.ts|jest.*\.cjs|tsconfig\.json)$/.test(x));
 const code:Record<string,string>={};for(const file of [...new Set(files)].sort()){try{code[file]=createHash('sha256').update(await readFile(file)).digest('hex');}catch{}}
 const fuenteSha256=createHash('sha256').update(JSON.stringify(code)).digest('hex');
 const artifacts:Record<string,unknown>={};
 for(const file of ['test-results/jest-integral.json','coverage/complete/coverage-summary.json','test-results/browser.json','test-results/e2e.json','test-results/openapi.json','test-results/recuperacion/resumen.json','test-results/carga/entorno.json','test-results/carga/ejecuciones.json','test-results/carga/k6-20.json','test-results/carga/k6-50.json','test-results/carga/k6-stress.json','test-results/carga/k6-smoke.json','test-results/despliegue/resumen.json']){
  try{const bytes=await readFile(file),meta=await stat(file),name=file.replaceAll('/','__');await copyFile(file,join(dir,name));artifacts[file]={archivo:name,sha256:createHash('sha256').update(bytes).digest('hex'),modificado:meta.mtime.toISOString(),bytes:bytes.length};}catch{artifacts[file]={estado:'No disponible; no se atribuye aprobación.'};}
 }
 const manifest={fecha,shaBase:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),estadoGit:execFileSync('git',['status','--short'],{encoding:'utf8'}),fuenteSha256,archivosFuente:code,node:process.version,sistema:platform(),cpu:cpus()[0]?.model,hilos:cpus().length,memoria:totalmem(),artifacts,limites:['SHA base con cambios identificados por hash; no equivale a una ejecución remota de CI.','Fechas de artefactos se conservan; comprobar que corresponden a la fuente y ejecución indicadas.','Ningún reporte acredita usabilidad con participantes, exposición oral o SLA mensual.']};
 await writeFile(join(dir,'manifest.json'),JSON.stringify(manifest,null,2));await writeFile('docs/entrega-integral/evidencias/actual.json',JSON.stringify({directorio:dir,fecha,fuenteSha256},null,2));console.log('Manifest de evidencias:',dir);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
