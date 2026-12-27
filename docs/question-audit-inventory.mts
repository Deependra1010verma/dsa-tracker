import { frontendRecoverySkills, designRecoverySkills } from "../src/api/theory/recoverySkills.ts";
import { dsaFoundations } from "../src/learning/dsaFoundations.ts";
import { dnsPrediction, protection, recallQuestions } from "../src/theory/network/content.ts";
import { locksRecall } from "../src/theory/systems/locksRecall.ts";
import { recallFeedback } from "../src/api/theory/recallFeedback.ts";
import { subjectRecall } from "../src/theory/recall/subjectRecall.ts";
import { devopsRef, hldRef, lldRef, locksRef, networkRef } from "../src/api/theory/contract.ts";
import { runtimeCaseSkills } from "../src/api/theory/runtimeCaseSkills.ts";
import { advancedJavaPilots } from "../src/api/learning/advancedJavaPractice.ts";
import { advancedCaseSkills } from "../src/api/theory/advancedCaseSkills.ts";
import { visibleItems, canonical } from "../src/api/learning/practiceCatalog.ts";
import { journey } from "../src/api/learning/catalog.ts";
import { foundationPilots, foundationSteps } from "../src/api/learning/javaFoundations.ts";
import { revisedCase } from "../src/api/theory/reassessment.ts";
import { caseVersion } from "../src/api/theory/assessmentPolicy.ts";
import { allPilots } from "../src/api/execution/contract.ts";
import { tasks, gradingEdition } from "../src/api/postgres/contract.ts";
import { lessons as pg } from "../src/api/postgres/cases.ts";
import { exerciseFor } from "../src/api/learning/lessons.ts";
import { sqlCard } from "../src/api/theory/sqlFeedback.ts";
import { caseFile } from "../src/api/theory/javaFeedback.ts";
import { probes } from "../src/api/theory/repairFeedback.ts";
import { bank } from "../src/api/career/domain.ts";
import { briefs } from "../src/api/career/external.ts";
import { cases as engineering, assessedSkill } from "../src/api/engineering/cases.ts";
import { labOf } from "../src/api/engineering/contract.ts";
import { cases as decisions } from "../src/api/career/defenses.ts";
import { cases as keyCases } from "../src/api/learning/keyFeedback.ts";
import { questionFor } from "../src/api/interview/banks.ts";
import { dsaBank } from "../src/api/interview/dsa.ts";
import { jdbcPilot, jdbcTransfers } from "../src/api/persistence/catalog.ts";
import { gradingEdition as javaEdition } from "../src/api/execution/contract.ts";
import { persistenceRecoverySkills } from "../src/api/theory/recoverySkills.ts";
import { spec } from "../src/api/execution/java.ts";
import { programs as web } from "../src/api/browser/tasks.ts";
import { programs as orm } from "../src/api/persistence/cases.ts";
import { receiptTransfers } from "../src/api/boot/catalog.ts";
import { labs as springLabs, programs as spring } from "../src/api/boot/cases.ts";
import { assignment, assessment } from "../src/api/browser/assessment.ts";
import { classify } from "../src/api/dsaChallenge/classification.ts";
import { problemSeeds } from "../src/api/seed.ts";
import { problemSeeds2 } from "../src/api/seed2.ts";
import { problemSeeds3 } from "../src/api/seed3.ts";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const yearStart = Date.UTC(2026, 0, 1);
const week = 604800000;
const archived = JSON.parse(readFileSync("docs/question-quality-audit.json", "utf8"));
const archivedIds = new Set(archived.questions.map(q=>q.id));
const archivedContracts = new Set(archived.contracts.map(q=>q.id));
const foundationByQuestion = new Map([...foundationPilots,...advancedJavaPilots].map(row=>[row[2],row[0]]));
export const fingerprint = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const contracts = new Map([
  ...allPilots.map(([id, topic, question, title]) => {
    const category = assessment(id)
      ? "assessment"
      : web.has(id)
        ? "browser"
        : orm.has(id)
          ? "hibernate"
          : spring.has(id)
            ? "spring"
            : "java";
    const task = assessment(id)
      ? assignment(id)
      : web.get(id) || orm.get(id) || spring.get(id) || spec(id);
    assert.ok(task?.brief, id);
    return [id, { id, topic, question, title, category, task }];
  }),
  ...tasks.map((t) => [
    "sql/" + t.id,
    { ...t, id: "sql/" + t.id, category: "sql", task: pg.get(t.id) },
  ]),
]);
const byQuestion = new Map();
for (const row of contracts.values()) {
  if (!byQuestion.has(row.question)) byQuestion.set(row.question, []);
  byQuestion.get(row.question).push(row.id);
}
const today = new Date(yearStart).toISOString();
function transfer(q) {
  const [ref, stage] = q.id.split("/");
  if (stage === "repair") return probes[q.topic];
  const record = { pilot: { initial: { at: today } } };
  record.pilot[stage] = {
    at: stage === "initial" ? today : new Date(yearStart + week).toISOString(),
    first: { prediction: 0, mechanism: 0, assisted: false },
  };
  const base = caseFile(ref, stage, record, yearStart + week);
  for (let prediction = 0; prediction < 3; prediction++)
    for (let mechanism = 0; mechanism < 3; mechanism++) {
      record.pilot[stage] = {
        at: stage === "initial" ? today : new Date(yearStart + week).toISOString(),
        first: { prediction, mechanism, assisted: false },
      };
      const review = caseFile(ref, stage, record, yearStart + week)?.review;
      if (review?.outcome && review.reason)
        return { ...base, detail: review.detail, key: [prediction, mechanism] };
    }
  throw Error("No coupled answer for " + q.id);
}

export function material(q, current = false) {
  if (["foundation","java-practical"].includes(q.engine)) {
    const task = spec(foundationByQuestion.get(q.id));
    return {stem:task.brief, format:task.format, hints:task.hints, fixtures:[task.sample,...task.checks], reference:task.reference};
  }
  const jdbc = [jdbcPilot,...jdbcTransfers].find(row=>row[2]===q.id);
  if (jdbc) {
    const task = orm.get(jdbc[0]);
    return {stem:task.brief, format:task.format, hints:task.hints, fixtures:task.checks, reference:task.reference};
  }
  const receipt = receiptTransfers.find(row=>row[2]===q.id);
  if (receipt) {
    const task = spring.get(receipt[0]);
    return {stem:task.brief,format:task.format,hints:task.hints,fixtures:task.requests,reference:task.reference};
  }
  const [ref, stage, seed] = q.id.split("/");
  if (q.engine === "transfer") {
    const a = current && caseVersion(ref,stage) ? revisedCase(ref,stage) : transfer(q);
    return {
      stem: a.prompt.question,
      options: [a.prompt.outcomes, a.prompt.mechanisms],
      answer: a.key,
      explanation: a.detail,
    };
  }
  if (q.engine === "lesson" || q.engine === "interview") {
    const a = q.engine === "lesson" ? exerciseFor(ref, stage, Number(seed)) : questionFor(ref, stage);
    return {
      stem: a.prompt,
      mode: a.mode,
      context: a.source ?? null,
      options: a.options ?? null,
      answer: a.expected ?? a.solutionSource ?? null,
      explanation: a.explanation,
      followUps: a.followUps,
      recall: a.recallPrompt && [a.recallPrompt, a.recallAnswer],
    };
  }
  if (q.engine === "career") {
    const a = bank.get(q.id);
    return {
      stem: a.prompt,
      explanation: a.referenceText,
      teaching: a.teaching,
      legacy: a.legacyTeaching,
    };
  }
  if (q.engine === "engineering") {
    const lab = labOf(ref),
      a = engineering[lab][stage];
    return {
      stem: a.brief,
      code: a.code,
      trace: a.trace,
      questions: a.probe,
      answer: a.expected,
      explanation: a.explanation,
      alt: a.alternative,
      test: a.verify,
      actualSkill: assessedSkill(lab, stage),
    };
  }
  if (q.engine === "key") {
    const key = q.id.split("/").at(-1),
      a = keyCases[key];
    if (a)
      return {
        stem: a.prompt,
        source: a.code,
        options: [a.options, a.reasons],
        explanation: a.feedback,
      };
    return { stem: contracts.get(byQuestion.get(q.id)?.[0])?.task.brief };
  }
  if (q.engine === "decision" || q.engine === "external") {
    const a = q.engine === "external" ? briefs[q.topic] : decisions[q.topic];
    return {
      stem: a.stem,
      acceptance: a.acceptance,
      options: a.options ?? a.branches?.map((b) => b[0]),
      change: a.change,
      explanation: a.comparison,
      branches: a.branches,
      reference: a.reference,
    };
  }
  if (q.engine === "episode" || q.engine === "visual") return null;
  const card = sqlCard(q.id, { sql: [{ id: q.id }] });
  assert.ok(card?.prompt, q.id);
  return {
    stem: card.prompt,
    context: card.setup,
    answer: card.reference,
    explanation: card.why,
    example: card.observation,
    expected: card.expected,
  };
}

const engines = {
  career: ["career/domain.ts", "career/rubrics.ts", "career/routes.ts"],
  transfer: [
    "theory/javaFeedback.ts",
    "theory/repairFeedback.ts",
    "theory/progress.ts",
    "learning/progress.ts",
  ],
  sql: ["theory/sqlFeedback.ts", "learning/sqlTeaching.ts"],
  orm: ["theory/ormFeedback.ts", "theory/sqlFeedback.ts", "learning/sqlTeaching.ts"],
  spring: ["theory/springPractice.ts", "learning/springTeaching.ts", "theory/sqlFeedback.ts"],
  delivery: ["theory/deliveryFeedback.ts", "theory/sqlFeedback.ts"],
  architecture: ["learning/architecture.ts", "career/architectureCases.ts", "theory/sqlFeedback.ts"],
  systems: ["theory/systemsFeedback.ts", "theory/sqlFeedback.ts"],
  pattern: ["theory/patternFeedback.ts", "theory/sqlFeedback.ts"],
  frontend: ["theory/uiFeedback.ts", "theory/sqlFeedback.ts", "theory/uiSources.ts"],
  engineering: [
    "engineering/cases.ts",
    "engineering/work.ts",
    "engineering/backend.ts",
    "engineering/investigations.ts",
    "engineering/operations.ts",
    "engineering/judgment.ts",
    "engineering/service.ts",
  ],
  interview: [
    "interview/banks.ts",
    "interview/javaCollections.ts",
    "interview/coreJava.ts",
    "interview/record.ts",
  ],
  "java-practical":["execution/advancedJava.ts"],
  lesson: [
    "learning/lessons.ts",
    "learning/standardLesson.ts",
    "learning/coreLessons.ts",
    "learning/record.ts",
  ],
  key: ["learning/keyFeedback.ts", "learning/keyBuild.ts", "learning/keyWork.ts"],
  decision: ["career/defenses.ts", "career/defense.ts"],
  external: ["career/external.ts", "career/machineCases.ts", "career/architectureCases.ts"],
  visual: ["theory/visualRecall.ts", "theory/recallFeedback.ts"],
  episode: ["theory/contract.ts", "theory/progress.ts"],
};
const authority = {
  transfer: "protected first choice plus reason",
  key: "case-specific guarded check or coding run",
  engineering: "guarded incident probe or self-review",
  visual: "case-specific guarded recall",
  interview: "timed selection with receipt and exposure rules",
  decision: "scenario and written self-review",
  external: "round-specific signed runtime or reported work",
  career: "written self-review",
  episode: "practice only",
  lesson: "lesson output or choice check, or self-review",
};
const old = JSON.parse(readFileSync("docs/educational-audit.json", "utf8"));
const oldTopics = new Map(old.rows.map((t) => [t.id, t]));
const normalizedStem = (s) => s?.normalize("NFC").trim().replace(/\s+/g, " ");
const sources = (engine) => engines[engine].map((path) => "src/api/" + path);
const grouped = (rows, k) =>
  Object.entries(Object.groupBy(rows, k)).map(([name, r]) => [name, r.length]);
const signatures = new Map();
const hashed = new Map();
function addGroup(map, key, id) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(id);
}
export const questions = visibleItems
  .filter(q => archivedIds.has(q.id))
  .map((q) => {
    const t = journey.topics.get(q.topic),
      def = canonical.get(q.id),
      data = material(q);
    if (data?.stem) {
      addGroup(signatures, fingerprint(normalizedStem(data.stem)), q.id);
      addGroup(hashed, fingerprint(data), q.id);
    }
    const direct = byQuestion.get(q.id) || [];
    const reused =
      q.engine === "frontend" || q.engine === "pattern"
        ? byQuestion.get(q.id.replace(/\/debug$/, "/write")) || []
        : [];
    const authorityLabel = authority[q.engine] ?? "saved for self-review";
    return {
      id: q.id,
      topic: q.topic,
      subject: t?.subject ?? "career",
      module: t?.module ?? null,
      objective: t?.title ?? null,
      family: q.family,
      kind: q.kind,
      level: q.level,
      engine: q.engine,
      variation: q.variation,
      prerequisites: q.prerequisites ?? t?.prereqs ?? [],
      declaredProtected: def?.protected ?? null,
      assessedSkill: data?.actualSkill ?? null,
      assessment: authorityLabel,
      source: sources(q.engine),
      route: q.route,
      aliases: q.aliases ?? [],
      links: t?.steps.filter((s) => s.questionId === q.id).map((s) => s.id) ?? [],
      executions: direct,
      linkedWriteExecutions: q.id.endsWith("/debug") ? reused : [],
      sourceFingerprint: data ? fingerprint(data) : null,
      stemPresent: Boolean(data?.stem),
      feedbackPresent: data ? Boolean(data.explanation || data.answer || data.reference) : null,
    };
  });
export const base = {
  histogram: {
    subject: grouped(questions, (q) => q.subject),
    engine: grouped(questions, (q) => q.engine),
    kind: grouped(questions, (q) => q.kind),
    level: grouped(questions, (q) => q.level),
    contract: grouped([...contracts.values()], (q) => q.category),
  },
  aliases: [...canonical].filter(([id, q]) => id !== q.id).map(([id, q]) => ({ id, canonical: q.id })),
  stemGroups: [...signatures.values()].filter((g) => g.length > 1),
  identicalResolvedPayloads: [...hashed.values()].filter((g) => g.length > 1),
  outsideHub: [
    ...[...dsaBank].map(([id]) => ({
      id: "dsa-problem-solving@1/" + id,
      source: "src/api/interview/dsa.ts",
      scope: "DSA interview bank",
    })),
    ...Object.keys(briefs)
      .filter((id) => id.startsWith("dsa:"))
      .map((id) => ({
        id: "external/v1/" + id,
        source: "src/api/career/external.ts",
        scope: "DSA design rehearsal",
      })),
    ...Object.keys(decisions)
      .filter((id) => id.startsWith("dsa:"))
      .map((id) => ({
        id: "decision/v1/" + id,
        source: "src/api/career/defenses.ts",
        scope: "DSA decision",
      })),
  ],
  dsa: Object.entries(
    Object.groupBy([...problemSeeds, ...problemSeeds2, ...problemSeeds3], (row) => row.platformUrl),
  ).map(([url, rs]) => {
    const c = classify(url);
    return {
      url,
      occurrences: rs.map((r) => [r.topicSlug, r.roadmapOrder ?? null, r.difficulty]),
      status: c.status,
      pattern: c.primary,
      complexity: !!c.complexity,
      explanation: !!c.technique,
      source: c.evidence,
    };
  }),
  contracts: [...contracts.values()].filter(q=>archivedContracts.has(q.id)).map(({ id, topic, question, category, task }) => ({
    id,
    topic,
    question,
    category,
    hub: byQuestion.has(question) && visibleItems.some((q) => q.id === question),
    fingerprint: fingerprint(task),
    grading:
      category === "sql"
        ? { datasets: task.setup.length, write: task.write, unordered: !!task.unordered }
        : category === "java"
          ? { expectedPairs: 1 + task.checks.length }
          : category === "assessment"
            ? { fixtures: "public and protected connected flow" }
            : { customDriverDeclared: !!task.driver, branchRuntime: true },
    source:
      category === "sql"
        ? "src/api/postgres/cases.ts"
        : category === "java"
          ? "src/api/execution/java.ts"
          : category === "assessment"
            ? "src/api/browser/assessment.ts"
            : category === "browser"
              ? "src/api/browser/tasks.ts"
              : category === "spring"
                ? "src/api/boot/cases.ts"
                : "src/api/persistence/cases.ts",
  })),
};
assert.equal(questions.length, 2070);
assert.equal(questions.filter((q) => oldTopics.has(q.topic)).length, 2060);
assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
assert.equal(new Set(questions.map((q) => q.family)).size, 1101);
assert.equal(base.contracts.length, 409);
assert.equal(base.dsa.length, 721);
for (const row of old.rows)
  assert.deepEqual(
    questions.filter((q) => q.topic === row.id).map((q) => q.id).sort(),
    [...row.questions].sort(),
  );
export const topics = [...journey.topics.values()];


// 49N.2 uses a live edition overlay. The 49M.3 snapshot stays an historical record.
const scoped = id => Object.hasOwn(foundationSteps,id);
const outstandingContracts = {
  meter:"The int increment input cannot reach long overflow through the runner. Design a controlled initial-state fixture before claiming that coverage.",
  recall:"Numeric outputs do not verify the input preservation requirement. Add an immutable-input regression before claiming it.",
};
const reviewedContracts = [...contracts.values()].filter(x=>scoped(x.topic));
const editedPublic = new Set(["java:types","java:method-calls","java:reference-copy","java:null"]);
const foundationReview = {
  batch:"49N.2",
  authority:"Protected transfer cases require an unaided prediction and mechanism. Runtime grading covers stated observable behavior. Conceptual completion requires two aligned first responses.",
  questionCount:visibleItems.filter(q=>scoped(q.topic)).length,
  runtimeContractCount:reviewedContracts.length,
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
  questions:visibleItems.filter(q=>scoped(q.topic)).map(q=>({
    id:q.id,
    fingerprint:fingerprint(material(q,true)),
    review:q.engine==="transfer" && caseVersion(q.id.split("/")[0],q.id.split("/")[1])
      ? "versioned and aligned" : editedPublic.has(q.id) ? "revised prompt and rubric"
      : q.engine==="foundation" ? "new executable exercise" : "reviewed existing",
  })).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:reviewedContracts.map(row=>({
    id:row.id,
    fingerprint:fingerprint(row.task),
    review:outstandingContracts[row.id] ? "fixture gap"
      : row.id.startsWith("foundation-") ? "isolated reference, defective, and alternative passed"
      : "reviewed existing",
    ...(outstandingContracts[row.id] ? {remaining:outstandingContracts[row.id]} : {}),
  })),
};
if (process.argv.includes("--record-foundations"))
  writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,foundationReview},null,2)+"\n");

// Reviewed current editions are additive. Old prompt and contract fingerprints remain in their batch snapshots.
const correctedContracts = new Set(["meter","recall"]);
const correctedQuestions = new Set([
  "java-classes-and-records@1/implement-meter/0",
  "java-collections@1/interview/0",
  "java-ordering@1/natural-order/0",
  "java-collectors@1/implement-revenue/0",
]);
const inspectedFamilies = {
  "java-collections@1":"contract queue-output remove-bug select-map seeded-counter interview interview-rubric implement-imports change-imports repair-imports",
  "java-ordering@1":"natural-order transaction-order repair-schedule int-overflow missing-names poll-tasks order-interview order-rubric implement-rank change-rank repair-rank",
  "java-collectors@1":"container-contract aggregation-variant duplicate-map empty-partitions collector-null collector-choice collector-interview collector-rubric implement-revenue change-revenue repair-revenue",
  "java-custom-collectors@1":"collector-lifecycle lifecycle-variant missing-records shared-supplier false-characteristics custom-downstream custom-interview custom-rubric",
  "java-internals@1":"amortized-append list-operation-variant collision-threshold cursor-bug selection-output allocation-scenario internals-interview internals-rubric",
  "java-classes-and-records@1":"policy-variant invariant-interview invariant-rubric implement-digest change-digest repair-digest",
};
const reviewedLegacy = new Set(Object.entries(inspectedFamilies)
  .flatMap(([ref,variants])=>variants.split(" ").map(variant=>ref+"/"+variant+"/0")));

const verifiedJava = new Set([
  "meter","recall","java-top-k","java-top-k-latest","java-top-k-cutoff","java-eviction","java-order-state","digest","budget","grid","once","wallet","bounds","revenue",
]);
const advancedItems = visibleItems.filter(q=>
  q.id.startsWith("java-advanced@1/") || correctedQuestions.has(q.id) || reviewedLegacy.has(q.id) ||
  q.engine==="transfer" && Object.hasOwn(advancedCaseSkills,q.id.split("/")[0]));
const advancedReview = {
  batch:"49N.3",
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
  questions:advancedItems.map(q=>({
    id:q.id,
    fingerprint:fingerprint(material(q,true)),
    review:q.engine==="transfer" ? "reviewed current question and response key"
      : correctedQuestions.has(q.id) ? "clarified contract or corrected grader"
      : reviewedLegacy.has(q.id) ? "reviewed statement, choices and grading scope" : "new executable exercise",
  })).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:[...contracts.values()].filter(row=>verifiedJava.has(row.id)).map(row=>({
    id:row.id,
    fingerprint:fingerprint(row.task),
    review:correctedContracts.has(row.id) ? "grading edition 2; original gap reproduced and rejected by new grader"
      : "isolated reference, defective and alternative verified",
  })),
  reviewedQuestionCount:new Set([...archived.foundationReview.questions.map(q=>q.id),...advancedItems.map(q=>q.id)]).size,
  reviewedContractCount:new Set([...archived.foundationReview.contracts.map(q=>q.id),...verifiedJava]).size,
  outstandingAdvancedQuestions:visibleItems.filter(q=>
    /^(java|oop):/.test(q.topic) && !scoped(q.topic) && !advancedItems.some(row=>row.id===q.id)).map(q=>q.id).sort(),
};
if (process.argv.includes("--record-advanced"))
  writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,advancedReview},null,2)+"\n");

const runtimeCorrectedQuestions = new Set(["java:capacity","java:jupiter","java:incident","java:receiptbatch"]);
const runtimeCorrectedContracts = new Set(["publish","capacity"]);
const runtimeVerified = new Set([
  "java-inventory-race","java-inbox","java-saturation","java-concurrent-cache","java-aggregate",
  "publish","capacity","plugin","abort","incident","heaplab","claims",
]);
const runtimeRead = {
  "java-generics@1":"typed-source/0 wildcard-variant/0 wildcard-variant/1 wildcard-variant/2 pecs-transfer/0 bound-call/0 raw-debug/0 erasure-check/0 generics-interview/0 generics-rubric/0 implement-variance/0 change-variance/0 repair-variance/0",
  "java-views@1":"copy-contract/0 copy-variant/0 copy-variant/1 copy-variant/2 map-views/0 null-policy/0 snapshot-bug/0 view-boundary/0 views-interview/0 views-rubric/0 implement-freeze/0 change-freeze/0 repair-freeze/0",
  "java-iteration@1":"cursor-output/0 iteration-variant/0 iteration-variant/1 iteration-variant/2 cleanup-bug/0 iterator-state/0 fail-fast-contract/0 copy-on-write/0 iteration-interview/0 iteration-rubric/0 implement-purge/0 change-purge/0 repair-purge/0",
  "java-concurrent-collections@1":"atomic-claim/0 handoff-variant/0 handoff-variant/1 handoff-variant/2 wrapper-lock/0 snapshot-output/0 overload-scenario/0 weak-scan/0 handoff-interview/0 handoff-rubric/0 implement-stock/0 change-stock/0 repair-stock/0",
  "java-interfaces-and-composition@1":"implement-doubles/0 change-doubles/0 repair-doubles/0",
  "java-exceptions-and-resources@1":"implement-jupiter/0 change-jupiter/0 repair-jupiter/0",
  "java-jvm-execution-and-reachability@1":"initialization-variant/0 initialization-variant/1 initialization-variant/2 lost-root/0 request-root/0 reference-contract/0 diagnostic-choice/0 runtime-interview/0 runtime-rubric/0 implement-evict/0 change-evict/0 repair-evict/0 implement-plugin/0 change-plugin/0 repair-plugin/0 implement-heaplab/0 change-heaplab/0 repair-heaplab/0",
  "java-thread-visibility-and-synchronization@1":"increment-variant/0 increment-variant/1 increment-variant/2 visible-payload/0 explicit-lock/0 unrelated-guard/0 lock-cycle/0 concurrency-interview/0 synchronization-rubric/0 implement-publish/0 change-publish/0 repair-publish/0",
  "java-executors-and-cancellation@1":"cancellation-variant/0 cancellation-variant/1 cancellation-variant/2 timeout-is-observation/0 composed-report/0 virtual-task/0 borrowed-pool/0 cancellation-interview/0 executor-rubric/0 implement-worker/0 change-worker/0 repair-worker/0 implement-abort/0 change-abort/0 repair-abort/0 implement-incident/0 change-incident/0 repair-incident/0 implement-capacity/0 change-capacity/0 repair-capacity/0 implement-receiptbatch/0 change-receiptbatch/0 repair-receiptbatch/0 implement-claims/0 change-claims/0 repair-claims/0",
};
const reviewedRuntimeIds = new Set([
  ...Object.entries(runtimeRead).flatMap(([ref,items])=>items.split(" ").map(item=>ref+"/"+item)),
  ...runtimeCorrectedQuestions,
  "java:class-loading","java:reachability","java:memory-model","java:atomicity","java:executors","java:cancellation","java:doubles","java:heaplab",
  "java-collections-interview@1/qsfgyx1","java-collections-interview@1/q7bd87h",
  ...["q1l0dmla","q42ocix","qjcaxsf","q3sde9h","q1awjncz","q1x33o0a","qd8znsw","qjqes06","q1k6m33i","qbco6hk","qmb6e4k","q1mdbbi3","q13n6ir7","qyyd912","qmf019n"].map(id=>"core-java-interview@1/"+id),
]);
const closureExerciseIds = new Set(["java-stock-bundle","java-stock-adjust","java-import-owned","java-import-failure"]);
const closureQuestions = new Set(advancedJavaPilots.filter(([id])=>closureExerciseIds.has(id)).map(([, , question])=>String(question)));
const runtimeItems=visibleItems.filter(q=>q.id.startsWith("java-runtime@1/") && !closureQuestions.has(q.id) || reviewedRuntimeIds.has(q.id) ||
  q.engine==="transfer" && Object.hasOwn(runtimeCaseSkills,q.id.split("/")[0]));
const earlierDeep=new Set(archived.questions.filter(q=>!["inventory-only","prompt-sampled"].includes(q.review)).map(q=>q.id));
const priorJavaDeep=new Set([...archived.foundationReview.questions,...archived.advancedReview.questions].map(q=>q.id));
const currentJavaDeep=new Set([...priorJavaDeep,...runtimeItems.map(q=>q.id)]);
const runtimeReview = {
  batch:"49N.3.2",
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
  evidenceReconciliation:{
    earlierCrossSubject:earlierDeep.size,
    previousJavaRegister:priorJavaDeep.size,
    previousOverlap:[...earlierDeep].filter(id=>priorJavaDeep.has(id)).length,
    previousUnion:new Set([...earlierDeep,...priorJavaDeep]).size,
    currentJavaRegister:currentJavaDeep.size,
    currentOverlap:[...earlierDeep].filter(id=>currentJavaDeep.has(id)).length,
    currentUnion:new Set([...earlierDeep,...currentJavaDeep]).size,
  },
  questions:runtimeItems.map(q=>({
    id:q.id,
    fingerprint:fingerprint(material(q,true)),
    review:q.id.startsWith("java-runtime@1/") ? "new Java 21 implementation exercise"
      : q.engine==="transfer" ? "reviewed mechanism, options, evidence and stage"
      : runtimeCorrectedQuestions.has(q.id) ? "clarified question or corrected interview guidance"
      : "reviewed prompt, expected response, feedback and applicable source or options",
  })).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:[...contracts.values()].filter(row=>runtimeVerified.has(row.id)).map(row=>({
    id:row.id,
    fingerprint:fingerprint(row.task),
    review:runtimeCorrectedContracts.has(row.id) ? "Java 21 grading edition 2 verified"
      : "isolated reference, defective and alternative verified",
  })),
  reviewedContractCount:new Set([...archived.foundationReview.contracts.map(q=>q.id),...archived.advancedReview.contracts.map(q=>q.id),...runtimeVerified]).size,
  outstandingAdvancedQuestions:visibleItems.filter(q=>/^(java|oop):/.test(q.topic)&&!currentJavaDeep.has(q.id)).map(q=>q.id).sort(),
  outstandingJavaContracts:[...contracts.values()].filter(row=>/^(java|oop):/.test(row.topic)&&!runtimeVerified.has(row.id)&&
    !archived.foundationReview.contracts.some(q=>q.id===row.id)&&!archived.advancedReview.contracts.some(q=>q.id===row.id))
    .map(row=>row.id).sort(),
};
if (process.argv.includes("--record-runtime"))
  writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,runtimeReview},null,2)+"\n");

const closureChangedQuestions=new Set(["java:equality"]);
const closureChangedContracts=new Set(["reader","freeze","rank","load"]);
const closureBaseline=archived.runtimeReview.outstandingAdvancedQuestions;
const closureBaselineContracts=archived.runtimeReview.outstandingJavaContracts;
const closurePendingQuestions=new Set(closureBaseline);
const verifiedAlternatives=new Set([
  "discount","dispatch","fallback","policy","port","purge","notify","variance","lifecycle","evict","stores","archive","result","tenant","imports",
]);
const closureReviewed=visibleItems.filter(q=>closurePendingQuestions.has(q.id)||closureQuestions.has(q.id));
const closureIDs=new Set(closureReviewed.map(q=>q.id));
const priorRuntimeIDs=new Set([...currentJavaDeep].filter(id=>!closureQuestions.has(id)));
const finalJavaDeep=new Set([...priorRuntimeIDs,...closureIDs]);
const closureReview = {
  batch:"49N.3.3",
  questions:closureReviewed.map(q=>({
    id:q.id,
    fingerprint:fingerprint(material(q,true)),
    review:closureQuestions.has(q.id) ? "new protected practical transfer exercise"
      : closureChangedQuestions.has(q.id) ? "portable Map behavior clarified"
      : q.engine==="episode" || q.engine==="visual" ? "source trace, prediction and recall feedback reviewed"
      : "reviewed prompt, response and explanation, with source or choices where applicable",
  })).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:[...contracts.values()].filter(row=>closureBaselineContracts.includes(row.id)||closureExerciseIds.has(row.id)).map(row=>({
    id:row.id,
    fingerprint:fingerprint(row.task),
    review:closureChangedContracts.has(row.id) ? "edition 2, reference, alternative and defect checked"
      : closureExerciseIds.has(row.id) || verifiedAlternatives.has(row.id) ? "reference, alternative and defect checked"
      : "contract inspected; isolated reference and invalid source checked",
    ...(["receiptbatch","jupiter","doubles","stock"].includes(row.id)?{
      residual:{
        receiptbatch:"Bounded sending is specified; current protected cases verify outputs and duplicate decisions rather than all permitted schedules.",
        jupiter:"Runs learner tests as well as protected budget cases; the separate testkit measures selected mutant detection.",
        doubles:"Private checks exercise dispatch behavior but cannot establish every quality property of learner-authored tests.",
        stock:"The coordinated race checks invariant outcomes on observed schedules; certification for all interleavings requires separate reasoning.",
      }[row.id],
    }:{}),
  })),
  reviewedJavaQuestionCount:finalJavaDeep.size,
  allReviewedDimensionsUnion:new Set([...earlierDeep,...finalJavaDeep]).size,
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
  outstandingJavaQuestions:closureBaseline.filter(id=>!closureIDs.has(id)),
  outstandingJavaContracts:closureBaselineContracts.filter(id=>!contracts.has(id)),
};
if (process.argv.includes("--record-closure"))
  writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,closureReview},null,2)+"\n");

const sqlChangedQuestions = new Set(["pg17-joins-1@1/write","pg17-aggregation-1@1/write"]);
const sqlChangedContracts=new Set(["sql/pg17-joins-1@1","sql/churn","sql/latest","sql/pg17-aggregation-1@1"]);
const sqlValidation = new Set([
  "sql/pg17-first-select-1@1","sql/pg17-first-filter-1@1","sql/pg17-first-write-1@1","sql/pg17-first-join-1@1",
  "sql/inspection","sql/inspection-return","sql/delivery-match","sql/delivery-match-return",
  "sql/pg17-joins-1@1","sql/churn","sql/latest","orm-jdbc",
]);
const sqlQuestions = visibleItems.filter(q=>q.topic.startsWith("db:"));
const sqlContracts = [...contracts.values()].filter(c=>c.topic.startsWith("db:"));
const requestedCohort = process.argv.find(arg=>arg.startsWith("--record-sql="))?.slice(13);
const questionCohorts = new Set(requestedCohort?.split(","));
const sqlPrior = new Map(archived.sqlReview?.questions.map(row=>[row.id,row]) ?? []);
const sqlPriorContracts = new Map(archived.sqlReview?.contracts.map(row=>[row.id,row]) ?? []);
const currentSqlReview = {
  batch: "49N.4",
  questions: sqlQuestions.filter(q=>sqlPrior.has(q.id)||questionCohorts.has(q.engine)).map(q=>{
    if(!questionCohorts.has(q.engine))return sqlPrior.get(q.id);
    const [ref,stage]=q.id.split("/");
    const review = sqlChangedQuestions.has(q.id) ? "clarified the required result grain and output"
      : q.engine==="transfer" && caseVersion(ref,stage) ? "current protected prompt, reason, key and assessment edition"
      : q.engine==="episode" || q.engine==="visual" ? "inspected original trace, prediction and recall feedback"
      : "reviewed prompt, expected response, explanation and applicable seed or options";
    return {id:q.id,review,fingerprint:fingerprint(material(q,true))};
  }).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts: sqlContracts.filter(c=>sqlPriorContracts.has(c.id)||questionCohorts.has("contracts")).map(c=>{
    if(!questionCohorts.has("contracts"))return sqlPriorContracts.get(c.id);
    const edition=c.category==="sql" ? gradingEdition(c.id.slice(4)) ?? 1 : 1;
    return {
      id:c.id,edition,fingerprint:fingerprint(c.task),
      review:sqlValidation.has(c.id) ? "isolated reference, alternative implementation and defect exercised" : "specification and fixture inspected using prior runtime record",
    };
  }),
  objectiveCount: 25,
};
const sqlIDs=new Set(currentSqlReview.questions.map(q=>q.id));
const sqlContractIDs=new Set(currentSqlReview.contracts.map(q=>q.id));
Object.assign(currentSqlReview,{
  outstandingQuestions:sqlQuestions.filter(q=>!sqlIDs.has(q.id)).map(q=>q.id).sort(),
  outstandingContracts:sqlContracts.filter(c=>!sqlContractIDs.has(c.id)).map(c=>c.id).sort(),
  allReviewedDimensionsUnion:new Set([...earlierDeep,...finalJavaDeep,...sqlIDs]).size,
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
});
if (requestedCohort) writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,sqlReview:currentSqlReview},null,2)+"\n");

const reviewedPersistence = process.argv.find(arg=>arg.startsWith("--record-persistence="))?.slice(21);
const persistenceCohorts = new Set(reviewedPersistence?.split(","));
const hibernateQuestions = visibleItems.filter(q=>q.topic.startsWith("hibernate:"));
const hibernateContracts = [...contracts.values()].filter(c=>c.topic.startsWith("hibernate:"));
const persistenceQuestions = visibleItems.filter(q=>q.topic.startsWith("hibernate:") ||
  q.id.startsWith("jdbc@1/") || q.topic.startsWith("db:") &&
  Object.hasOwn(persistenceRecoverySkills,q.id.split("/")[0]) && !q.id.endsWith("/initial"));
const persistenceContracts = [...hibernateContracts,...[jdbcPilot,...jdbcTransfers].map(row=>contracts.get(row[0]))];
const existingPersistence = new Map(archived.persistenceReview?.questions.map(row=>[row.id,row]) ?? []);
const existingPersistenceContracts = new Map(archived.persistenceReview?.contracts.map(row=>[row.id,row]) ?? []);
const persistenceEditions = new Set(["orm-jdbc","orm-transactions","fix-transactions","orm-cascade","fix-cascade","orm-pool","fix-pool"]);
const persistenceQuestionEditions = new Set(hibernateQuestions.filter(q=>q.engine==="orm").map(q=>q.id));
const persistenceReview={
  batch:"49N.4.2 and 49N.5.1",
  questions:persistenceQuestions.filter(q=>existingPersistence.has(q.id)||persistenceCohorts.has(q.engine)).map(q=>{
    if(!persistenceCohorts.has(q.engine))return existingPersistence.get(q.id);
    const [ref,stage]=q.id.split("/");
    return {id:q.id, fingerprint:fingerprint(material(q,true)),
      review:q.engine==="transfer" && caseVersion(ref,stage) ? "protected prompt, outcome, mechanism and feedback"
        : "prompt, answer, worked evidence, explanation and prerequisite reviewed"};
  }).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:persistenceContracts.filter(c=>existingPersistenceContracts.has(c.id)||persistenceCohorts.has("contracts")).map(c=>{
    if(!persistenceCohorts.has("contracts"))return existingPersistenceContracts.get(c.id);
    return {id:c.id,edition:javaEdition(c.id),fingerprint:fingerprint(c.task),
      review:"Specification, reference, fixture and evidence boundary inspected",
      verification:c.id.startsWith("orm-jdbc") || persistenceEditions.has(c.id) ? "Targeted runtime verification" : "Existing isolated coverage and current reference run",
    };
  }).sort((a,b)=>a.id.localeCompare(b.id)),
};
const persistenceIds = new Set(persistenceReview.questions.map(q=>q.id));
Object.assign(persistenceReview,{
  outstandingHibernateQuestions:hibernateQuestions.filter(q=>!persistenceIds.has(q.id)).map(q=>q.id),
  outstandingHibernateContracts:hibernateContracts.filter(c=>!persistenceReview.contracts.some(row=>row.id===c.id)).map(c=>c.id),
  allReviewedDimensionsUnion:new Set([...earlierDeep,...finalJavaDeep,...sqlIDs,...persistenceIds]).size,
  globalQuestionCount:visibleItems.length,
  globalContractCount:contracts.size,
});
if(reviewedPersistence)writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,persistenceReview},null,2)+"\n");

const springQuestionEdits = new Set(["boot35-repositories@1/write"]);
const springContractEdits = new Set(["web-transactions","bug-transactions","web-kafka","bug-kafka","web-poison","bug-poison","web-redelivery","web-refund"]);
const springQuestionRows=visibleItems.filter(q=>q.topic.startsWith("spring:"));
const springContractRows=[...contracts.values()].filter(c=>c.topic.startsWith("spring:"));
const springCohort=process.argv.find(arg=>arg.startsWith("--record-spring="))?.slice(16);
const springGroups=new Set(springCohort?.split(","));
const oldSpringQuestions=new Map(archived.springReview?.questions.map(q=>[q.id,q])??[]);
const oldSpringContracts=new Map(archived.springReview?.contracts.map(c=>[c.id,c])??[]);
const springQuestionDigest = q => fingerprint(material(q,true));
const springFixtureDigest = c => {
  const lab=springLabs.get(c.id.slice(4));
  return fingerprint([lab.steps(false),lab.steps(true)]);
};
const springReview={
  batch:"49N.5.2",
  questions:springQuestionRows.filter(q=>oldSpringQuestions.has(q.id)||springGroups.has(q.engine)).map(q=>{
    if(!springGroups.has(q.engine))return oldSpringQuestions.get(q.id);
    return {id:q.id,fingerprint:springQuestionDigest(q),review:springQuestionEdits.has(q.id)
      ? "clarified derived property traversal for direct and embedded IDs"
      : q.engine==="transfer" ? "protected outcome, mechanism and verification aligned"
      : q.engine==="visual" ? "inspected original recall scenario and feedback"
      : "statement, response or rubric, explanation and prerequisite reviewed"};
  }).sort((a,b)=>a.id.localeCompare(b.id)),
  contracts:springContractRows.filter(c=>oldSpringContracts.has(c.id)||springGroups.has("contracts")).map(c=>{
    if(!springGroups.has("contracts"))return oldSpringContracts.get(c.id);
    return {id:c.id,edition:javaEdition(c.id),fingerprint:fingerprint(c.task),fixtureFingerprint:springFixtureDigest(c),
      review:springContractEdits.has(c.id) ? "revised behavioral verification"
        : c.id.startsWith("web-receipt-") ? "new signed implementation" : "specification, sample, hidden probes and evidence scope reviewed",
    };
  }).sort((a,b)=>a.id.localeCompare(b.id)),
};
const springIDs=new Set(springReview.questions.map(q=>q.id));
const springContractIDs=new Set(springReview.contracts.map(c=>c.id));
Object.assign(springReview,{
  outstandingQuestions:springQuestionRows.filter(q=>!springIDs.has(q.id)).map(q=>q.id).sort(),
  outstandingContracts:springContractRows.filter(c=>!springContractIDs.has(c.id)).map(c=>c.id).sort(),
  allReviewedDimensionsUnion:new Set([...earlierDeep,...finalJavaDeep,...sqlIDs,...persistenceIds,...springIDs]).size,
  globalQuestionCount:visibleItems.length,globalContractCount:contracts.size,
});
if(springCohort)writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,springReview},null,2)+"\n");

const systemsQuestionEdits=new Set(["systems-net-ip@1/debug","systems-net-transport@1/debug","net:proxies"]);
const systemsQuestionRows=visibleItems.filter(q=>/^(os|net):/.test(q.topic));
const systemsCohort=process.argv.find(arg=>arg.startsWith("--record-systems="))?.slice("--record-systems=".length);
const systemsGroups=new Set(systemsCohort?.split(","));
const oldSystems=new Map(archived.systemsReview?.questions.map(q=>[q.id,q])??[]);
function systemsDigest(q) {
  const [,section,key]=q.id.split("/");
  if(q.engine==="episode") {
    if(section==="recall")return fingerprint(recallQuestions.find(row=>row.id===key));
    return fingerprint(key==="transport-protection" ? protection : dnsPrediction(key.slice(4)));
  }
  if(q.engine==="visual") {
    const episode=q.topic.startsWith("os:") ? locksRef : networkRef;
    return fingerprint([section,episode===locksRef ? locksRecall : recallQuestions,
      recallFeedback(episode,section,{hintAt:today,choicesAt:today,exposedAt:today})]);
  }
  return fingerprint(material(q,true));
}
const internalDsa=[
  ...base.outsideHub.map(row=>{
    const key=row.id.split("/").at(-1);
    const payload=row.scope==="DSA interview bank" ? dsaBank.get(key)
      : row.scope==="DSA decision" ? decisions[key] : briefs[key];
    return {...row,fingerprint:fingerprint(payload)};
  }),
  ...dsaFoundations.map(row=>({id:"dsa-foundations@1/"+row.id,
    source:"src/learning/dsaFoundations.ts",scope:"DSA worked reasoning",fingerprint:fingerprint(row)})),
].sort((a,b)=>a.id.localeCompare(b.id));
const systemsReviewed=systemsQuestionRows.filter(q=>oldSystems.has(q.id)||systemsGroups.has(q.engine)).map(q=>{
  if(!systemsGroups.has(q.engine))return oldSystems.get(q.id);
  return {id:q.id,fingerprint:systemsDigest(q),review:systemsQuestionEdits.has(q.id)
    ? "corrected diagnosis and mitigation conditions"
    : q.id==="flow.events@1/initial" ? "version 2 requires durable replay when each transition matters"
    : q.engine==="transfer" ? "outcome, mechanism, feedback and historical scope checked"
    : "prompt, answer or rubric, mechanism and curriculum fit reviewed"};
}).sort((a,b)=>a.id.localeCompare(b.id));
const systemsIDs=new Set(systemsReviewed.map(q=>q.id));
const allReviewed=new Set([...earlierDeep,...finalJavaDeep,...sqlIDs,...persistenceIds,...springIDs,...systemsIDs]);
const systemsReview={
  batch:"49N.6",
  questions:systemsReviewed,
  internalDsa:systemsGroups.has("dsa") ? internalDsa : archived.systemsReview?.internalDsa??[],
  outstandingQuestions:systemsQuestionRows.filter(q=>!systemsIDs.has(q.id)).map(q=>q.id).sort(),
  allReviewedDimensionsUnion:allReviewed.size,
  outstandingGlobalQuestions:visibleItems.filter(q=>!allReviewed.has(q.id)).map(q=>({id:q.id,topic:q.topic})).sort((a,b)=>a.id.localeCompare(b.id)),
  globalQuestionCount:visibleItems.length,globalContractCount:contracts.size,
};
if(systemsCohort)writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,systemsReview},null,2)+"\n");

const designScope=/^(lld|hld|devops):/;
const designBaseline=new Set(archived.systemsReview.outstandingGlobalQuestions.filter(q=>designScope.test(q.topic)).map(q=>q.id));
const designCohort=process.argv.find(arg=>arg.startsWith("--record-design="));
const designGroups=new Set(designCohort?.slice("--record-design=".length).split(",")??[]);
const oldDesign=new Map(archived.designReview?.questions.map(q=>[q.id,q])??[]);
const designContractEdits = new Set(["adapter","proxy","template-method","desk-commands","change-desk-commands"]);
const designQuestionEdits = new Set(["external/v1/lld:commands","lld:decorator","hld:reliability","ops-networking@1/write","ops-probes@1/write","ops-probes@1/debug",
  "arch-rate-limit@1/write","arch-rate-limit@1/debug","arch-invalidation@1/debug","arch-outbox@1/debug","external/v1/hld:outbox","external/v1/hld:rate-limit","external/v1/hld:streaming",
  ...["adapter","proxy","template-method"].flatMap(name=>["write","debug"].map(mode=>"pattern-"+name+"@1/"+mode))]);
const designRows=visibleItems.filter(q=>designScope.test(q.topic));
const designSelected=q=>designGroups.has(q.engine)||designGroups.has(q.id.split("/")[0])||
  (designGroups.has("external-edit")&&q.engine==="external"&&designQuestionEdits.has(q.id));
function designDigest(q) {
  if(q.engine!=="visual")return fingerprint(material(q,true));
  const area=q.topic.split(":")[0],stage=q.id.split("/")[1];
  const episode={lld:lldRef,hld:hldRef,devops:devopsRef}[area];
  return fingerprint([stage,subjectRecall[area],recallFeedback(episode,stage,{choicesAt:today,exposedAt:today})]);
}
const designReviewed=designRows.filter(q=>oldDesign.has(q.id)||((designBaseline.has(q.id)||designQuestionEdits.has(q.id))&&designSelected(q))||
  (!archivedIds.has(q.id)&&q.engine==="transfer"&&designSelected(q))).map(q=>{
  if(!designSelected(q))return oldDesign.get(q.id);
  return {id:q.id,topic:q.topic,fingerprint:designDigest(q),review:
    q.engine==="delivery" ? "prompt, setup, operations, diagnosis, arithmetic and alternatives reviewed" :
    q.engine==="visual" ? "recall prompt, trace, accepted response and feedback reviewed" :
    q.engine==="decision" ? "decisions, alternatives, failure timelines and changed follow-up reviewed" :
    q.engine==="external" ? "business constraints, changed contract, sample and reasoning boundaries reviewed" :
    q.engine==="engineering" ? "incident evidence, expected outcomes, alternatives and regressions reviewed" :
    q.engine==="career" ? "interview statement, suggested answer, scope and rubric reviewed" :
    q.engine==="architecture" ? "scenario, quantitative assumptions, design, changed constraint and diagnostic evidence reviewed" :
    q.engine==="pattern" ? "implementation, failure mechanism, alternatives and sample assertions reviewed" :
    "protected stem, hand-worked outcome, mechanism and evidence scope reviewed"};
}).sort((a,b)=>a.id.localeCompare(b.id));
const designIDs=new Set(designReviewed.map(q=>q.id));
const historicalReviewed=new Set([...allReviewed].filter(id=>!designRows.some(q=>q.id===id&&!archivedIds.has(id))));
const designUnion=new Set([...historicalReviewed,...designIDs]);
const designReview={
  batch:"49N.7",
  questions:designReviewed,
  contracts:designGroups.has("contracts") ? [...contracts.values()].filter(c=>designContractEdits.has(c.id)).map(c=>({
    id:c.id,edition:javaEdition(c.id),fingerprint:fingerprint(c.task),
  })) : archived.designReview?.contracts??[],
  runtimeVerified:designGroups.has("runtime") ? [...contracts.values()].filter(c=>c.topic.startsWith("lld:")).map(c=>({
    id:c.id,edition:javaEdition(c.id),fingerprint:fingerprint(c.task),
    evidence:"Isolated Java 21 accepted the shipped implementation and rejected the supplied defective variant",
  })).sort((a,b)=>a.id.localeCompare(b.id)) : archived.designReview?.runtimeVerified??[],
  outstandingGlobalQuestions:visibleItems.filter(q=>!designUnion.has(q.id)).map(q=>({id:q.id,topic:q.topic})).sort((a,b)=>a.id.localeCompare(b.id)),
  recoveryFamilies:Object.keys(designRecoverySkills),
  outstandingQuestions:designRows.filter(q=>!designUnion.has(q.id)).map(q=>({id:q.id,topic:q.topic})).sort((a,b)=>a.id.localeCompare(b.id)),
  allReviewedDimensionsUnion:designUnion.size,globalQuestionCount:visibleItems.length,
};
if(designCohort)writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,designReview},null,2)+"\n");

const restoredRubrics = new Set(["java:stores","java:framing","java:filecommit","java:jupiter","java:doubles",
  "java:incident","java:heaplab","java:capacity","java:receiptbatch","hibernate:pool"]);
const closurePending=new Set(archived.designReview.outstandingGlobalQuestions.map(row=>row.id));
const completionCohort=process.argv.find(arg=>arg.startsWith("--record-completion="));
const completionGroups=new Set(completionCohort?.slice("--record-completion=".length).split(",")??[]);
const restoredHistoricalTeaching=new Set(["java:method-calls","java:reference-copy","net:proxies"]);
const previousCompletion=new Map(archived.educationReview?.questions.map(row=>[row.id,row])??[]);
const revisedFrontendQuestion=q=>q.engine==="transfer" && Object.hasOwn(frontendRecoverySkills,q.id.split("/")[0]) && !q.id.endsWith("/initial");
const educationRows=visibleItems.filter(q=>closurePending.has(q.id) || restoredRubrics.has(q.id) || restoredHistoricalTeaching.has(q.id) || revisedFrontendQuestion(q) || !archivedIds.has(q.id) && !designIDs.has(q.id) &&
  !allReviewed.has(q.id) && /^(frontend:|java:equality$)/.test(q.topic));
const reviewedCompletion=educationRows.filter(q=>previousCompletion.has(q.id)||completionGroups.has(q.engine)).map(q=>{
  if(!completionGroups.has(q.engine))return previousCompletion.get(q.id);
  return {id:q.id,topic:q.topic,fingerprint:fingerprint(material(q,true)),
    review:q.engine==="frontend" ? "implementation, example, diagnostic explanation and acceptance behavior"
      : q.engine==="decision" ? "branches, professional guidance, changed condition and evidence limits"
      : q.engine==="career" ? "statement, response, feedback and disclosure scope"
      : "protected stem, keyed mechanism, distractors, feedback and recovery alignment"};
}).sort((a,b)=>a.id.localeCompare(b.id));
const completionIds=new Set(reviewedCompletion.map(q=>q.id));
const educationUnion=new Set([...designUnion,...completionIds]);
const completionContracts=completionGroups.has("contracts") ? [...contracts.values()]
  .filter(row=>row.category==="browser"||row.category==="assessment")
  .map(row=>({
    id:row.id, topic:row.topic, edition:javaEdition(row.id), fingerprint:fingerprint(row.task),
    evidence:row.category==="assessment"
      ? "Spec and grader inspected. Reused 49M.1.3 signed browser, HTTP, SQL, rollback and previous-release evidence"
      : "Reference accepted in an isolated browser worker",
    ...(row.id==="ui-architecture" ? {additionalEvidence:"Alternative stable sort accepted and reversed ties rejected"} : {}),
  })).sort((a,b)=>a.id.localeCompare(b.id)) : archived.educationReview?.contracts??[];
const reviewedContractIds=new Set([
  ...[archived.foundationReview,archived.advancedReview,archived.runtimeReview,archived.closureReview,
    archived.sqlReview,archived.persistenceReview,archived.springReview,designReview]
    .flatMap(review=>review.contracts.map(row=>row.id)),
  ...designReview.runtimeVerified.map(row=>row.id),...completionContracts.map(row=>row.id),
]);
const reviewedInOverlays=new Set([
  ...[archived.foundationReview,archived.advancedReview,archived.runtimeReview,archived.closureReview,
    archived.sqlReview,archived.persistenceReview,archived.springReview,systemsReview,designReview]
    .flatMap(review=>review.questions.map(row=>row.id)),...completionIds,
]);
const educationReview={
  batch:"49N.8 + 49N.9",
  questions:reviewedCompletion,
  contracts:completionContracts,
  globalContractCount:contracts.size,
  outstandingContracts:[...contracts.values()].filter(row=>!reviewedContractIds.has(row.id))
    .map(({id,topic,category})=>({id,topic,category})).sort((a,b)=>a.id.localeCompare(b.id)),
  globalQuestionCount:visibleItems.length,
  allReviewedDimensionsUnion:educationUnion.size,
  scopedBaselineOnly:archived.questions.filter(row=>educationUnion.has(row.id)&&!reviewedInOverlays.has(row.id))
    .map(({id,review})=>({id,review})).sort((a,b)=>a.id.localeCompare(b.id)),
  outstandingQuestions:visibleItems.filter(q=>!educationUnion.has(q.id)).map(q=>({id:q.id,topic:q.topic})).sort((a,b)=>a.id.localeCompare(b.id)),
};
if(completionCohort)writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,educationReview},null,2)+"\n");

// Keep the original 49M and 49N snapshots immutable. Pin the current editions separately.
const finalQuestions=archived.educationReview.scopedBaselineOnly.map(({id})=>{
  const q=visibleItems.find(row=>row.id===id);
  assert.ok(q,id);
  const current=material(q,true);
  assert.ok(current.stem && current.explanation,id);
  if(q.engine==="transfer") {
    assert.equal(current.answer.length,2);
    current.options.forEach((options,i)=>{
      assert.ok(options[current.answer[i]],id);
      assert.equal(new Set(options).size,options.length,id);
    });
  }
  return {id,engine:q.engine,level:q.level,fingerprint:fingerprint(current),
    archivedMaterial:fingerprint(material(q))};
});
const finalReview={
  batch:"49P",questions:finalQuestions,
  dimensions:["statement and assumptions","difficulty in context","response and feedback","assessment scope"],
  contracts:[{id:"sum",edition:javaEdition("sum"),fingerprint:fingerprint(contracts.get("sum").task)}],
  ids:visibleItems.length,aliases:base.aliases.length,executions:contracts.size,
};
if(process.argv.includes("--record-49p") && !archived.finalReview)
  writeFileSync("docs/question-quality-audit.json",JSON.stringify({...archived,finalReview},null,2)+"\n");

// Reconcile the published audit against live IDs and fingerprints without rendering answer content.
if (process.argv.includes("--check")) {
  const audit = JSON.parse(readFileSync("docs/question-quality-audit.json", "utf8"));
  assert.deepEqual(audit.finalReview,finalReview);
  assert.equal(new Set(finalQuestions.map(q=>q.id)).size,113);
  assert.equal(educationUnion.size,visibleItems.length);
  assert.deepEqual(educationReview.outstandingContracts.map(row=>row.id),["sum"]);
  const edits49p=new Map(finalQuestions.map(q=>[q.id,q.archivedMaterial]));
  const depth = JSON.parse(readFileSync("docs/practice-depth-matrix.json", "utf8"));
  assert.deepEqual(
    audit.questions.map(q=>[q.id,edits49p.get(q.id)??((restoredRubrics.has(q.id)||restoredHistoricalTeaching.has(q.id)) ? audit.educationReview.questions.find(row=>row.id===q.id).fingerprint : designQuestionEdits.has(q.id) ? audit.designReview.questions.find(entry=>entry.id===q.id).fingerprint : systemsQuestionEdits.has(q.id)
      ? audit.systemsReview.questions.find(entry=>entry.id===q.id).fingerprint : springQuestionEdits.has(q.id)
      ? audit.springReview.questions.find(entry=>entry.id===q.id).fingerprint : persistenceQuestionEditions.has(q.id)
      ? audit.persistenceReview.questions.find(entry=>entry.id===q.id).fingerprint : sqlChangedQuestions.has(q.id)
      ? audit.sqlReview.questions.find(entry=>entry.id===q.id).fingerprint : closureChangedQuestions.has(q.id)
      ? audit.closureReview.questions.find(entry=>entry.id===q.id).fingerprint : runtimeCorrectedQuestions.has(q.id)
      ? audit.runtimeReview.questions.find(entry=>entry.id===q.id).fingerprint : correctedQuestions.has(q.id)
      ? audit.advancedReview.questions.find(entry=>entry.id===q.id).fingerprint
      : editedPublic.has(q.id) ? audit.foundationReview.questions.find(entry=>entry.id===q.id).fingerprint : q.sourceFingerprint)]).sort(),
    questions.map((q) => [q.id, q.sourceFingerprint]).sort(),
  );
  assert.deepEqual(
    audit.contracts.map(c=>[c.id,c.id==="sum"?audit.finalReview.contracts[0].fingerprint:designContractEdits.has(c.id) ? audit.designReview.contracts.find(entry=>entry.id===c.id).fingerprint : springContractEdits.has(c.id)
      ? audit.springReview.contracts.find(entry=>entry.id===c.id).fingerprint : persistenceEditions.has(c.id)
      ? audit.persistenceReview.contracts.find(entry=>entry.id===c.id).fingerprint : sqlChangedContracts.has(c.id)
      ? audit.sqlReview.contracts.find(entry=>entry.id===c.id).fingerprint : closureChangedContracts.has(c.id)
      ? audit.closureReview.contracts.find(entry=>entry.id===c.id).fingerprint : runtimeCorrectedContracts.has(c.id)
      ? audit.runtimeReview.contracts.find(entry=>entry.id===c.id).fingerprint : (correctedContracts.has(c.id) || c.id==="revenue")
      ? audit.advancedReview.contracts.find(entry=>entry.id===c.id).fingerprint : c.fingerprint]),
    base.contracts.map((c) => [c.id, c.fingerprint]),
  );
  const stableFoundation = (review) => ({
    questions:review.questions.filter(q=>!correctedQuestions.has(q.id)),
    contracts:review.contracts.filter(c=>!correctedContracts.has(c.id)&&!runtimeCorrectedContracts.has(c.id)),
  });
  const archivedFoundation=stableFoundation(audit.foundationReview);
  const liveFoundation=stableFoundation(foundationReview);
  assert.deepEqual(archivedFoundation,{
    ...liveFoundation,
    questions:liveFoundation.questions.map(q=>restoredHistoricalTeaching.has(q.id)
      ? archivedFoundation.questions.find(row=>row.id===q.id) : q),
  });
  const stableAdvanced = review => ({questions:review.questions,contracts:review.contracts});
  assert.deepEqual(stableAdvanced(audit.advancedReview),stableAdvanced(advancedReview));
  const stableRuntime=review=>({questions:review.questions.filter(q=>!restoredRubrics.has(q.id)),contracts:review.contracts});
  assert.deepEqual(stableRuntime(audit.runtimeReview),stableRuntime(runtimeReview));
  assert.deepEqual(audit.closureReview, {...closureReview,
    questions:closureReview.questions.map(q=>(q.id==="flow.keys@1/delayed" || restoredRubrics.has(q.id)) ? audit.closureReview.questions.find(row=>row.id===q.id) : q),
    globalQuestionCount:audit.closureReview.globalQuestionCount,
    globalContractCount:audit.closureReview.globalContractCount,
  });
  assert.deepEqual(audit.persistenceReview,{
    ...persistenceReview,questions:persistenceReview.questions.map(q=>restoredRubrics.has(q.id) ? audit.persistenceReview.questions.find(row=>row.id===q.id) : q),globalQuestionCount:audit.persistenceReview.globalQuestionCount,
    globalContractCount:audit.persistenceReview.globalContractCount,
  });
  assert.deepEqual(audit.springReview,{
    ...springReview,globalQuestionCount:audit.springReview.globalQuestionCount,
    globalContractCount:audit.springReview.globalContractCount,
  });
  assert.deepEqual(audit.systemsReview,{
    ...systemsReview,
    globalQuestionCount:audit.systemsReview.globalQuestionCount,
    outstandingGlobalQuestions:audit.systemsReview.outstandingGlobalQuestions,
  });
  assert.deepEqual(audit.designReview,{
    ...designReview,globalQuestionCount:audit.designReview.globalQuestionCount,
    outstandingGlobalQuestions:audit.designReview.outstandingGlobalQuestions,
    outstandingQuestions:audit.designReview.outstandingQuestions,
  });
  assert.deepEqual(audit.educationReview,educationReview);
  for(const row of completionContracts){
    assert.equal(fingerprint(contracts.get(row.id).task),row.fingerprint,row.id);
    assert.equal(javaEdition(row.id),row.edition,row.id);
  }
  for(const row of reviewedCompletion)
    assert.equal(fingerprint(material(educationRows.find(q=>q.id===row.id),true)),row.fingerprint,row.id);
  for(const row of [...designReview.contracts,...designReview.runtimeVerified]){
    assert.equal(fingerprint(contracts.get(row.id).task),row.fingerprint,row.id);
    assert.equal(javaEdition(row.id),row.edition,row.id);
  }
  for(const row of designReview.questions)
    assert.equal(designDigest(designRows.find(q=>q.id===row.id)),row.fingerprint,row.id);
  assert.deepEqual(systemsReview.internalDsa,internalDsa);
  for(const row of systemsReview.questions)
    if(!restoredHistoricalTeaching.has(row.id))
      assert.equal(systemsDigest(systemsQuestionRows.find(q=>q.id===row.id)),row.fingerprint,row.id);
  for(const row of springReview.questions)
    assert.equal(springQuestionDigest(springQuestionRows.find(q=>q.id===row.id)),row.fingerprint,row.id);
  for(const row of springReview.contracts) {
    const contract=contracts.get(row.id);
    assert.equal(fingerprint(contract.task),row.fingerprint,row.id);
    assert.equal(springFixtureDigest(contract),row.fixtureFingerprint,row.id);
  }
  for (const row of [...audit.sqlReview.questions,...persistenceReview.questions]) {
    if (audit.sqlReview.questions.includes(row) && persistenceIds.has(row.id)) continue;
    if (!restoredRubrics.has(row.id)) assert.equal(row.fingerprint,fingerprint(material(visibleItems.find(q=>q.id===row.id),true)),row.id);
  }
  for (const row of [...audit.sqlReview.contracts,...persistenceReview.contracts]) {
    if (audit.sqlReview.contracts.includes(row) && persistenceEditions.has(row.id)) continue;
    assert.equal(row.fingerprint,fingerprint(contracts.get(row.id).task),row.id);
  }
  assert.deepEqual(audit.aliases, base.aliases);
  assert.deepEqual(audit.dsa, base.dsa);
  assert.deepEqual(
    depth.rows.map((r) => r.id).sort(),
    topics.map((t) => t.id).sort(),
  );
  assert.ok(depth.rows.every((r) => r.nextFamilyToValidate && Object.keys(r.practice).length === 16));
  assert.deepEqual(
    audit.summary.reviewCounts,
    Object.fromEntries(grouped(audit.questions, (q) => q.review)),
  );
  const payload = JSON.stringify(audit);
  assert.doesNotMatch(payload, /"(?:expected|answer|options|referenceText|solution|starter|driver)":/);
  console.log("Verified archived inventory, Java, database, Spring, systems and design review overlays, 249 practice rows and 721 DSA URLs.");
}

if (process.argv.includes("--check-projections")) {
  // The JSON retains the historical 49M.3 counts. Exercise current rules separately.
  await import("../tests/assessment-integrity.test.ts");
}
