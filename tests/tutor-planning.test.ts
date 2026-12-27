import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { blank, type Item, type Round } from "../src/api/career/contract";
import { propose } from "../src/api/career/routes";
import { dayOffset } from "../src/api/career/calendar";
import { recommend, type Evidence } from "../src/api/tutor/engine";
import {
  fillPlan,
  defaults,
  studioSubjects,
  type Settings,
  type Change,
  type Session,
} from "../src/api/tutor/contract";
import { activityMatches } from "../src/api/tutor/activity";
import { weekView, bridges } from "../src/api/tutor/planning";
import {
  changeSession,
  validSession,
  validCommand,
} from "../src/api/tutor/session";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { applyProgress } from "../src/api/theory/progress";
import { caseVersion } from "../src/api/theory/assessmentPolicy";
import { pilotRoutes, delay } from "../src/api/theory/javaPilot";
import { advance } from "../src/api/dsaChallenge/deck";
import { allCases, allGuides } from "../src/api/dsaChallenge/mixedFeedback";
import { familyOf, stageOf } from "../src/api/dsaChallenge/mixed";
import type { Attempt, MistakeCategory } from "../src/api/attempt";

const now = new Date("2026-12-13T09:00:00Z"),
  zone = "Asia/Kolkata",
  day = "2026-12-13";
const at = (days: number) => new Date(+now + days * 86400000).toISOString();
const empty: Evidence = {
  java: [],
  interviews: [],
  theory: [],
  problems: [],
  preferences: null,
};
const date = (days?: number) => ({
  weeklyGoal: 5,
  focus: "graphs-dp",
  sessionSize: "short" as const,
  interviewDate: days === undefined ? "" : dayOffset(day, days),
});
function plan(
  input: Partial<Evidence> = {},
  s: Partial<Settings> = {},
  history: Session[] = [],
) {
  const settings = { ...defaults, ...s };
  const r = recommend({ ...empty, ...input }, settings, now, zone, history);
  const chosen = fillPlan(
    r.cards,
    settings.minutes,
    settings.context === "mixed",
  );
  if (process.env.DSA_TUTOR_REPORT)
    console.log(
      chosen.map((c) => c.key + " " + c.minutes).join(", "),
      chosen[0]?.reason.slice(0, 110),
    );
  return { ...r, chosen, first: chosen[0] };
}
const problem = (slug: string, status = "unsolved") => ({
  _id: slug,
  title: slug,
  topic: { slug: "graph", problemSet: "set1" },
  problemKey: "graph:" + slug,
  platformUrl: "https://leetcode.com/problems/" + slug + "/",
  status,
});
function failure(days: number, category?: MistakeCategory): Attempt {
  return {
    id: randomUUID(),
    startedAt: at(days),
    finishedAt: at(days),
    outcome: "Unsuccessful",
    hints: 0,
    lesson: "",
    report: { scope: "external", source: "learner", verdict: "Wrong answer" },
    ...(category
      ? {
          mistakeEdits: [
            {
              operationId: randomUUID(),
              revision: 0,
              source: "learner",
              at: at(days),
              categories: [category],
              note: "",
            },
          ],
        }
      : {}),
  };
}
const recurring = (slug: string, label?: MistakeCategory) => ({
  ...problem(slug),
  attempts: [failure(-4, label), failure(-3, label)],
});
test("1 and 6 · blank history offers a useful diagnostic and leaves competence unknown within the working day", () => {
  const r = plan({ preferences: date() });
  assert.equal(r.first.category, "diagnostic");
  assert.ok(
    !r.cards.some(
      (c) =>
        c.domain === "interview" || ["practice", "due"].includes(c.category),
    ),
  );
  assert.deepEqual(
    fillPlan(r.cards, 20, true).map((c) => c.minutes),
    [10, 5, 5],
  );
  assert.equal(r.summary.independentChecks, 0);
});
test("14 · Batch 18 paired control, no fabricated full rehearsal in a 20 minute session", () => {
  const control = plan({ preferences: date() }),
    near = plan({ preferences: date(2) });
  assert.equal(control.guidance.deadline, undefined);
  assert.equal(near.guidance.deadline?.days, 2);
  for (const mixed of [true, false]) {
    const [first] = fillPlan(near.cards, 20, mixed);
    assert.equal(first.domain, "interview");
    assert.equal(first.destination.kind, "question");
    assert.match(first.reason, /2 days/);
    assert.ok(first.minutes < 20);
  }
  assert.ok(!near.cards.some((c) => c.key === "new-interview"));
});
test("2 and 8 · historic solves, shaky flag and a long absence warrant a short check, never an inferred reset", () => {
  const input = {
    problems: [
      ...Array.from({ length: 65 }, (_, i) =>
        problem("history-" + i, "solved"),
      ),
      problem("course-schedule", "shaky"),
      { ...problem("new"), isPinned: true },
    ],
  };
  const r = plan(input);
  assert.equal(r.signals.solved, 65);
  assert.equal(r.guidance.gap, undefined);
  assert.match(r.first.reason, /historical flag/);
  assert.ok(r.cards.some((c) => c.reason.includes("bookmarked")));
  const back = plan({
    ...input,
    historicalActivity: [{ id: "course-schedule", at: at(-71) }],
  });
  assert.equal(back.guidance.gap, 71);
  assert.ok(back.first.minutes <= 10);
  assert.equal(back.first.domain, "dsa");
  assert.equal(back.summary.independentChecks, 0);
});
test("3 and 4 · confirmed repetitions select relevant reasoning by family and label", () => {
  for (const [slug, label, reason] of [
    [
      "cheapest-flights-within-k-stops",
      "selection",
      /distances from one source/,
    ],
    ["edit-distance", "transition", /transition from a frozen copy/],
    ["jump-game", "selection", /counterexample/],
    ["koko-eating-bananas", "boundary", /adjacent candidates/],
  ] as const) {
    const r = plan({ problems: [recurring(slug, label)] });
    assert.equal(r.first.key, "repair/" + slug);
    assert.match(r.first.reason, reason);
    assert.equal(r.signals.verified, 0);
  }
});
test("13 · verdict alone, a single label and a cleared label never diagnose a recurring misconception", () => {
  const row = recurring("koko-eating-bananas");
  for (const attempts of [
    row.attempts,
    [failure(-1, "boundary")],
    [
      failure(-3, "boundary"),
      {
        ...failure(-2, "boundary"),
        mistakeEdits: [
          { ...failure(-2, "boundary").mistakeEdits![0], categories: [] },
        ],
      },
    ],
  ]) {
    const r = plan({ problems: [{ ...row, attempts }] });
    assert.ok(!r.cards.some((c) => c.key.startsWith("repair/")));
    assert.equal(r.signals.verified, 0);
  }
});
function transfer(assisted: boolean, days: number) {
  const step = (r: ReturnType<typeof advance> | null, action: unknown) =>
    advance(
      r,
      { action, operation: randomUUID(), revision: r?.revision ?? null },
      new Date(at(days)),
    )!;
  let deck = step(null, "expand");
  const pair = allCases
    .map((_, i) => i)
    .filter((i) => allGuides[familyOf(i)].family === "Binary search");
  for (const [idx, q] of pair.slice(0, 2).entries()) {
    assert.equal(stageOf(q), idx);
    deck.mixed!.order = [
      ...pair.slice(0, idx + 1),
      ...deck.mixed!.order.filter((id) => !pair.slice(0, idx + 1).includes(id)),
    ];
    deck = step(deck, {
      reasoning: "One monotone predicate partitions this interval",
      assisted: idx === 1 && assisted,
      confident: false,
      output: allCases[q].expected,
    });
    deck = step(deck, allCases[q].valid[0]);
  }
  return deck;
}
test("9 · only a later unassisted transfer with both checks can change a recurring boundary recommendation", () => {
  const problems = [recurring("koko-eating-bananas", "boundary")];
  for (const [assist, days] of [
    [true, -1],
    [false, -6],
    [false, -1],
  ] as const) {
    const theory = [transfer(assist, days)],
      copy = structuredClone(theory);
    const r = plan({ problems, theory });
    const eligible = !assist && days === -1;
    assert.equal(
      r.cards.some((c) => c.key.startsWith("verify-repair/")),
      eligible,
    );
    assert.equal(
      r.cards.some((c) => c.key.startsWith("repair/")),
      !eligible,
    );
    assert.deepEqual(theory, copy);
  }
});
test("5 · choose nearest active deadline, match role, honor a conflicting direct selection, ignore invalid and archived dates", () => {
  const career = blank();
  function add(kind: Item["kind"], values: Item["values"], archived = false) {
    career.items.push({
      kind,
      values,
      archived,
      id: randomUUID(),
      updated: at(-1),
      history: [],
    });
  }
  add("profile", { "Role template": "Java Backend Developer" });
  assert.equal(plan({ career }).guidance.target, "java");
  add("milestone", {
    State: "Active",
    Subject: "db",
    "Target date": dayOffset(day, 8),
  });
  assert.equal(plan({ career }).guidance.target, "db");
  career.items[0].values = {
    Priority: "java",
    "Interview date": dayOffset(day, 9),
  };
  assert.equal(plan({ career }).guidance.target, "java");
  add("application", { Status: "Rejected", "Interview date": day });
  add("application", { Status: "Interview", "Interview date": day }, true);
  add("application", {
    Status: "Interview",
    "Interview date": dayOffset(day, 1),
  });
  const r = plan({ career, preferences: date(5) });
  assert.equal(r.guidance.deadline?.source, "Active application");
  assert.equal(r.guidance.deadline?.days, 1);
  assert.match(r.first.title, /Java/);
  assert.equal(r.first.minutes, 20);
  assert.equal(
    plan({ career }, { subject: "db" }).first.destination.kind,
    "question",
  );
  assert.equal(
    plan({ career, scheduledDay: dayOffset(day, 10) }).guidance.deadline,
    undefined,
  );
  assert.equal(
    plan({ preferences: { ...date(), interviewDate: "2026-13-10" } }).guidance
      .deadline,
    undefined,
  );
});
test("7 and 11 · overdue recall wins chronologically and explicit DSA context precedes a Java preference", () => {
  const problems = [-2, -9, -4].map((i) => ({
    ...problem("due" + i, "solved"),
    nextRevisionAt: at(i),
  }));
  const r = plan({ problems }, { context: "revision" });
  assert.deepEqual(
    r.chosen.map((c) => c.key),
    ["review/due-9", "review/due-4"],
  );
  const d = plan(
    { problems, preferences: date(1) },
    { context: "dsa", subject: "java" },
  );
  assert.equal(d.first.domain, "dsa");
  assert.equal(d.guidance.deadline?.days, 1);
  assert.equal(
    plan({ problems, preferences: date(2) }).first.domain,
    "interview",
  );
  assert.equal(plan({ problems, preferences: date(7) }).first.category, "due");
});
test("every selected budget and deadline horizon respects the cap, targets and supported timer options", () => {
  for (const days of [-1, 0, 1, 2, 7, 14, 15, 45])
    for (const minutes of [5, 10, 15, 20, 30, 45, 60, 90, 120, 183, 240]) {
      const r = plan({ preferences: date(days) }, { minutes });
      assert.equal(r.guidance.deadline?.days, days < 0 ? undefined : days);
      assert.ok(
        r.chosen.length > 0 &&
          r.chosen.reduce((a, b) => a + b.minutes, 0) <= minutes,
      );
      assert.equal(
        new Set(r.chosen.map((c) => c.target)).size,
        r.chosen.length,
      );
      if (days >= 0 && days <= 14) assert.equal(r.first.domain, "interview");
      if (days >= 0 && days <= 14 && minutes >= 30)
        assert.equal(r.first.minutes, 30);
      if ((days < 0 || days > 14) && minutes === 20)
        assert.notEqual(r.first.domain, "interview");
    }
});
test("short prompts across existing subject areas and reviewed bridges remain ungraded", () => {
  for (const subject of [
    "java",
    ...Object.keys(studioSubjects),
  ] as Settings["subject"][]) {
    const r = plan({ preferences: date(1) }, { subject, minutes: 10 });
    assert.ok(r.first.key.startsWith("question/" + subject + ":"), r.first.key);
    assert.match(r.first.produces, /ungraded/);
    assert.equal(r.summary.independentChecks, 0);
    if (bridges[subject])
      assert.ok(
        r.cards.some(
          (c) =>
            c.category === "prerequisite" &&
            c.reason.includes("Optional foundation"),
        ),
        subject,
      );
  }
  const short = plan({ preferences: date(1) }, { minutes: 10, subject: "dsa" });
  assert.equal(short.first.key, "dsa-rehearsal");
  assert.match(short.first.produces, /Partial/);
});
test("60 minutes admits external practice, theory and an interview without duplicate targets", () => {
  const r = plan(
    { problems: [{ ...problem("course-schedule"), isPinned: true }] },
    { minutes: 60, context: "mixed" },
  );
  for (const domain of ["dsa", "interview", "theory"])
    assert.ok(r.chosen.some((c) => c.domain === domain));
  assert.ok(r.chosen.reduce((t, c) => t + c.minutes, 0) <= 60);
});
const start = (r: ReturnType<typeof plan>, settings = defaults) =>
  changeSession(
    null,
    {
      session: randomUUID(),
      operation: randomUUID(),
      action: "start",
      expected: 0,
      settings,
      keys: r.chosen.map((c) => c.key),
    },
    r.cards,
    now,
  );
test("10 and 12 · after interruption preserve work, resize only pending items, reject stale or over-budget writes and round-trip the exact session", () => {
  const r = plan(),
    session = start(r);
  const edit = (s: Session, action: Change["action"], key?: string) =>
    changeSession(
      s,
      {
        action,
        operation: randomUUID(),
        session: s._id,
        expected: s.revision,
        key,
      },
      r.cards,
      now,
    );
  const done = edit(session, "done", session.items[0].key),
    paused = edit(done, "pause"),
    resumed = edit(paused, "resume");
  assert.deepEqual(paused.items, resumed.items);
  assert.equal(resumed.items[1].state, "pending");
  assert.ok(
    !plan({}, defaults, [resumed]).cards.some(
      (c) => c.key === done.items[0].key,
    ),
  );
  const cmd: Change = {
    session: session._id,
    operation: randomUUID(),
    action: "adjust",
    expected: resumed.revision,
    keys: [resumed.items[1].key],
    settings: { ...defaults, minutes: 15 },
  };
  assert.ok(validCommand(cmd));
  const changed = changeSession(resumed, cmd, r.cards, now);
  assert.ok(validSession(changed));
  assert.deepEqual(changed.items, resumed.items.slice(0, 2));
  assert.equal(changeSession(changed, cmd, r.cards, now), changed);
  assert.throws(
    () =>
      changeSession(changed, { ...cmd, operation: randomUUID() }, r.cards, now),
    /another device/,
  );
  assert.throws(() =>
    changeSession(
      resumed,
      { ...cmd, settings: { ...defaults, minutes: 10 } },
      r.cards,
      now,
    ),
  );
  assert.throws(() =>
    changeSession(
      resumed,
      { ...cmd, settings: { ...defaults, subject: "os" } },
      r.cards,
      now,
    ),
  );
  const rows: Rows = {
    tutor: [changed],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    theory: [],
  };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
});
test("saved written round links only to the assigned round, elapsed rounds are excluded", () => {
  const career = blank();
  const round: Round = {
    id: randomUUID(),
    ids: ["db:transactions", "db:joins"],
    start: at(-1),
    finished: "",
    end: "",
    drafts: {},
    answers: {},
    config: {},
    project: "",
    hints: [],
    reveals: [],
    followups: {},
    sections: [],
    reviews: {},
    prior: [],
  };
  career.rounds.push(round);
  const r = plan({ career, preferences: date(1) });
  assert.equal(r.first.key, "round/" + round.id);
  const session = start(r);
  const answer = {
    text: "synthetic private response",
    confidence: "",
    at: at(0),
    assisted: false,
    exposed: false,
  };
  career.rounds.push({
    ...round,
    id: randomUUID(),
    answers: { "db:joins": answer },
  });
  const match = () =>
    activityMatches({ ...empty, career }, [session], now)[session._id][
      r.first.key
    ];
  assert.equal(match(), undefined);
  round.answers["db:transactions"] = answer;
  assert.match(match().label, /ungraded/);
  round.end = at(-1);
  const next = plan({ career });
  assert.ok(!next.cards.some((c) => c.key === r.first.key));
  assert.ok(!JSON.stringify(next).includes(answer.text));
});
test("weekly calendar subtracts confirmed work and protected time, deduplicates local goal events and leaves history immutable", () => {
  const career = blank(),
    a = career.availability;
  a.zone = "UTC"; // The existing confirmed block and office windows use the same clock.
  a.minutes = 100;
  a.rules = [
    { kind: "Study", day: 0, start: "10:00", end: "11:00" },
    { kind: "Study", day: 0, start: "19:00", end: "20:00" },
    { kind: "Office", day: 0, start: "19:00", end: "19:30" },
    { kind: "Study", day: 1, start: "08:30", end: "09:30" },
  ];
  a.blackouts = ["2026-12-14"];
  career.blocks.push({
    id: randomUUID(),
    settings: defaults,
    minutes: 20,
    keys: ["java-start"],
    titles: ["Existing"],
    start: day + "T10:00:00.000Z",
    state: "planned",
  });
  const copy = structuredClone(career),
    activity = { kind: "solve", at: at(-1), id: "a" };
  const input = {
    ...empty,
    career,
    preferences: date(2),
    weekActivity: [
      activity,
      activity,
      { ...activity, kind: "review" },
      { ...activity, at: at(-7) },
      { ...activity, at: at(1) },
    ],
  };
  const w = weekView(input, now, zone);
  assert.equal(w.count, 2);
  assert.equal(w.goal, 5);
  assert.deepEqual(w.days[0], { date: day, reserved: 20, available: 70 });
  assert.equal(w.days[1].available, 0);
  const proposed = propose(
    career,
    input,
    now,
    7,
    "focused",
    40,
    [],
    "any",
    true,
  );
  assert.ok(proposed.blocks[0].keys[0].startsWith("question/"));
  assert.ok(
    proposed.blocks.every(
      (b) => b.start >= day + "T10:20" && !b.keys.includes("java-start"),
    ),
  );
  assert.deepEqual(career, copy);
});
test("proposals evaluate proximity on the scheduled day and weekly windows count actual minutes across DST", () => {
  const career = blank();
  career.availability.rules = [
    { day: 1, kind: "Study", start: "08:00", end: "08:20" },
  ];
  const first = (days: number) =>
    propose(
      career,
      { ...empty, preferences: date(days) },
      now,
      7,
      "focused",
      20,
      [],
    ).blocks[0].keys[0];
  assert.ok(first(15).startsWith("question/"));
  assert.ok(!first(0).startsWith("question/"));
  career.availability = {
    ...career.availability,
    minutes: 240,
    zone: "America/New_York",
    rules: [{ day: 0, kind: "Study", start: "01:00", end: "04:00" }],
  };
  assert.equal(
    weekView({ ...empty, career }, new Date("2026-03-08T05:00:00Z")).days[0]
      .available,
    120,
  );
});
test("four pilot checks unlock precisely at seven days without leaking the prompt, explanation or granting mastery", () => {
  for (const ref of Object.keys(pilotRoutes) as (keyof typeof pilotRoutes)[]) {
    const first = {
      prediction: 0,
      mechanism: 0,
      before: 0,
      assisted: false,
      explanation: "Synthetic private prediction",
    };
    const row = applyProgress(
      ref,
      null,
      {
        expected: null,
        operation: randomUUID(),
        change: { transfer: { stage: "initial", caseVersion:caseVersion(ref,"initial"), first } },
      },
      new Date(+now - delay),
    );
    assert.ok(row,ref);
    const input = { ...empty, theory: [row] };
    const before = recommend(input, defaults, new Date(+now - 1), zone);
    const due = plan(input);
    assert.ok(!before.cards.some((c) => c.key === "pilot/" + ref));
    assert.ok(due.cards.some((c) => c.key === "pilot/" + ref));
    assert.equal(due.summary.independentChecks, 0);
    assert.ok(!JSON.stringify(due).includes(first.explanation));
  }
});
test("on reload a short DSA opening uses the accepted remaining budget even inside a larger session", () => {
  const input = { ...empty, preferences: date(1) };
  const settings = { ...defaults, subject: "dsa" as const, minutes: 20 };
  const r = plan(input, settings);
  const session = start(r, settings);
  const item = session.items.find((i) => i.key === "dsa-rehearsal")!;
  item.minutes = 5;
  const saved = recommend(
    input,
    settings,
    now,
    zone,
    [session],
    [item.key],
    session,
  ).cards.find((c) => c.key === item.key)!;
  assert.equal(saved.minutes, 5);
  assert.ok(
    saved.destination.kind === "interview" && saved.destination.timer === 5,
  );
  assert.match(saved.reason, /5-minute timer/);
});
