import { execFile } from "node:child_process";
import { promisify } from "node:util";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { isolated, probe, setup } from "../dist/api/postgres/container.js";
import { LocalPostgres } from "../dist/api/postgres/provider.js";
import { execute } from "../dist/api/postgres/engine.js";
const image = process.env.CAREER_PG_IMAGE;
const docker = promisify(execFile);
const id = "pg17-joins-1@1";
const job = { id, source: "select count(*) from orders", mode: "run" };
const signal = () => AbortSignal.timeout(25000);
assert.ok(await probe(image));
assert.ok(!(await probe("sha256:" + "0".repeat(64))));
const path = process.env.PATH;
try {
  process.env.PATH = "/nonexistent";
  assert.ok(!(await probe(image)));
} finally {
  process.env.PATH = path;
}
let name;
const cold = performance.now();
await isolated(image, signal(), async (open, n) => {
  name = n;
  await setup(
    open,
    "create table items(i int primary key);insert into items select generate_series(1,10000);",
    false,
  );
  const client = await open("learner");
  console.log("cold ms", Math.round(performance.now() - cold));
  const check = await client.query(
    "select current_user,rolsuper,rolcreatedb,rolcreaterole,rolreplication from pg_roles where rolname=current_user",
  );
  assert.deepEqual(check.rows[0], {
    current_user: "learner",
    rolsuper: "f",
    rolcreatedb: "f",
    rolcreaterole: "f",
    rolreplication: "f",
  });
  const t = performance.now();
  for (let i = 0; i < 20; i++)
    await client.query("select count(*) from items where i between 31 and 209");
  console.log("warm mean ms", ((performance.now() - t) / 20).toFixed(2));
  await assert.rejects(() => client.query("update items set i=1"), { code: "42501" });
  await assert.rejects(() => client.query("create table new_data(id int)"), { code: "42501" });
  console.log(
    "database bytes",
    (await client.query("select pg_database_size(current_database()) n")).rows[0].n,
  );
  console.log(
    "container memory",
    (
      await docker("docker", ["stats", "--no-stream", "--format", "{{.MemUsage}}", n])
    ).stdout.trim(),
  );
  await client.end();
});
await assert.rejects(() => docker("docker", ["inspect", name]));
await assert.rejects(() =>
  isolated(image, signal(), (open) => setup(open, "invalid initialization", false)),
);
const r = await execute({ ...job, source: "select repeat('a',600000)" }, image, signal());
assert.notEqual(r.status, "ran");
const pg = new LocalPostgres();
const stopped = await pg.submit(
  { ...job, source: "select pg_sleep(6)" },
  image,
  AbortSignal.timeout(850),
);
assert.equal(stopped.status, "cancelled");
const clean = await pg.submit(job, image, signal());
assert.equal(clean.status, "ran");
const second = await pg.submit(job, image, signal());
assert.deepEqual(clean.table, second.table);
console.log("fresh reset ms", second.ms, "query ms", second.query);
const session = await pg.submit({ ...job, mode: "sessions" }, image, signal());
assert.equal(session.steps.filter((x) => x.includes("PostgreSQL reports")).length, 3);
assert.ok(session.steps.some((x) => x.includes("40P01")));
console.log("two sessions ms", session.ms);
console.log(
  "Restricted role, unavailable CLI, missing image, init failure, limit, cancellation, worker restart and reset passed",
);

// Crash only this script's own worker. Its disposable container must expire without host cleanup.
const { fork } = await import("node:child_process");
const { once } = await import("node:events");
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const names = async () =>
  (
    await docker("docker", ["ps", "-a", "--filter", "name=career-pg-", "--format", "{{.Names}}"])
  ).stdout
    .trim()
    .split(/\s+/)
    .filter(Boolean);
const baseline = await names();
const worker = fork("dist/api/postgres/worker.js", [], {
  env: { HOME: process.env.HOME, PATH: process.env.PATH, CAREER_PG_IMAGE: image },
});
worker.send({ ...job, source: "select pg_sleep(1.9)" });
await delay(1050);
const pending = (await names()).filter((n) => !baseline.includes(n));
const exit = once(worker, "exit");
worker.kill("SIGKILL");
await exit;
assert.ok(pending.length > 0);
assert.equal((await pg.submit(job, image, signal())).status, "ran");
for (let i = 0; i < 40 && (await names()).some((n) => pending.includes(n)); i++) await delay(1000);
assert.ok(!(await names()).some((n) => pending.includes(n)));
console.log("Interrupted worker replaced, orphan expired");
