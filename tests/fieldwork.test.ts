import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { clients } from "../src/api/career/clients";
import { activeDelivery, fieldView } from "../src/api/career/engagement";
import { replay } from "../src/api/career/domain";
import type { Journal } from "../src/api/career/contract";
function session(client: string) {
  const j: Journal = { _id: "career@1", events: [] };
  const start = Date.parse("2026-01-02T00:00Z");
  function submit(step: number, task: string, data: Record<string, unknown> = {}, offset = 0) {
    const event = {
      at: new Date(start + offset).toISOString(),
      command: {
        action: "studio",
        expected: j.events.length,
        id: randomUUID(),
        data: { op: "engage", edition: 1, client, task, step, ...data },
      },
    };
    const next = replay({ ...j, events: [...j.events, event] });
    j.events.push(event);
    return next;
  }
  return { submit, j, start };
}
const note = {
  answer: "Record a customer decision with an explicit assumption.",
};
test("field edition 1 gates each case, alternative interview order and week boundary", () => {
  assert.equal(Object.keys(clients).length, 11);
  for (const [id, c] of Object.entries(clients))
    for (const path of [
      [0, 1],
      [5, 3],
    ]) {
      const { submit, j, start } = session(id);
      const before = submit(0, "start", { minutes: 0, guided: false });
      assert.equal(JSON.stringify(fieldView(before, {}, start)).includes(c.data), false);
      submit(0, "ask", { probe: path[0] });
      assert.throws(() => submit(0, "ask", { probe: path[0] }));
      assert.throws(() => submit(0, "commit", note));
      submit(0, "ask", { probe: path[1] });
      for (let n = 1; n <= 8; n++) {
        const s = submit(
          n - 1,
          "commit",
          id === "dispatch" && n === 8
            ? { ...note, release: randomUUID() }
            : n === 4 && c.labs
              ? { ...note, choice: path[0] % 3 }
              : note,
        );
        const row = fieldView(s, {}, start).find((x) => x.id === id)!;
        assert.equal(row.change, n >= 5 ? c.change : undefined);
        assert.equal(row.comparison, n >= 6 ? c.check : undefined);
        assert.equal(row.trace, n >= 4 ? c.trace : undefined);
        assert.equal(row.transfer, undefined);
        assert.ok(row.evidence.every((x) => !x.passed));
        assert.equal(activeDelivery(s, start), n < 8 ? id : undefined);
      }
      const week = 7 * 86400000;
      assert.throws(() => submit(8, "commit", note, week - 1));
      const state = replay(j);
      assert.equal(activeDelivery(state, start + week), id);
      assert.equal(
        fieldView(state, {}, start + week).find((x) => x.id === id)!.transfer,
        c.transfer,
      );
      const end = submit(8, "commit", note, week);
      assert.equal(activeDelivery(end, start + week), undefined);
      assert.equal(end.engagements![id].notes.length, 9);
      assert.equal(end.rounds.length, 0);
      assert.throws(() => submit(9, "commit", note, week));
    }
});
test("server clock, stale step and untrusted evidence cannot override original work", () => {
  const { submit, j } = session("inventory");
  submit(0, "start", { minutes: 15, guided: true });
  submit(0, "draft", note, 899999);
  assert.throws(() => submit(0, "ask", { probe: 0 }, 900000));
  assert.throws(() => submit(0, "extend", {}, 899999));
  const s = submit(0, "extend", {}, 900000);
  assert.equal(s.engagements!.inventory.draft, note.answer);
  assert.throws(() => submit(0, "draft", { ...note, independent: true }, 900001));
  assert.throws(() => submit(1, "commit", note, 900001));
  j.events[1].command.expected = 0;
  assert.throws(() => replay(j));
  assert.throws(() => session("__proto__").submit(0, "start", { minutes: 0, guided: false }));
});

test("a short session ends at the selected milestone and Tutor only reserves opted-in time", async () => {
  const { recommend } = await import("../src/api/tutor/engine");
  const { defaults } = await import("../src/api/tutor/contract");
  const { submit, start } = session("inventory");
  submit(0, "start", { minutes: 15, guided: false });
  submit(0, "ask", { probe: 1 });
  submit(0, "ask", { probe: 2 });
  const s = submit(0, "commit", note, 890000);
  assert.equal(s.engagements!.inventory.end, "");
  const input = {
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
    career: s,
  };
  const now = new Date(start + 920000);
  const card = recommend(
    input,
    { ...defaults, minutes: 15, context: "projects" },
    now,
    "UTC",
  ).cards.find((x) => x.key === "project/fde/inventory");
  assert.deepEqual(card?.destination, {
    kind: "project",
    project: "fde",
    stage: "inventory",
  });
  assert.equal(
    recommend(input, defaults, now, "UTC").cards.some((x) => x.key === card!.key),
    false,
  );
  assert.ok(submit(1, "commit", note, 960000));
});
test("mapping branches lock before showing counterexamples", () => {
  for (const id of ["inventory", "receipts", "operations"]) {
    const outcomes = new Set();
    for (const choice of [0, 1, 2]) {
      const { submit, start } = session(id);
      submit(0, "start", { minutes: 0, guided: false });
      submit(0, "ask", { probe: 3 });
      submit(0, "ask", { probe: 0 });
      submit(0, "commit", note);
      submit(1, "commit", note);
      submit(2, "commit", note);
      const view = (s: ReturnType<typeof replay>) =>
        fieldView(s, {}, start).find((x) => x.id === id)!.decision!;
      assert.throws(() => submit(3, "commit", { ...note, choice: 3 }));
      assert.equal(view(submit(3, "draft", { ...note, choice })).outcome, undefined);
      const check = view(submit(3, "commit", { ...note, choice }));
      assert.ok(check.outcome);
      outcomes.add(check.outcome);
      assert.equal(check.comparison, undefined);
      assert.throws(() => submit(3, "commit", { ...note, choice: 1 }));
      assert.ok(view(submit(4, "commit", note)).comparison);
    }
    assert.equal(outcomes.size, 3);
  }
});

test("coverage retains existing contract, question and topic identities", async () => {
  const { readFileSync } = await import("node:fs");
  const { allPilots } = await import("../src/api/execution/contract");
  const { tasks } = await import("../src/api/postgres/contract");
  const { allLabs } = await import("../src/api/engineering/contract");
  const map = JSON.parse(
    readFileSync(new URL("../docs/fde-coverage.json", import.meta.url), "utf8"),
  );
  assert.equal(map.engagements.length, 11);
  assert.equal(map.newRuntimeContracts, 2);
  assert.ok(allPilots.length + tasks.length >= map.baseline.contracts + map.newRuntimeContracts);
  for (const id of ["ui-intake", "ui-routing"]) assert.ok(allPilots.some(([key]) => key === id));
  for (const item of map.engagements) {
    const c = clients[item.id];
    assert.equal(item.title, c.title);
    assert.ok(allLabs.some((x) => item.engineering === "#engineering/" + x));
    assert.deepEqual(
      item.contracts.map((x: { id: string }) => x.id),
      c.labs ? [...c.labs, c.sql] : [],
    );
    for (const row of item.contracts) {
      const lab = allPilots.find((t) => t[0] === row.id);
      const db = tasks.find((t) => t.id === row.id);
      assert.equal(row.topic, lab?.[1] ?? db?.topic);
      assert.equal(row.question, lab?.[2] ?? db?.question);
    }
  }
});

test("blind contract has no solution, assisted mode or change in the first brief", async () => {
  const { assignment } = await import("../src/api/browser/assessment");
  const base = assignment("ui-intake");
  assert.deepEqual(base.reference, {});
  assert.deepEqual(base.hints, []);
  assert.doesNotMatch(base.brief, /rapid|standard|queue/i);
  assert.match(assignment("ui-routing").brief, /queue/);
  const { validSource } = await import("../src/api/execution/contract");
  assert.ok(validSource(base.starter, true));
  assert.throws(() => session("dispatch").submit(0, "start", { minutes: 0, guided: true }));
});

test("assertion coverage distinguishes broken plans, weak plans and live defects", async () => {
  const { evaluateChecks } = await import("../src/api/browser/assessment");
  const facts = { anonymous: 401, events: 1, compatible: true };
  assert.match(evaluateChecks("null", facts), /Expected/);
  assert.match(evaluateChecks("not JSON", facts), /Invalid/);
  assert.match(evaluateChecks('{"events":2}', facts), /rejected/);
  assert.match(
    evaluateChecks('{"events":1}', facts, { anonymous: 200, events: 2 }),
    /1\/2.*missing/,
  );
  assert.match(
    evaluateChecks(JSON.stringify(facts), facts, { anonymous: 200, events: 2 }),
    /2\/2.*3\/3.*complete/,
  );
  assert.doesNotMatch(evaluateChecks(JSON.stringify(facts), facts, { anonymous: 401 }), /complete/);
});
