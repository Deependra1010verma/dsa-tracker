import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { javaIterationRef, javaViewsRef, javaGenericsRef } from "../src/api/learning/identity";
import { copyExperiment, copyPlaygroundExamples, viewsExerciseIds } from "../src/api/learning/javaViews";
import { iterationExperiment, iterationExerciseIds, iterationPlaygroundExamples } from "../src/api/learning/javaIteration";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, validAttemptInput } from "../src/api/learning/record";

test("copy experiments separate backed slots, shallow objects, independent values and undefined ranges", () => {
  assert.equal(copyPlaygroundExamples.length, 28);
  assert.equal(new Set(copyPlaygroundExamples.map((example) => example.className)).size, 28);
  assert.deepEqual(copyExperiment("wrapper", "grow").output.split("\n").slice(1), [
    "[queued, running, review, done]", "[queued, running, review, done]",
  ]);
  assert.equal(copyExperiment("array", "replace").answer, "both");
  assert.equal(copyExperiment("array", "grow").answer, "rejected");
  assert.equal(copyExperiment("snapshot", "replace").answer, "original");
  assert.equal(copyExperiment("snapshot", "edit").answer, "both");
  assert.equal(copyExperiment("snapshot", "append").answer, "rejected");
  assert.equal(copyExperiment("deep", "edit").answer, "original");
  assert.equal(copyExperiment("shallow", "append").answer, "result");
  assert.equal(copyExperiment("range", "append").output, "completed\n[queued, running, done, review]\n[queued, running, done]");
  const undefinedRange = copyExperiment("range", "grow");
  assert.equal(undefinedRange.answer, "undefinedRange");
  assert.match(undefinedRange.output, /range not inspected$/);
  assert.doesNotMatch(undefinedRange.source, /println\(result\)/);
});

test("iteration keeps portable behavior separate from observed early termination", () => {
  assert.equal(iterationPlaygroundExamples.length, 11);
  assert.equal(iterationExperiment("iteratorRemove").output, "completed\n[expired, active, queued]\n[active, queued]");
  assert.equal(iterationExperiment("twice").answer, "state");
  assert.equal(iterationExperiment("copyOnWriteRemove").answer, "unsupported");
  assert.equal(iterationExperiment("copyOnWrite").output, "completed\n[expired, active, queued]\n[expired, active, queued, retry]");
  const caught = iterationExperiment("removeFirst");
  const missed = iterationExperiment("removeMiddle");
  assert.equal(caught.answer, "failFast");
  assert.equal(missed.answer, "skipped");
  assert.equal(missed.output, "completed\n[expired, active]\n[expired, queued]");
  for (const observed of [caught, missed]) assert.match(observed.provenance, /Observed in OpenJDK 21/);
  assert.match(iterationExperiment("listIterator").provenance, /API contract/);
});

test("both lessons replay three independent seeds and preserve evidence kinds", () => {
  for (const [ref, seeded, exerciseIds] of [
    [javaViewsRef, "copy-variant", viewsExerciseIds],
    [javaIterationRef, "iteration-variant", iterationExerciseIds],
  ] as const) {
    const prompts = [0, 1, 2].map((seed) => {
      const question = exerciseFor(ref, seeded, seed)!;
      const input = { operationId: randomUUID(), exerciseId: seeded, seed, answer: question.expected! };
      assert.deepEqual(question, exerciseFor(ref, seeded, seed));
      assert.ok(validAttemptInput(input, ref));
      assert.equal(validAttemptInput(input, javaGenericsRef), false);
      assert.equal(validAttemptInput(input, ref === javaViewsRef ? javaIterationRef : javaViewsRef), false);
      assert.equal(validAttemptInput({ ...input, seed: 3 }, ref), false);
      assert.equal(assess(input, ref), "correct");
      return question.source;
    });
    assert.equal(new Set(prompts).size, 3);
    for (const exerciseId of exerciseIds) {
      const question = exerciseFor(ref, exerciseId, 0)!;
      const input = { operationId: randomUUID(), exerciseId, seed: 0, answer: question.expected ?? question.options?.[0] ?? "Free text" };
      assert.equal(assess(input, ref), question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
    }
  }
  assert.equal(exerciseFor(javaGenericsRef, "wildcard-variant", 2)?.expected, "Compiles with warnings, then throws");
});
