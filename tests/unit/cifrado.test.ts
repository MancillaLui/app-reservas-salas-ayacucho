import {randomBytes} from 'node:crypto';
import {cifrarRespaldo,descifrarRespaldo} from '../../scripts/base-datos/cifrado';
test('formato de producción permite recuperar exactamente el respaldo',()=>{
  const key=randomBytes(32),dump=Buffer.concat([Buffer.from('PGDMP'),randomBytes(1000)]);
  const uno=cifrarRespaldo(dump,key),dos=cifrarRespaldo(dump,key);
  expect(uno.subarray(0,9).toString()).toBe('ENSAYAYA1');expect(uno.equals(dos)).toBe(false);
  expect(descifrarRespaldo(uno,key)).toEqual(dump);
  expect(()=>descifrarRespaldo(uno,randomBytes(32))).toThrow();
  for(const indice of [9,21,37,uno.length-1]){const modificado=Buffer.from(uno);modificado[indice]^=1;expect(()=>descifrarRespaldo(modificado,key)).toThrow();}
});
test('rechaza clave, cabecera, archivo truncado y formato de dump inválidos',()=>{
  const key=randomBytes(32);
  expect(()=>cifrarRespaldo(Buffer.from('PGDMP'),Buffer.alloc(1))).toThrow();
  expect(()=>cifrarRespaldo(Buffer.from('texto'),key)).toThrow();
  expect(()=>descifrarRespaldo(Buffer.alloc(40),key)).toThrow();
  expect(()=>descifrarRespaldo(Buffer.alloc(100),key)).toThrow();
});
