import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { javaGenericsRef, javaOrderingRef } from "../src/api/learning/identity";
import { genericsExerciseIds, initialTypeScenario, predictionFor, predictionLabels, typePlaygroundCases, typeScenario } from "../src/api/learning/javaGenerics";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, recordLearning, validAttemptInput, validLearningRecord } from "../src/api/learning/record";

test("playground distinguishes fatal diagnostics, raw warnings, successful execution and later cast failures", () => {
  const cases = typePlaygroundCases();
  assert.equal(cases.length, 126);
  assert.equal(new Set(cases.map((scenario) => typeScenario(scenario).source)).size, 126);
  assert.deepEqual(new Set(cases.map((scenario) => predictionFor(typeScenario(scenario).expected))), new Set(Object.keys(predictionLabels)));
  const outcome = (...args: Parameters<typeof typeScenario>) => typeScenario(...args).expected;
  assert.equal(outcome(initialTypeScenario).compile, "error");
  assert.deepEqual(outcome({ backing: "integers", view: "producer", operation: "read-number" }), {
    compile: "success", warnings: [], output: "4",
  });
  assert.deepEqual(outcome({ backing: "integers", view: "unknown", operation: "add-null" }), {
    compile: "success", warnings: [], output: "[4, null]",
  });
  assert.equal(outcome({ backing: "objects", view: "consumer", operation: "read-number" }).compile, "error");
  assert.equal(outcome({ backing: "objects", view: "consumer", operation: "add-double" }).compile, "error");
  assert.deepEqual(outcome({ backing: "objects", view: "consumer", operation: "add-integer" }), {
    compile: "success", warnings: [], output: "[legacy, 7]",
  });
  assert.equal(predictionFor(outcome({ backing: "integers", view: "raw", operation: "add-double" })), "warned");
  assert.equal(predictionFor(outcome({ backing: "numbers", view: "producer", operation: "cast-integer" })), "exception");
  assert.equal(predictionFor(outcome({ backing: "numbers", view: "raw", operation: "cast-integer" })), "warned-exception");
});

test("generics seeds replay and evidence kinds remain distinct", () => {
  const answers = [predictionLabels.rejected, predictionLabels.success, predictionLabels["warned-exception"]];
  const sources = answers.map((answer, seed) => {
    const input = { operationId: randomUUID(), exerciseId: "wildcard-variant", seed, answer };
    const exercise = exerciseFor(javaGenericsRef, input.exerciseId, seed);
    assert.deepEqual(exercise, exerciseFor(javaGenericsRef, input.exerciseId, seed));
    assert.ok(validAttemptInput(input, javaGenericsRef));
    assert.equal(validAttemptInput(input, javaOrderingRef), false);
    assert.equal(validAttemptInput({ ...input, seed: 3 }, javaGenericsRef), false);
    assert.equal(assess(input, javaGenericsRef), "correct");
    assert.equal(assess({ ...input, answer: predictionLabels.warned }, javaGenericsRef), "incorrect");
    return exercise?.source;
  });
  assert.equal(new Set(sources).size, 3);
  for (const exerciseId of genericsExerciseIds) {
    const exercise = exerciseFor(javaGenericsRef, exerciseId, 0)!;
    const attempt = { operationId: randomUUID(), exerciseId, seed: 0, answer: exercise.expected ?? exercise.options?.[0] ?? "Free text" };
    const evidence = exercise.mode === "response" ? "ungraded" : exercise.mode === "rubric" ? "self-assessed" : "correct";
    assert.equal(assess(attempt, javaGenericsRef), evidence);
  }
  const attempt = { operationId: randomUUID(), exerciseId: "wildcard-variant", seed: 2, answer: answers[2] };
  const stored = recordLearning(null, "attempt", attempt, new Date("2026-10-07T06:00:00.000Z"), "Asia/Kolkata", javaGenericsRef);
  assert.equal(validLearningRecord(stored), true);
  assert.equal(validLearningRecord({ ...stored, _id: javaOrderingRef }), false);
});
