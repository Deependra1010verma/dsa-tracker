import { architectures } from "../../src/api/learning/architecture.ts";
import {briefs} from "../../src/api/career/external.ts";
import {cases as decisions} from "../../src/api/career/defenses.ts";
import {paths as incidentPaths} from "../../src/api/engineering/production.ts";
import {cases as incidents,compare} from "../../src/api/engineering/cases.ts";
import {allCases as cases} from "../../src/api/dsaChallenge/mixedFeedback.ts";
// Build both browser targets first. Check every emitted file, including maps and copied public assets.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { bank } from "../../src/api/career/domain.ts";
import { privateModules } from "../../scripts/private-assessments.ts";
import { caseFile } from "../../src/api/theory/javaFeedback.ts";
import { pilotRoutes, studioRoutes } from "../../src/api/theory/javaPilot.ts";
const entries = [...bank.values()];
assert.equal(entries.length,257);
assert.equal(new Set(entries.map(q=>q.referenceText)).size,257);
assert.equal(entries.filter(q=>q.kind==="public-practice").length,249);
assert.equal(entries.filter(q=>q.kind==="protected-case").length,8);
// The system design board presents these problem statements before an attempt.
// Only an exact topic and prompt match may appear in the main web bundle.
const publicPrompts = new Map(architectures.map(row => [row.topic,row.stem]));
assert.equal(publicPrompts.size,17);
async function files(dir) {
  const paths = await readdir(dir,{withFileTypes:true});
  return (await Promise.all(paths.map(p=>p.isDirectory()?files(join(dir,p.name)):join(dir,p.name)))).flat();
}
for (const dir of ["dist/web","dist/theory-lab"]) {
  const paths = await files(dir);
  let contents = "";
  for(const file of paths) {
    const text = await readFile(file,"utf8");
    if(file.endsWith(".map")) {
      const {sources} = JSON.parse(text);
      for(const path of sources) for (const id of privateModules.filter(m=>!m.includes("*")))
        assert.ok(!path.includes("/src/api/"+id+"."), file+" imports "+id);
    }
    contents += "\n" + text.replace(/\\u([0-9A-Fa-f]{4})/g,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
  }
  const includes = value => contents.includes(value) || contents.includes(JSON.stringify(value).slice(1,-1));
  assert.ok(contents.includes("CareerOS") || contents.includes("Theory Studio"), "empty or wrong target");
  for(const [id,b] of Object.entries(briefs)) {
    if (dir === "dist/web" && publicPrompts.has(id)) {
      assert.equal(b.stem,publicPrompts.get(id));
      assert.ok(includes(b.stem),"Missing public design prompt "+id);
    } else assert.equal(includes(b.stem),false,"External prompt "+id+" in "+dir);
    for(const value of [b.hint,...[b.runHint,b.reference].filter(Boolean),b.change,b.changeHint,b.comparison,b.repair,...b.acceptance,...b.options.flat()])
      assert.equal(includes(value),false,"External rehearsal "+id+" in "+dir);
  }
  for(const [id,c] of Object.entries(decisions))
    for(const value of [c.stem,c.hint,c.repair,...c.branches.flat()])
      assert.equal(includes(value),false,"Private interview decision "+id+" in "+dir);
  for (const q of entries) {
    assert.equal(includes(q.referenceText),false,"Private rubric "+q.id+" in "+dir);
    // Test parts as well as entire values to catch strings split into separate serialized fields.
    for(const fragment of q.referenceText.split(/(?<=[.!?])\s+/).filter(s=>s.length>=60))
      assert.equal(includes(fragment),false,"Private rubric sentence "+q.id+" in "+dir);
  }
  for(const ref of Object.keys({...pilotRoutes,...studioRoutes})) {
    for(const stage of ["initial","delayed"]) {
      for(let mechanism=0;mechanism<3;mechanism++) {
        const attempt={at:new Date(0).toISOString(),first:{mechanism,prediction:0}};
        const {prompt,review}=caseFile(ref,stage,{pilot:{initial:attempt,delayed:attempt}},Date.now());
        for(const fragment of [prompt.question,review.detail,review.revisit]) {
          assert.equal(includes(fragment),false,"Protected Java case in "+dir+" ("+ref+"/"+stage+")");
        }
      }
    }
  }
  console.log(dir,"no protected transfer, explanation or remediation strings from "+(2*Object.keys({...pilotRoutes,...studioRoutes}).length)+" private cases");
  for(const item of cases)for(const fragment of [item.prompt,...item.choices,item.worked,item.complexity,item.repair])
    assert.equal(includes(fragment),false,"Mixed practice private material in "+dir);
  console.log(dir,"69 mixed prompts, options, worked explanations, costs and remediation withheld");
  for (const model of Object.values(incidentPaths)) for (const [step] of model.frames)
    assert.equal(includes(step),false,"Private failure timeline in "+dir);
  for (const lab of Object.values(incidents)) {
    for(const fragment of [lab.starter,lab.assignment,lab.return.title])
      assert.equal(includes(fragment),false,"Private implementation or return in "+dir);
  }
  for (const lab of Object.values(incidents)) for (const task of [lab.initial,lab.return]) {
    if(task.board)for(const text of [task.brief,...task.board.files.flatMap(file=>file.lines.filter(line=>line.length>32)),...task.board.claims,task.board.coverage,...task.repair,...task.board.events.map(e=>e[4]).filter(s=>s.length>20)])
      assert.equal(includes(text),false,"Private investigation data in "+dir);
    for(const value of [task.code,task.trace,task.hint,task.explanation,task.alternative,task.verify,task.reflection,...task.probe])
      assert.equal(includes(value),false,"Engineering assessment material in "+dir);
  }
  for (const id of Object.keys(incidents)) for (const second of [true,false])
    assert.equal(includes(compare(id,second).name),false,"Engineering comparison in "+dir);
  console.log(dir,Object.keys(incidents).length*2,"engineering cases and reviews withheld");
  const publicCount=entries.filter(q=>q.teaching && includes(q.teaching)).length;
  console.log(dir,paths.length,"files checked;",publicCount,"public teaching explanations; 0 of 257 protected rubric values or long sentences.");
  if(dir === "dist/web") assert.equal(publicCount,249);
}

// Positive control exercises the actual Vite graph hook on a browser entry with a private dependency.
const {build}=await import("vite");
const {assessmentBoundary}=await import("../../scripts/private-assessments.ts");
await assert.rejects(build({
  configFile:false,logLevel:"silent",
  plugins:[assessmentBoundary(),{
    name:"private-boundary-control",
    resolveId(id){if(id==="private-boundary-entry") return "\0private-boundary-entry";},
    load(id){if(id==="\0private-boundary-entry") return 'export {practiceRubrics} from "/src/api/career/rubrics.ts";';},
  }],
  build:{write:false,rollupOptions:{input:"private-boundary-entry"}},
}),/Private assessment module included/);
console.log("Browser build rejected the private-module positive control before emission.");

const {resolveConfig,isFileServingAllowed}=await import("vite");
for(const configFile of ["vite.config.ts","scripts/theory-vite.mjs"]){
  const config=await resolveConfig({configFile,envFile:false},"serve");
  for(const path of ["src/api/career/rubrics.ts","dist/api/career/rubrics.js","docs/sprint-batch-13-release.md","tests/deployment.test.ts"])
    assert.equal(isFileServingAllowed(config,join(process.cwd(),path)),false,"Private file eligible for development serving: "+path);
}
console.log("Both local frontend configurations exclude private source, server output, fixtures and operator documents.");
