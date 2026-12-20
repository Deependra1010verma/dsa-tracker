import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { replay } from "../src/api/career/domain";
import { type Journal, type Event } from "../src/api/career/contract";
import {
  availableSections,
  checkMockSources,
  mockHistory,
} from "../src/api/career/assessment";
import { transition } from "../src/api/engineering/service";
import { fields, empty, delay } from "../src/api/engineering/contract";
import { judgment } from "../src/api/engineering/judgment";
import type { Progress } from "../src/api/theory/contract";
import { makeBackup, decodeBackup, tables, type Rows } from "../src/api/backup";
import { checksum } from "../src/api/checksum";
const lab = { key: "escalate", stage: "initial", minutes: 15 };
const oa = { key: "dsa:prefix", stage: "external", minutes: 30 };
const machine = { ...oa, key: "lld:reservation" };
const setup = {
  op: "start",
  role: "Developer",
  company: "",
  edition: 1,
  sections: [lab],
};
function event(
  expected: number,
  data: Record<string, unknown>,
  ms = 0,
  action = "mock",
): Event {
  return {
    at: new Date(ms).toISOString(),
    command: { id: randomUUID(), expected, data, action },
  };
}
function journal(...events: Event[]): Journal {
  return { _id: "career@1", events };
}
const start = event(0, setup),
  id = start.command.id;
const launch = event(1, { op: "launch", id, index: 0 });
function exercise(n: number, help = false) {
  let r: Progress | null = null;
  const step = (action: string, ms: number, value?: unknown) => {
    const next = transition(
      "escalate",
      r,
      {
        operation: randomUUID(),
        stage: "initial",
        revision: r?.revision ?? null,
        action,
        value,
      },
      new Date(ms),
    );
    assert.ok(next);
    r = next;
    return next;
  };
  step("open", 0);
  const lead = { ...empty(fields), hypothesis: "Personal lead" };
  step("inspect", 10, lead);
  if (help) step("hint", 20);
  return step("submit", n, {
    ...lead,
    diagnosis: "Unverified",
    correction: "Human only",
    evidence: "E01",
    tradeoff: "Private",
    test: "Test",
    first: "2",
    second: help ? "7" : "8",
    confidence: "High",
    help: "On my own",
  });
}
test("profile rejects forged timing, unsupported cases, duplicate, oversized or empty plans and stale replay", () => {
  for (const sections of [
    [],
    [null],
    [lab, lab],
    [{ ...lab, key: "client" }],
    [{ ...lab, minutes: 30 }],
    [{ ...oa, key: "__proto__" }],
    [{ ...oa, answer: "private" }],
    [oa, machine, { ...machine, key: "spring:idempotency" }].map((x) => ({
      ...x,
      minutes: 90,
    })),
  ]) {
    assert.throws(() => replay(journal(event(0, { ...setup, sections }))));
  }
  assert.throws(() => replay(journal(start, start)));
  assert.throws(() => replay(journal(start, event(1, setup))));
  assert.throws(() =>
    replay(journal(start, event(1, { op: "launch", id, index: 1 }))),
  );
});
test("section isolation, underlying first response and evidence boundaries at 15 minutes", () => {
  const s = replay(journal(start, launch));
  assert.equal(availableSections([], new Date()).length, 24);
  const first = exercise(900000);
  const summary = mockHistory(s, [first])[0].sections[0];
  assert.equal(summary.late, false);
  assert.equal(summary.inspection, 10);
  assert.deepEqual(summary.checks, [true, true]);
  assert.doesNotMatch(
    JSON.stringify(summary),
    /Personal lead|Human only|Unverified/,
  );
  const late = mockHistory(s, [exercise(900001, true)])[0].sections[0];
  assert.ok(late.late && late.assisted);
  assert.deepEqual(late.checks, [true, false]);
  assert.deepEqual(late.repairs, [judgment.escalate.initial.repair[1]]);
  assert.throws(() => checkMockSources(s, [first], launch));
  const closed = replay(
    journal(start, launch, event(2, { op: "close", id }, 200)),
  );
  assert.equal(mockHistory(closed, [first])[0].sections[0].completed, "");
});
test("changed case enters the builder exactly at the due instant", () => {
  const row = exercise(30);
  const scheduled = transition(
    "escalate",
    row,
    {
      operation: randomUUID(),
      stage: "initial",
      revision: row.revision,
      action: "schedule",
    },
    new Date(30),
  )!;
  const option = (n: number) =>
    availableSections([scheduled], new Date(n)).find(
      (x) => x.key === "escalate",
    )!;
  assert.equal(option(29 + delay).available, undefined);
  assert.equal(option(30 + delay).available, "return");
  assert.equal(option(30 + delay).topic, "hld:observability");
});
test("successive source launches require submission and future private prompts stay unopened", () => {
  const first = event(0, { ...setup, sections: [lab, oa, machine] });
  const open = (index: number) =>
    event(
      index + 1,
      { op: "launch", id: first.command.id, index },
      index * 100,
    );
  const one = open(0),
    two = open(1),
    three = open(2);
  const s = replay(journal(first, one));
  assert.equal(s.rounds.length, 0);
  const next = replay(journal(first, one, two));
  assert.throws(() => checkMockSources(next, [], two));
  checkMockSources(next, [exercise(50)], two);
  assert.equal(next.rounds.length, 1);
  assert.equal(next.rounds[0].id, two.command.id);
  assert.throws(() => replay(journal(first, one, two, three)));
  const finish = event(
    3,
    { op: "finish", round: two.command.id, step: "first", base: "" },
    200,
    "defense",
  );
  const last = replay(
    journal(first, one, two, finish, event(4, three.command.data, 201)),
  );
  assert.equal(last.rounds.length, 2);
  assert.equal(last.rounds[1].config.Mode, "Machine coding");
  assert.match(
    mockHistory(last, [exercise(50)])[0].sections[1].notes,
    /Unassessed/,
  );
});
test("observed facts use request denominator, missing-bin reset, additive effort and candidate-specific gates", () => {
  assert.deepEqual(judgment.escalate.initial.expected, [2, (100 * 16) / 200]);
  assert.deepEqual(judgment.escalate.return.expected, [
    1,
    [1, null, 1, 0].reduce<number>(
      (n, x) => (x !== null && x < 2 ? n + 1 : 0),
      0,
    ),
  ]);
  assert.deepEqual(judgment.align.initial.expected, [2, 8 - 3 - 4]);
  assert.ok(3 + 6 > 8);
  const recorded = ["B integration", "B peer", "C unit", "C author"];
  assert.deepEqual(judgment.align.return.expected, [
    3,
    ["C integration", "C peer"].filter((k) => !recorded.includes(k)).length,
  ]);
});
test("v5 preserves ordered launches and refuses stripped feature markers", () => {
  const rows = Object.fromEntries(
    tables.filter(t => t !== "positions" && t !== "practice").map((t) => [
      t,
      t === "career"
        ? [journal(start, launch)]
        : t === "theory"
          ? [exercise(100)]
          : [],
    ]),
  ) as unknown as Rows;
  const file = makeBackup(rows, "memory");
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  const { checksum: _, ...rest } = structuredClone(file);
  rest.features = rest.features!.filter((f) => f !== "company-mock-v1");
  assert.throws(
    () => decodeBackup({ ...rest, checksum: checksum(rest) }, "memory"),
    /marker/,
  );
});

test("launch after a recorded prior exposure remains practice, including abandoned external rounds", () => {
  const first = event(0, { ...setup, sections: [machine] });
  const a = event(1, { op: "launch", id: first.command.id, index: 0 });
  const stop = event(2, { op: "close", id: first.command.id }, 2);
  const again = event(3, first.command.data, 3);
  const b = event(4, { ...a.command.data, id: again.command.id }, 4);
  const s = replay(journal(first, a, stop, again, b));
  const part = mockHistory(s, [])[1].sections[0];
  assert.equal(part.exposed, true);
  assert.deepEqual(s.rounds[1].prior, [machine.key]);
  assert.equal(part.completed, "");
  assert.equal(s.rounds[1].start, b.at);
});
test("cross-collection resume requires an in-window first submission before advancing", () => {
  const a = event(0, { ...setup, sections: [lab, oa] });
  const begin = event(1, { op: "launch", id: a.command.id, index: 0 });
  const next = event(2, { ...begin.command.data, index: 1 }, 99);
  const j = journal(a, begin, next);
  assert.throws(() => checkMockSources(replay(j), [exercise(100)], next));
  const rows = Object.fromEntries(
    tables.filter(t => t !== "positions" && t !== "practice").map((t) => [
      t,
      t === "career" ? [j] : t === "theory" ? [exercise(80)] : [],
    ]),
  ) as unknown as Rows;
  const file = makeBackup(rows, "memory");
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  rows.theory = [];
  assert.throws(
    () => decodeBackup(makeBackup(rows, "memory"), "memory"),
    /session evidence/,
  );
});
