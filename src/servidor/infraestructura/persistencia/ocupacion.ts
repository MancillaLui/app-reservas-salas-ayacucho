import type { PoolClient } from 'pg';
export async function expirar(client: PoolClient) {
  // Never wait for a payment or another cleanup holding a reservation row.
  await client.query("UPDATE reservas SET estado='EXPIRADA',vence_en=NULL WHERE id IN (SELECT id FROM reservas WHERE estado='PENDIENTE' AND vence_en<=now() ORDER BY id FOR UPDATE SKIP LOCKED)");
}
// Peak simultaneous usage, rather than the sum of all reservations overlapping the interval.
export async function ocupado(client: PoolClient, equipoId: string, inicio: string, fin: string, excluir?:string,excluirAlquiler?:string): Promise<number> {
  const { rows } = await client.query(`
    WITH activas AS (
      SELECT inicio,fin,cantidad FROM ocupaciones_equipos
      WHERE equipo_id=$1 AND ($4::uuid IS NULL OR reserva_id IS DISTINCT FROM $4)
      AND ($5::uuid IS NULL OR alquiler_id IS DISTINCT FROM $5) AND inicio<$3 AND fin>$2
    ), puntos AS (SELECT $2::timestamptz AS instante UNION SELECT inicio FROM activas WHERE inicio>=$2)
    SELECT coalesce(max((SELECT coalesce(sum(a.cantidad),0) FROM activas a WHERE a.inicio<=p.instante AND a.fin>p.instante)),0)::int AS cantidad FROM puntos p`, [equipoId,inicio,fin,excluir??null,excluirAlquiler??null]);
  return rows[0].cantidad;
}
