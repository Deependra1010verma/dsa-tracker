// Build both browser targets first. Check every emitted file, including maps and copied public assets.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { bank } from "../../src/api/career/domain.ts";
import { privateModules } from "../../scripts/private-assessments.ts";
const entries = [...bank.values()];
assert.equal(entries.length,223);
assert.equal(new Set(entries.map(q=>q.referenceText)).size,223);
assert.equal(entries.filter(q=>q.kind==="public-practice").length,215);
assert.equal(entries.filter(q=>q.kind==="protected-case").length,8);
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
  for (const q of entries) {
    assert.equal(includes(q.referenceText),false,"Private rubric "+q.id+" in "+dir);
    // Test parts as well as entire values to catch strings split into separate serialized fields.
    for(const fragment of q.referenceText.split(/(?<=[.!?])\s+/).filter(s=>s.length>=60))
      assert.equal(includes(fragment),false,"Private rubric sentence "+q.id+" in "+dir);
  }
  const publicCount=entries.filter(q=>q.teaching && includes(q.teaching)).length;
  console.log(dir,paths.length,"files checked;",publicCount,"public teaching explanations; 0 of 223 protected rubric values or long sentences.");
  if(dir === "dist/web") assert.equal(publicCount,215);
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
