// Dedicated local process, synthetic credentials and in-memory storage. Requires a free worker port.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import express from "express";
import { execution } from "../../dist/api/execution/routes.js";
import { LocalWorker } from "../../dist/api/execution/provider.js";
const token = () => randomBytes(32).toString("hex");
const { PATH, CAREER_IMAGE } = process.env;
assert.match(CAREER_IMAGE, /^sha256:[a-f0-9]{64}$/);
Object.assign(process.env, {
  CAREER_WORKER_TOKEN: token(),
  CAREER_RECEIPT_KEY: token(),
  CAREER_AUTO_WORKER: "1",
});
const provider = new LocalWorker();
const app = express();
app.use(
  express.json(),
  execution(
    () => true,
    "synthetic",
    true,
    async () => false,
    provider,
  ),
);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/window";
const read = async () => await (await fetch(url)).json();
const post = async (body) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const until = async (check) => {
  for (let i = 0; i < 60; i++) {
    if (await check()) return;
    await delay(150);
  }
  throw Error("Deadline");
};
const execute = async (source) => {
  const before = await read();
  const saved = await post({ action: "save", op: randomUUID(), source, expected: before.version });
  assert.equal(saved.status, 200);
  const op = randomUUID();
  const job = await post({
    action: "start",
    op,
    mode: "submit",
    source,
    assisted: false,
    expected: (await saved.json()).version,
  });
  assert.equal(job.status, 202);
  return op;
};
try {
  assert.equal(provider.managed, undefined);
  process.env.PATH = "/missing-docker-cli";
  let start = Date.now();
  const disabled = await read();
  assert.equal(disabled.ready, false);
  console.log("No Docker CLI, first editor GET ms", Date.now() - start);
  const source = {
    input: "",
    files: {
      "Main.java":
        "class Main {static long total(int[] a){long s=0; for(int n:a){if(n<0)break;s+=n;}return s;}}",
    },
  };
  assert.equal(
    (await post({ action: "save", op: randomUUID(), source, expected: null })).status,
    200,
  );
  process.env.PATH = PATH;
  // Keep the user's running daemon untouched. Point a disposable context at an absent local socket.
  const original = process.env.HOME;
  const temp = mkdtempSync(join(tmpdir(), "career-off-"));
  try {
    const isolated = (...args) =>
      execFileSync("docker", ["--config", join(temp, ".docker"), ...args], {
        env: { HOME: temp, PATH },
        stdio: "pipe",
      });
    isolated(
      "context",
      "create",
      "offline",
      "--docker",
      "host=unix://" + join(temp, "missing.sock"),
    );
    isolated("context", "use", "offline");
    process.env.HOME = temp;
    start = Date.now();
    assert.equal((await read()).ready, false);
    console.log("Absent daemon socket, editor GET ms", Date.now() - start);
  } finally {
    process.env.HOME = original;
    rmSync(temp, { force: true, recursive: true });
  }
  process.env.CAREER_IMAGE = "sha256:" + token();
  assert.equal((await read()).ready, false);
  process.env.CAREER_IMAGE = CAREER_IMAGE;
  start = Date.now();
  const online = await read();
  assert.ok(online.ready);
  assert.deepEqual(online.source, source);
  console.log("Docker available, first editor GET ms", Date.now() - start);
  const id = await execute(source);
  await until(async () => (await read()).phase === "running");
  await delay(300);
  const child = provider.managed;
  const rss = () =>
    Number(execFileSync("ps", ["-o", "rss=", "-p", String(child.pid)], { encoding: "utf8" }));
  console.log("Worker RSS KiB", rss());
  const stopped = once(child, "exit");
  child.kill("SIGKILL");
  await stopped;
  await until(async () =>
    (await read()).history.some((a) => a.op === id && a.result.status === "infrastructure"),
  );
  const recovered = await read();
  assert.deepEqual(recovered.source, source);
  assert.ok(recovered.ready);
  assert.notEqual(provider.managed.pid, child.pid);
  for (let i = 0; i < 2; i++) {
    const next = await execute(source);
    await until(async () => (await read()).history.some((a) => a.op === next));
    const last = (await read()).history[0];
    assert.equal(last.result.status, "accepted");
    console.log("Alternate loop, full submit ms", last.result.ms);
  }
  console.log("Managed startup, missing image, source recovery, interruption and retry passed");
} finally {
  process.env.PATH = PATH;
  provider.managed?.kill();
  server.close();
}
