import {perfilesCarga} from '../../scripts/carga/perfiles';
test('objetivo predeterminado conserva 20/50 VUs y separa administrador sin estrés',()=>{
  const perfiles=perfilesCarga([]);expect(perfilesCarga(['--objetivo'])).toEqual(perfiles);
  expect(perfiles.map(p=>[p.nombre,p.vus,p.duracion])).toEqual([['20',20,'10m'],['50',50,'10m'],['admin',1,'60s'],['mixto',20,'60s']]);
  expect(perfiles.some(p=>p.modo==='stress')).toBe(false);
});
test('estrés se ejecuta solo y comparación conserva el perfil anterior',()=>{
  expect(perfilesCarga(['--stress']).map(p=>p.nombre)).toEqual(['stress']);
  expect(perfilesCarga(['--comparison']).map(p=>[p.vus,p.duracion])).toEqual([[5,'60s']]);
});
test('CI prueba clientes y administrador con perfiles breves',()=>{
  expect(perfilesCarga(['--smoke']).map(p=>[p.nombre,p.vus,p.duracion])).toEqual([['smoke',2,'15s'],['admin-smoke',1,'5s'],['mixto-smoke',2,'5s']]);
});
test.each([['--objetivo','--stress'],['--smoke','--smoke'],['--desconocido']])('rechaza opciones ambiguas o desconocidas: %j',(...flags)=>{
  expect(()=>perfilesCarga(flags)).toThrow('Usa una sola opción');
});
