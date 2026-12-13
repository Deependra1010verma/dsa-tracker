import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { coreLessons } from "../src/api/learning/coreLessons";
import { collectionLessonReferences, learningReferences } from "../src/api/learning/identity";
import { exerciseFor } from "../src/api/learning/lessons";
import { assess, validAttemptInput } from "../src/api/learning/record";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { resolveStandardExercise } from "../src/api/learning/standardLesson";
import type { StandardLesson } from "../src/api/learning/standardLesson";
import { validateStandardLessons } from "../scripts/validate-standard-lessons";
import { standardLessonWorkflows } from "./fixtures/standard-lesson-workflows.mjs";

const validate = (lessons: readonly StandardLesson[]) => validateStandardLessons(lessons, learningReferences, collectionLessonReferences);

test("standard authoring validates catalog and prerequisite graph before publication", () => {
  assert.deepEqual(validate(coreLessons), []);
  const [values, records] = coreLessons;
  assert.match(validate([values, values, records]).join("\n"), /duplicate content identity/);
  assert.match(validate([{ ...values, content: { ...values.content, version: 2 } }, records]).join("\n"), /content identity\/version/);
  assert.match(validate([{ ...values, prerequisiteRefs: [records.ref] }, records]).join("\n"), /Prerequisite cycle/);
  assert.match(validate([values, { ...records, prerequisiteRefs: ["absent@1" as typeof records.ref] }]).join("\n"), /Unknown prerequisite/);
  assert.match(validate([values]).join("\n"), /Missing definition for catalog reference/);
  assert.match(validateStandardLessons(coreLessons, [...learningReferences, values.ref], collectionLessonReferences).join("\n"), /Duplicate content identity in the catalog/);
  assert.match(validate([{ ...values, relatedRefs: [values.ref] }, ...coreLessons.slice(1)]).join("\n"), /Invalid related lesson links/);
});

test("standard authoring rejects metadata defects, duplicate prompts, missing fixtures and ambiguous answers", () => {
  const [values, records] = coreLessons;
  const clone = structuredClone(values);
  const exercise = clone.exercises[0];
  const duplicate = { ...exercise, id: "duplicate-exercise" };
  const wrong = {
    ...clone.exercises[2],
    variants: [{ ...clone.exercises[2].variants[0], expected: undefined }] as const,
  };
  const corrupted: StandardLesson = {
    ...clone, content: { ...clone.content, license: "" as "MIT", sources: [["source", "javascript:alert(0)"]] },
    exercises: [...clone.exercises.slice(0, 2), wrong, ...clone.exercises.slice(3), duplicate,
      { id: "missing-example", variants: [{ ...exercise.variants[0], fixture: "missing" }] }],
  };
  const errors = validate([corrupted, records]).join("\n");
  for (const reason of ["license", "Sources require", "Duplicate question", "Invalid choice answer", "Invalid fixture link"]) {
    assert.match(errors, new RegExp(reason));
  }
  const badFixture = { ...clone, fixtures: { ...clone.fixtures,
    rebind: { ...clone.fixtures.rebind, expected: { compile: "success" as const, warnings: [], output: "unmatched" } },
  } };
  assert.match(validate([badFixture, records]).join("\n"), /mismatched output/);
});

for (const { ref, title, exerciseId, exercise, seed, hasSeed } of standardLessonWorkflows(coreLessons, resolveStandardExercise)) {
  test(title + " has reproducible outputs and separates objective, personal and ungraded evidence", () => {
    assert.deepEqual(exercise, exerciseFor(ref, exerciseId, seed));
    if (hasSeed) {
      const variants = [0, 1, 2].map((candidate) => exerciseFor(ref, exerciseId, candidate));
      assert.ok(variants.every((variant) => variant?.expected));
      assert.equal(new Set(variants.map((variant) => JSON.stringify(variant))).size, 3);
    }
    for (const authored of coreLessons.find((lesson) => lesson.ref === ref)!.exercises) {
      const question = exerciseFor(ref, authored.id, 0)!;
      const attempt = { operationId: randomUUID(), exerciseId: authored.id, seed: 0,
        answer: question.expected ?? question.options?.[0] ?? "My private interview explanation" };
      assert.ok(validAttemptInput(attempt, ref));
      assert.equal(assess(attempt, ref), question.mode === "response" ? "ungraded" : question.mode === "rubric" ? "self-assessed" : "correct");
      assert.equal(validAttemptInput({ ...attempt, seed: 3 }, ref), false);
    }
    const missed = { operationId: randomUUID(), exerciseId, seed,
      answer: exercise.options?.find((choice) => choice !== exercise.expected) ?? "wrong output" };
    assert.equal(assess(missed, ref), "incorrect");
  });
}

test("v5 preserves Core Java notebook links and v4 downgrade rejects them", () => {
  const rows: Rows = { topics: [], problems: [], notes: coreLessons.map(({ ref }) => ({
    _id: randomUUID(), title: "Reviewed note", content: "Boundary example", summary: "", tags: [],
    category: "Language & Syntax", importance: "Important", learningItem: ref,
  })), activities: [], archives: [], tutor: [], preferences: [], learning: [], interviews: [], theory: [] };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
  assert.throws(() => makeBackup(rows, "memory", { version: 4 }), /cannot restore Core Java/);
});
