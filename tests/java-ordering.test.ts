import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { javaCollectionsRef, javaEqualityRef, javaOrderingRef } from "../src/api/learning/identity";
import { defaultOrderingRules, employeeComparator, employees, javaComparator, orderingExerciseIds, playgroundCases, type OrderingRules } from "../src/api/learning/javaOrdering";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, recordLearning, validAttemptInput } from "../src/api/learning/record";

const sorted = (rules: Partial<OrderingRules> = {}) =>
  [...employees].sort(employeeComparator({ ...defaultOrderingRules, ...rules })).map(({ id }) => id);

test("playground preserves stable ties, extreme integer order, null placement and per-field direction", () => {
  assert.deepEqual(sorted(), ["E3", "E2", "E1", "E4", "E5"]);
  assert.deepEqual(sorted({ direction: "asc" }), ["E5", "E4", "E2", "E1", "E3"]);
  assert.deepEqual(sorted({ tie: "name" }), ["E3", "E1", "E2", "E4", "E5"]);
  assert.deepEqual(sorted({ field: "team", direction: "desc", tie: "name" }), ["E3", "E4", "E1", "E2", "E5"]);
  assert.deepEqual(sorted({ field: "team", direction: "asc", tie: "name", tieDirection: "desc", nulls: "first" }),
    ["E5", "E2", "E1", "E4", "E3"]);
  assert.match(javaComparator({ ...defaultOrderingRules, tie: "name" }), /comparingInt\(Employee::score\)\.reversed\(\)\n +\.thenComparing/);
});

test("each playground rule obeys sign symmetry, transitivity and substitutability", () => {
  const cases = playgroundCases();
  assert.equal(cases.length, 60);
  assert.equal(new Set(cases.map((rules) => JSON.stringify(rules))).size, 60);
  for (const rules of cases) {
    const compare = employeeComparator(rules);
    for (const a of employees) for (const b of employees) for (const c of employees) {
      const ab = Math.sign(compare(a, b)), bc = Math.sign(compare(b, c)), ac = Math.sign(compare(a, c));
      assert.ok(ab === -Math.sign(compare(b, a)));
      if (ab > 0 && bc > 0) assert.ok(ac > 0);
      if (ab === 0) assert.equal(ac, bc);
    }
  }
});

test("the three immutable seeds replay different Java prompts and grade only objective evidence", () => {
  const answers = ["T2 T3 T1", "T1 T3 T2", "T7 T8 T9"];
  const sources = answers.map((answer, seed) => {
    const input = { operationId: randomUUID(), exerciseId: "transaction-order", seed, answer };
    const question = exerciseFor(javaOrderingRef, input.exerciseId, seed);
    assert.deepEqual(question, exerciseFor(javaOrderingRef, input.exerciseId, seed));
    assert.equal(validAttemptInput(input, javaOrderingRef), true);
    assert.equal(validAttemptInput(input, javaCollectionsRef), false);
    assert.equal(validAttemptInput(input, javaEqualityRef), false);
    assert.equal(assess(input, javaOrderingRef), "correct");
    assert.equal(assess({ ...input, answer: "T1 T2 T3" }, javaOrderingRef), "incorrect");
    assert.equal(exerciseFor(javaOrderingRef, input.exerciseId, 3), undefined);
    return question?.source;
  });
  assert.equal(new Set(sources).size, 3);
  for (const exerciseId of orderingExerciseIds) {
    const question = exerciseFor(javaOrderingRef, exerciseId, 0)!;
    assert.equal(assess({ exerciseId, seed: 0, operationId: randomUUID(), answer: question.expected ?? question.options?.[0] ?? "My interview answer" }, javaOrderingRef),
      question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
  }
});

test("v4 restores all three lesson identifiers with their original review anchors and reads earlier packs", () => {
  const now = new Date("2026-11-08T10:00:00Z");
  const learning = [
    { ref: javaCollectionsRef, exerciseId: "seeded-counter", answer: "{save=3, view=2}" },
    { ref: javaEqualityRef, exerciseId: "collision-invoices", answer: "second\n2" },
    { ref: javaOrderingRef, exerciseId: "transaction-order", answer: "T1 T3 T2" },
  ].map(({ ref, exerciseId, answer }) => {
    const attemptId = randomUUID();
    const practice = recordLearning(null, "attempt", { operationId: attemptId, exerciseId, seed: 1, answer }, now, "Asia/Kolkata", ref);
    return recordLearning(practice, "review", { attemptId, operationId: randomUUID(), outcome: "with-hint" }, now, "Asia/Kolkata");
  });
  const rows: Rows = { topics: [], problems: [], notes: [], archives: [], activities: [], tutor: [], preferences: [], learning, interviews: [], theory: [] };
  const prior = { ...rows, learning: learning.slice(0, 2) };
  assert.deepEqual(decodeBackup(makeBackup(prior, "memory", { version: 4 }), "memory"), prior);
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory", { version: 4 }), "memory"), rows);
  const bad = [{ ...learning[2], reviews: [{ ...learning[2].reviews[0], attemptId: learning[1].attempts[0].operationId }] }];
  assert.throws(() => makeBackup({ ...rows, learning: bad }, "memory"), /unsupported learning evidence/);
});
