import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {journey} from "../src/api/learning/catalog";
import {inventory,canonical} from "../src/api/learning/practiceCatalog";
import {sqlCases,sqlSteps} from "../src/api/learning/sql";
import {sqlCard,problems} from "../src/api/theory/sqlFeedback";
import {sqlFixture} from "../src/api/theory/sqlFixtures";
import {validHub,changeHub} from "../src/api/learning/hubStore";
import {makeBackup,decodeBackup,type Rows} from "../src/api/backup";
import {positionFor} from "../src/api/learning/position";
import {stepLink} from "../src/theory/courseModel";

test("SQL identities agree across the course, practice, saved position and author fixtures",()=>{
  assert.equal(sqlCases.length,34);
  const seen=new Set<string>();
  for(const topic of journey.topics.values()) if(topic.subject==="db") {
    const steps=sqlSteps(topic.id);
    assert.ok(steps.length>=2);
    for(const s of steps) {
      assert.ok(!seen.has(s.question));
      seen.add(s.question);
      const item=inventory.get(s.question)!;
      const route=stepLink(topic,topic.steps.find(t=>t.id===s.step)!);
      assert.equal(item.route,route+"/reference");
      assert.equal(positionFor({hash:route})?.edition,topic.edition);
      assert.equal(item.family,s.id);
      assert.equal(item.topic,topic.id);
      const first=sqlCard(s.question,null)!;
      assert.ok(first.setup && first.prompt && !first.reference && !first.why);
      if(s.mode==="write") {
        assert.equal(canonical.get(s.question)?.execution?.fixtureEdition,s.id);
        const [base,edge]=sqlFixture(s.id).tests;
        assert.deepEqual(first.expected,base.expected);
        assert.notEqual(base.setup,edge.setup);
        assert.ok(!JSON.stringify(first).includes(problems[s.id].sql));
      }
    }
  }
  assert.equal(seen.size,68);
  assert.equal(sqlCard("pg17-joins-1@1/write/extra",null),undefined);
});

test("SQL reports stay ungraded, scoped, append-only and replayable in v5",()=>{
  const [write,debug]=sqlSteps("db:windows");
  const cmd={action:"sql",id:write.question,answer:"SELECT 1",operation:randomUUID()} as const;
  const first=changeHub(null,cmd)!;
  assert.ok(validHub(first));
  assert.equal(changeHub(first,cmd),undefined);
  assert.equal(changeHub(null,{...cmd,id:"flow.keys@1/initial"}),undefined);
  assert.equal(changeHub(null,{...cmd,answer:" ".repeat(5)}),undefined);
  assert.equal(changeHub(null,{...cmd,answer:"a".repeat(4001)}),undefined);
  assert.equal(sqlCard(debug.question,first)?.reference,undefined);
  assert.equal(sqlCard(write.question,first)?.reference,problems[write.id].sql);
  const second=changeHub(first,{...cmd,answer:"SELECT 2",operation:randomUUID()})!;
  assert.deepEqual(second.sql?.map(a=>a.answer),["SELECT 1","SELECT 2"]);
  assert.equal(first.sql?.length,1);
  const rows={topics:[],problems:[],notes:[],archives:[],activities:[],tutor:[],preferences:[],learning:[],interviews:[],theory:[],practice:[second]} as unknown as Rows;
  const file=makeBackup(rows,"memory");
  assert.ok(file.features?.includes("sql-practice-v1"));
  assert.deepEqual(decodeBackup(file,"memory").practice,rows.practice);
  file.features=file.features?.filter(x=>x!=="sql-practice-v1");
  assert.throws(()=>decodeBackup(file,"memory"));
  Object.assign(second.sql![0],{mastery:true});
  assert.throws(()=>makeBackup(rows,"memory"));
});

test("Hibernate exercises preserve identity and reveal evidence only after a scoped save",()=>{
  const seen=new Set<string>();
  for(const topic of journey.topics.values()) if(topic.subject==="hibernate") {
    const steps=sqlSteps(topic.id);
    assert.ok(steps.length>=2);
    for(const s of steps) {
      assert.ok(!seen.has(s.question));
      seen.add(s.question);
      const item=inventory.get(s.question)!;
      const route=stepLink(topic,topic.steps.find(t=>t.id===s.step)!);
      assert.equal(item.route,route+"/reference");
      assert.equal(positionFor({hash:route})?.edition,topic.edition);
      assert.equal(item.engine,"orm");
      const first=sqlCard(s.question,null)!;
      assert.ok(first.setup && first.prompt && !first.reference && !first.observation);
      const row=changeHub(null,{action:"sql",id:s.question,answer:"Test",operation:randomUUID()})!;
      assert.ok(validHub(row));
      const review=sqlCard(s.question,row)!;
      assert.ok(review.reference && review.why && review.observation);
      assert.equal(sqlCard(steps.find(x=>x.question!==s.question)!.question,row)?.reference,undefined);
    }
  }
  assert.equal(seen.size,36);
});

test("Spring briefs have stable synchronized routes and independently scoped comparison",()=>{
  const seen=new Set<string>();
  for(const topic of journey.topics.values()) if(topic.subject==="spring") {
    const steps=sqlSteps(topic.id);
    assert.ok(steps.length>=2);
    for(const s of steps){
      const item=inventory.get(s.question)!;
      assert.ok(!seen.has(item.id));
      seen.add(item.id);
      const route=stepLink(topic,topic.steps.find(t=>t.id===s.step)!);
      assert.equal(item.route,route+"/reference");
      assert.equal(positionFor({hash:route})?.edition,topic.edition);
      assert.equal(item.engine,"spring");
      assert.equal(canonical.get(item.id)?.execution,undefined);
      const first=sqlCard(item.id,null)!;
      assert.ok(first.prompt && first.setup && !first.reference);
      const row=changeHub(null,{action:"sql",id:item.id,answer:"My test",operation:randomUUID()})!;
      assert.ok(validHub(row));
      assert.ok(sqlCard(item.id,row)?.reference);
      assert.equal(sqlCard(steps.find(x=>x.question!==item.id)!.question,row)?.reference,undefined);
    }
  }
  assert.equal(seen.size,106);
  assert.equal(positionFor({hash:"#learn/topic/spring:mvc/request",chapter:95})?.chapter,95);
  assert.equal(positionFor({hash:"#learn/topic/spring:mvc/request",chapter:96}),undefined);
  assert.equal(positionFor({hash:"#learn/topic/spring:mvc/request",chapter:18}),undefined);
  assert.equal(positionFor({hash:"#learn/topic/spring:di/request",chapter:2}),undefined);
});

test("incident cursors restore only supported Spring events",()=>{
  const topics=[...journey.topics.values()].filter(t=>t.steps.some(step=>step.id==="incident"));
  assert.equal(topics.length,8);
  for(const t of topics){
    const hash="#learn/topic/"+t.id+"/incident";
    for(let chapter=0;chapter<4;chapter++)assert.equal(positionFor({hash,chapter})?.chapter,chapter);
    assert.equal(positionFor({hash,chapter:4}),undefined);
  }
  assert.equal(positionFor({hash:"#learn/topic/spring:di/incident",chapter:1}),undefined);
});
