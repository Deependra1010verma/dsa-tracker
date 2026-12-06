import assert from "node:assert/strict";
import test from "node:test";
import { topicSeeds, problemSeeds } from "../src/api/seed";
import { topicSeeds2, problemSeeds2 } from "../src/api/seed2";
import { topicSeeds3, problemSeeds3 } from "../src/api/seed3";
import { safeWebUrl } from "../src/api/webUrl";
import { studyWeek } from "../src/components/StudyPlan";
import { recommendPractice } from "../src/utils/studyRecommendations";
import { buildActivityInsights } from "../src/utils/activityUtils";
import {
  deriveRevisionState,
  advanceRevisionSchedule,
  initializeRevisionSchedule,
  type RevisionScheduleShape,
} from "../src/revision";
import type { ActivityRecord, Problem } from "../src/appTypes";

test("each curriculum entry resolves to its topic and a valid external URL", () => {
  for (const [topics, problems] of [
    [topicSeeds, problemSeeds],
    [topicSeeds2, problemSeeds2],
    [topicSeeds3, problemSeeds3],
  ] as const) {
    const slugs = new Set(topics.map((t) => t.slug));
    const keys = new Set<string>();
    for (const p of problems) {
      assert.ok(slugs.has(p.topicSlug), p.title);
      assert.ok(safeWebUrl(p.platformUrl), p.title);
      assert.ok(["Easy", "Medium", "Hard"].includes(p.difficulty));
      const key =
        p.topicSlug +
        ":" +
        p.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      assert.ok(!keys.has(key), key);
      keys.add(key);
    }
  }
});

test("weekly totals use local Mondays, unique daily solves and reviews", () => {
  const now = new Date(2026, 11, 6, 15);
  function event(day: number, kind: ActivityRecord["kind"]) {
    return {
      kind,
      occurredAt: new Date(2026, 11, day, 9).toISOString(),
      problem: { _id: "a" },
      topic: { _id: "t" },
    } as ActivityRecord;
  }
  const history = [
    event(-1, "solved"),
    event(5, "solved"),
    event(5, "solved"),
    event(6, "revision"),
    event(6, "revisit"),
    event(7, "solved"),
  ];
  const week = studyWeek(history, now);
  assert.equal(week.total, 2);
  assert.equal(week.previous, 1);
  assert.deepEqual(
    week.days.map((d) => d.count),
    [0, 0, 0, 0, 0, 1, 1],
  );
  const insights = buildActivityInsights(
    [event(4, "solved"), event(5, "revision")],
    now,
  );
  assert.equal(insights.currentStreak, 2);
  assert.equal(insights.bestStreak, 2);
});

test("calendar due dates cross month boundaries and the final review closes the schedule", () => {
  const p: RevisionScheduleShape = { status: "solved" };
  initializeRevisionSchedule(p, new Date(2026, 0, 31, 20), [1, 3]);
  assert.equal(
    deriveRevisionState(p, new Date(2026, 1, 1, 1), [1, 3]).isDue,
    true,
  );
  advanceRevisionSchedule(p, new Date(2026, 1, 1, 10), [1, 3]);
  assert.equal(
    deriveRevisionState(p, new Date(2026, 1, 2), [1, 3]).daysAway,
    2,
  );
  advanceRevisionSchedule(p, new Date(2026, 1, 4), [1, 3]);
  assert.equal(deriveRevisionState(p).isComplete, true);
});


test("the daily plan balances Graphs and DP by recent solves and preserves roadmap order", () => {
  function candidate(id: string, slug: string, order: number, roadmapOrder: number) {
    return { _id: id, title: id, status: "unsolved", roadmapOrder, topic: { _id: slug, slug, order } } as Problem;
  }
  const foundation = candidate("foundation", "foundation", 1, 1);
  const graph = candidate("graph", "graph", 12, 1);
  const lateGraph = candidate("advanced graph", "graph", 12, 6);
  const dp = candidate("dp", "dynamic-programming", 18, 1);
  const clock = { now: new Date("2025-01-06T22:00:00+05:30"), timeZone: "Asia/Kolkata" };
  const problems = [lateGraph, dp, graph, foundation];
  const recentGraph = { kind: "solved", occurredAt: "2025-01-05T15:00:00+05:30", problem: { _id: "earlier" }, topic: { _id: "graph" } } as ActivityRecord;
  assert.equal(recommendPractice(problems, [], clock, "graphs-dp").next?.problem._id, graph._id);
  assert.equal(recommendPractice(problems, [recentGraph], clock, "graphs-dp").next?.problem._id, dp._id);
  assert.equal(recommendPractice(problems, [], clock, "roadmap").next?.problem._id, foundation._id);
});
