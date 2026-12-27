import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems,canonical} from "../src/api/learning/practiceCatalog";
import type {Item} from "../src/api/learning/hub";
import {ormCases,sqlSteps} from "../src/api/learning/sql";
import {sqlTeaching} from "../src/api/learning/sqlTeaching";
import {productionChecks} from "../src/api/theory/productionFeedback";
import {ormExamples} from "../src/api/theory/ormFeedback";
import {probes} from "../src/api/theory/repairFeedback";
import {flowChecks} from "../src/api/theory/flowFeedback";
import { hasRecovery, caseVersion, assessedSkill } from "../src/api/theory/assessmentPolicy";
import {isStudioRef} from "../src/api/theory/javaPilot";
import {databaseConcepts} from "../src/theory/database/content";

const rows=visibleItems.filter(q=>q.topic.startsWith("hibernate:"));
const before=rows.filter(q=>q.engine!=="orm" && q.topic!=="hibernate:pool" && !(q.engine==="transfer" && /(?:repair|reassessment|retention)$/.test(q.id)));
const identities=before.map(q=>[q.id,q.family,q.topic]).sort();
assert.equal(createHash("sha256").update(JSON.stringify(identities)).digest("hex"),
  "e92e3dd36213188b16e592138328b5439f980c0c7b9b40cd92226f85305c64cb");
const count=(items:Item[])=>({questions:new Set(items.map(q=>q.id)).size,families:new Set(items.map(q=>q.family)).size});
const byType=(items:Item[])=>Object.fromEntries([...new Set(items.map(q=>q.kind))].sort().map(k=>[k,count(items.filter(q=>q.kind===k))]));
const topics=journey.subjects.find(s=>s.id==="hibernate")!.modules.flatMap(m=>m.topics);
assert.equal(topics.length,16);
assert.equal(ormCases.length,18);
const seen=new Set<string>();
const source="scripts/db-verification/src/test/java/careeros/ReceiptPersistenceTest.java";
const excerpts=new Map(Array.from(readFileSync(source,"utf8").matchAll(/^ *\/\/ example ([\w-]+)\n([\s\S]*?)^ *\/\/ end/gm),m=>[m[1],m[2].trim().replace(/\s+/g," ")]));
assert.equal(excerpts.size,ormCases.length);
const coverage=topics.map(t=>{
  const id=t.id;
  assert.ok(t.prereqs.every(p=>seen.has(p)||p.startsWith("db:")),id);
  seen.add(id);
  const lesson=databaseConcepts.find(c=>c.id===id)!;
  const questions=rows.filter(q=>q.topic===id);
  const practice=sqlSteps(id);
  const practical=practice.filter(s=>s.mode==="write").map(s=>{
    const guide=sqlTeaching[s.id],fixture=ormExamples[s.id];
    const debug=practice.find(d=>d.id===s.id && d.mode==="debug")!;
    assert.ok(guide.bridge && guide.why && guide.fault && guide.repair && fixture.source && fixture.result);
    assert.equal(canonical.get(s.question)?.execution?.fixtureEdition,s.id);
    assert.equal(canonical.get(debug.question)?.kind,"debugging");
    assert.ok(fixture.source.replace(/\s+/g," ").startsWith(excerpts.get(s.seed)!),s.id);
    return {family:s.id,title:s.title,level:canonical.get(s.question)!.level,write:s.question,debug:debug.question,
      seed:s.seed,verified:fixture.result,generatedSQL:!!fixture.sql};
  });
  const stages=["initial","repair","delayed"].map(stage=>t.edition+"/"+stage);
  const checks=isStudioRef(t.edition)?flowChecks[t.edition]:productionChecks["orm.pool@1"];
  const prompts=[checks.initial,probes[id],checks.delayed];
  const gaps:string[]=[];
  if(!lesson.diagram || !lesson.lesson || !lesson.interview || !lesson.pitfall) gaps.push("Teaching and interview");
  if(!practical.length) gaps.push("Verified Hibernate with changed requirements and debugging");
  if(!stages.every(stage=>canonical.get(stage)?.protected) ||
    new Set(prompts.map(p=>p?.prompt.question)).size!==3) gaps.push("Distinct protected assessment sequence");
  assert.deepEqual(gaps,[],id);
  return {id,title:lesson.name,material:{diagram:lesson.diagram.labels,lesson:lesson.lesson,pitfall:lesson.pitfall,interview:lesson.interview},module:t.module,prerequisites:t.prereqs,difficulty:t.level,...count(questions),byType:byType(questions),
    practical,assessment:stages,
    freshRecovery:hasRecovery(t.edition),
    alignedRepair:!!assessedSkill(t.edition,"repair",caseVersion(t.edition,"repair")),
    alignedDelayed:!!assessedSkill(t.edition,"delayed",caseVersion(t.edition,"delayed")),
    revision:["quick",stages[2]],gaps,status:gaps.length?"Partial":"Complete"};
});
import {ormPilots,chains} from "../src/api/persistence/catalog";
import {programs,cases} from "../src/api/persistence/cases";
import { gradingEdition, validSource } from "../src/api/execution/contract";
const assignments=ormPilots.filter(([,topic])=>topic.startsWith("hibernate:")).map(([id,topic,question,title])=>{
 const lab=cases.get(id.slice(4))!,task=programs.get(id)!;
 assert.ok(validSource(task.starter)&&validSource({...task.starter,files:task.reference}),id);
 assert.ok(task.checks.length>=2&&canonical.has(question)&&seen.has(topic),id);
 const family=chains.find(c=>c.some(x=>x===id));
 return {id,title,topic,question,edition:gradingEdition(id),stage:id.startsWith("fix-")?"guided repair":family?.[2]===id?"seven-day":family?.[1]===id?"transfer":"implementation",datasets:task.checks.length,readRange:lab.reads,requiredStatement:lab.writes,rollback:lab.rollback,prerequisites:topics.find(t=>t.id===topic)!.prereqs};
});
const questions=rows.map(q=>({id:q.id,topic:q.topic,kind:q.kind,category:({assessment:"protected concept check",engineering:"engineering reasoning",interview:"interview reasoning",coding:"executable implementation",debugging:"paired executable repair"} as Record<string,string>)[q.kind],contracts:assignments.filter(a=>a.question===q.id).map(a=>a.id)}));
assert.equal(questions.length,136);
assert.equal(questions.filter(q=>q.contracts.length).length,36);
assert.equal(new Set(assignments.map(a=>a.id)).size,47);
assert.equal(programs.size,50);
const executionFile="docs/hibernate-execution-coverage.json";
const report=JSON.stringify({crossLayer:{matrix:"spring-execution-coverage.json",contention:["web-edits","web-allocation","web-payment"],evidence:"Two HTTP requests and PostgreSQL lock waits. The Spring JDBC variants do not establish Hibernate proxy or entity lifecycle behavior.",learner:"PostgreSQL query, transaction and row outcomes with sampled session peaks. Samples cannot establish lease timing.",
 referenceOnly:{ReceiptPersistenceTest:["callbackBoundaries","lifecycle","deferredCommit","boundedImport","reading","batching","capacity"],OperationsTest:["versionAndCache","crossInstanceCache"]},
 pending:["Direct observation of learner JVM callbacks, retained heap, JDBC batch calls and cache statistics","Multi-node coherence"]},before:0,after:assignments.length,objectives:coverage.length,authorDemonstrations:excerpts.size,chains:chains.filter(([id])=>id!=="orm-jdbc"),questions,assignments},null,2)+"\n";
if(process.argv.includes("--check"))assert.equal(readFileSync(executionFile,"utf8"),report);
else writeFileSync(executionFile,report);
const matrix={
  execution:{contracts:assignments.length,detail:executionFile},
  scope:"Hibernate 6.6.15.Final, Jakarta Persistence 3.1, HikariCP 6.3.3 and PostgreSQL 17.12. Status covers material only.",
  counting:"Unique Practice Hub identities. Each practical family has a fixture, executable implementation and paired repair. Free-text answers remain self-reported.",
  before:{topics:15,...count(before),byType:byType(before)},
  after:{topics:coverage.length,...count(rows),byType:byType(rows)},
  verification:{source,excerpts:excerpts.size,additional:"DatabaseFixturesTest covers Purchase association failures, N+1, pessimistic locks and identifier strategies."},
  limitations:["Single JVM JCache exercise only. No distributed coherence evidence.","HTTP execution remains for 49L.2.2. Pool saturation measures bounded checkout only.","State and SQL checks cannot certify internal design or prove scheduling."],
  topics:coverage
};
const file="docs/hibernate-coverage.json";
const json=JSON.stringify(matrix,null,2)+"\n";
if(process.argv.includes("--check")) assert.equal(readFileSync(file,"utf8"),json);
else writeFileSync(file,json);
console.log("Hibernate",count(rows),coverage.length,"topics",excerpts.size,"excerpts");
