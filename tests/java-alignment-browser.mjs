import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49g_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
import {setTimeout as delay} from "node:timers/promises";

let browser;
const errors=[];
const root="#practice";


const buttons=(p,name)=>p.getByRole("button",{name,exact:true});
async function open(width,hash=root) {
  const p=await browser.newPage({viewport:{width,height:width===390?844:960},isMobile:width===390,hasTouch:width===390});
  p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.status()>=500)console.log(r.status(),new URL(r.url()).pathname);});
  await p.goto(base+hash);
  await p.getByLabel("Username").fill("journey-browser");
  await p.getByLabel("Password",{exact:true}).fill(password);
  await p.locator(".auth-form button").click();
  return p;
}
const {work}=await import("../dist/api/learning/javaWork.js");
async function shot(p,name,selector) {
  await p.locator(selector).first().evaluate(el=>window.scrollTo(0,scrollY+el.getBoundingClientRect().top-92));
  if(name==="mobile-practice") await p.evaluate(()=>scrollTo(0,0));
  await delay(200);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:"docs/images/batch-49g3/"+name+".png",animations:"disabled"});
}
try {
  browser=await chromium.launch({channel:"chrome"});
  const d=await open(1366,"#learn");
  await d.locator(".course-library").waitFor();
  assert.ok(await d.evaluate(()=>!performance.getEntriesByType("resource").some(e=>/javaWork-|JavaLearningView-|StandardLessonTrace-/.test(e.name))));
  await d.goto(base+"#learn/subject/java");
  await d.getByText(/Continue with object-oriented design/).click();
  await d.getByText("Open OOP syllabus").waitFor();
  assert.equal(await d.locator(".course-syllabus > details > ol > li").count(),49);
  await shot(d,"desktop-syllabus",".course-subject");
  const launch=async(p,w)=>{
    await p.goto(base+"#learn/topic/"+w.topic+"/overview");
    const activity=p.locator(".java-work").filter({hasText:w.title});
    await activity.locator("summary").click();
    assert.equal(await activity.locator("p").first().innerText(),w.bridge);
    if(w.id==="receiptbatch") await shot(p,"desktop-topic",".java-study-overview");
    if(p!==d) await shot(p,"mobile-topic",".java-work");
    await activity.getByText("Practice this case →").click();
    await buttons(p,"Open question").click();
    await p.waitForURL("**/implement-"+w.id+"/0/reference");
    await p.getByLabel("Your Java solution").waitFor();
    assert.equal(await p.getByText("Reference solution tested on Java 21").count(),0);
  };
  for(const w of work) {
    await launch(d,w);
    if(w.id==="stock") {
      await d.getByText("Hint 1 · Identify the risk").click();
      const answer="return reserveLocally(stock, sku);";
      await d.getByLabel("Your Java solution").fill(answer);
      await shot(d,"desktop-practice",".java-exercise");
      await d.reload();
      assert.equal(await d.getByLabel("Your Java solution").inputValue(),answer);
      await buttons(d,"Save response").click();
      await d.getByText("Reference solution tested on Java 21").waitFor();
      await d.getByText("Try the changed constraint →").click();
      await d.waitForURL("**/change-stock/0/reference");
      await d.locator(".java-exercise input[type=radio]").first().check();
      await buttons(d,"Check answer").click();
      await d.locator(".java-evidence").waitFor();
      await d.getByText("← Back to Practice").click();
      await d.getByText(answer).waitFor();
    }
    console.log("Opened",w.id);
  }
  const p=await open(390,"#practice?view=history");
  await p.locator(".hub-title").filter({hasText:"Changed constraint"}).click();
  await p.getByText("Review explanation").click();
  await shot(p,"mobile-review",".hub-current");
  await buttons(p,"Try a fresh case").click();
  await p.locator(".hub-current").getByText("Missing stock vanishes").waitFor();
  await p.locator(".hub-title").filter({hasText:"Changed constraint"}).click();
  await buttons(p,"Review saved work").click();
  await p.getByLabel("Recall outcome").waitFor();
  await launch(p,work.find(w=>w.id==="capacity"));
  const answer="if (!slots.tryAcquire()) throw new TimeoutException();";
  await p.getByLabel("Your Java solution").fill(answer);
  await shot(p,"mobile-practice",".java-learning");
  await buttons(p,"Save response").click();
  await p.locator(".java-evidence").waitFor();
  await d.goto(base+"#practice?view=history");
  await d.locator(".hub-title").filter({hasText:"Cancel a waiting database request"}).click();
  await d.getByText(answer).waitFor();
  for (const [page,id] of [[d,"incident"],[p,"heaplab"]]) {
    await page.goto(base+"#learn/topic/java:"+id+"/overview");
    const lab=page.getByText("Reproduce the incident locally · Java 21",{exact:true});
    await lab.click();
    await page.locator(".java-study-overview pre code").first().waitFor();
    await shot(page,id, ".java-study-overview details[open]");
  }
  assert.deepEqual(errors,[]);
  console.log("Recovery and bidirectional history passed");
} catch(e) {
  for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator("main").innerText()).slice(0,200));
  throw e;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  if(port) await (await import("mongoose")).default.disconnect();
}
