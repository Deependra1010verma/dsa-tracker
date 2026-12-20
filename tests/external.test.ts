import {architectureBriefs} from "../src/api/career/architectureCases";
import {machineBriefs} from "../src/api/career/machineCases";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { journalFixture } from "./fixtures/growth";
import { defenseView } from "../src/api/career/defense";
import { briefs } from "../src/api/career/external";
import { replay } from "../src/api/career/domain";
import { resolveLink } from "../src/api/career/studio";
import { makeBackup, decodeBackup } from "../src/api/backup";
import { indexEvidence } from "../src/api/knowledge/evidence";
import { nodes } from "../src/api/knowledge/catalog";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import { activityLink } from "../src/api/tutor/activity";

const now = new Date("2026-12-14T01:00:00.000Z");
const start = (key: string, guided = false) => ({
  op: "start",
  external: true,
  edition: 1,
  key,
  minutes: 45,
  guided,
});
const work = {
  implementation: "",
  edgeCases: "",
  outcome: "No run reported",
  mistake: "",
  ref: "",
  citation: null,
};
const op = (round: string, step: string, name: string) => ({
  round,
  step,
  op: name,
  base: "",
});
const first = (id: string, choice = 0) => ({
  ...op(id, "first", "submit"),
  choice,
  confidence: "Certain",
  help: false,
  text: "PRIVATE plan",
});
const report = (
  id: string,
  step = "run",
  w: Record<string, unknown> = work,
) => ({ ...first(id, -1), step, work: w, text: "PRIVATE test notes" });
function fixture(key = "lld:reservation", guided = false) {
  const f = journalFixture();
  const write = (data: Record<string, unknown>) => f.add("defense", data);
  const id = write(start(key, guided));
  const state = () => replay(f.j);
  const current = () => state().rounds.at(-1)!;
  const view = () => defenseView(current());
  const input = () => ({
    career: state(),
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
  });
  const ledger = () => indexEvidence(input(), now, "UTC").get(key);
  function reject(data: Record<string, unknown>, late = false) {
    write(data);
    if (late) f.j.events.at(-1)!.at = "2026-12-14T00:45:00.000Z";
    assert.throws(state);
    f.j.events.pop();
  }
  return { ...f, id, key, write, state, current, view, input, ledger, reject };
}

const miss: Record<string, number> = {
  "dsa:prefix": 1,
  "dsa:intervals": 0,
  "lld:reservation": 2,
  "spring:idempotency": 1,
};
for (const [key, worst] of Object.entries(miss)) {
  test(
    key +
      " · three design decisions, independent changed report and protected alternatives",
    () => {
      assert.ok(nodes.has(key));
      const b = briefs[key];
      assert.equal(b.acceptance.length, 3);
      for (let i = 0; i < 3; i++) {
        const f = fixture(key);
        const { id, write, view, current, reject, ledger } = f;
        assert.equal(
          Date.parse(current().end) - Date.parse(current().start),
          2700000,
        );
        assert.ok(
          !view().alternatives &&
            !view().comparison &&
            !view().hint &&
            !view().prompt,
        );
        reject(report(id));
        write(first(id, i));
        const plan = current().answers[key];
        assert.ok(
          !view().prompt &&
            !view().alternatives &&
            !view().comparison &&
            !ledger(),
        );
        reject(first(id));
        reject(report(id, "follow"));
        write(report(id, "run", { ...work, outcome: "Tests passed" }));
        assert.equal(view().prompt, b.change);
        assert.ok(!view().comparison && !view().alternatives);
        reject(report(id));
        write({
          ...report(id, "follow", { ...work, outcome: "Tests passed" }),
          confidence: "Unrated",
        });
        assert.ok(!ledger() && !view().comparison);
        write(op(id, "done", "finish"));
        assert.deepEqual(plan, current().answers[key]);
        assert.equal(current().defense?.follow?.confidence, "Unrated");
        assert.equal(view().debrief?.risk, i === worst);
        assert.equal(view().alternatives![i], b.options[i][1]);
        assert.equal(view().comparison, b.comparison);
        assert.equal(ledger()!.reminders.length, Number(i === worst));
        assert.equal(
          ledger()!.events.filter((e) => e.kind === "Learner report").length,
          2,
        );
        assert.equal(
          ledger()!.events.filter((e) => e.kind === "Mismatch").length,
          Number(i === worst),
        );
        assert.ok(
          ledger()!.events.every(
            (e) =>
              e.scope === "external/v1/" + key &&
              ![
                "Provider verdict",
                "Independent match",
                "Delayed match",
              ].includes(e.kind),
          ),
        );
        assert.ok(!JSON.stringify(ledger()).includes("PRIVATE"));
      }
    },
  );
  test(
    key + " · expiry at each stage, early hints, deliberate disclosure, retake",
    () => {
      const { write, id, view, reject, current } = fixture(key);
      for (const step of ["first", "run", "follow"]) {
        const submission = step === "first" ? first(id) : report(id, step);
        for (const data of [
          submission,
          { ...submission, op: "draft" },
          op(id, step, "hint"),
          op(id, step, "reveal"),
        ])
          reject(data, true);
        write(op(id, step, "hint"));
        assert.ok(step === "follow" ? view().followHint : view().hint);
        assert.ok(!view().comparison);
        write(op(id, step, "reveal"));
        if (step !== "follow") assert.ok(!view().prompt && !view().comparison);
        else assert.equal(view().comparison, briefs[key].comparison);
        write(submission);
      }
      write(op(id, "done", "finish"));
      const r = current();
      for (const a of [
        r.answers[key],
        r.defense?.external?.run,
        r.defense?.follow,
      ])
        assert.ok(a?.assisted && a?.exposed);
      const next = write(start(key));
      write(first(next));
      assert.ok(current().answers[key].exposed);
    },
  );
}
test("Report attribution, guided practice and missing proof remain conservative. A learner-reported concern schedules one exact return", () => {
  const f = fixture("spring:idempotency", true);
  const { write, id, key, ledger, view, input, current } = f;
  write(first(id));
  write(
    report(id, "run", {
      ...work,
      mistake: "overflow",
      outcome: "Tests failed",
      ref: "PRIVATE-OUTPUT.log",
    }),
  );
  write(report(id, "follow"));
  write(op(id, "done", "finish"));
  assert.ok(current().defense?.follow?.assisted);
  assert.equal(ledger()!.events.filter((e) => e.kind === "Assisted").length, 1);
  assert.doesNotMatch(JSON.stringify(ledger()), /PRIVATE/);
  assert.match(view().debrief!.reasons, /Numeric overflow/);
  assert.match(view().debrief!.reasons, /No run reported/);
  const cards = () =>
    recommend(
      input(),
      { ...defaults, minutes: 5, context: "revision" },
      now,
      "UTC",
    ).cards.filter((c) => c.key === "defense/" + id);
  assert.equal(cards().length, 1);
  assert.equal(cards()[0].minutes, 5);
  assert.deepEqual(cards()[0].destination, {
    kind: "question",
    question: key,
    round: id,
  });
  assert.equal(activityLink(cards()[0]), "defense/" + id);
  assert.doesNotMatch(JSON.stringify(cards()), /PRIVATE/);
  const repair = { round: id, op: "repair", text: "PRIVATE correction" };
  write(repair);
  f.reject(repair);
  assert.equal(ledger()!.reminders.length, 0);
  assert.equal(cards().length, 0);
  assert.ok(ledger()!.events.some((e) => e.kind === "Revision"));
});
test("Expiry closes the window at server time without losing the final draft or inventing a submission", () => {
  const { id, write, current, reject, j, view } = fixture();
  write(first(id));
  const run = report(id);
  const base = write({ ...run, op: "draft" });
  j.events.at(-1)!.at = "2026-12-14T00:44:59.999Z";
  reject(run);
  reject({ ...run, base }, true);
  reject(op(id, "run", "finish"));
  write({ ...op(id, "run", "finish"), base });
  j.events.at(-1)!.at = now.toISOString();
  assert.equal(current().defense!.draft?.version, base);
  assert.equal(current().defense!.external!.run, undefined);
  assert.match(view().debrief!.reasons, /No implementation/);
  reject({ ...run, base });
  write({ op: "repair", round: id, text: "After deadline" });
});
test("Server disallows forged verification, unbound citations, sensitive URLs, copied stage and timer overrides", () => {
  const { id, key, write, reject } = fixture();
  for (const data of [
    { ...start(key), minutes: 0 },
    { ...start(key), minutes: 121 },
    { ...start(key), edition: 2 },
    { ...start(key), external: false },
    start("java:atomicity"),
    start("__proto__"),
    { ...first(id), work },
    { ...first(id), end: now.toISOString() },
  ])
    reject(data);
  write(first(id));
  for (const extra of [
    { verdict: "Accepted" },
    { source: "external-judge" },
    { outcome: "Verified" },
    { ref: "https://user:token@host/private" },
    { ref: "../file" },
    { ref: "x\n" },
    { mistake: "__proto__" },
    { edgeCases: ["Did not check"] },
    { citation: {} },
    {
      citation: {
        project: randomUUID(),
        stage: randomUUID(),
        artifact: randomUUID(),
        version: randomUUID(),
      },
    },
  ])
    reject(report(id, "run", { ...work, ...extra }));
  reject({ ...report(id), step: "first" });
  reject({ ...report(id), assisted: false });
});
test("Reporting a hint or early solution conserves exposure and cannot change a locked plan", () => {
  for (const mistake of ["hint", "exposure"]) {
    const { id, key, write, current } = fixture();
    write(first(id));
    write(report(id, "run", { ...work, mistake }));
    write(report(id, "follow"));
    const r = current();
    assert.ok(!r.answers[key].assisted && !r.answers[key].exposed);
    assert.ok(
      r.defense!.external!.run!.assisted && r.defense!.follow!.assisted,
    );
    assert.equal(r.defense!.follow!.exposed, mistake === "exposure");
  }
});
test("Exact artifact versions survive replacement, withdrawal and mixed v5 restore. No stale or silently downgraded pin", () => {
  const f = fixture(),
    { id, write, state, reject, add } = f;
  const { project, stage } = f.mix();
  const doc = state().studios![project].stages[0].artifacts[0];
  const { id: version, value } = doc.versions[0];
  const citation = { project, stage, artifact: doc.id, version };
  const record = { ...work, citation };
  write(first(id));
  write(report(id, "run", record));
  const change = { project, stage, key: doc.id, base: version };
  const updated = add("studio", {
    ...change,
    op: "artifact",
    value: { ...value, title: "v2" },
  });
  assert.equal(
    resolveLink(state().studios![project], citation).state,
    "Superseded",
  );
  reject(report(id, "follow", record));
  add("studio", { ...change, op: "withdraw", base: updated });
  assert.equal(
    resolveLink(state().studios![project], citation).state,
    "Removed",
  );
  reject(
    report(id, "follow", {
      ...work,
      citation: { ...citation, version: updated },
    }),
  );
  write(report(id, "follow"));
  write(op(id, "done", "finish"));
  const file = makeBackup(f.rows, "mongo");
  const feature = "external-rehearsal-v1";
  assert.ok(file.features!.includes(feature));
  assert.throws(() =>
    decodeBackup(
      { ...file, features: file.features!.filter((x) => x !== feature) },
      "mongo",
    ),
  );
  const old = makeBackup(journalFixture().rows, "mongo");
  assert.throws(() =>
    decodeBackup({ ...old, features: [...old.features!, feature] }, "mongo"),
  );
  const rows = decodeBackup(file, "mongo");
  assert.deepEqual(rows.career, [f.j]);
  assert.deepEqual(
    state().rounds[0].defense?.external?.run?.work?.citation,
    citation,
  );
});

test("Field kits · changes, reference and evidence follow the committed attempt",()=>{
 for(const stop of ["first","run","follow","done"]){
  const f=fixture("lld:requirements");
  const {id,view,write,reject}=f;
  for(const step of ["first","run","follow"]){
   assert.equal(view().prompt!==undefined,step==="follow");
   reject(op(id,step,"reveal"));
   if(step===stop)break;
   write(op(id,step,"hint"));
   assert.ok(step==="follow"?view().followHint:view().hint);
   write(step==="first"?first(id):report(id,step));
   assert.ok(!view().reference && !view().comparison && !view().alternatives);
  }
  write(op(id,stop,"finish"));
  if(stop==="done"){
    assert.ok(view().reference?.includes(readFileSync("scripts/spring-verification/src/test/java/careeros/KitApi.java","utf8")));
    assert.ok(f.current().defense?.follow?.assisted);
  }else assert.ok(!view().reference && !view().debrief && !view().alternatives);
  assert.doesNotThrow(()=>f.ledger());
  const backup=makeBackup(f.rows,"mongo");
  assert.ok(!JSON.stringify(backup).includes("class KitApi"));
  assert.deepEqual(decodeBackup(backup,"mongo").career,[f.j]);
 }
});

test("Machine coding protects each change and never grades design or external runs",()=>{
 assert.equal(Object.keys(machineBriefs).length,16);
 for(const [key,b] of Object.entries(machineBriefs)){
  const {id,view,write,reject,ledger,rows,j}=fixture(key);
  for(const step of ["first","run","follow"]){
   assert.equal(view().prompt!==undefined,step==="follow");
   reject(op(id,step,"reveal"));
   assert.ok(!view().reference && !view().comparison && !view().alternatives);
   write(step==="first"?first(id,b.miss):report(id,step,{...work,outcome:"Tests passed"}));
  }
  assert.ok(!view().reference);
  write(op(id,"done","finish"));
  assert.equal(view().reference,b.reference);
  const events=ledger()!.events;
  assert.equal(events.filter(e=>e.kind==="Learner report").length,2);
  assert.ok(events.every(e=>!["Mismatch","Independent match","Delayed match","Provider verdict"].includes(e.kind)));
  const backup=makeBackup(rows,"mongo");
  assert.ok(!JSON.stringify(backup).includes("class Solution"));
  assert.deepEqual(decodeBackup(backup,"mongo").career,[j]);
 }
});

test("System designs withhold the change, comparison and reference throughout an interrupted defense",()=>{
 assert.equal(Object.keys(architectureBriefs).length,17);
 for(const [key,b] of Object.entries(architectureBriefs)){
  const {id,view,write,reject,ledger,rows,j}=fixture(key);
  for(const step of ["first","run","follow"]){
   assert.equal(view().prompt!==undefined,step==="follow");
   reject(op(id,step,"reveal"));
   assert.ok(!view().reference && !view().alternatives && !view().comparison);
   write(step==="first"?first(id,2):report(id,step));
  }
  assert.ok(!view().reference);
  write(op(id,"done","finish"));
  assert.equal(view().reference,b.reference);
  assert.equal(view().debrief?.discussion,true);
  assert.ok(ledger()!.events.every(e=>!["Mismatch","Independent match","Delayed match","Provider verdict"].includes(e.kind)));
  const backup=makeBackup(rows,"mongo");
  assert.ok(!JSON.stringify(backup).includes(b.change));
  assert.deepEqual(decodeBackup(backup,"mongo").career,[j]);
 }
});
