import type { PoolClient } from 'pg';

/** All inventory mutations acquire this sorted set before reading mutable state. */
export async function bloquearRecursos(c: PoolClient, recursos: string[]) {
  for (const key of [...new Set(recursos.map(x=>x.toLowerCase()))].sort()) {
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [key]);
  }
}

export async function bloquearReserva(c: PoolClient, id: string) {
  // Room and historical equipment associations never change during rescheduling.
  const r = await c.query('SELECT sala_id FROM reservas WHERE id=$1', [id]);
  const e = await c.query('SELECT equipo_id FROM reserva_equipos WHERE reserva_id=$1', [id]);
  await bloquearRecursos(c, [...r.rows.map(x => 'sala:' + x.sala_id), ...e.rows.map(x => 'equipo:' + x.equipo_id)]);
  await c.query('SELECT id FROM reservas WHERE id=$1 FOR UPDATE', [id]);
}

export async function bloquearAlquiler(c: PoolClient, id: string) {
  const e = await c.query('SELECT equipo_id FROM alquiler_items WHERE alquiler_id=$1', [id]);
  await bloquearRecursos(c, e.rows.map(x => 'equipo:' + x.equipo_id));
  await c.query('SELECT id FROM alquileres WHERE id=$1 FOR UPDATE', [id]);
}
