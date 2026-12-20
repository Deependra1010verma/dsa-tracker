import test from "node:test";
import assert from "node:assert/strict";
import {journey} from "../src/api/learning/catalog";
import {inventory} from "../src/api/learning/practiceCatalog";
import {systemsCases} from "../src/api/learning/systemsCases";
import {sqlCard} from "../src/api/theory/sqlFeedback";
import {positionFor} from "../src/api/learning/position";
import {simulations,encodeSimulation,decodeSimulation,modelFor} from "../src/api/learning/simulation";
import {runModel,replacement} from "../src/theory/systems/frames";
import {schedule,workloads} from "../src/theory/systems/models";
import {hinglish} from "../src/theory/systems/hinglish";

test("Systems written and incident work are independently gated for each topic",()=>{
  assert.equal(new Set(systemsCases.map(c=>c.topic)).size,40);
  for(const c of systemsCases){
    assert.ok(hinglish[c.topic]);
    const t=journey.topics.get(c.topic)!;
    for(const mode of ["write","debug"]){
      const id=c.id+"/"+mode;
      const item=inventory.get(id)!;
      assert.equal(item.topic,c.topic);
      assert.ok(t.steps.some(step=>step.questionId===id));
      assert.ok(positionFor({hash:item.route.replace("/reference","")}));
      const card=sqlCard(id,null)!;
      assert.equal(card.reference,undefined);
      const saved={_id:"bank" as const,version:"v",marks:[],focus:id,sql:[{id,answer:"attempt",operation:"op",at:"time"}]};
      assert.ok(sqlCard(id,saved)!.reference);
      assert.equal(sqlCard(c.id+(mode==="write"?"/debug":"/write"),saved)!.reference,undefined);
    }
  }
});
test("All supported traces replay without changing their cursor or exceeding the chapter contract",()=>{
  for(const [topic,options] of Object.entries(simulations)){
    const model=modelFor(topic),input=model==="os:scheduling"?"0919292":model==="os:faults"?"0123456789":"";
    for(const scenario of options.keys()){
      const trace=runModel(topic,scenario,input);
      assert.ok(trace.choices.includes(trace.expected));
      assert.deepEqual(runModel(topic,scenario,input),trace);
      for(const index of trace.steps.keys()){
        const chapter=encodeSimulation(input,scenario,index,1);
        assert.deepEqual(decodeSimulation(topic,chapter),{input,scenario,index,prediction:1});
        assert.ok(positionFor({hash:"#learn/topic/"+topic+"/simulate",chapter}));
      }
    }
  }
  assert.equal(decodeSimulation("os:scheduling",encodeSimulation("0000000",0,0)),undefined);
  assert.equal(decodeSimulation("os:faults",encodeSimulation("012",1,4)),undefined);
});
test("Single CPU boundaries and independently worked waiting and response times",()=>{
  const jobs=workloads.staggered.map((j,i)=>({...j,priority:3-i}));
  const expected={fcfs:[0,5,6],sjf:[0,5,6],rr:[5,1,4],srtf:[5,0,1],priority:[0,8,4]};
  for(const key of Object.keys(expected) as (keyof typeof expected)[]){
    const {metrics,slots}=schedule(jobs,key,2);
    assert.deepEqual(metrics.map(m=>m.wait),expected[key],key);
    assert.equal(slots.at(-1)!.end,11);
    metrics.forEach((m,i)=>assert.equal(m.turnaround,m.wait+jobs[i].burst));
  }
  assert.deepEqual(schedule(workloads.ties,"sjf").metrics.map(m=>m.wait),[4,0,0]);
  assert.equal(schedule(workloads.gaps,"srtf").slots[0].id,"Idle");
});
test("Classic reference string, address mapping, interleaving, graph, DNS, TCP and failure boundaries",()=>{
  assert.deepEqual([0,1,2].map(i=>replacement("7012030423032",i).faults),[10,9,7]);
  const result=(id:string,n:number)=>runModel(id,n,"").summary;
  assert.match(result("os:paging",1),/36928/);
  assert.match(result("os:paging",2),/49275/);
  assert.match(result("os:paging",3),/Invalid/);
  assert.deepEqual([0,1].map(i=>result("os:sync",i)),["Final count 1","Final count 2"]);
  assert.match(result("os:deadlock",0),/Circular/);
  assert.match(result("os:deadlock",1),/release/);
  assert.match(result("net:dns",1),/40 s/);
  assert.match(result("net:dns",3),/20 s/);
  assert.match(result("net:tcp",1),/101 until gap repair, then 301/);
  const path=(s:number)=>runModel("net:net-interview",s,"");
  for(const [i,key] of ["201","SERVFAIL","refused","timeout","201","503","502","504","201","503","201","200"].entries())
    assert.ok(path(i).summary.includes(key));
  assert.match(path(4).steps.flat().join(" "),/A → A → A/);
  assert.ok(!path(9).steps.some(([label])=>label==="PostgreSQL"));
});
