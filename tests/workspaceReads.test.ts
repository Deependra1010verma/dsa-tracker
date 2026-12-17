import assert from "node:assert/strict";
import { test } from "node:test";
import { WorkspaceReads } from "../src/utils/workspaceReads";

test("shared reads survive one consumer leaving and isolate query parameters", async () => {
  const reads = new WorkspaceReads();
  const owner = new AbortController();
  let calls = 0;
  const load = async (signal: AbortSignal) => {
    calls++;
    await Promise.resolve();
    signal.throwIfAborted();
    return "first";
  };
  const first = reads.read("set=1", 1000, load, owner.signal);
  const second = reads.read("set=1", 1000, load);
  owner.abort();
  await assert.rejects(first, { name: "AbortError" });
  assert.equal(await second, "first");
  assert.equal(await reads.read("set=1", 1000, load), "first");
  assert.equal(calls, 1);
  assert.equal(await reads.read("set=2", 1000, async () => "second"), "second");
});

test("expiry, failed reads and eviction require a new successful response", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const reads = new WorkspaceReads();
  const read = (key: string, value: number) => reads.read(key, 100, async () => value);
  assert.equal(await read("today", 1), 1);
  t.mock.timers.tick(100);
  await assert.rejects(reads.read("today", 100, async () => { throw new Error("offline"); }));
  assert.equal(await read("today", 2), 2);
  for (let i = 0; i < 8; i++) await read(String(i), i);
  assert.equal(await read("today", 3), 3);
});

test("logout or mutation invalidation discards a delayed response even when transport ignores abort", async () => {
  const first = new WorkspaceReads();
  const second = new WorkspaceReads();
  let finish!: (value: string) => void;
  const old = first.read("index", 1000, () => new Promise<string>(resolve => { finish = resolve; }));
  first.clear();
  assert.equal(await first.read("index", 1000, async () => "new"), "new");
  assert.equal(await second.read("index", 1000, async () => "other"), "other");
  finish("old");
  await assert.rejects(old, { name: "AbortError" });
  assert.equal(await first.read("index", 1000, async () => "unexpected"), "new");
});

test("the final departing reader aborts the underlying transport", async () => {
  const owner = new AbortController();
  const reads = new WorkspaceReads();
  let aborted = false;
  const result = reads.read("a", 1, signal => new Promise((_, reject) => {
    signal.addEventListener("abort", () => { aborted = true; reject(signal.reason); });
  }), owner.signal);
  owner.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(aborted, true);
});
