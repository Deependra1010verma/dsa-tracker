import express from "express";
import { JavaContainer } from "./sandbox.js";
import { validSource, gradingEdition, pilots, type Job, type Result } from "./contract.js";
import { validPreferenceVersion } from "../studyPreferences.js";

const key = process.env.CAREER_WORKER_TOKEN ?? "";
if (!/^[a-f0-9]{64}$/.test(key)) throw Error("Missing worker token");
const adapter = new JavaContainer(process.env.CAREER_IMAGE ?? "");
await adapter.probe();
const app = express();
app.use((req, res, next) => {
  if (req.get("authorization") !== "Bearer " + key) {
    res.sendStatus(403);
    return;
  }
  next();
});
app.use(express.json({ limit: "40kb" }));
let active = 0;
const queue: Array<() => Promise<void>> = [];
const parallel = process.env.CAREER_WORKERS === "2" ? 2 : 1;
function pump() {
  while (active < parallel && queue.length) {
    active++;
    void queue.shift()!().finally(() => {
      active--;
      pump();
    });
  }
}
app.get("/", async (_req, res) => {
  if (!(await adapter.present())) {
    res.sendStatus(503);
    return;
  }
  res.json({ image: adapter.image });
});
app.post("/", (req, res) => {
  const job: Job = req.body;
  if (
    !job ||
    !validPreferenceVersion(job.op) ||
    job.edition !== gradingEdition(job.id) ||
    job.runtime !== "java21" ||
    !["run", "custom", "compile", "submit"].includes(job.mode) ||
    !pilots.some(([id]) => id === job.id) ||
    !validSource(job.source)
  ) {
    res.sendStatus(400);
    return;
  }
  if (queue.length >= 3) {
    res.sendStatus(429);
    return;
  }
  const token = new AbortController();
  const stop = () => token.abort();
  const timeout = setTimeout(stop, 90000);
  res.once("close", stop);
  queue.push(async () => {
    let result: Result = { status: "infrastructure" };
    try {
      if (!token.signal.aborted) {
        res.set("Content-Type", "application/json");
        res.flushHeaders();
        const started = Date.now();
        result = await adapter.execute(job, token.signal);
        result.ms = Date.now() - started;
      }
    } catch {
      result = { status: "infrastructure" };
    } finally {
      clearTimeout(timeout);
      if (!res.destroyed) res.end(JSON.stringify({ image: adapter.image, result }));
    }
  });
  pump();
});
const server = app.listen(4187, "127.0.0.1", () => {
  console.log("Isolated Java worker ready on loopback");
  process.send?.("ready");
});
if (process.send) process.once("disconnect", () => process.exit(0));
server.requestTimeout = 10000;
server.headersTimeout = 8000;
