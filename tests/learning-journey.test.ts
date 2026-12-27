import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { journey } from "../src/api/learning/catalog";
import { sequence } from "../src/api/learning/sequence";
import { buildJourney, classifyApplication, deviceState, hashMap, subjectProgress } from "../src/api/learning/journey";
import { questionIndex } from "../src/api/learning/questions";
import { interviewQuestion, lessonQuestion } from "../src/api/learning/questionIds";
import { capstoneRef } from "../src/api/interview/contract";
import { javaEqualityRef, javaCollectionsRef } from "../src/api/learning/identity";
import { lessons, exerciseFor } from "../src/api/learning/lessons";
import { recordLearning, validLearningRecord, type LearningRecord } from "../src/api/learning/record";
import { topicProgress } from "../src/api/learning/progress";
import { delay } from "../src/api/theory/javaPilot";
import { validProgress, type Progress } from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";
import { caseVersion } from "../src/api/theory/assessmentPolicy";
import { indexEvidence } from "../src/api/knowledge/evidence";
import { setDraftScope } from "../src/utils/drafts";
import { continuation, continueConcept, lessonPosition, lessonRoute, remember } from "../src/theory/continuation";
import { learningPaths } from "../src/theory/curriculumRoutes";

const keys = journey.topics.get(hashMap)!;
const now = Date.parse("2026-12-01T00:00:00Z");
test("published order, subject exits, deep links and all five prerequisite bridges", () => {
  assert.equal(journey.subjects.length, 11);
  assert.equal(journey.topics.size, 249);
  assert.equal([...journey.topics.values()].filter(t => t.watch).length, 29);
  assert.deepEqual(journey.path([keys.id]), ["java:types", "java:scope", "java:method-calls", "java:reference-copy", "java:strings", "java:string-building", "java:null", "oop:classes", "oop:constructors", "oop:object-contracts", "oop:records", "oop:interfaces", "java:exceptions", "java:generics", "java:collections", hashMap]);
  assert.equal(keys.previous, "java:collections");
  assert.equal(keys.next, "java:comparators");
  assert.equal(keys.route, "#theory/java/java:equality");
  assert.equal(journey.topics.get("oop:records")?.route, "#theory/java/oop:records");
  for (const path of learningPaths) {
    const ids = journey.path(path.lessons);
    ids.forEach((id, i) => journey.topics.get(id)!.prereqs.forEach(p => assert.ok(ids.slice(0, i).includes(p))));
  }
  for (const [i, subject] of journey.subjects.entries()) {
    const done = new Set<string>();
    assert.equal(subjectProgress(subject, done).next, subject.entry);
    for (const t of subject.modules.flatMap(m => m.topics)) {
      assert.equal(subjectProgress(subject, done).next, t.id);
      if (t.previous) assert.equal(journey.topics.get(t.previous)?.next, t.id);
      assert.ok(t.steps.some(s => s.criterion === "independent"));
      done.add(t.id);
    }
    assert.ok(subjectProgress(subject, done).complete);
    assert.equal(subjectProgress(subject, done).nextSubject, journey.subjects[i + 1]?.id);
  }
});

test("reject missing, duplicate, circular, unreachable and out-of-order content", () => {
  const changed = structuredClone(sequence);
  const [a, b] = changed[0].modules[0].topics;
  a.prereqs = ["java:missing"];
  assert.throws(() => buildJourney(changed), /Missing topic/);
  a.prereqs = [b.id];
  assert.throws(() => buildJourney(changed), /Circular/);
  b.prereqs = [];
  assert.throws(() => buildJourney(changed), /Prerequisite order/);
  b.id = a.id;
  assert.throws(() => buildJourney(changed), /Duplicate/);
  assert.throws(() => buildJourney(sequence, ["java:omitted"]), /Unreachable/);
  assert.throws(() => journey.path(["invalid"]), /Missing milestone/);
  assert.throws(() => buildJourney([{...sequence[0], entry: hashMap}]), /Unreachable subject entry/);
});

test("canonical capstone reuse preserves the seed, separates variation and withholds protected bodies", () => {
  const index = questionIndex(journey.topics);
  assert.equal(index.size - new Set(index.values()).size, 34);
  for (const [alias, id, seed] of [["q1ebfsaj", "hash-contract", 0], ["qv5o2hx", "collision-invoices", 2]] as const) {
    const source = index.get(lessonQuestion(javaEqualityRef, id, seed));
    assert.equal(source?.topic, hashMap);
    assert.equal(index.get(interviewQuestion(capstoneRef, alias)), source);
  }
  const capstone = [...index.entries()].filter(([id,q]) => id.startsWith(capstoneRef + "/") && q.topic === hashMap);
  assert.deepEqual(capstone.map(([id]) => id.split("/")[1]).sort(), ["q1ebfsaj", "q64h6rv", "qd7knvu", "qv5o2hx"]);
  assert.ok(capstone.every(([,q]) => q.protected));
  const variants = [0, 1, 2].map(seed => index.get(lessonQuestion(javaEqualityRef, "collision-invoices", seed))!);
  assert.equal(new Set(variants.map(q => q.family)).size, 1);
  assert.equal(new Set(variants.map(q => q.id)).size, 3);
  assert.ok(index.get(keys.edition + "/initial")?.protected);
  assert.doesNotMatch(JSON.stringify([...index.values()]), /"(prompt|answer|key|expected|rubric|solutionSource|mechanisms|outcomes)":/);
  assert.deepEqual(keys.steps.flatMap(s => s.exercise ?? []).sort(), [...lessons[javaEqualityRef].exerciseIds].sort());
  assert.deepEqual(keys.steps.filter(s=>s.kind==="coding").map(s=>index.get(s.questionId!)?.execution?.runtime),["java21","java21"]);
});

test("company claims require a checked source and coding extensions carry no runtime", () => {
  const source = {company: "Synthetic", status: "verified", relation: "similar",
    url: "https://example.test/fixture", published: "2025-01-02", verifiedAt: "2025-02-02"} as const;
  const index = questionIndex(journey.topics, new Map([[hashMap,source]]));
  assert.equal(index.get(hashMap)?.company, source);
  assert.equal(index.get("external/v1/lld:reservation")?.kind, "coding");
  assert.equal(index.get("external/v1/lld:reservation")?.execution, undefined);
  assert.throws(() => questionIndex(journey.topics, new Map([[hashMap,{...source, url:""}]])), /attribution/);
  assert.throws(() => questionIndex(journey.topics, new Map([[hashMap,{...source, verifiedAt:"2024-01-01"}]])), /attribution/);
});

test("local position is scoped, reference-safe and supports legacy links, activities and delayed mode", () => {
  setDraftScope("a");
  assert.equal(deviceState(false, false), "Unopened");
  assert.equal(deviceState(true, false), "Opened");
  assert.equal(deviceState(true, true), "In progress");
  assert.equal(continueConcept(keys.id), keys.route);
  for (const suffix of ["/watch", "/trace", "/explore", "/transfer/delayed"]) {
    remember(keys.route + suffix, keys.title);
    remember("#theory/java/java:types/reference", "Optional");
    assert.equal(continueConcept(keys.id), keys.route + suffix);
  }
  const hash = lessonRoute(javaEqualityRef, "Practice", "collision-invoices/2");
  remember(hash, keys.title);
  remember(lessonRoute(javaCollectionsRef, "Learn") + "/reference", "Optional");
  assert.deepEqual(lessonPosition(continuation()!.hash), {
    ref: javaEqualityRef, section: "Practice", activity: "collision-invoices", seed: 2,
  });
  assert.equal(lessonPosition(hash + "0"), undefined);
  assert.equal(lessonPosition(hash.replace("@1","@99")), undefined);
  setDraftScope("b");
  assert.equal(continuation(), undefined);
});

function written() {
  let record: LearningRecord | null = null;
  for (const step of keys.steps.filter(s => s.criterion === "attempt")) {
    const exerciseId = step.exercise!, seed = exerciseId === "collision-invoices" ? 2 : 0;
    const answer = exerciseFor(javaEqualityRef, exerciseId, seed)!.options?.[0] ?? "Synthetic practice";
    const input = { exerciseId, seed, operationId: randomUUID(), answer };
    record = recordLearning(record, "attempt", input, new Date(now), "UTC", javaEqualityRef);
    assert.equal(recordLearning(record, "attempt", input, new Date(now), "UTC"), record);
  }
  assert.ok(record && validLearningRecord(record));
  return record;
}

test("legacy attempts and recall map to one question without creating independent credit", () => {
  const record = written();
  assert.equal(record.attempts.length, 6);
  const status = topicProgress(keys, undefined, record, now);
  assert.deepEqual(status.remaining, ["check"]);
  assert.ok(status.practiced && !status.independentlyAssessed && !status.complete);
  const attemptId = record.nextReviewAttemptId!;
  const reviewed = recordLearning(record, "review", { operationId: randomUUID(), outcome: "independent", attemptId },
    new Date(now + delay), "UTC");
  const evidence = indexEvidence({ problems: [], java: [reviewed], theory: [], interviews: [], preferences: null }, new Date(now + delay));
  const events = evidence.get(keys.id)!.events;
  const review = events.find(e => e.kind === "Revision")!;
  assert.ok(review.questionId);
  assert.equal(events.find(e => e.source.endsWith(attemptId))?.questionId, review.questionId);
  assert.equal(topicProgress(keys, undefined, reviewed, now + delay).masteryEvidence, false);
});

function answer(current: Progress | null, at: number, assisted = false, matched = true) {
  const stage = current ? "delayed" : "initial";
  for (const prediction of [0,1,2]) for (const mechanism of [0,1,2]) {
    const first = { prediction, mechanism, before: 0, explanation: "Synthetic reasoning", assisted };
    const row = applyProgress(keys.edition, current, { expected: current?.revision ?? null,
      operation: randomUUID(), change: { transfer: { stage, first, caseVersion: caseVersion(keys.edition, stage) } } }, new Date(at));
    if (row && (topicProgress(keys, row, null, at)[stage] === (matched ? "matched" : "missed") || assisted)) return row;
  }
  return null;
}

test("HashMap completion, immutable first answers, assistance and the seven-day boundary", () => {
  const lesson = written();
  const first = answer(null, now)!;
  assert.ok(validProgress(first));
  const early = topicProgress(keys, first, lesson, now);
  assert.ok(!early.complete && early.historyComplete && early.independentlyAssessed && !early.masteryEvidence);
  assert.equal(topicProgress(keys, first, null, now + delay - 1).revisionDue, false);
  assert.equal(topicProgress(keys, first, lesson, now + delay).reviewStep, "delayed");
  assert.equal(answer(first, now + delay - 1), null);
  assert.ok(topicProgress(keys, answer(first, now + delay)!, lesson, now + delay).masteryEvidence);
  assert.equal(topicProgress(keys, answer(first, now + delay, true)!, lesson, now + delay).masteryEvidence, false);
  const helped = topicProgress(keys, answer(null, now, true)!, lesson, now);
  assert.ok(helped.practiced && !helped.independentlyAssessed && !helped.complete);
  const miss = topicProgress(keys, answer(null, now, false, false)!, lesson, now);
  assert.ok(miss.independentlyAssessed && !miss.complete);
  assert.equal(applyProgress(keys.edition, first, { expected:first.revision, operation:randomUUID(),
    change:{transfer:{stage:"initial", first:first.pilot!.initial.first}} }, new Date(now + 1)), null);
});

test("a linked lab, wrong edition, exposure or unrelated lesson cannot complete a topic", () => {
  assert.deepEqual(keys.application, {lab: "delivery", relationship: "transfer"});
  assert.equal(classifyApplication("java:types", "java:types", []), "direct");
  assert.equal(classifyApplication("java:types", "java:scope", []), "related");
  const outbox = journey.topics.get("hld:outbox")!;
  const none = topicProgress(outbox, answer(null, now)!, written(), now);
  assert.ok(!none.practiced && !none.independentlyAssessed && !none.complete);
  const exposure = { ...answer(null, now)!, pilot: undefined, recallExposedAt: new Date(now).toISOString() };
  assert.equal(topicProgress(keys, exposure, null, now).practiced, false);
});


test("beginner chapters and Java exercises resolve in the course and synchronized position", async () => {
  const { foundationPilots, foundationSteps } = await import("../src/api/learning/javaFoundations");
  const { inventory } = await import("../src/api/learning/practiceCatalog");
  const { positionFor } = await import("../src/api/learning/position");
  for (const [id,chapters] of Object.entries(foundationSteps)) {
    const topic = journey.topics.get(id)!;
    assert.deepEqual(topic.steps.slice(0,chapters.length).map(step=>step.title),chapters.map(([,title])=>title));
    for (const [i,[chapter]] of chapters.entries()) {
      const hash = "#learn/topic/"+id+(i ? "/begin-"+chapter : "/overview");
      assert.ok(positionFor({hash}),hash);
      assert.equal(positionFor({hash,returnHash:hash}),undefined);
    }
    assert.equal(positionFor({hash:"#learn/topic/"+id+"/begin-unknown"}),undefined);
  }
  for (const [code,id,question] of foundationPilots) {
    const exercise = "#learn/topic/"+id+"/"+code;
    const back = "#learn/topic/"+id+"/overview";
    assert.equal(inventory.get(question)?.route,exercise+"/reference");
    assert.equal(positionFor({hash:exercise,returnHash:back})?.returnHash,back);
    assert.equal(positionFor({hash:exercise+"/reference"}),undefined);
  }
});
