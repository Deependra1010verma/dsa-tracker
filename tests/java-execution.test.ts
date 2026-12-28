import {makeBackup, decodeBackup} from "../src/api/backup";
import { practicalTracks } from "../src/api/learning/advancedJavaPractice";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { gradingEdition, pilots, validSource, type Attempt, type Code } from "../src/api/execution/contract";
import {
  books,
  receipt,
  practicalTrackProgress,
  designDue,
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
    const backup = makeBackup({
      topics:[],problems:[],activities:[],notes:[],archives:[],preferences:[],learning:[],
      interviews:[],theory:[],tutor:[],career:[],practice:[{_id:"bank",version:randomUUID(),marks:[],code}],
    },"memory",{version:5});
    const restored = decodeBackup(JSON.parse(JSON.stringify(backup)),"memory").practice![0].code;
    assert.ok(signals(restored,"one")[0].independent);
    assert.ok(signals(restored,"unrelated").every(row=>!row.independent && !row.retained));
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

test("JDBC and Spring delayed transfer require signed linked unaided results", async () => {
  const { programs:persistence } = await import("../src/api/persistence/cases");
  const { programs:spring } = await import("../src/api/boot/cases");
  const priorKey=process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY=randomBytes(32).toString("hex");
  try {
    const start=Date.UTC(2026,11,1), day=86400000, owner="persistence-learner";
    const attempt=(id:Code,time:number,previous?:string,assisted=false,edition=gradingEdition(id))=>{
      const source=(persistence.get(id)??spring.get(id))!.starter;
      const a:Attempt={op:randomUUID(),at:new Date(time).toISOString(),source,hash:hash(source),
        mode:"submit",assisted,edition,image:"sha256:"+"c".repeat(64),result:{status:"accepted"},signature:"",
        ...(previous?{previous}:{}),
      };
      a.signature=sign(owner,id,a);
      return {id,version:randomUUID(),source,hint:0,history:[a]};
    };
    for(const [base, changed, delayed] of [
      ["orm-jdbc","orm-jdbc-batch","orm-jdbc-retry"],
      ["web-transactions","web-receipt-batch","web-receipt-correction"],
    ] as const) {
      const original=attempt(base,start,undefined,false,1);
      const raw=[original,attempt(changed,start+day,original.history[0].op)];
      assert.ok(validStoredBooks(raw.map(row=>JSON.stringify(row))));
      const due=designDue(raw,changed,owner)!;
      assert.equal(due,start+8*day);
      assert.equal(designDue(raw,changed,"other-owner"),undefined);
      assert.equal(designDue(raw.slice(1),changed,owner),undefined);
      const helped=attempt(changed,start+day,original.history[0].op,true);
      assert.equal(designDue([original,helped],changed,owner),undefined);
      const wrongParent=attempt(changed,start+day,randomUUID());
      assert.equal(designDue([original,wrongParent],changed,owner),undefined);
      const retentionAt=(time:number,assisted=false)=>
        signals([...raw,attempt(delayed,time,undefined,assisted)].map(row=>JSON.stringify(row)),owner).at(-1)?.designRetained;
      assert.equal(retentionAt(due-1),false);
      assert.equal(retentionAt(due,true),false);
      assert.equal(retentionAt(due),true);
    }
  } finally {
    if(priorKey)process.env.CAREER_RECEIPT_KEY=priorKey;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});

test("changed Java implementations and seven-day transfer use signed, linkable evidence", () => {
  const previousKey=process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY=randomBytes(32).toString("hex");
  try {
    const today=Date.UTC(2026,10,1);
    const day=86400000;
    const owner="ranking-learner";
    const entry=(id:Code,time:number,previous?:string,assisted=false,edition=gradingEdition(id))=>{
      const source=spec(id).starter;
      const attempt:Attempt={
        op:randomUUID(),source,hash:hash(source),mode:"submit",assisted,result:{status:"accepted"},
        edition,at:new Date(time).toISOString(),signature:"",image:"sha256:"+"b".repeat(64),...(previous?{previous}:{}),
      };
      attempt.signature=sign(owner,id,attempt);
      return {attempt, raw:JSON.stringify({id,version:randomUUID(),source,hint:0,history:[attempt]})};
    };
    for (const track of practicalTracks) {
      const original=entry(track.base,today,undefined,true);
      const change=entry(track.transfer,today+day,original.attempt.op);
      const due=today+8*day;
      const checked=(raw:string[],scope=owner)=>practicalTrackProgress(books(raw),scope,track);
      assert.equal(checked([original.raw,change.raw]).due,due);
      assert.equal(checked([original.raw,change.raw],"another").due,undefined);
      const helped=entry(track.transfer,today+day,original.attempt.op,true);
      assert.equal(checked([original.raw,helped.raw]).due,undefined);
      const wrongParent=entry(track.transfer,today+day,randomUUID());
      assert.equal(checked([original.raw,wrongParent.raw]).due,undefined);
      const retained=(at:number,previous:string,assisted=false)=>{
        const fresh=entry(track.delayed,at,previous,assisted);
        return signals([original.raw,change.raw,fresh.raw],owner).at(-1)?.retained;
      };
      assert.ok(retained(due,change.attempt.op));
      assert.equal(retained(due-1,change.attempt.op),false);
      assert.equal(retained(due,randomUUID()),false);
      assert.equal(retained(due,change.attempt.op,true),false);
    }
    for (const id of ["sum","java-inventory-race","meter","recall","publish","capacity","reader","freeze","rank","load"] as const) {
      const legacy=entry(id,today,undefined,false,1);
      const improved=entry(id,today+day);
      assert.ok(validStoredBooks([legacy.raw]) && validStoredBooks([improved.raw]));
      assert.ok(trusted(owner,id,legacy.attempt) && trusted(owner,id,improved.attempt));
      assert.equal(receipt(id,legacy.attempt).testEdition,"java21/1");
      assert.equal(receipt(id,improved.attempt).testEdition,"java21/2");
      assert.equal(trusted(owner,id,{...legacy.attempt,edition:2}),false);
    }
  } finally {
    if(previousKey) process.env.CAREER_RECEIPT_KEY=previousKey;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});

test("Two Sum edition 2 compares mathematical sums and preserves signed edition 1 history", () => {
  const task = spec("sum");
  assert.equal(gradingEdition("sum"), 2);
  for (const [line, expected] of [task.sample, ...task.checks]) {
    const [target, ...values] = line.split(" ").map(Number);
    const pairs = values.flatMap((x, i) =>
      values.flatMap((y, j) => i < j && x + y === target ? [i + " " + j] : []));
    assert.ok(pairs.length <= 1);
    assert.equal(expected, pairs[0] ?? "-1");
  }
  const old = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const source = task.starter;
    const attempt: Attempt = {
      source, hash: hash(source), edition: 1, mode: "submit", op: randomUUID(),
      at: new Date().toISOString(), assisted: false, result: { status: "accepted" },
      image: "sha256:" + "a".repeat(64), signature: "",
    };
    attempt.signature = sign("original", "sum", attempt);
    const code = [JSON.stringify({id:"sum", hint:0, source, history:[attempt], version:randomUUID()})];
    assert.ok(validStoredBooks(code));
    const restored = books(code)[0].history[0];
    assert.ok(trusted("original","sum",restored));
    assert.ok(!trusted("other","sum",restored));
    assert.ok(!trusted("original","sum",{...restored,edition:2}));
  } finally {
    if (old) process.env.CAREER_RECEIPT_KEY = old;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});

test("editor projection skips worker startup and readiness cannot unlock a gated exercise", async () => {
  const {default: express} = await import("express");
  const {execution} = await import("../src/api/execution/routes");
  const {once} = await import("node:events");
  const saved = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  let probes = 0;
  const app = express();
  app.use(execution(() => true, "speed-fixture", true, async () => false, {
    available: async () => { probes++; return "local"; },
    submit: async () => { throw Error("opening the editor must not submit"); },
  }));
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const url = "http://127.0.0.1:" + address.port;
    const editor = await (await fetch(url+"/window?view=editor")).json();
    assert.equal(editor.ready, false);
    assert.equal(editor.checking, true);
    assert.ok(editor.source.files["Main.java"]);
    assert.equal(probes, 0);
    assert.deepEqual(await (await fetch(url+"/window?view=readiness")).json(), {ready:true});
    assert.equal(probes, 1);
    for(const mode of ["editor","readiness"])
      assert.equal((await fetch(url+"/recall?view="+mode)).status,403);
  } finally {
    server.close();
    if (saved === undefined) delete process.env.CAREER_RECEIPT_KEY;
    else process.env.CAREER_RECEIPT_KEY = saved;
  }
});
