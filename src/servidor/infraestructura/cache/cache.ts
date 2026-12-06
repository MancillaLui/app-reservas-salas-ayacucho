export class Cache<T> {
  private value?: T;
  private expires = 0;
  private generation = 0;
  private pending?: Promise<T>;
  constructor(private readonly ttl = 30_000, private readonly now = Date.now) {}
  async get(load: () => Promise<T>): Promise<T> {
    if (this.value !== undefined && this.now() < this.expires) return this.value;
    if (this.pending) return this.pending;
    const generation = this.generation;
    const pending = load().then(value => {
      if (generation === this.generation) { this.value = value; this.expires = this.now() + this.ttl; }
      return value;
    }).finally(() => { if (this.pending === pending) this.pending = undefined; });
    this.pending = pending;
    return pending;
  }
  invalidate() { this.generation++; this.value = undefined; this.expires = 0; this.pending = undefined; }
}
