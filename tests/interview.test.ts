import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { coreCapstoneRef, modes, type InterviewMode, type StartInterview } from "../src/api/interview/contract";
import { planQuestions } from "../src/api/interview/bank";
import { coreQuestionBank, coreQuestionGroups } from "../src/api/interview/coreJava";
import { coreLessonEntries } from "../src/api/learning/coreCatalog";
import { validateCoreInterview } from "../scripts/validate-core-interview";
import { getQuestion, questionBank, questionGroups, questionOptions, selectQuestions } from "../src/api/interview/javaCollections";
import { interviewSuggestion, interviewTopics, startInterview, updateInterview, validInterviewRecord, validSave, validStart, viewInterview } from "../src/api/interview/record";

const started = new Date("2026-12-06T11:00:00.000Z");
const minutesAfter = (minutes: number) => new Date(+started + minutes * 60_000);
const settings = (extras: Partial<StartInterview> = {}): StartInterview =>
  ({ id: randomUUID(), mode: "mixed", blind: true, seed: 23, minutes: 5, ...extras });

test("51 sourced interview questions cover all twelve lessons in each reproducible mode", () => {
  assert.equal(questionBank.length, 51);
  assert.equal(new Set(questionBank.map(({ id }) => id)).size, 51);
  assert.equal(questionBank.filter(({ from }) => from).length, 24);
  assert.equal(questionGroups.length, 12);
  const variants = new Set<string>();
  const plans: unknown[] = [];
  for (const mode of Object.keys(modes) as InterviewMode[]) {
    for (const seed of [0, 1, 23, 2_147_483_647]) {
      const selected = selectQuestions(mode, seed, []);
      assert.deepEqual(selected, selectQuestions(mode, seed, []));
      assert.equal(new Set(selected.map((id) => getQuestion(id)!.topic)).size, 12);
      assert.equal(selected.length, 12);
      const retake = selectQuestions(mode, seed, selected);
      assert.equal(retake.filter((id) => selected.includes(id)).length, 0);
      variants.add(selected.join());
      plans.push([selected, retake, selected.map((id) => questionOptions(getQuestion(id)!, seed))]);
    }
  }
  assert.equal(variants.size, 16);
  assert.equal(createHash("sha256").update(JSON.stringify(plans)).digest("hex"),
    "f8881c4d4a886f1f9724fb12c8d3e4846bdc83ee51c001c6b5b26182e551f400");
  for (const question of questionBank) {
    assert.ok(question.sourceUrls.length && question.sourceUrls.every((url) => url.startsWith("https://")));
    assert.ok(question.explanation);
    if (question.mode === "choice") {
      assert.equal(question.options?.filter((option) => option === question.expected).length, 1);
      assert.deepEqual(questionOptions(question, 43), questionOptions(question, 43));
    } else if (question.mode === "response" || question.mode === "rubric") {
      assert.equal(question.expected, undefined);
      assert.equal(question.followUps?.length, 4);
    } else assert.ok(question.source && question.expected);
  }
});

test("interview revision and operation IDs prevent competing answers and duplicate completion", () => {
  const state = startInterview(settings(), started, []);
  const input = { operationId: randomUUID(), questionId: state.questionIds[0], answer: "", revision: state.revision };
  assert.ok(validSave(input));
  const saved = updateInterview(state, input, minutesAfter(1));
  assert.equal(updateInterview(saved, input, minutesAfter(10)), saved);
  assert.equal(saved.revision, 1);
  assert.throws(() => updateInterview(saved, { ...input, operationId: randomUUID() }, minutesAfter(2)), /another tab/);
  assert.throws(() => updateInterview(saved, { ...input, answer: "changed" }, minutesAfter(2)), /different response/);
  assert.throws(() => updateInterview(saved, { ...input, revision: 1, operationId: randomUUID() }, minutesAfter(5)), /Time has ended/);
  const finish = { operationId: randomUUID(), revision: saved.revision };
  const complete = updateInterview(saved, finish, minutesAfter(75));
  assert.equal(complete.completion?.elapsedMs, 300_000);
  assert.equal(complete.completion?.at, minutesAfter(5).toISOString());
  assert.equal(updateInterview(complete, finish, minutesAfter(76)), complete);
  assert.throws(() => updateInterview(complete, { ...finish, operationId: randomUUID() }, minutesAfter(76)), /already been completed/);
  assert.ok(validInterviewRecord(complete));
  assert.ok(!validStart({ ...settings(), minutes: 100, elapsedMs: 0 }));
  assert.ok(!validSave({ ...input, answer: "x".repeat(2001) }));
  assert.equal(viewInterview(saved, minutesAfter(4)).elapsedMs, 240_000);
});

test("blind views hide metadata and scoring separates objective, insufficient and personal evidence", () => {
  let state = startInterview(settings({ minutes: 0 }), started, []);
  const view = viewInterview(state, started);
  assert.ok(view.questions.every((question) => !Object.hasOwn(question, "title") && !Object.hasOwn(question, "topic")));
  assert.equal(Object.hasOwn(view, "results"), false);
  const questions = state.questionIds.map((id) => getQuestion(id)!);
  const objective = questions.filter((question) => question.expected !== undefined);
  const right = objective[0];
  const wrong = objective[1];
  for (const [question, answer] of [[right, right.expected!],
    [wrong, wrong.options?.find((option) => option !== wrong.expected) ?? "different result"]] as const) {
    state = updateInterview(state, { operationId: randomUUID(), questionId: question.id, answer, revision: state.revision }, minutesAfter(1));
  }
  const personal = questions.filter((question) => question.mode === "response" || question.mode === "rubric");
  assert.deepEqual(personal.map(({ mode }) => mode), ["response", "rubric"]);
  for (const question of personal) {
    state = updateInterview(state, { operationId: randomUUID(), questionId: question.id,
      answer: question.options?.[0] ?? "My private, ungraded explanation", revision: state.revision }, minutesAfter(2));
  }
  const complete = updateInterview(state, { operationId: randomUUID(), revision: state.revision }, minutesAfter(15));
  assert.equal(interviewSuggestion(complete)?.topic, wrong.topic);
  assert.equal(interviewTopics(complete).find(({ topic }) => topic === right.topic)?.status, "observed-correct");
  for (const question of personal) {
    const topic = interviewTopics(complete).find(({ topic }) => topic === question.topic)!;
    assert.equal(topic.status, "insufficient");
    assert.equal(topic.ungraded + topic.selfAssessed, 1);
  }
  const checked = viewInterview(complete, minutesAfter(100));
  assert.equal(checked.elapsedMs, 15 * 60_000);
  assert.equal(checked.results?.feedback.length, 12);
  assert.equal(checked.results?.topics.filter(({ unanswered }) => unanswered).length, 8);
});

test("restore checks question plan, immutable grading and replay relationships", () => {
  let record = startInterview(settings(), started, []);
  record = updateInterview(record, { operationId: randomUUID(), revision: 0 }, minutesAfter(1));
  const replay = startInterview(settings({ replay: record._id }), minutesAfter(2), [], record);
  assert.deepEqual(replay.questionIds, record.questionIds);
  assert.deepEqual(replay.avoid, record.avoid);
  const rows: Rows = { topics: [], problems: [], archives: [], activities: [], notes: [], tutor: [], preferences: [], learning: [], interviews: [record, replay], theory: [] };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
  assert.throws(() => makeBackup(rows, "memory", { version: 4 }), /cannot restore interview assessments/);
  assert.throws(() => makeBackup({ ...rows, interviews: [replay] }, "memory"), /Broken interview replay/);
  assert.throws(() => makeBackup({ ...rows, interviews: [{ ...record, questionIds: [...record.questionIds].reverse() }] }, "memory"), /Invalid or duplicate interview/);
  const changed = structuredClone(record);
  changed.completion!.evaluation[0].evidence = "correct";
  assert.throws(() => makeBackup({ ...rows, interviews: [changed] }, "memory"), /Invalid or duplicate interview/);
  const core = startInterview(settings({ content: coreCapstoneRef }), minutesAfter(2), []);
  assert.throws(() => makeBackup({ ...rows, interviews: [record, { ...core, replayOf: record._id }] }, "memory"),
    /Broken interview replay relationship/);
  const empty = { ...rows, interviews: [], theory: [] };
  for (const version of [1, 2, 3, 4] as const) {
    assert.deepEqual(decodeBackup(makeBackup(empty, "memory", { version }), "memory"), empty);
  }
});

test("Core Java interview plans cover ten topics and avoid recent answers independently of Collections", () => {
  const { errors, fixtures } = validateCoreInterview();
  assert.deepEqual(errors, []);
  assert.equal(fixtures.length, 13);
  assert.equal(fixtures.filter(({ expected }) => expected.compile === "error").length, 5);
  assert.equal(coreQuestionBank.length, 60);
  assert.equal(coreQuestionBank.filter(({ from }) => from).length, 10);
  const byId = new Map(coreQuestionBank.map((question) => [question.id, question]));
  const expectedTopics = coreLessonEntries.map(({ ref }) => ref).sort();
  const unique = new Set();
  for (const mode of Object.keys(modes) as InterviewMode[]) {
    for (const seed of [0, 23, 2_147_483_647]) {
      const selected = planQuestions(coreQuestionGroups, mode, seed, []);
      assert.deepEqual(selected, planQuestions(coreQuestionGroups, mode, seed, []));
      assert.deepEqual(selected.map((id) => byId.get(id)!.topic).sort(), expectedTopics);
      const retake = planQuestions(coreQuestionGroups, mode, seed, selected);
      assert.ok(retake.every((id) => !selected.includes(id)));
      const kinds = selected.map((id) => byId.get(id)!.mode);
      assert.deepEqual(kinds.filter((kind) => kind === "rubric" || kind === "response"),
        mode === "mixed" || mode === "practical" ? ["response", "rubric"] : []);
      unique.add(selected.join());
    }
  }
  assert.equal(unique.size, 12);
  const input = settings({ content: coreCapstoneRef });
  const otherSession = startInterview(settings(), started, []);
  const otherQuestion = getQuestion(otherSession.questionIds[0])!;
  const collections = updateInterview(otherSession, {
    operationId: randomUUID(), questionId: otherQuestion.id, answer: otherQuestion.expected!, revision: 0,
  }, started);
  const bankOnly = startInterview(input, started, [collections]);
  assert.deepEqual(bankOnly, startInterview(input, started, []));
  const missed = byId.get(bankOnly.questionIds[0])!;
  const missedAnswer = missed.options?.find((option) => option !== missed.expected) ?? "wrong output";
  let attempted = updateInterview(bankOnly, { operationId: randomUUID(), questionId: missed.id, revision: 0, answer: missedAnswer }, minutesAfter(1));
  const laterInput = settings({ ...input, id: randomUUID() });
  assert.deepEqual(startInterview(laterInput, minutesAfter(1), [collections, attempted]).avoid, [missed.id]);
  const correct = byId.get(bankOnly.questionIds[1])!;
  attempted = updateInterview(attempted, {
    operationId: randomUUID(), questionId: correct.id, answer: correct.expected!, revision: attempted.revision,
  }, minutesAfter(2));
  for (const id of attempted.questionIds.slice(-2)) {
    const question = byId.get(id)!;
    attempted = updateInterview(attempted, {
      operationId: randomUUID(), questionId: id, answer: question.options?.[0] ?? "Private design reasoning", revision: attempted.revision,
    }, minutesAfter(2));
  }
  const completed = updateInterview(attempted, { operationId: randomUUID(), revision: attempted.revision }, minutesAfter(6));
  assert.ok(validInterviewRecord(completed));
  assert.equal(completed.completion?.elapsedMs, 300_000);
  assert.equal(interviewSuggestion(completed)?.topic, missed.topic);
  assert.ok(interviewSuggestion(completed)?.reason.includes(missed.title));
  assert.deepEqual(interviewTopics(completed).map(({ status }) => status).sort(),
    Array(8).fill("insufficient").concat("observed-correct", "practice"));
  assert.deepEqual(completed.completion?.evaluation.slice(-2).map(({ evidence }) => evidence), ["ungraded", "self-assessed"]);
});
