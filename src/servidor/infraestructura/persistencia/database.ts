import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { readFileSync } from 'node:fs';
import { AppError } from '../../../compartido/dominio/errores';
function enteroConfigurado(nombre: string, defecto: number, minimo: number, maximo: number) {
  const valor = process.env[nombre];
  if (valor === undefined) return defecto;
  const numero = Number(valor);
  if (!/^\d+$/.test(valor) || !Number.isSafeInteger(numero) || numero < minimo || numero > maximo) {
    throw new AppError(503, 'CONFIGURACION_INVALIDA', `${nombre} debe ser un entero entre ${minimo} y ${maximo}.`);
  }
  return numero;
}
export class Database {
  readonly pool: Pool;
  readonly maxConexiones: number;
  readonly maxEspera: number;
  constructor(url = process.env.DATABASE_URL, ssl = process.env.DATABASE_SSL) {
    if (!url) throw new AppError(503, 'CONFIGURACION_PENDIENTE', 'Configura DATABASE_URL y Supabase siguiendo docs/sprint-2/INICIO.md.');
    // LISTEN ocupa una conexión: conservar al menos otra para consultas.
    this.maxConexiones = enteroConfigurado('DATABASE_POOL_MAX', 10, 2, 100);
    this.maxEspera = enteroConfigurado('DATABASE_POOL_MAX_WAITING', 100, 1, 10000);
    const caFile=process.env.DATABASE_SSL_CA_FILE;
    const tls=ssl==='require'?{rejectUnauthorized:true,...(caFile?{ca:readFileSync(caFile,'utf8')}:{})}:undefined;
    this.pool = new Pool({ connectionString: url, ssl: tls, max: this.maxConexiones, connectionTimeoutMillis: 10000, statement_timeout: 15000 });
    this.pool.on('error', error => console.error('Conexión PostgreSQL interrumpida', { code: (error as { code?: string }).code }));
  }
  private capacidad() {if(this.pool.waitingCount>=this.maxEspera)throw new AppError(503,'CAPACIDAD_TEMPORAL','El servidor está ocupado. Intenta nuevamente en unos segundos.');}
  query<T extends QueryResultRow = QueryResultRow>(sql: string, values: unknown[] = []) {this.capacidad();return this.pool.query<T>(sql, values); }
  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    this.capacidad();const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
}
