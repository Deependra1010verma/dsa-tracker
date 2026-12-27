import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {decodeBackup,makeBackup,type Rows} from "../src/api/backup";
import {journey} from "../src/api/learning/catalog";
import {cases} from "../src/api/learning/keyFeedback";
import {keyTasks,labQuestion,type KeyInput,type TaskId} from "../src/api/learning/keyLab";
import {eligibleForRepair,keyView,recordKeyWork,validKeyWork} from "../src/api/learning/keyWork";
import {topicProgress} from "../src/api/learning/progress";
import {questionIndex} from "../src/api/learning/questions";
import {recordLearning,type LearningRecord} from "../src/api/learning/record";
import {applyProgress} from "../src/api/theory/progress";
import {delay} from "../src/api/theory/javaPilot";
import {interpret} from "../src/api/knowledge/reason";
import {indexEvidence} from "../src/api/knowledge/evidence";

const topic=journey.topics.get("java:equality")!;
const now=Date.parse("2026-06-01T00:00:00Z");
function input(id:TaskId,kind:KeyInput["kind"]):KeyInput {
  return {id,kind,operationId:randomUUID()};
}
function answer(id:keyof typeof cases):KeyInput {
  const [choice,reason]=cases[id].key;
  return {...input(id,"answer"),choice,reason,text:"Synthetic explanation",help:false};
}
function save(row:LearningRecord|null,data:KeyInput,at=now) {
  return recordKeyWork(row,data,row?.version??0,at,true);
}
test("every published case binds a single canonical item, with protected marking and no initial solutions",()=>{
  const index=questionIndex(journey.topics);
  const items=[...new Set(index.values())].filter(q=>q.topic===topic.id);
  assert.equal(items.length,38);
  assert.equal(items.find(q=>q.id===topic.edition+"/repair")?.protected,true);
  assert.equal(new Set(items.map(q=>q.family)).size,15);
  for(const [id,,,kind,level] of keyTasks){
    const question=index.get(labQuestion(id))!;
    assert.ok(question.protected && !question.company);
    assert.equal(question.kind,kind);
    assert.equal(question.level,level);
    const view=keyView(id,null,now,false);
    assert.deepEqual(view.hints,[]);
    assert.doesNotMatch(JSON.stringify(view),/"(key|feedback|correction|solution)":/);
    if(kind==="assessment") assert.ok(view.locked && !view.prompt);
    if(kind==="coding") assert.equal(question.execution?.tests.length,6);
    else if(id!=="recall") {
      const saved=save(null,answer(id));
      assert.equal(saved.keyWork?.[0].verdict,"independent");
      assert.equal(validKeyWork(saved),kind!=="assessment");
    }
  }
});
test("idempotency, competing devices, two hints, disclosure, repeats and honest exhaustion",()=>{
  const hint=input("missing","hint");
  const row=save(null,hint);
  assert.equal(recordKeyWork(row,hint,0,now,true),row);
  assert.throws(()=>recordKeyWork(row,answer("missing"),0,now,true),/changed/);
  assert.throws(()=>save(row,{...hint,id:"defaults"}),/already/);
  assert.equal(keyView("missing",row,now,false).hints.length,1);
  const more=save(row,input("missing","hint"));
  assert.throws(()=>save(more,input("missing","hint")));
  const seen=save(more,input("missing","reveal"));
  const assisted=save(seen,answer("missing"));
  assert.throws(()=>save(assisted,input("missing","hint")));
  const repeated=save(assisted,answer("missing"));
  assert.deepEqual(repeated.keyWork?.map(e=>e.verdict),["hint","hint","revealed","assisted","repeat"]);
  assert.equal(keyView("missing",repeated,now,true).next,"defaults");
  const exhausted=save(repeated,{...answer("defaults"),help:true});
  assert.ok(keyView("defaults",exhausted,now,true).exhausted);
  assert.deepEqual(topicProgress(topic,undefined,exhausted,now).concerns,[{group:"absence",next:undefined}]);
  assert.throws(()=>save(repeated,{...answer("defaults"),choice:4}));
  assert.throws(()=>save(repeated,{...answer("defaults"),verdict:"independent"} as KeyInput));
});
test("legacy misconception survives replay, help and unrelated answers until an independent changed case",()=>{
  const attempt=(answer:string)=>({operationId:randomUUID(),exerciseId:"debug-customer",seed:0,answer});
  let row=recordLearning(null,"attempt",attempt("Keep mutating keys and increase the map capacity"),new Date(now),"UTC","java-equality@1");
  row=save(row,{...answer("snapshot"),reason:0});
  assert.equal(row.keyWork?.[0].verdict,"miss");
  row=save(row,answer("snapshot"));
  row=save(row,answer("capacity"));
  row=recordLearning(row,"attempt",attempt("Use immutable customer identity as the key and put editable fields in the value"),new Date(now),"UTC","java-equality@1");
  assert.deepEqual(topicProgress(topic,undefined,row,now).concerns,[{group:"debug-customer",next:"rename"}]);
  row=save(row,answer("rename"),now+1);
  assert.deepEqual(topicProgress(topic,undefined,row,now+1).concerns,[]);
  assert.equal(row.attempts.length,2);
  assert.ok(!topicProgress(topic,undefined,row,now).independentlyAssessed);
  const evidence=indexEvidence({java:[row],theory:[],problems:[],interviews:[],preferences:null},new Date(now+1));
  const state=interpret(evidence.get(topic.id)!,new Date(now+1));
  assert.equal(state.concern,undefined);
  assert.equal(state.success,undefined);
  assert.equal(evidence.get(topic.id)?.events.filter(e=>e.questionId===labQuestion("snapshot")).length,2);
});
test("protected repair stays locked until a miss, then requires a new unaided response and a seven-day transfer",()=>{
  const first={prediction:0,mechanism:1,before:1,assisted:true,explanation:"Synthetic answer"};
  const record=applyProgress(topic.edition,null,{expected:null,operation:randomUUID(),change:{transfer:{stage:"initial",first}}},new Date(now))!;
  const status=(row:LearningRecord|null,at=now)=>topicProgress(topic,record,row,at);
  assert.equal(status(null).repairTask,"claim");
  assert.throws(()=>recordKeyWork(null,answer("claim"),0,now,false));
  assert.throws(()=>save(null,input("claim","reveal")));
  const direct=save(null,answer("claim"));
  assert.ok(!eligibleForRepair(record,now+1,direct.keyWork));
  assert.ok(keyView("adjust",direct,now+1,false).locked);
  const helped=save(save(null,input("claim","hint")),answer("claim"));
  assert.equal(status(helped).repairTask,"adjust");
  assert.equal(status(helped).independentlyAssessed,false);
  const miss=save(helped,{...answer("adjust"),choice:0});
  const retry=save(miss,answer("adjust"));
  assert.ok(status(retry).repairExhausted && status(retry).remaining.includes("check"));
  const fresh=save(helped,answer("adjust"));
  assert.ok(!status(fresh).remaining.includes("check"));
  assert.ok(!status(fresh).masteryEvidence);
  const ledger=indexEvidence({java:[fresh],theory:[record],problems:[],interviews:[],preferences:null},new Date(now));
  assert.deepEqual(ledger.get(topic.id)?.reminders.map(r=>r.id),["request-keys@1"]);
  assert.throws(()=>save(fresh,answer("recall"),now+delay-1));
  assert.equal(status(fresh,now+delay).reviewStep,"lab-recall");
  const assisted=save(fresh,{...answer("recall"),help:true},now+delay);
  assert.ok(!status(save(assisted,answer("recall"),now+delay),now+delay).masteryEvidence);
  const final=save(fresh,answer("recall"),now+delay);
  assert.ok(!validKeyWork(final));
  assert.ok(validKeyWork(final,record) && status(final,now+delay).keyLabRetained);
  assert.ok(!status(final,now+delay-1).keyLabRetained);
});
test("reported Java never grants mastery, v5 preserves independent evidence and rejects altered verdicts",()=>{
  const report=save(null,{...input("build","report"),result:"passed",text:"synthetic",log:"reported",help:false});
  assert.ok(!topicProgress(topic,undefined,report,now).independentlyAssessed);
  const row=save(report,{...answer("missing"),help:true});
  const rows={topics:[],problems:[],notes:[],archives:[],activities:[],tutor:[],preferences:[],learning:[row],interviews:[],theory:[]} as unknown as Rows;
  const file=makeBackup(rows,"memory");
  assert.ok(file.features?.includes("request-keys-v1"));
  assert.deepEqual(decodeBackup(file,"memory").learning,[row]);
  assert.throws(()=>makeBackup(rows,"memory",{version:4}));
  row.keyWork![1].verdict="independent";
  assert.equal(validKeyWork(row),false);
  assert.throws(()=>makeBackup(rows,"memory"));
});
