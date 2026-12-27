import {caseVersion} from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { adaptive, capacity, fit, stateOf, type Task } from "../src/api/career/adaptive";
import { road, limit, localDate } from "../src/api/career/calendar";
import { blank, type Block, type State } from "../src/api/career/contract";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { replay } from "../src/api/career/domain";
import { journey } from "../src/api/learning/catalog";
import { canonical, inventory } from "../src/api/learning/practiceCatalog";
import { topicProgress } from "../src/api/learning/progress";
import type { Progress } from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";
import { delay } from "../src/api/theory/javaPilot";
import { probes } from "../src/api/theory/repairFeedback";
import type { Card } from "../src/api/tutor/contract";
const base = Date.parse("2026-11-02T02:00Z"),
  day = 86400000;
const task = (key: string, minutes: number) =>
  ({
    key,
    title: key,
    minutes,
    domain: "dsa",
    reason: "Review",
    produces: "Save one trace",
    destination: { kind: "problem", id: key },
  }) as Card;
function run(s = blank(), theory: Progress[] = [], time = base, cards: Card[] = []) {
  return adaptive(
    s,
    { java: [], theory, interviews: [], problems: [], preferences: null },
    [],
    new Date(time),
    null,
    null,
    cards,
  );
}
function answer(
  id: string,
  row: Progress | null,
  stage: "initial" | "repair" | "delayed",
  at: number,
  assisted = false,
  expected = "matched",
) {
  const t = journey.topics.get(id)!;
  for (let i = 0; i < 9; i++) {
    const next = applyProgress(
      t.edition,
      row,
      {
        operation: randomUUID(),
        expected: row?.revision ?? null,
        change: {
          transfer: {
            stage,
            ...(caseVersion(t.edition,stage) ? {caseVersion:2 as const}:{}),
            first: {
              prediction: i % 3,
              mechanism: Math.floor(i / 3),
              before: 1,
              assisted,
              explanation: "Explain the rule.",
            },
          },
        },
      },
      new Date(at),
    );
    if (!next) continue;
    const p = topicProgress(t, next, null, at);
    if (assisted || (stage === "repair" ? p.retry : p[stage]) === expected) return next;
  }
  throw Error("Missing attempt " + id + " " + stage);
}
test("fresh learner, diagnostic placement, new priority and missing prerequisites", () => {
  const s = blank();
  assert.equal(run(s).plan[0].href, "#learn/topic/java:types/overview");
  s.roadmap = { ...road(s), diagnostic: true, focus: "spring" };
  assert.equal(run(s).plan[0].href, "#learn/topic/java:types/transfer");
  const java = answer("java:types", null, "initial", base);
  assert.equal(run(s, [java]).plan[0].topic, "oop:classes");
  s.roadmap.focus = "db";
  const sql = answer("db:relational", null, "initial", base, true);
  const result = run(s, [java, sql]);
  assert.equal(result.plan[0].href, "#learn/topic/db:relational/transfer/repair");
  assert.equal(result.summary[0].complete, 0);
  assert.equal(result.summary[2].complete, 0);
  assert.equal(result.week.matched, 1);
});
test("delayed misses, assisted repair, exhaustion and prerequisite detours", () => {
  const id = "java:scope",
    t = journey.topics.get(id)!;
  const initial = answer(id, null, "initial", base);
  const status = (x: Progress, n: number) => stateOf(topicProgress(t, x, null, n));
  assert.equal(status(initial, base + delay - 1), "Concept matched");
  assert.equal(status(initial, base + delay), "Retention due");
  const missed = answer(id, initial, "delayed", base + delay, true);
  const fixed = answer(id, missed, "repair", base + delay + 1);
  assert.equal(status(fixed, base + delay + 1), "Concept matched");
  assert.equal(run(blank(), [fixed], base + delay + 2).summary[0].retained, 0);
  const assisted = answer(id, null, "initial", base, true);
  const exhausted = answer(id, assisted, "repair", base + 1, true);
  const plan = run(blank(), [exhausted], base + 1);
  assert.equal(plan.plan[0].href, "#learn/topic/java:types/overview/reference");
  assert.ok(plan.context?.exhausted);
  assert.ok(!plan.plan.some((x) => x.href.endsWith("/repair")));
  const fresh = answer(id, assisted, "repair", base + 2);
  assert.equal(run(blank(), [fresh], base + delay + 1).due, 0);
  const held = answer(id, fresh, "delayed", base + delay + 2);
  assert.equal(status(held, base + delay + 2), "Retained");
  assert.equal(run(blank(), [held], base + delay + 2).week.delayed, 1);
});
test("actual windows, temporary constraints, booked time and local midnight", () => {
  const s = blank();
  s.availability = {
    zone: "Asia/Kolkata",
    minutes: 60,
    light: 10,
    rules: [{ day: 1, kind: "Study", start: "07:30", end: "08:30" }],
    exceptions: [{ date: "2026-11-02", start: "07:45", end: "08:00" }],
    blackouts: [],
  };
  s.blocks = [
    {
      id: "reserved",
      keys: ["abc"],
      titles: ["Reserved"],
      state: "planned",
      start: new Date(base).toISOString(),
      minutes: 10,
    } as Block,
  ];
  const before = structuredClone(s),
    v = run(s);
  assert.deepEqual(s, before);
  assert.equal(v.plan[0].lane, "Booked");
  assert.equal(v.minutes, 35);
  assert.equal(capacity(s, new Date(base)).pinned, 10);
  assert.equal(localDate(new Date("2026-11-01T18:30Z"), s.availability.zone), "2026-11-02");
  s.availability.blackouts = ["2026-11-09"];
  assert.equal(run(s, [], base + 7 * day).plan.length, 0);
  s.roadmap = { ...road(s), weekend: 15, override: { day: "2026-11-02", minutes: 20 } };
  assert.equal(limit(s, "2026-11-07"), 15);
  assert.equal(limit(s, "2026-11-02"), 20);
  assert.equal(limit(s, "2026-11-03"), 60);
});
test("journal replay preserves deferrals, legacy defaults and validation", () => {
  const s = blank(),
    profile = { ...road(s), deferred: [{ id: run(s).plan[0].id, until: "2026-11-03" }] };
  const event = {
    command: { action: "roadmap", id: randomUUID(), expected: 0, data: profile },
    at: new Date(base).toISOString(),
  };
  const restore = () => replay({ _id: "career@1", events: [event] });
  assert.notEqual(run(restore()).plan[0].topic, "java:types");
  assert.equal(run(restore(), [], base + day).plan[0].topic, "java:types");
  const rows = {
    topics: [],
    problems: [],
    notes: [],
    archives: [],
    activities: [],
    tutor: [],
    preferences: [],
    learning: [],
    interviews: [],
    theory: [],
    career: [{ _id: "career@1", events: [event] }],
  } as unknown as Rows;
  const restored = decodeBackup(makeBackup(rows, "memory"), "memory");
  assert.deepEqual(restored.career, rows.career);
  event.command.data.weekend = 999;
  assert.throws(restore);
});
test("exact aliases and sibling variants share one slot without duplicate credit", () => {
  for (const [alias, q] of canonical) {
    if (alias === q.id) continue;
    const family = inventory.get(q.id)?.family;
    assert.ok(family);
    const tasks = [alias, q.id, "changed"].map((id) => ({ id, family, minutes: 5 }) as Task);
    assert.equal(fit(tasks, [30], 30, new Set()).length, 1);
  }
});
test("six weeks with interruptions, overloaded reviews and tight budgets", () => {
  const records = Object.keys(probes)
    .slice(0, 45)
    .map((id) => answer(id, null, "initial", base - delay));
  records.push(answer("db:relational", null, "initial", base, true));
  const s: State = blank(),
    seen = new Map<string, number>();
  for (let i = 0; i < 42; i++) {
    if ((i >= 3 && i < 6) || (i >= 16 && i < 30)) continue;
    const n = [5, 15, 20, 30, 45, 60, 120][i % 7];
    s.availability.minutes = n;
    const now = base + i * day,
      cards = [task("dsa", 5)],
      result = run(s, records, now, cards);
    assert.deepEqual(run(s, records, now, cards).plan, result.plan);
    assert.ok(result.plan.reduce((n, t) => n + t.minutes, 0) <= n);
    assert.ok(result.due >= 45);
    assert.equal(new Set(result.plan.map((t) => t.family ?? t.id)).size, result.plan.length);
    for (const t of result.plan) {
      assert.ok(t.finish && t.reason && t.href);
      seen.set(t.lane, 1 + (seen.get(t.lane) ?? 0));
    }
    if (i < 7) console.log(n, result.plan.map((x) => x.lane).join(","));
  }
  for (const lane of ["DSA", "Repair", "Revision", "Learn"]) assert.ok(seen.has(lane));
  console.log("25 active days", Object.fromEntries(seen));
});

test("four-week returning learner advances only from fresh saved evidence", () => {
  const s = blank(),
    records = new Map<string, Progress>();
  const ids = new Set<string>();
  for (let i = 0; i < 28; i++) {
    const time = base + i * day;
    const result = run(s, [...records.values()], time, [task("parallel", 8)]);
    for (const entry of result.plan) {
      if (!entry.topic) continue;
      const t = journey.topics.get(entry.topic)!;
      if (entry.lane === "Learn") {
        assert.ok(t.prereqs.every((id) => ids.has(id)));
        if (!records.has(t.id)) {
          records.set(t.id, answer(t.id, null, "initial", time));
          ids.add(t.id);
        }
      }
      if (entry.href.endsWith("/transfer/delayed")) {
        const record = records.get(t.id)!;
        assert.ok(time - Date.parse(record.pilot!.initial.at) >= delay);
        records.set(t.id, answer(t.id, record, "delayed", time));
      }
    }
  }
  const held = [...records.values()].filter((r) => r.pilot?.delayed).length;
  console.log("28 days, synthetic matches", ids.size, "delayed", held);
  assert.ok(held > 5 && held < ids.size);
});
test("time presets and custom durations have no carry-over debt", () => {
  for (const n of [5, 15, 20, 30, 45, 60, 120, 17]) {
    const s = blank();
    s.availability.minutes = n;
    const result = run(s, [], base, [task("first", 8), task("second", 20)]);
    const planned = result.plan.reduce((sum, x) => sum + x.minutes, 0);
    assert.ok(planned <= n);
    assert.equal(result.plan[0].topic, "java:types");
  }
});

import { defaultStudyPreferences } from "../src/api/studyPreferences";
import { coaching } from "../src/theory/coaching";
import { diagnostic } from "../src/api/learning/recovery";
import { propose } from "../src/api/career/routes";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import { readiness } from "../src/api/career/readiness";
import { visibleItems } from "../src/api/learning/practiceCatalog";

const empty = {
  problems: [],
  theory: [],
  java: [],
  interviews: [],
  preferences: null,
  daily: { position: null, hub: null },
};
test("all objectives have bilingual coaching, a worked flow and a practice route", () => {
  assert.equal(journey.topics.size, 249);
  let narrated = 0;
  for (const id of journey.topics.keys()) {
    const c = coaching(id);
    assert.ok(
      c?.hi &&
        c.english &&
        c.diagram.result &&
        c.mistake &&
        c.prompt &&
        c.tradeoff &&
        c.example &&
        c.sources.length &&
        c.tradeoff !== c.beats?.at(-1)?.en &&
        c.options.length,
      id,
    );
    if (c.beats) narrated++;
    for (const probe of diagnostic(id))
      assert.ok(probe.target !== id && journey.topics.has(probe.target));
  }
  assert.equal(narrated, 235);
  assert.deepEqual(
    diagnostic("java:equality").map((x) => x.target),
    ["oop:object-contracts", "java:reference-copy"],
  );
});
test("default Tutor and weekly plan agree with Today, explicit choices and existing reservations win", () => {
  const s = blank(),
    now = new Date(base);
  s.availability.rules = [1, 2, 3, 4, 5].map((day) => ({
    day,
    start: "07:30",
    end: "08:00",
    kind: "Study" as const,
  }));
  const input = { ...empty, career: s };
  const tutor = recommend(input, defaults, now).cards;
  const week = propose(s, input, now, 7, "focused", 20, []);
  assert.equal(tutor[0].key, run(s).plan[0].href.slice(1));
  assert.equal(week.blocks[0].keys[0], tutor[0].key);
  const keys = week.blocks.flatMap((x) => x.keys);
  assert.equal(keys.length, new Set(keys).size);
  assert.ok(week.blocks.every((x) => x.minutes <= 20));
  assert.equal(run(s).weeklyCapacity, 150);
  const java = { ...defaults, subject: "java" as const, context: "backend" as const };
  assert.equal(
    propose(s, input, now, 7, "backend", 20, [], "java").blocks[0].keys[0],
    recommend(input, java, now).cards[0].key,
  );
  s.blocks.push(week.blocks[0]);
  assert.ok(!recommend(input, defaults, now).cards.some((c) => s.blocks[0].keys.includes(c.key)));
  console.log(
    "Weekly sample",
    week.blocks.map((x) => x.titles),
  );
});
test("midnight, travel and earlier interview deadlines change feasibility without rewriting progress", () => {
  const s = blank(),
    n = new Date("2026-11-01T18:30:00Z");
  assert.equal(s.availability.zone, "Asia/Kolkata");
  assert.equal(localDate(new Date(+n - 1), s.availability.zone), "2026-11-01");
  assert.equal(localDate(n, s.availability.zone), "2026-11-02");
  s.availability.zone = "America/New_York";
  assert.equal(run(s, [], +n).day, "2026-11-01");
  const plan = adaptive(
    s,
    { ...empty, preferences: { ...defaultStudyPreferences, interviewDate: "2026-11-03" } },
    [],
    n,
    null,
    null,
    [],
  );
  assert.equal(plan.deadline, "2026-11-03");
  assert.ok(plan.shortfall);
});
test("unseen, weak, subjective and retained families stay distinct", () => {
  const q = visibleItems.find((x) => x.topic === "project:incident")!;
  assert.ok(q);
  const skills = readiness(
    empty,
    { [q.id]: { count: 2, weak: true, seen: true, last: new Date(base).toISOString() } },
    new Set(),
    () => true,
    new Date(base),
  );
  assert.equal(skills.length, 10);
  assert.equal(skills.at(-1)?.weak, 1);
  assert.equal(skills.at(-1)?.matches, 0);
  assert.equal(skills[0].families, 0);
  assert.equal(skills[0].weak, 0);
});
test("a missed delayed response after a repair cannot grant retention", () => {
  const id = "java:scope";
  const repaired = answer(id, answer(id, null, "initial", base, true), "repair", base + 1);
  const later = answer(id, repaired, "delayed", base + delay + 2, false, "missed");
  const result = run(blank(), [later], base + delay + 2);
  assert.equal(result.summary[0].retained, 0);
  assert.ok(result.weak);
  assert.equal(result.week.forgotten, 1);
});
test("mixed success, help, failure and postponed work across six weeks", () => {
  const s = blank(),
    rows = new Map<string, Progress>(),
    times: number[] = [];
  const attempts = { missed: 0, assisted: 0, repair: 0, delayed: 0 };
  for (let i = 0; i < 42; i++) {
    if ((i >= 4 && i < 7) || (i >= 20 && i < 34)) continue;
    const now = base + i * day;
    const start = performance.now();
    const result = run(s, [...rows.values()], now, [task("dsa", 8)]);
    times.push(performance.now() - start);
    if (i % 9 === 0) continue;
    for (const t of result.plan) {
      if (!t.topic) continue;
      const id = t.topic,
        row = rows.get(id);
      if (!row && t.lane === "Learn") {
        const help = i % 3 === 0,
          miss = !help && i % 4 === 0;
        rows.set(id, answer(id, null, "initial", now, help, miss ? "missed" : "matched"));
        attempts.missed += Number(miss);
        attempts.assisted += Number(help);
      } else if (row && t.href.endsWith("/transfer/repair")) {
        rows.set(id, answer(id, row, "repair", now));
        attempts.repair++;
      } else if (row && t.href.endsWith("/transfer/delayed")) {
        rows.set(id, answer(id, row, "delayed", now));
        attempts.delayed++;
      }
    }
  }
  assert.ok(Object.values(attempts).every((n) => n > 0));
  console.log(
    "Mixed",
    attempts,
    "topics",
    rows.size,
    "p50/p95 ms",
    times.sort((a, b) => a - b)[12],
    times[23],
  );
});
