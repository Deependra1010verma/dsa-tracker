// A private launcher serves all subjects. Reserve both slots for any JVM or DB
// pair. Standalone SQL and Java can share the budget. Never bypass a queued pair.
type Entry = { weight: number; start: () => void };
export class Admission {
  private queue: Entry[] = [];
  private used = 0;
  private lease?: { signal: AbortSignal; release: () => void };
  yieldForWork(signal: AbortSignal, release: () => void) {
    if (signal.aborted) return;
    if (this.queue.length) return release();
    if (this.lease?.signal === signal) return;
    this.lease = { signal, release };
    signal.addEventListener(
      "abort",
      () => {
        if (this.lease?.signal === signal) this.lease = undefined;
      },
      { once: true },
    );
  }
  constructor(private readonly capacity = 2) {}
  private pump() {
    while (this.queue.length && this.used + this.queue[0].weight <= this.capacity) {
      const task = this.queue.shift()!;
      this.used += task.weight;
      task.start();
    }
  }
  run<T>(
    runtime: "java21" | "sql" | "hibernate" | "spring" | "browser",
    signal: AbortSignal,
    work: () => Promise<T>,
    cancelled: T,
  ): Promise<T> {
    const weight = runtime === "java21" || runtime === "sql" ? 1 : this.capacity;
    if (signal.aborted) return Promise.resolve(cancelled);
    return new Promise((resolve, reject) => {
      const cancel = () => {
        const index = this.queue.indexOf(entry);
        if (index < 0) return;
        this.queue.splice(index, 1);
        resolve(cancelled);
        this.pump();
      };
      const entry: Entry = {
        weight,
        start: () => {
          signal.removeEventListener("abort", cancel);
          Promise.resolve()
            .then(() => (signal.aborted ? cancelled : work()))
            .then(resolve, reject)
            .finally(() => {
              this.used -= weight;
              this.pump();
            });
        },
      };
      signal.addEventListener("abort", cancel, { once: true });
      this.queue.push(entry);
      this.lease?.release();
      this.pump();
    });
  }
}
export const localAdmission = new Admission();
