import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  evidenceSnapshot,
  problemAddress,
  type InsightSource,
} from "../src/api/dsaChallenge/insights";
import {
  applyChallenge,
  validChallengeCommand,
  type ChallengeSession,
} from "../src/api/dsaChallenge/session";
import { challengePacks } from "../src/api/dsaChallenge/content";
import { pilotOccurrences } from "../src/api/dsaPilot";
import { dsaInterviewRef } from "../src/api/interview/contract";
import {
  startInterview,
  updateInterview,
  validInterviewRecord,
  viewInterview,
} from "../src/api/interview/record";

const now = new Date("2026-11-10T00:00:00Z");
test("calibration uses explicit pre-answer ratings on fresh independent objective checks only", () => {
  const rows: InsightSource[] = challengePacks.map((pack, index) => {
    const seed = pilotOccurrences.find((p) => p.key === pack.anchor)!;
    const base: ChallengeSession = {
      id: randomUUID(),
      attemptId: randomUUID(),
      seed: 0,
      version: 1,
      content: pack.ref,
      startedAt: now.toISOString(),
      practiceOnly: index === 4,
      events: [],
    };
    const assisted =
      index === 5
        ? applyChallenge(
            base,
            { action: "blind-hint", revision: 0, operationId: randomUUID() },
            now,
          )!
        : base;
    const cmd = {
      revision: assisted.events.length,
      operationId: randomUUID(),
      action: "blind-answer" as const,
      choice:
        index % 2 === 0
          ? pack.blind.expected
          : pack.blind.choices.find((c) => c.id !== pack.blind.expected)!.id,
      preAnswerConfidence:
        index >= 6
          ? undefined
          : index < 2
            ? ("confident" as const)
            : ("uncertain" as const),
    };
    assert.ok(validChallengeCommand(cmd));
    const answer = applyChallenge(assisted, cmd, now)!;
    assert.equal(applyChallenge(answer, cmd, now), answer);
    return {
      _id: String(index),
      title: seed.title,
      platformUrl: seed.url,
      topic: { slug: seed.topic, name: seed.topic },
      problemKey: seed.key,
      status: "solved",
      challengeSessions: [answer],
    };
  });
  const before = structuredClone(rows);
  const summary = evidenceSnapshot(rows, now);
  assert.equal(summary.version, 1);
  assert.equal(summary.independent, 0);
  assert.equal(summary.solved, 10);
  assert.deepEqual(summary.calibration, {
    correctConfident: 1,
    incorrectConfident: 1,
    correctUncertain: 1,
    incorrectUncertain: 1,
  });
  assert.deepEqual(rows, before);
  assert.equal(JSON.stringify(summary).includes("expectedChoice"), false);
  assert.equal(
    validChallengeCommand({
      revision: 0,
      operationId: randomUUID(),
      action: "blind-hint",
      preAnswerConfidence: "confident",
    }),
    false,
  );
});
test("catalog URL comparison preserves platform paths while dropping tracking and LeetCode tabs", () => {
  assert.equal(
    problemAddress(
      "https://www.leetcode.com/problems/course-schedule/description/?q=x#discussion",
    ),
    "leetcode.com/problems/course-schedule",
  );
  assert.equal(
    problemAddress("https://codeforces.com/problemset/problem/1/A"),
    "codeforces.com/problemset/problem/1/A",
  );
  assert.equal(problemAddress("https://localhost:8080/secret"), undefined);
  assert.equal(problemAddress("https://private@example.test/path"), undefined);
  assert.equal(problemAddress("javascript:void(0)"), undefined);
});
test("timed DSA interview preserves independent first responses and a single post-session reflection", () => {
  const input = {
    id: randomUUID(),
    seed: 12,
    minutes: 5,
    mode: "mixed" as const,
    blind: true,
    content: dsaInterviewRef,
  };
  const start = startInterview(input, now, []);
  assert.deepEqual(
    startInterview({ ...input, id: randomUUID() }, now, []).questionIds,
    start.questionIds,
  );
  assert.equal(start.questionIds.length, 5);
  const code = start.questionIds[3];
  const cmd = {
    questionId: code,
    revision: 0,
    operationId: randomUUID(),
    answer: "My first implementation",
  };
  const first = updateInterview(start, cmd, now);
  assert.equal(updateInterview(first, cmd, now), first);
  assert.throws(
    () => updateInterview(first, { ...cmd, operationId: randomUUID() }, now),
    /another tab/,
  );
  assert.throws(
    () =>
      updateInterview(
        first,
        { ...cmd, operationId: randomUUID(), revision: 1 },
        new Date(+now + 300000),
      ),
    /Time has ended/,
  );
  const second = updateInterview(
    first,
    {
      ...cmd,
      operationId: randomUUID(),
      revision: 1,
      answer: "Corrected boundary",
    },
    now,
  );
  assert.equal(viewInterview(second, now).results, undefined);
  const completed = updateInterview(
    second,
    { operationId: randomUUID(), revision: 2 },
    new Date(+now + 360000),
  );
  const reflect = {
    operationId: randomUUID(),
    revision: 3,
    questionId: "reflection",
    answer: "Test zero capacity.",
  };
  const final = updateInterview(completed, reflect, new Date(+now + 600000));
  assert.equal(updateInterview(final, reflect, now), final);
  assert.throws(
    () =>
      updateInterview(
        final,
        { ...reflect, operationId: randomUUID(), revision: 4 },
        now,
      ),
    /Reflection changed/,
  );
  assert.equal(validInterviewRecord(final), true);
  const view = viewInterview(final, now);
  assert.equal(view.firstAnswers?.[0].answer, cmd.answer);
  assert.equal(view.answers[0].answer, "Corrected boundary");
  assert.equal(view.results?.completion.elapsedMs, 300000);
  assert.equal(view.results?.completion.evaluation[3].evidence, "ungraded");
  assert.equal(view.answered, 1);
  assert.equal(view.reflection?.answer, reflect.answer);
  assert.notDeepEqual(
    startInterview({ ...input, id: randomUUID() }, now, [final]).questionIds,
    start.questionIds,
  );
  const replay = startInterview(
    { ...input, id: randomUUID(), replay: final._id },
    now,
    [],
    final,
  );
  assert.deepEqual(replay.questionIds, start.questionIds);
});
