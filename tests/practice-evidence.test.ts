import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import { readFileSync } from "node:fs";
import { type Attempt, type MistakeCategory, validAttempt, validNewAttempt } from "../src/api/attempt";
import { pilotOccurrence, pilotOccurrences } from "../src/api/dsaPilot";
import { problemSeeds } from "../src/api/seed";
import { summarizePractice } from "../src/api/practiceEvidence";
import { mistakeFollowUps } from "../src/utils/studyRecommendations";

test("pilot entries resolve to sixteen existing Set 1 occurrences and exclude URL and custom copies", () => {
  assert.equal(new Set(pilotOccurrences.map(({ key }) => key)).size, 16);
  for (const topic of ["graph", "dynamic-programming"]) assert.equal(pilotOccurrences.filter((row) => row.topic === topic).length, 6);
  const published = readFileSync(new URL("../docs/dsa-intelligence-backlog.md", import.meta.url), "utf8");
  for (const entry of pilotOccurrences) {
    const seed = problemSeeds.find(({ topicSlug, title, platformUrl }) => topicSlug === entry.topic && title === entry.title && platformUrl === entry.url)!;
    assert.ok(seed);
    const legacy = { ...seed, topic: { slug: seed.topicSlug } };
    const key = seed.topicSlug + ":" + seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    assert.equal(pilotOccurrence(legacy)?.key, key);
    assert.equal(pilotOccurrence({ ...legacy, isSeeded: false, problemKey: key }), undefined);
    assert.equal(pilotOccurrence({ ...legacy, topic: { slug: "set2-graph" } }), undefined);
    const stableId = createHash("sha256").update(key).digest("hex").slice(0, 24);
    assert.ok(published.includes("| `" + key + "` | `" + stableId + "` |"));
  }
});

test("reports distinguish unknown hints, history and corrected or dismissed mistakes", () => {
  const startedAt = "2026-11-01T10:00:00.000Z";
  const finishedAt = "2026-11-01T10:20:00.000Z";
  const old: Attempt = { id: randomUUID(), startedAt, finishedAt, outcome: "Optimal solution", hints: 3, lesson: "Older note" };
  const report: Attempt = { id: randomUUID(), startedAt, finishedAt, outcome: "Solved with hints", hints: 0, lesson: "", report: { source: "learner" } };
  assert.ok(validNewAttempt(report));
  assert.ok(validAttempt(old));
  assert.equal(validNewAttempt({ ...report, report: { source: "learner", hintCount: 0 } }), false);
  const edit = (revision: number, categories: MistakeCategory[], at = finishedAt) =>
    ({ revision, categories, operationId: randomUUID(), at, source: "learner" as const, note: "" });
  const graph = { ...report, mistakeEdits: [edit(0, ["pattern"]), edit(1, ["edge"])] };
  const dp = { ...report, id: randomUUID(), mistakeEdits: [edit(0, ["edge"])] };
  const dismissed = { ...report, id: randomUUID(), mistakeEdits: [edit(0, ["edge"]), edit(1, [])] };
  assert.ok(validAttempt(graph));
  assert.equal(validAttempt({ ...graph, mistakeEdits: graph.mistakeEdits.slice(1) }), false);
  assert.equal(validAttempt({ ...report, mistakeEdits: [edit(0, ["edge", "edge"])] }), false);
  const left = { id: "graph", title: "Grid walk", topic: "graph", ...summarizePractice([old, graph, dismissed]) };
  const right = { id: "dp", title: "Bounds", topic: "dynamic-programming", ...summarizePractice([dp]) };
  const blank = { id: "blank", title: "Unseen", topic: "graph", ...summarizePractice([old]) };
  assert.equal(blank.reports, 0);
  assert.equal(left.reports, 2);
  assert.deepEqual(left.mistakes, [{ category: "edge", attempts: 1, lastAt: finishedAt, lastAttemptId: graph.id }]);
  const ranked = mistakeFollowUps([right, left, blank]);
  assert.equal(ranked[0].attempts, 2);
  assert.equal(ranked[0].target.id, right.id);
  assert.deepEqual(mistakeFollowUps([blank, left, right]), ranked);
});

test("future provenance has a portable shape and never substitutes for a learner outcome", async () => {
  const { evidenceKinds, observationFrom, validObservation } = await import("../src/api/attemptEvidence");
  const { decodeBackup, makeBackup } = await import("../src/api/backup");
  const { summarizeStudyEvidence } = await import("../src/api/studyEvidence");
  const timestamp = "2026-11-01T10:20:00.000Z";
  const now = new Date(timestamp);
  const extension = observationFrom({
    version: 1, operationId: randomUUID(), eventId: "opaque-session", kind: "problem-selected",
  }, { source: "browser-extension", producer: "capture-v1" }, now)!;
  const judge = observationFrom({
    version: 1, operationId: randomUUID(), eventId: "opaque-submission", kind: "judge-verdict", result: "accepted", observedAt: timestamp,
  }, { source: "external-judge", producer: "authorized-adapter-v1" }, now)!;
  const cpp = observationFrom({
    version: 1, operationId: randomUUID(), eventId: "opaque-run", kind: "cpp-run-result", result: "passed",
  }, { source: "local-cpp", producer: "paired-runner-v1" }, now)!;
  assert.equal(extension.assurance, evidenceKinds["problem-selected"].assurance);
  assert.equal(judge.assurance, "provider-verified");
  assert.equal(cpp.assurance, "local-reported");
  assert.equal(observationFrom(judge, { source: "browser-extension", producer: "capture-v1" }, now), undefined);
  assert.equal(validObservation({ ...cpp, result: "accepted" }), false);
  assert.equal(validObservation({ ...judge, version: 2 }), false);

  const observed: Attempt = { id: randomUUID(), startedAt: timestamp, finishedAt: timestamp, outcome: "Unreported", hints: 0, lesson: "",
    evidence: [extension, judge, cpp] };
  assert.ok(validAttempt(observed));
  assert.equal(validNewAttempt(observed), false);
  assert.equal(summarizePractice([observed]).reports, 0);
  assert.equal(summarizeStudyEvidence({ attempts: [observed] }, now), undefined);

  const stored = { topics: [{ _id: "topic", name: "Graph", slug: "graph" }], problems: [{
    _id: "problem", title: "Number of Islands", topic: "topic", status: "unsolved", difficulty: "Medium", tags: [],
    platformName: "LeetCode", platformUrl: "https://leetcode.com/problems/number-of-islands/", attempts: [observed],
  }], archives: [], activities: [], notes: [], tutor: [], preferences: [], learning: [], interviews: [], theory: [] };
  const snapshot = makeBackup(stored, "memory");
  assert.deepEqual(snapshot.features, ["attempt-observations-v1"]);
  assert.deepEqual(decodeBackup(snapshot, "memory"), stored);
  assert.throws(() => makeBackup(stored, "memory", { version: 4 }), /Versioned attempt observations require a version 5/);
  const duplicate = { ...observed, id: randomUUID() };
  assert.throws(() => makeBackup({ ...stored, problems: [{ ...stored.problems[0], attempts: [observed, duplicate] }] }, "memory"),
    /Duplicate attempt observations/);
  const legacy = { ...stored, problems: [{ ...stored.problems[0], attempts: [{ ...observed, outcome: "Incomplete", evidence: undefined,
    report: { source: "learner" } }].map(({ evidence: _evidence, ...row }) => row) }] };
  const legacyFile = makeBackup(legacy, "memory");
  assert.deepEqual(legacyFile.features, ["learner-attempt-evidence-v1"]);
  assert.deepEqual(decodeBackup(legacyFile, "memory"), legacy);
});
