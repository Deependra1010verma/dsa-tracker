import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { journey } from "../src/api/learning/catalog";
import { javaEqualityRef } from "../src/api/learning/identity";
import { topicProgress } from "../src/api/learning/progress";
import { practiceEvidence } from "../src/api/learning/practiceEvidence";
import {
  assessedSkill,
  caseVersion,
  revisedSkills,
  type Stage,
} from "../src/api/theory/assessmentPolicy";
import { caseFile } from "../src/api/theory/javaFeedback";
import { delay } from "../src/api/theory/javaPilot";
import { applyProgress } from "../src/api/theory/progress";
import { validProgress, type Progress } from "../src/api/theory/contract";
import { revisedCase } from "../src/api/theory/reassessment";

const start = Date.UTC(2026, 0, 1);
const day = 86400000;
function submit(
  ref: Progress["_id"],
  stage: Stage,
  row: Progress | null,
  at: number,
  match: boolean,
  assisted = false,
) {
  for (let index = 0; index < 9; index++) {
    const transfer = {
      stage,
      caseVersion: caseVersion(ref, stage),
      first: {
        prediction: index % 3,
        mechanism: Math.floor(index / 3),
        explanation: "Trace against synthetic fixture.",
        before: 1,
        assisted,
      },
    };
    const candidate = applyProgress(
      ref,
      row,
      { operation: randomUUID(), expected: row?.revision ?? null, change: { transfer } },
      new Date(at),
    );
    const review = caseFile(ref as Parameters<typeof caseFile>[0], stage, candidate, at)?.review;
    if (candidate && review && (review.outcome && review.reason) === match) return candidate;
  }
  return null;
}

test("single matches allow progression without completion across all 249 objectives", () => {
  assert.equal(journey.topics.size, 249);
  for (const topic of journey.topics.values()) {
    const ref = topic.edition;
    const initial = submit(ref, "initial", null, start, true)!;
    const result = topicProgress(topic, initial, null, start);
    assert.equal(result.complete, false, topic.id);
    assert.equal(result.masteryEvidence, false, topic.id);
    assert.ok(result.conceptual, topic.id);
    assert.equal(submit(ref, "initial", initial, start + 1, false), null);
    assert.equal(submit(ref, "delayed", initial, start + delay - 1, true), null);
    const laterMiss = submit(ref, "delayed", initial, start + delay, false)!;
    const recall = topicProgress(topic, laterMiss, null, start + delay);
    assert.ok(recall.latestRecallNeedsReview, topic.id);
    assert.equal(recall.masteryEvidence, false, topic.id);
    const helped = submit(ref, "initial", null, start, true, true)!;
    assert.equal(topicProgress(topic, helped, null, start).conceptual, false, topic.id);
    const practical = topicProgress(topic, initial, null, start, [
      { id: "fixture", topic: topic.id, independent: true, passed: 1 },
    ]);
    assert.equal(practical.independentImplementation, topic.id !== "db:wal");
    assert.equal(practical.masteryEvidence, false);
  }
});

test("249 skills unlock distinct fresh recovery after a pause and a different delayed check after seven days", () => {
  assert.equal(Object.keys(revisedSkills).length, 249);
  for (const topic of journey.topics.values()) {
    const ref = topic.edition;
    if (!Object.hasOwn(revisedSkills, ref)) continue;
    const initial = submit(ref, "initial", null, start, false)!;
    const repair = submit(ref, "repair", initial, start + 1, false)!;
    const missed = submit(ref, "delayed", repair, start + 1 + delay, false)!;
    const recovery = start + 1 + delay + day;
    assert.equal(caseFile(ref, "reassessment", missed, recovery - 1), undefined);
    assert.equal(submit(ref, "reassessment", missed, recovery - 1, true), null);
    assert.equal(topicProgress(topic, missed, null, recovery).nextCheck, "reassessment");
    const hub = practiceEvidence(
      { problems: [], java: [], interviews: [], preferences: null, theory: [missed] },
      [],
      new Date(recovery),
    );
    assert.equal(hub.status[ref + "/reassessment"].lock, undefined);
    const fresh = submit(ref, "reassessment", missed, recovery, true)!;
    assert.equal(submit(ref, "reassessment", fresh, recovery + 1, true), null);
    assert.equal(submit(ref, "retention", fresh, recovery + delay - 1, true), null);
    const retained = submit(ref, "retention", fresh, recovery + delay, true)!;
    const practice = ref === "flow.keys@1" ? {
      _id: javaEqualityRef, nextReviewAt: null,
      attempts: topic.steps.flatMap(step => step.criterion === "attempt" && step.exercise ? [{
        operationId: randomUUID(), exerciseId: step.exercise, seed: 0,
        answer: "Saved fixture response", at: new Date(start).toISOString(), evidence: "ungraded" as const,
      }] : []),
    } : null;
    if (practice) assert.equal(topicProgress(topic, retained, null, recovery + delay).complete, false);
    const result = topicProgress(topic, retained, practice, recovery + delay);
    assert.ok(result.masteryEvidence && result.complete, topic.id);
    assert.notEqual(
      revisedCase(ref, "reassessment")!.prompt.question,
      revisedCase(ref, "retention")!.prompt.question,
    );
    assert.ok(validProgress(retained));
    const rows = {
      topics: [],
      problems: [],
      notes: [],
      archives: [],
      activities: [],
      tutor: [],
      preferences: [],
      learning: [],
      interviews: [],
      theory: [retained],
    } as unknown as Rows;
    const file = makeBackup(rows, "memory");
    assert.ok(file.features?.includes("aligned-assessments-v2"));
    assert.deepEqual(decodeBackup(file, "memory").theory, [retained]);
  }
});

test("legacy adjacent skill remains reviewable without clearing the missed concept", () => {
  const topic = journey.topics.get("java:types")!;
  const ref = topic.edition;
  const initial = submit(ref, "initial", null, start, false)!;
  const legacy: Progress = {
    ...initial,
    updatedAt: new Date(start + 1).toISOString(),
    pilot: {
      initial: initial.pilot!.initial,
      repair: {
        at: new Date(start + 1).toISOString(),
        first: {
          prediction: 2,
          mechanism: 1,
          before: 1,
          assisted: false,
          explanation: "Historical widening case",
        },
      },
    },
  };
  const restored = caseFile(ref, "repair", legacy, start + 1);
  assert.match(restored!.prompt.question, /byte/);
  assert.ok(validProgress(legacy));
  assert.equal(assessedSkill(ref, "repair"), undefined);
  assert.equal(topicProgress(topic, legacy, null, start + 1).conceptual, false);
});

test("beginner case revisions retain historical initial prompts and first responses", () => {
  const topics = [
    "java:scope", "java:method-calls", "java:reference-copy", "java:strings",
    "java:string-building", "java:null", "oop:classes", "oop:constructors", "oop:encapsulation",
  ];
  for (const id of topics) {
    const ref = journey.topics.get(id)!.edition;
    const initial = submit(ref, "initial", null, start, true)!;
    const row = structuredClone(initial);
    delete row.pilot!.initial.caseVersion;
    const historical = caseFile(ref,"initial",row,start)!;
    const current = caseFile(ref,"initial",null,start)!;
    assert.ok(validProgress(row),id);
    assert.equal(historical.caseVersion,undefined,id);
    assert.deepEqual(historical.saved,row.pilot!.initial,id);
    assert.ok(historical.review,id);
    assert.equal(current.caseVersion,2,id);
    assert.equal(current.review,undefined,id);
    assert.notEqual(historical.prompt.question,current.prompt.question,id);
  }
});
