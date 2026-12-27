import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test", USERNAME:"", PASSWORD:"", JWT_SECRET:"", SESSION_SECRET:"",
  VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"", RAILWAY_ENVIRONMENT:"", DSA_DEMO:"",
  PREVIEW_MONGODB_URI:"", MONGODB_URI:"", DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"systems-closure", LOGIN_PASSWORD:password,
});

const { revisedCase } = await import("../dist/api/theory/reassessment.js");
const { designRecoverySkills, persistenceRecoverySkills, springRecoverySkills, systemsRecoverySkills } =
  await import("../dist/api/theory/recoverySkills.js");
const families = Object.keys({ ...persistenceRecoverySkills, ...springRecoverySkills, ...systemsRecoverySkills, ...designRecoverySkills });
const cases = families.flatMap(ref => ["repair","reassessment","delayed","retention"].map(stage=>[ref,stage]));
cases.push(["flow.events@1","initial"]);
for (const directory of ["dist/web/assets","dist/theory-lab/assets"]) {
  const scripts=(await readdir(directory)).filter(name=>name.endsWith(".js"));
  assert.ok(scripts.length,directory);
  const bundle=(await Promise.all(scripts.map(name=>readFile(directory+"/"+name,"utf8")))).join("\n");
  for (const [ref,stage] of cases) {
    const entry=revisedCase(ref,stage);
    const label=directory+" "+ref+"/"+stage;
    assert.ok(entry,label);
    assert.ok(!bundle.includes(entry.prompt.question),label+" exposes a protected stem");
    assert.ok(!bundle.includes(entry.detail),label+" exposes protected feedback");
  }
}

const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const notes=process.env.SYSTEMS_CLOSURE_SHOTS;
if(notes)await mkdir(notes,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const errors=[];
try {
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:930},
      isMobile:width===390,hasTouch:width===390,reducedMotion:"reduce"});
    page.setDefaultTimeout(10000);
    page.on("pageerror",e=>errors.push(e.message));
    const button=name=>page.getByRole("button",{name,exact:true});
    const visit=hash=>page.goto(base+hash);
    async function inspect(target,name){
      await target.evaluate(el=>{
        el.scrollIntoView({block:"start"});
        window.scrollBy(0,-92);
      });
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
      if(notes)await page.screenshot({path:notes+"/"+name+"-"+width+".png",animations:"disabled"});
    }
    await visit("#learn/topic/os:processes/overview");
    await page.getByLabel("Username").fill("systems-closure");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await inspect(page.getByText("Why an operating system exists",{exact:true}),"os-foundations");
    await visit("#learn/topic/os:syscalls/overview");
    const prerequisites=page.getByText("Prerequisites and sources",{exact:true});
    await prerequisites.press("Enter");
    await prerequisites.locator("..").getByRole("link",{name:"Processes and address spaces"}).click();
    await page.waitForURL("**/os:processes/**");
    await page.goBack();
    await page.waitForURL("**/os:syscalls/overview");
    await visit("#learn/topic/os:deadlock/simulate");
    const scenario=page.getByLabel("Simulation scenario");
    const next=button("Next step");
    await scenario.selectOption("2");
    await next.click();
    await next.click();
    await next.click();
    await page.getByText("Safe order: B → A",{exact:true}).first().waitFor();
    await page.reload();
    await page.getByText("Safe order: B → A",{exact:true}).first().waitFor();
    assert.equal(await scenario.inputValue(),"2");
    await scenario.selectOption("3");
    await next.click();
    await next.click();
    await page.getByRole("heading",{name:"No safe sequence",exact:true}).waitFor();
    await inspect(page.getByRole("heading",{name:"No safe sequence",exact:true}),"safe-allocation");

    await visit("#learn/topic/net:net-interview/overview");
    const trace=page.getByText("Follow the receipt before choosing a fix",{exact:true});
    await trace.click();
    await inspect(trace,"request-lesson");
    await page.getByRole("link",{name:/Step through the receipt timeline/}).click();
    await scenario.selectOption("12");
    for(let i=0;i<3;i++)await next.click();
    await page.getByText(/No HTTP request was sent in this trace/).waitFor();
    await scenario.selectOption("13");
    for(let i=0;i<6;i++)await next.click();
    await page.getByText(/Age: 42 · wrong language/).first().waitFor();
    await scenario.selectOption("14");
    for(let i=0;i<8;i++)await next.click();
    const commit=page.getByText(/COMMIT 560 ms/).first();
    await inspect(commit,"request-commit");
    await visit("#practice?topic=net%3Anet-interview");
    await page.getByText(/Reassessment/).first().waitFor();

    await visit("#dsa");
    const foundations=page.getByText("Algorithm reasoning foundations",{exact:true});
    await foundations.click();
    const growth=page.getByText("Distinguish growth bounds and input cases",{exact:true});
    await growth.click();
    await growth.locator("..").getByText("Compare reasoning",{exact:true}).click();
    await page.getByText(/A membership scan stops at the first match/).waitFor();
    await inspect(foundations,"dsa-foundations");
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Desktop and mobile verified OS foundations, safe-state reload, three receipt boundaries, Practice Hub and DSA reasoning.");
} finally {
  await browser.close();
  server.close();
}
