import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots = process.env.HLD_TEST_SHOTS ?? "docs/images/batch-49i3/";
const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: port
    ? "mongodb://127.0.0.1:" + port + "/batch49i3_" + randomUUID().replaceAll("-", "")
    : "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";

let browser;
const errors = [];

const buttons = (p, name) => p.getByRole("button", { name, exact: true });
async function open(width, hash) {
  const p = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 960 },
    isMobile: width === 390,
    hasTouch: width === 390,
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 500) console.log(r.status(), new URL(r.url()).pathname);
  });
  await p.goto(base + hash);
  await p.getByLabel("Username").fill("journey-browser");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  return p;
}
assert.ok(port);

const link = (p, name) => p.getByRole("link", { name, exact: true });
const capture = async (p, name) => {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.screenshot({ path: shots + name + ".png", animations: "disabled" });
};
try {
  browser = await chromium.launch({ channel: "chrome" });
  const d = await open(1366, "#learn/subject/hld");
  await d.getByText(/Architecture studio · 17/).click();
  await d.getByText("Start small", { exact: true }).click();
  await link(d, "Short links").click();
  const path = "#learn/topic/hld:hld-interview/arch-hld-interview-write";
  const scroll = async (el) =>
    el.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70));
  const notes = (p) => p.getByLabel(/Design notes ·/);
  const response = async (p) =>
    (await p.request.get(base + "api/practice/sql?id=arch-hld-interview@1/write")).json();
  await notes(d).waitFor();
  assert.equal((await response(d)).reference, undefined);
  await d.getByText(/Estimate capacity ·/).click();
  await d.getByLabel("Active users per month").fill("350000");
  await d.getByLabel("Average QPS").fill("13.89");
  await buttons(d, "Check estimates").click();
  await d
    .getByText(/Matches ·/)
    .first()
    .waitFor();
  await scroll(d.locator(".arch"));
  await capture(d, "desktop-capacity");
  await d.getByText(/Estimate capacity ·/).click();
  await buttons(d, "Connect").click();
  await d.getByText(/Components ·/).click();
  await buttons(d, "Add component").click();
  await d.getByRole("combobox", { name: "From", exact: true }).selectOption("2");
  await d.getByLabel("Method or event").fill("Lookup by code");
  await buttons(d, "Connect").click();
  await notes(d).fill("GET alias. Start with an indexed store and measure tail latency.");
  await d.reload();
  await notes(d).waitFor();
  assert.match(await notes(d).inputValue(), /indexed store/);
  await buttons(d, "Save design version").click();
  await d.getByText("Compare reference design").waitFor();
  await d.getByText(/Full architecture ·/).click();
  await scroll(d.getByText("Request and event flow", { exact: true }));
  await capture(d, "desktop-board");
  const phone = await open(390, path);
  await phone.getByText("Saved versions · 1").waitFor();
  assert.match(await notes(phone).inputValue(), /indexed store/);
  await phone.getByText(/Estimate capacity ·/).click();
  assert.equal(await phone.getByLabel("Active users per month").inputValue(), "350000");
  await phone.getByText(/Estimate capacity ·/).click();
  await buttons(phone, "Previous").first().click();
  await scroll(phone.getByText("Request and event flow", { exact: true }));
  await capture(phone, "phone-board");
  await phone.getByText(/Failure simulator ·/).click();
  await phone.getByRole("combobox", { name: "Scenario" }).selectOption("queue");
  await phone.getByLabel("Workers", { exact: true }).fill("6");
  await phone.getByText(/0 waiting after one minute/).waitFor();
  await scroll(phone.getByText(/Failure simulator ·/));
  await capture(phone, "phone-failure");
  await buttons(phone, "Save design version").click();
  await phone.getByText("Saved versions · 2").waitFor();
  await d.reload();
  await d.getByText("Failure simulator · Queue backlog").click();
  assert.equal(await d.getByLabel("Workers", { exact: true }).inputValue(), "6");
  await d.getByText("Saved versions · 2").click();
  await buttons(d, "Load version 1").click();
  await d.locator(".arch-row").filter({ hasText: "2 of 2" }).waitFor();
  await buttons(d, "Discard draft and restore latest").click();
  await d.locator(".arch-row").filter({ hasText: "1 of 2" }).waitFor();
  await d.getByText("Compare reference design").click();
  await d.getByText(/POST .links stores code/).waitFor();
  await d.goto(base + "#learn/topic/hld:multi-region/arch-multi-region-write");
  await d.getByText(/Receipt roadmap ·/).click();
  await link(d, "Open the original milestones").waitFor();
  await scroll(d.locator(".arch"));
  await capture(d, "desktop-receipts");
  const interview = "#career/interviews/external/hld:ownership";
  await d.goto(base + interview);
  await buttons(d, "Start timed system design").click();
  await d.getByRole("radio").first().check();
  await d
    .getByLabel("Requirements and estimate")
    .fill("One winner per seat. 1.6M daily lookups, peak approximately 463/s.");
  await buttons(d, "Lock plan").click();
  const report = (p) => p.getByLabel("API, data model and architecture");
  const plan =
    "POST holds requires all seats. Lock sorted rows, release expired holds and reject conflicts.";
  await d.getByText(/Estimate capacity ·/).click();
  await d.getByLabel("Peak QPS", { exact: true }).fill("463");
  await buttons(d, "Check estimates").click();
  await d
    .getByText(/Matches ·/)
    .first()
    .waitFor();
  await report(d).fill(plan);
  await buttons(d, "Save workspace draft").click();
  await d.getByText("Draft saved to workspace").waitFor();
  await phone.goto(base + interview);
  await link(phone, "Resume saved round").click();
  await phone.reload();
  assert.equal(await report(phone).inputValue(), plan);
  const state = async () => JSON.stringify(await (await phone.request.get(base + "api/career")).json());
  assert.doesNotMatch(await state(), /Payment succeeds after|Fence confirmation/);
  await buttons(phone, "Lock report and open change").click();
  await phone.getByText(/Payment succeeds after/).waitFor();
  assert.doesNotMatch(await state(), /Fence confirmation/);
  await scroll(phone.getByText("Changed constraint", { exact: true }).first());
  await capture(phone, "phone-interview");
  await phone
    .getByLabel("Changed design and customer explanation")
    .fill(
      "Honor the second claim. Refund the late payment with a stable ID. Tell the first customer the hold ended and show refund progress.",
    );
  await buttons(phone, "Lock changed report").click();
  await buttons(phone, "Finish and reveal debrief").click();
  await phone.getByText(/Reference design ·/).click();
  await phone
    .getByText(/Fence confirmation/)
    .first()
    .waitFor();
  const backup = await (await d.request.get(base + "api/backup")).json();
  assert.ok(JSON.stringify(backup).includes("Lookup by code"));
  assert.ok(!JSON.stringify(backup).includes("Fence confirmation"));
  assert.equal((await d.request.post(base + "api/backup/preview", { data: { backup } })).status(), 200);
  assert.deepEqual(errors, []);
  console.log("Capacity, board versions, failure, mobile defense, protected change and backup passed");
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages()) console.log(p.url(), (await p.locator("main").innerText()).slice(-600));
  throw e;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
