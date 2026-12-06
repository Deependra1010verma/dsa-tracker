import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { javaCollectorsRef, javaStreamsRef } from "../src/api/learning/identity";
import { collectorExerciseIds, reportExperiment, reportPlaygroundExamples } from "../src/api/learning/javaCollectors";
import { pipelineExperiment, pipelinePlaygroundExamples, streamExerciseIds } from "../src/api/learning/javaStreams";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, validAttemptInput } from "../src/api/learning/record";

test("the stream model preserves order, flattening, pagination and empty terminal results", () => {
  assert.equal(pipelinePlaygroundExamples.length, 27);
  assert.equal(new Set(pipelinePlaygroundExamples.map(({ className }) => className)).size, 27);
  assert.equal(pipelineExperiment("services", "normalize", "list").output, "[billing, api, cache]");
  const expanded = pipelineExperiment("batches", "expand", "list");
  assert.deepEqual(expanded.stages.at(-1)?.rows, ["api", "api", "cache", "mail", "mail"]);
  assert.equal(expanded.output, "[api, api, cache, mail, mail]");
  assert.equal(pipelineExperiment("batches", "expand", "first").output, "first=api");
  const page = pipelineExperiment("services", "page", "list");
  assert.equal(page.output, "[billing, billing]");
  assert.match(page.snippet, /\.sorted\(\)\s+\.skip\(1\)\s+\.limit\(2\)/);
  assert.equal(pipelineExperiment("empty", "page", "count").output, "0");
  assert.equal(pipelineExperiment("empty", "expand", "first").output, "empty");
  for (const { options, output } of pipelinePlaygroundExamples) {
    assert.equal(options.filter((option) => option === output).length, 1);
    assert.ok(options.length >= 3);
  }
});

test("collector playground uses deterministic key order, null categories, downstream types and empty groups", () => {
  assert.equal(reportPlaygroundExamples.length, 30);
  assert.equal(new Set(reportPlaygroundExamples.map(({ className }) => className)).size, 30);
  assert.equal(reportExperiment("payments", "region", "sum").output, "APAC=200 | EU=150");
  assert.equal(reportExperiment("payments", "region", "join").output, "APAC=T1, T1 | EU=T2, T3");
  assert.equal(reportExperiment("refunds", "team", "count").output, "Core=2 | Unassigned=1");
  assert.equal(reportExperiment("refunds", "region", "average").output, "APAC=-30.0 | EU=100.0");
  assert.equal(reportExperiment("refunds", "team", "summary").output,
    "Core=n=2, sum=80, min=-20, max=100, avg=40.0 | Unassigned=n=1, sum=-40, min=-40, max=-40, avg=-40.0");
  assert.deepEqual(reportExperiment("empty", "team", "join").result, []);
  for (const { options, output, snippet } of reportPlaygroundExamples) {
    assert.match(snippet, /TreeMap::new/);
    assert.equal(options.filter((option) => option === output).length, 1);
    assert.ok(options.length >= 3);
  }
});

test("the two independent packs replay their three seeds and grade only supported evidence", () => {
  for (const [ref, seeded, ids, answers] of [
    [javaStreamsRef, "pipeline-variant", streamExerciseIds, ["[billing, api, cache]", "first=api", "0"]],
    [javaCollectorsRef, "aggregation-variant", collectorExerciseIds, ["APAC=200 | EU=150", "Core=2 | Unassigned=1", "(no groups)"]],
  ] as const) {
    const sources = answers.map((answer, seed) => {
      const question = exerciseFor(ref, seeded, seed)!;
      const input = { operationId: randomUUID(), exerciseId: seeded, seed, answer };
      assert.deepEqual(question, exerciseFor(ref, seeded, seed));
      assert.equal(assess(input, ref), "correct");
      assert.equal(assess({ ...input, answer: "something else" }, ref), "incorrect");
      assert.ok(validAttemptInput(input, ref));
      assert.equal(validAttemptInput({ ...input, seed: 3 }, ref), false);
      assert.equal(validAttemptInput(input, ref === javaStreamsRef ? javaCollectorsRef : javaStreamsRef), false);
      return question.source;
    });
    assert.equal(new Set(sources).size, 3);
    for (const exerciseId of ids) {
      const question = exerciseFor(ref, exerciseId, 0)!;
      const input = { operationId: randomUUID(), exerciseId, seed: 0, answer: question.expected ?? question.options?.[0] ?? "A free explanation." };
      assert.equal(assess(input, ref), question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
    }
  }
});
