import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Database} from '../../src/servidor/infraestructura/persistencia/database';
import {esquemaPruebas} from './esquema';
import {crearServicios} from '../../src/servidor/composicion';
test('backend anterior conserva revisión y devolución manual con esquema vigente',async()=>{
 const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test')||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw Error('Base _test requerida');
 const db=new Database(url,process.env.TEST_DATABASE_SSL);try{
 await esquemaPruebas(db);await db.query('TRUNCATE perfiles,salas,equipos CASCADE');
 await db.query("INSERT INTO perfiles(id,rol) VALUES('30000000-0000-4000-8000-000000000001','CLIENTE'),('30000000-0000-4000-8000-000000000002','ADMIN')");
 await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES('10000000-0000-4000-8000-000000000001','Ensayo',2000)");
 const s=crearServicios(db),actor={id:'30000000-0000-4000-8000-000000000001',role:'CLIENTE' as const};const inicio=new Date(new Date(Date.now()+86400000).setUTCHours(15,0,0,0)),fin=new Date(inicio.getTime()+3600000);
 const r=await s.reservas.crear(actor,{salaId:'10000000-0000-4000-8000-000000000001',inicio:inicio.toISOString(),fin:fin.toISOString(),equipos:[]});
 await s.pagosManuales.reportar(actor,r.id,'reversion-'+r.id,{referencia:'YAPE-REV-123456',operadoEn:new Date().toISOString(),nombrePagador:'Persona sintética'},{modo:'manual',telefono:'999999999',titular:'Titular sintético',revisionMinutos:120});
 mkdirSync('tmp',{recursive:true});const dir=mkdtempSync(resolve('tmp/reversion-'));const tar=resolve(dir,'fuente.tar');writeFileSync(tar,execFileSync('git',['archive','ea2d5ec63aaec9b7740b6097424eb29df2fd953c','src']));execFileSync('tar',['-xf',tar,'-C',dir]);
 const output=await new Promise<string>((res,rej)=>{const p=require('node:child_process').spawn(process.execPath,['--import','tsx','scripts/validacion/ensayar-version-anterior.ts',dir],{env:process.env,windowsHide:true,stdio:['ignore','pipe','pipe']});let texto='';p.stdout.on('data',(b:Buffer)=>texto+=b.toString());p.stderr.on('data',()=>{});p.once('error',rej);p.once('close',(code:number)=>code===0?res(texto):rej(Error('Fallo de compatibilidad')));});
 const reporte=JSON.parse(output.trim());expect(reporte.devolucionPendiente).toBe(true);mkdirSync('test-results/reversion',{recursive:true});writeFileSync('test-results/reversion/resumen.json',JSON.stringify(reporte,null,2));
 }finally{await db.pool.end();}
},60000);
