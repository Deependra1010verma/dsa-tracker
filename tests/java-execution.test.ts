import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { pilots, validSource, type Attempt } from "../src/api/execution/contract";
import {
  books,
  validStoredBooks,
  sign,
  trusted,
  hash,
  signals,
} from "../src/api/execution/records";
import { inventory } from "../src/api/learning/practiceCatalog";
import { compare, classify, limits, JavaContainer } from "../src/api/execution/sandbox";
import { spec } from "../src/api/execution/java";
import { validHub } from "../src/api/learning/hubStore";
test("executable variants only use public linked identities and bounded source trees", () => {
  for (const [id, topic, key] of pilots) {
    const s = spec(id);
    if (topic !== "dsa") assert.equal(inventory.get(key)?.topic, topic);
    assert.ok(validSource(s.starter) && validSource({ ...s.starter, files: s.reference }));
    assert.ok(s.checks.length >= 2 && s.hints.length === 2);
  }
  const valid = spec("fake").starter;
  for (const path of [
    "../A.java",
    "/Main.java",
    "bad\\B.java",
    "two words.java",
    "a/b/c/d/D.java",
    "Judge.java",
    "CheckSuite.java",
    "JAVA/lang/Thread.java",
    "x.jar",
    "-Flag.java",
    "main.java",
  ]) {
    assert.ok(!validSource({ ...valid, files: { ...valid.files, [path]: "" } }), path);
  }
  assert.ok(!validSource({ ...valid, input: "X".repeat(2049) }));
  assert.ok(!validSource({ ...valid, files: { "Main.java": "界".repeat(9000) } }));
  assert.ok(
    !validSource({
      ...valid,
      files: {
        ...valid.files,
        ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["A" + i + ".java", ""])),
      },
    }),
  );
});
test("v5 code envelopes preserve names and bind results to source, mode, owner, operation, help and edition", () => {
  const old = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const source = spec("fake").starter;
    const a: Attempt = {
      source,
      op: randomUUID(),
      edition: 1,
      at: new Date().toISOString(),
      image: "sha256:" + "a".repeat(64),
      hash: hash(source),
      assisted: false,
      mode: "submit",
      result: { status: "accepted" },
      signature: "",
    };
    a.signature = sign("one", "fake", a);
    const version = randomUUID(),
      code = [JSON.stringify({ id: "fake", hint: 0, history: [a], source, version })];
    assert.ok(validHub({ _id: "bank", version, marks: [], code }));
    assert.ok(signals(code, "one")[0].independent);
    assert.equal(signals(code, "two")[0].passed, 0);
    assert.deepEqual(books(code)[0].source, source);
    assert.ok(!trusted("one", "load", a));
    for (const override of [
      { mode: "run" as const },
      { assisted: true },
      { op: randomUUID() },
      { hash: "0".repeat(64) },
      { result: { status: "sample" as const } },
    ])
      assert.ok(!trusted("one", "fake", { ...a, ...override }));
    assert.ok(!validStoredBooks(["null"]));
    assert.ok(!validStoredBooks([code[0].replace("package delivery", "package elsewhere")]));
    assert.ok(!validStoredBooks([...code, ...code]));
  } finally {
    if (old) process.env.CAREER_RECEIPT_KEY = old;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});
test("strict ordered outputs, infrastructure classification and isolated defaults", () => {
  assert.ok(compare("a\r\nb\n", "a\nb"));
  for (const x of ["b\na", "a\nb\n\n", "a\n b"]) assert.ok(!compare(x, "a\nb"));
  assert.equal(classify(125, ""), "infrastructure");
  assert.equal(classify(137, ""), "memory");
  assert.equal(classify(124, ""), "timeout");
  assert.throws(() => new JavaContainer("latest"));
  for (const x of [
    "--read-only",
    "--cap-drop=ALL",
    "--network=none",
    "--rm",
    "--pids-limit=64",
    "--memory=320m",
  ])
    assert.ok(limits.includes(x));
  assert.ok(!limits.some((x) => /^--(privileged|volume|mount)/.test(x)));
});

test("disabled execution keeps drafts available without creating a job or accepting client scores", async () => {
  const { default: express } = await import("express");
  const { execution } = await import("../src/api/execution/routes");
  const { once } = await import("node:events");
  const app = express();
  app.use(
    express.json(),
    execution(
      () => true,
      "local-fixture",
      false,
      async () => false,
    ),
  );
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const url = "http://127.0.0.1:" + address.port + "/window";
    const read = async () => (await fetch(url)).json();
    const send = (action: string, expected: string | null) =>
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          expected,
          op: randomUUID(),
          source: spec("window").starter,
          mode: "submit",
          assisted: false,
          result: { status: "accepted" },
        }),
      });
    const initial = await read();
    assert.equal(initial.ready, false);
    assert.equal(initial.reference, undefined);
    assert.equal(initial.checks, undefined);
    const draft = await send("save", null);
    assert.equal(draft.status, 200);
    const { version } = await draft.json();
    assert.equal((await send("start", version)).status, 503);
    assert.equal((await send("reference", version)).status, 400);
    const latest = await read();
    assert.deepEqual(latest.source, initial.starter);
    assert.deepEqual(latest.history, []);
    assert.equal(latest.pending, undefined);
  } finally {
    server.close();
  }
});

test("archived sources round-trip, changed work and delayed proof require distinct signed passes", async () => {
  const { pack, progress } = await import("../src/api/execution/records");
  const old = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const day = 86400000,
      start = Date.UTC(2026, 1, 1);
    function notebook(id: "transfer" | "recall", time: number, assisted = false) {
      const source = spec(id).starter;
      const entry: Attempt = {
        op: randomUUID(),
        source,
        hash: hash(source),
        at: new Date(time).toISOString(),
        mode: "submit",
        assisted,
        result: { status: "accepted" },
        image: "sha256:" + "a".repeat(64),
        signature: "",
        edition: 1,
      };
      entry.signature = sign("owner", id, entry);
      return { id, version: randomUUID(), hint: 0, source, history: [entry], archive: [entry.op] };
    }
    const first = notebook("transfer", start);
    const retry = notebook("transfer", start + day).history[0];
    first.history.unshift(retry);
    const encoded = pack(first);
    assert.ok(encoded.length < JSON.stringify(first).length);
    assert.ok(validStoredBooks([encoded]));
    assert.deepEqual(books([encoded]), [first]);
    assert.ok(!validStoredBooks([encoded.replace(retry.hash, "0".repeat(64))]));
    assert.ok(!validStoredBooks([pack({ ...first, archive: [randomUUID()] })]));
    assert.equal(progress([first], "other").due, undefined);
    assert.equal(progress([notebook("transfer", start, true)], "owner").due, undefined);
    assert.equal(progress([first], "owner").due, start + 7 * day);
    assert.ok(!progress([first, notebook("recall", start + 7 * day - 1)], "owner").retained);
    assert.ok(!progress([first, notebook("recall", start + 7 * day, true)], "owner").retained);
    assert.ok(progress([first, notebook("recall", start + 7 * day)], "owner").retained);
  } finally {
    if (old) process.env.CAREER_RECEIPT_KEY = old;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});

test("LLD delayed credit requires a signed independent change and a fresh pass at seven days", () => {
  const old = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const change = "change-desk-responsibilities",
      review = "review-library";
    const due = Date.UTC(2026, 9, 10);
    function entry(id: typeof change | typeof review, time: number, assisted = false) {
      const source = spec(id).starter;
      const a: Attempt = {
        source,
        op: randomUUID(),
        edition: 1,
        at: new Date(time).toISOString(),
        image: "sha256:" + "a".repeat(64),
        hash: hash(source),
        assisted,
        mode: "submit",
        result: { status: "accepted", group: "Regression" },
        signature: "",
        ...(id === change ? { previous: randomUUID(), round: randomUUID(), withinTime: true } : {}),
      };
      a.signature = sign("one", id, a);
      return JSON.stringify({ id, hint: 0, history: [a], source, version: randomUUID() });
    }
    const base = entry(change, due - 604800000),
      fresh = entry(review, due);
    const check = (a: string, b: string) => signals([a, b], "one");
    assert.equal(signals([base], "one")[0].designDue, due);
    assert.ok(check(base, fresh)[1].designRetained);
    assert.ok(!check(base, entry(review, due - 1))[1].designRetained);
    assert.ok(!check(base, entry(review, due, true))[1].designRetained);
    assert.ok(!check(entry(change, due - 604800000, true), fresh)[1].designRetained);
    assert.ok(
      !check(base.replace('"withinTime":true', '"withinTime":false'), fresh)[1].designRetained,
    );
    assert.ok(!check(base, fresh.replace("Regression", "Edited"))[1].designRetained);
  } finally {
    if (old) process.env.CAREER_RECEIPT_KEY = old;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});
