import {makeBackup, decodeBackup} from "../src/api/backup";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { compare } from "../src/api/postgres/engine";
import { lessons } from "../src/api/postgres/cases";
import { gradingEdition, paths, tasks, type Attempt } from "../src/api/postgres/contract";
import { sign, signals, validDb } from "../src/api/postgres/records";
import { validHub } from "../src/api/learning/hubStore";
import { inventory } from "../src/api/learning/practiceCatalog";
import { LocalPostgres } from "../src/api/postgres/provider";
test("all writing paths have a public identity, a second dataset and teaching", () => {
  assert.equal(tasks.length, 61);
  assert.equal(lessons.size, tasks.length);
  assert.equal(tasks.filter((t) => t.id.startsWith("pg17-")).length, 38);
  assert.equal(new Set(tasks.map((t) => t.topic)).size, 25);
  for (const t of tasks) {
    assert.equal(inventory.get(t.question)?.topic, t.topic);
    const lesson = lessons.get(t.id)!;
    assert.ok(
      new Set(lesson.setup).size >= 2 && lesson.hints.length === 2 && lesson.why && lesson.prompt,
    );
  }
});
test("changed SQL editions preserve legacy receipts and bind new grading editions", () => {
  const previous = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const id = "pg17-joins-1@1";
    const a: Attempt = {
      op: randomUUID(), at: new Date().toISOString(), mode:"submit", source:"select 1",
      assisted:false, image:"sha256:"+"1".repeat(64), result:{status:"passed",ms:2}, signature:"",
    };
    a.signature = sign("learner",id,a);
    const raw = () => [JSON.stringify({id,version:randomUUID(),source:a.source,hint:0,history:[a]})];
    assert.ok(validDb(raw()));
    assert.equal(signals(raw(),"learner")[0].independent,true);
    assert.equal(gradingEdition(id),2);
    a.edition=2;
    assert.equal(signals(raw(),"learner")[0].independent,false);
    a.signature=sign("learner",id,a);
    assert.ok(validDb(raw()));
    assert.equal(signals(raw(),"learner")[0].independent,true);
  } finally {
    if(previous)process.env.CAREER_RECEIPT_KEY=previous;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});

test("Postgres row comparison preserves nulls, bag multiplicity, precision and instants", () => {
  function rows(values: (string | null)[], oid = 25) {
    return {
      types: [oid],
      table: { rows: values.map((v) => [v]), columns: ["col"], count: values.length },
      state: "schema",
    };
  }
  const sample = rows([null, "", "NULL", "0", "0"]);
  assert.equal(compare(sample, rows(["0", "NULL", "0", null, ""]), true), "");
  assert.ok(compare(sample, rows(["0", "NULL", "0", null, ""])));
  assert.ok(compare(sample, rows([null, "", "NULL", "0"]), true));
  assert.ok(compare(rows([null]), rows(["NULL"])));
  assert.ok(compare(rows([""]), rows(["0"])));
  assert.ok(compare(rows(["9007199254740993"], 1700), rows(["9007199254740992"], 1700)));
  assert.equal(compare(rows(["4.00"], 1700), rows(["4"], 20)), "");
  assert.ok(compare(rows(["4"], 1700), rows(["4"])));
  assert.equal(
    compare(rows(["2026-01-02 00:00:00+00"], 1184), rows(["2026-01-02 05:30:00+05:30"], 1184)),
    "",
  );
  assert.ok(
    compare(
      rows(["2026-01-02 00:00:00.000001+00"], 1184),
      rows(["2026-01-02 00:00:00.000002+00"], 1184),
    ),
  );
  assert.ok(compare(sample, { ...sample, state: "mutated" }));
});
test("SQL credit requires signed unassisted transfer before a fresh seven-day submission", () => {
  const old = process.env.CAREER_RECEIPT_KEY;
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
  try {
    const today = Date.UTC(2026, 5, 11);
    const entry = (id: string, at: number, assisted = false) => {
      const a: Attempt = {
        op: randomUUID(),
        source: "select 1",
        mode: "submit",
        at: new Date(at).toISOString(),
        assisted,
        image: "sha256:" + "a".repeat(64),
        result: { status: "passed", ms: 1 },
        signature: "",
      };
      a.signature = sign("one", id, a);
      return JSON.stringify({ id, source: a.source, version: randomUUID(), hint: 0, history: [a] });
    };
    for (const [a, b, c] of paths) {
      const start = entry(a, today - 1, true),
        change = entry(b, today),
        finish = entry(c, today + 604800000);
      const raw = [start, change, finish];
      assert.ok(validHub({ _id: "bank", version: randomUUID(), marks: [], postgres: raw }));
      assert.ok(signals(raw, "one")[2].retained);
    const backup = makeBackup({
      topics:[],problems:[],activities:[],notes:[],archives:[],preferences:[],learning:[],
      interviews:[],theory:[],tutor:[],career:[],practice:[{_id:"bank",version:randomUUID(),marks:[],postgres:raw}],
    },"memory",{version:5});
    const restored = decodeBackup(JSON.parse(JSON.stringify(backup)),"memory").practice![0].postgres;
    assert.ok(signals(restored,"one")[2].retained);
    assert.ok(signals(restored,"unrelated").every(row=>!row.independent && !row.retained));
      assert.ok(!signals(raw, "two")[2].retained);
      assert.ok(!signals([start, change, entry(c, today + 604799999)], "one")[2].retained);
      assert.ok(!signals([start, entry(b, today, true), finish], "one")[2].retained);
      assert.ok(!signals([start, change, finish.replace("passed", "wrong")], "one")[2].retained);
      assert.ok(!validDb([...raw, finish]));
      assert.ok(!validDb(["null"]));
    }
  } finally {
    if (old) process.env.CAREER_RECEIPT_KEY = old;
    else delete process.env.CAREER_RECEIPT_KEY;
  }
});
test("disabled SQL never probes the runtime", async () => {
  assert.equal(await new LocalPostgres().available(false), "");
});
