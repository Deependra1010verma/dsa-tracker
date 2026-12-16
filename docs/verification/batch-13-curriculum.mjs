// Structural coverage. Technical/editorial judgments are recorded separately in the release report.
import assert from "node:assert/strict";
import curriculum from "../../src/api/tutor/catalog.ts";
import { bank } from "../../src/api/career/domain.ts";
import { javaConcepts } from "../../src/theory/java/pathContent.ts";
import { databaseConcepts } from "../../src/theory/database/content.ts";
import { systemsConcepts } from "../../src/theory/systems/content.ts";
import { springConcepts } from "../../src/theory/spring/content.ts";
import { designConcepts } from "../../src/theory/design/content.ts";
import { devopsConcepts } from "../../src/theory/devops/content.ts";
import { frontendConcepts } from "../../src/theory/frontend/content.ts";
const all=[...javaConcepts,...databaseConcepts,...systemsConcepts,...springConcepts,...designConcepts,...devopsConcepts,...frontendConcepts];
assert.equal(all.length,239);assert.equal(new Set(all.map(x=>x.id)).size,239);
assert.deepEqual(all.map(x=>x.id).sort(),curriculum.map(x=>x.id).sort());
const stats={};let pairs=0;
for(const x of all){
  const row=curriculum.find(c=>c.id===x.id);
  const question=bank.get(x.id);
  assert.equal(x.prompt??x.interview,question.prompt);
  assert.equal(x.principle??x.lesson??x.explanation??x.why,question.teaching);
  assert.equal(question.kind,"public-practice");assert.notEqual(question.referenceText,question.teaching);
  if(x.id.startsWith("frontend:")) assert.ok(x.why && x.tradeoff && x.mistake);
  else assert.ok(x.example||x.pitfall||x.misconception);
  assert.ok(x.sources.length);
  assert.deepEqual(row.prereqs,question.prereqs);
  assert.ok(row.prereqs.every(id=>curriculum.some(r=>r.id===id)));
  const diagram=x.visual??x.diagram;
  assert.ok(diagram.result && diagram.labels.length<=4 && diagram.labels.every(Boolean));
  const vertices=new Set(diagram.links.flat());
  assert.equal(vertices.size,diagram.labels.length);
  assert.ok([...vertices].every(v=>Number.isInteger(v) && v>=0 && v<diagram.labels.length));
  if(JSON.stringify(diagram.links)==="[[0,1],[2,3]]") pairs++;
  const area=x.id.split(":")[0];stats[area]=(stats[area]??0)+1;
}
console.log(stats,"objectives;",pairs,"use the two-pair comparison topology.");
