export function exigirBasePruebas(raw=process.env.TEST_DATABASE_URL){
 if(!raw)throw new Error('Configura TEST_DATABASE_URL de una base local desechable.');
 const url=new URL(raw);
 if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||!url.pathname.endsWith('_test'))throw new Error('Operación restringida a PostgreSQL local cuyo nombre termine en _test.');
 return raw;
}
