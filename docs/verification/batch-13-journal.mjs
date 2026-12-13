import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import {blank} from "../../src/api/career/contract.ts";
import {replay} from "../../src/api/career/domain.ts";
const at="2026-12-13T00:00:00.000Z";
const journal={_id:"career@1",events:[]};
const append=(j,action,data)=>j.events.push({at,command:{id:randomUUID(),expected:j.events.length,action,data}});
for(let i=0;i<2499;i++) append(journal,"availability",blank().availability);
for(const n of [2499,2500,2501]){
  assert.equal(journal.events.length,n);
  if(n>2500)assert.throws(()=>replay(journal),/size/);
  else {assert.deepEqual(replay(journal).availability,blank().availability);append(journal,"availability",blank().availability);}
}
const large={_id:"career@1",events:[]};
const key=randomUUID();
for(let i=0;i<900;i++)append(large,"item",{kind:"project",key,archived:false,values:{Name:"Capacity",Visibility:"Private",Objective:""}});
let left=2000000-Buffer.byteLength(JSON.stringify(large));
for(const event of large.events){const take=Math.min(2399,left);event.command.data.values.Objective="a".repeat(take);left-=take;}
assert.equal(left,0);assert.equal(Buffer.byteLength(JSON.stringify(large)),2000000);assert.equal(replay(large).items[0].id,key);
large.events[0].command.data.values.Objective+="b";assert.equal(Buffer.byteLength(JSON.stringify(large)),2000001);
assert.throws(()=>replay(large),/size/);
console.log("2499/2500 events readable, 2501 refused; 2000000 bytes readable, 2000001 refused.");
