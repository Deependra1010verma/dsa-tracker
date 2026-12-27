import { receiptTransfers } from "../boot/catalog.js";
import { jdbcPilot, jdbcTransfers } from "../persistence/catalog.js";
import { advancedJavaPilots, practicalTrackFor } from "./advancedJavaPractice.js";
import { foundationPilots } from "./javaFoundations.js";
import {sqlSteps} from "./sql.js";
import {exerciseTopic} from "./javaScope.js";
import {workFor} from "./javaWork.js";
import { keyTasks, labQuestion, labFamily, executionFor } from "./keyLab.js";
// Server-only identity adapter. Item bodies and grading remain in their original engines.
import { externalCases } from "../career/external.js";
import { javaTopics, extraPrompts } from "../knowledge/catalog.js";
import { coreQuestionBank } from "../interview/coreJava.js";
import { questionBank } from "../interview/javaCollections.js";
import { coreCapstoneRef, capstoneRef } from "../interview/contract.js";
import { assessedSkill, cases } from "../engineering/cases.js";
import { labRefs, allLabs } from "../engineering/contract.js";
import { exerciseFor, lessons } from "./lessons.js";
import { lessonQuestion, interviewQuestion, canonicalInterviewQuestion } from "./questionIds.js";
import { learningReferences } from "./identity.js";
import type { Topic, StepKind, Level } from "./journey.js";

export type CompanySource = {
  company: string; role?: string; url: string; published: string; verifiedAt: string;
  status: "verified";
  relation: "reported" | "similar" | "official";
};
// Only reviewed attributions may enter the index. No employer claims ship by default.
export function validateAttribution(source: CompanySource, now: number) {
  if (!source.company.trim() || source.status !== "verified" || !URL.canParse(source.url) ||
    new URL(source.url).protocol !== "https:" ||
    !(Date.parse(source.published) <= Date.parse(source.verifiedAt) && Date.parse(source.verifiedAt) <= now))
    throw Error("Invalid company attribution");
}

const laterSql: Record<string, string> = {
  "pg17-relational-1@1":"db:joins",
  "pg17-filtering-1@1":"db:joins",
  "pg17-joins-1@1":"db:aggregation",
  "pg17-constraints-1@1":"db:transactions",
  "pg17-constraints-2@1":"db:windows",
};

export type Question = {
  id: string; family: string; variant: string; kind: StepKind;
  subject: string; module: string; topic: string; skill: string; level: Level;
  prerequisites: string[]; roles: string[]; sources: string[];
  company?: CompanySource; protected: boolean;
  variation: "original" | "changed input" | "changed case" | "follow-up";
  // Protected aliases still obey interview disclosure even for a public practice source.
  interviewAliases: string[];
  // Capability references only. The source decides when disclosure is legal.
  support: ("hint" | "solution" | "explanation" | "follow-ups" | "revision")[];
  execution?: { runtime: string; fixtureEdition: string; tests: string[] };
};
export type QuestionHistory = {
  questionId: string; bookmarked: boolean;
  attempts: { sourceId: string; at: string; confidence?: number | string; mistakes?: string[];
    assistance: "assisted" | "independent" | "unknown"; previouslySeen: boolean }[];
};

// Same exact item across surfaces, distinct variants within a family.
export function questionIndex(topics: Map<string, Topic>, attributions: ReadonlyMap<string, CompanySource> = new Map()) {
  const items = new Map<string, Question>();
  function add(topic: string, family: string, variant: string, kind: StepKind,
    support: Question["support"], guarded: boolean, sources: string[] = [], id = family + "/" + variant) {
    const t = topics.get(topic);
    if (!t || items.has(id)) throw Error("Missing topic or duplicate question " + id);
    const q: Question = {
      id, family, variant, kind, subject: t.subject, module: t.module, topic, skill: t.id,
      level: t.level, prerequisites: t.prereqs, roles: t.subject === "frontend"
        ? ["Full-Stack Developer"] : ["Backend Software Engineer", "Product-company Software Engineer"],
      protected: guarded, support, sources, interviewAliases: [],
      variation: variant === "delayed" || variant === "return" ? "changed case" :
        variant === "1" || variant === "2" ? "changed input" : "original",
    };
    items.set(id, q);
  }
  for (const t of topics.values()) {
    add(t.id, t.id, "public", "interview", ["explanation", "follow-ups"], false, [], t.id);
    if(/^(db|hibernate|spring|os|net|lld|hld|devops|frontend):/.test(t.id)) for(const item of sqlSteps(t.id)) {
      const write=item.mode==="write";
      add(t.id,item.id,item.mode,write?("type" in item?item.type:"coding"):"debugging",["solution","explanation"],/^(pattern|arch|ops|ui)-/.test(item.id),[],item.question);
      const q=items.get(item.question)!;
      if(write && item.id.startsWith("orm66-")) q.execution={runtime:"Hibernate ORM 6.6",fixtureEdition:item.id,tests:["ReceiptPersistenceTest"]};
      else if(write && item.id.startsWith("pg17-")) q.execution={runtime:"PostgreSQL 17",fixtureEdition:item.id,tests:["published seed","edge dataset"]};
      else if(!write) q.variation="changed case";
      if (laterSql[item.id]) {
        q.prerequisites=[...q.prerequisites,laterSql[item.id]];
        if(q.level==="foundation")q.level="practical";
      }
      if(item.id.startsWith("boot35-ops-") || item.id.endsWith("-2@1") || item.id.endsWith("-3@1") || item.id.endsWith("-4@1")) q.level="advanced";
    }
    if(t.steps.some(s=>s.id==="repair")) {
      add(t.id,t.edition,"repair","assessment",["explanation"],true);
      items.get(t.edition+"/repair")!.variation="changed case";
    }
    for (const stage of ["initial", "delayed"])
      add(t.id, t.edition, stage, "assessment", ["explanation", "revision"], true);
  }
  for (const [code, topic, id] of receiptTransfers) {
    add(topic,"spring-receipt@1",id.split("/")[1],"coding",["hint","explanation","solution"],true);
    items.get(id)!.variation = "changed case";
    items.get(id)!.execution = {runtime:"Spring Boot 3.5 and PostgreSQL 17",fixtureEdition:code,tests:["HTTP response","tenant isolation","independently read committed state and rollback"]};
  }
  const [jdbc, jdbcTopic, jdbcQuestion] = jdbcPilot;
  add(jdbcTopic,"jdbc@1","transaction","coding",["hint","explanation","solution"],true);
  items.get(jdbcQuestion)!.prerequisites = ["db:transactions","java:resources"];
  items.get(jdbcQuestion)!.execution = {runtime:"Java 21 and PostgreSQL 17", fixtureEdition:jdbc, tests:["commit","rollback","missing and duplicate receipts","quoted reference"]};
  for (const [code, topic, id] of jdbcTransfers) {
    add(topic,"jdbc@1",id.split("/")[1],"coding",["hint","explanation","solution"],true);
    items.get(id)!.variation = "changed case";
    items.get(id)!.prerequisites = ["db:transactions","java:resources"];
    items.get(id)!.execution = {runtime:"Java 21 and PostgreSQL 17",fixtureEdition:code,tests:["constraint failure and committed state","pool lease return"]};
  }
  for (const [code,topic,id] of [...foundationPilots,...advancedJavaPilots]) {
    const variant = id.split("/")[1];
    add(topic,id,variant,"coding",["hint","solution","explanation"],true,[],id);
    const item = items.get(id)!;
    const track=practicalTrackFor(code);
    if (track && (code===track.transfer || code===track.delayed)) {
      item.family=track.family;
      item.variation="changed case";
    }
    item.level = code.startsWith("foundation-") ? "foundation" : "practical";
    item.execution = {runtime:"Java 21",fixtureEdition:code,tests:["example","boundary","protected"]};
  }
  for (const [id, topic] of Object.entries(extraPrompts)) {
    if (topics.has(topic)) add(topic, id, "case", "application", ["explanation"], true, [], id);
  }
  for (const { key, mode } of externalCases) {
    if ((mode === "Machine coding" || mode==="System design") && topics.has(key)) {
      const id="external/v1/"+key;
      const added=mode==="System design" || key.startsWith("lld:") && !["lld:requirements","lld:reservation"].includes(key);
      add(key,added?id:"external/v1",key,mode==="System design"?"interview":"coding",["follow-ups"],true,[],id);
      if(added && mode!=="System design")items.get(id)!.execution={runtime:"Java 21",fixtureEdition:id,tests:["Checks.java"]};
    }
  }
  for (const ref of learningReferences) {
    const lesson = lessons[ref];
    for (const exercise of lesson.exerciseIds) {
      const topic=exerciseTopic(ref,exercise);
      const scenario=workFor(ref,exercise);
      for (const seed of [0, 1, 2]) {
        const item = exerciseFor(ref, exercise, seed);
        if (!item) continue;
        const support: Question["support"] = [];
        if (item.solutionSource) support.push("solution");
        if (item.explanation) support.push("explanation");
        if (item.followUps?.length && item.mode === "response") support.push("follow-ups");
        if (item.recallPrompt && item.mode !== "response") support.push("revision");
        const kind = scenario ? (item.mode==="response"?"coding":exercise.startsWith("repair-")?"debugging":"application") : topics.get(topic)?.steps.find(s => s.exercise === exercise)?.kind ??
          (/^(Debug|Fix a bug)/.test(item.title) ? "debugging" : item.mode === "output" ? "prediction"
            : item.mode === "response" ? "interview" : item.mode === "rubric" ? "revision" : "theory");
        add(topic, ref + "/" + exercise, String(seed), kind, support, false,
          lesson.content.sources.map(s => s[1]), lessonQuestion(ref, exercise, seed));
        if(scenario) {
          const q=items.get(lessonQuestion(ref,exercise,seed))!;
          q.family=ref+"/work-"+scenario.id;
          q.level=item.mode==="response"?"practical":"advanced";
          if(item.mode==="response") {
            q.support.push("hint");
            q.execution={runtime:"Java 21",fixtureEdition:"work-"+scenario.id+"@1",tests:["normal","boundary"]};
          } else q.variation="changed case";
        }
      }
    }
  }
  for (const [ref, bank] of [[capstoneRef, questionBank], [coreCapstoneRef, coreQuestionBank]] as const) {
    for (const q of bank) {
      const id = interviewQuestion(ref, q.id);
      if (q.from) {
        const source = items.get(canonicalInterviewQuestion(ref, q));
        if (!source || items.has(id) || exerciseFor(q.topic, q.from.exercise, q.from.seed)?.prompt !== q.prompt)
          throw Error("Invalid interview reuse " + id);
        source.protected = true;
        source.interviewAliases.push(id);
        items.set(id, source);
      } else {
        add(javaTopics[q.topic], ref + "/" + q.topic, q.id,
          q.mode === "output" ? "prediction" : q.role === "case" ? "application" : "interview",
          q.followUps?.length ? ["follow-ups"] : ["explanation"], true, [...q.sourceUrls], id);
        if (q.role === "follow-up") items.get(id)!.variation = "follow-up";
      }
    }
  }
  for (const lab of allLabs) {
    for (const stage of ["initial", "return"] as const) {
      add(assessedSkill(lab, stage), labRefs[lab], stage, "application",
        ["hint", "explanation", "revision"], true);
      items.get(labRefs[lab] + "/" + stage)!.prerequisites = cases[lab].requires;
    }
  }
  for (const [id,,group,kind,level] of keyTasks) {
    const coding=id==="build" || id==="solo";
    add("java:equality",labFamily(group),id,kind,["hint","explanation","revision",...(coding?["solution" as const]:[])],true,
      lessons["java-equality@1"].content.sources.map(s=>s[1]),labQuestion(id));
    const q=items.get(labQuestion(id))!;
    q.level=level;
    q.variation=id==="build" || ["missing","remove","capacity","range"].includes(id) ? "original" : "changed case";
    if (coding) q.execution=executionFor(id);
  }
  for (const q of new Set(items.values())) if (q.topic==="java:equality") {
    if (["compare-identity","hash-contract","collision-invoices"].some(id=>q.family==="java-equality@1/"+id && /^\d$/.test(q.variant))) q.level="foundation";
    if (q.family==="java-collections-interview@1/java-equality@1") q.level="advanced";
  }
  for (const topic of topics.values()) {
    for (const step of topic.steps) {
      if (step.questionId && items.get(step.questionId)?.topic !== topic.id)
        throw Error("Unmapped question " + step.id);
    }
  }
  for (const [id, source] of attributions) {
    const q = items.get(id);
    if (!q || q.id !== id) throw Error("Attribution needs a canonical question");
    validateAttribution(source, Date.now());
    q.company = source;
  }
  return items;
}
