import { learningSequence } from "./learning-sequence.js";
import { networkRef, ticketRef,jvmRef,indexRef,isolationRef,locksRef,springRef,lldRef,hldRef,devopsRef } from "../src/api/theory/contract.ts";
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
import { theoryCurriculum } from "./theory-curriculum.js";
import { validateStandardLessons } from "./validate-standard-lessons.js";

import { validateJavaPath } from "./validate-java-path.js";

const indexFile = new URL("../src/theory/curriculum-index.json", import.meta.url);
const file = new URL("../docs/curriculum-manifest.md", import.meta.url);
const errors = [...validateStandardLessons(coreLessons, learningReferences, collectionLessonReferences), ...validateCoreInterview().errors, ...validateJavaPath()];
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
  ["Theory studio", "DevOps and Cloud · protected review", devopsRef, "Validated", "[Delivery verification and curriculum integration](sprint-batch-07.md)"],
  ["Theory studio", "Low-Level Design · protected review", lldRef, "Validated", "[Design curriculum and verification](sprint-batch-06.md)"],
  ["Theory studio", "High-Level Design · protected review", hldRef, "Validated", "[Design curriculum and verification](sprint-batch-06.md)"],
  ["Theory studio", "Spring Boot order service · protected review", springRef, "Validated", "[Spring and backend verification](sprint-batch-05.md)"],
  ["Theory studio", "Waiting Forever · independent recall and transfer", locksRef, "Validated", "[OS and networks verification](sprint-batch-04.md)"],
  ["Theory studio", "Same Query, Different Answer", isolationRef, "Validated", "[PostgreSQL visibility and protected recall](sprint-batch-03.md)"],

  ["Theory studio", "The Last Ticket", ticketRef, "Validated", "[Authenticated viewing progress](phase-4-progress.md#4d--authenticated-theory-studio) · Learner evaluation pending"],
  ["Theory studio", "The Journey of a Click", networkRef, "Validated", "[Local technical verification](phase-4-progress.md#4c--the-journey-of-a-click) · [Authenticated viewing progress](phase-4-progress.md#4d--authenticated-theory-studio) · [Local narration pilot](phase-4-progress.md#4e--local-narration-pilot) · Learner evaluation pending"],
  ["Theory studio", "Why is this object still reachable?", jvmRef, "Validated", "[JVM graph, recall and transfer](theory-jvm-reachability.md) · Learner outcomes pending"],
  ["Theory studio", "Finding One in a Million", indexRef, "Validated", "[B+ tree and local verification](theory-indexing.md) · Learner outcomes pending"],
  ["Theory studio", "Journey visual revision and transfer", "journey.visual-recall@1", "Validated", "[Diagram, interview rubric, upload case and voluntary follow-up](theory-progress-recovery.md#visual-recall-edition-1) · Learner outcomes pending"],
  ["DSA", "Curricula, practice, attempt and recall records", "Phase 3B", "Validated", "[Curriculum](curriculum-audit.md) · [Evidence](data-reliability.md)"],
  ["DSA", "Learner-confirmed attempt evidence", "3D.1", "Validated", pilotOccurrences.length + " existing occurrences · [Pilot verification](phase-3b-progress.md#3d1--dsa-attempt-evidence-and-learner-confirmed-mistakes)"],
  ["DSA", "Mastery, blind recognition and held-out transfer", "3D.2", "Validated", challengePacks.length + " existing anchors · [Verification](phase-3b-progress.md#3d2--provenance-aware-mastery-and-pattern-transfer)"],
  ["DSA", "Confidence calibration and timed problem-solving simulation", "Sprint 08", "Validated", "[Scope and verification](sprint-batch-08.md)"],
];
const validated = new Set([...published, ...roadmap].filter((entry) => entry[3] === "Validated").map((entry) => entry[2]));
const curriculum = theoryCurriculum(validated);
const { markdown: theory, index, tutorCatalog, interviewCatalog } = curriculum;
const sequenceFile = new URL("../src/api/learning/sequence.ts", import.meta.url);
const sequence = learningSequence(curriculum);
const interviewFile=new URL("../src/api/career/questions.ts",import.meta.url);
const interviewData="// Generated from reviewed curriculum sources. Server interview view controls disclosure.\nexport default "+JSON.stringify(interviewCatalog,null,1)+";\n";
const tutorFile=new URL("../src/api/tutor/catalog.ts",import.meta.url);
const tutorData="// Generated by content:manifest from reviewed curriculum definitions.\nexport default [\n"+tutorCatalog.map(row=>"  "+JSON.stringify(row)).join(",\n")+"\n];\n";
const searchData = JSON.stringify(index, null, 2) + "\n";
const markdown = [
  "# Curriculum manifest", "",
  "Generated with `npm run content:manifest`. The content check detects drift. Validation includes separate evidence recorded in the linked ledger.", "",
  "| Area | Content | Identity or milestone | Status | Evidence or plan |",
  "| --- | --- | --- | --- | --- |",
  ...[...published, ...roadmap].map(([scope, title, identity, status, evidence]) =>
    "| " + [scope, title, "`" + identity + "`", status, evidence].join(" | ") + " |"), "",
  "**Implemented** means a published definition exists and verification is pending. **Validated** means the linked evidence is recorded. **Partial** means a related capability exists with remaining coverage. **Missing** means a planned deliverable has no published lesson.", "",
  ...theory,
].join("\n");

if (process.argv.includes("--check")) {
  if (readFileSync(sequenceFile,"utf8") !== sequence) throw Error("Learning sequence is stale");
  if(readFileSync(interviewFile,"utf8")!==interviewData)throw new Error("Interview catalog is stale");
  if(readFileSync(tutorFile,"utf8")!==tutorData) throw new Error("Tutor prerequisite catalog is stale.");
  if (readFileSync(file, "utf8") !== markdown) throw new Error("Curriculum manifest is stale. Run npm run content:manifest.");
  if (readFileSync(indexFile, "utf8") !== searchData) throw new Error("Theory search index is stale. Run npm run content:manifest.");
  console.log(`Content contracts and prerequisite graph checked for ${index.reduce((count, group) => count + group.concepts.length, 0)} objective routes. Curriculum manifest and search index are current.`);
} else {
  writeFileSync(sequenceFile, sequence);
  writeFileSync(interviewFile,interviewData);
  writeFileSync(tutorFile,tutorData);
  writeFileSync(file, markdown);
  writeFileSync(indexFile, searchData);
}
