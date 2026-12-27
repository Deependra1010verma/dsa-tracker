import {studioRoutes,type StudioRef} from "../src/api/theory/javaPilot";
import {transition} from "../src/api/engineering/service";
import {advance} from "../src/api/dsaChallenge/deck";
import {caseVersion} from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import test from "node:test";
import {randomUUID} from "node:crypto";
import mongoose from "mongoose";
import {makeBackup, decodeBackup, tables, type Rows, inSnapshot, mongoRows, planMongoRestore} from "../src/api/backup";
import {applyProgress} from "../src/api/theory/progress";
import {checksum} from "../src/api/checksum";

function legacyRows(): Rows {
  const rows = Object.fromEntries(tables.map(t => [t, []])) as unknown as Rows;
  const id = () => new mongoose.Types.ObjectId();
  rows.topics = Array.from({length:14}, (_, i) => ({_id:id(), slug:"historical-"+i,name:"Historic topic "+i,problemSet:"set4"}));
  const topic = rows.topics[0]._id;
  rows.problems = Array.from({length:4}, () => ({_id:id(), title:"Synthetic historical problem", topic, problemSet:"set4", status:"shaky", nextRevisionAt:new Date(0)}));
  const absent = Array.from({length:19},id);
  rows.activities = Array.from({length:24}, (_,i) => ({_id:id(),topic,problem:absent[i%19],kind:"revision",occurredAt:new Date(i)}));
  return rows;
}

test("historical Mongo exceptions require an exact v5 inventory and keep all original identities", () => {
  const rows = legacyRows(), file = makeBackup(rows,"mongo");
  const decoded = decodeBackup(file,"mongo");
  for (const table of ["topics","problems","activities"] as const) assert.deepEqual(decoded[table],rows[table]);
  assert.equal(file.historical?.topics.length,14);
  assert.equal(file.historical?.statuses.length,4);
  assert.equal(new Set(file.historical?.unresolved.map(pair=>pair[1])).size,19);
  assert.equal(file.historical?.unresolved.length,24);
  const {checksum:_old,...changed} = structuredClone(file);
  changed.historical!.unresolved.pop();
  assert.throws(()=>decodeBackup({...changed,checksum:checksum(changed)},"mongo"),/inventory/);
  assert.throws(()=>makeBackup(rows,"mongo",{version:4}),/Invalid curriculum/);
  rows.activities[0].topic = new mongoose.Types.ObjectId();
  assert.throws(()=>makeBackup(rows,"mongo"),/relationship/);
  rows.problems[0].status = "unrecognized";
  assert.throws(()=>makeBackup(rows,"mongo"),/Invalid text for status/);
});

const port=process.env.DSA_TEST_MONGO_PORT;
test("mixed-generation records restore exactly at three transfer boundaries and rollback on late collision", {skip:!port}, async()=>{
  assert.match(port!,/^[1-9]\d{0,4}$/);
  for (const size of [3_799_999,3_800_000,8_000_000]) {
    const rows=legacyRows();
    const start=advance(null,{revision:null,operation:randomUUID(),action:"start"},new Date(0))!;
    let round=advance(start,{revision:start.revision,operation:randomUUID(),action:{
      reasoning:"Synthetic mixed check",assisted:false,output:"2",confident:false
    }},new Date(1))!;
    for(const [i,action] of ["expand","hint",0,{review:0,confident:true,reasoning:"Second trace",output:"4"}].entries()){
      round=advance(round,{revision:round.revision,operation:randomUUID(),action},new Date(2+i))!;
    }
    rows.theory.push(round);
    const t=new Date(0).toISOString();
    rows.problems[0].attempts=[{id:randomUUID(),startedAt:t,finishedAt:t,hints:0,lesson:"",outcome:"Unsuccessful",report:{source:"learner",scope:"external",verdict:"Wrong answer",timing:"unrecorded"}}];
    for(const lab of ["align","boundary","canary","cascade","checkout","decode","delivery","escalate","evolve","fetching","freshness","grain","integrate","patchwork","progress","reviewwork","runtime","tail","testwork","ticket","tracework","transport","wiring"] as const){
    let investigation:ReturnType<typeof transition>=null;
    for(const [action,value] of [
      ["open",undefined],["inspect",{hypothesis:"Early lead",first:"",second:"",help:"",confidence:"",diagnosis:"",evidence:"",test:"",correction:"",tradeoff:""}],["hint",undefined],
      ["submit",{first:"2",second:"0",help:"On my own",confidence:"Medium",hypothesis:"Synthetic",diagnosis:"Invalid",evidence:"E02",test:"Control",correction:"Validate",tradeoff:"Error"}],
      ["schedule",undefined]
    ] as const){
      investigation=transition(lab,investigation,{revision:investigation?.revision??null,operation:randomUUID(),stage:"initial",action,value},new Date(5));
      assert.ok(investigation);
    }
    rows.theory.push(investigation!);
    }
    // Match mongoRows ascending _id export order, including the mixed deck above.
    for(const edition of [...(Object.keys(studioRoutes) as StudioRef[]).sort(),"java.snapshot@1"] as const) rows.theory.push(applyProgress(edition, null, {
      expected:null,operation:randomUUID(),
      change:{transfer:{stage:"initial",...(caseVersion(edition,"initial")?{caseVersion:2 as const}:{}),first:{prediction:1,mechanism:0,assisted:false,before:0,explanation:"Synthetic backup check"}}}
    },new Date(0))!);
    const session=randomUUID();
    rows.career=[{_id:"career@1",events:[
     {op:"start",edition:1,role:"Engineer",company:"Fixture",sections:[{key:"escalate",stage:"initial",minutes:15}]},
     {op:"launch",id:session,index:0},{op:"close",id:session}
    ].map((data,expected)=>({at:new Date([1,2,6][expected]).toISOString(),command:{id:expected?randomUUID():session,expected,action:"mock",data}}))}];
    rows.notes=Array.from({length:160}, (_,i)=>({_id:new mongoose.Types.ObjectId(), title:"Padding "+i,content:""}));
    const filler=size-Buffer.byteLength(JSON.stringify(makeBackup(rows,"mongo")));
    rows.notes.forEach((n,i)=>{n.content="a".repeat(Math.floor(filler/160)+(i<filler%160?1:0));});
    const file=makeBackup(rows,"mongo",{limit:8_000_000});
    assert.equal(Buffer.byteLength(JSON.stringify(file)),size);
    if(size>3_800_000) assert.throws(()=>decodeBackup(file,"mongo"),/transfer limit/);
    const incoming=decodeBackup(file,"mongo",size);
    await mongoose.connect("mongodb://127.0.0.1:"+port+"/historical_"+randomUUID().replaceAll("-","")+"?directConnection=true");
    try {
      const db=mongoose.connection.db!;
      const preview=await planMongoRestore(incoming,size);
      await db.collection("generalnotes").createIndex({content:1},{unique:true});
      await assert.rejects(planMongoRestore(incoming,size,preview.token),{code:11000});
      for(const count of Object.values(await inSnapshot(s=>mongoRows(s,size))))assert.equal(count.length,0);
      await db.collection("generalnotes").dropIndex("content_1");
      await planMongoRestore(incoming,size,preview.token);
      const actual=makeBackup(await inSnapshot(s=>mongoRows(s,size)),"mongo",{limit:size});
      assert.deepEqual(actual.records,file.records);
      assert.deepEqual(actual.historical,file.historical);
      const repeat=await planMongoRestore(incoming,size);
      assert.equal((await planMongoRestore(incoming,size,repeat.token)).report.added,0);
    } finally {await mongoose.disconnect();}
  }
});
