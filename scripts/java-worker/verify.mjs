import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../../dist/api/execution/sandbox.js";
import { pilots } from "../../dist/api/execution/contract.js";
import { spec } from "../../dist/api/execution/java.js";
const runner = new JavaContainer(process.env.CAREER_IMAGE);
await runner.probe();
let errors = 0;
async function check(id, files, mode, want, stop = false) {
  const before = Date.now(),
    c = new AbortController();
  if (stop) setTimeout(() => c.abort(), 450);
  const source = { files, input: spec(id).sample[0] };
  const r = await runner.execute(
    { id, op: randomUUID(), runtime: "java21", edition: 1, source, mode },
    c.signal,
  );
  console.log(id, mode, r.status, Date.now() - before);
  if (!want.includes(r.status)) {
    console.log("Expected", want, r.stderr?.slice(0, 480));
    errors++;
  }
}
for (const [id] of pilots) {
  if (process.argv[2] && id !== process.argv[2]) continue;
  const s = spec(id);
  await check(id, s.reference, "submit", ["accepted"]);
  await check(id, s.starter.files, "submit", ["wrong", "runtime"]);
}
if (!process.argv[2]) {
  for (const [body, status] of [
    ["return ;", "compile"],
    ["throw new IllegalArgumentException();", "runtime"],
    ["while(true){}", "timeout"],
    ['System.out.print("a".repeat(20000));return 2;', "output"],
    ["return new int[48000000].length;", "memory"],
    ["while(true){}", "cancelled"],
  ]) {
    await check(
      "window",
      { "Main.java": "class Main {static long total(int[] a){" + body + "}}" },
      "custom",
      [status],
      status === "cancelled",
    );
  }
}
assert.equal(errors, 0);
