import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { allPilots } from "../dist/api/execution/contract.js";
import { spec } from "../dist/api/execution/java.js";
import { briefs } from "../dist/api/career/external.js";
import { comparisons } from "../dist/api/career/architectureCases.js";
import { patterns } from "../dist/api/learning/patterns.js";
import { patternExample } from "../dist/api/theory/patternFeedback.js";
import { deliveryFeedback } from "../dist/api/theory/deliveryFeedback.js";
import { designRecoverySkills } from "../dist/api/theory/recoverySkills.js";
import { revisedCase } from "../dist/api/theory/reassessment.js";

const protectedText = [
  ...Object.entries(designRecoverySkills).flatMap(([ref]) =>
    ["repair","reassessment","delayed","retention"].flatMap(stage=>{
      const entry=revisedCase(ref,stage);
      assert.ok(entry,ref+"/"+stage);
      return [[ref+"/"+stage+"/prompt",entry.prompt.question],[ref+"/"+stage+"/feedback",entry.detail]];
    })),
  ...Object.entries(briefs).filter(([id])=>/^(lld|hld):/.test(id)).flatMap(([id,b])=>
    [[id+"/change",b.change],[id+"/reference",b.reference]]),
  ...patterns.flatMap(({id})=>{
    const example=patternExample(id);
    return [[id+"/repair",example.repair],[id+"/solution",example.java]];
  }),
  ...Object.entries(deliveryFeedback).flatMap(([id,d])=>[[id+"/answer",d.answer],[id+"/repair",d.repair]]),
  ...Object.entries(comparisons).map(([id,q])=>[id+"/defense",q.defense]),
  ...allPilots.filter(([,topic])=>topic.startsWith("lld:")).map(([id])=>[id+"/judge",spec(id)?.driver]),
].filter(([,value])=>value);
for(const directory of ["dist/web/assets","dist/theory-lab/assets"]){
  const files=(await readdir(directory)).filter(name=>name.endsWith(".js"));
  assert.ok(files.length,directory);
  const bundle=(await Promise.all(files.map(name=>readFile(directory+"/"+name,"utf8")))).join("\n");
  for(const [id,value] of protectedText){
    assert.ok(!bundle.includes(value)&&!bundle.includes(JSON.stringify(value).slice(1,-1)),directory+" exposes "+id);
  }
}
console.log("Verified",protectedText.length,"protected prompts, explanations, changes and grading artifacts in both builds");

const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test",USERNAME:"",PASSWORD:"",JWT_SECRET:"",SESSION_SECRET:"",
  VERCEL:"",VERCEL_ENV:"",VERCEL_TARGET_ENV:"",RAILWAY_ENVIRONMENT:"",DSA_DEMO:"",
  MONGODB_URI:"",PREVIEW_MONGODB_URI:"",DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"design-closure",LOGIN_PASSWORD:password,
});
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const notes=process.env.DESIGN_REMEDIATION_SHOTS;
if(notes)await mkdir(notes,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const errors=[];
try{
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:930},
      isMobile:width===390,hasTouch:width===390,reducedMotion:"reduce"});
    page.setDefaultTimeout(10000);
    page.on("pageerror",e=>errors.push(e.message));
    const visit=hash=>page.goto(base+hash);
    const text=(label)=>page.getByText(label,{exact:true});
    async function capture(name,target){
      await target.evaluate(el=>{
        el.scrollIntoView({block:"start"});
        window.scrollBy(0,-94);
      });
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
      if(notes)await page.screenshot({path:notes+"/"+name+"-"+width+".png",animations:"disabled"});
    }
    await visit("#learn/topic/lld:requirements/overview");
    await page.getByLabel("Username").fill("design-closure");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    const journey=text("From a local hold to an operated service");
    await journey.press("Enter");
    await page.getByRole("link",{name:"Protect the invariant in storage"}).waitFor();
    await capture("connected-project",journey);
    await visit("#learn/topic/hld:estimation/overview");
    const estimate=text("Architecture reasoning and Hinglish");
    await estimate.click();
    await page.getByText(/mean is 30 ms and p95 is 210 ms/).waitFor();
    await capture("capacity",estimate);
    await visit("#learn/topic/devops:release/overview");
    const operator=text("Explain this in an interview");
    await operator.click();
    await page.getByText(/cannot restore dropped data/).waitFor();
    await capture("release",operator);
    for(const ref of ["lld:adapter","hld:cache","devops:incident"]){
      await visit("#practice?topic="+encodeURIComponent(ref));
      await page.getByText(/Reassessment/).first().waitFor();
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Desktop and mobile passed connected project, capacity and release teaching, and Practice Hub recovery discovery.");
}finally{
  await browser.close();
  server.close();
}
