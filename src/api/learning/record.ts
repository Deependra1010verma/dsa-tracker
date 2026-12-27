import type { KeyEvent } from "./keyLab.js";
import { isReviewOperationId, isReviewOutcome, type ReviewOutcome } from "../reviewOutcome.js";
import { studyDayKey } from "../studyCalendar.js";
import { isLearningReference, javaCollectionsRef, type LearningReference } from "./identity.js";
import { exerciseFor } from "./lessons.js";
import type { Exercise } from "./javaCollections.js";

export type AttemptInput = { operationId: string; exerciseId: string; seed: number; answer: string };
export type Evidence = "correct" | "incorrect" | "self-assessed" | "ungraded";
export type LearningAttempt = AttemptInput & { at: string; evidence: Evidence };
export type ReviewInput = { operationId: string; outcome: ReviewOutcome; attemptId: string };
export type LearningReview = ReviewInput & { at: string };
export type LearningRecord = {
  _id: LearningReference;
  version: number;
  attempts: LearningAttempt[];
  keyWork?: KeyEvent[];
  reviews: LearningReview[];
  nextReviewAt: string | null;
  nextReviewAttemptId: string | null;
};
export const maxAnswerLength = 2000;
export const maxAttempts = 200;
const dayMs = 86_400_000;
const after = (at: string, days: number) => new Date(Date.parse(at) + dayMs * days).toISOString();
const attemptDelay = (evidence: Evidence) => evidence === "correct" ? 3 : 1;
const reviewDelay = (outcome: ReviewOutcome) => outcome === "independent" ? 7 : outcome === "with-hint" ? 3 : 1;

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
const only = (object: Record<string, unknown>, keys: string[]) => Object.keys(object).every((key) => keys.includes(key));
function isoDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
const attemptKeys = ["operationId", "exerciseId", "seed", "answer"];
const reviewKeys = ["operationId", "outcome", "attemptId"];
function validAttemptFields(ref: LearningReference, value: Record<string, unknown>): value is Record<string, unknown> & AttemptInput {
  if (!isReviewOperationId(value.operationId) || typeof value.exerciseId !== "string" || typeof value.seed !== "number" ||
      typeof value.answer !== "string" || !value.answer.trim() || value.answer.length > maxAnswerLength) return false;
  const question = exerciseFor(ref, value.exerciseId, value.seed);
  return !!question && (!question.options || question.options.includes(value.answer));
}
function validReviewFields(value: Record<string, unknown>): value is Record<string, unknown> & ReviewInput {
  return isReviewOperationId(value.operationId) && isReviewOutcome(value.outcome) && isReviewOperationId(value.attemptId);
}
export const validAttemptInput = (value: unknown, ref: LearningReference = javaCollectionsRef): value is AttemptInput =>
  isObject(value) && only(value, attemptKeys) && validAttemptFields(ref, value);
export const validReviewInput = (value: unknown): value is ReviewInput =>
  isObject(value) && only(value, reviewKeys) && validReviewFields(value);

export function assess(input: AttemptInput, ref: LearningReference = javaCollectionsRef): Evidence {
  const question = exerciseFor(ref, input.exerciseId, input.seed);
  if (!question) throw new LearningError("Unknown exercise or seed for this lesson.", 400);
  return assessExercise(question, input.answer);
}

export function assessExercise(question: Exercise, answer: string): Evidence {
  if (question.mode === "rubric") return "self-assessed";
  if (question.mode === "response") return "ungraded";
  // Tolerate platform newlines, surrounding blank space and line-end spaces, while preserving order.
  const normalize = (value: string) => value.replaceAll("\r\n", "\n").trim().split("\n").map((line) => line.trimEnd()).join("\n");
  return normalize(answer) === question.expected ? "correct" : "incorrect";
}

export function validLearningRecord(value: unknown): value is LearningRecord {
  if (!isObject(value) || !only(value, ["_id", "version", "attempts", "reviews", "keyWork", "nextReviewAt", "nextReviewAttemptId"]) ||
      !isLearningReference(value._id) || typeof value.version !== "number" || !Array.isArray(value.attempts) ||
      !Array.isArray(value.reviews) || (value.keyWork!==undefined && (!Array.isArray(value.keyWork) || !value.keyWork.length)) ||
      (!value.attempts.length && !value.keyWork) || value.attempts.length > maxAttempts ||
      value.reviews.length > maxAttempts || value.version !== value.attempts.length + value.reviews.length + (value.keyWork?.length ?? 0) ||
      !(value.nextReviewAt === null || isoDate(value.nextReviewAt))) return false;
  const attempts = new Map<string, LearningAttempt>();
  for (const attempt of value.attempts) {
    if (!isObject(attempt) || !only(attempt, [...attemptKeys, "at", "evidence"]) ||
        !validAttemptFields(value._id, attempt) || !isoDate(attempt.at) ||
        attempt.evidence !== assess(attempt, value._id) || attempts.has(attempt.operationId)) return false;
    attempts.set(attempt.operationId, attempt as LearningAttempt);
  }
  const ids = new Set(attempts.keys());
  for (const review of value.reviews) {
    if (!isObject(review) || !only(review, [...reviewKeys, "at"]) || !validReviewFields(review) ||
        !isoDate(review.at) || ids.has(review.operationId)) return false;
    const anchor = attempts.get(review.attemptId);
    if (!anchor || anchor.evidence === "ungraded" || review.at < anchor.at) return false;
    ids.add(review.operationId);
  }
  if (!value.attempts.some((attempt: LearningAttempt) => attempt.evidence !== "ungraded"))
    return value.nextReviewAt === null && value.nextReviewAttemptId === null;
  const dueAnchor = typeof value.nextReviewAttemptId === "string" ? attempts.get(value.nextReviewAttemptId) : undefined;
  if (!dueAnchor || dueAnchor.evidence === "ungraded" || !isoDate(value.nextReviewAt)) return false;
  const date = Date.parse(value.nextReviewAt);
  return date === Date.parse(dueAnchor.at) + dayMs * attemptDelay(dueAnchor.evidence) ||
    value.reviews.some((review: LearningReview) => review.attemptId === dueAnchor.operationId &&
      date === Date.parse(review.at) + dayMs * reviewDelay(review.outcome));
}
export class LearningError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
export function recordLearning(
  current: LearningRecord | null, kind: "attempt" | "review", input: AttemptInput | ReviewInput,
  now: Date, timeZone: string, ref: LearningReference = current?._id ?? javaCollectionsRef,
): LearningRecord {
  if (current && current._id !== ref) throw new LearningError("The review or attempt belongs to a different lesson.", 409);
  const record = current ?? { _id: ref, version: 0, attempts: [], reviews: [], nextReviewAt: null, nextReviewAttemptId: null };
  const prior = kind === "attempt"
    ? record.attempts.find((entry) => entry.operationId === input.operationId)
    : record.reviews.find((entry) => entry.operationId === input.operationId);
  if (prior && Object.entries(input).every(([key, val]) => prior[key as keyof typeof prior] === val)) return record;
  if (prior || [...record.attempts, ...record.reviews, ...(record.keyWork??[])].some((entry) => entry.operationId === input.operationId))
    throw new LearningError("This submission ID is already used. Reload the saved evidence before retrying.", 409);
  const at = now.toISOString();
  if (kind === "attempt") {
    if (record.attempts.length >= maxAttempts) throw new LearningError("This pilot has reached its saved attempt limit. Existing evidence is intact.", 409);
    const attempt = input as AttemptInput;
    const evidence = assess(attempt, ref);
    const candidate = evidence === "ungraded" ? null : after(at, attemptDelay(evidence));
    const earlier = candidate !== null && (!record.nextReviewAt || candidate < record.nextReviewAt);
    return { ...record, version: record.version + 1, attempts: [...record.attempts, { ...attempt, at, evidence }],
      nextReviewAt: earlier ? candidate : record.nextReviewAt,
      nextReviewAttemptId: earlier ? attempt.operationId : record.nextReviewAttemptId };
  }
  const review = input as ReviewInput;
  if (!record.nextReviewAttemptId)
    throw new LearningError("Save assessed practice before recording recall.", 409);
  if (record.nextReviewAttemptId !== review.attemptId)
    throw new LearningError("The evidence for this review changed. Reload to see the current recall prompt.", 409);
  const anchor = record.attempts.find((attempt) => attempt.operationId === review.attemptId && attempt.evidence !== "ungraded");
  if (!anchor || at < anchor.at)
    throw new LearningError("The review needs a saved practice attempt. Reload the current recall prompt.", 409);
  const last = record.reviews.at(-1);
  if (last && (Date.parse(last.at) >= now.getTime() || studyDayKey(new Date(last.at), timeZone) === studyDayKey(now, timeZone)))
    throw new LearningError("A review is already recorded for this study day. Reload to see the saved result.", 409);
  if (record.reviews.length >= maxAttempts) throw new LearningError("This pilot has reached its saved review limit. Existing evidence is intact.", 409);
  return { ...record, version: record.version + 1, reviews: [...record.reviews, { ...review, at }], nextReviewAt: after(at, reviewDelay(review.outcome)), nextReviewAttemptId: review.attemptId };
}

export type LessonFeedback = Record<string, {explanation?:string; recallPrompt?:string; recallAnswer?:string; solutionSource?:string}>;
export function lessonResponse(ref:LearningReference,record:LearningRecord|null) {
  const feedback:LessonFeedback={};
  for(const {exerciseId,seed} of record?.attempts??[]){
    const key=exerciseId+"/"+seed;
    if(feedback[key])continue;
    const exercise=exerciseFor(ref,exerciseId,seed);
    if(exercise)feedback[key]={
      explanation:exercise.explanation,recallPrompt:exercise.recallPrompt,recallAnswer:exercise.recallAnswer,
      solutionSource:exercise.solutionSource??(exerciseId==="remove-bug"?exercise.source:undefined),
    };
  }
  return {record,...(record?.attempts.length?{feedback}:{})};
}
