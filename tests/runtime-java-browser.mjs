import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {once} from "node:events";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright-core";

const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test",LOGIN_USERNAME:"runtime-browser",LOGIN_PASSWORD:password,
  MONGODB_URI:"",PREVIEW_MONGODB_URI:"",USERNAME:"",PASSWORD:"",JWT_SECRET:"",
  SESSION_SECRET:"",VERCEL:"",VERCEL_ENV:"",VERCEL_TARGET_ENV:"",
  RAILWAY_ENVIRONMENT:"",DSA_DEMO:"",DOTENV_CONFIG_PATH:"/dev/null",
});
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const shots=process.env.RUNTIME_SHOTS;
if(shots) await mkdir(shots,{recursive:true});
let browser;
try {
  browser=await chromium.launch({channel:"chrome"});
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.goto(base+"#learn/topic/java:atomicity/overview");
    await page.getByLabel("Username").fill("runtime-browser");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await page.getByText("Trace a lost update before choosing a lock",{exact:true}).click();
    await page.getByText("Predict and step through the example",{exact:true}).click();
    for(let i=0;i<4;i++)await page.getByRole("button",{name:"Next step",exact:true}).click();
    await page.getByText(/Final count is 1/).waitFor();
    if(shots)await page.screenshot({path:`${shots}/lost-update-${width}.png`,animations:"disabled"});
    await page.getByLabel("Two increments").selectOption("1");
    for(let i=0;i<3;i++)await page.getByRole("button",{name:"Next step",exact:true}).click();
    await page.getByText(/Final count is 2/).waitFor();
    await page.getByRole("button",{name:"Back one step",exact:true}).click();
    await page.getByRole("button",{name:"Reset trace",exact:true}).click();
    await page.getByText(/^Prerequisites · /).first().click();
    await page.locator(".course-prep").getByRole("link",{name:"Visibility and happens-before",exact:true}).click();
    await page.waitForURL(/java:memory-model\/overview\/reference$/);
    await page.goBack();
    await page.waitForURL(/java:atomicity\/overview$/);

    await page.goto(base+"#learn/topic/java:executors/java-saturation/reference");
    await page.getByRole("button",{name:"Code in Java · Reject work when the executor is full",exact:true}).click();
    await page.locator(".java-work .cm-content").waitFor();
    if(shots)await page.screenshot({path:`${shots}/saturation-${width}.png`,animations:"disabled"});
    await page.getByRole("button",{name:"Return to lesson",exact:true}).click();
    const initial=await page.request.get(base+"api/theory/java.reserve@1/transfer/initial");
    assert.equal(initial.status(),200);
    assert.equal((await initial.json()).review,undefined);
    for(const stage of ["delayed","reassessment","retention"]){
      assert.equal((await page.request.get(base+"api/theory/java.reserve@1/transfer/"+stage)).ok(),false);
    }
    const hub=await page.request.get(base+"api/practice/catalog");
    assert.equal(hub.status(),200);
    const catalog=JSON.stringify(await hub.json());
    for(const [id,key] of [
      ["java-stock-bundle","stock-bundle"],["java-stock-adjust","stock-adjust"],
      ["java-import-owned","import-owned"],["java-import-failure","import-failure"],
    ]){
      assert.ok(catalog.includes("java-runtime@1/"+key),key);
      assert.equal((await page.request.get(base+"api/code/"+id)).status(),403,id);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Desktop/mobile lost-update traces, prerequisite return, runtime workspace and locked assessment stages passed.");
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
