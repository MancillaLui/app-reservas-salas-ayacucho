import { config } from 'dotenv';
config({path:'.env.local'}); config();
import { readFile,readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Database } from '../../src/servidor/infraestructura/persistencia/database';
async function main() {
  const db=new Database();
  const lock=await db.pool.connect();
  try {
    await lock.query('SELECT pg_advisory_lock(48803)');
    await lock.query('CREATE TABLE IF NOT EXISTS public.schema_migrations(nombre text PRIMARY KEY,checksum text NOT NULL,aplicada_en timestamptz NOT NULL DEFAULT now())');
    for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort()) {
      const sql=await readFile(`supabase/migrations/${file}`,'utf8');const checksum=createHash('sha256').update(sql).digest('hex');
      await lock.query('BEGIN');
      try {const c=lock;
        const previo=(await c.query('SELECT checksum FROM schema_migrations WHERE nombre=$1',[file])).rows[0];
        if(previo) { if(previo.checksum!==checksum) throw new Error(`Migración modificada: ${file}. Crea una migración nueva.`); await lock.query('COMMIT');continue; }
        await c.query(sql);await c.query('INSERT INTO schema_migrations(nombre,checksum) VALUES($1,$2)',[file,checksum]);
        console.log(`Aplicada: ${file}`);
        await lock.query('COMMIT');
      }catch(error){await lock.query('ROLLBACK');throw error;}
    }
  } finally { await lock.query('SELECT pg_advisory_unlock(48803)').catch(()=>{});lock.release();await db.pool.end(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
