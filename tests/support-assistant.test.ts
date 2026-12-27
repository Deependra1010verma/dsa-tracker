import assert from "node:assert/strict";
import {test} from "node:test";
import {assistantCases,compareRetrieval,disposition,summarizeAssistant,visiblePolicies} from "../src/learning/supportAssistant";

test("Synthetic assistant compares lexical and vector candidates after scope filtering",()=>{
  const ground=assistantCases[0];
  assert.deepEqual(compareRetrieval(ground),{keyword:[],vector:["A/P2"],relevant:"A/P2"});
  assert.deepEqual(visiblePolicies(ground).map(row=>row.id),["A/P2"]);
  assert.deepEqual(compareRetrieval(assistantCases[4]).vector,["A/P2","A/P3"]);
});
test("Disposition gates require scope, current and consistent evidence and valid output",()=>{
  for(const entry of assistantCases) assert.equal(disposition(entry).decision,entry.expected,entry.id);
  assert.deepEqual(summarizeAssistant(),{correct:8,falseApprovals:0,total:8,p95:3000});
});
