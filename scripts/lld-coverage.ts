import { hasRecovery } from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems} from "../src/api/learning/practiceCatalog";
import {designTopics} from "../src/api/learning/designTrace";
import {probes} from "../src/api/theory/repairFeedback";
import {patterns} from "../src/api/learning/patterns";
import {patternTeaching} from "../src/theory/design/patternTeaching";
import {lldTeaching} from "../src/theory/design/lldTeaching";
import {patternExample} from "../src/api/theory/patternFeedback";
import {machineIndex} from "../src/api/career/machineIndex";
import {machineBriefs,machineFiles} from "../src/api/career/machineCases";
import {designPilots,followUps,delayedDesign} from "../src/api/execution/contract";
import {machineRuntime} from "../src/api/career/machineContract";

const items=visibleItems.filter(q=>q.topic.startsWith("lld:"));
const old=items.filter(q=>q.engine!=="pattern" && !/\/(repair|reassessment|retention)$/.test(q.id) && !(q.engine==="external" && machineBriefs[q.topic]));
const count=(rows:typeof items)=>({questions:rows.length,families:new Set(rows.map(q=>q.family)).size});
const before=count(old),after=count(items);
assert.deepEqual(before,{questions:67,families:46});
assert.deepEqual(after,{questions:189,families:85});
const topics=[...journey.topics.values()].filter(t=>t.subject==="lld").map(t=>{
 const rows=items.filter(q=>q.topic===t.id);
 const remediation=t.edition+"/repair";
 assert.ok(lldTeaching[t.id]?.hi && probes[t.id] && rows.some(q=>q.id===remediation));
 return {id:t.id,title:t.title,level:t.level,prerequisites:t.prereqs,
  freshRecovery:hasRecovery(t.edition),required:t.steps.filter(s=>s.criterion!=="optional").map(s=>s.id),remediation,javaTrace:designTopics.includes(t.id),
  families:[...new Set(rows.map(q=>q.family))]};
});
assert.equal(topics.length,20);
const patternCases=patterns.map(({id,title,group,topic})=>{
 const e=patternExample(id);
 assert.ok(e.fault && e.repair && /assert |throw new AssertionError/.test(e.java) && patternTeaching[id]?.hi);
 assert.equal(items.filter(q=>q.family===id).length,2);
 return {id,title,group,topic,exercises:["write","debug"],reference:"Runnable reference demonstration after submission. Both prompts share one guided contract."};
});
const machines=machineIndex.map(({key,title,minutes})=>{
 const q=items.find(i=>i.id==="external/v1/"+key)!;
 const b=machineBriefs[key];
 if(!b)return {key,title,minutes,family:q.family,reference:key==="lld:requirements"?
 "Field kit Java slice and separate KitApiTest in 49H.5":"Equipment holds Java project and preserved seat exercise"};
 const checks=machineFiles(key)["Checks.java"];
 assert.ok(b.reference.includes(checks) && b.discussion && b.change && checks.includes("assert "));
 return {key,title,minutes,family:q.family,acceptance:b.acceptance[1],coordinatedRace:checks.includes("race("),reference:"Solution.java + Checks.java after both reports and finish"};
});
assert.equal(machines.length,18);
const execution=items.map(q=>{
 const canonical=q.id.replace(/\/debug$/,"/write");
 const adapter=designPilots.find(p=>p[2]===canonical)?.[0];
 return {id:q.id,topic:q.topic,aliases:q.aliases??[],adapter,classification:adapter?(q.engine==="external"?"independent machine-coding assessment":q.id.endsWith("/debug")?"executable debugging/refactoring":"executable learner implementation"):q.engine==="transfer"?"unsupported for execution":"subjective design review",reason:adapter?undefined:"Existing reasoning, interview or assessment prompt has no source contract."};
});
assert.equal(execution.filter(x=>x.adapter).length,64);
assert.ok(machines.every(x=>execution.some(y=>y.id==="external/v1/"+x.key&&y.adapter)));
const data={execution,additional:designPilots.slice(-4),changed:followUps,delayed:delayedDesign,
 distinct:{patterns:23,interviewProjects:18,additional:4,legacySeats:1,changes:22,delayed:2},
 before,after,previousExternalRounds:2,topics,patterns:patternCases,machines,
 byKind:Object.fromEntries([...new Set(items.map(i=>i.kind))].sort().map(kind=>[kind,count(items.filter(i=>i.kind===kind))])),
 java21:{authorOnly:false,verifier:"scripts/verify-lld.ts",patternDemos:patternCases.length,newCaseSuites:Object.keys(machineBriefs).length,
 reused:"scripts/verify-design.ts · parking and payment fixtures",authorHarness:machineRuntime},
 gaps:["Field kit Java behavior is in memory. PostgreSQL, restart durability and Spring execution remain mandatory in 49L.",
 "Design defense and run reports are ungraded. A changed task is not proof of retention.",
 "Traces model two local Java workflows. No general UML editor, distributed race proof or production load tests."]};
const file="docs/lld-coverage.json",json=JSON.stringify(data,null,2)+"\n";
if(process.argv.includes("--check"))assert.ok(readFileSync(file,"utf8")===json,"Regenerate "+file);
else writeFileSync(file,json);
console.log("LLD questions and families",before,after);
