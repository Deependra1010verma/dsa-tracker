import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems,canonical} from "../src/api/learning/practiceCatalog";
import type {Item} from "../src/api/learning/hub";
import {sqlCases,sqlSteps} from "../src/api/learning/sql";
import {sqlTeaching} from "../src/api/learning/sqlTeaching";
import {sqlFixture} from "../src/api/theory/sqlFixtures";
import {problems} from "../src/api/theory/sqlFeedback";
import {probes} from "../src/api/theory/repairFeedback";
import {flowChecks} from "../src/api/theory/flowFeedback";
import {isStudioRef} from "../src/api/theory/javaPilot";
import {databaseConcepts} from "../src/theory/database/content";

const rows=visibleItems.filter(q=>q.topic.startsWith("db:"));
const before=rows.filter(q=>q.engine!=="sql" && !(q.engine==="transfer" && q.id.endsWith("/repair")));
const identities=before.map(q=>[q.id,q.family,q.topic]).sort();
assert.equal(createHash("sha256").update(JSON.stringify(identities)).digest("hex"),
  "e3b5f66043da85431dd2264ca98b0483d5b4a9d9be99817c79e1fadcfd76cb9d");
const count=(items:Item[])=>({questions:new Set(items.map(q=>q.id)).size,families:new Set(items.map(q=>q.family)).size});
const byType=(items:Item[])=>Object.fromEntries([...new Set(items.map(q=>q.kind))].sort().map(k=>[k,count(items.filter(q=>q.kind===k))]));
const topics=journey.subjects.find(s=>s.id==="db")!.modules.flatMap(m=>m.topics);
assert.equal(topics.length,25);
assert.equal(sqlCases.length,34);
const seen=new Set<string>();
const coverage=topics.map(t=>{
  const id=t.id;
  assert.ok(t.prereqs.every(p=>seen.has(p)),id);
  seen.add(id);
  const lesson=databaseConcepts.find(c=>c.id===id)!;
  const questions=rows.filter(q=>q.topic===id);
  const practice=sqlSteps(id);
  const practical=practice.filter(s=>s.mode==="write").map(s=>{
    const guide=sqlTeaching[s.id],fixture=sqlFixture(s.id);
    const debug=practice.find(d=>d.id===s.id && d.mode==="debug")!;
    assert.ok(guide.bridge && guide.why && guide.fault && guide.repair && problems[s.id].sql);
    assert.equal(canonical.get(s.question)?.execution?.fixtureEdition,s.id);
    assert.equal(canonical.get(debug.question)?.kind,"debugging");
    assert.ok(fixture.tests.every(test=>test.setup && test.name && Array.isArray(test.expected)));
    return {family:s.id,title:s.title,level:canonical.get(s.question)!.level,write:s.question,debug:debug.question,
      seed:s.seed,verified:fixture.tests.map(test=>test.name)};
  });
  const stages=["initial","repair","delayed"].map(stage=>t.edition+"/"+stage);
  assert.ok(isStudioRef(t.edition));
  const prompts=[flowChecks[t.edition].initial,probes[id],flowChecks[t.edition].delayed];
  const gaps:string[]=[];
  if(!lesson.diagram || !lesson.lesson || !lesson.interview || !lesson.pitfall) gaps.push("Teaching and interview");
  if(!practical.length) gaps.push("Verified SQL with changed requirements and debugging");
  if(!stages.every(stage=>canonical.get(stage)?.protected) ||
    new Set(prompts.map(p=>p?.prompt.question)).size!==3) gaps.push("Distinct protected assessment sequence");
  return {id,module:t.module,prerequisites:t.prereqs,difficulty:t.level,...count(questions),byType:byType(questions),
    practical,assessment:stages,revision:["quick",stages[2]],gaps,status:gaps.length?"Partial":"Complete"};
});
const matrix={
  scope:"PostgreSQL 17.12. Complete covers the teaching, SQL, debugging, interview, remediation and delayed-review material. No learner execution or mastery is inferred.",
  counting:"Deduplicated Practice Hub identities. Families can span types. Debugging includes a changed requirement. Only write variants have author-run SQL.",
  before:{topics:25,...count(before),byType:byType(before)},
  after:{topics:coverage.length,...count(rows),byType:byType(rows)},
  verification:{source:"scripts/db-verification/src/test/java/careeros/SqlPracticeTest.java",executable:sqlCases.length,
    fixtures:coverage.flatMap(t=>t.practical).reduce((n,p)=>n+p.verified.length,0),
    sessions:["seat claim","inventory decrement","payment key conflict","deadlock victim"],
    measuredPlan:"10,000 synthetic products. Sequential scan before, bitmap heap scan after partial index. 667 estimated and actual matches in each run. Access paths depend on environment."},
  limitations:["49L must isolate and execute learner SQL. Saved SQL and debugging answers are ungraded.",
    "Replica routing by event ID is illustrative. Physical replay is tested separately by RecoveryLessonTest.",
    "Connection pool sizing and cross-shard routing are scenarios. Live application adapter and load tests remain with 49H.2 and 49L."],
  topics:coverage
};
const file="docs/sql-dbms-coverage.json";
const json=JSON.stringify(matrix,null,2)+"\n";
if(process.argv.includes("--check")) assert.equal(readFileSync(file,"utf8"),json);
else writeFileSync(file,json);
console.log("DBMS",count(rows),coverage.filter(t=>!t.gaps.length).length,"material pathways",matrix.verification.fixtures,"fixtures");
