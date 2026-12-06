import {crearRegistroErrores} from '../../src/servidor/infraestructura/observabilidad/errores';
test('errores repetidos se agregan y no exponen conexiones privadas',()=>{
 let time=0;const write=jest.fn(),log=crearRegistroErrores(()=>time,write);
 const error=new Error('Fallo postgresql://usuario:clave@servidor/base');
 log(error);log(error);expect(write).toHaveBeenCalledTimes(1);expect(write.mock.calls[0][0].message).not.toContain('clave');
 time=10000;log(error);expect(write.mock.calls[1][0]).toMatchObject({repeticiones:1});
 for(let n=0;n<25;n++)log(new Error(String(n)));
 log({code:'CONEXION'});expect(write).toHaveBeenLastCalledWith(expect.objectContaining({code:'CONEXION',message:'Desconocido'}));
});
