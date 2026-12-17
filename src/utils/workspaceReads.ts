type Flight = { controller: AbortController; result: Promise<unknown>; owners: number };

// One instance per signed-in runtime. Only explicitly selected GETs enter this store.
export class WorkspaceReads {
  private completed = new Map<string, { value: unknown; until: number }>();
  private pending = new Map<string, Flight>();

  clear() {
    this.completed.clear();
    for (const flight of this.pending.values()) flight.controller.abort();
    this.pending.clear();
  }

  async read<T>(key: string, ttl: number, load: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const hit = this.completed.get(key);
    if (hit && hit.until > Date.now()) return hit.value as T;
    this.completed.delete(key);
    let flight = this.pending.get(key);
    if (!flight) {
      const controller = new AbortController();
      const result = load(controller.signal).then(value => {
        controller.signal.throwIfAborted();
        if (ttl > 0) {
          if (this.completed.size >= 8) this.completed.delete(this.completed.keys().next().value!);
          this.completed.set(key, { value, until: Date.now() + ttl });
        }
        return value;
      }).finally(() => {
        if (this.pending.get(key)?.controller === controller) this.pending.delete(key);
      });
      flight = { result, controller, owners: 0 };
      this.pending.set(key, flight);
    }
    const shared = flight;
    shared.owners++;
    const leave = () => {
      if (--shared.owners === 0 && this.pending.get(key) === shared) {
        this.pending.delete(key);
        shared.controller.abort();
      }
    };
    signal?.addEventListener("abort", leave, { once: true });
    try {
      const value = await shared.result;
      signal?.throwIfAborted();
      shared.controller.signal.throwIfAborted();
      return value as T;
    } finally {
      signal?.removeEventListener("abort", leave);
      if (!signal?.aborted) leave();
    }
  }
}
