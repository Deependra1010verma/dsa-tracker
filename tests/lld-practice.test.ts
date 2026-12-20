import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {sqlCard} from "../src/api/theory/sqlFeedback";
import {changeHub,validHub} from "../src/api/learning/hubStore";
import {patterns} from "../src/api/learning/patterns";
import {designChapter} from "../src/api/learning/designTrace";

test("Each design exercise and debugging variant unlocks only its own example",()=>{
 assert.equal(new Set(patterns.map(p=>p.id)).size,23);
 for(const {id} of patterns)for(const mode of ["write","debug"]){
  const key=id+"/"+mode;
  assert.equal(sqlCard(key,null)!.reference,undefined);
  const state=changeHub(null,{action:"sql",id:key,answer:"Compare one boundary case",operation:randomUUID()})!;
  assert.ok(validHub(state));
  assert.ok(sqlCard(key,state)!.reference);
  assert.equal(sqlCard(id+(mode==="write"?"/debug":"/write"),state)!.reference,undefined);
 }
});
test("Design chapter bounds include only calls available for each class",()=>{
 for(const n of [-1,0.2,5,13,21,27,35,43,48])assert.ok(!designChapter(n));
 for(const n of [0,4,12,20,24,26,34,42])assert.ok(designChapter(n));
});
