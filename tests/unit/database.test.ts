import {Database} from '../../src/servidor/infraestructura/persistencia/database';

const nombres=['DATABASE_POOL_MAX','DATABASE_POOL_MAX_WAITING'] as const;
const originales=nombres.map(nombre=>process.env[nombre]);
const pools:Database[]=[];
beforeEach(()=>{for(const nombre of nombres)delete process.env[nombre];});
afterEach(async()=>{
  jest.restoreAllMocks();
  await Promise.all(pools.splice(0).map(db=>db.pool.end()));
  nombres.forEach((nombre,i)=>{if(originales[i]===undefined)delete process.env[nombre];else process.env[nombre]=originales[i];});
});
function crear(){const db=new Database('postgresql://localhost/base_sin_conexion','disable');pools.push(db);return db;}

test('conserva límites predeterminados sin abrir conexiones',()=>{
  const db=crear();expect(db.maxConexiones).toBe(10);expect(db.maxEspera).toBe(100);
  expect(db.pool.options.max).toBe(10);expect(db.pool.totalCount).toBe(0);
});
test('aplica un presupuesto de conexiones y cola configurado por proceso',()=>{
  process.env.DATABASE_POOL_MAX='4';process.env.DATABASE_POOL_MAX_WAITING='3';
  const db=crear();expect(db.pool.options.max).toBe(4);expect(db.maxEspera).toBe(3);
});
test.each([
  ['DATABASE_POOL_MAX','1'],['DATABASE_POOL_MAX','101'],['DATABASE_POOL_MAX','2.5'],
  ['DATABASE_POOL_MAX',''],['DATABASE_POOL_MAX','NaN'],['DATABASE_POOL_MAX','-2'],
  ['DATABASE_POOL_MAX_WAITING','0'],['DATABASE_POOL_MAX_WAITING','10001'],
  ['DATABASE_POOL_MAX_WAITING','1e2'],['DATABASE_POOL_MAX_WAITING',' 3'],
])('rechaza configuración inválida %s=%s sin revelar su valor', (nombre,valor)=>{
  process.env[nombre]=valor;
  expect(crear).toThrow(expect.objectContaining({status:503,code:'CONFIGURACION_INVALIDA'}));
});
test('al alcanzar la cola rechaza consultas y transacciones antes de pedir una conexión',async()=>{
  process.env.DATABASE_POOL_MAX_WAITING='3';const db=crear();
  jest.spyOn(db.pool,'waitingCount','get').mockReturnValue(3);
  const query=jest.spyOn(db.pool,'query');const connect=jest.spyOn(db.pool,'connect');
  expect(()=>db.query('SELECT 1')).toThrow(expect.objectContaining({status:503,code:'CAPACIDAD_TEMPORAL'}));
  const work=jest.fn();await expect(db.transaction(work)).rejects.toMatchObject({status:503,code:'CAPACIDAD_TEMPORAL'});
  expect(query).not.toHaveBeenCalled();expect(connect).not.toHaveBeenCalled();expect(work).not.toHaveBeenCalled();
});
test('permite consultas por debajo del límite',async()=>{
  process.env.DATABASE_POOL_MAX_WAITING='3';const db=crear();
  jest.spyOn(db.pool,'waitingCount','get').mockReturnValue(2);
  const query=jest.spyOn(db.pool,'query').mockResolvedValue({rows:[{ok:1}]} as never);
  await expect(db.query('SELECT 1')).resolves.toMatchObject({rows:[{ok:1}]});
  expect(query).toHaveBeenCalledWith('SELECT 1',[]);
});
