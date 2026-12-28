// Compare complete inventories locally. Emit only identities and counts, never keys.
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import {brotliDecompressSync} from "node:zlib";

// Compare delivered bytes with exactly the assets inspected below.
const assets="dist/web/assets/";
const encoded=readdirSync(assets).filter(file=>file.endsWith(".br"));
assert.ok(encoded.length>0);
for(const file of encoded)assert.deepEqual(brotliDecompressSync(readFileSync(assets+file)),readFileSync(assets+file.slice(0,-3)),file);
console.log("Verified compressed assets",encoded.length);
import { visibleItems, canonical } from "../src/api/learning/practiceCatalog.ts";
import { contracts, material, questions } from "../docs/question-audit-inventory.mts";
import { practiceRubrics } from "../src/api/career/rubrics.ts";
import { revisedSkills, stages, caseVersion } from "../src/api/theory/assessmentPolicy.ts";
import { revisedCase } from "../src/api/theory/reassessment.ts";

import {programs} from "../src/api/learning/keyBuild.ts";
import {publicLessons} from "../scripts/public-lessons.ts";

const pool=new Map();
const lessonModule=await import("data:text/javascript;base64,"+Buffer.from(publicLessons()).toString("base64"));
for(const lesson of Object.values(lessonModule.lessons))for(const variants of Object.values(lesson.exercises))
  for(const exercise of variants)for(const key of ["expected","solutionSource","explanation","recallAnswer"])
    assert.ok(!Object.hasOwn(exercise,key));
for(const [id,row] of Object.entries(programs))add(id,"implementation",row.solution);
function add(id,key,value){
  if(value==null) return;
  if(typeof value==="object"){
    for(const item of Object.values(value))add(id,key,item);
    return;
  }
  if(typeof value!=="string"||!value.trim())return;
  if(!pool.has(value))pool.set(value,[]);
  pool.get(value).push([id,key]);
}
const guarded=visibleItems.filter(q=>canonical.get(q.id)?.protected);
for(const q of guarded){
  for(const edition of questions.some(row=>row.id===q.id)?[false,true]:[true]){
    const m=material(q,edition);
    if(m?.options&&m.answer)add(q.id,"paired-key",JSON.stringify([m.options,m.answer]));
    for(const key of ["answer","explanation","reference","expected","branches","change","test","alt","recall","followUps"])add(q.id,key,m?.[key]);
  }
}
for(const [id,text] of Object.entries(practiceRubrics))add(id,"rubric",text);
for(const ref of Object.keys(revisedSkills))for(const stage of stages){
  if(!caseVersion(ref,stage))continue;
  const c=revisedCase(ref,stage);
  assert.ok(c,ref+"/"+stage);
  add(ref+"/"+stage,"prompt",c.prompt.question);
  add(ref+"/"+stage,"feedback",c.detail);
}
for(const {id,task} of contracts.values()){
  add(id,"checks",task.checks);
  if(task.checks?.length)add(id,"fixture-pairs",JSON.stringify(task.checks));
  add(id,"driver",task.driver);
  add(id,"sql",task.sql);
  for(const [file,body] of Object.entries(task.reference??{}))
    if(body!==task.starter.files[file])add(id,"implementation",body);
}
console.log({guarded:guarded.length,rubrics:Object.keys(practiceRubrics).length,families:Object.keys(revisedSkills).length,contracts:contracts.size,distinct:pool.size});
for(const root of ["dist/web","dist/theory-lab"]){
  const files=readdirSync(root,{recursive:true}).filter(f=>/\.(js|html|map|json)$/.test(f));
  assert.ok(files.length);
  const bundle=files.map(f=>readFileSync(root+"/"+f,"utf8")).join("\n");
  const hits=[];
  const shortMatches=[];
  const sensitive=["implementation","feedback","rubric","prompt","driver","fixture-pairs","paired-key","reference"];
  for(const [s,owners] of pool){

    if(!bundle.includes(s)&&!bundle.includes(JSON.stringify(s).slice(1,-1)))continue;
    if(s.length<24)shortMatches.push(owners[0]);
    else {
      hits.push(owners[0]);
      for(const [id,key] of owners){
        // This truth-table fact is explicitly taught in DatabaseWalkthrough.
        if(id==="flow.nulls@1/delayed"&&s==="UNKNOWN OR TRUE gives TRUE.")continue;
        if(sensitive.includes(key))assert.fail(root+" includes "+id+" "+key);
      }
    }
  }
  console.log(root,files.length,"hits",hits.length,Object.fromEntries(Object.entries(Object.groupBy(hits,x=>x[1])).map(([k,v])=>[k,v.length])));
  console.log("Non-distinct short matches",shortMatches.length);
  if(root==="dist/web"){
    // Reviewed collisions are public options, lab titles, a SELECT example and
    // three facts already explained by interactive teaching.
    const limits={explanation:3,answer:15,checks:57,sql:1};
    for(const [key,rows] of Object.entries(Object.groupBy(hits,x=>x[1])))
      assert.ok(rows.length<=(limits[key]??0),"Review shared "+key+" strings");
  }
  else assert.equal(hits.length,0);
}
