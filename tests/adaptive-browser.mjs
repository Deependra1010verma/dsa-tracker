import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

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
    ? "mongodb://127.0.0.1:" + port + "/batch49j_" + randomUUID().replaceAll("-", "")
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
const { TheoryProgress } = await import("../dist/api/theory/progress.js");
const { caseVersion } = await import("../dist/api/theory/assessmentPolicy.js");
const { caseFile } = await import("../dist/api/theory/javaFeedback.js");
const { journey } = await import("../dist/api/learning/catalog.js");
const topic = "java:types",
  ref = journey.topics.get(topic).edition;
const url = "#learn/topic/" + topic + "/transfer";
const first = (prediction, mechanism) => ({
  prediction,
  mechanism,
  assisted: false,
  explanation: "Apply the contract to this group.",
  before: 1,
});
function correct(stage) {
  for (let i = 0; i < 9; i++) {
    const pair = [i % 3, Math.floor(i / 3)],
      at = "2020-01-01T00:00:00Z";
    const a = { first: first(...pair), at, caseVersion: caseVersion(ref, stage) };
    const { review } = caseFile(
      ref,
      stage,
      { _id: ref, pilot: { initial: a, [stage]: a } },
      Date.now(),
    );
    if (review.outcome && review.reason) return pair;
  }
  throw Error(stage);
}
async function submit(p, pair, help = false) {
  for (const [i, index] of [...pair, 1].entries())
    await p.locator(".pilot-lab fieldset fieldset").nth(i).getByRole("radio").nth(index).check();
  await p.locator(".pilot-lab textarea").fill("Apply the contract to this group.");
  if (help) await p.locator(".pilot-lab input[type=checkbox]").check();
  await buttons(p, "Save first response & compare").click();
  await p.locator(".pilot-lab blockquote").waitFor();
}
async function shot(p, name) {
  await p
    .locator(".pilot-lab")
    .evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80));
  await p.screenshot({ path: "docs/images/batch-49j/" + name + ".png" });
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  const d = await open(1366, "#home");
  const read = async (page) =>
    (await (await page.request.get(base + "api/career/home")).json()).decision;
  async function capture(page, name) {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await page.evaluate(async () =>
          (await window.axe.run(".adaptive")).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
    }
    await page.screenshot({
      path: "docs/images/batch-49j/" + name + ".png",
      animations: "disabled",
    });
  }
  await d.locator(".home-feature").waitFor();
  assert.equal((await read(d)).plan[0].href, "#learn/topic/java:types/overview");
  await capture(d, "desktop-today");
  await buttons(d, "Open activity").press("Enter");
  await d.waitForURL("**/#learn/topic/java:types/overview");
  await d.goto(base + "#tutor");
  await d.getByText(/Help with Primitive/).waitFor();
  await capture(d, "desktop-tutor");
  await d
    .locator(".adaptive")
    .getByText(/Try a hint/)
    .click();
  await d.locator(".pilot-lab textarea").waitFor();
  const get = async (stage) => d.request.get(base + "api/theory/" + ref + "/transfer/" + stage);
  assert.equal((await get("repair")).status(), 404);
  const [a, b] = correct("initial");
  await submit(d, [(a + 1) % 3, b], true);
  await d.getByText("Try a fresh case independently →").click();
  await d.locator(".pilot-lab textarea").fill("Interrupted response");
  await d.reload();
  assert.equal(await d.locator(".pilot-lab textarea").inputValue(), "Interrupted response");
  assert.equal((await (await get("repair")).json()).review, undefined);
  await shot(d, "desktop-repair");
  const p = await open(390, "#home");
  await p.locator(".home-feature").waitFor();
  await capture(p, "phone-today");
  const prev = await read(p);
  assert.equal(prev.plan[0].href, url + "/repair");
  await p.getByText(/Today’s steps/).click();
  await buttons(p, "60 min").click();
  await p.getByText(/60 min available/).waitFor();
  assert.equal((await read(d)).minutes, 60);
  const stale = await d.request.post(base + "api/career", {
    data: { action: "roadmap", id: randomUUID(), expected: prev.revision, data: prev.profile },
  });
  assert.equal(stale.status(), 409);
  await p.goto(base + "#learn");
  await p.locator(".course-library").waitFor();
  await p.locator('a.course-primary[href="' + url + '/repair"]').click();
  await submit(p, correct("repair"));
  await shot(p, "phone-feedback");
  assert.equal((await get("delayed")).status(), 404);
  await d.goto(base + "#practice?view=history&topic=" + encodeURIComponent(topic));
  await d.locator(".hub-title").filter({ hasText: "Fresh independent case" }).click();
  await d.getByText("Apply the contract to this group.").waitFor();
  assert.match(TheoryProgress.db.name, /^batch49j_[a-f0-9]+$/);
  const row = await TheoryProgress.findById(ref);
  const earlier = new Date(Date.now() - 8 * 86400000).toISOString();
  row.pilot.initial.at = earlier;
  row.pilot.repair.at = earlier;
  row.markModified("pilot");
  await row.save();
  await d.goto(base + "#home");
  await d.locator(".home-feature").waitFor();
  assert.ok((await read(d)).plan.some((t) => t.href === url + "/delayed"));
  await d.goto(base + "#practice?view=due&topic=" + encodeURIComponent(topic));
  await d.locator(".hub-title").filter({ hasText: "Delayed check" }).click();
  await buttons(d, "Open question").click();
  await submit(d, correct("delayed"));
  const progress = await (await d.request.get(base + "api/learning/journey/java")).json();
  assert.equal(progress.summaries[topic].masteryEvidence, true);
  await p.goto(base + "#career/planner");
  await p.getByText("Daily recommendation and roadmap").click();
  await p.getByText("Roadmap priorities and targets").click();
  await p.getByRole("combobox", { name: "Priority", exact: true }).selectOption("db");
  await buttons(p, "Save priorities").click();
  await p.locator(".adaptive details:not([open])").first().waitFor();
  await p.waitForFunction(
    async () => (await (await fetch("/api/career/home")).json()).decision.profile.focus === "db",
    null,
    { polling: 500 },
  );
  await p.getByText("Weekly review and skill gaps").click();
  await capture(p, "phone-planner");
  const backup = await (await d.request.get(base + "api/backup")).json();
  assert.ok(backup.features.includes("java-repair-v1"));
  assert.equal(
    (await d.request.post(base + "api/backup/preview", { data: { backup } })).status(),
    200,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Assisted miss, local recovery, mobile continuation, independent repair, history, delay and v5 passed",
  );
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages())
      console.log(p.url(), (await p.locator("main").innerText()).slice(-450));
  throw e;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
