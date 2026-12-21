import { advancedTask } from "../boot/catalog.js";
import { JavaContainer } from "../execution/sandbox.js";
import type { ExecutionProvider } from "../execution/provider.js";
import { createHash } from "node:crypto";
import { fork } from "node:child_process";
import { probe } from "../postgres/container.js";
import type { Job, Result } from "../execution/contract.js";
export class LocalPersistence implements ExecutionProvider {
  constructor(private readonly boot = false) {}
  private tail: Promise<void> = Promise.resolve();
  private cached?: { image: string; expires: number };
  private checking = new Map<string, Promise<boolean>>();
  async available(enabled: boolean, advanced = false) {
    const pg = process.env.CAREER_PG_IMAGE,
      java = this.boot ? process.env.CAREER_BOOT_IMAGE : process.env.CAREER_ORM_IMAGE;
    if (!pg || !java || ![pg, java].every((i) => /^sha256:[0-9a-f]{64}$/.test(i))) return "";
    const image =
      "sha256:" +
      createHash("sha256")
        .update(pg + java + (advanced ? "-operations" : ""))
        .digest("hex");
    if (!enabled || !/^[0-9a-f]{64}$/i.test(process.env.CAREER_RECEIPT_KEY ?? "")) return "";
    if (this.cached?.image === image && Date.now() < this.cached.expires) return image;
    const checking =
      this.checking.get(image) ??
      Promise.all([probe(pg), new JavaContainer(java).probe(this.boot, advanced)])
        .then(([ok]) => ok)
        .catch(() => false)
        .finally(() => {
          this.checking.delete(image);
        });
    this.checking.set(image, checking);
    if (!(await checking)) return "";
    this.cached = { image, expires: Date.now() + 15000 };
    return image;
  }
  submit(job: Job, image: string, signal: AbortSignal, started: () => void): Promise<Result> {
    const task = this.tail
      .then(async (): Promise<Result> => {
        if (signal.aborted) return { status: "cancelled" };
        if ((await this.available(true, this.boot && advancedTask(job.id))) !== image)
          return { status: "infrastructure" };
        if (signal.aborted) return { status: "cancelled" };
        return this.run(job, signal, started);
      })
      .catch((): Result => ({ status: "infrastructure" }));
    this.tail = task.then(() => undefined);
    return task;
  }
  private run(job: Job, signal: AbortSignal, started: () => void) {
    started();
    return new Promise<Result>((resolve) => {
      const ts = import.meta.url.endsWith(".ts");
      const child = fork(new URL(ts ? "./worker.ts" : "./worker.js", import.meta.url), [], {
        env: {
          HOME: process.env.HOME,
          PATH: process.env.PATH,
          CAREER_PG_IMAGE: process.env.CAREER_PG_IMAGE,
          CAREER_ORM_IMAGE: this.boot
            ? process.env.CAREER_BOOT_IMAGE
            : process.env.CAREER_ORM_IMAGE,
        },
        execArgv: ts ? ["--import", "tsx"] : [],
        stdio: ["ignore", "ignore", "ignore", "ipc"],
      });
      const timer = setTimeout(() => child.kill(), 75000);
      const cancel = () => {
        if (child.connected) child.send(false, () => {});
      };
      signal.addEventListener("abort", cancel, { once: true });
      let reply: Result | undefined;
      child.once("message", (out: Result) => (reply = out));
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        if (!reply || reply.status === "infrastructure") this.cached = undefined;
        resolve(
          signal.aborted
            ? { status: "cancelled", ms: 0 }
            : (reply ?? { status: "infrastructure", ms: 0 }),
        );
      };
      child.once("exit", finish);
      child.once("error", finish);
      child.send(job);
    });
  }
}
