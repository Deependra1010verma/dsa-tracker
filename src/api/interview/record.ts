import { isReviewOperationId } from "../reviewOutcome.js";
import { pilotOccurrences } from "../dsaPilot.js";
import { dsaBank, dsaQuestions } from "./dsa.js";
import { lessons } from "../learning/lessons.js";
import { assessExercise } from "../learning/record.js";
import { capstoneRef, dsaInterviewRef, interviewAnswerLimit, isInterviewContent, modes, timeOptions, type Evaluation, type InterviewContent, type FinishInterview, type InterviewCompletion,
  type InterviewSettings, type InterviewSummary, type InterviewTopic, type InterviewView,
  type SaveAnswer, type SavedAnswer, type StartInterview } from "./contract.js";
import { planQuestions, questionOptions } from "./bank.js";
import { groupsFor, questionFor } from "./banks.js";

export type InterviewRecord = InterviewSettings & {
  _id: string; content: InterviewContent; startedAt: string; revision: number;
  replayOf: string | null; avoid: string[]; questionIds: string[]; writes: SavedAnswer[]; completion: InterviewCompletion | null;
};
export class InterviewError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}
const maxWrites = 72;
const minuteMs = 60_000;
const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const only = (object: Record<string, unknown>, keys: readonly string[]) => Object.keys(object).every((key) => keys.includes(key));
const isInteger = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max;
const iso = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const validSettings = (value: Record<string, unknown>) => typeof value.mode === "string" && Object.hasOwn(modes, value.mode) &&
  timeOptions.some((option) => option === value.minutes) && typeof value.blind === "boolean" && isInteger(value.seed, 2_147_483_647);
const settingsKeys = ["mode", "minutes", "blind", "seed"];

export function validStart(value: unknown): value is StartInterview {
  return isObject(value) && only(value, ["id", "replay", "content", ...settingsKeys]) && isReviewOperationId(value.id) &&
    (value.content === undefined || isInterviewContent(value.content)) &&
    (value.replay === undefined || (isReviewOperationId(value.replay) && value.replay !== value.id)) && validSettings(value);
}
const hasWriteFields = (value: Record<string, unknown>) => isReviewOperationId(value.operationId) &&
  typeof value.questionId === "string" && value.questionId.length <= 80 &&
  typeof value.answer === "string" && value.answer.length <= interviewAnswerLimit;
const writeKeys = ["operationId", "questionId", "answer"];
export function validSave(value: unknown): value is SaveAnswer {
  return isObject(value) && only(value, [...writeKeys, "revision"]) && hasWriteFields(value) && isInteger(value.revision, maxWrites + 1);
}
export function validFinish(value: unknown): value is FinishInterview {
  return isObject(value) && only(value, ["operationId", "revision"]) &&
    isReviewOperationId(value.operationId) && isInteger(value.revision, maxWrites + 1);
}
function plan(content: InterviewContent, mode: InterviewSettings["mode"], seed:number, avoid:string[]) {
  return content===dsaInterviewRef ? dsaQuestions(seed,avoid) : planQuestions(groupsFor(content),mode,seed,avoid);
}
function item(content:InterviewContent,id:string) {
  return content===dsaInterviewRef ? dsaBank.get(id) : questionFor(content,id);
}
function topicLabel(content: InterviewContent, id:string) {
  return content===dsaInterviewRef ? "Problem-solving interview" : lessons[questionFor(content,id)!.topic].content.title;
}
export function latestAnswers(record: InterviewRecord) {
  return new Map(record.writes.filter(w => w.questionId !== "reflection").map((write) => [write.questionId, write]));
}
const deadlineOf = (record: InterviewRecord) => record.minutes ? Date.parse(record.startedAt) + record.minutes * minuteMs : null;
function evaluate(record: InterviewRecord): Evaluation[] {
  const answers = latestAnswers(record);
  return record.questionIds.map((questionId) => {
    const answer = answers.get(questionId)?.answer;
    return { questionId, evidence: answer?.trim() ? assessExercise(item(record.content, questionId)!, answer) : "unanswered" };
  });
}
export function startInterview(input: StartInterview, now: Date, recent: readonly InterviewRecord[], replay?: InterviewRecord): InterviewRecord {
  if (input.replay && (!replay || replay._id !== input.replay || !replay.completion)) {
    throw new InterviewError("Choose a completed interview to replay.", 404);
  }
  const content = input.content ?? capstoneRef;
  if(content===dsaInterviewRef && (input.mode!=="mixed" || !input.blind)) throw new InterviewError("DSA interviews use a blind problem-solving session.");
  if (replay && (replay.content !== content || !sameSettings(replay, input))) {
    throw new InterviewError("An exact replay uses the original curriculum, mode, seed and timer.");
  }
  const avoid = replay ? [...replay.avoid] : [...new Set(recent.filter((record) => record.content === content).slice(0, 2).flatMap((record) =>
    [...latestAnswers(record).values()].filter(({ answer }) => answer.trim()).map(({ questionId }) => questionId)))];
  return {
    _id: input.id, content, mode: input.mode, minutes: input.minutes, blind: input.blind, seed: input.seed,
    startedAt: now.toISOString(), replayOf: input.replay ?? null, avoid,
    questionIds: plan(content, input.mode, input.seed, avoid), writes: [], revision: 0, completion: null,
  };
}
const sameSettings = (record: InterviewRecord, input: InterviewSettings) =>
  record.mode === input.mode && record.minutes === input.minutes && record.blind === input.blind && record.seed === input.seed;
export const sameStart = (record: InterviewRecord, input: StartInterview) =>
  record.content === (input.content ?? capstoneRef) && sameSettings(record, input) && record.replayOf === (input.replay ?? null);

export function updateInterview(record: InterviewRecord, input: SaveAnswer | FinishInterview, now: Date): InterviewRecord {
  const previous = record.writes.find(({ operationId }) => operationId === input.operationId);
  if (previous) {
    if ("questionId" in input && previous.questionId === input.questionId && previous.answer === input.answer) return record;
    throw new InterviewError("That operation was used with a different response.", 409);
  }
  if (record.completion?.operationId === input.operationId && !("questionId" in input)) return record;
  if ("questionId" in input && input.questionId === "reflection" && record.content === dsaInterviewRef && record.completion) {
    if (record.revision !== input.revision || record.writes.some(w=>w.questionId==="reflection") ||
        !input.answer.trim() || record.completion.operationId===input.operationId) throw new InterviewError("Reflection changed or is empty.",409);
    const {questionId,answer,operationId}=input;
    const at=new Date(Math.max(+now,Date.parse(record.completion.at))).toISOString();
    return {...record,revision:record.revision+1,writes:[...record.writes,{questionId,answer,operationId,at}]};
  }
  if (record.completion) throw new InterviewError("This interview has already been completed.", 409);
  if (record.revision !== input.revision) throw new InterviewError("This interview changed in another tab. Reload before applying your draft.", 409);
  const started = Date.parse(record.startedAt);
  const deadline = deadlineOf(record);
  const last = Date.parse(record.writes.at(-1)?.at ?? record.startedAt);
  const at = Math.max(last, now.getTime());
  if ("questionId" in input) {
    if (deadline !== null && at >= deadline) throw new InterviewError("Time has ended. Finish with the answers already saved.", 409);
    if (record.writes.length >= maxWrites) throw new InterviewError("The saved-edit limit has been reached. Finish with the answers already saved.", 409);
    const { questionId, answer, operationId } = input;
    if (!record.questionIds.includes(questionId) || !matchesAnswer(record.content, questionId, answer)) throw new InterviewError("Check the question and answer.");
    return { ...record, revision: record.revision + 1, writes: [...record.writes, { operationId, questionId, answer, at: new Date(at).toISOString() }] };
  }
  const end = Math.min(at, deadline ?? at);
  const completion = { operationId: input.operationId, at: new Date(end).toISOString(), elapsedMs: end - started, evaluation: evaluate(record) };
  return { ...record, revision: record.revision + 1, completion };
}

function matchesAnswer(content: InterviewContent, questionId: string, answer: string) {
  const options = item(content, questionId)!.options;
  return answer === "" || (answer.trim() !== "" && (!options || options.includes(answer)));
}

export function validInterviewRecord(value: unknown): value is InterviewRecord {
  if (!isObject(value) || !only(value, ["_id", "content", "replayOf", ...settingsKeys, "startedAt", "revision", "avoid", "questionIds", "writes", "completion"]) ||
    !isInterviewContent(value.content) || (value.content===dsaInterviewRef && (value.mode!=="mixed" || !value.blind)) || !isReviewOperationId(value._id) || !validSettings(value) || !iso(value.startedAt) ||
    !(value.replayOf === null || (isReviewOperationId(value.replayOf) && value.replayOf !== value._id)) ||
    !Array.isArray(value.avoid) || value.avoid.length > 24 || new Set(value.avoid).size !== value.avoid.length ||
    !value.avoid.every((id) => typeof id === "string" && item(value.content as InterviewContent, id)) ||
    !Array.isArray(value.questionIds) || !Array.isArray(value.writes) || value.writes.length > maxWrites + Number(value.content===dsaInterviewRef && value.writes.at(-1)?.questionId==="reflection") ||
    value.revision !== value.writes.length + Number(value.completion !== null)) return false;
  const record = value as unknown as InterviewRecord;
  const selected = plan(record.content, record.mode, record.seed, record.avoid);
  if (record.questionIds.length !== selected.length || selected.some((id, index) => id !== record.questionIds[index])) return false;
  const deadline = deadlineOf(record);
  const operations = new Set<string>();
  let last = Date.parse(record.startedAt);
  for (const write of value.writes) {
    if (isObject(write) && write.questionId === "reflection") {
      if (record.content!==dsaInterviewRef || !record.completion || write!==value.writes.at(-1) || !only(write,[...writeKeys,"at"]) ||
        !hasWriteFields(write) || !iso(write.at) || write.at<record.completion.at || !(write.answer as string).trim() ||
        operations.has(write.operationId as string)) return false;
      operations.add(write.operationId as string);
      continue;
    }
    if (!isObject(write) || !only(write, [...writeKeys, "at"]) || !hasWriteFields(write) ||
      !iso(write.at) || Date.parse(write.at) < last || (deadline !== null && Date.parse(write.at) >= deadline) ||
      !record.questionIds.includes(write.questionId as string) || !matchesAnswer(record.content, write.questionId as string, write.answer as string) ||
      operations.has(write.operationId as string)) return false;
    last = Date.parse(write.at);
    operations.add(write.operationId as string);
  }
  const finished = value.completion;
  if (finished === null) return true;
  if (!isObject(finished) || !only(finished, ["operationId", "at", "elapsedMs", "evaluation"]) ||
    !isReviewOperationId(finished.operationId) || operations.has(finished.operationId) ||
    !iso(finished.at) || Date.parse(finished.at) < last || (deadline !== null && Date.parse(finished.at) > deadline) ||
    finished.elapsedMs !== Date.parse(finished.at) - Date.parse(record.startedAt) || !Array.isArray(finished.evaluation)) return false;
  const checked = evaluate(record);
  return finished.evaluation.length === checked.length && finished.evaluation.every((row, index) =>
    isObject(row) && only(row, ["questionId", "evidence"]) && row.questionId === checked[index].questionId &&
    row.evidence === checked[index].evidence);
}

export function summarizeInterview(record: InterviewRecord): InterviewSummary {
  const { _id: id, content, seed, mode, minutes, blind, startedAt, completion } = record;
  return { id, content, seed, mode, minutes, blind, startedAt, completedAt: completion?.at ?? null,
    answered: [...latestAnswers(record).values()].filter(({ answer }) => answer.trim()).length };
}
export function interviewTopics(record: InterviewRecord): InterviewTopic[] {
  if (!record.completion || record.content === dsaInterviewRef) return [];
  const curriculum=record.content;
  return record.completion.evaluation.map<InterviewTopic>(({ questionId, evidence }) => {
    const { topic, title } = questionFor(curriculum, questionId)!;
    return {
      topic, label: lessons[topic].content.title,
      correct: Number(evidence === "correct"), incorrect: Number(evidence === "incorrect"),
      unanswered: Number(evidence === "unanswered"), ungraded: Number(evidence === "ungraded"), selfAssessed: Number(evidence === "self-assessed"),
      status: evidence === "incorrect" ? "practice" : evidence === "correct" ? "observed-correct" : "insufficient",
      reason: evidence === "incorrect" ? "Review “" + title + "” after this missed objective answer."
        : evidence === "correct" ? "One objective answer correct in this interview."
          : "This interview has no scored answer for this topic.",
    };
  }).sort((a, b) => b.incorrect - a.incorrect || (a.topic < b.topic ? -1 : a.topic === b.topic ? 0 : 1));
}
export function interviewSuggestion(record: InterviewRecord) {
  const target = interviewTopics(record).find(({ status }) => status === "practice");
  return target && { topic: target.topic, label: target.label, reason: target.reason };
}
export function viewInterview(record: InterviewRecord, now: Date): InterviewView {
  const deadline = deadlineOf(record);
  const questions = record.questionIds.map((id) => {
    const question = item(record.content, id)!;
    return { id, ...("from" in question && question.from ? { publicPractice: true } : {}), prompt: question.prompt, kind: question.mode, source: question.source, options: questionOptions(question, record.seed),
      ...(!record.blind || record.completion ? { title: question.title, topic: topicLabel(record.content,id) } : {}) };
  });
  const elapsedMs = record.completion?.elapsedMs ??
    Math.max(0, Math.min(now.getTime(), deadline ?? now.getTime()) - Date.parse(record.startedAt));
  const practice = record.content===dsaInterviewRef && record.completion
    ? pilotOccurrences.find(row=>row.title===dsaBank.get(record.questionIds[0])?.practice) : undefined;
  return {
    ...(practice?{practiceProblem:{title:practice.title,url:practice.url}}:{}),
    ...summarizeInterview(record), revision: record.revision, serverNow: now.toISOString(), elapsedMs,
    deadline: deadline === null ? null : new Date(deadline).toISOString(), questions, answers: [...latestAnswers(record).values()],
    ...(record.content===dsaInterviewRef && record.completion ? {
      reflection:record.writes.find(w=>w.questionId==="reflection"),
      firstAnswers:record.questionIds.flatMap(id=>record.writes.find(w=>w.questionId===id)??[]),
    }:{}),
    ...(record.completion ? { results: {
      completion: record.completion, topics: interviewTopics(record), suggestion: interviewSuggestion(record),
      feedback: record.questionIds.map((id) => {
        const question = item(record.content, id)!;
        return { title: question.title, topic: topicLabel(record.content,id), expected: question.expected,
          explanation: question.explanation ?? question.recallAnswer ?? "Review the stated contract against the source.",
          mistake: question.mistake, followUps: question.followUps, sources: question.sourceUrls };
      }),
    } } : {}),
  };
}
