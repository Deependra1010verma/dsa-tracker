import {judgment} from "../src/api/engineering/judgment";

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { validProgress, type Progress } from "../src/api/theory/contract";
import {
  fields,
  empty,
  delay,
  investigationIds,
} from "../src/api/engineering/contract";
import { eventId } from "../src/api/engineering/dossier";
import { investigations as original } from "../src/api/engineering/investigations";
import { backend } from "../src/api/engineering/backend";
import { operations } from "../src/api/engineering/operations";
import { assessedSkill } from "../src/api/engineering/cases";
import { workCases } from "../src/api/engineering/work";
const investigations = { ...judgment, ...original, ...backend, ...operations, ...workCases };
import {
  transition,
  view,
  inventory,
  score,
} from "../src/api/engineering/service";
import { indexEvidence } from "../src/api/knowledge/evidence";
import { defaults } from "../src/api/tutor/contract";
import { practicalCards } from "../src/api/engineering/projection";
import { makeBackup, decodeBackup, tables, type Rows } from "../src/api/backup";
import { checksum } from "../src/api/checksum";
const start = new Date("2026-12-15T04:00:00Z");
const now = (n: number) => new Date(+start + n);
const lead = { ...empty(fields), hypothesis: "Competing observations" };
const answer = {
  ...lead,
  hypothesis: "Revised",
  diagnosis: "Unverified personal reasoning",
  correction: "Check",
  tradeoff: "Alternative",
  evidence: "E05",
  test: "Regression",
  first: "2",
  second: "0",
  confidence: "High",
  help: "On my own",
};
function cmd(row: Progress | null, action: string, value?: unknown) {
  return {
    operation: randomUUID(),
    stage: "initial",
    revision: row?.revision ?? null,
    action,
    ...(value === undefined ? {} : { value }),
  };
}
const opened = transition("decode", null, cmd(null, "open"), start)!;
const seen = transition(
  "decode",
  opened,
  cmd(opened, "inspect", lead),
  now(30),
)!;
const input = (row: Progress) => ({
  problems: [],
  theory: [row],
  java: [],
  interviews: [],
  preferences: null,
});
test("all investigation packets have valid source navigation, ordered observations and private repairs", () => {
  const list = JSON.stringify(inventory([]));
  for (const id of investigationIds)
    for (const stage of ["initial", "return"] as const) {
      const q = investigations[id][stage],
        b = q.board;
      for (const text of [
        q.trace,
        q.hint,
        q.explanation,
        q.verify,
        b.coverage,
        ...b.claims,
        ...q.repair,
      ])
        assert.ok(!list.includes(text));
      assert.equal(new Set(b.claims).size, 3);
      assert.ok(
        b.events.some((e) => e[2] === b.focus) &&
          b.events.some((e) => e[2] !== b.focus),
      );
      assert.ok(b.events.every(([t], i) => i === 0 || t >= b.events[i - 1][0]));
      if ("chain" in b) {
        assert.equal(b.chain.request, b.focus);
        for (const cause of b.chain.causes)
          for (const [file, line] of cause.frames) {
            const source = b.files.find((f) => f.file === file)!;
            assert.ok(source.lines[line - source.first]?.trim());
          }
      }
      const refs = new Set(b.events.map((_, i) => eventId(i)));
      for (const key of q.explanation.match(/\bE\d{2}\b/g) ?? [])
        assert.ok(refs.has(key), key);
    }
});
test("correlation, skipped items and boundary timing match the independently specified observations", () => {
  const [one, two] = [
    investigations.decode.initial.board.events,
    investigations.decode.return.board.events,
  ];
  assert.equal(
    one.filter((e) => e[2] === "R17" && e[4].startsWith("INSERT")).length,
    0,
  );
  assert.equal(
    one.filter((e) => e[2] === "R16" && e[4].startsWith("INSERT")).length,
    1,
  );
  assert.deepEqual(
    [...new Set(two.filter((e) => e[4] === "label skipped").map((e) => e[2]))],
    ["T22", "T23"],
  );
  const find = (stage: "initial" | "return", keyword: string) => {
    const b = investigations.signal[stage].board;
    return b.events.find(
      (e) => e[2] === b.focus && e[4].startsWith(keyword),
    )![0];
  };
  assert.equal(find("initial", "deadline") - find("initial", "dispatch"), 120);
  const wait = find("return", "worker") - find("return", "enqueued"),
    sql = find("return", "lookup ends") - find("return", "lookup begins"),
    total = find("return", "reply") - find("return", "dispatch");
  assert.deepEqual([wait, sql, total], [95, 6, 110]);
  assert.ok(total - wait < 100 && total - sql > 100);
  // A timeout is compatible with either outcome.
  const runs = [
    { commit: null, reply: Infinity },
    { commit: 55, reply: Infinity },
  ];
  assert.deepEqual(
    runs.map((r) => r.reply > 120),
    [true, true],
  );
  assert.deepEqual(
    runs.map((r) => Number(r.commit !== null)),
    [0, 1],
  );
});
test("inspection cannot smuggle an answer, revising a theory retains the first lead and only a checked response releases the key", () => {
  assert.equal(
    view("decode", opened, start, "initial")!.task!.board,
    undefined,
  );
  assert.equal(
    transition("decode", opened, cmd(opened, "inspect", answer), now(10)),
    null,
  );
  assert.equal(
    transition("decode", seen, cmd(seen, "inspect", lead), now(50)),
    null,
  );
  const draft = transition(
    "decode",
    seen,
    cmd(seen, "draft", answer),
    now(100),
  )!;
  const before = JSON.stringify(view("decode", draft, now(100), "initial"));
  for (const secret of [
    investigations.decode.initial.hint,
    investigations.decode.initial.explanation,
    ...investigations.decode.initial.repair,
    investigations.decode.return.title,
  ])
    assert.ok(!before.includes(secret));
  const command = cmd(draft, "submit", answer);
  const row = transition("decode", draft, command, now(700))!;
  assert.equal(row.lab?.initial.lead, lead.hypothesis);
  assert.deepEqual(row.lab?.initial.answer, answer);
  assert.equal(transition("decode", row, command, now(900)), row);
  assert.equal(
    transition(
      "decode",
      row,
      { ...command, value: { ...answer, first: "3" } },
      now(900),
    ),
    null,
  );
  for (const first of ["0", "4", "02", "-1"])
    assert.equal(
      transition(
        "decode",
        draft,
        cmd(draft, "submit", { ...answer, first }),
        now(700),
      ),
      null,
    );
  assert.ok(
    !JSON.stringify([...indexEvidence(input(row), now(800))]).includes(
      answer.diagnosis,
    ),
  );
});
test("server clock pins the exact cutoff through reload and a late match stays practice", () => {
  const end = 900000;
  assert.equal(
    view("decode", seen, now(800000), "initial")!.clock!.deadline,
    +now(end),
  );
  for (const elapsed of [end - 1, end, end + 1]) {
    const row = transition(
      "decode",
      seen,
      cmd(seen, "submit", answer),
      now(elapsed),
    )!;
    assert.equal(score("decode", row.lab!, "initial")!.overtime, elapsed > end);
    const history = indexEvidence(input(row), now(end + 500)).get(
      "java:exceptions",
    )!.events;
    assert.equal(
      history.some((e) => e.kind === "Independent match"),
      elapsed <= end,
    );
    if (elapsed > end)
      assert.ok(
        history.some(
          (e) => e.kind === "Practice" && e.label.includes("over time"),
        ),
      );
  }
});
test("missed claim and timeline lead to separate repair lenses, scheduled work stays within budget", () => {
  for (const [first, second, expected] of [
    ["2", "1", 1],
    ["3", "0", 0],
    ["3", "1", 2],
  ] as const) {
    const row = transition(
      "decode",
      seen,
      cmd(seen, "submit", { ...answer, first, second }),
      now(50),
    )!;
    const repair = view("decode", row, now(70), "initial")!.review!.repair!;
    assert.equal(repair.length, expected === 2 ? 2 : 1);
    assert.equal(
      repair[0].step,
      investigations.decode.initial.repair[expected === 1 ? 1 : 0],
    );
    const scheduled = transition("decode", row, cmd(row, "schedule"), now(80))!;
    const due = now(50 + delay);
    assert.equal(
      view("decode", scheduled, now(49 + delay), "return"),
      undefined,
    );
    const cards = practicalCards(
      input(scheduled),
      { ...defaults, minutes: 15 },
      due,
    );
    assert.equal(
      cards.filter(
        (c) => c.category === "due" && c.key === "engineering/decode/return",
      ).length,
      1,
    );
    assert.ok(
      !practicalCards(input(scheduled), { ...defaults, minutes: 5 }, due).some(
        (c) => c.key === "engineering/decode/return",
      ),
    );
  }
});
test("v5 refuses stripped investigation markers, cross-edition lead copies, invalid times and oversized evidence", () => {
  const row = transition(
    "decode",
    seen,
    cmd(seen, "submit", answer),
    now(100),
  )!;
  const rows = Object.fromEntries(
    tables
      .filter((t) => t !== "career" && t !== "positions" && t !== "practice")
      .map((t) => [t, t === "theory" ? [row] : []]),
  ) as unknown as Rows;
  const file = makeBackup(rows, "memory");
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  const { checksum: _old, ...rest } = structuredClone(file);
  rest.features = rest.features!.filter((x) => x !== "investigation-v1");
  assert.throws(
    () => decodeBackup({ ...rest, checksum: checksum(rest) }, "memory"),
    /marker/,
  );
  assert.equal(validProgress({ ...row, _id: "engineering.merge@1" }), false);
  const bad = structuredClone(row);
  bad.lab!.initial.submitted = now(-1).toISOString();
  assert.equal(validProgress(bad), false);
  assert.equal(
    transition(
      "decode",
      seen,
      cmd(seen, "submit", { ...answer, evidence: "x".repeat(1401) }),
      now(100),
    ),
    null,
  );
});

test("backend evidence separates fixed measurements, simulation and review-only comparisons", () => {
  for (const id of Object.keys(backend) as (keyof typeof backend)[]) {
    const record = transition(id, null, cmd(null, "open"), start)!;
    const inspected = transition(
      id,
      record,
      cmd(record, "inspect", lead),
      now(1),
    )!;
    const task = view(id, inspected, now(2), "initial")!.task!;
    assert.ok(task.board?.provenance);
    assert.ok(!JSON.stringify(task).includes(backend[id].initial.model.name));
    assert.ok(
      !JSON.stringify(task).includes(backend[id].return.board.coverage),
    );
    assert.equal(task.hint, undefined);
  }
  const tickets = [8, 8, 5],
    costs = [tickets[0], ...tickets];
  assert.equal(
    costs.reduce((x, y) => x + y),
    29,
  );
  assert.equal(
    tickets.reduce((x, y) => x + y),
    backend.grain.initial.expected[1],
  );
  assert.equal(backend.grain.return.expected[1], 50000 - 1);
  for (const [events, phase, answer] of [
    [backend.checkout.initial.board.events, "pool", 80],
    [backend.transport.return.board.events, "tcp", 200],
  ] as const) {
    const rows = events.filter((e) => e[2] === events[0][2] && e[3] === phase);
    assert.equal(rows.length, 2);
    assert.equal(rows[1][0] - rows[0][0], answer);
  }
});

test("work packets keep files, contracts and alternate fixes scoped to the correct release stage", () => {
  for (const id of Object.keys(workCases) as (keyof typeof workCases)[]) {
    const c = workCases[id];
    const open = transition(id, null, cmd(null, "open"), start)!;
    const before = view(id, open, start, "initial")!;
    assert.equal(before.task?.board, undefined);
    assert.match(before.task!.code, /Acceptance criteria/);
    const current = transition(id, open, cmd(open, "inspect", lead), now(1))!;
    const exposed = view(id, current, now(2), "initial")!;
    const text = JSON.stringify(exposed);
    for (const f of [c.initial, c.return]) {
      assert.ok(f.board.files.length >= 2);
      assert.equal(
        new Set(f.board.files.map((x) => x.file)).size,
        f.board.files.length,
      );
    }
    for (const secret of [
      c.return.brief,
      c.return.code,
      c.initial.hint,
      c.initial.explanation,
      c.initial.alternative,
      c.initial.model.name,
      ...c.initial.repair,
    ])
      assert.ok(!text.includes(secret));
    assert.deepEqual(exposed.task!.board, c.initial.board);
    const saved = transition(
      id,
      current,
      cmd(current, "submit", { ...answer, first: "1", second: "99999" }),
      now(3),
    )!;
    assert.ok(view(id, saved, now(3), "initial")!.review!.repair!.length);
    const due = transition(id, saved, cmd(saved, "schedule"), now(4))!;
    const topic = assessedSkill(id, "return");
    const cards = practicalCards(
      input(due),
      { ...defaults, minutes: 15 },
      now(3 + delay),
    );
    assert.deepEqual(
      cards
        .filter((card) => card.key === "engineering/" + id + "/return")
        .map((card) => card.knowledge),
      [topic],
    );
  }
});
