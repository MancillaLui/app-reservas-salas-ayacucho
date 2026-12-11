import {solicitarJson} from '../../src/cliente/presentacion/compartido/transporte';
const original=global.fetch;
afterEach(()=>{global.fetch=original;jest.useRealTimers();});
test('respuestas JSON, errores de negocio y 204 conservan su contrato',async()=>{
  global.fetch=jest.fn().mockResolvedValueOnce(new Response('{"items":[]}')).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(new Response('{"error":{"code":"OCUPADA","message":"Horario ocupado"}}',{status:409}));
  expect(await solicitarJson('/api')).toEqual({items:[]});expect(await solicitarJson('/api')).toBeNull();
  await expect(solicitarJson('/api')).rejects.toMatchObject({status:409,code:'OCUPADA',message:'Horario ocupado'});
});
test.each([200,502,401])('una respuesta HTML no filtra su contenido y conserva un estado HTTP útil (%s)',async status=>{
  global.fetch=jest.fn().mockResolvedValue(new Response('<html>información interna</html>',{status}));
  await expect(solicitarJson('/api')).rejects.toMatchObject({status:status===200?502:status,code:'RESPUESTA_INVALIDA'});
});
test('un fallo de red en una mutación nunca se reintenta y advierte del estado incierto',async()=>{
  const fetch=jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));global.fetch=fetch;
  await expect(solicitarJson('/api',{method:'POST'})).rejects.toMatchObject({code:'ERROR_RED',message:expect.stringContaining('Verifica el estado')});expect(fetch).toHaveBeenCalledTimes(1);
});
test('timeout cancela la petición y se distingue de una cancelación externa',async()=>{
  jest.useFakeTimers();global.fetch=jest.fn().mockImplementation((_url,init)=>new Promise((_resolve,reject)=>{if(init.signal.aborted)reject(new Error('abort'));else init.signal.addEventListener('abort',()=>reject(new Error('abort')));}));
  const lenta=expect(solicitarJson('/api',{},100)).rejects.toMatchObject({code:'TIEMPO_AGOTADO'});
  await jest.advanceTimersByTimeAsync(100);await lenta;
  const control=new AbortController();const cancelada=expect(solicitarJson('/api',{signal:control.signal})).rejects.toMatchObject({code:'SOLICITUD_CANCELADA'});control.abort();await cancelada;
  expect(jest.getTimerCount()).toBe(0);
});
test('el timeout también cubre una respuesta cuyo cuerpo queda pendiente',async()=>{
  jest.useFakeTimers();global.fetch=jest.fn().mockImplementation((_url,init)=>Promise.resolve({status:200,ok:true,text:()=>new Promise((_resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new Error('abort'))))}));
  const resultado=expect(solicitarJson('/api',{},50)).rejects.toMatchObject({code:'TIEMPO_AGOTADO'});await jest.advanceTimersByTimeAsync(50);await resultado;
});
