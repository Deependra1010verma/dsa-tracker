import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { javaConcurrentCollectionsRef, javaInternalsRef } from "../src/api/learning/identity";
import { bucketExperiment, capacityExperiment, costExperiment, internalsExerciseIds } from "../src/api/learning/javaInternals";
import { concurrentExerciseIds, counterExperiment, queueExperiment } from "../src/api/learning/javaConcurrentCollections";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, validAttemptInput } from "../src/api/learning/record";

test("capacity growth separates default and explicit zero and stops at the correct threshold", () => {
  assert.deepEqual(capacityExperiment("default", 0).steps, [{ size: 0, capacity: 0, copied: 0 }]);
  assert.equal(capacityExperiment("zero", 1).capacity, 1);
  assert.equal(capacityExperiment("three", 3).answer, "No capacity change");
  assert.equal(capacityExperiment("three", 4).capacity, 4);
  assert.equal(capacityExperiment("default", 10).copied, 0);
  assert.deepEqual(capacityExperiment("default", 16).steps.at(-1), { size: 16, capacity: 22, copied: 25 });
});

test("HashMap model separates load growth, bin-triggered growth, replacement and treeification", () => {
  assert.deepEqual(bucketExperiment("spread", 16).steps.slice(-2).map(({ capacity, size, bucket }) =>
    [capacity, size, bucket]), [[16, 12, 11], [32, 13, 12]]);
  const small = bucketExperiment("collide", 16).steps;
  assert.deepEqual(small.slice(7).map(({ capacity, tree }) => [capacity, tree]),
    [[16, false], [32, false], [64, false], [64, true]]);
  assert.equal(bucketExperiment("collide", 64).steps[8].tree, true);
  const replacement = bucketExperiment("replace", 4).steps;
  // Spreading raw hash -1 clears the low sixteen bits and places key 4 in bucket 0 too.
  assert.deepEqual(replacement.at(-1), { put: 5, id: 1, capacity: 8, size: 4, bucket: 0, entries: [1, 3, 4], tree: false });
});

test("cost counts represent links or shifts and handoff outcomes use only the forced order", () => {
  assert.deepEqual(costExperiment(8, "middle", "remove"),
    { index: 4, shifts: 3, hops: 3, from: "tail", answer: "Both", sizeAfter: 7 });
  assert.equal(costExperiment(1, "first", "remove").answer, "Neither");
  assert.equal(costExperiment(17, "last", "remove").shifts, 0);
  assert.equal(costExperiment(17, "middle", "read").hops, 8);
  assert.equal(counterExperiment("refund", "separate").output, "total=4");
  assert.equal(counterExperiment("refund", "atomic").output, "total=1");
  assert.match(queueExperiment(1, "late").output, /false.*\ntake=A\npending=empty/);
  assert.match(queueExperiment(1, "early").output, /true.*\ntake=A\npending=B/);
  assert.equal(queueExperiment(2, "late").output, queueExperiment(2, "early").output);
});

test("each lesson replays its three versioned seeds and preserves evidence boundaries", () => {
  for (const [ref, seeded, ids, answers] of [
    [javaInternalsRef, "list-operation-variant", internalsExerciseIds, ["0/1", "4/7", "0/16"]],
    [javaConcurrentCollectionsRef, "handoff-variant", concurrentExerciseIds, [
      "offer B=false\ntake=A\npending=empty", "offer B=true\ntake=A\npending=B", "offer B=true\ntake=A\npending=B",
    ]],
  ] as const) {
    const sources = new Set();
    for (const [seed, answer] of answers.entries()) {
      const question = exerciseFor(ref, seeded, seed)!;
      assert.deepEqual(question, exerciseFor(ref, seeded, seed));
      sources.add(question.source);
      const attempt = { operationId: randomUUID(), exerciseId: seeded, seed, answer };
      assert.ok(validAttemptInput(attempt, ref));
      assert.equal(validAttemptInput({ ...attempt, seed: 3 }, ref), false);
      assert.equal(assess(attempt, ref), "correct");
      assert.equal(assess({ ...attempt, answer: "unknown" }, ref), "incorrect");
    }
    assert.equal(sources.size, 3);
    for (const exerciseId of ids) {
      const question = exerciseFor(ref, exerciseId, 0)!;
      const attempt = { operationId: randomUUID(), exerciseId, seed: 0,
        answer: question.expected ?? question.options?.[0] ?? "My interview explanation" };
      assert.ok(validAttemptInput(attempt, ref));
      assert.equal(assess(attempt, ref), question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
    }
  }
});
