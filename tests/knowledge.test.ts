import { caseVersion } from "../src/api/theory/assessmentPolicy";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  aliases,
  edges,
  nodes,
  neighbors,
  validateGraph,
  resolve,
  familyId,
  javaTopics,
} from "../src/api/knowledge/catalog";
import { mapView } from "../src/api/knowledge/map";
import {
  empty,
  indexEvidence,
  promptId,
  type Observation,
} from "../src/api/knowledge/evidence";
import { interpret, suggest } from "../src/api/knowledge/reason";
import catalog from "../src/api/tutor/catalog";
import { recommend, type Evidence } from "../src/api/tutor/engine";
import { fillPlan, defaults, type Settings } from "../src/api/tutor/contract";
import { changeSession } from "../src/api/tutor/session";
import { activityMatches } from "../src/api/tutor/activity";
import { bank } from "../src/api/career/domain";
import { blank, type Round } from "../src/api/career/contract";
import { learningReferences } from "../src/api/learning/identity";
import { patterns } from "../src/api/dsaChallenge/classification";
import { allGuides } from "../src/api/dsaChallenge/mixedFeedback";
import { type MistakeCategory, type Attempt } from "../src/api/attempt";
import { applyProgress } from "../src/api/theory/progress";
import { caseFile } from "../src/api/theory/javaFeedback";
import type { PilotRef } from "../src/api/theory/javaPilot";
import type { Progress } from "../src/api/theory/contract";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
const now = new Date("2026-12-14T08:00:00Z"),
  zone = "Asia/Kolkata";
const time = (days: number) => new Date(+now + days * 86400000);
const at = (days: number) => time(days).toISOString();
const fresh: Evidence = {
  java: [],
  theory: [],
  interviews: [],
  problems: [],
  preferences: null,
};
const detail = (id: string, e: Partial<Evidence> = {}) =>
  mapView({ ...fresh, ...e }, [], now, zone, { id })!.detail!;
test("visual recall remains reachable alongside trace transfers for every shared objective", () => {
  const targets = {
    journey: ["net:http"],
    jvm: ["java:reachability"],
    indexes: ["db:index-range", "db:index-cost"],
    isolation: ["db:isolation"],
    locks: ["os:deadlock"],
    spring: ["spring:transactions", "spring:idempotency", "spring:mvc"],
    lld: ["lld:requirements", "lld:reservation"],
    hld: ["hld:queues", "hld:outbox"],
    devops: ["devops:release", "devops:deployment"],
  };
  for (const [episode, ids] of Object.entries(targets)) {
    for (const id of ids) {
      const view = detail(id);
      assert.equal(view.recall, "#theory/recall/" + (episode === "journey" ? "" : episode + "/"), id);
      assert.equal(view.lesson, view.route + "/transfer", id);
    }
  }
  assert.equal(detail("db:transactions").recall, undefined);
  assert.equal(detail("frontend:http-cache").recall, undefined);
});
const plan = (e: Partial<Evidence>, s: Partial<Settings> = {}) =>
  recommend({ ...fresh, ...e }, { ...defaults, ...s }, now, zone).cards;
function pilot(
  id: PilotRef,
  ok: boolean,
  day: number,
  assisted = false,
  prior?: Progress,
) {
  const stage = prior ? "delayed" : "initial",
    date = time(day);
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++) {
      const row = applyProgress(
        id,
        prior ?? null,
        {
          operation: randomUUID(),
          expected: prior?.revision ?? null,
          change: {
            transfer: {
              stage, caseVersion: caseVersion(id, stage),
              first: {
                prediction: a,
                mechanism: b,
                explanation: "NEVER RETURN PRIVATE EXPLANATION",
                assisted,
                before: 1,
              },
            },
          },
        },
        date,
      )!;
      const review = caseFile(id, stage, row, +date)?.review;
      if (review?.outcome === ok && review.reason === ok) return row;
    }
  throw Error("Missing fixture");
}
const failed = pilot("java.snapshot@1", false, -3);
const passed = pilot("java.alias@1", true, -1);
const problem = (slug: string) => ({
  _id: slug,
  title: slug,
  topic: null,
  platformUrl: "https://leetcode.com/problems/" + slug + "/",
  status: "shaky",
});
function attempt(label: MistakeCategory, day: number): Attempt {
  return {
    id: randomUUID(),
    startedAt: at(day),
    finishedAt: at(day),
    lesson: "",
    outcome: "Unsuccessful",
    report: { source: "learner", scope: "external", verdict: "Wrong answer" },
    hints: 0,
    mistakeEdits: [
      {
        operationId: randomUUID(),
        revision: 1,
        source: "learner",
        at: at(day),
        categories: [label],
        note: "PRIVATE REFLECTION",
      },
    ],
  };
}
function uncertain(key: string) {
  const career = blank();
  const a = {
    text: "UNPUBLISHED ANSWER",
    confidence: "Uncertain",
    at: at(-2),
    assisted: false,
    exposed: false,
  };
  const r: Round = {
    id: randomUUID(),
    start: at(-2),
    end: "",
    finished: at(-1),
    ids: [key],
    config: {},
    project: "",
    drafts: {},
    answers: { [key]: a },
    hints: [],
    prior: [],
    reveals: [],
    reviews: {},
    followups: {},
    sections: [],
  };
  career.rounds.push(r);
  return career;
}
test("stable catalog covers every objective, alias, pattern, Java resource and written question", () => {
  assert.equal(nodes.size, 278);
  assert.equal(catalog.length, 249);
  for (const c of catalog) {
    assert.equal(resolve(c.route)?.id, c.id);
    for (const pre of c.prereqs)
      assert.ok(
        edges.some((e) => e.from === c.id && e.to === pre && e.why.length > 20),
      );
  }
  assert.equal(bank.size, 257);
  for (const id of bank.keys()) assert.ok(nodes.has(promptId(id)));
  assert.equal(new Set(allGuides.map((g) => familyId(g.family))).size, 23);
  for (const [name, pre] of patterns) {
    const id = familyId(name);
    assert.equal(resolve(name)?.id, id);
    if (pre !== "Foundation")
      assert.ok(
        edges.some((e) => e.from === id && e.to === familyId(pre)),
        name,
      );
  }
  for (const id of learningReferences) assert.ok(nodes.has(javaTopics[id]));
  for (const [alias, id] of aliases) assert.equal(resolve(alias)?.id, id);
  for (const id of nodes.keys()) assert.ok(neighbors.get(id)?.length);
  assert.equal(resolve("old:missing"), undefined);
});
test("1 legacy flags, notes and revision schedules stay attributable to their occurrence", () => {
  const p = problem("edit-distance"),
    date = time(-1);
  const e = {
    problems: [{ ...p, nextRevisionAt: date }],
    noteIds: new Set([p._id]),
  };
  const d = detail("dsa:dp", e);
  assert.equal(d.state, "Revision due");
  assert.equal(d.hint, undefined);
  assert.equal(d.scheduled, 1);
  assert.equal(d.events.filter((x) => x.kind === "Exposure").length, 1);
  assert.equal(plan(e)[0].key, "review/edit-distance");
  assert.equal(d.reminders[0].due, date.toISOString());
  assert.equal(detail("dsa:dp", { problems: [p] }).state, "Practice recorded");
});
test("2 new learner gets a diagnostic without projected weaknesses or a graph dump", () => {
  const m = mapView(fresh, [], now, zone, {})!;
  assert.equal(m.items.length, 12);
  assert.ok(!JSON.stringify(m).includes("prerequisite"));
  assert.equal(detail("db:isolation").state, "Not independently assessed");
  assert.equal(detail("db:isolation").hint, undefined);
  assert.equal(plan({})[0].category, "diagnostic");
  assert.ok(!plan({}).some((c) => c.knowledge));
});
test("3 two confirmed state mistakes on the same problem justify checking state definition", () => {
  const p = {
    ...problem("edit-distance"),
    attempts: [attempt("transition", -2), attempt("transition", -1)],
  };
  const d = detail("dsa:dp", { problems: [p] });
  assert.equal(d.hint?.target, "dsa:backtracking");
  assert.match(d.hint!.reason, /repeatedly.*transition.*state/);
  assert.ok(!JSON.stringify(d).includes("PRIVATE REFLECTION"));
  const split = [
    { ...p, attempts: [p.attempts[0]] },
    { ...p, _id: "other", attempts: [p.attempts[1]] },
  ];
  assert.equal(detail("dsa:dp", { problems: split }).hint?.target, "dsa:dp");
});
test("4 advanced failure invites a diagnostic without labeling the prerequisite weak", () => {
  const e = { theory: [failed] },
    d = detail("oop:records", e);
  assert.equal(d.hint?.target, "java:reference-copy");
  assert.match(d.hint!.reason, /constructor|mutable/);
  assert.equal(detail("java:reference-copy", e).count, 0);
  assert.equal(plan(e, { minutes: 5 })[0].source, d.hint?.source);
});
test("5 independent success on the foundation redirects the suggestion and preserves the advanced miss", () => {
  const e = { theory: [passed, failed] };
  const d = detail("oop:records", e);
  assert.equal(d.hint?.target, "oop:records");
  assert.match(d.hint!.reason, /Retest/);
  assert.equal(d.state, "Check missed");
  assert.equal(detail("java:reference-copy", e).state, "Independent match");
  assert.deepEqual(detail("oop:records", { theory: [failed, passed] }), d);
});
test("6 assisted initial match and independent delayed failure cannot yield independent success", () => {
  const helped = pilot("java.reserve@1", true, -10, true);
  const delayed = pilot("java.reserve@1", false, -1, false, helped);
  const d = detail("java:atomicity", { theory: [delayed] });
  assert.equal(d.hint?.target, "java:memory-model");
  assert.deepEqual(
    d.events.map((x) => x.kind),
    ["Mismatch", "Assisted"],
  );
  assert.match(d.hint!.reason, /visibility/i);
});
test("7 success in another domain never cancels a supported ORM or Spring review", () => {
  const e = { career: uncertain("hibernate:fetch"), theory: [passed] };
  const d = detail("hibernate:fetch", e);
  assert.equal(d.hint?.target, "db:joins");
  assert.match(d.hint!.reason, /uncertain.*rows/i);
  assert.equal(detail("db:joins", e).count, 0);
  assert.ok(!JSON.stringify(d).includes("UNPUBLISHED ANSWER"));
});
test("8 later independent retrieval updates its own track and removes only its own reminder", () => {
  const miss = pilot("java.snapshot@1", false, -10);
  const corrected = pilot("java.snapshot@1", true, -1, false, miss);
  const d = detail("oop:records", { theory: [corrected] });
  assert.equal(d.state, "Delayed match");
  assert.equal(d.scheduled, 0);
  assert.equal(d.hint, undefined);
  assert.deepEqual(
    d.events.map((x) => x.kind),
    ["Delayed match", "Mismatch"],
  );
  assert.equal(detail("java:reference-copy", { theory: [corrected] }).count, 0);
});
test("9 conflicting confidence and independent performance remain separate", () => {
  const d = detail("oop:records", {
    career: uncertain("oop:records"),
    theory: [pilot("java.snapshot@1", true, -1)],
  });
  assert.equal(d.state, "Unsure in interview");
  assert.ok(d.events.some((x) => x.kind === "Independent match"));
  assert.match(d.hint!.reason, /uncertain.*Retest/);
});
test("10 stale evidence remains visible, missing dates and future checks cannot justify a current diagnosis", () => {
  const d = detail("oop:records", {
    theory: [pilot("java.snapshot@1", false, -100)],
  });
  assert.equal(d.count, 1);
  assert.equal(d.hint, undefined);
  assert.ok(d.due);
  const row = empty();
  for (const when of [undefined, at(1)])
    row.events.push({
      kind: "Mismatch",
      label: "x",
      scope: "1",
      source: "1",
      at: when,
    });
  assert.equal(interpret(row, now).concern, undefined);
});
test("11 multiple reviewed paths remain optional and have distinct technical reasons", () => {
  const d = detail("dsa:paths");
  assert.ok(
    d.links.some(
      (l) => l.node.id === "dsa:heaps" && l.why.includes("priority queue"),
    ),
  );
  assert.ok(
    d.links.some((l) => l.node.id === "dsa:mst" && l.kind === "Contrast"),
  );
  assert.ok(d.links.some((l) => l.node.id === "dsa:traversal"));
  assert.equal(d.hint, undefined);
});
test("12 cycle, duplicate or orphan cannot enter the reviewed prerequisite graph", () => {
  const e = edges.find(
    (l) => l.from === "java:atomicity" && l.to === "java:memory-model",
  )!;
  assert.throws(
    () => validateGraph(nodes, [...edges, { ...e, to: e.from, from: e.to }]),
    /cycle/,
  );
  assert.throws(() => validateGraph(nodes, [...edges, e]), /Invalid/);
  assert.throws(
    () => validateGraph(nodes, [{ ...e, to: "missing" }]),
    /Invalid/,
  );
  assert.doesNotThrow(() =>
    validateGraph(nodes, [
      ...edges,
      { ...e, to: e.from, from: e.to, status: "Proposed" },
    ]),
  );
});
const near = {
  weeklyGoal: 7,
  sessionSize: "balanced" as const,
  focus: "graphs-dp",
  interviewDate: "2026-12-16",
};
test("13 imminent rehearsal remains first, related diagnosis fits the remaining time", () => {
  const e = { career: uncertain("spring:transactions"), preferences: near };
  const r = plan(e, { subject: "spring" }),
    selected = fillPlan(r, 20, false);
  assert.equal(selected[0].domain, "interview");
  assert.match(selected[0].reason, /2 days/);
  assert.equal(selected[1].target, "concept/db:isolation");
  assert.match(selected[1].reason, /uncertain/);
});
test("14 five minute check explains the source and the changed outcome, no false completion", () => {
  const e = { ...fresh, theory: [failed] },
    settings = { ...defaults, minutes: 5 };
  const cards = plan(e, settings),
    first = cards[0];
  assert.equal(first.minutes, 5);
  assert.match(first.reason, /independent match/);
  const s = changeSession(
    null,
    {
      session: randomUUID(),
      action: "start",
      settings,
      expected: 0,
      operation: randomUUID(),
      keys: [first.key],
    },
    cards,
    time(-2),
  );
  assert.deepEqual(activityMatches(e, [s], now)[s._id], {});
  const m = activityMatches({ ...e, theory: [failed, passed] }, [s], now)[
    s._id
  ];
  assert.match(m[first.key].label, /Transfer/);
  assert.equal(s.items[0].state, "pending");
});
test("15 explicit DSA context wins even with a competing interview signal", () => {
  const p = { ...problem("edit-distance"), nextRevisionAt: time(-2) };
  const cards = plan(
    {
      preferences: near,
      career: uncertain("spring:transactions"),
      problems: [p],
    },
    { subject: "spring", context: "dsa" },
  );
  assert.equal(cards[0].key, "review/edit-distance");
  assert.ok(cards.some((c) => c.knowledge && c.reason.includes("uncertain")));
});
test("address warnings and unknown URLs cannot contribute family evidence", () => {
  const index = indexEvidence(
    {
      ...fresh,
      problems: [problem("network-delay-time"), problem("unknown-fixture")],
    },
    now,
  );
  assert.equal(index.size, 0);
});
test("uncertain interview suggestions retain their application boundary across subjects", () => {
  for (const [key, target] of [
    ["spring:transactions", "db:isolation"],
    ["hibernate:flush", "db:isolation"],
    ["hibernate:fetch", "db:joins"],
    ["hld:reliability", "net:timeouts"],
    ["devops:release", "hld:reliability"],
  ]) {
    const e = { career: uncertain(key) };
    assert.equal(detail(key, e).hint?.target, target);
    assert.equal(detail(target, e).hint, undefined);
    assert.match(detail(key, e).hint!.reason, /uncertain/);
  }
});
test("practice after exposure and self-reported success cannot independently settle a concern", () => {
  const item = empty();
  const event = (kind: Observation["kind"], day: number) => ({
    kind,
    source: "1",
    label: "example",
    scope: "lesson",
    at: at(day),
  });
  item.events = [
    event("Assisted", -1),
    event("Learner report", -2),
    event("Mismatch", -3),
  ];
  const result = suggest("oop:records", new Map([["oop:records", item]]), now);
  assert.equal(result?.target, "java:reference-copy");
});
test("first answers, revision timing and map explanations are identical after lossless v5 recovery", () => {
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
    theory: [failed, passed],
  };
  const copy = decodeBackup(makeBackup(rows, "memory"), "memory");
  assert.deepEqual(copy, rows);
  const after = detail("oop:records", { theory: copy.theory as Progress[] });
  assert.deepEqual(after, detail("oop:records", { theory: [failed, passed] }));
  assert.ok(!JSON.stringify(after).includes("NEVER RETURN"));
});
test("contrasting graph exercises cannot produce a diagnostic loop when both have misses", () => {
  const index = new Map(
    ["dsa:mst", "dsa:paths"].map((id) => {
      const row = empty();
      row.events.push({
        kind: "Mismatch",
        label: "missed choice",
        source: id,
        scope: "mixed",
        at: at(-1),
      });
      return [id, row] as const;
    }),
  );
  for (const id of index.keys())
    assert.equal(suggest(id, index, now)?.target, id);
});
test("one visual episode can test two distinct objectives without crediting the whole subject", () => {
  const row = applyProgress(
    "spring.order-service@1",
    null,
    {
      operation: randomUUID(),
      expected: null,
      change: {
        visual: {
          edition: "order-service.recall@1",
          task: "transfer",
          action: "submit",
          answers: ["wrong", "wrong", "private example"],
        },
      },
    },
    now,
  )!;
  const e = { theory: [row] };
  assert.equal(detail("spring:idempotency", e).hint?.target, "db:constraints");
  assert.equal(detail("spring:transactions", e).count, 0);
  assert.equal(detail("spring:mvc", e).count, 0);
  assert.equal(detail("db:constraints", e).count, 0);
});
test("verified judge events and a manually entered verdict remain separate from independent assessments", () => {
  const a = attempt("selection", -2);
  a.evidence = [
    {
      source: "external-judge",
      kind: "judge-verdict",
      result: "accepted",
      recordedAt: at(-1),
      producer: "fixture",
      eventId: "fixture",
      version: 1,
      operationId: randomUUID(),
      assurance: "provider-verified",
    },
  ];
  const d = detail("dsa:dp", {
    problems: [{ ...problem("edit-distance"), attempts: [a] }],
  });
  assert.ok(
    d.events.some(
      (e) => e.kind === "Provider verdict" && e.label === "accepted",
    ),
  );
  assert.ok(
    d.events.some(
      (e) => e.kind === "Learner report" && e.label.includes("Wrong answer"),
    ),
  );
  assert.ok(!d.events.some((e) => e.kind === "Independent match"));
  assert.equal(d.state, "Mistake reported");
});

test("Batch 18 profiles retain their priorities with sparse and substantial supporting history", async () => {
  const { problemSeeds } = await import("../src/api/seed");
  const { jvmRef } = await import("../src/api/theory/contract");
  const history = problemSeeds.slice(0, 80).map((p, i) => ({
    _id: "old-" + i,
    title: p.title,
    platformUrl: p.platformUrl,
    topic: null,
    status: i < 62 ? "solved" : "unsolved",
  }));
  const jvm = applyProgress(
    jvmRef,
    null,
    {
      operation: randomUUID(),
      expected: null,
      change: {
        visual: {
          edition: "retained-export.recall@1",
          task: "transfer",
          action: "submit",
          answers: ["wrong", "yes", "private reflection"],
        },
      },
    },
    time(-2),
  )!;
  for (const rich of [false, true]) {
    const prior = rich ? history : [];
    const compare = (
      data: Partial<Evidence>,
      overrides: Partial<Settings> = {},
    ) => {
      const input = {
        ...fresh,
        ...data,
        problems: [...prior, ...(data.problems ?? [])],
      };
      const settings = { ...defaults, ...overrides };
      const r = recommend(input, settings, now, zone);
      const steps = fillPlan(
        r.cards,
        settings.minutes,
        settings.context === "mixed",
      );
      assert.ok(steps.length && steps.every((c) => c.reason && c.source));
      assert.ok(
        steps.reduce((total, c) => total + c.minutes, 0) <= settings.minutes,
      );
      assert.equal(r.summary.independentChecks, 0);
      const reordered = recommend(
        { ...input, problems: [...input.problems].reverse() },
        settings,
        now,
        zone,
      );
      assert.deepEqual(
        reordered.cards.map((c) => c.key),
        r.cards.map((c) => c.key),
      );
      return { ...r, first: steps[0] };
    };
    const flag = problem("longest-palindromic-substring");
    const legacy = compare({ problems: [flag] }, { context: "mixed" });
    assert.equal(legacy.signals.solved, rich ? 62 : 0);
    assert.match(legacy.first.reason, /historical flag/);
    const dp = compare({
      problems: [
        {
          ...problem("edit-distance"),
          attempts: [attempt("transition", -2), attempt("transition", -1)],
        },
      ],
    });
    assert.ok(
      dp.cards.some((c) => c.reason.includes("transition from a frozen copy")),
    );
    const work = compare(
      { problems: [flag] },
      { minutes: 10, context: "light" },
    );
    assert.ok(work.first.minutes <= 10);
    const backend = compare({}, { subject: "java", goal: "backend" });
    assert.ok(backend.cards.some((c) => c.domain === "java"));
    const due = {
      ...problem("number-of-islands"),
      status: "revisit",
      nextRevisionAt: time(-50),
    };
    const back = compare({
      problems: [due],
      historicalActivity: [{ id: due._id, at: at(-51) }],
    });
    assert.equal(back.first.key, "review/number-of-islands");
    const uneven = compare({ theory: [jvm] });
    assert.ok(
      uneven.cards.some(
        (c) =>
          c.target === "concept/java:reference-copy" &&
          c.source.includes(jvm.visual!.attempts.transfer!.id),
      ),
    );
    const imminent = compare({ preferences: near });
    assert.equal(imminent.first.domain, "interview");
    assert.match(imminent.first.reason, /2 days/);
  }
});
