import { fork } from "node:child_process";
import { probe } from "./container.js";
import type { Job, Outcome } from "./contract.js";
export interface SqlProvider {
  available(enabled: boolean): Promise<string>;
  submit(job: Job, image: string, signal: AbortSignal): Promise<Outcome>;
}
export class LocalPostgres implements SqlProvider {
  private cached?: { image: string; expires: number };
  private checking?: Promise<boolean>;
  async available(enabled: boolean) {
    const image = process.env.CAREER_PG_IMAGE;
    if (
      !enabled ||
      !image ||
      !/^sha256:[0-9a-f]{64}$/.test(image) ||
      !/^[0-9a-f]{64}$/i.test(process.env.CAREER_RECEIPT_KEY ?? "")
    )
      return "";
    if (this.cached?.image === image && Date.now() < this.cached.expires) return image;
    this.checking ??= probe(image).finally(() => (this.checking = undefined));
    if (!(await this.checking)) return "";
    this.cached = { image, expires: Date.now() + 15000 };
    return image;
  }
  submit(job: Job, image: string, signal: AbortSignal) {
    return new Promise<Outcome>((resolve) => {
      const ts = import.meta.url.endsWith(".ts");
      const child = fork(new URL(ts ? "./worker.ts" : "./worker.js", import.meta.url), [], {
        env: { HOME: process.env.HOME, PATH: process.env.PATH, CAREER_PG_IMAGE: image },
        execArgv: ts ? ["--import", "tsx"] : [],
        stdio: ["ignore", "ignore", "ignore", "ipc"],
      });
      const timer = setTimeout(() => child.kill(), 27000);
      const cancel = () => {
        if (child.connected) child.send(false, () => {});
      };
      signal.addEventListener("abort", cancel, { once: true });
      let reply: Outcome | undefined;
      child.once("message", (out: Outcome) => (reply = out));
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        if (!reply || reply.status === "offline") this.cached = undefined;
        resolve(
          signal.aborted ? { status: "cancelled", ms: 0 } : (reply ?? { status: "offline", ms: 0 }),
        );
      };
      child.once("exit", finish);
      child.once("error", finish);
      child.send(job);
    });
  }
}
