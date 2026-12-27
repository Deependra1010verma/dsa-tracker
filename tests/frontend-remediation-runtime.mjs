import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { available, execute, supportsBrowserContract } from "../dist/api/browser/provider.js";
import { programs } from "../dist/api/browser/tasks.js";
import { connected, browserPilots } from "../dist/api/browser/catalog.js";
import { gradingEdition } from "../dist/api/execution/contract.js";

process.env.CAREER_RECEIPT_KEY=randomBytes(32).toString("hex");
const image=await available(true);
assert.ok(image,"The disposable browser image must be pinned");
assert.ok(supportsBrowserContract("ui-architecture",image));
const ids=process.argv.includes("--connected") ? browserPilots.map(([id])=>id).filter(connected)
  : process.argv.includes("--all")
  ? [...new Set(browserPilots.map(([id])=>id).filter(id=>!connected(id)))]
  : ["ui-architecture","ui-unions","ui-races","ui-radio","ui-focus","ui-promises"];
const run=(id,files) => execute({
  id, runtime:"browser", edition:gradingEdition(id), mode:"submit",
  source:{files,input:""},op:randomUUID(),
},image,new AbortController().signal);
const failures=[];
const concurrency=process.argv.includes("--connected")?1:3;
for(let index=0;index<ids.length;index+=concurrency){
  const outcomes=await Promise.allSettled(ids.slice(index,index+concurrency).map(async id=>{
    const task=programs.get(id);
    const good=await run(id,task.reference);
    assert.equal(good.status,"accepted",id+" "+JSON.stringify(good).slice(0,280));
    if(id==="ui-architecture"){
      assert.equal(gradingEdition(id),2);
      const preview=await execute({
        id,runtime:"browser",edition:gradingEdition(id),mode:"custom",
        source:{files:task.reference,input:""},op:randomUUID(),
      },image,new AbortController().signal,{width:768,actions:[]});
      assert.ok(preview.frame,"The current edition remains available in interactive preview");
      const path="Solution.tsx";
      const current=task.reference[path];
      const wrong=current.replace("(a.amount - b.amount) * (asc ? 1 : -1)","(a.amount - b.amount) * (asc ? 1 : -1) || b.id.localeCompare(a.id)");
      assert.notEqual(wrong,current);
      assert.equal((await run(id,{...task.reference,[path]:wrong})).status,"wrong");
      const alternate=current.replace("(a.amount - b.amount) * (asc ? 1 : -1)","asc ? a.amount - b.amount : b.amount - a.amount");
      assert.notEqual(alternate,current);
      assert.equal((await run(id,{...task.reference,[path]:alternate})).status,"accepted");
    }
    console.log(id,"passed browser submission");
  }));
  outcomes.forEach(r=>{if(r.status==="rejected")failures.push(r.reason.message);});
}
assert.deepEqual(failures,[]);
