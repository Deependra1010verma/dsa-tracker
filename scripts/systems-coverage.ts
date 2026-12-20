import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems} from "../src/api/learning/practiceCatalog";
import type {Item} from "../src/api/learning/hub";
import {systemsCases} from "../src/api/learning/systemsCases";
import {simulations,modelFor} from "../src/api/learning/simulation";
import {systemsConcepts} from "../src/theory/systems/content";
import {hinglish} from "../src/theory/systems/hinglish";
import {systemsFeedback} from "../src/api/theory/systemsFeedback";
import {probes} from "../src/api/theory/repairFeedback";

const count=(items:Item[])=>items.length+"/"+new Set(items.map(q=>q.family)).size;
const kinds=["interview","prediction","coding","application","engineering","debugging","assessment","revision"];
const numerical=new Set("processes threads scheduling context io vm paging faults memory-mapping containers observability layers dns dns-cache cidr tcp tcp-loss http-cache load-balancing websocket timeouts net-interview".split(" "));
// Only count tasks with an explicit calculation or count in the written brief.
const rows=["# Systems coverage · 49I.1","",
  "Cells show questions / distinct canonical families. The original 20 objectives per subject retain their IDs and prerequisites. No objectives were added. A written task and its changed incident share a family. Initial, fresh and delayed assessments share another. Family counts across columns overlap.","",
  "| Subject | Before | After | "+kinds.join(" | ")+" |","| --- | --- | --- |"+kinds.map(()=>" --- |").join("")];
const details=["","Each row adds one written problem, one diagnostic variant and one fresh independent check to the existing interview and initial/delayed checks. Numerical indicates a worked count or calculation. Implementation includes pseudocode and design tasks. Written work is ungraded.","",
  "| Objective | Written problem | Simulation model |","| --- | --- | --- |"];
for(const subject of ["os","net"]){
  const items=visibleItems.filter(q=>q.topic.startsWith(subject+":"));
  const before=items.filter(q=>q.engine!=="systems" && !(q.engine==="transfer"&&q.id.endsWith("/repair")));
  assert.equal(count(before),subject==="os"?"66/46":"81/58");
  assert.equal(items.length-before.length,60);
  rows.push("| "+[subject,count(before),count(items),...kinds.map(k=>count(items.filter(q=>q.kind===k)))].join(" | ")+" |");
  const topics=[...journey.topics.values()].filter(t=>t.subject===subject);
  assert.equal(topics.length,20);
  for(const t of topics){
    const task=systemsCases.find(q=>q.topic===t.id)!;
    const lesson=systemsConcepts.find(c=>c.id===t.id)!;
    assert.ok(lesson.prompt && lesson.sources.every(Boolean) && lesson.pitfall && hinglish[t.id] && probes[t.id]);
    assert.ok(systemsFeedback[task.id]?.repair && systemsFeedback[task.id]?.answer);
    for(const key of [t.id,t.edition+"/initial",t.edition+"/delayed",t.edition+"/repair",task.id+"/write",task.id+"/debug"])
      assert.ok(items.some(q=>q.id===key && q.topic===t.id),key);
    details.push("| "+[t.id,task.title+(numerical.has(task.seed)?" · numerical":"")+(task.type==="coding"?" · implementation":""),modelFor(t.id)?.split(":")[1]??"—"].join(" | ")+" |");
  }
}
const models=Object.keys(simulations).filter(id=>/^(os|net):/.test(id)&&modelFor(id)===id);
rows.push(...details,"",models.length+" deterministic models with "+models.reduce((n,id)=>n+simulations[id].length,0)+" scenario or policy choices. The [model tests](../tests/systems-practice.test.ts) replay every frame and check worked examples. The [loopback fixture](../tests/systems-loopback.mjs) exercises real local HTTP, one-socket queuing, refusal and 502/503/504 responses with injected lookup failure. The remaining failure evidence is synthetic or linked from [backend verification](learning-requirements.md#49h4-verification). Real OS pressure, external DNS, packet loss, TLS and QUIC are not induced. The seven-day check uses simulated time during verification.","");
const output=rows.join("\n"),path="docs/systems-coverage.md";
if(process.argv.includes("--check")) assert.equal(readFileSync(path,"utf8"),output);
else writeFileSync(path,output);
console.log("Verified 40 systems objectives and 267 Practice Hub entries");
