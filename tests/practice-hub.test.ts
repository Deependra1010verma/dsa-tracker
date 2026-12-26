import {randomUUID} from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import {inventory,canonical,visibleItems} from "../src/api/learning/practiceCatalog";
import {journey} from "../src/api/learning/catalog";
import {pickQuestions} from "../src/api/learning/hub";
import {changeHub,commitHub,memoryHub,validHub} from "../src/api/learning/hubStore";
import {practiceEvidence} from "../src/api/learning/practiceEvidence";
import {recordLearning} from "../src/api/learning/record";
import {exerciseFor,lessons} from "../src/api/learning/lessons";
import {learningReferences,javaEqualityRef} from "../src/api/learning/identity";
import {lessonQuestion,interviewQuestion} from "../src/api/learning/questionIds";
import {bank,apply} from "../src/api/career/domain";
import {blank} from "../src/api/career/contract";
import {startInterview,updateInterview} from "../src/api/interview/record";
import {capstoneRef} from "../src/api/interview/contract";
import {questionFor} from "../src/api/interview/banks";
import {allLabs,labRefs} from "../src/api/engineering/contract";
import {cases} from "../src/api/engineering/cases";
import {transition} from "../src/api/engineering/service";
import {springRef} from "../src/api/theory/contract";
import {applyProgress} from "../src/api/theory/progress";
import {delay} from "../src/api/theory/javaPilot";
import {makeBackup,decodeBackup,type Rows} from "../src/api/backup";
import type {Evidence} from "../src/api/tutor/engine";
import type {Session} from "../src/api/tutor/contract";

const now=new Date("2026-12-01T00:00:00Z");
const base:Evidence={problems:[],java:[],interviews:[],theory:[],preferences:null};
const question=lessonQuestion(javaEqualityRef,"hash-contract",0);
test("public inventory reconciles lesson variants, native aliases, cases, labs and every topic without keys",()=>{
  assert.equal(inventory.size,2070);
  for(const id of ["focus","testing","performance"]) assert.equal(inventory.get("decision/v1/frontend:"+id)?.topic,"frontend:"+id);
  for(const q of canonical.values()) assert.ok(inventory.has(q.id));
  for(const key of bank.keys()) assert.ok(inventory.has(key));
  for(const t of journey.topics.values()) for(const key of [t.id,t.edition+"/initial",t.edition+"/delayed"]) assert.equal(inventory.get(key)?.topic,t.id);
  let variants=0;
  for(const ref of learningReferences) for(const exercise of lessons[ref].exerciseIds) for(const seed of [0,1,2]) {
    if(exerciseFor(ref,exercise,seed)) {
      variants++;
      assert.ok(inventory.has(lessonQuestion(ref,exercise,seed)));
    }
  }
  assert.equal(variants,360);
  const aliases=visibleItems.flatMap(q=>q.aliases??[]);
  assert.equal(aliases.length,34);
  for(const key of aliases) {
    assert.ok(!inventory.has(key));
    assert.ok(inventory.get(canonical.get(key)!.id)?.aliases?.includes(key));
  }
  const metadata=JSON.stringify(visibleItems);
  assert.doesNotMatch(metadata,/"(answers?|expected|hint|explanation|prompt|solution|source|key|options|referenceText|feedback)":/);
  for(const lab of allLabs) for(const stage of ["initial","return"] as const) {
    assert.ok(inventory.has(labRefs[lab]+"/"+stage));
    assert.ok(!metadata.includes(cases[lab][stage].hint));
  }
});
test("budget and family limits never expand the eligible pool or unlock an assessment",()=>{
  const {status}=practiceEvidence(base,[],now);
  const pool=visibleItems.filter(q=>q.topic==="java:equality");
  const normal=pickQuestions(pool,status,30,180,false);
  assert.equal(normal.chosen.length,new Set(normal.chosen.map(q=>q.family)).size);
  assert.ok(normal.minutes<=180);
  assert.ok(normal.chosen.every(q=>!status[q.id]?.lock));
  assert.ok(pickQuestions(pool,status,30,180,true).chosen.length>normal.chosen.length);
  assert.equal(pickQuestions(pool,status,10,1,true).chosen.length,0);
});
test("session cursor and annotation races use v5 conflict protection and cannot grant learning credit",async()=>{
  memoryHub.clear();
  const first=changeHub(null,{action:"start",ids:[question,"db:transactions"]},now)!;
  assert.ok(await commitHub(true,null,first));
  const paused=changeHub(first,{action:"pause"})!;
  assert.ok(!changeHub(paused,{action:"next"}));
  assert.ok(await commitHub(true,first.version,paused));
  assert.ok(!await commitHub(true,first.version,changeHub(first,{action:"skip"})!));
  const resumed=changeHub(paused,{action:"resume"})!;
  const skip=changeHub(resumed,{action:"skip"})!;
  const done=changeHub(skip,{action:"next"})!;
  assert.equal(done.run?.index,2);
  assert.deepEqual(done.run?.skipped,[question]);
  assert.ok(!validHub({...done,focus:"other"}));
  assert.ok(!changeHub(null,{action:"start",ids:[question,question]}));
  assert.ok(!changeHub(null,{action:"start",ids:["unknown"]}));
  const state=changeHub(done,{action:"mark",mark:{id:question,star:true,note:"Note",mistake:"My mistake"}})!;
  const rows={topics:[],problems:[],notes:[],archives:[],activities:[],tutor:[],preferences:[],learning:[],interviews:[],theory:[],practice:[state]} as unknown as Rows;
  const file=makeBackup(rows,"memory");
  assert.deepEqual(decodeBackup(file,"memory").practice,[state]);
  assert.throws(()=>makeBackup(rows,"memory",{version:4}));
  assert.equal(practiceEvidence(base,[],now).complete.length,0);
});
test("completed capstone and exact seed share one history while blind answers stay private",()=>{
  const active=startInterview({id:randomUUID(),mode:"foundation",seed:3,blind:true,minutes:0},now,[]);
  const alias=active.questionIds.find(id=>questionFor(capstoneRef,id)?.from && !questionFor(capstoneRef,id)?.options)!;
  const q=questionFor(capstoneRef,alias)!;
  const id=canonical.get(interviewQuestion(capstoneRef,alias))!.id;
  const writing=updateInterview(active,{operationId:randomUUID(),questionId:alias,revision:0,answer:"Interview writing"},now);
  assert.equal(practiceEvidence({...base,interviews:[writing]},[],now,id).history.length,0);
  const finished=updateInterview(writing,{operationId:randomUUID(),revision:1},now);
  const attempt=recordLearning(null,"attempt",{answer:"Lesson writing",exerciseId:q.from!.exercise,seed:q.from!.seed,operationId:randomUUID()},now,"UTC",q.topic);
  const data={...base,java:[attempt],interviews:[finished]};
  const projection=practiceEvidence(data,[],now,id);
  assert.equal(projection.status[id].count,2);
  assert.deepEqual(projection.history.map(e=>e.response).sort(),["Interview writing","Lesson writing"]);
  assert.equal(projection.status[id].due,attempt.nextReviewAt);
  assert.ok(!projection.status[id].independent);
  assert.doesNotMatch(JSON.stringify(practiceEvidence(data,[],now)),/Interview writing|Lesson writing/);
});
test("locked and assisted pilot response, seven-day gate, and related Tutor work stay separate",()=>{
  const id="flow.keys@1";
  const first={prediction:1,mechanism:2,before:0,explanation:"Synthetic first defense",assisted:true};
  const r=applyProgress(id,null,{expected:null,operation:randomUUID(),change:{transfer:{stage:"initial",first}}},now)!;
  const tutor=[{_id:randomUUID(),items:[{state:"done",key:"concept/java:equality",at:now.toISOString()}]}] as Session[];
  const data={...base,theory:[r]};
  const result=practiceEvidence(data,tutor,now,id+"/initial");
  assert.equal(result.status[id+"/initial"].count,1);
  assert.equal(result.status[id+"/initial"].outcome,"Assisted");
  assert.equal(result.history.length,2);
  assert.ok(result.history.some(e=>e.response?.includes(first.explanation)));
  assert.ok(practiceEvidence(data,[],now).status[id+"/delayed"].lock);
  assert.ok(!practiceEvidence(data,[],new Date(+now+delay)).status[id+"/delayed"].lock);
  assert.ok(!practiceEvidence(data,[],now,id+"/delayed").history.length);
  const linked=[{_id:randomUUID(),items:[{state:"done",key:"pilot/"+id,at:now.toISOString()}]}] as Session[];
  assert.equal(practiceEvidence(data,linked,now,id+"/delayed").history[0].counted,false);
  assert.equal(practiceEvidence(data,linked,now,id+"/initial").history.length,1);
});
test("engineering submissions and career answers use only confirmed scoped evidence",()=>{
  const career=blank();
  const id=randomUUID(),at=now.toISOString(),key="java:types";
  const config={Name:"",Subjects:"java",Level:"Any","Experience lens":"Working engineer",Minutes:"0",Questions:"1",Mode:"Question practice",Guidance:"Independent"};
  apply(career,{command:{id,action:"round",expected:0,data:{config,project:""}},at,selected:[key]});
  apply(career,{command:{id:randomUUID(),action:"answer",expected:1,data:{round:id,key,text:"Career response",confidence:"Uncertain"}},at});
  const submit=(action:string,revision:string|null,value?:unknown)=>({action,stage:"initial",revision,operation:randomUUID(),...(value?{value}:{})});
  const opened=transition("client",null,submit("open",null),now)!;
  const inspected=transition("client",opened,submit("inspect",opened.revision),now)!;
  const answer={hypothesis:"input",diagnosis:"Lab response",evidence:"trace",correction:"edit",tradeoff:"time",test:"test",confidence:"Low",help:"On my own",first:"2",second:"1"};
  const saved=transition("client",inspected,submit("submit",inspected.revision,answer),now)!;
  const data={...base,career,theory:[saved]};
  const profile=practiceEvidence(data,[],now,key);
  assert.equal(profile.history[0].response,"Career response");
  assert.equal(profile.status[key].confidence,"Uncertain");
  const lab=practiceEvidence(data,[],now,labRefs.client+"/initial");
  assert.match(lab.history[0].response!,/Lab response/);
  assert.doesNotMatch(JSON.stringify(lab),/Career response/);
});

test("visual recall reflects submitted writing and allows only supported delayed editions",()=>{
  const edition="order-service.recall@1";
  const row=applyProgress(springRef,null,{expected:null,operation:randomUUID(),change:{
    visual:{edition,task:"transfer",action:"submit",answers:["yes","409","Synthetic key defense."]},
  }},now)!;
  const id=edition+"/transfer";
  const result=practiceEvidence({...base,theory:[row]},[],now,id);
  assert.equal(result.status[id].count,1);
  assert.match(result.history[0].response!,/Synthetic key defense/);
  assert.deepEqual(visibleItems.filter(q=>q.engine==="visual" && q.variation==="changed case").map(q=>q.id),["journey.visual-recall@1/delayed"]);
});
test("revision follows the lesson schedule through a miss, hint and independent self-rating",()=>{
  const q=exerciseFor(javaEqualityRef,"hash-contract",0)!;
  const operationId=randomUUID();
  let row=recordLearning(null,"attempt",{answer:q.options!.find(answer=>answer!==q.expected)!,exerciseId:"hash-contract",seed:0,operationId},now,"UTC",javaEqualityRef);
  const after=()=>practiceEvidence({...base,java:[row]},[],now).status[question];
  assert.ok(after().incorrect);
  assert.equal(after().due,row.nextReviewAt);
  for(const outcome of ["with-hint","independent"] as const){
    const due=new Date(row.nextReviewAt!);
    row=recordLearning(row,"review",{operationId:randomUUID(),attemptId:operationId,outcome},due,"UTC",javaEqualityRef);
    const s=practiceEvidence({...base,java:[row]},[],due).status[question];
    assert.equal(s.due,row.nextReviewAt);
    assert.equal(s.count,1);
    assert.equal(Date.parse(s.due!)-+due,(outcome==="with-hint"?3:7)*86400000);
    assert.ok(!s.independent);
  }
});
