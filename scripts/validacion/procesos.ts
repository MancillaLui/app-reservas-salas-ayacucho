import type EmbeddedPostgres from 'embedded-postgres';
import { spawn, type ChildProcess } from 'node:child_process';

export async function detenerProceso(child?: ChildProcess) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise<void>(resolve => child.once('exit', () => resolve()));
  if (process.platform === 'win32') {
    await new Promise<void>((resolve, reject) => {
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
      killer.once('error', reject);
      killer.once('exit', code => code === 0 || child.exitCode !== null ? resolve() : reject(new Error('No se pudo cerrar el proceso temporal ' + child.pid)));
    });
  } else child.kill('SIGTERM');
  const esperar=async(ms:number)=>{
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { await Promise.race([exited,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout cerrando proceso temporal')),ms);})]); }
    finally { clearTimeout(timer); }
  };
  try { await esperar(15000); }
  catch(error) {
    if(process.platform==='win32')throw error;
    // Next.js can keep draining requests after stress. Bound shutdown to this child.
    child.kill('SIGKILL');await esperar(5000);
  }
}

export async function detenerPostgres(pg: EmbeddedPostgres) {
  // The package's stop() waits forever if the child already exited or taskkill fails.
  const child = (pg as unknown as { process?: ChildProcess }).process;
  await detenerProceso(child);
}
