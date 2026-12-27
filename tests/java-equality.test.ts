import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { compareBackup, decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { javaCollectionsRef, javaEqualityRef } from "../src/api/learning/identity";
import { equalityExerciseIds, hashExperiment, hashExperimentExamples } from "../src/api/learning/javaEquality";
import { exerciseFor } from "../src/api/learning/lessons";
import { lessonResponse, assess, recordLearning, validAttemptInput, validLearningRecord } from "../src/api/learning/record";

const zone = "Asia/Kolkata";

test("hash-key experiment reproduces the two verified Java runs", () => {
  const changedKey = hashExperiment("mutable");
  assert.deepEqual(changedKey.stored, { key: "Customer number 1", value: "profile", routing: { hash: 1, bucket: 1 } });
  assert.deepEqual(changedKey.probe, { key: "Customer number 2", value: "profile", routing: { hash: 2, bucket: 2 } });
  assert.equal(changedKey.found, false);
  assert.equal(changedKey.output, hashExperimentExamples.mutable.output);
  const changedValue = hashExperiment("stable");
  assert.equal(changedValue.stored.key, changedValue.probe.key);
  assert.equal(changedValue.stored.routing, null);
  assert.equal(changedValue.probe.routing, null);
  assert.notEqual(changedValue.stored.value, changedValue.probe.value);
  assert.equal(changedValue.found, true);
  assert.equal(changedValue.output, hashExperimentExamples.stable.output);
});

test("all equality exercises replay and grade against their own immutable version", () => {
  const outputs = ["first\n2", "second\n2", "null\n1"];
  const sources = outputs.map((answer, seed) => {
    const item = { operationId: randomUUID(), exerciseId: "collision-invoices", answer, seed };
    assert.ok(validAttemptInput(item, javaEqualityRef));
    assert.equal(validAttemptInput(item, javaCollectionsRef), false);
    const question = exerciseFor(javaEqualityRef, item.exerciseId, seed);
    assert.deepEqual(question, exerciseFor(javaEqualityRef, item.exerciseId, seed));
    assert.equal(assess(item, javaEqualityRef), "correct");
    assert.equal(assess({ ...item, answer: "other\n2" }, javaEqualityRef), "incorrect");
    assert.equal(validAttemptInput({ ...item, seed: 3 }, javaEqualityRef), false);
    return question?.source;
  });
  assert.equal(new Set(sources).size, 3);
  for (const exerciseId of equalityExerciseIds) {
    const question = exerciseFor(javaEqualityRef, exerciseId, 0)!;
    const input = { operationId: randomUUID(), exerciseId, seed: 0, answer: question.expected ?? question.options?.[0] ?? "Free text" };
    const evidence = question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct";
    assert.equal(assess(input, javaEqualityRef), evidence);
    assert.ok(validAttemptInput(input, javaEqualityRef));
  }
  assert.equal(exerciseFor(javaEqualityRef, "debug-customer", 2), undefined);
  assert.equal(exerciseFor(javaCollectionsRef, "seeded-counter", 1)?.expected, "{save=3, view=2}");
});

test("v4 preserves legacy and new lesson records and rejects cross-lesson anchors", () => {
  const at = new Date("2026-11-10T08:00:00.000Z");
  const old = recordLearning(null, "attempt",
    { operationId: randomUUID(), exerciseId: "seeded-counter", seed: 1, answer: "{save=3, view=2}" }, at, zone);
  const current = recordLearning(null, "attempt",
    { operationId: randomUUID(), exerciseId: "collision-invoices", seed: 2, answer: "null\n1" }, at, zone, javaEqualityRef);
  const outcome = { operationId: randomUUID(), outcome: "independent" as const, attemptId: current.attempts[0].operationId };
  const reviewed = recordLearning(current, "review", outcome, at, zone);
  assert.throws(() => recordLearning(current, "review", { ...outcome, attemptId: old.attempts[0].operationId }, at, zone), /evidence for this review changed/);
  assert.equal(validLearningRecord({ ...reviewed, reviews: [{ ...reviewed.reviews[0], attemptId: old.attempts[0].operationId }] }), false);
  const rows: Rows = { topics: [], problems: [], notes: [], archives: [], activities: [], tutor: [], preferences: [], learning: [old], interviews: [], theory: [] };
  const legacyV4 = makeBackup(rows, "memory", { version: 4 });
  const decoded = decodeBackup(legacyV4, "memory");
  assert.deepEqual(decoded, rows);
  const full = { ...rows, learning: [old, reviewed] };
  assert.deepEqual(decodeBackup(makeBackup(full, "memory"), "memory"), full);
  assert.equal(compareBackup(full, decoded).report.skipped, 1);
  assert.deepEqual(compareBackup(decoded, full).additions.learning, [reviewed]);
  assert.throws(() => makeBackup({ ...rows, learning: [old, old] }, "memory"), /duplicate/);
});

test("lesson keys stay server-side until this exact exercise and seed have a saved attempt", () => {
  assert.deepEqual(lessonResponse(javaEqualityRef,null),{record:null});
  const current = recordLearning(null,"attempt",
    {operationId:randomUUID(),exerciseId:"collision-invoices",seed:2,answer:"null\n1"},
    new Date(), "Asia/Kolkata", javaEqualityRef);
  const {feedback}=lessonResponse(javaEqualityRef,current);
  assert.deepEqual(Object.keys(feedback!),["collision-invoices/2"]);
  assert.ok(feedback!["collision-invoices/2"].recallPrompt);
  assert.ok(feedback!["collision-invoices/2"].recallAnswer);
  assert.equal(feedback!["collision-invoices/2"].explanation,exerciseFor(javaEqualityRef,"collision-invoices",2)?.explanation);
  assert.ok(!("feedback" in current));
});
