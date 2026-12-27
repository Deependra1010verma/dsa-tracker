import { advancedJavaPilots, practicalTracks } from "../src/api/learning/advancedJavaPractice";
import { foundationSteps, foundationPilots, type FoundationTopic } from "../src/api/learning/javaFoundations";
import { hasRecovery } from "../src/api/theory/assessmentPolicy";
import {pilots} from "../src/api/execution/contract";
import {createHash} from "node:crypto";
import {productionFor} from "../src/api/theory/javaPilot";
import assert from "node:assert/strict";
import {writeFileSync,readFileSync} from "node:fs";
import {journey} from "../src/api/learning/catalog";
import {visibleItems,canonical} from "../src/api/learning/practiceCatalog";
import {javaTopics} from "../src/api/knowledge/catalog";
import {probes} from "../src/api/theory/repairFeedback";
import {focus} from "../src/api/learning/javaScope";
import {javaConcepts} from "../src/theory/java/pathContent";
import {work,workIds} from "../src/api/learning/javaWork";
import {lessons} from "../src/api/learning/lessons";
import {learningReferences} from "../src/api/learning/identity";
import {keyTasks} from "../src/api/learning/keyLab";

function inventoryHas(ref:string,id:string,topic:string) {
  return canonical.get(ref+"/"+id+"/0")?.topic===topic;
}
const unique=(values:string[])=>new Set(values).size;
const rows=journey.subjects.filter(s=>["java","oop"].includes(s.id)).flatMap(s=>s.modules);
const baseline:Record<string,[number,number]>={"java/values": [54, 28], "java/strings": [28, 14], "java/collections": [238, 141], "java/runtime": [135, 75], "oop/objects": [43, 21], "oop/contracts": [8, 4], "oop/design": [99, 47], "java/production": [0, 0]};
const fixtures:Record<string,string[]>=JSON.parse(readFileSync("scripts/java-work-tests.json","utf8"));
const modules=rows.map(m=>{
  const items=visibleItems.filter(q=>journey.topics.get(q.topic)?.module===m.id);
  return {module:m.id,before:baseline[m.id],now:[items.length,unique(items.map(q=>q.family))]};
});
const topics=rows.flatMap(m=>m.topics).map(t=>{
  const c=javaConcepts.find(c=>c.id===t.id)!;
  const questions=visibleItems.filter(q=>q.topic===t.id);
  const families:Record<string,number>={};
  for(const q of questions) {
    const k=q.kind+"/"+q.level;
    families[k]??=unique(questions.filter(i=>i.kind===q.kind && i.level===q.level).map(i=>i.family));
  }
  const groups=work.filter(w=>w.topic===t.id);
  const group=groups[0];
  const hash=t.id==="java:equality";
  const independent=canonical.has(t.edition+"/initial");
  const delayed=canonical.has(t.edition+"/delayed");
  const practical=questions.filter(q=>["coding","engineering","debugging"].includes(q.kind)).map(q=>q.id);
  const material=[...new Set([c.reference,...learningReferences.filter(ref=>javaTopics[ref]===t.id)])];
  const mapped=javaTopics[c.reference]!==t.id;
  assert.equal(mapped,Object.hasOwn(focus,t.id),t.id);
  const exercises=questions.filter(q=>q.engine==="lesson"&&q.id.endsWith("/0")).map(q=>q.id.slice(0,-2));
  assert.ok(exercises.length && c.visual && c.principle && c.prompt && c.misconception,t.id);
  const gaps:string[]=[];
  const remediation=hash?"key-lab":probes[t.id] && canonical.has(t.edition+"/repair")?t.edition+"/repair":null;
  const debugging=questions.filter(q=>q.kind==="debugging").map(q=>q.id);
  if(!remediation) gaps.push("fresh assessed repair after disclosure");
  if(!debugging.length) gaps.push("debugging practice");
  for(const group of groups) if(fixtures[group.id]?.length<2 || !fixtures[group.id] || !group.bridge || !group.why || !group.solution ||
    !group.brief || !group.change || !group.feedback || !group.choices[group.answer] || !group.hints.every(Boolean) ||
    !workIds(group).every(id=>inventoryHas(group.ref,id,t.id))) gaps.push("guided case or fixture coverage");
  if(!group && !hash) gaps.push("guided backend implementation with edge tests");
  if(!independent||!delayed) gaps.push("independent transfer pair");
  return {topic:t.id,module:t.module,chapters:material,shared:mapped,exercises,
    material:["visual","explanation","misconception","interview",t.watch?"watch and experiment":"trace"],
    uniqueQuestions:questions.length,uniqueFamilies:unique(questions.map(q=>q.family)),
    families,practical,debugging,remediation,independent,revision:["quick",...(delayed?["delayed"]:[])],
    ...(groups.length>1?{additionalCases:groups.slice(1).map(w=>w.id)}:{}),guided:group?.id??(hash?keyTasks[0][0]:null),gaps,status:!independent?"Missing":gaps.length?"Partial":"Complete"};
});
const java=visibleItems.filter(q=>topics.some(t=>t.topic===q.topic));
// Freeze the 49G.2 ID, family and attribution contract independently of totals.
const previous=java.filter(q=>!/^java-(foundations|advanced|runtime)@1\//.test(q.id) && !productionFor(q.topic) && !/\/(reassessment|retention)$/.test(q.id) && q.id!=="flow.keys@1/repair").map(q=>[q.id,q.family,q.topic]).sort();
assert.equal(previous.length,605);
assert.equal(createHash("sha256").update(JSON.stringify(previous)).digest("hex"),
  "3a8e2d3f87463d3379118469f750f16abce9e5d51773e56b7690fa56d270c1c0");
assert.deepEqual(topics.filter(t=>t.status!=="Complete").map(t=>t.topic),[]);
const runnable=java.filter(q=>q.kind==="coding"&&pilots.some(p=>p[2]===q.id));
assert.equal(runnable.length,java.filter(q=>q.kind==="coding").length);
const snapshot={
  advanced: {
    executable:advancedJavaPilots.map(([contract,topic,question])=>({contract,topic,question})),
    graderCorrections:["meter","recall","publish","capacity"],
    conceptRecovery:topics.filter(row=>hasRecovery(journey.topics.get(row.topic)!.edition)).map(row=>row.topic),
    remainingConceptRecovery:topics.filter(row=>row.topic!=="java:equality"&&!hasRecovery(journey.topics.get(row.topic)!.edition)).map(row=>row.topic),
  },
  closure:topics.map(row=>{
    const topic=journey.topics.get(row.topic)!;
    const executable=pilots.filter(([,id])=>id===topic.id).map(([id])=>id);
    return {
      objective:topic.id,
      teaching:row.chapters,
      implementation:executable,
      debugging:row.debugging,
      conceptCheck:topic.edition+"/initial",
      freshRecovery:hasRecovery(topic.edition) ? topic.edition+"/reassessment" : null,
      ...(topic.id==="java:equality" ? { additionalRepair:"HashMap key lab" } : {}),
      delayedConcept:topic.edition+"/delayed",
      signedDelayedCoding:practicalTracks.filter(t=>executable.includes(t.delayed)).map(t=>t.delayed),
      limitations:row.gaps,
    };
  }),
  beginner: Object.entries(foundationSteps).map(([id])=>{
    const topic=journey.topics.get(id)!;
    const chapters=foundationSteps[id as FoundationTopic];
    return { topic:id, prerequisites:topic.prereqs, chapters:chapters.map(([key,title])=>({id:key,title})),
      executable:foundationPilots.filter(([,owner])=>owner===id).map(([, ,question])=>question),
      freshConceptReassessment:hasRecovery(topic.edition) };
  }),
  execution:{before:9,canonicalCoding:runnable.length,objectives:unique(runnable.map(q=>q.topic)),
    byModule:rows.map(m=>({module:m.id,coding:runnable.filter(q=>journey.topics.get(q.topic)?.module===m.id).map(q=>q.id)})),
    pathways:topics.map(t=>{
      const node=journey.topics.get(t.topic)!;
      const ids=runnable.filter(q=>q.topic===t.topic).map(q=>q.id);
      assert.ok(ids.length&&node.prereqs.every(p=>journey.topics.has(p)),t.topic);
      return {topic:t.topic,prerequisites:node.prereqs,sequence:node.steps.map(s=>s.id),coding:ids,transfer:t.independent,revision:t.revision};
    })},
  criteria:{Complete:"Explained model, misconception, practical implementation, edge fixtures, interview, independent transfer, fresh assessed repair and delayed retrieval. Material only. Learner mastery and sandbox execution are separate.",
    Partial:"A viable sequence with a named teaching or repair gap.",Missing:"No independent pathway or dedicated sequence."},
  scope:"Exact exercise IDs and reused seeds follow their tested topic. Chapter-only records and standalone bank prompts retain the broad historical association without inferring an origin or mastery.",
  counting:"Before is 49G.2. Module arrays give questions and distinct families. A family can cross type, level or module boundaries.",
  totals:[java.length,unique(java.map(q=>q.family))],modules,topics,
  distribution:Object.fromEntries([...new Set(java.map(q=>q.kind))].sort().map(kind=>[kind,java.filter(q=>q.kind===kind).length])),
  extensions:["stores","framing","filecommit","jupiter","doubles","incident","heaplab","capacity","receiptbatch"].map(id=>{
    const topic=topics.find(t=>t.topic==="java:"+id)!;
    return [topic.topic,topic.status,topic.gaps];
  }),
};
assert.equal(topics.length,49);
assert.equal(unique(topics.flatMap(t=>t.chapters)),22);
assert.equal(topics.filter(t=>t.shared).length,31);
assert.equal(learningReferences.flatMap(ref=>lessons[ref].exerciseIds).length,169+3*work.length);
const file="docs/java-coverage.json";
const json=JSON.stringify(snapshot,null,2)+"\n";
if(process.argv.includes("--check")) assert.equal(readFileSync(file,"utf8"),json);
else writeFileSync(file,json);
console.log(snapshot.totals,modules);
