import type { Database } from '../persistencia/database';
import type { Cache } from './cache';

/** Dedicated LISTEN connection; TTL remains the fallback while disconnected. */
export function sincronizarCatalogo(db: Database, caches: { salas: Cache<unknown>; equipos: Cache<unknown> }) {
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let release: (() => void) | undefined;
  const invalidate = () => { caches.salas.invalidate(); caches.equipos.invalidate(); };
  const connect = async () => {
    if (stopped) return;
    try {
      const client = await db.pool.connect();
      if (stopped) { client.release(); return; }
      const cleanup = () => {
        client.removeListener('notification', invalidate);
        client.removeListener('error', lost);
        client.removeListener('end', lost);
        client.release(true);
      };
      let closed = false;
      const lost = () => {
        if (closed) return; closed = true; cleanup(); release = undefined; invalidate();
        if (!stopped) { retry = setTimeout(() => void connect(), 1000); retry.unref(); }
      };
      release = () => { if (!closed) { closed = true; cleanup(); } };
      client.on('notification', invalidate); client.on('error', lost); client.on('end', lost);
      await client.query('LISTEN ensayaya_catalogo');
      invalidate();
    } catch {
      release?.(); release = undefined; invalidate();
      if (!stopped) { retry = setTimeout(() => void connect(), 1000); retry.unref(); }
    }
  };
  void connect();
  return () => { stopped = true; clearTimeout(retry); release?.(); };
}
