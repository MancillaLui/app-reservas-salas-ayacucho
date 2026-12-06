import type {Pool} from 'pg';
export const idSintetico=(grupo:number,n:number)=>`${String(grupo).padStart(8,'0')}-0000-4000-8000-${String(n).padStart(12,'0')}`;
export async function dataset(db:Pool,perfiles=Array.from({length:200},(_,n)=>idSintetico(30000000,n+1))){
 await db.query('BEGIN');
 try{
  for(const [n,id] of perfiles.entries())await db.query('INSERT INTO perfiles(id,email) VALUES($1,$2) ON CONFLICT(id) DO NOTHING',[id,`carga-${n}@ensayaya.test`]);
  for(let n=1;n<=20;n++)await db.query("INSERT INTO salas(id,nombre,precio_centimos) VALUES($1,$2,2000) ON CONFLICT(id) DO NOTHING",[idSintetico(10000000,n),'Sala sintética '+n]);
  for(let n=1;n<=100;n++)await db.query("INSERT INTO equipos(id,nombre,categoria,precio_centimos,stock,precio_evento_centimos,alquiler_habilitado) VALUES($1,$2,'Prueba',1000,10,5000,true) ON CONFLICT(id) DO NOTHING",[idSintetico(20000000,n),'Instrumento sintético '+n]);
  await db.query(`INSERT INTO reservas(id,cliente_id,sala_id,inicio,fin,estado,total_centimos,creada_en)
    SELECT ('40000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,
    ($1::uuid[])[1+(g%200)],('10000000-0000-4000-8000-'||lpad((1+g%20)::text,12,'0'))::uuid,
    '2025-01-01'::timestamptz-g*interval '2 hours','2025-01-01'::timestamptz-g*interval '2 hours'+interval '1 hour',
    CASE WHEN g%5=0 THEN 'CANCELADA' WHEN g%5=1 THEN 'EXPIRADA' ELSE 'CONFIRMADA' END,2000,'2025-01-01'::timestamptz-g*interval '1 minute' FROM generate_series(1,100000) g`,[perfiles]);
  await db.query(`INSERT INTO alquileres(id,cliente_id,retiro,devolucion,estado,total_centimos,pago_registrado,entregado_en,devuelto_en,creada_en)
    SELECT ('60000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,($1::uuid[])[1+(g%200)],
    '2025-01-01'::timestamptz-g*interval '8 hours','2025-01-01'::timestamptz-g*interval '8 hours'+interval '6 hours',
    'DEVUELTO',5000,true,'2025-01-01'::timestamptz-g*interval '8 hours','2025-01-01'::timestamptz-g*interval '8 hours'+interval '6 hours',
    '2025-01-01'::timestamptz-g*interval '8 hours' FROM generate_series(1,10000) g`,[perfiles]);
  await db.query(`INSERT INTO alquiler_items SELECT ('60000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,('20000000-0000-4000-8000-'||lpad((1+g%100)::text,12,'0'))::uuid,1,5000 FROM generate_series(1,10000) g`);
  await db.query('COMMIT');await db.query('ANALYZE');
 }catch(e){await db.query('ROLLBACK');throw e;}
 return {reservas:100000,alquileres:10000,salas:20,instrumentos:100,usuarios:200,estadosHistoricos:{CONFIRMADA:60000,CANCELADA:20000,EXPIRADA:20000}};
}
