import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots=process.env.LLD_TEST_SHOTS??"docs/images/batch-49i2/";
const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49i2_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";


let browser;
const errors=[];



const buttons=(p,name)=>p.getByRole("button",{name,exact:true});
async function open(width,hash) {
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
assert.ok(port);

const link=(p,name)=>p.getByRole("link",{name,exact:true});
const capture=async(p,name)=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:shots+name+".png",animations:"disabled"});
};
try {
  browser=await chromium.launch({channel:"chrome"});
  const home="#learn/subject/lld";
  const d=await open(1366,home);
  const library=d.getByText(/Machine coding · 18 rounds/);
  await library.click();
  await d.getByText("120 minute rounds").click();
  await link(d,"Group ticket booking").waitFor();
  await library.evaluate(e=>e.scrollIntoView({block:"center"}));
  await capture(d,"desktop-library");
  await d.goto(base+"#learn/topic/lld:uml/overview");
  await link(d,"Inspect Java calls →").click();
  await buttons(d,"Ticket").click();
  await buttons(d,"Next call").click();
  await d.getByText(/First fit · No compatible bay/).waitFor();
  await d.locator(".receipt-trace").evaluate(e=>e.scrollIntoView({block:"center"}));
  await capture(d,"desktop-uml");
  for(let i=0;i<60;i++){
    if((await (await d.request.get(base+"api/continuation")).json()).position?.chapter===9)break;
    await d.waitForTimeout(100);
  }
  assert.equal((await (await d.request.get(base+"api/continuation")).json()).position?.chapter,9);
  const phone=await open(390,"#learn");
  await phone.locator('a.course-primary[href$="/design"]').click();
  await phone.getByText(/First fit · No compatible bay/).waitFor();
  assert.equal(await buttons(phone,"Ticket").getAttribute("aria-pressed"),"true");
  await buttons(phone,"Next call").click();
  await phone.getByText(/Two started hours/).waitFor();
  await phone.locator(".receipt-trace").evaluate(e=>scrollTo(0,scrollY+e.getBoundingClientRect().top-62));
  await capture(phone,"phone-state");
  await phone.getByRole("combobox",{name:"Example"}).selectOption("payment");
  await buttons(phone,"Gateway").click();
  await buttons(phone,"Next call").click();
  await phone.getByText(/Before · fixed branches · Unsupported method · 0 calls/).click();
  await phone.getByText(/After · registry with voucher · Approved · 1 calls?/).waitFor();
  await phone.goto(base+"#learn/topic/lld:factory/overview");
  await phone.locator("summary").filter({hasText:"Builder ·"}).click();
  await link(phone,"Implement Builder in Java →").click();
  const code=phone.getByLabel("Your Java design and test");
  await code.fill("record Range(int start,int end) {} // reject end before start");
  await phone.reload();
  assert.match(await code.inputValue(),/record Range/);
  assert.equal(await phone.getByText(/Reference Java/).count(),0);
  await buttons(phone,"Save for comparison").click();
  await phone.getByText(/Reference Java/).click();
  await phone.getByText(/class Demo/).first().waitFor();
  await phone.getByText(/Reference Java/).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-70));
  await capture(phone,"phone-builder");
  await d.goto(base+home);
  await library.waitFor();
  if(!await link(d,"Group ticket booking").isVisible()){
    await library.click();
    await d.getByText("120 minute rounds").click();
  }
  await link(d,"Group ticket booking").click();
  const minutes=d.getByLabel("External minutes");
  for(const time of [45,60,90,120])await minutes.selectOption(String(time));
  assert.equal(await d.getByLabel("External task").inputValue(),"lld:concurrency");
  await buttons(d,"Start timed machine coding").click();
  await d.getByRole("radio").first().check();
  const plan="One booking owns its seats. Take a snapshot and check the entire group under the same monitor. Invalid requests leave capacity unchanged.";
  await d.getByLabel("Clarification, plan and edge cases").fill(plan);
  await buttons(d,"Lock plan").click();
  const draft="Race two overlapping sets. I expect exactly one winner and no partial claim.";
  const report=p=>p.getByLabel("Implementation and test observations");
  await report(d).fill(draft);
  await buttons(d,"Save workspace draft").click();
  await d.getByText("Draft saved to workspace").waitFor();
  await phone.goto(base+"#career/interviews/external/lld:concurrency");
  await link(phone,"Resume saved round").click();
  await report(phone).waitFor();
  assert.equal(await report(phone).inputValue(),draft);
  await phone.reload();
  assert.equal(await report(phone).inputValue(),draft);
  const state=async()=>JSON.stringify(await (await phone.request.get(base+"api/career")).json());
  assert.doesNotMatch(await state(),/Add owner-keyed cancellation|final class Solution/);
  await buttons(phone,"Lock report and open change").click();
  await phone.getByText(/Add owner-keyed cancellation/).waitFor();
  assert.doesNotMatch(await state(),/final class Solution/);
  await phone.getByText("Changed constraint",{exact:true}).first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-70));
  await capture(phone,"phone-change");
  await phone.getByLabel("Changed implementation and regression tests").fill("Keep a cancelled key. Verify stale cancellation cannot free a new booking. Compare one monitor with ordered locks.");
  await buttons(phone,"Lock changed report").click();
  await buttons(phone,"Finish and reveal debrief").click();
  await phone.getByText(/Reference implementation · author-tested/).click();
  await phone.getByText(/final class Solution/).first().waitFor();
  await d.goto(base+"#practice?view=history&topic=lld%3Aconcurrency");
  await d.locator(".hub-title strong").filter({hasText:"Group ticket booking"}).click();
  await d.getByText("Your response",{exact:true}).last().click();
  await d.getByText(plan,{exact:true}).waitFor();
  await d.getByLabel("Bookmark Machine coding · Group ticket booking",{exact:true}).click();
  await d.locator('.hub-current .hub-star[aria-pressed="true"]').waitFor();
  await phone.goto(base+"#practice?view=stars");
  await phone.locator(".hub-title").filter({hasText:"Group ticket booking"}).waitFor();
  const backup=await (await d.request.get(base+"api/backup")).json();
  assert.ok(JSON.stringify(backup).includes(draft));
  assert.ok(!JSON.stringify(backup).includes("final class Solution"));
  assert.equal((await d.request.post(base+"api/backup/preview",{data:{backup}})).status(),200);
  assert.deepEqual(errors,[]);
  console.log("LLD library, trace, Builder, ticket race, device recovery, bookmark and backup passed");
} catch(e) {
  for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator("main").innerText()).slice(-600));
  throw e;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
