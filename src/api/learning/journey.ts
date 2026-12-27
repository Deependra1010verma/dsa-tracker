import { advancedJavaPilots } from "./advancedJavaPractice.js";
import { foundationPilots, foundationSteps, type FoundationTopic } from "./javaFoundations.js";
import {hasRecovery} from "../theory/assessmentPolicy.js";
import {designTopics} from "./designTrace.js";
import {simulations} from "./simulation.js";
import {incidentTopics} from "./incidents.js";
import {sqlSteps} from "./sql.js";
import { keyTasks, labPath, labQuestion } from "./keyLab.js";
import { capstoneRef } from "../interview/contract.js";
import { lessonQuestion } from "./questionIds.js";
import type { Lab } from "../engineering/contract.js";
import type { TransferRef } from "../theory/javaPilot.js";
import { javaEqualityRef } from "./identity.js";

export type Level = "foundation" | "practical" | "advanced";
export type StepKind = "concept" | "visualization" | "worked-example" | "prediction" |
  "experiment" | "theory" | "coding" | "debugging" | "application" |
  "interview" | "assessment" | "revision";
export type Relationship = "direct" | "related" | "transfer";
export const applicationLabels = {
  direct: "Direct practice", related: "Related application", transfer: "Cross-topic transfer",
};
export type Application = { lab: Lab; relationship: Relationship };
export type TopicSource = {
  id: string; title: string; level: Level; prereqs: string[]; edition: TransferRef;
  watch: "inline" | "episode" | null; application?: Application;
};
export type ModuleSource = { id: string; title: string; topics: TopicSource[] };
export type SubjectSource = { id: string; title: string; entry: string; modules: ModuleSource[] };
export type Step = {
  id: string; kind: StepKind; title: string; route: string;
  // Reading is recommended, never a credit-bearing event.
  criterion: "optional" | "attempt" | "independent";
  exercise?: string; questionId?: string;
};
export type Topic = TopicSource & {
  subject: string; module: string; route: string; steps: Step[];
  previous?: string; next?: string; related: string[];
};
export type Subject = Omit<SubjectSource, "modules"> & {
  modules: (Omit<ModuleSource, "topics"> & { topics: Topic[] })[];
  nextSubject?: string;
};
export const hashMap = "java:equality";
import {conceptRoute} from "./conceptRoute.js";
export {conceptRoute};

export function classifyApplication(id: string, assessed: string, foundations: readonly string[]): Relationship {
  if (id === assessed) return "direct";
  return foundations.includes(id) || id.split(":")[0] === assessed.split(":")[0] ? "related" : "transfer";
}

function sequence(t: TopicSource) {
  const base = conceptRoute(t.id);
  const steps: Step[] = [];
  function add(id: string, kind: StepKind, title: string, route: string,
    criterion: Step["criterion"] = "optional", exercise?: string) {
    const questionId = exercise ? lessonQuestion(javaEqualityRef, exercise, 0) :
      id === "question" ? t.id : id === "check" ? t.edition + "/initial" :
      id==="repair"?t.edition+"/repair":id === "delayed" ? t.edition + "/delayed" : undefined;
    steps.push({ id, kind, title, route, criterion, exercise, questionId });
  }
  const native = "#learn/lesson/" + javaEqualityRef;
  function exercise(id: string, kind: StepKind, title: string, required = true) {
    add(id, kind, title, native + "/Practice/" + id + "/0", required ? "attempt" : "optional", id);
  }
  const foundations = foundationSteps[t.id as FoundationTopic];
  if (foundations) {
    for (const [i, [id, title]] of foundations.entries())
      add(i === 0 ? "concept" : "begin-" + id, "concept", title, base + (i === 0 ? "/overview" : "/begin-" + id));
  } else {
    add("concept", "concept", "Understand the rule", base + "/overview");
  }
  if (t.id === hashMap) {
    add("identity", "concept", "Compare two tenant keys", native + "/Learn/0");
    add("worked", "worked-example", "Walk through a collision", native + "/Learn/1");
    add("mutation", "experiment", "Change a customer key after insertion", native + "/Learn/2");
  }
  for (const [code, topic, questionId, title] of [...foundationPilots,...advancedJavaPilots]) {
    if (topic === t.id) steps.push({id:code,kind:"coding",title,route:base+"/"+code,criterion:"optional",questionId});
  }
  if (t.watch) {
    const player = t.watch === "episode" ? "#theory/isolation" : base;
    add("watch", "visualization", "Watch the example", player + "/watch");
    add("explore", "experiment", "Try a different input", player + (t.watch === "episode" ? "" : "/explore"));
  }
  if (designTopics.includes(t.id)) add("design","experiment","Inspect Java calls",base+"/design");
  if (simulations[t.id] || t.id.startsWith("frontend:")) add("simulate","experiment","Run a simulation",base+"/simulate");
  if (incidentTopics.includes(t.id)) add("incident","experiment","Investigate an incident",base+"/incident");
  if (t.id==="spring:mvc" || t.id==="spring:spring-interview") add("request","experiment","Follow a receipt request",base+"/request");
  if (t.edition.startsWith("flow.")) add("trace", "experiment", "Trace a prediction", base + "/trace");
  if (t.id === hashMap) {
    exercise("compare-identity", "prediction", "Predict object identity");
    exercise("hash-contract", "theory", "Check the hash contract");
    exercise("collision-invoices", "prediction", "Predict invoice collisions");
    exercise("debug-customer", "debugging", "Repair a missing lookup");
    exercise("record-scenario", "application", "Choose a tenant key");
    exercise("key-interview", "interview", "Defend the design and answer follow-ups");
    exercise("key-rubric", "revision", "Self-assess your design", false);
    for (const [id,title,,kind] of keyTasks) steps.push({id:"lab-"+id,title,kind,route:labPath+id,criterion:"optional",questionId:labQuestion(id)});
  }
  if(/^(db|hibernate|spring|os|net|lld|hld|devops|frontend):/.test(t.id)) for(const item of sqlSteps(t.id))
    steps.push({id:item.step,title:item.label,kind:item.mode==="write"?("type" in item?item.type:"coding"):"debugging",
      route:base+"/"+item.step,criterion:"optional",questionId:item.question});
  add("interview", "interview", "Rehearse aloud", base + "/interview");
  add("question", "theory", "Write an interview answer", "#career/interviews/practice/" + t.id);
  if (t.id === hashMap) add("bank", "interview", "Open the timed Collections bank", "#learn/interview/" + capstoneRef);
  add("check", "assessment", "Take the independent check", base + "/transfer", "independent");
  if(/^(java|oop|db|hibernate|spring|os|net|lld|hld|devops|frontend):/.test(t.id)) add("repair","assessment","Fresh independent case",base+"/transfer/repair");
  if (t.application) add("apply", "application", "Investigate a service case", "#engineering/" + t.application.lab);
  add("quick", "revision", "Recall the rule", base + "/quick");
  if (t.id === hashMap) add("review", "revision", "Review a saved attempt", native + "/Review");
  add("delayed", "revision", "Seven-day follow-up", base + "/transfer/delayed");
  if (hasRecovery(t.edition)) {
    add("reassessment", "assessment", "Fresh reassessment", base + "/transfer/reassessment");
    add("retention", "revision", "Reassessment follow-up", base + "/transfer/retention");
  }
  return steps;
}

export function buildJourney(source: SubjectSource[], expected: Iterable<string> = []) {
  const subjects: Subject[] = [];
  const topics = new Map<string, Topic>();
  const identifiers = new Set<string>();
  function unique(key: string) {
    if (!key || identifiers.has(key)) throw Error("Duplicate or empty identity " + key);
    identifiers.add(key);
  }
  let previous: Topic | undefined;
  for (const subject of source) {
    unique(subject.id);
    const modules = subject.modules.map(m => {
      unique(m.id);
      if (!m.topics.length) throw Error("Empty module " + m.id);
      return { ...m, topics: m.topics.map(row => {
        unique(row.id);
        unique(row.edition);
        if (!row.id.startsWith(subject.id + ":")) throw Error("Wrong subject " + row.id);
        const topic: Topic = { ...row, subject: subject.id, module: m.id,
          previous: previous?.id, route: conceptRoute(row.id), steps: sequence(row),
          related: row.id === hashMap ? ["oop:object-contracts", "hld:outbox", "hld:streaming"] : [] };
        if (new Set(topic.steps.map(step => step.id)).size !== topic.steps.length) throw Error("Duplicate step " + row.id);
        if (previous) previous.next = row.id;
        previous = topic;
        topics.set(row.id, topic);
        return topic;
      }) };
    });
    if (modules[0]?.topics[0].id !== subject.entry) throw Error("Unreachable subject entry " + subject.id);
    if (subjects.length) subjects[subjects.length - 1].nextSubject = subject.id;
    subjects.push({ ...subject, modules });
  }
  for (const id of expected) if (!topics.has(id)) throw Error("Unreachable topic " + id);
  const order = new Map([...topics.keys()].map((id, i) => [id, i]));
  const done = new Set<string>(), visiting = new Set<string>();
  function visit(id: string) {
    if (done.has(id)) return;
    if (visiting.has(id)) throw Error("Circular prerequisite " + id);
    const t = topics.get(id);
    if (!t) throw Error("Missing topic " + id);
    visiting.add(id);
    if (new Set(t.prereqs).size !== t.prereqs.length) throw Error("Duplicate prerequisite " + id);
    for (const ref of t.related) if (!topics.has(ref)) throw Error("Missing relationship " + ref);
    t.prereqs.forEach(visit);
    visiting.delete(id);
    done.add(id);
  }
  topics.forEach(t => visit(t.id));
  topics.forEach(t => {
    if (t.prereqs.some(p => topics.get(p)!.subject === t.subject && order.get(p)! >= order.get(t.id)!)) throw Error("Prerequisite order " + t.id);
  });
  function path(milestones: readonly string[]) {
    const ordered = new Set<string>();
    function include(id: string) {
      if (ordered.has(id)) return;
      const t = topics.get(id);
      if (!t) throw Error("Missing milestone " + id);
      t.prereqs.forEach(include);
      ordered.add(id);
    }
    milestones.forEach(include);
    return [...ordered];
  }
  return { subjects, topics, path };
}

export function subjectProgress(subject: Subject, completed: ReadonlySet<string>) {
  const remaining = subject.modules.flatMap(m => m.topics).filter(t => !completed.has(t.id));
  return { complete: !remaining.length, remaining: remaining.length, next: remaining[0]?.id,
    nextSubject: remaining.length ? undefined : subject.nextSubject };
}

// A device can describe activity. It cannot supply practice or assessment results.
export function deviceState(opened: boolean, active: boolean) {
  return active ? "In progress" : opened ? "Opened" : "Unopened";
}
