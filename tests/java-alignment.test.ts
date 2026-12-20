import assert from "node:assert/strict";
import {test} from "node:test";
import {randomUUID} from "node:crypto";
import {canonical,inventory} from "../src/api/learning/practiceCatalog";
import {work,workFor,workIds} from "../src/api/learning/javaWork";
import {exerciseFor,lessons} from "../src/api/learning/lessons";
import {learningReferences} from "../src/api/learning/identity";
import {lessonQuestion} from "../src/api/learning/questionIds";
import {capstoneRef,coreCapstoneRef} from "../src/api/interview/contract";
import {questionFor} from "../src/api/interview/banks";
import {recordLearning,validLearningRecord} from "../src/api/learning/record";
import {practiceEvidence} from "../src/api/learning/practiceEvidence";
import {indexEvidence} from "../src/api/knowledge/evidence";

const now=new Date("2026-12-12T00:00:00Z");
test("legacy exercise and capstone identities resolve without adding alias rows",()=>{
  let legacy=0,bank=0,reuse=0;
  for(const ref of learningReferences)for(const id of lessons[ref].exerciseIds){
    if(workFor(ref,id)) continue;
    legacy++;
    const q=exerciseFor(ref,id,0)!;
    const row=recordLearning(null,"attempt",{exerciseId:id,seed:0,answer:q.options?.[0]??q.expected??"My answer",operationId:randomUUID()},now,"UTC",ref);
    assert.ok(validLearningRecord(row),id);
    assert.ok(inventory.has(lessonQuestion(ref,id,0)));
  }
  for(const [key,q] of canonical){
    const [ref,id]=key.split("/");
    if(ref!==capstoneRef && ref!==coreCapstoneRef)continue;
    const item=questionFor(ref,id)!;
    assert.ok(item);
    bank++;
    if(item.from){
      assert.equal(q.id,lessonQuestion(item.topic,item.from.exercise,item.from.seed));
      assert.ok(!inventory.has(key));reuse++;
    }
  }
  assert.deepEqual([legacy,bank,reuse],[169,111,34]);
});
test("implementations are ungraded, follow-ups schedule recall and fresh faults cannot award mastery",()=>{
  for(const w of work){
    const ids=workIds(w);
    const keys=ids.map(id=>lessonQuestion(w.ref,id,0));
    const items=keys.map(k=>inventory.get(k)!);
    assert.equal(new Set(items.map(i=>i.family)).size,1);
    assert.deepEqual(items.map(i=>i.kind),["coding","application","debugging"]);
    assert.ok(items.every((q,i)=>q.topic===w.topic && q.route.includes("/Practice/"+ids[i]+"/0/reference")));
    let row=recordLearning(null,"attempt",{exerciseId:ids[0],answer:"Unexecuted",operationId:randomUUID(),seed:0},now,"UTC",w.ref);
    assert.equal(row.attempts[0].evidence,"ungraded");
    assert.equal(row.nextReviewAt,null);
    const q=exerciseFor(w.ref,ids[1],0)!;
    row=recordLearning(row,"attempt",{exerciseId:ids[1],answer:q.options!.find(v=>v!==q.expected)!,operationId:randomUUID(),seed:0},now,"UTC");
    const data={java:[row],problems:[],interviews:[],theory:[],preferences:null};
    const s=practiceEvidence(data,[],now);
    assert.equal(s.status[keys[1]].fresh,keys[2]);
    assert.equal(s.status[keys[1]].due,row.nextReviewAt);
    assert.ok(!s.status[keys[1]].independent);
    assert.deepEqual(s.complete,[]);
    assert.ok(indexEvidence(data,now).get(w.topic)?.events.some(e=>e.questionId===keys[1]));
    const repair=exerciseFor(w.ref,ids[2],0)!;
    assert.ok(repair.options?.includes(repair.expected!));
    assert.ok(!JSON.stringify(items).includes(repair.explanation!));
  }
});
