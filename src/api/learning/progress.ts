import { caseFile } from "../theory/javaFeedback.js";
import type { Progress } from "../theory/contract.js";
import { delay } from "../theory/javaPilot.js";
import { javaEqualityRef } from "./identity.js";
import { hashMap, type Topic } from "./journey.js";
import type { LearningRecord } from "./record.js";
import { lessonQuestion } from "./questionIds.js";

// Only immutable server first responses can supply independent evidence.
// The caller supplies a validated record. Neither navigation nor a local answer enters scoring.
export function topicProgress(topic: Topic, row: Progress | undefined,
  written: Pick<LearningRecord, "_id" | "attempts" | "nextReviewAt"> | null, now: number) {
  const record = row?._id === topic.edition ? row : undefined;
  const lesson = topic.id === hashMap && written?._id === javaEqualityRef ? written : undefined;
  const attempts = lesson?.attempts.filter(a => Date.parse(a.at) <= now) ?? [];
  const practiced = new Set(attempts.map(a => lessonQuestion(javaEqualityRef, a.exerciseId, a.seed)));
  const pilot = record?.pilot;
  function outcome(stage: "initial" | "delayed") {
    const attempt = pilot?.[stage];
    if (!attempt || !(Date.parse(attempt.at) <= now)) return "pending";
    if (stage === "delayed" && Date.parse(attempt.at) < Date.parse(pilot!.initial.at) + delay) return "pending";
    const review = caseFile(topic.edition, stage, record, now)?.review;
    if (!review) return "pending";
    if (attempt.first.assisted) return "assisted";
    return review.outcome && review.reason ? "matched" : "missed";
  }
  const initial = outcome("initial"), delayed = outcome("delayed");
  const independent = [initial, delayed].some(s => s === "matched" || s === "missed");
  const due = !!pilot && delayed === "pending" && Date.parse(pilot.initial.at) + delay <= now;
  const recallDue = !!lesson?.nextReviewAt && Date.parse(lesson.nextReviewAt) <= now;
  const required = topic.steps.filter(s => s.criterion !== "optional");
  const remaining = required.filter(s => {
    if (s.criterion === "independent") return initial !== "matched" && delayed !== "matched";
    return ![0,1,2].some(seed => practiced.has(lessonQuestion(javaEqualityRef, s.exercise!, seed)));
  }).map(s => s.id);
  return {
    practiced: practiced.size > 0 || initial !== "pending", independentlyAssessed: independent,
    masteryEvidence: initial === "matched" && delayed === "matched",
    initial, delayed, revisionDue: due || recallDue, reviewStep: due ? "delayed" : recallDue ? "review" : undefined,
    remaining, complete: remaining.length === 0,
  };
}
export type TopicProgress = ReturnType<typeof topicProgress>;
