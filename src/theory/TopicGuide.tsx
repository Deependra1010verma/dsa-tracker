import { useEffect, useState } from "react";
import { journey } from "../api/learning/catalog";
import { applicationLabels, deviceState, hashMap, subjectProgress, type Subject } from "../api/learning/journey";
import type { TopicProgress } from "../api/learning/progress";
import { api } from "../utils/storageUtils";
import { stepLink } from "./courseModel";
import { continuation, referenceClick } from "./continuation";

export type Summary = { focus?:string;diagnostic?:boolean;summaries: Record<string, TopicProgress> };
export function useProgress(area: string, active: boolean, version = 0) {
  const [revision, refresh] = useState(0);
  const [state, set] = useState<Summary | "unavailable">();
  useEffect(() => {
    set(undefined);
    if (!active) return;
    const controller = new AbortController();
    const { signal } = controller;
    void api<Summary>("/api/learning/journey/" + area, { signal })
      .then(data => { if (!signal.aborted) set(data); })
      .catch(() => { if (!signal.aborted) set("unavailable"); });
    const reload = () => refresh(r => r + 1);
    window.addEventListener("learning-progress", reload);
    return () => {
      window.removeEventListener("learning-progress", reload);
      controller.abort();
    };
  }, [area, active, revision, version]);
  return state;
}

export function SubjectGuide({ subject }: { subject: Subject }) {
  const state = useProgress(subject.id, true);
  if (!state || state === "unavailable") return <p>{state ? "Progress unavailable. You can still explore." : "Checking progress…"}</p>;
  const done = new Set(Object.entries(state.summaries).filter(([,s]) => s.complete).map(([id]) => id));
  const result = subjectProgress(subject, done);
  const nextSubject = journey.subjects.find(s => s.id === result.nextSubject);
  const next = journey.topics.get(result.next ?? nextSubject?.entry ?? "");
  return <p>{result.complete ? "Required work complete." : result.remaining + " topics remaining."}{" "}
    {next && <a href={next.route}>{nextSubject ? "Next subject · " + nextSubject.title : "Study next · " + next.title}</a>}
    {" "}Each topic requires its listed practice and an independent match. Retention is tracked separately.</p>;
}

export function TopicGuide({ id }: { id: string }) {
  const topic = journey.topics.get(id)!;
  const subject = journey.subjects.find(s => s.id === topic.subject)!;
  const group = subject.modules.find(m => m.id === topic.module)!;
  const [open, setOpen] = useState(false);
  const state = useProgress(topic.subject, open);
  const status = state && state !== "unavailable" ? state.summaries[id] : undefined;
  const remaining = status?.remaining;
  const next = topic.steps.find(s => s.id === (status?.reviewStep ?? remaining?.[0]));
  const after = topic.next && journey.topics.get(topic.next);
  const repair = next?.id === "check" && status?.initial !== "pending";
  const cursor = continuation();
  const detour = location.hash.endsWith("/reference");
  // Beginner chapters, written labs and simulations render in Learn, outside the legacy concept player.
  const activityLink=(step:typeof topic.steps[number])=>
    /^(concept|watch|explore|trace|interview|check|quick|delayed)$/.test(step.id)
      ? step.route : stepLink(topic,step);
  const preparation = journey.path(topic.prereqs);
  return <details className="topic-guide" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{subject.title} · {group.title} · Study steps</summary>
    <p>{deviceState(true, !detour && !!location.hash.split("/")[3])} on this device · {topic.title}</p>
    {detour && cursor &&
      <p>Optional reference · <a href={cursor.hash}>Return to {cursor.title}</a></p>}
    <p onClick={referenceClick}>Before this topic · {preparation.length ? preparation.map(key =>
      <a key={key} href={journey.topics.get(key)!.route}>{journey.topics.get(key)!.title} </a>) : "Start here"}</p>
    {topic.related.length > 0 && <p onClick={referenceClick}>Optional connections · {topic.related.map(key =>
      <a key={key} href={journey.topics.get(key)!.route}>{journey.topics.get(key)!.title} </a>)}</p>}
    {status ? <>
      <p>Confirmed progress · {status.needsReassessment || status.latestRecallNeedsReview ? "Needs reassessment" :
        status.masteryEvidence ? "Independent and delayed concept matches" :
        status.independentlyAssessed ? "Independently assessed" : status.practiced ? "Practiced" : "No recorded attempt"}
        {status.revisionDue && " · Revision due"} · {remaining!.length} required steps remaining</p>
      {status.initial === "assisted" && <p>The first check used help. It counts as practice.</p>}
      {status.initial === "missed" && <p>The first check missed a prediction or its mechanism.</p>}
      {repair ? <p>Review the first check. Repeating it cannot earn independent credit.{" "}
        <a href={"#knowledge/" + id}>See evidence and review options</a></p> :
        next ? <p><a href={activityLink(next)}>Next required action · {next.title}</a></p> :
        after ? <p><a href={after.route}>Next topic · {after.title}</a></p> : <p>Required work complete.</p>}
    </> : <p>{state === "unavailable" ? "Progress unavailable. Try reopening these steps." : "Checking saved work…"}</p>}
    <ol onClick={detour ? referenceClick : undefined}>{topic.steps.filter(step=>!step.id.startsWith("lab-") || step.id==="lab-build").map(step => <li key={step.id}>
      {step.id === "delayed" && status?.reviewStep !== "delayed" && (!status || status.delayed === "pending")
        ? "Seven-day follow-up · locked" : <a href={activityLink(step)}>{step.title}</a>}
      {" · "}{step.criterion === "optional" ? "Optional" : remaining && !remaining.includes(step.id) ? "Done" : "Required"}
      {step.id === "apply" && topic.application && " · " + applicationLabels[topic.application.relationship]}
    </li>)}</ol>
    {id === hashMap && <p>Message consistency is an advanced extension after transactions and queues.
      It assesses delivery skills separately. Java code execution is unavailable.</p>}
    {topic.previous && <a href={journey.topics.get(topic.previous)!.route}>Previous · {journey.topics.get(topic.previous)!.title}</a>}
    {after && after.subject !== subject.id && <p><a href={after.route}>Explore next subject · {after.title}</a></p>}
  </details>;
}
