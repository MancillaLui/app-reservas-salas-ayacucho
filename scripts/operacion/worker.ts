import { config } from 'dotenv';
config({path:'.env.local'}); config();
import { Database } from '../../src/servidor/infraestructura/persistencia/database';
import { tick } from '../../src/servidor/infraestructura/tareas/worker';
const db=new Database();let running=true;
const once=process.argv.includes('--once');
const timeout=setTimeout(()=>{console.error('Worker: tiempo máximo excedido');process.exit(1);},once?55000:2147483647);
timeout.unref();
process.on('SIGINT',()=>{running=false;});process.on('SIGTERM',()=>{running=false;});
async function main() {
  console.log('Worker activo: expiración y mensajería simulada. Ctrl+C para detener.');
  try {
    while(running) {
      try {
        await db.query("INSERT INTO operacion_worker(nombre,ultimo_inicio) VALUES('principal',now()) ON CONFLICT(nombre) DO UPDATE SET ultimo_inicio=now()");
        const total=await tick(db);
        await db.query("UPDATE operacion_worker SET ultimo_exito=now(),ultimo_error=NULL,tareas=$1 WHERE nombre='principal'",[total]);
        console.log(JSON.stringify({worker:'principal',tareas:total,fecha:new Date().toISOString(),modo:once?'once':'continuo'}));
      } catch(error) {
        console.error('Worker:',error instanceof Error?error.message:String(error));
        await db.query("UPDATE operacion_worker SET ultimo_error=$1 WHERE nombre='principal'",[error instanceof Error?error.message:'Fallo del worker']).catch(()=>{});
        if(once){process.exitCode=1;break;}
      }
      if(once)break;
      if(running) await new Promise(resolve=>setTimeout(resolve,Math.max(1000,Number(process.env.WORKER_INTERVAL_MS)||15000)));
    }
  } finally {clearTimeout(timeout);await db.pool.end();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
