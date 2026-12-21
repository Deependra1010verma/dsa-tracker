import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { spec } from "../../dist/api/execution/java.js";
const token = randomBytes(32).toString("hex"),
  url = "http://127.0.0.1:4187/";
const docker = async (...args) =>
  (await promisify(execFile)("docker", args, { timeout: 7000 })).stdout.trim();
const active = () =>
  docker("ps", "-a", "--filter", "label=careeros.java=ephemeral", "--format", "{{.ID}}");
assert.equal(await active(), "", "Run lifecycle checks alone");
let worker;
async function start() {
  worker = spawn(process.execPath, ["dist/api/execution/worker.js"], {
    env: {
      HOME: process.env.HOME,
      PATH: process.env.PATH,
      CAREER_IMAGE: process.env.CAREER_IMAGE,
      CAREER_WORKER_TOKEN: token,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await Promise.race([
    once(worker.stdout, "data"),
    once(worker, "exit").then(() => {
      throw Error("worker failed to start");
    }),
  ]);
}
const send = (slow = false, signal, exercise = "window", mode = "run") =>
  fetch(url, {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    signal,
    body: JSON.stringify({
      id: exercise,
      runtime: "java21",
      edition: 1,
      mode,
      op: randomUUID(),
      source: {
        input: "",
        files: slow
          ? {
              "Main.java":
                "class Main { static long total(int[] a) throws Exception {Thread.sleep(3200); return 10;} }",
            }
          : spec(exercise).reference,
      },
    }),
  });
try {
  const before = Date.now();
  await start();
  assert.equal((await fetch(url)).status, 403);
  for (const label of ["cold including startup", "warm"]) {
    const t = Date.now(),
      { result } = await (await send()).json();
    assert.equal(result.status, "sample");
    console.log(label, Date.now() - (label === "warm" ? t : before), "ms");
  }
  const compiled = await (await send(false, undefined, "fake", "compile")).json();
  assert.equal(compiled.result.status, "compiled");
  console.log("multi-file compile", compiled.result.ms, "ms");
  const controller = new AbortController();
  const first = await send(true, controller.signal);
  const queue = Array.from({ length: 3 }, () => send().catch(() => null));
  await delay(600);
  assert.equal((await send()).status, 429);
  const id = await active();
  assert.match(id, /^[a-f0-9]+$/);
  const config = JSON.parse(await docker("inspect", "--format", "{{json .HostConfig}}", id));
  assert.equal(config.NetworkMode, "none");
  assert.equal(config.Privileged, false);
  assert.ok(config.ReadonlyRootfs && config.AutoRemove && !config.Binds?.length);
  assert.equal(config.PidsLimit, 64);
  assert.equal(config.Memory, 320 * 1024 * 1024);
  assert.equal(config.NanoCpus, 1e9);
  assert.equal(await docker("inspect", "--format", "{{.Config.User}}", id), "65532:65532");
  const rss = await promisify(execFile)("ps", ["-o", "rss=", "-p", String(worker.pid)]);
  console.log("worker RSS KiB", rss.stdout.trim());
  console.log(
    "sample memory",
    await docker("stats", "--no-stream", "--format", "{{.MemUsage}}", id),
  );
  controller.abort();
  await first.text().catch(() => {});
  const next = await queue[0];
  assert.ok(next);
  await delay(250);
  const exited = once(worker, "exit");
  worker.kill("SIGKILL");
  await exited;
  await Promise.all(queue);
  for (let i = 0; i < 32 && (await active()); i++) await delay(500);
  assert.equal(await active(), "");
  await start();
  assert.equal((await (await send()).json()).result.status, "sample");
  assert.equal(await active(), "");
  console.log(
    "Auth, bounds, queue overflow, disconnect, worker termination, cleanup and restart passed",
  );
} finally {
  worker?.kill();
}
