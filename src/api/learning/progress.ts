import { assessedSkill, caseVersion, stages, type Stage } from "../theory/assessmentPolicy.js";
import { recoveryDue, retentionDue } from "../theory/reassessment.js";
import { fresh, repairState } from "./keyWork.js";
import { keyTask } from "./keyLab.js";
import { canRepair, caseFile } from "../theory/javaFeedback.js";
import type { Progress } from "../theory/contract.js";
import { delay } from "../theory/javaPilot.js";
import { javaEqualityRef } from "./identity.js";
import { hashMap, type Topic } from "./journey.js";
import type { LearningRecord } from "./record.js";
import { lessonQuestion } from "./questionIds.js";

// Only immutable server first responses can supply independent evidence.
// The caller supplies a validated record. Neither navigation nor a local answer enters scoring.
export function topicProgress(
  topic: Topic,
  row: Progress | undefined,
  written: Pick<LearningRecord, "_id" | "attempts" | "nextReviewAt" | "keyWork"> | null,
  now: number,
  practical: readonly PracticeReceipt[] = [],
) {
  const record = row?._id === topic.edition ? row : undefined;
  const lesson = topic.id === hashMap && written?._id === javaEqualityRef ? written : undefined;
  const attempts = lesson?.attempts.filter((a) => Date.parse(a.at) <= now) ?? [];
  const practiced = new Set(attempts.map((a) => lessonQuestion(javaEqualityRef, a.exerciseId, a.seed)));
  const pilot = record?.pilot;
  function outcome(stage: Stage) {
    const attempt = pilot?.[stage];
    if (!attempt || !(Date.parse(attempt.at) <= now)) return "pending";
    if (stage === "delayed" && Date.parse(attempt.at) < Date.parse(pilot!.initial.at) + delay)
      return "pending";
    const review = caseFile(topic.edition, stage, record, now)?.review;
    if (!review) return "pending";
    if (attempt.first.assisted) return "assisted";
    return review.outcome && review.reason ? "matched" : "missed";
  }
  const retry = outcome("repair");
  const ref = topic.edition;
  const aligned = (stage: Stage) => !!assessedSkill(ref, stage, pilot?.[stage]?.caseVersion);
  const freshCheck =
    retry === "pending" &&
    !!assessedSkill(ref, "repair", caseVersion(ref, "repair")) &&
    canRepair(ref, record, now);
  const initial = outcome("initial"),
    delayed = outcome("delayed");
  const work = lesson?.keyWork?.filter((e) => Date.parse(e.at) <= now) ?? [];
  const missed =
    initial === "missed" || initial === "assisted" || delayed === "missed" || delayed === "assisted";
  const repair = repairState(work, now);
  const lastMiss = delayed === "missed" || delayed === "assisted" ? pilot?.delayed : pilot?.initial;
  const repaired =
    (retry === "matched" && aligned("repair")) ||
    (missed && !!repair.match && !!lastMiss && repair.match.at >= lastMiss.at);
  // Retrying a revealed exercise cannot clear the family. Only a new unaided case can do that.
  const concerns = new Map<string, string>();
  const evidence = [
    ...attempts
      .filter((a) => a.evidence === "incorrect")
      .map((a) => ({ group: a.exerciseId, at: a.at, clear: false })),
    ...work
      .filter((e) => e.kind === "answer" || e.kind === "reveal")
      .map((e) => ({
        group: keyTask(e.id)![2],
        at: e.at,
        clear: e.verdict === "independent",
        skip: e.verdict === "repeat" || keyTask(e.id)![3] === "coding",
      })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  for (const event of evidence) {
    if (("skip" in event && event.skip) || event.group === "flow.keys@1") continue;
    if (event.clear) concerns.delete(event.group);
    else concerns.set(event.group, event.at);
  }
  const repairTask =
    topic.id === hashMap && missed && !repaired ? fresh(work, "flow.keys@1") : undefined;
  const independent = [initial, delayed].some((s) => s === "matched" || s === "missed");
  const due =
    (!repaired || !!pilot?.repair) &&
    !!pilot &&
    delayed === "pending" &&
    Date.parse(pilot.repair?.at ?? pilot.initial.at) + delay <= now;
  const recallDue = !!lesson?.nextReviewAt && Date.parse(lesson.nextReviewAt) <= now;
  const required = topic.steps.filter((s) => s.criterion !== "optional");
  const remaining = required
    .filter((s) => {
      if (s.criterion === "independent")
        return initial !== "matched" && delayed !== "matched" && !repaired;
      return ![0, 1, 2].some((seed) =>
        practiced.has(lessonQuestion(javaEqualityRef, s.exercise!, seed)),
      );
    })
    .map((s) => s.id);
  const matched = stages.filter((stage) => aligned(stage) && outcome(stage) === "matched");
  const latest = stages
    .filter((stage) => aligned(stage) && outcome(stage) !== "pending")
    .sort((a, b) => pilot![a]!.at.localeCompare(pilot![b]!.at))
    .at(-1);
  const needsReassessment =
    !!latest &&
    ["missed", "assisted"].includes(outcome(latest)) &&
    !(repair.match && repair.match.at >= pilot![latest]!.at);
  const conceptual = matched.length > 0 || repaired;
  const historicalMatch = [initial, delayed, retry].includes("matched") || repaired;
  const historyComplete =
    historicalMatch &&
    required.filter((s) => s.criterion !== "independent").every((s) => !remaining.includes(s.id));
  const complete =
    (historyComplete || matched.includes("reassessment")) &&
    remaining.every((id) => id === "check") &&
    matched.length >= 2 &&
    !needsReassessment;
  const retryAt = recoveryDue(ref, pilot);
  const followAt = retentionDue(pilot);
  const reassessment = outcome("reassessment");
  const retention = outcome("retention");
  const recoveryRelevant = needsReassessment || !complete;
  const nextRecovery = retryAt && !pilot?.reassessment && recoveryRelevant ? retryAt : undefined;
  const follow = followAt && !pilot?.retention ? followAt : undefined;
  const nextCheck =
    follow && follow <= now
      ? "retention"
      : nextRecovery && nextRecovery <= now
        ? "reassessment"
        : undefined;
  const isRepair = (receipt: PracticeReceipt) => receipt.fix || /^(bug|fix)-/.test(receipt.id);
  const scoped = practical.filter((receipt) => receipt.topic === topic.id && topic.id !== "db:wal");
  const independentImplementation = scoped.some((r) => r.independent && !isRepair(r));
  const debugging = scoped.some((r) => r.passed > 0 && isRepair(r));
  const retained =
    complete &&
    ((retention === "matched" && reassessment === "matched") ||
      (delayed === "matched" &&
        aligned("delayed") &&
        (matched.includes("initial") ||
          (repaired && !!pilot?.repair && pilot.repair.at < pilot.delayed!.at))));
  return {
    conceptual,
    historyComplete,
    needsReassessment,
    latestRecallNeedsReview:
      ["missed", "assisted"].includes(retention === "pending" ? delayed : retention) &&
      !(
        latest &&
        outcome(latest) === "matched" &&
        pilot![latest]!.at > (pilot?.retention?.at ?? pilot?.delayed?.at ?? "")
      ),
    studied: !!record || practiced.size > 0,
    guidedPractice:
      stages.some((stage) => outcome(stage) === "assisted") || attempts.length > 0 || debugging,
    independentImplementation,
    debugging,
    changedTransfer:
      matched.some((s) => s === "repair" || s === "reassessment") ||
      repaired ||
      scoped.some((r) => r.transfer && r.independent),
    implementationEvidence: scoped.filter((r) => r.independent && !isRepair(r)).map((r) => r.id),
    reassessment,
    retention,
    nextRecoveryAt: nextRecovery ? new Date(nextRecovery).toISOString() : undefined,
    retentionAt: follow ? new Date(follow).toISOString() : undefined,
    insufficientEvidence: !complete,
    nextCheck,
    practiced:
      practiced.size > 0 ||
      initial !== "pending" ||
      work.some((e) => e.kind === "report" || e.kind === "answer"),
    independentlyAssessed:
      independent ||
      retry === "missed" ||
      repaired ||
      work.some((e) => keyTask(e.id)?.[2] === "flow.keys@1" && e.verdict === "miss"),
    ...(freshCheck ? { freshCheck: true } : {}),
    ...(pilot?.repair ? { retry } : {}),
    repairTask,
    repairExhausted:
      topic.id === hashMap
        ? missed && !repaired && !repairTask && delayed !== "matched"
        : !!pilot?.repair &&
          delayed !== "matched" &&
          (retry === "missed" ||
            retry === "assisted" ||
            (!!pilot.delayed && pilot.delayed.at > pilot.repair.at)),
    concerns: [...concerns.keys()].map((group) => ({ group, next: fresh(work, group) })),
    masteryEvidence: retained,
    keyLabRetained: repaired && repair.retained,
    initial,
    delayed,
    revisionDue: !!nextCheck || due || recallDue || (repaired && repair.ready),
    reviewStep:
      nextCheck ??
      (due ? "delayed" : repaired && repair.ready ? "lab-recall" : recallDue ? "review" : undefined),
    remaining,
    complete,
  };
}
export type PracticeReceipt = {
  id: string;
  topic: string;
  independent: boolean;
  passed: number;
  fix?: boolean;
  transfer?: boolean;
};
export type TopicProgress = ReturnType<typeof topicProgress>;
