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
    for (const stage of ["initial", "delayed"])
      add(t.id, t.edition, stage, "assessment", ["explanation", "revision"], true);
  }
  for (const [id, topic] of Object.entries(extraPrompts)) {
    if (topics.has(topic)) add(topic, id, "case", "application", ["explanation"], true, [], id);
  }
  for (const { key, mode } of externalCases) {
    if (mode === "Machine coding" && topics.has(key))
      add(key, "external/v1", key, "coding", ["follow-ups"], true);
  }
  for (const ref of learningReferences) {
    const lesson = lessons[ref];
    const topic = javaTopics[ref];
    for (const exercise of lesson.exerciseIds) {
      for (const seed of [0, 1, 2]) {
        const item = exerciseFor(ref, exercise, seed);
        if (!item) continue;
        const support: Question["support"] = [];
        if (item.solutionSource) support.push("solution");
        if (item.explanation) support.push("explanation");
        if (item.followUps?.length && item.mode === "response") support.push("follow-ups");
        if (item.recallPrompt && item.mode !== "response") support.push("revision");
        const kind = topics.get(topic)?.steps.find(s => s.exercise === exercise)?.kind ??
          (/^(Debug|Fix a bug)/.test(item.title) ? "debugging" : item.mode === "output" ? "prediction"
            : item.mode === "response" ? "interview" : item.mode === "rubric" ? "revision" : "theory");
        add(topic, ref + "/" + exercise, String(seed), kind, support, false,
          lesson.content.sources.map(s => s[1]), lessonQuestion(ref, exercise, seed));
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
