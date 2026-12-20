import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots = "docs/images/batch-49i4/";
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
    ? "mongodb://127.0.0.1:" + port + "/batch49i4_" + randomUUID().replaceAll("-", "")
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
  const d = await open(1366, "#learn/subject/devops");
  const scroll = (el) => el.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 72));
  await d.getByText(/Delivery labs · receipt service/).click();
  await d.getByText("Source and packaging", { exact: true }).click();
  await scroll(d.getByText(/Delivery labs · receipt service/));
  await capture(d, "desktop-library");
  const route = "#learn/topic/devops:orchestration/simulate";
  await d.goto(base + route);
  await d.getByLabel("Simulation scenario").selectOption("1");
  await d.getByLabel("Requested Pods").selectOption("4");
  await d.getByLabel("Your prediction").selectOption("3");
  await buttons(d, "Next step").click();
  await buttons(d, "Next step").click();
  await scroll(d.locator(".system-sim"));
  await capture(d, "desktop-scheduling");
  const cursor = async () => (await (await d.request.get(base + "api/continuation")).json()).position;
  const { encodeSimulation } = await import("../dist/api/learning/simulation.js");
  const expected = encodeSimulation("4", 1, 2, 3);
  for (let i = 0; i < 60 && (await cursor())?.chapter !== expected; i++) await d.waitForTimeout(100);
  assert.equal((await cursor()).chapter, expected);
  assert.equal((await cursor()).hash, route);
  const p = await open(390, "#learn");
  await p.locator('a.course-primary[href$="/simulate"]').click();
  await p.getByRole("heading", { name: "Check each node" }).waitFor();
  assert.equal(await p.getByLabel("Requested Pods").inputValue(), "4");
  await buttons(p, "Next step").click();
  await p.getByText(/You predicted None/).waitFor();
  await scroll(p.locator(".system-sim"));
  await capture(p, "phone-scheduling");
  await buttons(p, "Reset").click();
  assert.equal(await p.getByLabel("Simulation scenario").inputValue(), "0");
  await p.goto(base + "#learn/topic/devops:release/simulate");
  await p.getByLabel("Simulation scenario").selectOption("2");
  for (let i = 0; i < 3; i++) await buttons(p, "Next step").click();
  await p.getByText("Compare outcomes").click();
  await scroll(p.locator(".system-sim"));
  await capture(p, "phone-canary");
  await link(p, "Work through a case →").click();
  const text = p.getByLabel("Your investigation and verification");
  await text.fill("Pause the canary. Compare candidate and stable failures at equal volume.");
  await p.reload();
  assert.match(await text.inputValue(), /Pause the canary/);
  assert.equal(await p.getByText(/Overall failure is/).count(), 0);
  await buttons(p, "Save for comparison").click();
  await p.getByText("Reference approach · self-review").click();
  await p.getByText(/Overall failure is/).waitFor();
  await scroll(p.locator(".sql-lab"));
  await capture(p, "phone-lab");
  await d.goto(base + "#practice?view=history&topic=devops%3Arelease");
  await d.locator(".hub-title").filter({ hasText: "Stop a bad canary" }).first().click();
  await d
    .getByText(/Pause the canary/)
    .first()
    .waitFor();
  const backup = await (await d.request.get(base + "api/backup")).json();
  assert.ok(JSON.stringify(backup).includes("Pause the canary"));
  assert.ok(!JSON.stringify(backup).includes("Overall failure is"));
  assert.equal((await d.request.post(base + "api/backup/preview", { data: { backup } })).status(), 200);
  assert.deepEqual(errors, []);
  console.log(
    "Delivery trace and prediction sync, reset, release, lab recovery, protected answer, history and backup passed",
  );
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages()) console.log(p.url(), (await p.locator("main").innerText()).slice(-600));
  throw e;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
