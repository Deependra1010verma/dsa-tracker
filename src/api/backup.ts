import { HubModel, validHub } from "./learning/hubStore.js";
import { validKeyWork } from "./learning/keyWork.js";
import { PositionModel, validPosition } from "./learning/position.js";
import { planSet } from "./personalPlan.js";
import {validSessionLinks} from "./career/assessment.js";

import {labOf,investigation} from "./engineering/contract.js";
import {productionRoutes,isStudioRef} from "./theory/javaPilot.js";
import {expanded as expandedCareer,growthFeature} from "./career/capacity.js";
import {Career} from "./career/model.js";
import {replay} from "./career/domain.js";
import type {Journal} from "./career/contract.js";
import mongoose, { type ClientSession, type Schema } from "mongoose";
import {checksum} from "./checksum.js";
import {
  Activity,
  DeletedProblem,
  GeneralNoteModelExport,
  Problem,
  Topic,
  StudyPreferenceModel,
} from "./models.js";
import { isLearningReference } from "./learning/identity.js";
import { coreLessonEntries } from "./learning/coreCatalog.js";
import { LearningModel } from "./learning/model.js";
import { validLearningRecord } from "./learning/record.js";
import { InterviewModel } from "./interview/model.js";
import { isInterviewContent } from "./interview/contract.js";
import { sameStart, validInterviewRecord, type InterviewRecord } from "./interview/record.js";
import { safeWebUrl } from "./webUrl.js";
import { browserBackupBytes, recoveryBackupBytes, currentBackupVersion, validBackupPreferences, type BackupPreferences } from "./backupFormat.js";
import { studyPreferencesId, validPreferenceVersion, validStudyPreferences } from "./studyPreferences.js";
import { validAttempt, type Attempt } from "./attempt.js";
import { pilotOccurrence } from "./dsaPilot.js";
import { validChallengeSessions } from "./dsaChallenge/session.js";
import { observationKey } from "./attemptEvidence.js";
import { isReviewOperationId, isReviewOutcome } from "./reviewOutcome.js";

import { TheoryProgress, withTheoryMaps } from "./theory/progress.js";
import {canRepair} from "./theory/javaFeedback.js";
import {isPilotRef} from "./theory/javaPilot.js";
import { validProgress } from "./theory/contract.js";

import {TutorSession,validSession} from "./tutor/session.js";
const models = {
  career:Career,tutor:TutorSession,
  topics: Topic,
  problems: Problem,
  activities: Activity,
  notes: GeneralNoteModelExport,
  archives: DeletedProblem,
  preferences: StudyPreferenceModel,
  learning: LearningModel,
  interviews: InterviewModel,
  theory: TheoryProgress,
  positions: PositionModel,
  practice: HubModel,
};
export type Table = keyof typeof models;
export const tables = Object.keys(models) as Table[];
type Row = Record<string, any>;
export type Rows = Record<Exclude<Table,"positions"|"practice">, Row[]> & {positions?: Row[];practice?:Row[]};
export type Store = "mongo" | "demo" | "memory";
const ejson = mongoose.mongo.BSON.EJSON;

export class BackupError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function reject(message: string): never {
  throw new BackupError(message);
}
function record(x: unknown): x is Row {
  return !!x && typeof x === "object" && !Array.isArray(x);
}
const id = (value: unknown) => String(value);
const dates = new Set([
  "createdAt",
  "updatedAt",
  "deletedAt",
  "occurredAt",
  "solvedAt",
  "revisitAt",
  "lastRevisionAt",
  "nextRevisionAt",
  "revisionCompletedAt",
]);
function checkShape(value: unknown, depth = 0) {
  if (depth > 16) reject("Backup nesting exceeds the limit.");
  if (Array.isArray(value)) {
    if (value.length > 15000) reject("Too many records.");
    for (const item of value) checkShape(item, depth + 1);
    return;
  }
  if (!record(value)) return;
  for (const [key, item] of Object.entries(value)) {
    if (key === "$oid" || key === "$date") {
      if (
        Object.keys(value).length !== 1 ||
        typeof item !== "string" ||
        (key === "$oid"
          ? !/^[0-9a-f]{24}$/.test(item)
          : !Number.isFinite(Date.parse(item)))
      )
        reject("Invalid typed value.");
    } else if (
      key.startsWith("$") ||
      key.includes(".") ||
      ["__proto__", "prototype", "constructor"].includes(key)
    )
      reject("Invalid backup field.");
    checkShape(item, depth + 1);
  }
}
function identifier(v: unknown, store: Store) {
  return store === "mongo"
    ? v instanceof mongoose.Types.ObjectId
    : typeof v === "string" && v.length > 0 && v.length <= 512;
}
function fields(row: Row, schema: Schema, store: Store, allowLegacy = false) {
  for (const [key, value] of Object.entries(row)) {
    const field = schema.path(key) as any;
    if (!field) reject("Unknown field in backup: " + key);
    if (value == null) continue; // legacy optional fields may be explicit nulls
    if (key === "platformUrl" && value !== "" && !safeWebUrl(value))
      reject("Invalid platform URL.");
    if (key === "pendingActivity" && (!Array.isArray(value) || value.length))
      reject("Unprojected activity in backup.");
    if (key === "studyVersions") {
      const keys = [
        "shortNote",
        "longNote",
        "codeSnippet",
        "mistakeLog",
        "mistakeTrigger",
        "mistakeReason",
        "mistakeFix",
        "compareBruteForce",
        "compareOptimized",
        "compareWhyBetter",
        "pattern",
        "codeSnippetLang",
        "invariant",
      ];
      if (
        !Array.isArray(value) ||
        value.length > 5 ||
        !value.every(
          (h) =>
            record(h) &&
            h.at instanceof Date &&
            record(h.fields) &&
            Object.entries(h.fields).every(
              ([k, v]) => keys.includes(k) && typeof v === "string",
            ),
        )
      )
        reject("Invalid problem note history.");
    }
    if (
      key === "attempts" &&
      (!Array.isArray(value) ||
        !value.every(validAttempt) ||
        new Set(value.map((a) => a.id)).size !== value.length)
    )
      reject("Invalid attempts.");
    if (key === "attempts") {
      const observations = (value as Attempt[]).flatMap(({ evidence }) => evidence ?? []);
      if (new Set(observations.map(({ operationId }) => operationId)).size !== observations.length ||
          new Set(observations.map(observationKey)).size !== observations.length) reject("Duplicate attempt observations.");
    }
    if (key === "reviewOutcomes" &&
      (!Array.isArray(value) ||
        !value.every((entry) =>
          record(entry) && isReviewOperationId(entry.operationId) &&
          isReviewOutcome(entry.outcome) && entry.reviewedAt instanceof Date &&
          Number.isFinite(+entry.reviewedAt),
        ) ||
        new Set(value.map((entry) => entry.operationId)).size !== value.length)) {
      reject("Invalid review outcomes.");
    }
    if (field.instance === "Array") {
      if (!Array.isArray(value)) reject("Expected an array for " + key);
      if (field.schema)
        for (const item of value) {
          if (!record(item)) reject("Invalid nested record.");
          fields(item, field.schema, store);
        }
      else if (
        field.caster?.instance === "String" &&
        !value.every((v) => typeof v === "string")
      )
        reject("Invalid text list.");
    } else if (field.instance === "ObjectId" && !identifier(value, store))
      reject("Invalid identity for " + key);
    else if (
      field.instance === "String" &&
      (typeof value !== "string" ||
        (field.enumValues?.length && !field.enumValues.includes(value) &&
          !(allowLegacy && schema === Problem.schema && key === "status" && value === "shaky")))
    )
      reject("Invalid text for " + key);
    else if (
      field.instance === "Number" &&
      (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    )
      reject("Invalid number for " + key);
    else if (field.instance === "Boolean" && typeof value !== "boolean")
      reject("Invalid flag for " + key);
    else if (
      (field.instance === "Date" || dates.has(key)) &&
      (!(value instanceof Date) || !Number.isFinite(+value))
    )
      reject("Invalid timestamp for " + key);
  }
}
function validateRows(rows: Rows, store: Store, allowLegacy = false) {
  for (const table of tables) {
    if (table === "practice") {
      if(rows.practice!==undefined && (!Array.isArray(rows.practice) || rows.practice.length>1 || !rows.practice.every(row=>validHub(row as import("./learning/hub.js").Hub))))
        reject("Invalid practice bookmarks or session.");
      continue;
    }
    if (table === "positions") {
      if (rows.positions!==undefined && (!Array.isArray(rows.positions) || rows.positions.length>1 || !rows.positions.every(validPosition)))
        reject("Unsupported learning position or edition. Restore with a compatible release.");
      continue;
    }
    if (table === "career") {
      if (rows.career === undefined) continue;
      if (!Array.isArray(rows.career) || rows.career.length > 1) reject("Invalid career workspace.");
      for (const row of rows.career) {
        const journal = row as Journal;
        let state;
        try { state = replay(journal); } catch { reject("Invalid career history or edition."); }
        if(state!.mocks && (!Array.isArray(rows.theory)|| !validSessionLinks(state!,rows.theory.filter(validProgress)))) reject("Missing or inconsistent session evidence.");
        for (const block of state!.blocks.filter(b => b.startedAt)) {
          const session = rows.tutor?.find(r => r._id === block.id);
          const claim = journal.events.find(e => e.command.action === "start-block" && e.command.data.key === block.id);
          if (!session || !claim || session.receipts?.[0]?.id !== claim.command.id ||
              session.receipts[0].hash !== checksum({action:"start",session:block.id,expected:0,
                operation:claim.command.id, planRevision:claim.command.expected, settings:block.settings, keys:block.keys}))
            reject("Missing or inconsistent planned tutor session.");
        }
        for (const round of state!.rounds) for (const ref of round.sections) {
          const assessment = rows.interviews?.find(i => i._id === ref);
          const link = journal.events.find(e => e.command.action === "link" && e.command.data.session === ref);
          if (!assessment?.completion || !link || assessment.startedAt < round.start ||
              assessment.completion.at > link.at || (round.end && assessment.completion.at > round.end))
            reject("Missing or inconsistent linked assessment.");
        }
      }
      continue;
    }
    if (!Array.isArray(rows[table])) reject("Missing table " + table);
    if(table==="tutor"){
      if(!rows.tutor.every(validSession) || rows.tutor.filter(r=>r.active).length>1 || new Set(rows.tutor.map(r=>r._id)).size!==rows.tutor.length)reject("Invalid tutor session history.");
      continue;
    }
    if (table === "theory") {
      const identities = new Set<string>();
      for (const row of rows.theory) {
        if (!validProgress(row) || identities.has(row._id)) reject("Invalid or unsupported theory episode progress.");
        if(row.pilot?.repair && (!isPilotRef(row._id) || !canRepair(row._id,row,Date.parse(row.pilot.repair.at)))) reject("Invalid repair eligibility.");
        identities.add(row._id);
      }
      continue;
    }
    if (table === "interviews") {
      const identities = new Map<string, InterviewRecord>();
      for (const row of rows.interviews) {
        if (record(row) && !isInterviewContent(row.content))
          reject("Unsupported interview content version. Restore with a release that supports this assessment.");
        if (!validInterviewRecord(row) || identities.has(row._id)) reject("Invalid or duplicate interview assessment.");
        identities.set(row._id, row);
      }
      for (const interview of identities.values()) {
        if (!interview.replayOf) continue;
        const parent = identities.get(interview.replayOf);
        if (!parent?.completion || parent.completion.at > interview.startedAt ||
          !sameStart(interview, { id: interview._id, replay: parent._id, content: parent.content, mode: parent.mode, seed: parent.seed, blind: parent.blind, minutes: parent.minutes }) ||
          parent.questionIds.some((id, index) => id !== interview.questionIds[index]))
          reject("Broken interview replay relationship.");
      }
      continue;
    }
    if (table === "learning") {
      const identities = new Set<string>();
      const transfer=Array.isArray(rows.theory) && rows.theory.find(entry=>entry?._id==="flow.keys@1");
      const keys=transfer && validProgress(transfer) ? transfer : undefined;
      for (const row of rows.learning) {
        if (record(row) && typeof row._id === "string" && !isLearningReference(row._id))
          reject("Unsupported learning lesson identity or version. Restore with a release that supports every lesson in this backup.");
        if (!validLearningRecord(row) || !validKeyWork(row,keys) || identities.has(row._id))
          reject("Invalid, duplicate or unsupported learning evidence.");
        identities.add(row._id);
      }
      continue;
    }
    if (table === "preferences") {
      if (rows.preferences.length > 1) reject("Expected one set of study preferences at most.");
      for (const row of rows.preferences) {
        if (!record(row)) reject("Invalid synced study preferences.");
        const { _id, version, ...values } = row;
        if (_id !== studyPreferencesId || !validPreferenceVersion(version) || !validStudyPreferences(values))
          reject("Invalid synced study preferences.");
      }
      continue;
    }
    const seen = new Set<string>();
    for (const row of rows[table]) {
      if (!record(row) || !identifier(row._id, store) || seen.has(id(row._id)))
        reject("Missing or duplicate identity in " + table);
      seen.add(id(row._id));
      fields(row, models[table].schema, store, allowLegacy);
      if (table === "notes" && row.learningItem !== undefined && !isLearningReference(row.learningItem))
        reject("Unsupported notebook lesson identity or version. Restore with a release that supports every lesson in this backup.");
      const required: Record<Exclude<Table, "practice" | "positions" | "career" | "tutor" | "preferences" | "learning" | "interviews" | "theory">, string[]> = {
        topics: ["name", "slug"],
        problems: store === "mongo" ? ["title","topic"] : ["title", "topic", "platformUrl", "platformName"],
        notes: ["title"],
        activities: ["topic", "problem", "occurredAt", "kind"],
        archives: ["originalId", "document"],
      };
      for (const key of required[table])
        if (row[key] == null || row[key] === "")
          reject(
            "Incomplete " +
              table +
              " record: " +
              key +
              ". Preserve this dataset with a database backup.",
          );
      if (
        table === "problems" && store !== "mongo" &&
        (!Array.isArray(row.tags) || !row.status || !row.difficulty)
      )
        reject(
          "Unsupported incomplete problem. Use a database snapshot for legacy recovery.",
        );
      if (
        table === "notes" &&
        store !== "mongo" &&
        (!Array.isArray(row.tags) ||
          !row.category ||
          !row.importance ||
          typeof row.summary !== "string" ||
          typeof row.content !== "string")
      )
        reject("Incomplete note.");
      if (
        table === "topics" &&
        row.problemSet &&
        !["set1", "set2", "set3"].includes(row.problemSet) && !(allowLegacy && row.problemSet === "set4")
      )
        reject("Invalid curriculum.");
      if (
        table === "topics" &&
        (typeof row.slug !== "string" || typeof row.name !== "string")
      )
        reject("Missing topic fields.");
      if (table === "activities" && (!row.occurredAt || !row.kind))
        reject("Incomplete activity.");
      if (table === "notes" && row.history) {
        if (!Array.isArray(row.history) || row.history.length > 5)
          reject("Invalid history.");
        for (const h of row.history) {
          if (
            !record(h) ||
            !record(h.fields) ||
            !Number.isFinite(new Date(h.at).getTime()) ||
            Object.keys(h.fields).some(
              (k) =>
                ![
                  "title",
                  "category",
                  "summary",
                  "content",
                  "keyTakeaways",
                  "mistakesToAvoid",
                  "codeSnippets",
                  "tags",
                  "importance",
                  "isPinned",
                ].includes(k),
            )
          )
            reject("Invalid note version.");
          fields(h.fields, models.notes.schema, store);
        }
      }
      if (table === "archives") {
        if (typeof row.originalId !== "string" || !record(row.document))
          reject("Invalid archive.");
        const doc = { ...row.document };
        if (
          record(doc.topic) &&
          !(doc.topic instanceof mongoose.Types.ObjectId)
        ) {
          fields(doc.topic, models.topics.schema, store);
          doc.topic = doc.topic._id;
        }
        fields(doc, models.problems.schema, store, allowLegacy);
        if (doc._id && id(doc._id) !== row.originalId)
          reject("Archive identity mismatch.");
      }
    }
  }
  const topics = new Set(rows.topics.map((r) => id(r._id))),
    live = new Set(rows.problems.map((r) => id(r._id)));
  const parents = new Set([...live, ...rows.archives.map((r) => r.originalId)]);
  const topicSlugs = new Map(rows.topics.map((row) => [id(row._id), row.slug]));
  for (const problem of [...rows.problems, ...rows.archives.map((row) => row.document)]) {
    if (problem.challengeSessions === undefined) continue;
    const topicId = record(problem.topic) && !(problem.topic instanceof mongoose.Types.ObjectId) ? problem.topic._id : problem.topic;
    const occurrence = pilotOccurrence({
      problemKey: problem.problemKey, isSeeded: problem.isSeeded, title: problem.title,
      platformUrl: problem.platformUrl, topic: { slug: topicSlugs.get(id(topicId)) },
    });
    const attempts = new Map<string, string>((problem.attempts ?? []).filter((row: Attempt) => row.report?.source === "learner")
      .map((row: Attempt) => [row.id, row.finishedAt]));
    if (!validChallengeSessions(problem.challengeSessions, attempts, occurrence?.key) || !problem.challengeSessions.length)
      reject("Invalid or unsupported DSA challenge history.");
  }

  if (new Set(rows.topics.map((r) => r.slug)).size !== topics.size)
    reject("Duplicate topic slug.");
  if (
    rows.problems.some((p) => !topics.has(id(p.topic))) ||
    rows.activities.some(
      (a) => (!allowLegacy && !parents.has(id(a.problem))) || !topics.has(id(a.topic)),
    )
  )
    reject("Broken backup relationship.");
}
// Bind each exception to the exact affected identity. This is recovery metadata,
// never a new grade, synthetic parent, or write permission.
function legacyInventory(rows: Rows) {
  const parents = new Set([...rows.problems.map(p => id(p._id)), ...rows.archives.map(a => a.originalId)]);
  const topics = rows.topics.filter(t => t.problemSet === "set4").map(t => id(t._id)).sort();
  const statuses = [...rows.problems, ...rows.archives.map(a => a.document)]
    .filter(p => p.status === "shaky").map(p => id(p._id)).sort();
  const unresolved = rows.activities.filter(a => !parents.has(id(a.problem)))
    .map(a => [id(a._id), id(a.problem)]).sort(([a], [b]) => a.localeCompare(b));
  return topics.length || statuses.length || unresolved.length ? { topics, statuses, unresolved } : undefined;
}
const digest = (data: unknown) => checksum(ejson.serialize(data));
const tooLarge = (limit:number) => new BackupError(
  limit>=recoveryBackupBytes
    ? "Backup exceeds the direct transfer limit. Preserve the source and use the independent BSON snapshot procedure in docs/data-reliability.md."
    : "Backup exceeds this transfer limit. For larger MongoDB workspaces, use the direct recovery command in the deployment checklist.",
  413,
);

const practiceEvidenceFeature = "learner-attempt-evidence-v1";
const observationsFeature = "attempt-observations-v1";
const challengeFeature = "dsa-challenge-sessions-v1";
const theoryFeature = "theory-progress-v1";
const externalFeature="external-report-v1";
const expandedFeature="dsa-rotation-v1";
const expanded=(rows:Rows)=>rows.theory.some(r=>r.mixed&&(r.mixed.order.length===69||r.mixed.entries.some((e:import('./dsaChallenge/mixed.js').Entry)=>e.after||e.hintAt)));
const integratedFeature = "integrated-interviews-v1";
const originalDecisions = new Set([
  "java:atomicity", "db:conditional-update", "net:timeouts", "dsa:paths",
  "hld:queues", "project:incident", "behavior:conflict",
]);
function needsIntegratedInterview({command: {action, data}}: Journal["events"][number]) {
  if (data.op !== "start") return false;
  if (action === "mock") return Array.isArray(data.sections) &&
    data.sections.some(part => part?.stage === "decision");
  return action === "defense" && !data.external &&
    (!!data.project || !originalDecisions.has(String(data.key)));
}
const mockFeature="company-mock-v1";
const codingFeature="external-rehearsal-v1";
const defenseFeature="interview-decisions-v1";
const centerFeature="career-center-v1";
const paperFeature="project-documents-v1";
const studioFeature="project-studio-v1";
const labFeature="engineering-lab-v1";
const mixedFeature="dsa-mixed-v1";
const investigationFeature="investigation-v1";
const flowFeature="theory-flow-v1";
const pilotFeature = "java-transfer-v1";
const visualFeature = "theory-visual-recall-v1";
const tutorFeature="tutor-sessions-v1";
const journalFeature = "career-confirmations-v2";
const legacyFeature = "historical-mongo-records-v1";
const planFeature = "device-practice-plans-v1";
const positionFeature="learning-position-v1";
const repairFeature="java-repair-v1";
const reassessmentFeature="aligned-assessments-v2";
const keyFeature="request-keys-v1";
const sqlFeature="sql-practice-v1";
const hubFeature="practice-hub-v1";
const supportedFeatures = [reassessmentFeature,sqlFeature,repairFeature,hubFeature,keyFeature,positionFeature,planFeature,integratedFeature,mockFeature,investigationFeature,flowFeature,codingFeature,defenseFeature,growthFeature,centerFeature,paperFeature,studioFeature,labFeature,legacyFeature,journalFeature,"career-workspace-v1",tutorFeature,practiceEvidenceFeature, observationsFeature, challengeFeature, theoryFeature, visualFeature, pilotFeature,mixedFeature,expandedFeature,externalFeature];
function featuresFor(rows: Rows) {
  const needsCenter = rows.career?.some(row => (row as Journal).events.some(({ command: { action, data } }) => {
    if (action === "center") return true;
    if (action === "plan") return (data.blocks as {settings:{context:string}}[]).some(b => b.settings.context === "career");
    return action === "item" && data.kind === "profile" &&
      ["Software Development Engineer", "Spring Boot Developer"].includes((data.values as Record<string,string>)["Role template"]);
  })) || rows.tutor?.some(r => (r as {settings:{context:string}}).settings.context === "career");
  const problems = [...rows.problems, ...rows.archives.map((row) => row.document)];
  const attempts: Attempt[] = problems.flatMap((row) => row.attempts ?? []);
  return [
    ...(rows.theory.some(r=>validProgress(r) && r.pilot?.repair)?[repairFeature]:[]),
    ...(rows.theory.some(r=>validProgress(r) && Object.values(r.pilot??{}).some(a=>a.caseVersion===2))?[reassessmentFeature]:[]),
    ...(rows.learning.some(r=>r.keyWork) ? [keyFeature] : []),
    ...(rows.practice?.some(row=>row.sql) ? [sqlFeature] : []),
    ...(rows.practice?.length ? [hubFeature] : []),
    ...(rows.positions?.length ? [positionFeature] : []),
    ...(attempts.some(a=>a.report?.verdict||a.report?.scope)?[externalFeature]:[]),
    ...(attempts.some(({ report }) => report) ? [practiceEvidenceFeature] : []),
    ...(attempts.some(({ evidence, report }) => evidence?.length || report?.timing) ? [observationsFeature] : []),
    ...(problems.some(({ challengeSessions }) => challengeSessions?.length) ? [challengeFeature] : []),
    ...(rows.career?.some(row => (row as Journal).events.some(needsIntegratedInterview)) ? [integratedFeature] : []),
    ...(rows.career?.some(row=>(row as Journal).events.some(e=>e.command.action==="mock"))?[mockFeature]:[]),
    ...(rows.career?.some(row=>expandedCareer(row as Journal))?[growthFeature]:[]),
    ...(rows.career?.some(row=>(row as Journal).events.some(({command:c})=>c.action==="defense" && c.data.external===true))?[codingFeature]:[]),
    ...(rows.career?.some(row=>(row as Journal).events.some(e=>e.command.action==="defense"))?[defenseFeature]:[]),
    ...(needsCenter ? [centerFeature] : []),
    ...(rows.career?.some(row=>(row as Journal).events.some(e=>e.command.action==="studio"&&e.command.data.op==="paper"))?[paperFeature]:[]),
    ...(rows.career?.some(row=>(row as Journal).events.some(e=>e.command.action==="studio"))?[studioFeature]:[]),
    ...(rows.career?.length?["career-workspace-v1"]:[]),
    ...(rows.career?.some(row => (row as Journal).events.some(e => e.rubricEdition === 2 || e.command.action === "start-block")) ? [journalFeature] : []),
    ...(rows.tutor.length ? [tutorFeature] : []),
    ...(rows.theory.length ? [theoryFeature] : []),
    ...(expanded(rows)?[expandedFeature]:[]),
    ...(rows.theory.some(row => row.lab) ? [labFeature] : []),
    ...(rows.theory.some(row => row.mixed) ? [mixedFeature] : []),
    ...(rows.theory.some(row=>investigation(labOf(row._id)??""))?[investigationFeature]:[]),
    ...(rows.theory.some(row=>isStudioRef(row._id)||Object.hasOwn(productionRoutes,row._id))?[flowFeature]:[]),
    ...(rows.theory.some(row => row.pilot) ? [pilotFeature] : []),
    ...(rows.theory.some(row => row.visual) ? [visualFeature] : []),
  ];
}

export function makeBackup(rows: Rows, store: Store, options: {
  version?: 1 | 2 | 3 | 4 | 5; limit?: number; devicePreferences?: BackupPreferences;
} = {}) {
  rows={...rows,tutor:rows.tutor??[]};
  const { version = currentBackupVersion, limit = browserBackupBytes, devicePreferences } = options;
  const legacyAllowed = store === "mongo" && version === 5;
  validateRows(rows, store, legacyAllowed);
  const historical = legacyAllowed ? legacyInventory(rows) : undefined;
  const features = featuresFor(rows);
  if (Object.keys(devicePreferences ?? {}).some(planSet)) {
    if(version !== 5) throw new BackupError("Personal practice plans require a version 5 backup.",409);
    features.push(planFeature);
  }
  if (historical) features.push(legacyFeature);
  if (version < 5 && features.includes(theoryFeature))
    throw new BackupError("Theory progress requires a marked version 5 backup.", 409);
  if(version<5 && rows.career?.length)throw new BackupError("Career history requires a marked version 5 backup.",409);
  if(version<5 && rows.tutor.length)throw new BackupError("Tutor sessions require a version 5 backup.",409);
  if (version < 5 && features.includes(challengeFeature))
    throw new BackupError("DSA challenge histories require a version 5 backup.", 409);
  if (version < 5 && features.includes(observationsFeature))
    throw new BackupError("Versioned attempt observations require a version 5 backup.", 409);
  if (version < 5 && features.includes(practiceEvidenceFeature))
    throw new BackupError("Learner-reported attempts and mistakes require a version 5 backup.", 409);
  if (version < 5 && rows.interviews.length) {
    throw new BackupError("Older versions cannot restore interview assessments. Export a version 5 backup.", 409);
  }
  if (version === 4 && coreLessonEntries.some(({ ref }) =>
    rows.learning.some(({ _id }) => _id === ref) || rows.notes.some(({ learningItem }) => learningItem === ref))) {
    throw new BackupError("Version 4 readers cannot restore Core Java lesson evidence or notebook links. Export a version 5 backup.", 409);
  }
  if (version === 1 && (
    rows.problems.some((row) => Object.hasOwn(row, "reviewOutcomes")) ||
    rows.archives.some((row) => Object.hasOwn(row.document, "reviewOutcomes"))
  )) {
    throw new BackupError(
      "Phase 3A cannot restore these recall outcomes. Keep a current backup and restore with the current release.",
      409,
    );
  }
  if (version < 3 && rows.preferences.length) {
    throw new BackupError("Older versions cannot restore synced study settings. Export a current backup.", 409);
  }
  if (version < 4 && (rows.learning.length || rows.notes.some((row) => row.learningItem !== undefined))) {
    throw new BackupError("Older versions cannot restore lesson evidence or notebook links. Export a version 4 backup.", 409);
  }
  if(version<5 && features.includes(reassessmentFeature)) throw new BackupError("Versioned assessments require v5.",409);
  if(version<5 && features.includes(repairFeature)) throw new BackupError("Java repair history requires v5.",409);
  if (version<5 && features.includes(keyFeature)) throw new BackupError("Key lab history requires a version 5 backup.",409);
  if (version<5 && rows.positions?.length) throw new BackupError("Learning positions require a version 5 backup.",409);
  if (version<5 && rows.practice?.length) throw new BackupError("Practice sessions require a version 5 backup.",409);
  const { practice, positions, preferences, learning, interviews, theory,tutor,career, ...legacyRows } = rows;
  const payload = {
    format: "dsa-workspace",
    version,
    store,
    exportedAt: new Date().toISOString(),
    ...(features.length ? { features } : {}),
    ...(historical ? { historical } : {}),
    records: ejson.serialize(version === 5 ? { ...legacyRows, preferences, learning, interviews, ...(positions?.length?{positions}:{}), ...(practice?.length?{practice}:{}), ...(career?.length?{career}:{}), ...(tutor.length?{tutor}:{}), ...(theory.length ? { theory } : {}) }
      : version === 4 ? { ...legacyRows, preferences, learning } : version === 3 ? { ...legacyRows, preferences } : legacyRows),
    ...(devicePreferences === undefined ? {} : { devicePreferences }),
  };
  const backup = version >= 2 ? { ...payload, checksum: checksum(payload) } : payload;
  // Match the reader's limits and validate the exact portable representation.
  decodeBackup(backup, store, limit);
  return backup;
}

function versionedLegacy(file: Row, store: Store) {
  return store === "mongo" && file.version === 5 && file.features?.includes(legacyFeature);
}

export function decodeBackup(file: unknown, store: Store, limit = browserBackupBytes): Rows {
  if (!record(file) || file.format !== "dsa-workspace") reject("Expected a DSA workspace backup file.");
  if (file.version !== 1 && file.version !== 2 && file.version !== 3 && file.version !== 4 && file.version !== currentBackupVersion) reject("Unsupported backup version. Use a compatible application release.");
  if (file.store !== store) reject("The backup uses a different storage type.");
  const allowed = ["format", "version", "store", "exportedAt", "records", "devicePreferences"];
  if (file.version >= 2) allowed.push("checksum");
  if (file.version === 5) allowed.push("features");
  if (file.features !== undefined && (!Array.isArray(file.features) ||
    !file.features.length || file.features.length > supportedFeatures.length ||
    new Set(file.features).size !== file.features.length || file.features.some((feature) => !supportedFeatures.includes(feature)))) {
    reject("Unsupported backup feature. Restore with a compatible application release.");
  }
  const historical = versionedLegacy(file, store);
  if (historical) allowed.push("historical");
  if (Object.keys(file).some((key) => !allowed.includes(key))) reject("Unexpected backup metadata.");
  if (Buffer.byteLength(JSON.stringify(file)) > limit) throw tooLarge(limit);
  if (typeof file.exportedAt !== "string" || !Number.isFinite(Date.parse(file.exportedAt))) reject("Invalid export timestamp.");
  if (file.devicePreferences !== undefined && !validBackupPreferences(file.devicePreferences)) reject("Invalid device preferences.");
  if (Object.keys(file.devicePreferences ?? {}).some(planSet) !== !!file.features?.includes(planFeature))
    reject("Device practice plans require their matching v5 marker.");
  const version = file.version;
  const hasTheory = version === 5 && file.features?.includes(theoryFeature);
  const tableNames = tables.filter((table) =>
    (table!=="practice" || version===5 && file.features?.includes(hubFeature)) &&
    (table!=="positions" || version===5 && file.features?.includes(positionFeature)) &&
    (table!=="career" || version===5 && file.features?.includes("career-workspace-v1")) && (table!=="tutor" || version===5 && file.features?.includes(tutorFeature)) && (table !== "theory" || hasTheory) && (table !== "preferences" || version >= 3) && (table !== "learning" || version >= 4) && (table !== "interviews" || version >= 5));
  if (!record(file.records) || Object.keys(file.records).length !== tableNames.length ||
    Object.keys(file.records).some((key) => !tableNames.includes(key as Table))) reject("Unexpected backup tables.");
  checkShape(file.records);
  if (historical) checkShape(file.historical);
  if (file.version >= 2) {
    const { checksum: expected, ...payload } = file;
    if (typeof expected !== "string" || expected !== checksum(payload)) {
      reject("Backup checksum failed. Select the original file or create another backup.");
    }
  }
  const rows = ejson.deserialize(file.records) as Rows;
  if (file.features?.includes(hubFeature) && !rows.practice?.length) reject("Missing practice session.");
  if (file.features?.includes(positionFeature) && !rows.positions?.length) reject("Missing learning position.");
  if(!file.features?.includes(tutorFeature))rows.tutor=[];
  if (!hasTheory) rows.theory = [];
  if (version < 5) rows.interviews = [];
  if (version < 3) rows.preferences = [];
  if (version < 4) {
    rows.learning = [];
    if (Array.isArray(rows.notes) && rows.notes.some((row) => record(row) && Object.hasOwn(row, "learningItem")))
      reject("Notebook links require a version 4 backup.");
  }
  validateRows(rows, store, historical);
  const features = featuresFor(rows);
  if (Object.keys(file.devicePreferences ?? {}).some(planSet)) features.push(planFeature);
  if (historical) {
    const expected = legacyInventory(rows);
    if (!expected || !record(file.historical) || checksum(file.historical) !== checksum(expected))
      reject("Historical recovery inventory does not match the records.");
    features.push(legacyFeature);
  }
  if (features.includes(challengeFeature) && (version < 5 || !file.features?.includes(challengeFeature)))
    reject("DSA challenge histories require a marked version 5 backup.");
  if (features.includes(observationsFeature) && (version < 5 || !file.features?.includes(observationsFeature)))
    reject("Versioned attempt observations require a marked version 5 backup.");
  if (features.includes(practiceEvidenceFeature) && (version < 5 || !file.features?.includes(practiceEvidenceFeature)))
    reject("Learner-reported attempts and mistakes require a marked version 5 backup.");
  if(features.includes(sqlFeature)!==!!file.features?.includes(sqlFeature))reject("SQL practice history requires the matching v5 feature marker.");
  if(features.includes(externalFeature)!==!!file.features?.includes(externalFeature))reject("External practice reports require the matching v5 feature marker.");
  if(features.includes(expandedFeature)!==!!file.features?.includes(expandedFeature))reject("Expanded exercises require the matching v5 feature marker.");
  if(features.includes(growthFeature)!==!!file.features?.includes(growthFeature))reject("Expanded career storage requires its matching v5 marker.");
  if(features.includes(integratedFeature)!==!!file.features?.includes(integratedFeature))reject("Integrated interviews require their matching v5 marker.");
  if(features.includes(mockFeature)!==!!file.features?.includes(mockFeature))reject("Assessment sessions require their matching v5 marker.");
  if(features.includes(codingFeature)!==!!file.features?.includes(codingFeature))reject("External rehearsals require their matching v5 marker.");
  if(features.includes(defenseFeature)!==!!file.features?.includes(defenseFeature))reject("Interview decisions require their matching v5 marker.");
  if(features.includes(centerFeature)!==!!file.features?.includes(centerFeature))reject("Career Center requires its matching v5 marker.");
  if(features.includes(paperFeature)!==!!file.features?.includes(paperFeature))reject("Project documents require their matching v5 marker.");
  if(features.includes(studioFeature)!==!!file.features?.includes(studioFeature))reject("Project history requires its version 5 feature marker.");
  if(features.includes(labFeature)!==!!file.features?.includes(labFeature))reject("Engineering work requires the matching v5 feature marker.");
  if(features.includes(mixedFeature)!==!!file.features?.includes(mixedFeature))reject("Mixed exercises require the matching v5 feature marker.");
  if(features.includes(investigationFeature)!==!!file.features?.includes(investigationFeature))reject("Investigations require their v5 marker.");
  if(features.includes(flowFeature)!==!!file.features?.includes(flowFeature))reject("Trace labs require the matching v5 feature marker.");
  if(features.includes(reassessmentFeature)!==!!file.features?.includes(reassessmentFeature)) reject("Missing versioned assessment marker.");
  if(features.includes(repairFeature)!==!!file.features?.includes(repairFeature)) reject("Missing Java repair marker.");
  if (features.includes(keyFeature)!==!!file.features?.includes(keyFeature)) reject("Key lab history requires its v5 marker.");
  if (features.includes(pilotFeature) !== !!file.features?.includes(pilotFeature)) reject("Java transfer requires its version 5 feature marker.");
  if (features.includes(visualFeature) !== !!file.features?.includes(visualFeature)) reject("Visual recall evidence requires its version 5 feature marker.");
  if ((file.features?.length ?? 0) !== features.length) reject("Backup declares a feature without its records.");
  return rows;
}

export function compareBackup(current: Rows, incoming: Rows, destination?: string) {
  const additions = {} as Required<Rows>;
  const conflicts: Array<{ table: Table; id: string }> = [];
  let skipped = 0;
  const slugs = new Map(current.topics.map((r) => [r.slug, id(r._id)]));
  const archived = new Set(current.archives.map((r) => r.originalId));
  const live = new Set(current.problems.map((r) => id(r._id)));
  const unresolvedCurrent = new Set(legacyInventory(current)?.unresolved.map(pair => pair[1]));
  const unresolvedIncoming = new Set(legacyInventory(incoming)?.unresolved.map(pair => pair[1]));
  for (const table of tables) {
    additions[table] = [];
    const existing = new Map((current[table]??[]).map((r) => [id(r._id), r]));
    for (const row of incoming[table]??[]) {
      const previous = existing.get(id(row._id));
      const attachesHistory = table === "activities" && unresolvedIncoming.has(id(row.problem)) &&
        (live.has(id(row.problem)) || archived.has(id(row.problem)));
      if (!attachesHistory && previous && digest(previous) === digest(row)) {
        skipped++;
        continue;
      }
      if (
        previous ||
        attachesHistory ||
        (table === "problems" && unresolvedCurrent.has(id(row._id))) ||
        (table === "archives" && unresolvedCurrent.has(row.originalId)) ||
        (table==="tutor" && row.active && current.tutor?.some(r=>r.active)) ||
        (table === "topics" && slugs.has(row.slug)) ||
        (table === "problems" && archived.has(id(row._id))) ||
        (table === "archives" && live.has(row.originalId))
      )
        conflicts.push({ table, id: id(row._id) });
      else additions[table].push(row);
    }
  }
  const counts = Object.fromEntries(
    tables.map((t) => [t, additions[t].length]),
  );
  const report = {
    added: Object.values(counts).reduce((a, b) => a + b, 0),
    updated: 0,
    skipped,
    conflicts: conflicts.slice(0, 100),
    conflictCount: conflicts.length,
    counts,
  };
  return { additions, report, token: digest([destination, report, incoming, current]) };
}
export async function mongoRows(session: ClientSession, limit = browserBackupBytes): Promise<Rows> {
  const result = {} as Rows;
  let bytes = 0;
  for (const table of tables) {
    result[table] = [];
    for await (const row of models[table].collection.find({}, { session, sort: { _id: 1 } })) {
      bytes += Buffer.byteLength(ejson.stringify(row));
      if (bytes > limit) throw tooLarge(limit);
      result[table].push(table==="theory"?withTheoryMaps(row):row);
    }
  }
  if (!result.practice?.length) delete result.practice;
  if (!result.positions?.length) delete result.positions;
  return result;
}

export function requireMatchingPreview(
  plan: ReturnType<typeof compareBackup>,
  token: unknown,
) {
  if (plan.token !== token || plan.report.conflictCount) {
    throw new BackupError("Restore conflict. Preview the backup again. No records imported.", 409);
  }
}

// A pair of individually portable workspaces can merge into one that
// cannot be exported. Validate the combined recovery file before insertion.
export function checkRestoreCapacity(current:Rows,plan:ReturnType<typeof compareBackup>,store:Store,limit:number){
  if(plan.report.conflictCount || !plan.report.added || !tables.some(t=>current[t]?.length)) return;
  const combined={} as Rows;
  for(const t of tables) combined[t]=[...(current[t]??[]), ...plan.additions[t]];
  makeBackup(combined,store,{limit});
}

export async function planMongoRestore(incoming: Rows, limit: number, applyToken?: string) {
  const { hosts, srvHost } = mongoose.connection.getClient().options;
  const destination = JSON.stringify([mongoose.connection.name, srvHost ?? hosts.map(String).sort()]);
  return inSnapshot(async (session) => {
    const current=await mongoRows(session,limit);
    const plan = compareBackup(current, incoming, destination);
    checkRestoreCapacity(current,plan,"mongo",limit);
    if (applyToken !== undefined) {
      requireMatchingPreview(plan, applyToken);
      await insertBackup(plan.additions, session);
    }
    return { report: plan.report, token: plan.token };
  });
}

export async function inSnapshot<T>(work: (s: ClientSession) => Promise<T>) {
  const hello = await mongoose.connection.db!.command({ hello: 1 });
  if (!hello.setName && hello.msg !== "isdbgrid")
    throw new BackupError(
      "A transaction-capable MongoDB deployment is required for consistent workspace backups. The set export remains available.",
      409,
    );
  // Finish cold-start collection/index initialization before acquiring snapshot locks.
  await Promise.all(Object.values(models).map(model=>model.init()));
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session), {
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
      readPreference: "primary",
      maxCommitTimeMS: 8000,
    });
  } finally {
    await session.endSession();
  }
}
export async function insertBackup(additions: Rows, session: ClientSession) {
  for (const table of tables)
    if (additions[table]?.length)
      await models[table].collection.insertMany(additions[table], { session });
}
