import {EventEmitter} from 'node:events';
import cp from 'node:child_process';
import type EmbeddedPostgres from 'embedded-postgres';
import {detenerProceso,detenerPostgres} from '../../scripts/validacion/procesos';

const plataforma=Object.getOwnPropertyDescriptor(process,'platform')!;
beforeEach(()=>Object.defineProperty(process,'platform',{...plataforma,value:'win32'}));
afterEach(()=>{jest.restoreAllMocks();Object.defineProperty(process,'platform',plataforma);});
function hijo(){
  const child=Object.assign(new EventEmitter(),{pid:12345,exitCode:null as number|null,signalCode:null as string|null,kill:jest.fn()});
  child.kill.mockImplementation(()=>{child.signalCode='SIGKILL';child.emit('exit',null,'SIGKILL');return true;});
  return child;
}
function taskkill(code:number,antes?:()=>void){
  jest.spyOn(cp,'spawn').mockImplementation(()=>{
    const killer=new EventEmitter();queueMicrotask(()=>{antes?.();killer.emit('exit',code);});
    return killer as cp.ChildProcess;
  });
}
test('no intenta detener un proceso ya finalizado por señal',async()=>{
  const child=hijo();child.signalCode='SIGTERM';const spawn=jest.spyOn(cp,'spawn');
  await detenerProceso(child as unknown as cp.ChildProcess);expect(spawn).not.toHaveBeenCalled();
});
test('tolera que el hijo termine antes de que taskkill informe error',async()=>{
  const child=hijo();taskkill(128,()=>{child.exitCode=0;child.emit('exit',0);});
  await detenerProceso(child as unknown as cp.ChildProcess);expect(child.kill).not.toHaveBeenCalled();expect(child.listenerCount('exit')).toBe(0);
});
test('si taskkill falla, usa el handle del hijo y confirma su salida',async()=>{
  const child=hijo();taskkill(1);
  await detenerProceso(child as unknown as cp.ChildProcess);
  expect(child.kill).toHaveBeenCalledWith('SIGKILL');expect(child.listenerCount('exit')).toBe(0);
  expect(cp.spawn).toHaveBeenCalledWith('taskkill',['/PID','12345','/T','/F'],expect.objectContaining({timeout:10000,windowsHide:true}));
});
test('no oculta el error si tampoco puede detener el hijo',async()=>{
  const child=hijo();child.kill.mockReturnValue(false);taskkill(1);
  await expect(detenerProceso(child as unknown as cp.ChildProcess)).rejects.toThrow('No se pudo cerrar el proceso temporal 12345');
  expect(child.listenerCount('exit')).toBe(0);
});
test('libera referencia PostgreSQL para que el hook no espere un segundo exit',async()=>{
  const child=hijo();taskkill(0,()=>{child.exitCode=0;child.emit('exit',0);});
  const pg={process:child};await detenerPostgres(pg as unknown as EmbeddedPostgres);
  expect(pg.process).toBeUndefined();await detenerPostgres(pg as unknown as EmbeddedPostgres);
  expect(cp.spawn).toHaveBeenCalledTimes(1);
});
