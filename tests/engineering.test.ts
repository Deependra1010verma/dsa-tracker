import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { cases, assessedSkill, compare } from "../src/api/engineering/cases";
import {
  delay,
  empty,
  journalFields,
  fields,
  allLabs as labs,
  type Lab,
  type Stage,
} from "../src/api/engineering/contract";
import {
  transition,
  score,
  view,
  inventory,
} from "../src/api/engineering/service";
import {
  validProgress,
  validWrite,
  type Progress,
} from "../src/api/theory/contract";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { mapView } from "../src/api/knowledge/map";
import { nodes } from "../src/api/knowledge/catalog";
import { defaults, fillPlan } from "../src/api/tutor/contract";
import { recommend } from "../src/api/tutor/engine";
import { activityMatches } from "../src/api/tutor/activity";
import { changeSession } from "../src/api/tutor/session";
const now = new Date("2026-12-14T05:30:00Z"),
  later = new Date(+now + delay),
  zone = "Asia/Kolkata";
const prediction = {
  escalate:[[2,8],[1,2]],align:[[2,1],[3,2]],
  tracework:[[2,960],[1,1]],
  patchwork:[[3,2500],[2,2]],
  reviewwork:[[1,2],[3,1]],
  testwork:[[2,0],[1,2]],
  evolve:[[3,3],[2,1]],
  integrate:[[1,1],[2,10]],
  ticket:[[3,2],[1,2]],
  progress:[[1,2],[3,2]],
  runtime:[[2,49152],[1,820]],
  tail:[[3,360],[2,20]],
  freshness:[[1,7],[2,35]],
  cascade:[[2,18],[3,1]],
  canary:[[2,70],[1,1]],
  delivery:[[3,0],[2,21]],
  boundary:[[2,0],[3,10]],
  wiring:[[1,2],[3,8]],
  grain:[[2,21],[1,49999]],
  fetching:[[2,13],[3,0]],
  transport:[[2,0],[1,200]],
  checkout:[[3,80],[2,1]],
  decode:[[2,0],[3,2]],signal:[[3,120],[1,95]],
  dock: [
    [2, 1],
    [0, 2],
  ],
  rollout: [
    [3, 1],
    [2, 0],
  ],
  relay: [
    [3, 1],
    [5, 6],
  ],
  surge: [
    [120, 40],
    [2, 14],
  ],
  client: [
    [2, 1],
    [42, 43],
  ],
  counter: [
    [1, 2],
    [2, 1],
  ],
  rollback: [
    [2, 3],
    [0, 1],
  ],
  replay: [
    [1, 2],
    [2, 1],
  ],
  access: [
    [404, 2],
    [7, 3],
  ],
  report: [
    [101, 13],
    [0, 3],
  ],
  merge: [
    [576, 48],
    [1, 0],
  ],
};
function answer(id: Lab, stage: Stage = "initial") {
  const [first, second] = prediction[id][stage === "initial" ? 0 : 1];
  return {
    hypothesis: "initial",
    diagnosis: "sensitive diagnosis",
    evidence: "record A",
    correction: "alternative approach",
    tradeoff: "cost",
    test: "assert a public result",
    confidence: "Low",
    help: "On my own",
    first: String(first),
    second: String(second),
  };
}
function op(
  row: Progress | null,
  action: string,
  value?: unknown,
  stage: Stage = "initial",
) {
  return {
    revision: row?.revision ?? null,
    stage,
    operation: randomUUID(),
    action,
    ...(value === undefined ? {} : { value }),
  };
}
function save(
  id: Lab,
  row: Progress | null,
  action: string,
  value?: unknown,
  stage: Stage = "initial",
  date = now,
) {
  const out = transition(id, row, op(row, action, value, stage), date);
  assert.ok(out, action);
  assert.ok(validProgress(out));
  return out;
}
const inspect = (id: Lab) => save(id, save(id, null, "open"), "inspect");
function data(...theory: Progress[]) {
  return { theory, java: [], problems: [], interviews: [], preferences: null };
}
function detail(row: Progress, skill: string, date = now) {
  return mapView(data(row), [], date, zone, { id: skill })!.detail!;
}
for (const id of labs) {
  const c = cases[id];
  test(id + " • staged disclosure and independent fixture predictions", () => {
    for (const k of [c.skill, ...c.requires]) assert.ok(nodes.has(k), k);
    const list = JSON.stringify(inventory([]));
    for (const item of [c.initial, c.return]) {
      for (const text of [
        item.hint,
        item.explanation,
        item.code,
        item.trace,
        item.verify,
        item.alternative,
      ])
        assert.ok(!list.includes(text));
    }
    assert.equal(view(id, null, now, "return"), undefined);
    assert.equal(view(id, null, now, "initial")!.task, undefined);
    const opened = save(id, null, "open");
    assert.equal(view(id, opened, now, "initial")!.task?.trace, undefined);
    assert.equal(
      transition(id, opened, op(opened, "submit", answer(id)), now),
      null,
    );
    const draft = save(id, opened, "draft", {
      ...empty(fields),
      hypothesis: "trace",
    });
    const evidence = save(id, draft, "inspect");
    const v = view(id, evidence, now, "initial")!;
    assert.equal(v.entry?.answer?.hypothesis, "trace");
    assert.ok(v.task?.trace);
    assert.equal(v.review, undefined);
    assert.equal(v.task.hint, undefined);
    assert.equal(v.external, undefined);
    const first = save(id, evidence, "submit", answer(id));
    assert.equal(score(id, first.lab!, "initial")?.matched, true);
    const reviewed = view(id, first, now, "initial")!;
    assert.ok(reviewed.review?.alternative);
    assert.ok(reviewed.external?.starter);
    assert.ok(!JSON.stringify(reviewed).includes(c.return.title));
    assert.equal(detail(first, c.skill).state, "Independent match");
    assert.equal(detail(first, c.requires[0]).count, 0);
    assert.ok(
      !JSON.stringify(detail(first, c.skill)).includes("sensitive diagnosis"),
    );
  });
  test(
    id + " • wrong prediction, immutable review and distinct delayed return",
    () => {
      const row = inspect(id),
        cmd = op(row, "submit", { ...answer(id), first: c.initial.board ? (prediction[id][0][0]===1?"2":"1"):"99999" });
      const miss = transition(id, row, cmd, now)!;
      assert.equal(transition(id, miss, cmd, now), miss);
      assert.equal(
        transition(id, miss, { ...cmd, value: answer(id) }, now),
        null,
      );
      for (const action of ["draft", "submit", "open", "inspect", "hint"])
        assert.equal(
          transition(id, miss, op(miss, action, answer(id)), now),
          null,
        );
      assert.equal(detail(miss, c.skill).state, "Check missed");
      const scheduled = save(id, miss, "schedule");
      assert.equal(
        transition(id, scheduled, op(scheduled, "schedule"), now),
        null,
      );
      assert.equal(
        detail(scheduled, assessedSkill(id, "return"), later).scheduled,
        1,
      );
      assert.equal(
        view(id, scheduled, new Date(+later - 1), "return"),
        undefined,
      );
      assert.equal(
        transition(
          id,
          scheduled,
          op(scheduled, "open", undefined, "return"),
          new Date(+later - 1),
        ),
        null,
      );
      const next = save(id, scheduled, "open", undefined, "return", later);
      const inspect2 = save(id, next, "inspect", undefined, "return", later);
      const v = view(id, inspect2, later, "return")!;
      assert.notEqual(v.task?.code, c.initial.code);
      assert.equal(v.review, undefined);
      const done = save(
        id,
        inspect2,
        "submit",
        answer(id, "return"),
        "return",
        later,
      );
      assert.deepEqual(done.lab?.initial, miss.lab?.initial);
      const target = assessedSkill(id, "return");
      const map = detail(done, target, later);
      assert.equal(map.scheduled, 0);
      assert.equal(map.state, "Delayed match");
      assert.ok(
        detail(done, c.skill, later).events.some((e) => e.kind === "Mismatch"),
      );
      if (target !== c.skill)
        assert.equal(detail(done, c.skill, later).state, "Check missed");
      for (const second of [false, true]) {
        const experiment = compare(id, second);
        assert.ok(experiment.values.length >= 2);
        assert.ok(experiment.values.some(([, left, right]) => left !== right));
      }
    },
  );
  test(
    id +
      " • requested guidance and outside help cannot earn an independent result",
    () => {
      const inspected = inspect(id);
      const helped = save(id, inspected, "hint");
      assert.ok(view(id, helped, now, "initial")!.task!.hint);
      for (const r of [
        save(id, helped, "submit", answer(id)),
        save(id, inspected, "submit", { ...answer(id), help: "With help" }),
      ]) {
        assert.equal(detail(r, c.skill).state, "Assisted practice");
        assert.equal(score(id, r.lab!, "initial")!.assisted, true);
      }
    },
  );
}
test("untrusted writes cannot replace hints, forge exposure or bypass the complete response", () => {
  const id = "replay",
    r = inspect(id);
  for (const key of fields)
    assert.equal(
      transition(id, r, op(r, "submit", { ...answer(id), [key]: "" }), now),
      null,
      key,
    );
  for (const bad of [
    { hint: false },
    { matched: true },
    { submitted: now.toISOString() },
    { first: "1e0" },
    { second: "-1" },
    { help: "unknown" },
    { diagnosis: "x".repeat(1401) },
  ])
    assert.equal(
      transition(id, r, op(r, "submit", { ...answer(id), ...bad }), now),
      null,
    );
  assert.equal(
    validWrite(r._id, {
      expected: r.revision,
      operation: randomUUID(),
      change: { revealRecall: true },
    }),
    false,
  );
  assert.equal(transition("access", r, op(r, "hint"), now), null);
});
test("self-reported work stays private, separate from independent checks, and restores exactly", () => {
  const id = "access",
    skill = cases[id].skill;
  const r = save(id, inspect(id), "submit", { ...answer(id), first: "403" });
  const note = {
    ...empty(journalFields),
    repo: "https://example.invalid/private",
    results: "I saw a passing test",
    interview: "private rehearsal",
  };
  for (const url of [
    "http://example.invalid",
    "https://example.invalid?secret=1",
    "https://a:b@example.invalid",
    "file:///tmp/private",
  ])
    assert.equal(
      transition(id, r, op(r, "journal", { ...note, repo: url }), now),
      null,
    );
  const done = save(id, save(id, r, "journal", note), "schedule");
  const d = detail(done, skill);
  assert.equal(d.state, "Check missed");
  assert.ok(d.events.some((e) => e.kind === "Learner report"));
  assert.ok(!JSON.stringify(d).includes("private rehearsal"));
  const rows: Rows = {
    tutor: [],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    theory: [done],
  };
  const copy = makeBackup(rows, "memory");
  assert.ok(copy.features?.includes("engineering-lab-v1"));
  assert.deepEqual(decodeBackup(copy, "memory"), rows);
  assert.throws(() =>
    decodeBackup(
      {
        ...copy,
        features: copy.features?.filter((x) => x !== "engineering-lab-v1"),
      },
      "memory",
    ),
  );
  for (const bad of [
    { due: now.toISOString() },
    { initial: { ...done.lab!.initial, exposed: undefined } },
    { return: { opened: now.toISOString() } },
    { grade: 100 },
  ]) {
    const wrong = { ...done, lab: { ...done.lab, ...bad } };
    assert.equal(validProgress(wrong), false);
    assert.throws(() => makeBackup({ ...rows, theory: [wrong] }, "memory"));
  }
});
test("Tutor respects five-minute triage, unfinished work, matching activity and one scheduled follow-up", () => {
  const id = "report",
    r = inspect(id);
  const settings = { ...defaults, context: "engineering" as const, minutes: 5 };
  const short = recommend(data(r), settings, now, zone).cards;
  assert.equal(short[0].key, "engineering/report/initial");
  assert.match(short[0].reason, /five minutes/);
  assert.equal(short[0].minutes, 5);
  const session = changeSession(
    null,
    {
      action: "start",
      session: randomUUID(),
      operation: randomUUID(),
      keys: [short[0].key],
      settings,
      expected: 0,
    },
    short,
    now,
  );
  const first = save(
    id,
    r,
    "submit",
    answer(id),
    "initial",
    new Date(+now + 1),
  );
  const scheduled = save(
    id,
    first,
    "schedule",
    undefined,
    "initial",
    new Date(+now + 1),
  );
  const due = new Date(+later + 1);
  assert.ok(
    activityMatches(data(first), [session], due)[session._id][short[0].key],
  );
  for (const minutes of [5, 10, 15, 20, 25, 30, 45, 60]) {
    const cards = recommend(
      data(scheduled),
      { ...settings, minutes },
      due,
      zone,
    ).cards;
    const chosen = fillPlan(cards, minutes, false);
    assert.ok(chosen.reduce((n, c) => n + c.minutes, 0) <= minutes);
    assert.equal(cards[0].key, "engineering/report/return");
    assert.equal(
      cards.filter((c) => c.target === "engineering/report").length,
      1,
    );
  }
});
test("an unresolved lab prediction offers targeted review until a changed case is scheduled", () => {
  const first = save("replay", inspect("replay"), "submit", {
    ...answer("replay"),
    first: "4",
  });
  const cards = (r: Progress) =>
    recommend(data(r), { ...defaults, minutes: 5 }, now, zone).cards.filter(
      (c) => c.destination.kind === "engineering",
    );
  assert.equal(cards(first)[0].source, "engineering.replay@1/initial");
  assert.match(cards(first)[0].reason, /prediction missed/);
  assert.deepEqual(cards(save("replay", first, "schedule")), []);
});
test("a relevant interview uncertainty suggests practical review without changing a concept grade", async () => {
  const { blank } = await import("../src/api/career/contract");
  const career = blank();
  career.rounds.push({
    id: "fixture",
    ids: ["hibernate:fetch"],
    answers: {
      "hibernate:fetch": {
        text: "Private",
        confidence: "Uncertain",
        at: now.toISOString(),
        assisted: false,
        exposed: false,
      },
    },
    reveals: [],
    reviews: {},
    finished: now.toISOString(),
  } as (typeof career.rounds)[number]);
  const input = { ...data(), career };
  const cards = recommend(input, defaults, now, zone).cards;
  const practical = cards.filter((c) => c.destination.kind === "engineering");
  assert.equal(practical.length, 1);
  assert.equal(practical[0].key, "engineering/report/initial");
  assert.equal(practical[0].source, "fixture/hibernate:fetch");
  assert.match(practical[0].reason, /uncertainty/);
  assert.ok(!JSON.stringify(practical).includes("Private"));
  assert.equal(
    mapView(input, [], now, zone, { id: "db:joins" })!.detail!.count,
    0,
  );
});

test("post-feedback predictions are append-only guided evidence with separate confidence", () => {
  const id = "rollout",
    start = inspect(id);
  const practice = { first: "3", second: "1", confidence: "High" };
  assert.equal(
    transition(id, start, op(start, "practice", practice), now),
    null,
  );
  const original = { ...answer(id), first: "4", confidence: "Low" };
  const locked = save(id, start, "submit", original);
  const cmd = op(locked, "practice", practice);
  const updated = transition(id, locked, cmd, now)!;
  assert.equal(transition(id, updated, cmd, now), updated);
  assert.equal(
    transition(id, updated, op(locked, "practice", practice), now),
    null,
  );
  assert.deepEqual(updated.lab!.initial.answer, original);
  assert.equal(updated.lab!.initial.practice!.length, 1);
  const concept = detail(updated, "devops:release");
  assert.equal(concept.state, "Check missed");
  assert.ok(concept.events.some((x) => x.kind === "Practice"));
  for (const response of [
    { ...practice, confidence: "" },
    { ...practice, first: "" },
    { ...practice, grade: "pass" },
  ])
    assert.equal(
      transition(id, updated, op(updated, "practice", response), now),
      null,
    );
  let row = updated;
  for (let i = 1; i < 5; i++) row = save(id, row, "practice", practice);
  assert.equal(transition(id, row, op(row, "practice", practice), now), null);
  const rows: Rows = {
    theory: [row],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    tutor: [],
  };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
  const forged = structuredClone(row);
  forged.lab!.initial.practice![0].at = new Date(+now - 1).toISOString();
  assert.equal(validProgress(forged), false);
  assert.throws(() => makeBackup({ ...rows, theory: [forged] }, "memory"));
});
test("production recommendations fit short sessions and keep a single practical card per concept", () => {
  for (const id of ["rollout", "relay", "dock", "surge"] as const) {
    const entry = inspect(id);
    for (const minutes of [5, 10, 15, 20, 25, 30, 45, 60]) {
      const { cards } = recommend(
        data(entry),
        { ...defaults, minutes, context: "engineering" },
        now,
        zone,
      );
      assert.equal(cards[0].key, "engineering/" + id + "/initial");
      assert.ok(cards.every((c) => c.minutes <= minutes));
      const skills = cards
        .filter((c) => c.destination.kind === "engineering")
        .map((c) => c.knowledge);
      assert.equal(skills.length, new Set(skills).size);
    }
  }
});
