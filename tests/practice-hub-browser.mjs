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
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49f_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
import {setTimeout as delay} from "node:timers/promises";
import {gzipSync} from "node:zlib";
let browser;
const errors=[];
const root="#practice";
const topic="#learn/topic/java:equality";
const lab=topic+"/lab/missing";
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
async function check(p,name) {
  await p.locator(".hub nav").waitFor();
  await p.waitForLoadState("networkidle");
  const width=p.viewportSize().width;
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+name+" "+width);
  if(name) {
    await p.evaluate(()=>scrollTo(0,0));
    if(width===390 && name==="question") await p.locator(".hub-current").evaluate(e=>e.scrollIntoView());
    await p.screenshot({path:"docs/images/batch-49f/"+(width===390?"mobile":width===820?"tablet":"desktop")+"-"+name+".png",animations:"disabled"});
  }
  if(process.env.DSA_AXE_PATH) {
    await p.addScriptTag({path:process.env.DSA_AXE_PATH});
    assert.deepEqual(await p.evaluate(async()=>(await window.axe.run(".hub")).violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])),[]);
  }
}
const search=p=>p.getByLabel("Search questions");
const choose=(p,name)=>p.locator(".hub-title").filter({hasText:name}).first();
const query=(p,label,value)=>p.getByRole("combobox",{name:label,exact:true}).selectOption(value);
const back=async p=>{
  await p.getByRole("link",{name:"← Back to Practice"}).click();
  await p.locator(".hub nav").waitFor();
};
async function saved(p,expected=topic+"/overview") {
  for(let n=0;n<40;n++) {
    const pos=(await (await p.request.get(base+"api/continuation")).json()).position;
    if(pos?.hash===expected) return;
    await delay(100);
  }
  throw Error("Expected course position");
}
try{
  browser=await chromium.launch({channel:"chrome"});
  const guest=await browser.newContext();
  assert.equal((await guest.request.get(base+"api/practice")).status(),401);
  await guest.close();
  const p=await open(1366,"#learn");
  await p.locator(".course-library").waitFor();
  assert.ok(await p.evaluate(()=>!performance.getEntriesByType("resource").some(r=>/PracticeHub-|api\/practice/.test(r.name))));
  await buttons(p,"Practice").first().click();
  await check(p,"library");
  const body=await (await p.request.get(base+"api/practice/catalog")).text();
  assert.doesNotMatch(body,/"(answers?|expected|prompt|rubric|solution|explanation|referenceText|feedback|code|options|hints|key)":/);
  const list=JSON.parse(body).items;
  assert.equal(list.length,new Set(list.map(q=>q.id)).size);
  assert.equal(await p.locator(".hub-title").count(),20);
  console.log("Catalog",list.length,Buffer.byteLength(body),"bytes",gzipSync(body).length,"gzip");
  for(const subject of ["java","oop","db","spring","hibernate","os","net","lld","hld","devops","frontend","career"]) {
    await query(p,"Subject",subject);
    assert.ok(await p.locator(".hub-title").count(),subject);
  }
  await buttons(p,"Clear all").click();
  await p.goto(base+topic+"/overview");
  await p.locator(".java-study-overview").waitFor();
  await saved(p);
  await p.getByText("All practice for this topic →").click();
  await search(p).fill("cached");
  await query(p,"Difficulty","foundation");
  await query(p,"Question type","prediction");
  await choose(p,"A cached miss").press("Enter");
  await p.getByText("No saved response yet.").waitFor();
  await buttons(p,"Bookmark A cached miss").click();
  await p.locator('.hub-star[aria-pressed=true]').waitFor();
  await p.getByText("Notes and misconceptions").click();
  await p.getByLabel("Personal note").fill("Check negative cache entries");
  await p.getByLabel("What did you misunderstand?").fill("Null is ambiguous");
  await buttons(p,"Save notes").click();
  await p.getByText("Saved.",{exact:true}).waitFor();
  await check(p,"question");
  await buttons(p,"Open question").click();
  await p.waitForURL("**/"+lab+"/reference");
  await p.locator(".key-lab input[name=choice]").first().check();
  await p.locator(".key-lab input[name=reason]").first().check();
  await p.getByLabel("Defend your reasoning").fill("My interrupted prediction");
  await p.reload();
  assert.equal(await p.getByLabel("Defend your reasoning").inputValue(),"My interrupted prediction");
  await buttons(p,"Check response").click();
  await p.locator(".key-feedback h3").waitFor();
  await back(p);
  await p.getByText("My interrupted prediction").waitFor();
  await saved(p);
  assert.equal(await search(p).inputValue(),"cached");
  await p.getByText("← Return to topic").click();
  await p.locator(".java-study-overview").waitFor();
  await p.goto(base+lab);
  await p.getByText("Saved history (1)").click();
  await p.getByText("My interrupted prediction").waitFor();
  await saved(p,lab);
  await p.goto(base+root);
  await buttons(p,"Mistakes and weak areas").click();
  await choose(p,"A cached miss").click();
  await buttons(p,"Try a fresh case").click();
  await choose(p,"An explicit null").waitFor();
  await p.locator(".hub-current .hub-title").filter({hasText:"An explicit null"}).waitFor();
  await buttons(p,"Practice history").click();
  await choose(p,"A cached miss").click();
  await p.getByText("My interrupted prediction").waitFor();
  await p.getByText("Review explanation").waitFor();
  await check(p,"history");
  await buttons(p,"Custom practice").click();
  await query(p,"Topic","java:equality");
  await query(p,"Question type","debugging");
  await p.getByLabel("Questions",{exact:true}).fill("9");
  await p.getByLabel("Total minutes").fill("20");
  await buttons(p,"Start session").click();
  await p.getByText("Question 1 of 2").waitFor();
  await buttons(p,"Next question").click();
  await buttons(p,"Pause session").click();
  await buttons(p,"Resume session").waitFor();
  await p.reload();
  await p.getByText("Paused · Question 2 of 2").waitFor();
  console.log("Discovery, topic return, protected launch, filters, history and interruption passed");
  const phone=await open(390);
  await check(phone,"library");
  await buttons(phone,"Filters").click();
  await query(phone,"Subject","java");
  await buttons(phone,"Hide filters · Core Java").click();
  await buttons(phone,"Bookmarked").click();
  await choose(phone,"A cached miss").click();
  await phone.getByText("My interrupted prediction").waitFor();
  await phone.getByText(/Notes and misconceptions/).click();
  assert.equal(await phone.getByLabel("Personal note").inputValue(),"Check negative cache entries");
  await check(phone,"question");
  await buttons(phone,"Clear all").click();
  await buttons(phone,"Custom practice").click();
  await buttons(phone,"Resume session").click();
  await buttons(phone,"Finish session").waitFor();
  await check(phone,"session");
  await buttons(phone,"Finish session").click();
  await phone.getByText(/Session complete/).waitFor();
  await buttons(p,"Resume session").click();
  await p.locator(".hub [role=alert]").waitFor();
  await buttons(p,"Reload saved work").click();
  await p.getByText(/Session complete/).waitFor();
  const tablet=await open(820);
  await check(tablet,"library");
  const jump=async(id,selector)=>{
    await tablet.goto(base+root+"?q="+encodeURIComponent(id));
    await tablet.locator(".hub-title").first().click();
    await buttons(tablet,"Open question").click();
    await tablet.locator(selector).first().waitFor();
  };
  for(const [id,selector] of [
    ["external/v1/lld:reservation","h3:text('External coding rehearsal')"],
    ["decision/v1/java:atomicity","h3:text('Defend a decision')"],
    ["flow.keys@1/initial",".pilot-lab"],
    ["engineering.client@1/initial",".elab"],
    ["order-service.recall@1/diagram",".recall-lab"],
  ]) {
    await jump(id,selector);
    await back(tablet);
    assert.equal(await search(tablet).inputValue(),id);
  }
  await jump("java:types","button:text('Start this question')");
  await buttons(tablet,"Start this question").click();
  await tablet.getByLabel("Your response",{exact:true}).fill("Durable career response");
  await buttons(tablet,"Submit first response").click();
  await tablet.getByText("Durable career response").waitFor();
  await back(tablet);
  await tablet.getByText("Durable career response").waitFor();
  await buttons(tablet,"Resume round").click();
  await tablet.getByText("Durable career response").waitFor();
  await back(tablet);
  await jump("java-equality@1/hash-contract/0",".java-exercise");
  await tablet.locator(".java-exercise input[type=radio]").first().check();
  await buttons(tablet,"Check answer").click();
  await tablet.locator(".java-evidence").waitFor();
  await back(tablet);
  await tablet.getByText(/Java lesson practice/).waitFor();
  await saved(tablet,lab);
  if(port) {
    const {LearningModel}=await import("../dist/api/learning/model.js");
    assert.match(LearningModel.db.name,/^batch49f_[0-9a-f]+$/);
    const row=await LearningModel.findById("java-equality@1");
    const earlier=iso=>new Date(Date.parse(iso)-8*86400000).toISOString();
    row.attempts[0].at=earlier(row.attempts[0].at);
    row.nextReviewAt=earlier(row.nextReviewAt);
    await row.save();
    await tablet.reload();
    await buttons(tablet,"Due for revision").click();
    await tablet.locator(".hub-title").first().click();
    await buttons(tablet,"Review saved work").click();
    await tablet.waitForURL("**/Review/reference");
    await tablet.getByLabel("Recall outcome").selectOption("with-hint");
    await buttons(tablet,"Record review").click();
    await tablet.getByText(/Review saved ·/).waitFor();
    await back(tablet);
    await tablet.getByText("Your current question no longer matches these filters.").waitFor();
    await tablet.getByText(/Self-rated Java recall · with-hint/).waitFor();
    await tablet.getByText(/1 attempt ·/).first().waitFor();
  }
  await tablet.goto(base+root);
  const lower=tablet.locator(".hub-title").nth(14);
  await lower.click();
  const link=tablet.getByRole("link",{name:"Explanation",exact:true});
  await link.evaluate(e=>e.scrollIntoView({block:"center"}));
  const y=await tablet.evaluate(()=>scrollY);
  assert.ok(y>500);
  await link.click();
  await back(tablet);
  await tablet.locator(".hub-current").waitFor();
  await tablet.waitForFunction(top=>Math.abs(scrollY-top)<5,y);
  console.log("Native launches, saved Career and Java work, due review and scroll restoration passed");
  await tablet.goto(base+root+"?view=custom&mix=1&size=6&budget=60");
  await buttons(tablet,"Start session").click();
  await buttons(tablet,"Pause session").waitFor();
  const ids=(await (await tablet.request.get(base+"api/practice")).json()).state.run.ids;
  assert.equal(ids.length,6);
  const pool=ids.map(id=>list.find(q=>q.id===id));
  assert.equal(new Set(pool.map(q=>q.family)).size,6);
  assert.ok(new Set(pool.map(q=>q.topic.split(":")[0])).size>=3);
  await phone.goto(base+root+"?view=stars");
  await choose(phone,"A cached miss").press("Enter");
  await phone.getByText(/Notes and misconceptions/).click();
  await phone.getByLabel("Personal note").fill("Keep this unsaved edit");
  await tablet.goto(base+root+"?view=stars");
  await choose(tablet,"A cached miss").click();
  await tablet.getByText(/Notes and misconceptions/).click();
  await tablet.getByLabel("Personal note").fill("Newer tablet note");
  await buttons(tablet,"Save notes").click();
  await tablet.getByText("Saved.",{exact:true}).waitFor();
  await buttons(phone,"Save notes").click();
  await buttons(phone,"Reload saved work").click();
  await phone.getByText("Compare saved copy").click();
  await phone.getByText("Newer tablet note",{exact:true}).waitFor();
  assert.equal(await phone.getByLabel("Personal note").inputValue(),"Keep this unsaved edit");
  await phone.reload();
  await phone.getByText("Compare saved copy").waitFor();
  assert.equal(await phone.getByLabel("Personal note").inputValue(),"Keep this unsaved edit");
  await phone.setViewportSize({width:320,height:700});
  await check(phone);
  await tablet.setViewportSize({width:683,height:450});
  await check(tablet);
  console.log("Stale note comparison, local recovery and narrow reflow passed");
  const file=await (await tablet.request.get(base+"api/backup")).json();
  assert.ok(file.features.includes("practice-hub-v1"));
  const preview=await tablet.request.post(base+"api/backup/preview",{data:{backup:file}});
  assert.equal(preview.status(),200);
  assert.equal((await preview.json()).report.conflictCount,0);
  assert.deepEqual(errors,[]);
  console.log("Phone, tablet, axe, concurrent device, summary, v5 preview passed");
} catch(e) {
  console.log(errors);
  for(const ctx of browser.contexts())for(const page of ctx.pages())console.log(page.url(),(await page.locator("main").innerText()).slice(0,420));
  throw e;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  if(port) await (await import("mongoose")).default.disconnect();
}
