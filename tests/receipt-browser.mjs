import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots=process.env.RECEIPT_SHOTS??"docs/images/batch-49h5/";
const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49h1_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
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
  const home="#career/projects/receipts";
  const d=await open(1366,home);
  await buttons(d,"Start receipt project").click();
  const resume=link(d,"Continue project");
  await resume.waitFor();
  await capture(d,"desktop-roadmap");
  await link(d,"Agree on business rules").evaluate(e=>e.scrollIntoView({block:"center"}));
  await capture(d,"desktop-milestones");
  await resume.click();
  await d.getByLabel("Next status").selectOption("In progress");
  await d.getByLabel("Reason or verification result").fill("Map duplicates to owners.");
  await buttons(d,"Record status").click();
  await d.getByText("Map duplicates to owners.",{exact:false}).first().waitFor();
  const phone=await open(390,home);
  await phone.getByText(/Current milestone · In progress/).waitFor();
  await capture(phone,"mobile-roadmap");
  await d.goto(base+home);
  await d.getByText("Independent challenge and project defense").click();
  await link(d,"Inventory challenge").click();
  assert.equal(await d.getByLabel("External task").inputValue(),"lld:requirements");
  await buttons(d,"Start timed machine coding").click();
  await d.getByRole("radio").first().check();
  assert.ok(!(await d.locator("main").innerText()).includes("Dispatch now allows"));
  await d.getByLabel("Clarification, plan and edge cases").fill("Use a transaction per depot key and a stock constraint.");
  await buttons(d,"Lock plan").click();
  const draft="Two concurrent retries debited once in the test.";
  const report=p=>p.getByLabel("Implementation and test observations");
  await report(d).fill(draft);
  await buttons(d,"Save workspace draft").click();
  await d.getByText("Draft saved to workspace").waitFor();
  await phone.reload();
  await phone.getByText("Independent challenge and project defense").click();
  await link(phone,"Resume inventory challenge").click();
  assert.equal(await report(phone).inputValue(),draft);
  await phone.reload();
  assert.equal(await report(phone).inputValue(),draft);
  await phone.getByText(/Two repair depots/).first().evaluate(e=>e.scrollIntoView());
  await capture(phone,"mobile-challenge");
  await buttons(phone,"Lock report and open change").click();
  await phone.getByText(/Dispatch now allows/).first().waitFor();
  await phone.getByLabel("Changed implementation and regression tests").fill("Cancel once using a conditional transition, race two callers.");
  await buttons(phone,"Lock changed report").click();
  await buttons(phone,"Finish and reveal debrief").click();
  await phone.getByText(/Reference implementation · author-tested/).click();
  await phone.getByText(/class KitApi/).first().waitFor();
  await d.goto(base+home);
  await link(d,"Investigate production incidents").click();
  await d.getByText("Investigate 15 incidents").click();
  await d.getByText("Pool exhaustion",{exact:true}).click();
  await link(d,"Write incident report").first().click();
  const body=d.getByLabel("Artifact content");
  const save=buttons(d,"Save artifact version");
  assert.ok(await save.isDisabled());
  assert.equal(await d.getByText("Investigate and verify").count(),0);
  await body.fill((await body.inputValue()).replace(/^(## .+)$/gm,"$1\nPool trace and proposed checkout test."));
  await d.getByText("Investigate and verify").waitFor();
  await d.reload();
  assert.match(await body.inputValue(),/Pool trace/);
  await save.click();
  await d.getByText("Investigate 15 incidents").waitFor();
  await d.goto(base+home);
  const defense=link(d,"Defend the architecture");
  if(!await defense.isVisible())await d.getByText("Independent challenge and project defense").click();
  await defense.click();
  assert.equal(await d.getByLabel("Decision case").inputValue(),"project:tradeoff");
  assert.ok(await d.getByLabel("Private project for this decision").inputValue());
  await buttons(d,"Start decision round").click();
  await d.getByRole("radio").first().check();
  await d.getByLabel("My reasoning").fill("A database commit stores intent for a separate relay.");
  await buttons(d,"Lock first response").click();
  await d.getByText("Changed constraint",{exact:true}).first().waitFor();
  await capture(d,"desktop-defense");
  await d.getByLabel("My response to the change").fill("Compare per-key lock waits with relay lag.");
  await buttons(d,"Lock follow-up").click();
  await buttons(d,"Finish and reveal debrief").click();
  await d.getByText(/Pehle dekho/).first().waitFor();
  await d.goto(base+"#practice");
  await d.getByLabel("Search questions").fill("Field kit reservations");
  const star=d.getByRole("button",{name:/Bookmark Machine coding · Field kit reservations/});
  await star.click();
  await d.locator(".hub-star[aria-pressed=true]").first().waitFor();
  await phone.goto(base+"#practice");
  await phone.getByLabel("Search questions").fill("Field kit reservations");
  await phone.locator(".hub-star[aria-pressed=true]").first().waitFor();
  const backup=await (await d.request.get(base+"api/backup")).json();
  assert.ok(JSON.stringify(backup).includes(draft));
  assert.ok(!JSON.stringify(backup).includes("class KitApi"));
  assert.equal((await d.request.post(base+"api/backup/preview",{data:{backup}})).status(),200);
  assert.deepEqual(errors,[]);
  console.log("Receipt roadmap, challenge, device recovery, incident and backup passed");
} catch(e) {
  for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator("main").innerText()).slice(-600));
  throw e;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
