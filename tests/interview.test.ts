import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { modes, type InterviewMode, type StartInterview } from "../src/api/interview/contract";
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
  for (const mode of Object.keys(modes) as InterviewMode[]) {
    for (const seed of [0, 1, 23, 2_147_483_647]) {
      const selected = selectQuestions(mode, seed, []);
      assert.deepEqual(selected, selectQuestions(mode, seed, []));
      assert.equal(new Set(selected.map((id) => getQuestion(id)!.topic)).size, 12);
      assert.equal(selected.length, 12);
      const retake = selectQuestions(mode, seed, selected);
      assert.equal(retake.filter((id) => selected.includes(id)).length, 0);
      variants.add(selected.join());
    }
  }
  assert.equal(variants.size, 16);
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
  const rows: Rows = { topics: [], problems: [], archives: [], activities: [], notes: [], preferences: [], learning: [], interviews: [record, replay] };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
  assert.throws(() => makeBackup(rows, "memory", { version: 4 }), /cannot restore interview assessments/);
  assert.throws(() => makeBackup({ ...rows, interviews: [replay] }, "memory"), /Broken interview replay/);
  assert.throws(() => makeBackup({ ...rows, interviews: [{ ...record, questionIds: [...record.questionIds].reverse() }] }, "memory"), /Invalid or duplicate interview/);
  const changed = structuredClone(record);
  changed.completion!.evaluation[0].evidence = "correct";
  assert.throws(() => makeBackup({ ...rows, interviews: [changed] }, "memory"), /Invalid or duplicate interview/);
  const empty = { ...rows, interviews: [] };
  for (const version of [1, 2, 3, 4] as const) {
    assert.deepEqual(decodeBackup(makeBackup(empty, "memory", { version }), "memory"), empty);
  }
});
