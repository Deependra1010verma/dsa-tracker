import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { javaCustomCollectorsRef, javaParallelRef } from "../src/api/learning/identity";
import { customCollectorExerciseIds, lifecycleCases, lifecycleExperiment } from "../src/api/learning/javaCustomCollectors";
import { parallelExerciseIds, reductionCases, reductionExperiment } from "../src/api/learning/javaParallel";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, validAttemptInput } from "../src/api/learning/record";

test("fixed reduction plans expose identity, associativity and compatibility defects", () => {
  assert.equal(reductionCases.length, 144);
  assert.equal(new Set(reductionCases.map((plan) => JSON.stringify(plan))).size, 144);
  for (const { dataset, width, tree } of reductionCases.filter(({ rule }) => rule === "sum")) {
    const experiment = reductionExperiment(dataset, "sum", width, tree);
    assert.equal(experiment.result, experiment.whole);
    assert.equal(experiment.merges.length, Math.max(0, experiment.partials.length - 1));
  }
  assert.equal(reductionExperiment("empty", "sum", 3, "right").result, 0);
  assert.equal(reductionExperiment("singleton", "sum", 1, "balanced").result, 7);
  assert.deepEqual(reductionExperiment("duplicates", "subtract", 2, "left").merges,
    [{ left: -6, right: -7, result: 1 }]);
  assert.equal(reductionExperiment("duplicates", "subtract", 1, "left").result, 5);
  assert.equal(reductionExperiment("duplicates", "subtract", 1, "right").result, -3);
  assert.equal(reductionExperiment("duplicates", "offset", 2, "right").result, 33);
  assert.equal(reductionExperiment("signed", "incompatible", 2, "balanced").result, -5);
});

test("custom collector checks compare whole evidence, order, duplicate IDs and neutral state", () => {
  assert.equal(lifecycleCases.length, 108);
  assert.equal(new Set(lifecycleCases.map((plan) => JSON.stringify(plan))).size, 108);
  for (const { dataset, width, tree } of lifecycleCases.filter(({ rule }) => rule === "correct")) {
    const experiment = lifecycleExperiment(dataset, "correct", width, tree);
    assert.deepEqual(experiment.result, experiment.whole);
    assert.deepEqual(experiment.identity, experiment.whole);
  }
  const lost = lifecycleExperiment("repeated", "missing", 2, "balanced");
  assert.deepEqual(lost.whole, { count: 4, cents: 100, ids: ["A", "B", "A", "C"] });
  assert.deepEqual(lost.result, { count: 4, cents: 100, ids: ["A", "B"] });
  assert.deepEqual(lost.merges, [{ left: lost.partials[0], right: lost.partials[1], result: lost.result }]);
  assert.deepEqual(lost.identity, lost.whole);
  const offset = lifecycleExperiment("uneven", "offset", 2, "right");
  assert.equal(offset.result.count, 8);
  assert.equal(offset.identity.count, offset.whole.count + 1);
  assert.deepEqual(lifecycleExperiment("empty", "correct", 1, "left").result, { count: 0, cents: 0, ids: [] });
});

test("both new lesson identities replay independent seeds and preserve evidence types", () => {
  for (const [ref, seedId, exerciseIds, answers] of [
    [javaParallelRef, "reduction-variant", parallelExerciseIds, ["whole=-13\nsplit=1", "whole=17\nsplit=17", "whole=7\nsplit=-5"]],
    [javaCustomCollectorsRef, "lifecycle-variant", customCollectorExerciseIds, [
      "whole count=4, cents=100, ids=A,B,A,C\nsplit count=4, cents=100, ids=A,B,A,C",
      "whole count=4, cents=100, ids=A,B,A,C\nsplit count=4, cents=100, ids=A,B",
      "whole count=6, cents=15, ids=D,E,F,E,G\nsplit count=8, cents=15, ids=D,E,F,E,G",
    ]],
  ] as const) {
    const sources = answers.map((answer, seed) => {
      const exercise = exerciseFor(ref, seedId, seed)!;
      const input = { operationId: randomUUID(), exerciseId: seedId, seed, answer };
      assert.deepEqual(exercise, exerciseFor(ref, seedId, seed));
      assert.ok(validAttemptInput(input, ref));
      assert.equal(validAttemptInput({ ...input, seed: 3 }, ref), false);
      assert.equal(validAttemptInput(input, ref === javaParallelRef ? javaCustomCollectorsRef : javaParallelRef), false);
      assert.equal(assess(input, ref), "correct");
      assert.equal(assess({ ...input, answer: "unchanged" }, ref), "incorrect");
      return exercise.source;
    });
    assert.equal(new Set(sources).size, 3);
    for (const exerciseId of exerciseIds) {
      const exercise = exerciseFor(ref, exerciseId, 0)!;
      assert.equal(assess({ operationId: randomUUID(), exerciseId, seed: 0,
        answer: exercise.expected ?? exercise.options?.[0] ?? "A free explanation" }, ref),
        exercise.mode === "response" ? "ungraded" : exercise.mode === "rubric" ? "self-assessed" : "correct");
    }
  }
});
