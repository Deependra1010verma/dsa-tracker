import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots = "docs/images/batch-49i5/";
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
    ? "mongodb://127.0.0.1:" + port + "/batch49i5_" + randomUUID().replaceAll("-", "")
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

const capture = async (p, name) => {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.screenshot({ path: shots + name + ".png", animations: "disabled" });
};
try {
  browser = await chromium.launch({ channel: "chrome" });
  const d = await open(1366, "#learn/subject/frontend");
  const scroll = (el) =>
    el.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 72));
  await d.getByText(/Machine coding · 14/).click();
  await d.getByText("Layout and input").click();
  await scroll(d.getByText(/Machine coding · 14/));
  await capture(d, "desktop-library");
  await d.goto(base + "#learn/topic/frontend:api-recovery/overview");
  await d.getByText("Explain this in an interview", { exact: true }).click();
  await d.getByText(/Preserve review text/).waitFor();
  for (const id of ["api-recovery", "forms"]) {
    await d.goto(base + "#learn/topic/frontend:" + id + "/simulate");
    await d.getByRole("combobox", { name: "Model" }).selectOption("4");
    for (let i = 0; i < 3; i++) await buttons(d, "Next step").click();
    await d
      .locator(".system-sim pre")
      .filter({ hasText: id === "forms" ? "Delegate finds button" : "201 created" })
      .waitFor();
  }
  const route = "#learn/topic/frontend:event-loop/simulate";
  await d.goto(base + route);
  await d.getByRole("combobox", { name: "Callback" }).selectOption("1");
  await d.getByLabel("Your prediction").selectOption("1");
  await buttons(d, "Next step").press("Enter");
  await buttons(d, "Next step").press("Space");
  await scroll(d.locator(".system-sim"));
  await capture(d, "desktop-event-loop");
  const cursor = async () =>
    (await (await d.request.get(base + "api/continuation")).json()).position;
  const { encodeSimulation } = await import("../dist/api/learning/simulation.js");
  const expected = encodeSimulation("", 2, 2, 1);
  for (let i = 0; i < 60 && (await cursor())?.chapter !== expected; i++)
    await d.waitForTimeout(100);
  assert.equal((await cursor()).chapter, expected);
  assert.equal((await cursor()).hash, route);
  const p = await open(390, "#learn");
  await p.locator('a.course-primary[href$="/simulate"]').click();
  await p.locator(".sim-strip [aria-current]").filter({ hasText: "Checkpoint" }).waitFor();
  assert.equal(await p.getByRole("combobox", { name: "Callback" }).inputValue(), "1");
  await buttons(p, "Next step").click();
  await p.getByText(/You predicted/).waitFor();
  await scroll(p.locator(".system-sim"));
  await capture(p, "phone-event-loop");
  await buttons(p, "Reset").click();
  assert.equal(await p.getByLabel("Your prediction").inputValue(), "0");
  await p.goto(base + "#learn/topic/frontend:promises/ui-promises-write");
  const text = p.getByLabel("Your implementation and test");
  await text.fill("Clear stale results. Abort the older request and test reversed responses.");
  await p.reload();
  assert.match(await text.inputValue(), /Clear stale results/);
  assert.equal(await p.getByText(/export default function Search/).count(), 0);
  await buttons(p, "Save for comparison").click();
  await p.getByText("Reference React component · browser tested").click();
  await p.getByText(/export default function Search/).waitFor();
  await scroll(p.locator(".sql-lab"));
  await capture(p, "phone-lab");
  await d.goto(base + "#practice?view=history&topic=frontend%3Apromises");
  const star = d.locator(".hub-star").first();
  await star.click();
  await d.locator('.hub-star[aria-pressed="true"]').first().waitFor();
  await d.locator(".hub-title").filter({ hasText: "Debounced directory search" }).first().click();
  await d
    .getByText(/Clear stale results/)
    .first()
    .waitFor();
  const backup = await (await d.request.get(base + "api/backup")).json();
  assert.ok(JSON.stringify(backup).includes("Clear stale results"));
  assert.ok(!JSON.stringify(backup).includes("export default function Search"));
  assert.equal(
    (await d.request.post(base + "api/backup/preview", { data: { backup } })).status(),
    200,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Frontend trace and prediction sync, DOM, Spring, reset, lab recovery, protected answer, history and backup passed",
  );
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages())
      console.log(p.url(), (await p.locator("main").innerText()).slice(-600));
  throw e;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
