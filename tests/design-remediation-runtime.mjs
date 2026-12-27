import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { allPilots, gradingEdition } from "../dist/api/execution/contract.js";
import { spec } from "../dist/api/execution/java.js";

const adapter = new JavaContainer(process.env.CAREER_IMAGE ?? "");
const targeted = ["adapter","proxy","template-method","desk-responsibilities","change-desk-responsibilities","desk-kit","change-desk-kit","desk-commands","change-desk-commands"];
const ids=process.argv.includes("--all")
  ? allPilots.filter(([,topic])=>topic.startsWith("lld:")).map(([id])=>id)
  : targeted;
async function check(id) {
  const task = spec(id);
  const run = files => adapter.execute({
    runtime:"java21", id, mode:"submit", source:{files,input:task.sample[0]},
    op:randomUUID(),edition:gradingEdition(id),
  },new AbortController().signal);
  const defective = await run(task.starter.files);
  assert.ok(["wrong","runtime"].includes(defective.status),id+" starter "+JSON.stringify(defective));
  assert.equal((await run(task.reference)).status,"accepted",id);
  if(id==="template-method"){
    assert.equal(gradingEdition(id),2);
    const filename="Main.java";
    const early = task.reference[filename].replace(
      /if\(s\.isBlank\(\)\)throw new IllegalArgumentException\(\);/,
      "if(s.isBlank()){convert(s);throw new IllegalArgumentException();}",
    );
    assert.notEqual(early,task.reference[filename]);
    assert.equal((await run({[filename]:early})).status,"wrong");
  }
  console.log(id,"isolated reference accepted and defective implementation rejected");
}

const errors=[];
for(let index=0;index<ids.length;index+=4){
  const results=await Promise.allSettled(ids.slice(index,index+4).map(check));
  results.forEach((result,within)=>{
    if(result.status==="rejected"){
      errors.push(ids[index+within]);
      console.error("FAIL",ids[index+within],result.reason.message);
    }
  });
}
assert.deepEqual(errors,[]);
