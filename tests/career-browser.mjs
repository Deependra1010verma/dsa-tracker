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
  assert.equal(response.status(), 200);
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
  await button(p, "Set career goal").click();
  await p.getByLabel("Target roles", { exact: true }).fill("Backend engineer");
  await p
    .getByLabel("Role template", { exact: true })
    .selectOption("Java Backend Developer");
  await button(p, "Use template requirements").click();
  await p.getByLabel("Priority", { exact: true }).selectOption("db");
  await clickSaved(p, "Save career goal");
  const measured = await p.evaluate(async () => {
    const samples = [];
    let bytes = 0;
    for (let i = 0; i < 9; i++) {
      const t = performance.now();
      const r = await fetch("/api/career");
      bytes = (await r.arrayBuffer()).byteLength;
      samples.push(performance.now() - t);
    }
    return {
      bytes,
      medianWarmMs: samples.slice(1).sort((a, b) => a - b)[4],
      firstMs: samples[0],
    };
  });
  console.log("Local career read", measured, "Chrome", browser.version());
  const sql=p.getByRole("link",{name:"Practice an interview"}).and(p.locator('[href$="/db:conditional-update"]'));
  await sql.click();await clickSaved(p,"Start this question");
  await p.getByLabel("Your response").fill("Check the affected row count before confirming the booking.");
  await clickSaved(p,"Submit first response");
  await p.getByText("Finish round",{exact:true}).click();await clickSaved(p,"Confirm finish");
  await p.getByRole("heading",{name:"Round debrief"}).waitFor();
  await p.getByRole("link",{name:/Revise a concept from this round/}).click();await p.locator(".film-sheet").waitFor();
  await p.keyboard.press("Control+k");
  await p.getByLabel("Search learning material").fill("db:conditional-update");
  await p.locator(".finder-results button").filter({hasText:"Saved interview round"}).click();
  assert.equal(new URL(p.url()).hash,"#career/interviews/practice/db:conditional-update");
  await clickSaved(p,"Start this question");
  await p.getByText("Public lesson practice · Previously exposed",{exact:true}).waitFor();
  const retake=(await read(p)).rounds.at(-1);
  assert.deepEqual(retake.prior,["db:conditional-update"]);
  assert.equal(retake.questions[0].reference,undefined);
  await p.getByLabel("Your response").fill("Explain who commits the conditional update.");
  await clickSaved(p,"Submit first response");
  assert.equal((await read(p)).rounds.at(-1).questions[0].reference,undefined);
  await p.getByText("Compare your response",{exact:true}).click();
  await picture(p,"written-rubric-desktop",button(p,"Open reference and follow-up"));
  await clickSaved(p,"Open reference and follow-up");
  await p.getByText("Reference and follow-up",{exact:true}).click();
  await p.getByText("Finish round",{exact:true}).click();await clickSaved(p,"Confirm finish");
  await p.goto(base+"/#career/mission");
  await button(p, "Add project").click();
  await p.getByLabel("Name", { exact: true }).fill("Order reconciliation");
  await p
    .getByLabel("Contribution", { exact: true })
    .fill("I compared retry-safe designs.");
  await clickSaved(p, "Save project");
  await button(p, "Add application").click();
  await p.getByLabel("Company", { exact: true }).fill("Fixture Co");
  await p.getByLabel("Role", { exact: true }).fill("Backend engineer");
  await clickSaved(p, "Save application");
  await picture(p, "mission-desktop");
  await p
    .locator("summary")
    .filter({ hasText: "Order reconciliation" })
    .click();
  await button(p, "Practice project deep dive").click();
  await clickSaved(p, "Start interview");
  await p
    .getByLabel("Your response")
    .fill("I traced a retry through the original operation ID.");
  await clickSaved(p, "Save draft across devices");
  await p.reload();
  await p.getByLabel("Your response").waitFor();
  assert.match(
    await p.getByLabel("Your response").inputValue(),
    /operation ID/,
  );
  await m.goto(base + "/#career/interviews");
  await login(m);
  assert.match(
    await m.getByLabel("Your response").inputValue(),
    /original operation ID/,
  );
  await m.getByLabel("Your response").fill("My unsent mobile explanation.");
  await p.route("**/api/career", async (route) => {
    if (route.request().method() === "POST") {
      await route.fetch();
      await route.abort("failed");
    } else await route.continue();
  });
  await button(p, "Submit first response").click();
  await button(p, "Retry original request").waitFor();
  const revision = (await read(p)).revision;
  await p.unroute("**/api/career");
  await p.reload();
  await clickSaved(p, "Retry original request");
  assert.equal((await read(p)).revision, revision);
  await button(m, "Submit first response").click();
  await button(m, "Discard request and compare saved state").click();
  assert.match(
    (await read(m)).rounds.at(-1).answers[(await read(m)).rounds.at(-1).ids[0]].text,
    /original operation ID/,
  );
  await p.getByText("Finish round", { exact: true }).click();
  await desktop.clearCookies();
  await button(p, "Confirm finish").click();
  await login(p);
  await clickSaved(p, "Retry original request");
  await p.getByText("Reference and follow-up", { exact: true }).click();
  await picture(p, "interview-desktop");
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
  await picture(m, "planner-mobile");
  await m.getByText("Weekly overview", { exact: true }).click();
  await picture(
    m,
    "weekly-timeline-mobile",
    m.getByText("Weekly overview", { exact: true }),
  );
  await button(m, "Start these activities now").first().click();
  await m.locator(".tutor").waitFor();
  const session = await m.evaluate(
    async () => (await (await fetch("/api/tutor")).json()).session,
  );
  assert.equal(session._id, plan.blocks[0].id);
  assert.ok(session.items.every((item) => item.state === "pending"));
  const ended=m.waitForResponse(r=>r.url().endsWith("/api/tutor")&&r.request().method()==="POST");
  await button(m,"End session").click();assert.equal((await ended).status(),200);
  await m.goto(base+"/#career/planner");await button(m,"Start these activities now").click();
  await m.locator(".tutor").waitFor();
  const second=await m.evaluate(async()=>(await (await fetch("/api/tutor")).json()).session);
  assert.equal(second._id,plan.blocks[1].id);assert.ok(second.items.every(item=>item.state==="pending"));
  await p.goto(base + "/#career/planner");
  await p.getByText("0 learner-confirmed activities").first().waitFor();
  await p.goto(base + "/#career/interviews");
  await button(p, "Round setup").click();
  await p.getByLabel("Mode", { exact: true }).selectOption("System design");
  await p.getByLabel("Questions", { exact: true }).fill("2");
  await clickSaved(p, "Start interview");
  let design = (await read(p)).rounds.at(-1);
  assert.deepEqual(
    design.ids.map((id) => id.split(":")[0]),
    ["lld", "hld"],
  );
  assert.ok(design.questions.every((q) => q.reference === undefined));
  await clickSaved(p, "Request hint");
  await p
    .getByLabel("Your response")
    .fill("I would first clarify the consistency requirement.");
  await clickSaved(p, "Submit first response");
  design = (await read(p)).rounds.at(-1);
  assert.equal(design.answers[design.ids[0]].assisted, true);
  await p.getByText("Finish round", { exact: true }).click();
  await clickSaved(p, "Confirm finish");
  await button(p, "Round setup").click();
  await p.getByLabel("Mode", { exact: true }).selectOption("Timed technical");
  await p.getByLabel("Minutes", { exact: true }).fill("10");
  await clickSaved(p, "Start interview");
  const timed = (await read(p)).rounds.at(-1);
  assert.equal(Date.parse(timed.end) - Date.parse(timed.start), 600000);
  await p.reload();
  assert.equal((await read(p)).rounds.at(-1).end, timed.end);
  await button(p, "DSA coding round").click();
  await p.locator(".career-hub").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    "Passed desktop and mobile mission, project interview, private draft refresh, lost response retry, stale edit, expiration recovery, planned tutor launch, cross-device recovery, accessibility and viewport checks.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
