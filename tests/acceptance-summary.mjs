// Summarize append-only trials, including failed or superseded probes.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {contracts} from "../docs/question-audit-inventory.mts";
const dir="docs/verification/49p/";
// A superseded worker may finish after a replacement probe. Match the
// actual sources selected by a complete CHECK_ONLY pass before reporting.
const selected=JSON.parse(readFileSync(dir+"selected.json","utf8"));
assert.equal(Object.keys(selected).length,contracts.size*2+3);
const results=[],retry=[],pending=[];
for(const [engine,items] of Object.entries(Object.groupBy([...contracts.values()],c=>c.category))){
  const history=readFileSync(dir+engine+".jsonl","utf8").trim().split("\n").map(line=>JSON.parse(line));
  const last=new Map();
  for(const row of history){
    const key=row.id+"/"+row.kind;
    assert.equal(row.engine,engine);
    assert.equal(contracts.get(row.id)?.category,engine);
    assert.match(row.fingerprint,/^[a-f0-9]{64}$/);
    assert.match(row.build,/^[a-f0-9]{64}$/);
    if(selected[engine+"/"+key]!==row.fingerprint){
      retry.push([engine,key,row.status,row.failure??"superseded"]);
      continue;
    }
    const earlier=last.get(key);
    if(earlier){
      assert.ok(earlier.fingerprint!==row.fingerprint||earlier.outcome!=="pass","Duplicate pass "+key);
      retry.push([engine,key,earlier.status,earlier.failure??"superseded"]);
    }
    last.set(key,row);
  }
  for(const {id,topic} of items){
    const kinds=["reference","defect"];
    if(id==="sum"||id==="java-inventory-race")kinds.push("alternative");
    if(id==="java-inventory-race")kinds.push("race");
    const fields={engine,id,topic};
    for(const kind of kinds){
      const row=last.get(id+"/"+kind);
      const defect=kind==="defect"||kind==="race";
      const valid=row?.outcome==="pass"&&!row.failure&&(defect?
        row.status==="wrong"||(engine==="sql"&&row.status==="sample")||
        (row.status==="runtime"&&!!row.diagnostic):
        row.status===(engine==="sql"?"passed":"accepted"));
      if(!valid)pending.push([id,kind,row?.status??"missing"]);
      fields[kind]=row?.status??"missing";
      fields[kind+"Ms"]=row?.ms;
      if(row?.connected)fields.connected=true;
      last.delete(id+"/"+kind);
    }
    results.push(fields);
  }
  assert.equal(last.size,0);
}
console.log({contracts:results.length,superseded:retry.length,pending:pending.length});
if(pending.length){
  console.log(pending.filter(x=>x[2]!=="missing").slice(0,20));
  process.exitCode=1;
}else{
  const labels=["engine","id","topic","reference","referenceMs","defect","defectMs","alternative","alternativeMs","race","raceMs","connected"];
  writeFileSync(dir+"results.csv",[labels.join(","),...results.map(r=>labels.map(k=>r[k]??"").join(","))].join("\n")+"\n");
}
