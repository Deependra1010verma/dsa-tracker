import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { recommend, type Evidence } from "../src/api/tutor/engine";
import { defaults, fillPlan, type Settings } from "../src/api/tutor/contract";
import { activityMatches } from "../src/api/tutor/activity";
import { changeSession, validSession } from "../src/api/tutor/session";
import {
  applyChallenge,
  type ChallengeSession,
} from "../src/api/dsaChallenge/session";
import type { ChallengeCommand } from "../src/api/dsaChallenge/contract";
import { applyProgress } from "../src/api/theory/progress";
import { jvmRef, ticketRef } from "../src/api/theory/contract";
import { javaCollectionsRef } from "../src/api/learning/identity";
import { recordLearning } from "../src/api/learning/record";
import type { Attempt } from "../src/api/attempt";
const now = new Date("2026-11-10T09:00:00.000Z");
const at = (day: number) => new Date(Date.UTC(2026, 10, day, 8)).toISOString();
const empty: Evidence = {
  problems: [],
  java: [],
  interviews: [],
  theory: [],
  preferences: null,
};
const graph = {
  _id: "graph-id",
  problemKey: "graph:course-schedule",
  title: "Course Schedule",
  topic: { slug: "graph", problemSet: "set1" },
  platformUrl: "https://leetcode.com/problems/course-schedule/",
  status: "unsolved",
};
const attempt = (day: number): Attempt => ({
  id: randomUUID(),
  outcome: "Solved independently",
  report: { source: "learner" },
  finishedAt: at(day),
  startedAt: at(day),
  hints: 0,
  lesson: "",
});
const cards = (
  input: Partial<Evidence> = {},
  options: Partial<Settings> = {},
) =>
  recommend(
    { ...empty, ...input },
    { ...defaults, ...options },
    now,
    "Asia/Kolkata",
  ).cards;
const fresh = (a: Attempt): ChallengeSession => ({
  id: randomUUID(),
  content: "dsa-ordering@1",
  version: 1,
  practiceOnly: false,
  seed: 0,
  startedAt: at(8),
  events: [],
  attemptId: a.id,
});
const act = (
  s: ChallengeSession,
  action: ChallengeCommand["action"],
  fields: Partial<ChallengeCommand> = {},
) => {
  const updated = applyChallenge(
    s,
    { action, operationId: randomUUID(), revision: s.events.length, ...fields },
    new Date(at(10)),
  );
  assert.ok(updated);
  return updated;
};
test("empty account gets a diagnostic without a weakness or prerequisite diagnosis", () => {
  const plan = cards();
  assert.equal(plan[0].key, "java-start");
  assert.ok(
    !plan.some((c) => ["practice", "prerequisite", "due"].includes(c.category)),
  );
  assert.ok(
    plan.every((c) => c.source && c.objective && c.produces && c.destination),
  );
  assert.equal(cards({}, { minutes: 5 })[0].minutes, 5);
});
test("demonstrated DSA pilot prioritizes its actual due date and preserves history", () => {
  const a = attempt(3),
    s = act(
      act(act(fresh(a), "blind-answer", { choice: "order" }), "open-transfer"),
      "transfer-answer",
      { choice: "batch", output: "3" },
    );
  const row = {
    ...graph,
    attempts: [a, attempt(5)],
    reviewOutcomes: [
      {
        reviewedAt: new Date(at(7)),
        outcome: "independent" as const,
        operationId: randomUUID(),
      },
    ],
    challengeSessions: [s],
    status: "solved",
    nextRevisionAt: new Date(at(9)),
  };
  const initial = structuredClone(row);
  const selected = cards({ problems: [row] });
  assert.equal(selected[0].key, "review/graph-id");
  assert.deepEqual(row, initial);
  assert.equal(selected.filter((c) => c.domain === "dsa").length, 1);
});
test("two distinct confirmed traversal mistakes offer the named repair and optional real prerequisite", () => {
  const history = [attempt(3), attempt(5)].map((a) => ({
    ...a,
    mistakeEdits: [
      {
        operationId: randomUUID(),
        revision: 1,
        source: "learner" as const,
        categories: ["traversal" as const],
        at: a.finishedAt,
        note: "private note",
      },
    ],
  }));
  const foundation = {
    ...graph,
    _id: "islands",
    title: "Number of Islands",
    problemKey: "graph:number-of-islands",
    pattern: "BFS",
  };
  const selected = cards({
    problems: [{ ...graph, attempts: history }, foundation],
  });
  assert.equal(selected[0].key, "repair/graph-id");
  assert.match(selected[0].reason, /Incorrect graph traversal.*frontier/);
  assert.deepEqual(
    selected.find((c) => c.category === "prerequisite")?.destination,
    { kind: "problem", id: "islands" },
  );
  assert.ok(!JSON.stringify(selected).includes("private note"));
});
for (const [choice, confidence, expected] of [
  ["paths", "confident", "practice"],
  ["order", "uncertain", "reinforce"],
] as const) {
  test(
    "first pass " +
      confidence +
      " with " +
      choice +
      " preserves the actual outcome",
    () => {
      const a = attempt(6),
        s = act(fresh(a), "blind-answer", {
          choice,
          preAnswerConfidence: confidence,
        });
      const selected = cards({
        problems: [{ ...graph, attempts: [a], challengeSessions: [s] }],
      });
      const calibrated = selected.find((c) => c.key.startsWith("calibrate-"));
      assert.equal(calibrated?.category, expected);
      assert.ok(calibrated?.source.includes(s.events[0].operationId));
      assert.equal(selected[0].key, calibrated!.key);
    },
  );
}
test("hints, repeat sessions and exposed transfers cannot create a new independent check", () => {
  const a = attempt(6);
  let s = act(act(fresh(a), "blind-hint"), "blind-answer", {
    choice: "order",
    preAnswerConfidence: "uncertain",
  });
  s = act(act(s, "open-transfer"), "show-solution");
  const risk = {
    ...empty,
    problems: [{ ...graph, attempts: [a], challengeSessions: [s] }],
  };
  const r = recommend(risk, defaults, now);
  assert.ok(
    !r.cards.some(
      (c) =>
        c.destination.kind === "challenge" || c.key.startsWith("calibrate-"),
    ),
  );
  assert.equal(r.summary.assisted, 1);
  assert.equal(r.summary.independentChecks, 0);
  assert.doesNotMatch(
    JSON.stringify(r),
    /expectedChoice|int main|marine research|private reasoning/,
  );
});
test("reference exposure and viewing completion have no independent evidence and no invented prerequisite miss", () => {
  const v = applyProgress(
    jvmRef,
    null,
    {
      operation: randomUUID(),
      expected: null,
      change: {
        visual: {
          edition: "retained-export.recall@1",
          task: "diagram",
          action: "reveal",
        },
      },
    },
    now,
  )!;
  const watched = applyProgress(
    ticketRef,
    null,
    { operation: randomUUID(), expected: null, change: { finish: true } },
    now,
  )!;
  const r = recommend({ ...empty, theory: [v, watched] }, defaults, now);
  assert.equal(r.summary.independentChecks, 0);
  assert.equal(r.summary.objective, 0);
  assert.ok(!r.cards.some((c) => c.category === "prerequisite"));
  assert.equal(
    r.cards.find((c) => c.target === jvmRef)?.destination.kind,
    "theory",
  );
});
test("an actual missed JVM transfer links to reference semantics, with the original evidence identifier", () => {
  const v = applyProgress(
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
    now,
  )!;
  const r = cards({ theory: [v] });
  const pre = r.find((c) => c.category === "prerequisite");
  assert.equal(pre?.destination.kind, "theory");
  assert.equal(pre?.target, "concept/java:reference-copy");
  assert.ok(pre?.source.includes(v.visual!.attempts.transfer!.id));
  assert.ok(!JSON.stringify(r).includes("private reflection"));
});
test("a later ungraded Java answer does not inherit an older incorrect or assisted review", () => {
  const attemptId = randomUUID();
  const saved = recordLearning(
    null,
    "attempt",
    { operationId: attemptId, exerciseId: "contract", seed: 0, answer: "List" },
    now,
  );
  const legacy = {
    ...saved,
    nextReviewAt: null,
    attempts: [
      ...saved.attempts,
      {
        ...saved.attempts[0],
        evidence: "ungraded" as const,
        operationId: randomUUID(),
      },
    ],
    reviews: [
      {
        at: at(9),
        operationId: randomUUID(),
        attemptId,
        outcome: "with-hint" as const,
      },
    ],
  };
  assert.ok(
    !cards({ java: [legacy] }).some((c) => c.target === javaCollectionsRef),
  );
});
test("budgets constrain estimates, context resolves conflicting priorities and ties use occurrence identities", () => {
  const input = { problems: [graph, { ...graph, _id: "another-id" }] };
  const options = {
    minutes: 10,
    context: "dsa" as const,
    subject: "java" as const,
  };
  const ranked = cards(input, options);
  assert.equal(ranked[0].key, "outline/another-id");
  assert.deepEqual(
    ranked,
    cards({ problems: [...input.problems].reverse() }, options),
  );
  for (const minutes of [5, 10, 17, 20, 30, 45, 60, 90, 120, 240]) {
    const p = fillPlan(cards(input, { minutes }), minutes, true);
    assert.ok(p.length > 0 && p.length <= 6);
    assert.ok(p.reduce((n, c) => n + c.minutes, 0) <= minutes);
    assert.equal(new Set(p.map((c) => c.target)).size, p.length);
  }
  assert.equal(
    cards({}, { goal: "design", minutes: 5 })[0].destination.kind,
    "theory",
  );
  assert.equal(
    cards({}, { context: "interview", minutes: 45 })[0].key,
    "new-interview",
  );
  assert.ok(
    cards({}, { subject: "hibernate" })[0].key.startsWith("concept/hibernate:"),
  );
});
test("plan actions and omissions create no learning record, stale changes conflict and replay is exact", () => {
  const input = structuredClone(empty);
  const plan = cards();
  const id = randomUUID();
  const start = {
    operation: randomUUID(),
    session: id,
    expected: 0,
    action: "start" as const,
    settings: defaults,
    keys: ["java-start"],
  };
  const s = changeSession(null, start, plan, now);
  assert.equal(changeSession(s, start, [], now), s);
  assert.throws(() =>
    changeSession(s, { ...start, keys: ["unavailable"] }, plan, now),
  );
  assert.throws(() =>
    changeSession(null, { ...start, keys: ["unavailable"] }, plan, now),
  );
  assert.throws(() =>
    changeSession(
      s,
      {
        operation: randomUUID(),
        session: id,
        expected: 0,
        action: "done",
        key: "java-start",
      },
      [],
      now,
    ),
  );
  const ended = changeSession(
    s,
    { operation: randomUUID(), session: id, expected: 1, action: "end" },
    [],
    now,
  );
  assert.ok(validSession(ended));
  assert.equal(ended.items[0].state, "pending");
  assert.deepEqual(empty, input);
  const t = new Date(+now + 1000);
  const java = recordLearning(
    null,
    "attempt",
    {
      operationId: randomUUID(),
      exerciseId: "contract",
      seed: 0,
      answer: "Set",
    },
    t,
  );
  assert.deepEqual(
    activityMatches({ ...empty, java: [java] }, [ended], t)[id],
    {},
  );
  assert.equal(
    activityMatches({ ...empty, java: [java] }, [s], t)[id]["java-start"]
      .source,
    java.attempts[0].operationId,
  );
});

test("plan previews distinguish a real device bookmark, unknown catalog ID and completed exposure", () => {
  const r = recommend(
    empty,
    defaults,
    now,
    "Asia/Kolkata",
    [],
    ["bookmark/not:a-route", "bookmark/db:transactions"],
  );
  assert.equal(r.cards[0].key, "bookmark/db:transactions");
  assert.ok(!r.cards.some((c) => c.key === "bookmark/not:a-route"));
  assert.equal(r.summary.independentChecks, 0);
});
test("ending an unfinished plan creates no backlog and today's self-report favors an alternative", () => {
  const initial = cards();
  const session = randomUUID();
  const s = changeSession(
    null,
    {
      action: "start",
      operation: randomUUID(),
      expected: 0,
      settings: defaults,
      keys: ["java-start"],
      session,
    },
    initial,
    now,
  );
  const missed = changeSession(
    s,
    { action: "end", operation: randomUUID(), expected: 1, session },
    [],
    now,
  );
  assert.deepEqual(
    recommend(empty, defaults, now, "UTC", [missed]).cards,
    initial,
  );
  const done = changeSession(
    s,
    {
      action: "done",
      operation: randomUUID(),
      expected: 1,
      session,
      key: "java-start",
    },
    [],
    now,
  );
  const result = recommend(empty, defaults, now, "UTC", [done]);
  assert.notEqual(result.cards[0].key, "java-start");
  assert.equal(result.summary.objective, 0);
  assert.equal(
    recommend(empty, defaults, new Date(+now + 86400000), "UTC", [done])
      .cards[0].key,
    "java-start",
  );
});

test("scheduled days and upcoming reminders respect the learner calendar, independently of retained knowledge", () => {
  const due = new Date("2026-11-11T15:00:00Z"),
    time = new Date("2026-11-10T20:00:00Z");
  const input = {
    ...empty,
    problems: [{ ...graph, status: "solved", nextRevisionAt: due }],
  };
  const kolkata = recommend(input, defaults, time, "Asia/Kolkata"),
    utc = recommend(input, defaults, time, "UTC");
  assert.equal(kolkata.cards[0].key, "review/graph-id");
  assert.equal(utc.upcoming[0].due, due.toISOString());
  assert.equal(
    utc.cards.some((c) => c.key === "review/graph-id"),
    false,
  );
  assert.equal(kolkata.summary.delayed, 0);
  assert.equal(kolkata.summary.selfReviews, 0);
});
test("a miss on transfer suggests a related foundation yet leaves reference exposure and future dates intact", () => {
  const record = applyProgress(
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
          answers: ["z", "no", "unchanged free text"],
        },
      },
    },
    now,
  )!;
  const before = structuredClone(record);
  const r = recommend({ ...empty, theory: [record] }, defaults, now);
  assert.deepEqual(record, before);
  assert.equal(r.summary.transfer, 1);
  assert.ok(
    r.cards.some((c) => c.produces === "Practice after reference exposure."),
  );
});

test("a submitted DSA interview leads to an ungraded debrief until a reflection exists", () => {
  const id = randomUUID();
  const interview = {
    _id: id,
    content: "dsa-problem-solving@1" as const,
    mode: "mixed" as const,
    seed: 0,
    minutes: 15,
    blind: true,
    startedAt: at(7),
    replayOf: null,
    revision: 1,
    avoid: [],
    questionIds: [],
    writes: [],
    completion: {
      operationId: randomUUID(),
      at: at(7),
      elapsedMs: 500,
      evaluation: [],
    },
  };
  const result = cards({ interviews: [interview] }, { context: "interview" });
  assert.equal(result[0].key, "reflect/" + id);
  assert.match(result[0].produces, /learner-authored/);
  assert.ok(
    !cards({
      interviews: [
        {
          ...interview,
          writes: [
            {
              operationId: randomUUID(),
              questionId: "reflection",
              answer: "private reflection",
              at: at(8),
            },
          ],
        },
      ],
    }).some((c) => c.key === "reflect/" + id),
  );
});

test("an exposed retake cannot explain away the original confident miss", () => {
  const a = attempt(5);
  const original = act(fresh(a), "blind-answer", {
    choice: "paths",
    preAnswerConfidence: "confident",
  });
  const retake = {
    ...act(fresh(a), "blind-answer", { choice: "order" }),
    practiceOnly: true,
  };
  retake.events = retake.events.map((e) => ({
    ...e,
    at: new Date(+now - 100).toISOString(),
  }));
  const result = cards({
    problems: [
      { ...graph, attempts: [a], challengeSessions: [original, retake] },
    ],
  });
  assert.ok(
    result
      .find((c) => c.key === "calibrate-blind-answer/graph-id")!
      .source.includes(original.events[0].operationId),
  );
  assert.ok(!result.some((c) => c.destination.kind === "challenge"));
});

test("historical flags and linked activity guide practice outside assessment pilots", () => {
  const problems = Array.from({ length: 65 }, (_, i) => ({
    ...graph,
    _id: "historical-" + i,
    problemKey: undefined,
    title: "Non-pilot " + i,
    status: i < 45 ? "solved" : "unsolved",
    topic: { slug: "history", problemSet: "set4" },
  }));
  const input: Evidence = {
    ...empty,
    problems,
    historicalActivity: [
      { id: "historical-55", at: at(8) },
      { id: "absent", at: at(9) },
    ],
  };
  const result = recommend(input, defaults, now, "UTC");
  assert.equal(result.cards[0].key, "next-problem/historical-55");
  assert.equal(result.summary.independentChecks, 0);
  assert.ok(!result.cards.some((c) => c.key.endsWith("/absent")));
  input.problems.push({
    ...problems[0],
    _id: "flagged",
    status: "shaky",
    nextRevisionAt: new Date(at(5)),
  });
  assert.equal(
    recommend(input, defaults, now, "UTC").cards[0].key,
    "review/flagged",
  );
  const mixed = fillPlan(
    recommend(input, { ...defaults, minutes: 30, context: "mixed" }, now).cards,
    30,
    true,
  );
  assert.ok(new Set(mixed.map((c) => c.domain)).size >= 2);
});

test("duplicate curriculum URLs share plan space while practice opens the selected occurrence", () => {
  const rows = [
    { ...graph, status: "shaky", nextRevisionAt: new Date(at(4)) },
    {
      ...graph,
      _id: "other-occurrence",
      status: "shaky",
      nextRevisionAt: new Date(at(5)),
    },
  ];
  const candidates = cards({ problems: rows }, { minutes: 30 });
  const reviews = candidates.filter((c) => c.category === "due");
  assert.equal(reviews.length, 2);
  assert.deepEqual(reviews[0].destination, { kind: "problem", id: "graph-id" });
  assert.deepEqual(reviews[1].destination, {
    kind: "problem",
    id: "other-occurrence",
  });
  assert.equal(
    fillPlan(candidates, 30, false).filter((c) => c.category === "due").length,
    1,
  );
});

test("an explicit subject can lead a focused session even with an unrelated overdue review", () => {
  const problems = [
    { ...graph, status: "shaky", nextRevisionAt: new Date(at(5)) },
  ];
  assert.match(cards({ problems }, { subject: "db" })[0].key, /^concept\/db:/);
  assert.equal(
    cards({ problems }, { subject: "db", context: "dsa" })[0].key,
    "review/graph-id",
  );
});
