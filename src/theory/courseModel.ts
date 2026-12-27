import { journey } from "../api/learning/catalog";
import { hashMap, subjectProgress, type Step, type Subject, type Topic } from "../api/learning/journey";
import type { TopicProgress } from "../api/learning/progress";
import { continuation, courseLesson, courseTopic, lessonPosition } from "./continuation";
import { javaEqualityRef } from "../api/learning/identity";
import { readConceptVisits } from "./conceptVisits";

export const outcomes: Record<string, string> = {
  java: "Trace Java programs, choose collections and reason about concurrency.",
  oop: "Model behavior with objects, contracts and composition.",
  db: "Write queries and explain how indexes and transactions affect results.",
  os: "Trace scheduling, memory access and synchronization.",
  net: "Follow a request through DNS, transport and HTTP.",
  spring: "Build and test a request path from controller to service.",
  hibernate: "Predict persistence, query counts and transaction behavior.",
  lld: "Turn requirements into maintainable interfaces and object interactions.",
  hld: "Design services for scale, failure and recovery.",
  devops: "Diagnose a release, monitor service health and plan a rollback.",
  frontend: "Build an accessible client that handles real API failures.",
};
export const subjectLink = (id: string) => "#learn/subject/" + id;
export const startTopic = (id: string) => courseTopic(id) + "/overview";
export function stepLink(t: Topic, step: Step, reference = false) {
  const route = courseLesson(step.route.replace(t.route + "/", courseTopic(t.id) + "/"));
  return reference && route.startsWith("#learn/topic/") ? route + "/reference" : route;
}

export function resolveTopic(hash: string) {
  if (lessonPosition(hash)?.ref === javaEqualityRef) return journey.topics.get(hashMap);
  if (/^#(?:learn\/topic|theory\/[a-z]+)\//.test(hash)) return journey.topics.get(hash.split("/")[2]);
}

export function currentStep(topic: Topic, hash: string) {
  const lesson = lessonPosition(hash);
  if (lesson?.section === "Practice") return topic.steps.find(s => s.exercise === lesson.activity);
  if (lesson?.section === "Notes") return undefined;
  const route = courseLesson(hash.replace(topic.route, courseTopic(topic.id)).replace(/\/reference$/, ""));
  return topic.steps.find(s => stepLink(topic,s) === route) ?? topic.steps[0];
}

export function resumeTarget() {
  const cursor = continuation();
  const recent = readConceptVisits()?.recent;
  if (!cursor) {
    const topic = recent && journey.topics.get(recent);
    return topic ? { hash:startTopic(topic.id), title:topic.title } : undefined;
  }
  const topic = resolveTopic(cursor.hash);
  if (!topic) return cursor;
  const route = cursor.hash === topic.route && topic.watch === "inline"
    ? courseTopic(topic.id) + "/watch" : courseLesson(cursor.hash.replace(topic.route, courseTopic(topic.id)));
  return { hash: route, title:topic.title };
}

export function statusLabel(row?: TopicProgress, opened = false) {
  if (row?.needsReassessment || row?.latestRecallNeedsReview) return "Needs reassessment";
  if (row?.masteryEvidence) return "Delayed concept match";
  if (row?.conceptual) return "Concept matched";
  if (row?.independentlyAssessed) return row.initial === "missed" && !row.complete ? "Assessed · revisit" : "Independently assessed";
  if (row?.practiced) return row.initial === "assisted" ? "Practiced with help" : "Practiced";
  return opened ? "Opened" : "Not started";
}

export function standing(subject: Subject, rows: Record<string,TopicProgress>) {
  const topics = subject.modules.flatMap(m => m.topics);
  const done = new Set(topics.filter(t => rows[t.id]?.complete).map(t => t.id));
  const due = topics.filter(t => rows[t.id]?.revisionDue);
  return { ...subjectProgress(subject, done), count: topics.length, done: done.size, due };
}

export function recommendation(t: Topic, row?: TopicProgress) {
  if(row?.freshCheck) return {href:stepLink(t,t.steps.find(s=>s.id==="repair")!),label:"Try a fresh case",why:"Check the same skill independently"};
  if(row?.nextCheck) {
    const step = t.steps.find(s=>s.id===row.nextCheck);
    if(step) return {href:stepLink(t,step),label:step.title,why:"Check the skill in a new scenario"};
  }
  const repair=t.steps.find(s=>s.id==="lab-"+row?.repairTask);
  if (repair) return {href:stepLink(t,repair),label:repair.title,why:"Try a changed constraint"};
  const step = t.steps.find(s => s.id === row?.reviewStep);
  if (step) return { href:stepLink(t,step), label:step.title, why:"Revision is due" };
  if (row?.needsReassessment || row?.nextRecoveryAt) {
    return {href:courseTopic(t.id)+"/trace",label:"Revisit the worked example",
      why:row.nextRecoveryAt ? "A fresh check is scheduled" : "Review the gap before trying an unfamiliar case"};
  }
  if (row?.conceptual || row?.complete) {
    const next = t.next && journey.topics.get(t.next);
    return next ? { href:startTopic(next.id), label:next.title, why:row.complete?"Concept checks complete":"Concept matched · further evidence pending" }
      : { href:subjectLink(t.subject), label:"Review your syllabus", why:"End of the course" };
  }
  const work = t.steps.find(s => s.id === row?.remaining[0]);
  if (work?.id === "check" && row?.initial !== "pending")
    return {href:stepLink(t,work), label:"Review your first response", why:"An independent match is still needed"};
  if (work && row?.practiced) return { href:stepLink(t,work), label:work.title, why:"Next required step" };
  return { href:startTopic(t.id), label:t.title, why:"Start with the explanation" };
}

export function sectionFor(step: Step) {
  if (step.id==="lab-recall" || step.kind === "revision" && !step.exercise) return "Revision";
  if (/^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(step.id) || /^(foundation|java)-/.test(step.id) || step.id.startsWith("lab-") || step.exercise || ["check","repair","reassessment","question","bank","interview","apply"].includes(step.id)) return "Practice";
  return "Learn";
}
