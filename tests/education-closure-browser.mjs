import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { practiceRubrics } from "../dist/api/career/rubrics.js";
import { frontendRecoverySkills } from "../dist/api/theory/recoverySkills.js";
import { revisedCase } from "../dist/api/theory/reassessment.js";

const rubricIds=["stores","framing","filecommit","jupiter","doubles","incident","heaplab","capacity","receiptbatch"]
  .map(key=>"java:"+key).concat("hibernate:pool");
const privateTexts=[
  ...rubricIds.map(id=>[id,practiceRubrics[id]]),
  ...Object.keys(frontendRecoverySkills).flatMap(ref=>
    ["repair","reassessment","delayed","retention"].flatMap(stage=>{
      const row = revisedCase(ref,stage);
      return [[ref+"/"+stage+"/prompt",row?.prompt.question],[ref+"/"+stage+"/feedback",row?.detail]];
    })),
];
for(const directory of ["dist/web/assets","dist/theory-lab/assets"]){
  const files=(await readdir(directory)).filter(name=>name.endsWith(".js"));
  assert.ok(files.length,directory);
  const bundle=(await Promise.all(files.map(file=>readFile(directory+"/"+file,"utf8")))).join("\n");
  for(const [id,value] of privateTexts){
    assert.ok(value,id);
    assert.ok(!bundle.includes(value)&&!bundle.includes(JSON.stringify(value).slice(1,-1)),directory+" exposes "+id);
  }
}
console.log("Both browser builds omit",privateTexts.length,"protected strings.");

const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test",USERNAME:"",PASSWORD:"",JWT_SECRET:"",SESSION_SECRET:"",
  VERCEL:"",VERCEL_ENV:"",VERCEL_TARGET_ENV:"",RAILWAY_ENVIRONMENT:"",DSA_DEMO:"",
  MONGODB_URI:"",PREVIEW_MONGODB_URI:"",DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"education-closure",LOGIN_PASSWORD:password,
});
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const output=process.env.EDUCATION_SHOTS;
if(output)await mkdir(output,{recursive:true});
let browser;
try{
  browser=await chromium.launch({channel:"chrome"});
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:930},isMobile:width===390,hasTouch:width===390,reducedMotion:"reduce"});
    page.setDefaultTimeout(9000);
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const visit=hash=>page.goto(base+hash);
    const exact=label=>page.getByText(label,{exact:true});
    async function examine(name,scope,head){
      await head.scrollIntoViewIfNeeded();
      await head.evaluate(node=>{node.scrollIntoView({block:"start"});window.scrollBy(0,-100);});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
      if(process.env.DSA_AXE_PATH){
        await page.addScriptTag({path:process.env.DSA_AXE_PATH});
        const violations=await page.evaluate(async selector=>(await window.axe.run(selector)).violations.map(row=>[row.id,row.nodes.map(node=>node.target)]),scope);
        assert.deepEqual(violations,[],name);
      }
      if(output)await page.screenshot({path:output+"/"+name+"-"+width+".png",animations:"disabled"});
    }
    await visit("#theory/java/java:types/interview");
    await page.getByLabel("Username").fill("education-closure");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await page.locator(".topic-guide summary").press("Enter");
    const chapter=page.locator('a[href="#learn/topic/java:types/begin-values"]').first();
    await chapter.click();
    assert.equal(new URL(page.url()).hash,"#learn/topic/java:types/begin-values");
    await page.reload();
    await page.locator(".foundation-lesson").waitFor();
    await page.goBack();
    await page.locator(".topic-guide summary").waitFor();
    await visit("#learn/topic/frontend:rendering/overview");
    const explanation=exact("Explain this in an interview");
    await explanation.press("Enter");
    await examine("frontend","main",explanation);
    await visit("#practice?topic=frontend%3Afocus");
    await page.getByText(/Reassessment/).first().waitFor();
    await visit("#career/projects/fde");
    await exact("Seven short lessons · English and Hinglish").click();
    const data=exact("4. Data and automation");
    await data.click();
    const workshop=exact("Run the receipt import workshop locally");
    await workshop.click();
    const download=page.getByRole("link",{name:"Download the Python workshop"});
    assert.equal(await download.getAttribute("download"),"receipt_import.py");
    const [file]=await Promise.all([page.waitForEvent("download"),download.click()]);
    assert.match(await readFile(await file.path(),"utf8"),/def parse_row/);
    await examine("python",".fieldwork",workshop);
    await data.click();
    const ai=exact("5. Applied AI · optional extension");
    await ai.click();
    await page.getByLabel("Response",{exact:true}).selectOption({label:"Conflicting policies"});
    await exact("Inspect source evidence").click();
    await exact("Route to manual review").click();
    await page.getByRole("status").filter({hasText:"Appropriate."}).waitFor();
    await examine("applied-ai",".fieldwork",ai);
    await visit("#career/interviews");
    const star=exact("Prepare an introduction or a STAR response");
    await star.click();
    await page.getByRole("button",{name:"Use STAR framework"}).click();
    const draft=page.getByLabel("Rehearsal draft on this device");
    assert.match(await draft.inputValue(),/Action: \[what I did and why\]/);
    await examine("interview","main",star);
    await draft.fill("Synthetic project rehearsal");
    await page.reload();
    await star.click();
    assert.equal(await draft.inputValue(),"Synthetic project rehearsal");
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Desktop and mobile passed the Java chapter, frontend recovery navigation, Python download, AI conflict and STAR practice.");
}finally{
  await browser?.close();
  server.close();
}
