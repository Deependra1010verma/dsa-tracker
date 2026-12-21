import { fork, type ChildProcess } from "node:child_process";
import { labels, type Job, type Result } from "./contract.js";

export interface ExecutionProvider {
  available(enabled: boolean): Promise<string>;
  submit(job: Job, image: string, signal: AbortSignal, started: () => void): Promise<Result>;
}
const endpoint = "http://127.0.0.1:4187/";
const headers = () => ({
  "content-type": "application/json",
  authorization: "Bearer " + process.env.CAREER_WORKER_TOKEN,
});
const pinned = (s?: string) => !!s && /^sha256:[a-f0-9]{64}$/.test(s);
export class LocalWorker implements ExecutionProvider {
  private managed?: ChildProcess;
  private connecting?: Promise<string>;
  private cached?: { until: number; image: string };
  async available(enabled: boolean) {
    const { CAREER_WORKER_TOKEN: token, CAREER_RECEIPT_KEY: signer } = process.env;
    if (
      !enabled ||
      token === signer ||
      ![token, signer].every((s) => s && /^[a-f0-9]{64}$/.test(s))
    )
      return "";
    if (this.cached && this.cached.until > Date.now()) return this.cached.image;
    this.connecting ??= this.connect().finally(() => {
      this.connecting = undefined;
    });
    return this.connecting;
  }
  private async health() {
    const r = await fetch(endpoint, {
      headers: headers(),
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return "";
    const { image } = await r.json();
    if (
      !pinned(image) ||
      (process.env.CAREER_AUTO_WORKER === "1" && image !== process.env.CAREER_IMAGE)
    )
      return "";
    this.cached = { until: Date.now() + 10000, image };
    return image as string;
  }
  private async connect() {
    try {
      return await this.health();
    } catch {
      /* no listener */
    }
    const { HOME, PATH, CAREER_AUTO_WORKER, CAREER_IMAGE, CAREER_WORKER_TOKEN, CAREER_WORKERS } =
      process.env;
    if (this.managed || CAREER_AUTO_WORKER !== "1" || !pinned(CAREER_IMAGE)) return "";
    const ts = import.meta.url.endsWith(".ts");
    const child = fork(new URL(ts ? "./worker.ts" : "./worker.js", import.meta.url), [], {
      execArgv: ts ? ["--import", "tsx"] : [],
      env: { HOME, PATH, CAREER_IMAGE, CAREER_WORKER_TOKEN, CAREER_WORKERS },
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    this.managed = child;
    child.unref();
    child.channel?.unref();
    const reset = () => {
      if (this.managed === child) {
        this.managed = undefined;
        this.cached = undefined;
      }
    };
    child.once("exit", reset);
    child.once("error", reset);
    const ready = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        child.kill();
        resolve(false);
      }, 12000);
      function finish(ok: boolean) {
        clearTimeout(timer);
        resolve(ok);
      }
      child.once("message", (m) => finish(m === "ready"));
      child.once("exit", () => finish(false));
      child.once("error", () => finish(false));
    });
    return ready ? this.health().catch(() => "") : "";
  }
  async submit(job: Job, image: string, signal: AbortSignal, started: () => void): Promise<Result> {
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: headers(),
        redirect: "error",
        body: JSON.stringify(job),
        signal: AbortSignal.any([signal, AbortSignal.timeout(95000)]),
      });
      if (r.ok) {
        started();
        const reply = await r.json();
        if (
          reply.image === image &&
          Object.hasOwn(labels, reply.result?.status) &&
          reply.result.status !== "infrastructure"
        )
          return reply.result;
      }
    } catch {
      /* receipt stays inconclusive */
    }
    this.cached = undefined;
    return { status: signal.aborted ? "cancelled" : "infrastructure" };
  }
}
