import assert from "node:assert/strict";
import test from "node:test";
import type { ActivityRecord, Problem } from "../src/appTypes";
import { getRevisionState } from "../src/utils/problemUtils";
import { rankDueReviews, recommendPractice, selectStudySteps } from "../src/utils/studyRecommendations";
import { summarizeStudyEvidence } from "../src/api/studyEvidence";
import type { ReviewOutcome } from "../src/api/reviewOutcome";

const clock = { now: new Date("2026-04-15T20:00:00Z"), timeZone: "Asia/Kolkata" };
const graph = { _id: "graph", name: "Graphs", slug: "graph", order: 1, targetCount: 10, description: "", accent: "" };
const dp = { ...graph, _id: "dp", name: "Dynamic programming", slug: "dynamic-programming", order: 2 };
const recall = (outcome: ReviewOutcome, reviewedAt = "2026-04-12T10:00:00Z", operationId = outcome as string) =>
  ({ outcome, reviewedAt, operationId });

function problem(id: string, patch: Partial<Problem> = {}): Problem {
  return {
    _id: id, title: id, topic: graph, platformName: "Practice", platformUrl: "https://example.org/" + id,
    difficulty: "Medium", status: "unsolved", shortNote: "", revisionCount: 0,
    tags: [], priority: 0, isPinned: false, updatedAt: "2026-04-03T10:00:00Z", ...patch,
  };
}

function due(id: string, patch: Partial<Problem> = {}) {
  return problem(id, { status: "solved", nextRevisionAt: "2026-04-15T20:00:00Z", ...patch });
}

function ranked(...problems: Problem[]) {
  return rankDueReviews(problems.map((p) => ({ problem: p, state: getRevisionState(p, clock.now) })), clock);
}

test("due reviews prioritize failed recall, hints and overdue work without grading history", () => {
  const failed = due("failed", { confidence: "independent", reviewOutcomes: [recall("could-not-recall")] });
  const hinted = due("hinted", { reviewOutcomes: [recall("with-hint")] });
  const independent = due("independent", { confidence: "needs-practice", reviewOutcomes: [recall("independent")] });
  const history = due("legacy", { revisionCount: 3, lastRevisionAt: "2026-04-07T10:00:00Z" });
  const overdue = due("overdue", { nextRevisionAt: "2026-04-06T20:00:00Z" });
  const future = due("future", { nextRevisionAt: "2026-04-16T20:00:00Z" });
  const closed = due("closed", { revisionCompletedAt: "2026-04-12T10:00:00Z" });
  const today = due("today", { revisionCount: 1, lastRevisionAt: "2026-04-15T18:45:00Z" });
  const inputs = [history, failed, future, hinted, closed, overdue, today, independent];
  const before = structuredClone(inputs);
  const order = ranked(...inputs);
  assert.deepEqual(order.map(({ problem: p }) => p._id), ["overdue", "failed", "hinted", "independent", "legacy"]);
  assert.equal(order[0].reason, "Overdue by 9 days");
  assert.match(order[1].reason, /Could not recall/);
  assert.match(order[2].reason, /Needed a hint/);
  assert.match(order[3].reason, /Recalled independently/);
  assert.equal(order[4].reason, "Due today");
  assert.equal(order[3].score, order[4].score);
  assert.deepEqual(order, ranked(...inputs.toReversed()));
  assert.deepEqual(inputs, before);
});

test("evidence is tied to the newest explicit signal and distinguishes repeated independent recall", () => {
  const repeated = [recall("independent"), recall("independent", "2026-04-10T09:00:00Z", "earlier")];
  const strong = due("strong", { reviewOutcomes: repeated, confidence: "needs-practice" });
  const legacy = due("unknown");
  const attempt = { id: "attempt", finishedAt: "2026-04-14T09:00:00Z", outcome: "Unsuccessful" } as const;
  const weakened = due("weakened", { reviewOutcomes: repeated, studyEvidence: summarizeStudyEvidence({ reviewOutcomes: repeated, attempts: [attempt] }, clock.now) });
  const weak = due("weak", { reviewOutcomes: [recall("could-not-recall"), ...repeated.map((entry) => ({ ...entry, reviewedAt: "2026-04-09T10:00:00Z" }))] });
  assert.deepEqual(ranked(legacy, strong, weakened, weak).map((row) => row.score), [24, 10, 0, -10]);
  assert.match(ranked(strong)[0].reason, /two separate days/);
  const sameDay = due("same-day", {
    reviewOutcomes: [recall("independent", "2026-04-12T19:00:00Z"), recall("independent", "2026-04-13T10:00:00Z", "other")],
  });
  assert.equal(ranked(sameDay)[0].score, 0);
  assert.equal(recommendPractice([{ ...strong, status: "unsolved" }], [], clock, "roadmap").next, undefined);
});

test("practice covers relevant Graph and DP gaps, prerequisites and stable ties", () => {
  const foundational = problem("BFS basics", { pattern: "BFS" });
  const missing = problem("Unavailable DP", { topic: dp, pattern: "Tabulation", prerequisites: [{ title: "External exercise" }] });
  const advanced = problem("Advanced BFS", { pattern: "BFS", prerequisites: [{ title: foundational.title, platformUrl: foundational.platformUrl + "/" }] });
  const warm = problem("Warm-up DP", { topic: dp, pattern: "Tabulation", prerequisites: [{ title: "Optional warmup", kind: "warmup" }] });
  const patternGap = problem("DP recall", { topic: dp, pattern: "Tabulation", status: "solved", reviewOutcomes: [recall("with-hint")] });
  const candidates = [missing, advanced, foundational, warm, patternGap];
  const input = structuredClone(candidates);
  const recommendation = recommendPractice(candidates, [], clock, "graphs-dp");
  assert.equal(recommendation.next?.problem._id, warm._id);
  assert.match(recommendation.next!.reason, /Tabulation after recent recall/);
  assert.equal(recommendation.blocked, 2);
  assert.equal(recommendPractice(candidates, [], clock, "graphs-dp", "bfs").next?.problem._id, foundational._id);
  assert.equal(recommendPractice([{ ...foundational, status: "solved" }, advanced], [], clock, "graph", "bfs").next?.problem._id, advanced._id);
  assert.equal(recommendPractice([missing], [], clock, "graphs-dp").next, undefined);
  assert.deepEqual(candidates, input);

  const tied = [problem("z", { title: "Same title" }), problem("a", { title: "Same title" })];
  assert.equal(recommendPractice(tied, [], clock, "roadmap").next?.problem._id, "a");
  assert.deepEqual(recommendPractice(tied, [], clock, "roadmap"), recommendPractice(tied.toReversed(), [], clock, "roadmap"));
  assert.equal(recommendPractice([], [], clock, "graphs-dp").next, undefined);
});

test("practice responds to confirmed attempts and short sessions preserve a useful fallback", () => {
  const a = problem("Graph exercise", { pattern: "BFS" });
  const b = problem("DP exercise", { topic: dp, pattern: "Tabulation" });
  const tried = {
    ...b, studyEvidence: {
      attempt: { outcome: "Unsuccessful", finishedAt: "2026-04-15T10:00:00Z" } as const,
    },
  };
  assert.equal(recommendPractice([b, a], [], clock, "graphs-dp").next?.problem._id, a._id);
  const practice = recommendPractice([a, tried], [], clock, "graphs-dp").next;
  assert.match(practice!.reason, /unsuccessful/);
  assert.equal(practice?.problem._id, b._id);
  const [review] = ranked(due("Review"));
  assert.deepEqual(selectStudySteps(review, practice).map(({ kind }) => kind), ["review", "practice"]);
  assert.deepEqual(selectStudySteps(review, practice, true).map(({ kind }) => kind), ["review"]);
  assert.deepEqual(selectStudySteps(undefined, practice, true).map(({ kind }) => kind), ["practice"]);
});

test("study-day boundary and solve deduplication are deterministic across browser zones and shuffled activity", () => {
  const point = due("boundary", { nextRevisionAt: "2026-04-15T19:00:00Z", revisionCount: 1, lastRevisionAt: "2026-04-15T12:00:00Z" });
  const item = { problem: point, state: getRevisionState(point, clock.now) };
  assert.equal(rankDueReviews([item], clock).length, 1);
  assert.equal(rankDueReviews([item], { ...clock, timeZone: "UTC" }).length, 0);

  const event = (topic: typeof graph, occurredAt: string) =>
    ({ kind: "solved", occurredAt, problem: { _id: "moved" }, topic } as ActivityRecord);
  const history = [event(dp, "2026-04-14T10:00:00Z"), event(graph, "2026-04-13T09:00:00Z")];
  const problems = [problem("A"), problem("B", { topic: dp })];
  assert.deepEqual(recommendPractice(problems, history, clock, "graphs-dp"),
    recommendPractice(problems.toReversed(), history.toReversed(), clock, "graphs-dp"));
  assert.equal(recommendPractice(problems, history, clock, "graphs-dp").next?.problem._id, "A");
});
