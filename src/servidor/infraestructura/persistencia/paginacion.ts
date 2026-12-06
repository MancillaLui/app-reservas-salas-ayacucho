import type { Database } from './database';
import type { ConsultaPagina, Pagina } from '../../../compartido/contratos/tipos';
import { AppError } from '../../../compartido/dominio/errores';

export async function consultarPagina<T>(db: Database, select: string, alias: 'r'|'a', fecha: 'inicio'|'retiro', actor: {id:string;role:string}, q: ConsultaPagina): Promise<Pagina<T>> {
  const args: unknown[] = [actor.role, actor.id];
  const where = [`($1='ADMIN' OR ${alias}.cliente_id=$2)`];
  const bind = (value: unknown) => { args.push(value); return '$' + args.length; };
  if (alias === 'r') where.push("r.tipo='RESERVA'");
  const estado=alias==='r'?"(CASE WHEN r.estado='PENDIENTE' AND r.vence_en<=now() THEN 'EXPIRADA' ELSE r.estado END)":'a.estado';
  if(q.estado==='ACTIVAS')where.push(estado+" IN ('PENDIENTE','PROCESANDO','CONFIRMADA')");
  else if (q.estado) where.push(`${estado}=${bind(q.estado)}`);
  if (q.salaId) where.push(`${alias}.sala_id=${bind(q.salaId)}`);
  if (q.desde) where.push(`${alias}.${alias==='r'?'fin':fecha}${alias==='r'?'>':'>='}(${bind(q.desde)}::date::timestamp AT TIME ZONE 'America/Lima')`);
  if (q.hasta) where.push(`${alias}.${fecha}<((${bind(q.hasta)}::date+1)::timestamp AT TIME ZONE 'America/Lima')`);
  const order=q.orden==='proximas'?fecha:'creada_en',direction=q.orden==='proximas'?'ASC':'DESC',comparison=q.orden==='proximas'?'>':'<';
  if (q.cursor) {
    try {
      const x = JSON.parse(Buffer.from(q.cursor, 'base64url').toString('utf8'));
      if (!x || typeof x.fecha !== 'string' || !Number.isFinite(Date.parse(x.fecha)) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x.id)) throw new Error();
      where.push(`(${alias}.${order},${alias}.id)${comparison}(${bind(x.fecha)}::timestamptz,${bind(x.id)}::uuid)`);
    } catch { throw new AppError(400,'CURSOR_INVALIDO','El cursor de paginación no es válido.'); }
  }
  const limit = q.limit ?? 25;
  const sql = select.replace(` FROM ${alias==='r'?'reservas r':'alquileres a'}`, `,${alias}.${order}::text AS "__cursorFecha" FROM ${alias==='r'?'reservas r':'alquileres a'}`);
  const result = await db.query(sql + ' WHERE ' + where.join(' AND ') + ` ORDER BY ${alias}.${order} ${direction},${alias}.id ${direction} LIMIT ${bind(limit+1)}`, args);
  const more = result.rows.length > limit, rows = result.rows.slice(0,limit), last = rows.at(-1);
  const nextCursor = more && last ? Buffer.from(JSON.stringify({fecha:last.__cursorFecha,id:last.id})).toString('base64url') : null;
  return {items: JSON.parse(JSON.stringify(rows.map(({__cursorFecha: _cursor,...row})=>row))),nextCursor};
}
