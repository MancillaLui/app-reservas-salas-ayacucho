import {readdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Database} from '../../src/servidor/infraestructura/persistencia/database';
export async function esquemaPruebas(db:Database,hasta?:string){
 await db.query('CREATE TABLE IF NOT EXISTS schema_migrations(nombre text PRIMARY KEY,checksum text NOT NULL)');
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')&&(!hasta||f<=hasta)).sort()){
  const sql=readFileSync('supabase/migrations/'+file,'utf8'),hash=createHash('sha256').update(sql).digest('hex');
  await db.transaction(async c=>{const r=await c.query('SELECT checksum FROM schema_migrations WHERE nombre=$1',[file]);if(r.rowCount){if(r.rows[0].checksum!==hash)throw new Error('Migración modificada: '+file);return;}await c.query(sql);await c.query('INSERT INTO schema_migrations(nombre,checksum) VALUES($1,$2)',[file,hash]);});
 }
}
