import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const username = "career-fixture",
  password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  LOGIN_USERNAME: username,
  LOGIN_PASSWORD: password,
});
const port=process.env.DSA_TEST_MONGO_PORT;
if (!port || !/^\d{1,5}$/.test(port)) throw new Error("Supply an isolated local replica port.");
process.env.MONGODB_URI = "mongodb://127.0.0.1:"+port+"/qa_browser_"+randomUUID().replaceAll("-","");
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const button = (p, name) => p.getByRole("button", { name, exact: true });
const read = (p) =>
  p.evaluate(async () => await (await fetch("/api/career")).json());
async function login(p) {
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.locator(".career-lead").waitFor();
}
async function clickSaved(p, name) {
  const [response] = await Promise.all([
    p.waitForResponse(
      (r) => r.url().endsWith("/api/career") && r.request().method() === "POST",
    ),
    button(p, name).first().click(),
  ]);
  assert.equal(response.status(), 200, await response.text());
  await p.waitForFunction(
    () =>
      !document.querySelector(".career-hub [role=status]") &&
      !document.querySelector(".career-hub [role=alert]"),
  );
}
async function picture(p, name, focus) {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  if (process.env.DSA_AXE_PATH) {
    await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await window.axe.run(".career-hub")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      ),
      [],
    );
  }
  if (process.env.DSA_CAREER_SCREENSHOTS) {
    await mkdir(process.env.DSA_CAREER_SCREENSHOTS, { recursive: true });
    if (focus)
      await focus.evaluate((el) => el.scrollIntoView({ block: "start" }));
    else await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({
      path: process.env.DSA_CAREER_SCREENSHOTS + "/" + name + ".png",
    });
  }
}
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 880 },
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const p = await desktop.newPage(),
    m = await mobile.newPage();
  const errors = [];
  for (const page of [p, m]) {
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(10000);
  }
  await p.goto(base + "/#career/mission");
  await login(p);
  await m.goto(base+"/#career/planner"); await login(m);
  await m.goto(base + "/#career/planner");
  await button(m, "Edit availability").click();
  await m.getByLabel("Time zone").fill("Asia/Kolkata");
  await button(m, "Add weekly window").click();
  const day=new Intl.DateTimeFormat("en-US",{weekday:"short",timeZone:"Asia/Kolkata"}).format(new Date(Date.now()+86400000));
  await m.getByLabel("Daily minutes",{exact:true}).fill("40");
  await m.getByLabel("Weekday",{exact:true}).selectOption(day);
  await m.getByLabel("start",{exact:true}).fill("07:00");
  await m.getByLabel("end",{exact:true}).fill("08:00");
  await button(m,"Add weekly window").click();
  await m.getByLabel("Weekday",{exact:true}).nth(1).selectOption(day);
  await clickSaved(m, "Save availability");
  const planStarted = performance.now();
  await button(m, "Generate week").click();
  await button(m, "Confirm proposed blocks").waitFor();
  console.log(
    "Mobile click to confirmable seven-day preview (ms)",
    Math.round(performance.now() - planStarted),
  );
  await clickSaved(m, "Confirm proposed blocks");
  const plan = await read(m);
  assert.deepEqual(plan.blocks.map(b=>b.minutes),[20,20]);
  const keys=plan.blocks.flatMap(b=>b.keys);assert.equal(new Set(keys).size,keys.length);
  await p.goto(base+"/#career/planner");
  await button(p,"Start these activities now").first().waitFor();
  assert.equal(await m.evaluate(async()=>(await fetch("/api/backup")).status),200);
  const originalStart=plan.blocks[0].start;
  const movedStart=new Date(Date.parse(originalStart)+600000).toISOString();
  await button(m,"Move block").first().click();
  await m.locator(".career-hub label").filter({hasText:"New instant, including UTC offset"}).locator("input").fill(movedStart);
  await clickSaved(m,"Confirm move");
  await clickSaved(m, "Skip block");
  const snapshot = await m.evaluate(async() => (await fetch("/api/backup")).json());
  const history = snapshot.records.career[0].events;
  const original = history.find(e=>e.command.action === "plan").command.data.blocks[0];
  assert.equal(original.start,originalStart);assert.equal(original.state,"planned");
  const current=(await read(m)).blocks.find(b=>b.id===original.id);
  assert.equal(current.start,movedStart);assert.equal(current.state,"skipped");
  const changes=(await read(m)).scheduleHistory[original.id];
  assert.deepEqual(changes.map(c=>[c.action,c.scheduled]),[["plan",originalStart],["move",movedStart],["skip",undefined]]);
  const details=m.locator("details").filter({has:m.getByText("Schedule history",{exact:true})}).last();
  await details.locator("summary").click();assert.equal(await details.locator("li").count(),3);
  await picture(m,"schedule-history-mobile",details);
  const [denied]=await Promise.all([p.waitForResponse(r=>r.url().endsWith("/api/tutor") && r.request().method()==="POST"),button(p,"Start these activities now").first().click()]);
  assert.equal(denied.status(),409);
  await button(p,"Refresh schedule").waitFor();await picture(p,"stale-schedule-desktop",p.locator(".career-hub [role=alert]"));
  await button(p,"Refresh schedule").click();
  await p.waitForFunction(()=>!document.querySelector(".career-hub [role=alert]"));
  assert.equal(await button(p,"Start these activities now").count(),1);
  assert.equal(await p.evaluate(async()=>(await(await fetch("/api/tutor")).json()).session),null);
  await m.goto(base+"/#settings");await button(m,"Backup and restore").click();
  const [download]=await Promise.all([m.waitForEvent("download"),button(m,"Download workspace backup").click()]);
  assert.equal(await download.failure(),null);
  await m.getByText(/Workspace backup prepared/).waitFor();
  if(process.env.DSA_CAREER_SCREENSHOTS) await m.screenshot({path:process.env.DSA_CAREER_SCREENSHOTS+"/backup-after-skip-mobile.png"});
  assert.deepEqual(errors,[]);
  console.log("Durable planner passed historical move, confirmed skip, stale desktop rejection, refresh and mobile v5 download.");
} finally {
  await browser?.close();await new Promise(resolve=>server.close(resolve));await (await import("mongoose")).default.disconnect();
}
