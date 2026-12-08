import { networkRef, ticketRef,jvmRef,indexRef } from "../src/api/theory/contract.ts";
import { readFileSync, writeFileSync } from "node:fs";
import { capstoneRef, coreCapstoneRef } from "../src/api/interview/contract.js";
import { challengePacks } from "../src/api/dsaChallenge/content.js";
import { pilotOccurrences } from "../src/api/dsaPilot.js";
import { coreQuestionBank } from "../src/api/interview/coreJava.js";
import { validateCoreInterview } from "./validate-core-interview.js";
import { questionBank } from "../src/api/interview/javaCollections.js";
import { coreLessonCatalog, coreLessonEntries } from "../src/api/learning/coreCatalog.js";
import { coreLessons } from "../src/api/learning/coreLessons.js";
import { collectionLessonReferences, learningReferences } from "../src/api/learning/identity.js";
import { lessons } from "../src/api/learning/lessons.js";
import { validateStandardLessons } from "./validate-standard-lessons.js";

const file = new URL("../docs/curriculum-manifest.md", import.meta.url);
const errors = [...validateStandardLessons(coreLessons, learningReferences, collectionLessonReferences), ...validateCoreInterview().errors];
for (const lesson of coreLessonEntries) {
  if (lessons[lesson.ref]?.content.title !== lesson.title) errors.push("Catalog title mismatch for " + lesson.ref);
}
if (errors.length) throw new Error(errors.join("\n"));

type Status = "Implemented" | "Validated" | "Partial" | "Missing";
type Entry = readonly [scope: string, title: string, identity: string, status: Status, evidence: string];
// Add evidence after reviewing each release. A structurally valid descriptor alone stays Implemented.
const designEvidence = "[3C.2 · JDK, browser and restore](phase-3b-progress.md#3c2--core-java-api-design)";
const runtimeEvidence = "[3C.3 · JDK, browser and restore](phase-3b-progress.md#3c3--java-runtime-and-concurrency)";
const coreEvidence = new Map<string, string>([
  [coreLessonCatalog.values.ref, "[3C.1 · JDK, browser and restore](phase-3b-progress.md#3c1--core-java-foundations)"],
  [coreLessonCatalog.records.ref, "[3C.1 · JDK, browser and restore](phase-3b-progress.md#3c1--core-java-foundations)"],
  [coreLessonCatalog.interfaces.ref, designEvidence],
  [coreLessonCatalog.enums.ref, designEvidence],
  [coreLessonCatalog.strings.ref, designEvidence],
  [coreLessonCatalog.exceptions.ref, designEvidence],
  [coreLessonCatalog.lambdas.ref, designEvidence],
  [coreLessonCatalog.jvm.ref, runtimeEvidence],
  [coreLessonCatalog.visibility.ref, runtimeEvidence],
  [coreLessonCatalog.executors.ref, runtimeEvidence],
]);
const published: Entry[] = [
  ...collectionLessonReferences.map((ref): Entry => [
    "Collections", lessons[ref].content.title, ref, "Validated", "[Collections verification and coverage](phase-3b-progress.md#interview-curriculum-coverage)",
  ]),
  ["Collections", "Integrated Java Collections Interview Capstone", capstoneRef, "Validated",
    questionBank.length + " prompts · [3B.13 evidence](phase-3b-progress.md#3b13--integrated-java-collections-interview-capstone)"],
  ...coreLessons.map((lesson): Entry => {
    const evidence = coreEvidence.get(lesson.ref);
    return ["Core Java", lesson.content.title, lesson.ref, evidence ? "Validated" : "Implemented", evidence ?? "Verification pending"];
  }),
  ["Core Java", "Integrated Core Java Interview Capstone", coreCapstoneRef, "Validated",
    coreQuestionBank.length + " prompts · [3C.4 evidence](phase-3b-progress.md#3c4--integrated-core-java-interview-capstone)"],
];
const roadmap: Entry[] = [
  ["Theory studio", "The Last Ticket", ticketRef, "Validated", "[Authenticated viewing progress](phase-4-progress.md#4d--authenticated-theory-studio) · Learner evaluation pending"],
  ["Theory studio", "The Journey of a Click", networkRef, "Validated", "[Local technical verification](phase-4-progress.md#4c--the-journey-of-a-click) · [Authenticated viewing progress](phase-4-progress.md#4d--authenticated-theory-studio) · [Local narration pilot](phase-4-progress.md#4e--local-narration-pilot) · Learner evaluation pending"],
  ["Theory studio", "Why is this object still reachable?", jvmRef, "Validated", "[JVM graph, recall and transfer](theory-jvm-reachability.md) · Learner outcomes pending"],
  ["Theory studio", "Finding One in a Million", indexRef, "Validated", "[B+ tree and local verification](theory-indexing.md) · Learner outcomes pending"],
  ["Theory studio", "Journey visual revision and transfer", "journey.visual-recall@1", "Validated", "[Diagram, interview rubric, upload case and voluntary follow-up](theory-progress-recovery.md#visual-recall-edition-1) · Learner outcomes pending"],
  ["DSA", "Curricula, practice, attempt and recall records", "Phase 3B", "Validated", "[Curriculum](curriculum-audit.md) · [Evidence](data-reliability.md)"],
  ["DSA", "Graphs and Dynamic Programming attempt-evidence pilot", "3D.1", "Validated", pilotOccurrences.length + " existing occurrences · [Pilot verification](phase-3b-progress.md#3d1--dsa-attempt-evidence-and-learner-confirmed-mistakes)"],
  ["DSA", "Mastery, blind recognition and held-out transfer pilot", "3D.2", "Validated", challengePacks.length + " existing anchors · [Verification](phase-3b-progress.md#3d2--provenance-aware-mastery-and-pattern-transfer)"],
  ["DSA", "Intelligence and interview assessment", "Deferred", "Partial", "[Existing signals and outstanding work](dsa-intelligence-backlog.md)"],
];
const markdown = [
  "# Curriculum manifest", "",
  "Generated with `npm run content:manifest`. The content check detects drift. Validation includes separate evidence recorded in the linked ledger.", "",
  "| Area | Content | Identity or milestone | Status | Evidence or plan |",
  "| --- | --- | --- | --- | --- |",
  ...[...published, ...roadmap].map(([scope, title, identity, status, evidence]) =>
    "| " + [scope, title, "`" + identity + "`", status, evidence].join(" | ") + " |"), "",
  "**Implemented** means a published definition exists and verification is pending. **Validated** means the linked evidence is recorded. **Partial** means a related capability exists with remaining coverage. **Missing** means a planned deliverable has no published lesson.", "",
].join("\n");

if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== markdown) throw new Error("Curriculum manifest is stale. Run npm run content:manifest.");
  console.log("Content contracts checked for " + coreLessons.length + " standard lessons and the Core Java interview. Curriculum manifest is current.");
} else writeFileSync(file, markdown);
