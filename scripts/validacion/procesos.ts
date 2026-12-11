import type EmbeddedPostgres from 'embedded-postgres';
import { spawn, type ChildProcess } from 'node:child_process';

export async function detenerProceso(child?: ChildProcess) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const terminado=()=>child.exitCode!==null||child.signalCode!==null;
  let onExit:()=>void;
  const exited = new Promise<void>(resolve => {onExit=resolve;child.once('exit',onExit);});
  try {
  if (process.platform === 'win32') {
    await new Promise<void>((resolve, reject) => {
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore',timeout:10000 });
      killer.once('error', reject);
      killer.once('exit', code => code === 0 || terminado() ? resolve() : reject(new Error('No se pudo cerrar el proceso temporal ' + child.pid)));
    }).catch(error=>{
      // taskkill puede fallar por permisos o porque el hijo acaba de terminar.
      if(!terminado()&&!child.kill('SIGKILL'))throw error;
    });
  } else child.kill('SIGTERM');
  const esperar=async(ms:number)=>{
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { if(!terminado())await Promise.race([exited,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout cerrando proceso temporal '+child.pid)),ms);})]); }
    finally { clearTimeout(timer); }
  };
  try { await esperar(15000); }
  catch(error) {
    if(process.platform==='win32')throw error;
    // Next.js can keep draining requests after stress. Bound shutdown to this child.
    child.kill('SIGKILL');await esperar(5000);
  }
  } finally {child.removeListener('exit',onExit!);}
}

export async function detenerPostgres(pg: EmbeddedPostgres) {
  // The package's stop() waits forever if the child already exited or taskkill fails.
  const instancia=pg as unknown as { process?: ChildProcess };
  const child = instancia.process;
  await detenerProceso(child);
  // El hook de salida de embedded-postgres llama stop(): no debe esperar un
  // evento exit que ya ocurrió. No se eliminan los datos temporales.
  instancia.process=undefined;
}
