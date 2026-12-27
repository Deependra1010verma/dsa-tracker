import { hasRecovery, assessedSkill, caseVersion } from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems,canonical} from "../src/api/learning/practiceCatalog";
import type {Item} from "../src/api/learning/hub";
import {springCases,sqlSteps} from "../src/api/learning/sql";
import {springTeaching} from "../src/api/learning/springTeaching";
import {springPractice,excerpts} from "../src/api/theory/springPractice";
import {probes} from "../src/api/theory/repairFeedback";
import {flowChecks} from "../src/api/theory/flowFeedback";
import {isStudioRef} from "../src/api/theory/javaPilot";
import {springConcepts} from "../src/theory/spring/content";

const rows=visibleItems.filter(q=>q.topic.startsWith("spring:"));
const legacy=rows.filter(q=>!q.id.startsWith("spring-receipt@1/") && !/\/(?:reassessment|retention)$/.test(q.id));
const original=legacy.filter(q=>q.engine!=="spring" && !(q.engine==="transfer" && q.id.endsWith("/repair")));
const identities=original.map(q=>[q.id,q.family,q.topic]).sort();
assert.equal(createHash("sha256").update(JSON.stringify(identities)).digest("hex"),
  "acd0bc347f0154bcbf725df7a083b35d2fb22bb00d6fa927a7449015cb88eda1");
const before=legacy.filter(q=>!q.family.startsWith("boot35-ops-"));
assert.equal(createHash("sha256").update(JSON.stringify(before.map(q=>[q.id,q.family,q.topic]).sort())).digest("hex"),
  "1908d78dbe3c4edb928a3acec4de0162bd6df232d3e74439d672fe1c519c18b4");
const count=(items:Item[])=>({questions:new Set(items.map(q=>q.id)).size,families:new Set(items.map(q=>q.family)).size});
const byType=(items:Item[])=>Object.fromEntries([...new Set(items.map(q=>q.kind))].sort().map(k=>[k,count(items.filter(q=>q.kind===k))]));
const topics=journey.subjects.find(s=>s.id==="spring")!.modules.flatMap(m=>m.topics);
assert.equal(topics.length,30);
assert.equal(springCases.length,53);
const source="scripts/spring-verification/src/test/java/careeros/";
const compact=(s:string)=>s.trim().replace(/\s+/g," ");
for(const {file,code} of Object.values(excerpts)){
  assert.ok(compact(readFileSync(source+file,"utf8")).includes(compact(code)),file);
}
const measured:Record<string,string>={
  boot:"OrderFixtureTest.beanWiringLifecycleScopesMigrationAndExactVersions",
  di:"ReceiptApiTest.missingDependency",beans:"OrderFixtureTest.beanWiringLifecycleScopesMigrationAndExactVersions",
  mvc:"ReceiptApiTest.contract",validation:"OrderMvcSliceTest.rejectReceipt",errors:"ReceiptApiTest.contract",
  service:"ReceiptApiTest.rollbackAndCapacity",transactions:"ReceiptApiTest.deferredFailure",
  propagation:"OrderFixtureTest.transactionalResultsMatchLearnerFixture",
  repositories:"ReceiptApiTest.staleWrite",pagination:"ReceiptApiTest.contract",
  "security-boundary":"ReceiptApiTest.contract","security-filters":"OrderFixtureTest.requestAndSecurityCasesMatchLearnerFixture",
  testing:"OrderMvcSliceTest.conversionAndValidationRejectBeforeTheService","integration-tests":"ReceiptApiTest.race",
  idempotency:"ReceiptApiTest.race","security-testing":"OrderFixtureTest.ownedResourceValidationAndKeyScope",
  "spring-interview":"ReceiptApiTest.contract"
};
const advanced:Record<string,string>={
  "security-boundary":"Principal and tenant policy, roles and object authorization",
  "security-filters":"Chain ordering, token and session lifecycles, expiry and denial",
  cors:"Credentialed browser and preflight tests",csrf:"Ambient credentials and CSRF denial tests",
  "security-testing":"Identity, action and ownership regression matrix",
  actuator:"Restricted probes and dependency outage drills",metrics:"Trace correlation, redaction, query and latency budgets",
  async:"Executor saturation, context propagation and backpressure",events:"Durable outbox relay, duplicate delivery and recovery",
  cache:"Tenant-safe keys, expiry and invalidation races including shared L2",
  resilience:"Timeouts, bounded retries, circuit breaking and overload",deployment:"Compatible migrations, readiness and graceful drain",
  "spring-interview":"Integrated secured, cached and observable receipt service with messaging and failure drills"
};
const additional:Record<string,string[]>={
  autoconfig:["TheorySpringTest.backoff"],
  configuration:["TheorySpringTest.cliWinsAndReadinessFollowsRunner","TheorySpringTest.invalidLimit"],
  profiles:["RolloutTest.profiles"],
  "security-boundary":["OperationsTest.bearerAccess"],"security-filters":["OperationsTest.bearerAccess"],
  cors:["OperationsTest.browserPolicy"],csrf:["OperationsTest.browserPolicy","OperationsTest.sessionEnds"],
  "security-testing":["OperationsTest.bearerAccess","OperationsTest.browserPolicy"],
  actuator:["OperationsTest.probes"],metrics:["OperationsTest.telemetry","OperationsTest.downstream","ReceiptApiTest.rollbackAndCapacity"],
  async:["OperationsTest.saturation"],events:["OperationsTest.relay"],
  cache:["TheorySpringTest.lateFillAndExceptionalCompletion","OperationsTest.versionAndCache","OperationsTest.rolledBackReview","OperationsTest.competingEdits","RedisReceiptTest.invalidation"],
  resilience:["OperationsTest.downstream"],deployment:["RolloutTest.drain"],
  "spring-interview":["OperationsTest.relay","RolloutTest.drain","OperationsTest.competingEdits"]
};
const limits:Record<string,string>={
  "security-boundary":"Local OIDC sign-in is a separate reference. Hosted identity and distributed revocation remain open.",
  "security-filters":"Locally issued JWTs with an ephemeral key and in-process denylist.",
  cors:"MockMvc OPTIONS and response headers. No cross-origin browser automation.",
  csrf:"Server-side session and token tests using MockMvc helpers.",
  cache:"In-process synchronized writes and Caffeine-backed L2. Two clients share a disposable Redis server with commit, rollback, miss, expiry and restart checks. No multi-node cache coherence.",
  async:"Future cancellation cannot establish termination of an external side effect.",
  events:"Single Kafka broker with manual partition assignment. No rebalance or failover test. Notification is a database row, no email sent.",
  metrics:"Real timers, pool gauge and trace headers. Percentile workload is illustrative. No external collector.",
  actuator:"Application availability changed directly. No orchestrator.",
  service:"Saga compensation is a design exercise.",
  resilience:"Controlled HTTP server and local policies. No fleet rate limiter or end-to-end SLA test.",
  deployment:"Same binary restarted on expanded schema. No container rollout.",
  "spring-interview":"Connected reference tests exercise boundaries separately, without live third parties."
};
const checks=new Set<string>();
const coverage=topics.map(t=>{
  const id=t.id,slug=id.slice(7);
  const lesson=springConcepts.find(c=>c.id===id)!;
  const questions=rows.filter(q=>q.topic===id);
  const practice=sqlSteps(id);
  const exercises=practice.filter(s=>s.mode==="write").map(s=>{
    const guide=springTeaching[s.id],task=springPractice[s.id];
    const debug=practice.find(d=>d.id===s.id && d.mode==="debug")!;
    assert.ok(guide.bridge && guide.why && guide.fault && guide.repair && task.request && task.answer);
    assert.equal(canonical.get(s.question)?.kind,"coding");
    assert.equal(canonical.get(debug.question)?.kind,"debugging");
    for(const prompt of [task.request,guide.fault]){assert.ok(!checks.has(prompt));checks.add(prompt);}
    return {family:s.id,title:s.title,level:canonical.get(s.question)!.level,measurement:task.measurement,write:s.question,debug:debug.question,excerpt:excerpts[s.id]?.file};
  });
  assert.ok(exercises.length && lesson.diagram && lesson.explanation && lesson.example && lesson.mistake && lesson.interview);
  const stages=["initial","repair","delayed"].map(stage=>t.edition+"/"+stage);
  assert.ok(isStudioRef(t.edition));
  const prompts=[flowChecks[t.edition].initial,probes[id],flowChecks[t.edition].delayed];
  assert.ok(stages.every(stage=>canonical.get(stage)?.protected));
  assert.equal(new Set(prompts.map(p=>p.prompt.question)).size,3);
  const verification=[...(measured[slug]?[measured[slug]]:[]),...(additional[slug]??[])];
  assert.ok(verification.length,id);
  for(const ref of verification){
    const [file,method]=ref.split(".");
    assert.ok(readFileSync(source+file+".java","utf8").includes("void "+method+"("));
  }
  return {id,title:t.title,module:t.module,prerequisites:t.prereqs,difficulty:t.level,
    material:{diagram:lesson.diagram.labels,workedExample:lesson.example,interview:lesson.interview,hinglishAndFollowUps:exercises.map(e=>e.family)},
    ...count(questions),byType:byType(questions),families:[...new Set(questions.map(q=>q.family))].sort(),
    exercises,assessment:stages,freshRecovery:hasRecovery(t.edition),
    repairAligned:!!assessedSkill(t.edition,"repair",caseVersion(t.edition,"repair")),
    delayedAligned:!!assessedSkill(t.edition,"delayed",caseVersion(t.edition,"delayed")),verification,advancedScope:advanced[slug],incident:t.steps.some(s=>s.id==="incident"),
    gaps:limits[slug]?[limits[slug]]:[]};
});
import {bootPilots,foundations,bootChains,repairs,operationsChains,security,streams,monitoring} from "../src/api/boot/catalog";
import {programs,labs} from "../src/api/boot/cases";
import {gradingEdition,validSource} from "../src/api/execution/contract";
const contracts=bootPilots.map(([id,topic,question,title])=>{
 const task=programs.get(id)!,lab=labs.get(id.slice(4))!;
 assert.ok(canonical.has(question)&&validSource(task.starter)&&validSource({...task.starter,files:task.reference}),id);
 const chain=bootChains.find(c=>c.some(key=>key===id));
 return {id,topic,question,title,edition:gradingEdition(id),offsetObserved:lab.steps(false).some(s=>s.offset!==undefined),stage:id==="web-checkout"?"guided checkout":id.startsWith("bug-")?"guided repair":chain?.[2]===id?"seven-day retention":chain?.[1]===id?"independent change":"implementation",
 datasets:2,publicRequests:lab.steps(false).length,privateRequests:lab.steps(true).length,readBudget:lab.steps(false).some(s=>s.max),rollbackCheck:lab.steps(false).some(s=>s.rollback)};
});
const future=springCases.filter(t=>!foundations.includes(t.seed)).map(t=>{
 const topic=coverage.find(v=>v.id===t.topic)!;
 const change=operationsChains.find(c=>c[0]==="web-"+t.seed);
 const lab=labs.get(t.seed)!;
 const limit:Record<string,string>={
 "security-boundary":"Two classroom users, no external identity provider", "security-filters":"Matching chain only", "security-testing":"Method authorization and HTTP denials, test quality ungraded",identity:"Single server session and logout",jwt:"Local issuer and expiry, no remote key rotation or revocation",
 cors:"Fixed origins",preflight:"Synthetic browser headers",csrf:"Synthetic session writes",desk:"One browser session",owner:"Local map, no distributed coherence",handoff:"Authorized outbox enqueue and replay only",
 cache:"Spring cache and hot SQL budget, no fleet coherence",redis:"Redis value and TTL, no Hibernate L2 hit proof",edits:"Two database waiters and one revision",
 events:"Publication and repeat, no broker crash",kafka:"Duplicate offsets and durable effect, restart window open",poison:"Single invalid record, no retry tiers",
 async:"Reported executor admissions",queue:"Reported queue capacity",pool:"Reported checkout count",client:"Real delayed HTTP response",resilience:"HTTP call count, exact backoff ungraded",saga:"Simulated rejection, real refund and replay",
 metrics:"Reported counter with measured query budget",latency:"Synthetic latency inputs",actuator:"Application readiness API, no management endpoint inspection",health:"Local probe and admission",deployment:"Application drain switch only",drain:"Synthetic client IDs, no mixed-version rollout"
 };
 assert.ok(limit[t.seed]&&lab&&topic);
 return {family:t.id,topic:t.topic,title:t.title,batch:"49L.2.3",brief:t.id+"/write",investigation:t.id+"/debug",prerequisites:topic.prerequisites,referenceTests:topic.verification,implementation:"web-"+t.seed,repair:"bug-"+t.seed,scope:lab.rule,observations:security.includes(t.seed)?"Synthetic identity and real HTTP decisions":streams.includes(t.seed)?"Single Kafka broker and committed rows":t.seed==="redis"?"Redis value, TTL and SQL":monitoring.includes(t.seed)?"Actuator or Micrometer application responses":["client","resilience"].includes(t.seed)?"Isolated HTTP dependency call counts":"HTTP and PostgreSQL",limit:limit[t.seed],independent:change?.slice(1)??"No separate executable assessment for this family"};
});
const questions=rows.map(q=>{
 const linked=contracts.filter(c=>c.question===q.id);
 const deferred=future.find(t=>t.brief===q.id||t.investigation===q.id);
 const category=linked.length?linked[0].stage:deferred?"49L.2.3 "+(q.kind==="debugging"?"incident investigation":"implementation brief"):q.kind==="assessment"?"protected assessment":q.kind==="interview"?"interview reasoning":q.kind==="engineering"?"engineering scenario":q.kind==="coding"?"written coding":"written "+q.kind;
 return {id:q.id,topic:q.topic,kind:q.kind,category,related:q.id==="external/v1/spring:idempotency"?"web-idempotency":undefined,contracts:linked.map(c=>c.id)};
});
assert.equal(questions.length,309);
assert.equal(contracts.length,129);
assert.equal(new Set(contracts.map(c=>c.id)).size,programs.size);
assert.equal(future.length,29);
assert.equal(questions.filter(q=>q.contracts.length).length,108);
const executionFile="docs/spring-execution-coverage.json";
assert.equal(new Set(contracts.map(c=>c.topic)).size,30);
const execution={before:124,after:contracts.length,distinctFoundationPairs:foundations.length,additionalRepairs:repairs.length,
 counting:"Paired submissions share behavior. Topic and question IDs link related practical variants. Original written briefs remain separate.",
 objectives:coverage.map(t=>({id:t.id,prerequisites:t.prerequisites,demonstrations:t.verification,incident:t.incident,contracts:contracts.filter(c=>c.topic===t.id).map(c=>c.id),advanced:future.filter(f=>f.topic===t.id).map(f=>f.family)})),
 integrated:{
   sequence:["web-checkout","web-backorder","web-return-stock"],
   observed:["HTTP and readiness","PostgreSQL statements and rows","Redis value and TTL","Kafka records and committed notification offset"],
   simulated:["payment rejection","interruption at publish and acknowledgement boundaries"],
   referenceOnly:["local OIDC provider","retained single-broker restart","two Redis clients","Hibernate L2 hit statistics"],
   pending:["hosted identity","partition failover","fleet coherence and throttling","mixed-version rollout"]
 },
 questions,contracts,chains:bootChains,advanced:future};
const serialized=JSON.stringify(execution,null,2)+"\n";
if(process.argv.includes("--check"))assert.equal(readFileSync(executionFile,"utf8"),serialized);else writeFileSync(executionFile,serialized);
const matrix={
  learnerExecution:{contracts:contracts.length,objectives:new Set(contracts.map(c=>c.topic)).size,inventory:executionFile},
  scope:"Spring Boot 3.5.8, Framework 6.2.14, Security 6.5.7, Hibernate 6.6.36.Final, Java 21, PostgreSQL 17.12, Redis 6.2.6 and Kafka 3.9.1. Runtime evidence concerns reference fixtures only.",
  counting:"Canonical Practice Hub questions. Implementation includes design and test briefs. Comparison and diagnosis are ungraded. Protected checks remain server-side.",
  evidenceRule:"A topic counts once when a named reference test exercises a relevant behavior. This does not certify every scenario, the learner, or a production deployment.",
  original:{topics:30,...count(original),byType:byType(original)},
  before:{topics:30,runtimeTopics:Object.keys(measured).length,...count(before),byType:byType(before)},
  after:{topics:coverage.length,runtimeTopics:coverage.filter(t=>t.verification.length).length,...count(rows),byType:byType(rows)},
  modules:journey.subjects.find(s=>s.id==="spring")!.modules.map(m=>{
    const ids=new Set(m.topics.map(t=>t.id));
    return {id:m.id,before:count(before.filter(q=>ids.has(q.topic))),after:count(rows.filter(q=>ids.has(q.topic)))};
  }),
  source,verifiedExcerpts:Object.keys(excerpts).length,
  limits:["One runtime check per objective does not cover every variation. See topic gaps.","Standalone learner execution covers selected API behaviors. See backend-closure.md for remaining execution and reference gaps."],
  topics:coverage
};
const file="docs/spring-coverage.json";
const json=JSON.stringify(matrix,null,2)+"\n";
if(process.argv.includes("--check")) assert.equal(readFileSync(file,"utf8"),json);
else writeFileSync(file,json);
console.log("Spring",count(rows),coverage.length,"topics",springCases.length,"practical families");
