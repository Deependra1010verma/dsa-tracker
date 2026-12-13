import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import { compareBackup, decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { exercise, exerciseIds, javaCollectionsRef } from "../src/api/learning/javaCollections";
import { assess, maxAttempts, recordLearning, validAttemptInput, validLearningRecord } from "../src/api/learning/record";

const now = new Date("2026-01-20T18:25:00.000Z");
const zone = "Asia/Kolkata";
const days = (date: Date, n: number) => new Date(date.getTime() + n * 86_400_000).toISOString();
const attempt = { operationId: randomUUID(), exerciseId: "contract", seed: 0, answer: "Set" } as const;
function rows(): Rows {
  return { topics: [], problems: [], activities: [], archives: [], notes: [], tutor: [], preferences: [], learning: [], interviews: [], theory: [] };
}
// Produce a valid checksum so corrupt semantic content is exercised beyond file-integrity checks.
function rehash(backup: Record<string, unknown>) {
  const { checksum: _previous, ...payload } = backup;
  const stable = (value: unknown): unknown => Array.isArray(value) ? value.map(stable)
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, entry]) => [key, stable(entry)])) : value;
  return { ...payload, checksum: createHash("sha256").update(JSON.stringify(stable(payload))).digest("hex") };
}

test("objective checks, interview response and rubric remain distinct for the immutable lesson", () => {
  for (const exerciseId of exerciseIds) {
    const question = exercise(exerciseId, 0);
    const answer = question.expected ?? question.options?.[0] ?? "An explanation in my own words.";
    const input = { ...attempt, exerciseId, answer };
    assert.ok(validAttemptInput(input));
    assert.equal(assess(input), question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
  }
  assert.equal(assess({ ...attempt, answer: "List" }), "incorrect");
  assert.equal(assess({ ...attempt, exerciseId: "queue-output", answer: " log\r\naudit  \r\nreport\r\nnull\r\n" }), "correct");
  assert.equal(assess({ ...attempt, exerciseId: "queue-output", answer: "audit\nlog\nreport\nnull" }), "incorrect");
  assert.equal(validAttemptInput({ ...attempt, evidence: "correct" }), false);
  assert.equal(validAttemptInput({ ...attempt, seed: 2 }), false);
  assert.equal(validAttemptInput({ ...attempt, exerciseId: "seeded-counter", seed: 3 }), false);
  const variants = [0, 1, 2].map((seed) => {
    const question = exercise("seeded-counter", seed);
    assert.deepEqual(question, exercise("seeded-counter", seed));
    assert.equal(assess({ ...attempt, exerciseId: "seeded-counter", seed, answer: question.expected! }), "correct");
    return question.source;
  });
  assert.equal(new Set(variants).size, 3);
});

test("recall evidence remains linked and retry safety survives a Kolkata day boundary", () => {
  const first = recordLearning(null, "attempt", attempt, now, zone);
  assert.equal(first.nextReviewAt, days(now, 3));
  assert.equal(recordLearning(first, "attempt", attempt, now, zone), first);
  assert.throws(() => recordLearning(first, "attempt", { ...attempt, answer: "List" }, now, zone), /already used/);
  const wrong = recordLearning(first, "attempt", { ...attempt, operationId: randomUUID(), answer: "List" }, now, zone);
  assert.equal(wrong.nextReviewAt, days(now, 1));
  assert.notEqual(wrong.nextReviewAttemptId, first.nextReviewAttemptId);
  assert.throws(() => recordLearning(wrong, "review", { operationId: randomUUID(), attemptId: attempt.operationId, outcome: "independent" }, now, zone), /evidence for this review changed/);
  for (const [outcome, interval] of [["independent", 7], ["with-hint", 3], ["could-not-recall", 1]] as const) {
    const input = { operationId: randomUUID(), attemptId: wrong.nextReviewAttemptId!, outcome };
    const reviewed = recordLearning(wrong, "review", input, now, zone);
    assert.equal(reviewed.nextReviewAt, days(now, interval));
    assert.equal(reviewed.reviews[0].attemptId, wrong.attempts[1].operationId);
    assert.equal(recordLearning(reviewed, "review", input, now, zone), reviewed);
    assert.throws(() => recordLearning(reviewed, "review", { ...input, operationId: randomUUID() }, new Date("2026-01-20T18:29:00Z"), zone), /study day/);
    assert.ok(validLearningRecord(recordLearning(reviewed, "review", { ...input, operationId: randomUUID() }, new Date("2026-01-20T18:30:00Z"), zone)));
  }
  const response = recordLearning(null, "attempt", { ...attempt, exerciseId: "interview" }, now, zone);
  assert.equal(response.nextReviewAt, null);
  assert.throws(() => recordLearning(response, "review", { operationId: randomUUID(), attemptId: attempt.operationId, outcome: "independent" }, now, zone), /assessed practice/);
  const full = Array.from({ length: maxAttempts }).reduce<typeof first>((current, _, index) =>
    index === 0 ? current : recordLearning(current, "attempt", { ...attempt, operationId: randomUUID() }, now, zone), first);
  assert.throws(() => recordLearning(full, "attempt", { ...attempt, operationId: randomUUID() }, now, zone), /attempt limit/);
  assert.equal(recordLearning(full, "attempt", attempt, now, zone), full);
});

test("version 4 backup rejects forged evidence, unsupported versions and lossy downgrades", () => {
  for (const version of [1, 2, 3] as const) {
    const legacy = makeBackup(rows(), "memory", { version });
    assert.equal(Object.hasOwn(legacy.records, "learning"), false);
    assert.deepEqual(decodeBackup(legacy, "memory"), rows());
  }
  const source = rows();
  const first = recordLearning(null, "attempt", attempt, now, zone);
  source.learning.push(recordLearning(first, "review", { attemptId: attempt.operationId, operationId: randomUUID(), outcome: "with-hint" }, now, zone));
  source.notes.push({ _id: "notebook-entry", title: "Collections rule", summary: "", content: "Order is a requirement", tags: [], importance: "Important", category: "Language & Syntax", learningItem: javaCollectionsRef });
  const file = makeBackup(source, "memory", { version: 4 });
  assert.equal(file.version, 4);
  assert.deepEqual(decodeBackup(file, "memory"), source);
  assert.equal(compareBackup(source, decodeBackup(file, "memory")).report.skipped, 2);
  assert.throws(() => makeBackup(source, "memory", { version: 3 }), /lesson evidence or notebook links/);
  assert.throws(() => makeBackup({ ...source, learning: [] }, "memory", { version: 3 }), /notebook links/);
  for (const mutate of [
    (data: typeof source) => { data.learning[0].attempts[0].evidence = "incorrect"; },
    (data: typeof source) => { data.learning[0].reviews[0].attemptId = randomUUID(); },
    (data: typeof source) => { data.learning[0].nextReviewAt = now.toISOString(); },
    (data: typeof source) => { data.learning[0]._id = "java-collections@99"; },
    (data: typeof source) => { data.notes[0].learningItem = "unknown@1"; },
  ]) {
    const modified = structuredClone(file);
    mutate(modified.records as typeof source);
    assert.throws(() => decodeBackup(rehash(modified), "memory"), /learning evidence|lesson identity/);
  }
  assert.throws(() => decodeBackup({ ...file, version: 999 }, "memory"), /Unsupported backup version/);
});
