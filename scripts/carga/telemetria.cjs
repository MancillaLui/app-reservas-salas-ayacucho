// Optional preload for an isolated benchmark. Never records SQL text or parameters.
const file = process.env.CARGA_TELEMETRIA;
if (file) {
  const fs = require('node:fs');
  const { performance } = require('node:perf_hooks');
  const { Pool, Client } = require('pg');
  const limits = [1, 5, 10, 50, 100, 500, 1000, 3000, 15000, Infinity];
  const metric = () => ({ count: 0, errors: 0, totalMs: 0, maxMs: 0, buckets: limits.map(() => 0) });
  const data = { started: new Date().toISOString(), poolWait: metric(), sql: metric(), maxWaiting: 0, maxConnections: 0, bucketUpperMs: limits.map(n => Number.isFinite(n) ? n : null) };
  const pools = new Set();
  function observe() {
    data.maxWaiting = Math.max(data.maxWaiting, [...pools].reduce((n, p) => n + p.waitingCount, 0));
    data.maxConnections = Math.max(data.maxConnections, [...pools].reduce((n, p) => n + p.totalCount, 0));
  }
  function record(target, start, error) {
    const ms = performance.now() - start;
    target.count++; target.errors += error ? 1 : 0; target.totalMs += ms;
    target.maxMs = Math.max(target.maxMs, ms); target.buckets[limits.findIndex(n => ms <= n)]++;
    observe();
  }
  function wrap(original, target, isPool) {
    return function (...args) {
      if (isPool) pools.add(this);
      const start = performance.now(); let recorded = false;
      const done = error => { if (!recorded) { recorded = true; record(target, start, error); } };
      const callback = args.at(-1);
      if (typeof callback === 'function') args[args.length - 1] = function (...values) { done(values[0]); return callback.apply(this, values); };
      try {
        const result = original.apply(this, args); observe();
        if (typeof callback === 'function') return result;
        if (result?.then) return result.then(value => { done(); return value; }, error => { done(error); throw error; });
        result?.once?.('end', () => done()); result?.once?.('error', error => done(error));
        return result;
      } catch (error) { done(error); throw error; }
    };
  }
  Pool.prototype.connect = wrap(Pool.prototype.connect, data.poolWait, true);
  Client.prototype.query = wrap(Client.prototype.query, data.sql, false);
  function write() { observe(); const tmp=file+'.tmp'; fs.writeFileSync(tmp, JSON.stringify({ ...data, pid:process.pid, updated: new Date().toISOString(), scope: 'Proceso Next instrumentado; incluye inicio y todas sus consultas, sin SQL ni datos personales.' })); fs.renameSync(tmp,file); }
  write(); const timer = setInterval(write, 1000); timer.unref(); process.once('exit', write);
}
