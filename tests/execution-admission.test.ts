import test from "node:test";
import assert from "node:assert/strict";
import { Admission } from "../src/api/execution/admission.js";

function fixture() {
  const queue = new Admission(),
    started: string[] = [];
  const add = (runtime: Parameters<Admission["run"]>[0]) => {
    const control = new AbortController();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const done = queue.run(
      runtime,
      control.signal,
      async () => {
        started.push(runtime);
        await gate;
        return "complete";
      },
      "cancel",
    );
    return { release, control, done };
  };
  return { add, started, queue };
}
const tick = () => new Promise<void>((r) => setImmediate(r));
test("a waiting service cannot be starved by standalone tasks", async () => {
  const { started, add } = fixture();
  const java = add("java21"),
    sql = add("sql"),
    service = add("spring"),
    later = add("sql");
  java.release();
  await tick();
  assert.deepEqual(started, ["java21", "sql"]);
  sql.release();
  await tick();
  assert.deepEqual(started, ["java21", "sql", "spring"]);
  service.control.abort();
  await tick();
  assert.equal(started.length, 3);
  service.release();
  await tick();
  assert.equal(started.length, 4);
  later.release();
  await Promise.all([java.done, sql.done, service.done, later.done]);
});
test("queued cancellation admits the next fitting job and errors return capacity", async () => {
  const { started, add, queue } = fixture();
  const java = add("java21"),
    orm = add("hibernate"),
    sql = add("sql");
  orm.control.abort();
  assert.equal(await orm.done, "cancel");
  await tick();
  assert.deepEqual(started, ["java21", "sql"]);
  java.release();
  sql.release();
  await assert.rejects(
    queue.run(
      "spring",
      new AbortController().signal,
      async () => {
        throw Error("startup failed");
      },
      "cancel",
    ),
    /startup failed/,
  );
  const retry = add("hibernate");
  retry.release();
  assert.equal(await retry.done, "complete");
});
