import {leerJsonLimitado,crearLimiteEscrituras} from '../../src/servidor/infraestructura/solicitudes/proteccion';
test('mide bytes UTF-8 y rechaza JSON inválido sin confiar en Content-Length',async()=>{
 await expect(leerJsonLimitado(new Request('http://localhost',{method:'POST',body:JSON.stringify({texto:'á'.repeat(20000)})}))).rejects.toMatchObject({status:413});
 await expect(leerJsonLimitado(new Request('http://localhost',{method:'POST',body:'{'}))).rejects.toMatchObject({status:400});
 expect(await leerJsonLimitado(new Request('http://localhost',{method:'POST',body:'{"ok":true}'}))).toEqual({ok:true});
});
test('limita por identidad y recupera capacidad al terminar la ventana',()=>{let now=0;const limitar=crearLimiteEscrituras(2,100,()=>now);limitar('a');limitar('a');expect(()=>limitar('a')).toThrow();expect(()=>limitar('b')).not.toThrow();now=100;expect(()=>limitar('a')).not.toThrow();});
