import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
test.each([false,true])('monitor registra fallos y solo intenta alerta cuando está habilitada (%s)',habilitada=>{
 mkdirSync('tmp',{recursive:true});const dir=mkdtempSync(resolve('tmp/monitor-test-'));const archivo=pathToFileURL(resolve('scripts/operacion/comprobar-servicios.mjs')).href;
 const code=`let llamadas=0;globalThis.fetch=async()=>{llamadas++;return new Response('{}',{status:llamadas<=3?503:200});};await import(${JSON.stringify(archivo)});console.log('llamadas='+llamadas);`;
 const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:dir,encoding:'utf8',env:{...process.env,ALERTAS_HABILITADAS:habilitada?'true':'false',ALERT_WEBHOOK_URL:'https://alerta.example.test/sintetica'},windowsHide:true});
 expect(r.status).toBe(1);expect(r.stdout).toContain('llamadas='+(habilitada?4:3));const reporte=JSON.parse(readFileSync(resolve(dir,'test-results/monitor/resumen.json'),'utf8'));expect(reporte.ok).toBe(false);expect(reporte.alerta).toBe(habilitada?'enviada':'deshabilitada');
});
