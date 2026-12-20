import { fresh, repairState } from "./keyWork.js";
import { keyTask } from "./keyLab.js";
import { canRepair,caseFile } from "../theory/javaFeedback.js";
import type { Progress } from "../theory/contract.js";
import { delay } from "../theory/javaPilot.js";
import { javaEqualityRef } from "./identity.js";
import { hashMap, type Topic } from "./journey.js";
import type { LearningRecord } from "./record.js";
import { lessonQuestion } from "./questionIds.js";

// Only immutable server first responses can supply independent evidence.
// The caller supplies a validated record. Neither navigation nor a local answer enters scoring.
export function topicProgress(topic: Topic, row: Progress | undefined,
  written: Pick<LearningRecord, "_id" | "attempts" | "nextReviewAt" | "keyWork"> | null, now: number) {
  const record = row?._id === topic.edition ? row : undefined;
  const lesson = topic.id === hashMap && written?._id === javaEqualityRef ? written : undefined;
  const attempts = lesson?.attempts.filter(a => Date.parse(a.at) <= now) ?? [];
  const practiced = new Set(attempts.map(a => lessonQuestion(javaEqualityRef, a.exerciseId, a.seed)));
  const pilot = record?.pilot;
  function outcome(stage: "initial" | "delayed" | "repair") {
    const attempt = pilot?.[stage];
    if (!attempt || !(Date.parse(attempt.at) <= now)) return "pending";
    if (stage === "delayed" && Date.parse(attempt.at) < Date.parse(pilot!.initial.at) + delay) return "pending";
    const review = caseFile(topic.edition, stage, record, now)?.review;
    if (!review) return "pending";
    if (attempt.first.assisted) return "assisted";
    return review.outcome && review.reason ? "matched" : "missed";
  }
  const retry=outcome("repair");
  const freshCheck=retry==="pending" && canRepair(topic.edition,record,now);
  const initial = outcome("initial"), delayed = outcome("delayed");
  const work=lesson?.keyWork?.filter(e=>Date.parse(e.at)<=now) ?? [];
  const missed=initial==="missed" || initial==="assisted" || delayed==="missed" || delayed==="assisted";
  const repair=repairState(work,now);
  const lastMiss=delayed==="missed" || delayed==="assisted" ? pilot?.delayed : pilot?.initial;
  const repaired=retry==="matched" || missed && !!repair.match && !!lastMiss && repair.match.at>=lastMiss.at;
  // Retrying a revealed exercise cannot clear the family. Only a new unaided case can do that.
  const concerns=new Map<string,string>();
  const evidence=[
    ...attempts.filter(a=>a.evidence==="incorrect").map(a=>({group:a.exerciseId,at:a.at,clear:false})),
    ...work.filter(e=>e.kind==="answer" || e.kind==="reveal").map(e=>({
      group:keyTask(e.id)![2],at:e.at,clear:e.verdict==="independent",skip:e.verdict==="repeat" || keyTask(e.id)![3]==="coding"})),
  ].sort((a,b)=>a.at.localeCompare(b.at));
  for(const event of evidence) {
    if ("skip" in event && event.skip || event.group==="flow.keys@1") continue;
    if(event.clear) concerns.delete(event.group);
    else concerns.set(event.group,event.at);
  }
  const repairTask=topic.id===hashMap && missed && !repaired ? fresh(work,"flow.keys@1") : undefined;
  const independent = [initial, delayed].some(s => s === "matched" || s === "missed");
  const due = (!repaired || !!pilot?.repair) && !!pilot && delayed === "pending" && Date.parse(pilot.repair?.at??pilot.initial.at) + delay <= now;
  const recallDue = !!lesson?.nextReviewAt && Date.parse(lesson.nextReviewAt) <= now;
  const required = topic.steps.filter(s => s.criterion !== "optional");
  const remaining = required.filter(s => {
    if (s.criterion === "independent") return initial !== "matched" && delayed !== "matched" && !repaired;
    return ![0,1,2].some(seed => practiced.has(lessonQuestion(javaEqualityRef, s.exercise!, seed)));
  }).map(s => s.id);
  return {
    practiced: practiced.size > 0 || initial !== "pending" || work.some(e=>e.kind==="report" || e.kind==="answer"),
    independentlyAssessed: independent || retry==="missed" || repaired || work.some(e=>keyTask(e.id)?.[2]==="flow.keys@1" && e.verdict==="miss"),
    ...(freshCheck?{freshCheck:true}:{}),
    ...(pilot?.repair?{retry}:{}),
    repairTask, repairExhausted:topic.id===hashMap
      ? missed && !repaired && !repairTask && delayed!=="matched"
      : !!pilot?.repair && delayed!=="matched" &&
        (retry==="missed" || retry==="assisted" || !!pilot.delayed && pilot.delayed.at>pilot.repair.at),
    concerns:[...concerns.keys()].map(group=>({group,next:fresh(work,group)})),
    masteryEvidence: delayed==="matched" && (initial==="matched" || retry==="matched" && pilot!.repair!.at<pilot!.delayed!.at) || topic.id===hashMap && repaired && repair.retained,
    initial, delayed, revisionDue: due || recallDue || (repaired && repair.ready), reviewStep: due ? "delayed" : repaired && repair.ready ? "lab-recall" : recallDue ? "review" : undefined,
    remaining, complete: remaining.length === 0,
  };
}
export type TopicProgress = ReturnType<typeof topicProgress>;
