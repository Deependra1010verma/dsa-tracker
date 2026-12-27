import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const username = "tutor-fixture",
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
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import mongoose from "mongoose";
const port = process.env.DSA_TEST_MONGO_PORT;
assert.match(port ?? "", /^\d{1,5}$/);
const name = "studio_" + randomUUID().replaceAll("-", "");
process.env.MONGODB_URI = "mongodb://127.0.0.1:" + port + "/" + name + "?directConnection=true";
const { default: app } = await import("../dist/api/index.js");

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const profile = await mkdtemp(join(tmpdir(), "studio-"));
const width = Number(process.argv[2] || 390);
const output = process.env.DSA_STUDIO_SHOTS;
const errors = [];
let browser, p;
const btn = (name) => p.getByRole("button", { name, exact: true });
const label = (name) =>
  [
    "Artifact type",
    "Next status",
    "Day context",
    "Session context",
    "Available time",
    "Confidence",
    "Outside help",
  ].includes(name)
    ? p.getByRole("combobox", { name, exact: true })
    : name === "Password"
      ? p.getByLabel(name, { exact: true })
      : p.getByRole("textbox", { name, exact: true });
const wait = (text) => p.getByText(text, { exact: true }).first().waitFor();
const go = (hash) => p.goto(base + "/#" + hash);
async function login() {
  const field = label("Username");
  await field.fill(username);
  await label("Password").fill(password);
  await p.locator(".auth-form button").click();
}
async function launch(hash, heading) {
  browser = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    viewport: { width, height: width === 390 ? 844 : 900 },
    hasTouch: width === 390,
    isMobile: width === 390,
    colorScheme: width === 390 ? "dark" : "light",
    reducedMotion: "reduce",
  });
  p = browser.pages()[0];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await go(hash);
  await label("Username").or(p.locator(".ps")).first().waitFor();
  if (await label("Username").isVisible()) await login();
  await p
    .getByRole("heading", {
      name: heading ?? (hash === root ? "Project Studio" : "New artifact"),
      exact: true,
    })
    .last()
    .waitFor();
  assert.ok(
    await p.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  );
}
async function api(path, body) {
  const resp = await p.request.fetch(base + "/api/" + path, {
    method: body ? "POST" : "GET",
    data: body,
    headers: { origin: base },
  });
  assert.equal(resp.status(), 200, path + " " + resp.status());
  return resp.json();
}
async function shot(title) {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    title + " overflow",
  );
  if (process.env.DSA_AXE_PATH) {
    if (!(await p.evaluate(() => !!window.axe)))
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    const results = await p.evaluate(async () =>
      (await window.axe.run(".ps")).violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
    );
    assert.deepEqual(
      results,
      [],
      title + " axe " + JSON.stringify(results).slice(0, 900),
    );
  }
  if (output) {
    await mkdir(output, { recursive: true });
    await p.evaluate(() => window.scrollTo(0, 0));
    if (width === 1366) {
      if (title === "overview")
        await p.screenshot({ path: join(output, "workspace-1366.png") });
      await p
        .locator(".ps")
        .screenshot({ path: join(output, title + "-" + width + ".png") });
    } else
      await p.screenshot({
        fullPage: true,
        path: join(output, title + "-" + width + ".png"),
      });
  }
}
const link = (name) => p.getByRole("link", { name, exact: true });
const career = () => api("career");
const root = "career/projects";
const saved = async (name) => {
  const response = p.waitForResponse(
    (r) => r.url().endsWith("/api/career") && r.request().method() === "POST",
  );
  await btn(name).click();
  const r = await response;
  assert.equal(r.status(), 200, await r.text());
  await p.locator(".career-body:not([disabled])").waitFor();
};
const change = async (state, note) => {
  await label("Next status").selectOption(state);
  await label("Reason or verification result").fill(note);
  await saved("Record status");
};
try {
  assert.equal((await pRequest()).status, 401);
  await launch(root);
  assert.equal(mongoose.connection.name, name);
  assert.ok((await career()).items.length === 0);
  if(process.argv[3]==="fde"){
    const {fieldJourney}=await import("./field-journey.mjs");
    await fieldJourney({p,link,saved,shot,api,career,base,username,password,width,name});
  }else{
  const day = new Date().getUTCDay();
  await api("career", {
    id: randomUUID(),
    action: "availability",
    expected: 0,
    data: {
      zone: "UTC",
      minutes: 45,
      light: 10,
      blackouts: [],
      rules: [
        { day: (day + 1) % 7, kind: "Study", start: "08:00", end: "09:00" },
      ],
    },
  });
  const prior = (await api("career/plan?days=7&context=office&minutes=10"))
    .blocks[0];
  assert.ok(prior);
  await api("career", {
    id: randomUUID(),
    action: "plan",
    expected: 1,
    data: { blocks: [prior] },
  });
  await p.reload();
  await link("Explore the lending blueprint").press("Enter");
  await label("Project name").fill("Shared books");
  await shot("blueprint");
  await saved("Create project");
  await wait("Suggested next milestone");
  const data = await career();
  const project = data.items.find((x) => x.kind === "project").id;
  const home = root + "/" + project;
  const stage = data.studios[project].stages[0].id;
  const direct = home + "/" + stage;
  assert.equal(data.studios[project].stages.length, 7);
  await shot("overview");
  await link("Define the checkout").first().click();
  await link("Edit milestone and tasks").click();
  await label("Acceptance criterion").fill(
    "Two owners receive distinct loans. A foreign read returns no details.",
  );
  await p
    .getByRole("checkbox", { name: /Done ·/ })
    .first()
    .check();
  await p
    .getByRole("checkbox", { name: /Done ·/ })
    .last()
    .check();
  await saved("Save milestone");
  await change("In progress", "Implement an owner check.");
  await change("Self-review", "Run owner cases.");
  await change("In progress", "Refused because the denial check is missing.");
  await shot("milestone");
  console.log(width, "A B created, edited, refused and reopened");
  await link("Add artifact").click();
  await label("Artifact type").selectOption("Architecture decision");
  await label("Artifact title").fill("Owner boundary");
  await btn("Insert prompts").click();
  const field = () => label("Artifact content");
  const text =
    "Repository scope versus controller filtering. Bind the authenticated owner in the query. A second adapter must share the predicate.";
  await field().fill(text);
  await p.reload();
  assert.equal(await field().inputValue(), text);
  await browser.close();
  await launch(direct + "/new");
  assert.equal(await field().inputValue(), text);
  await shot("decision");
  await saved("Save artifact version");
  const stageData = async () => (await career()).studios[project].stages[0];
  const doc = (await stageData()).artifacts[0].id;
  await go(direct + "/" + doc);
  const other = await browser.newPage();
  other.setDefaultTimeout(10000);
  await other.goto(base + "/#" + direct + "/" + doc);
  await other
    .getByLabel("Artifact content", { exact: true })
    .fill("Competing draft");
  await field().fill(text + " Review again on adapter changes.");
  await p.route(
    "**/api/career",
    async (r) => {
      if (r.request().method() === "POST") {
        const response = await r.fetch();
        assert.ok(response.ok());
        await r.abort("failed");
      } else await r.continue();
    },
    { times: 1 },
  );
  await btn("Save artifact version").click();
  await saved("Retry original request");
  assert.equal((await stageData()).artifacts[0].versions.length, 2);
  await other.getByRole("button", { name: "Save artifact version" }).click();
  await other
    .getByRole("button", { name: "Discard request and compare saved state" })
    .click();
  await other.getByText("The saved version changed", { exact: true }).waitFor();
  assert.equal(
    await other.getByLabel("Artifact content", { exact: true }).inputValue(),
    "Competing draft",
  );
  await other.getByRole("button", { name: "Use saved version" }).click();
  await other.close();
  await go(direct);
  await link("Add artifact").click();
  await label("Artifact type").selectOption("Test report");
  await label("Artifact title").fill("Reader denial");
  await field().fill(
    "Synthetic exercise only. Verify no foreign details and compare stored loan ownership.",
  );
  await label("Evidence reference").fill(
    "scripts/spring-verification/LendingTest.java".split("/").pop(),
  );
  await browser.clearCookies();
  await btn("Save artifact version").click();
  await login();
  await saved("Retry original request");
  assert.equal((await stageData()).artifacts.length, 2);
  await go(direct);
  await p.getByText(/Owner boundary · Architecture decision/).click();
  await p.getByText(/Reader denial · Test report/).click();
  await shot("evidence");
  console.log(
    width,
    "C D E local draft restart, ADR, lost reply, stale tab, expired login and evidence",
  );
  await link("Authorization").click();
  await p.locator(".elab h2").waitFor();
  assert.equal(new URL(p.url()).hash, "#engineering/access");
  await go(direct);
  await p.locator('.ps a[href="#knowledge/hld:requirements"]').click();
  await p.locator(".km-evidence").first().waitFor();
  assert.equal((await api("knowledge?id=hld:requirements")).detail.count, 0);
  await go("tutor");
  await label("Available time").selectOption("5");
  await label("Session context").selectOption("projects");
  await p
    .locator(".tutor-next")
    .getByText(/Shared books/)
    .waitFor();
  await p
    .locator(".tutor-next")
    .getByText(/Est. 5 min/)
    .waitFor();
  const chosenStage = data.studios[project].stages[1].id;
  await go(home + "/" + chosenStage);
  await link("Plan project work").click();
  assert.equal(await label("Day context").inputValue(), "projects");
  assert.equal(
    await p.getByRole("combobox", { name: "Project milestone" }).inputValue(),
    "project/" + project + "/" + chosenStage,
  );
  await p.getByLabel(/Time cap in minutes/).fill("10");
  await p.getByRole("button", { name: /Generate.*(week|days)/i }).click();
  await wait("Proposed timeline");
  assert.equal(await btn("Confirm proposed blocks").count(), 0);
  await p.getByLabel(/Time cap in minutes/).fill("20");
  await btn("Generate week").click();
  await btn("Confirm proposed blocks").waitFor();
  await saved("Confirm proposed blocks");
  const blocks = (await career()).blocks;
  assert.deepEqual(blocks[0], prior);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].keys[0], "project/" + project + "/" + chosenStage);
  assert.ok(
    Date.parse(blocks[1].start) >=
      Date.parse(prior.start) + prior.minutes * 60000,
  );
  console.log(
    width,
    "F G H concept, lab, five minutes, retained unrelated block",
  );
  await go(direct);
  await change("Self-review", "Compare test report with refusal.");
  await change("Learner completed", "Synthetic acceptance for browser test.");
  await wait("Learner completed · Learner managed");
  await shot("completed");
  const clean = await browser.browser().newContext();
  const second = await clean.newPage();
  await second.goto(base + "/#" + direct);
  await second.getByLabel("Username", { exact: true }).fill(username);
  await second.getByLabel("Password", { exact: true }).fill(password);
  await second.locator(".auth-form button").click();
  await second
    .getByText("Learner completed · Learner managed", { exact: true })
    .waitFor();
  await clean.close();
  await go(home);
  await btn("Practice project deep dive").click();
  await p.getByRole("combobox", { name: "Project context" }).waitFor();
  assert.equal(
    await p.getByRole("combobox", { name: "Project context" }).inputValue(),
    project,
  );
  await go(direct);
  await wait("Learner completed · Learner managed");
  if (process.argv[3] === "portfolio") {
    const { portfolioJourney } = await import("./portfolio-journey.mjs");
    await portfolioJourney({
      page: () => p,
      context: () => browser,
      launch,
      username,
      password,
      login,
      wait,
      shot,
      btn,
      link,
      label,
      go,
      api,
      career,
      saved,
      project,
      stage,
      home,
      direct,
      width,
    });
    await go(direct);
    await wait("Learner completed · Learner managed");
  }
  if (process.argv[3] === "center") {
    const { centerJourney } = await import("./center-journey.mjs");
    await centerJourney({
      page: () => p,
      context: () => browser,
      launch,
      username,
      password,
      login,
      wait,
      btn,
      link,
      label,
      go,
      api,
      career,
      saved,
      project,
      stage,
      width,
      output,
    });
    await go(direct);
    await wait("Learner completed · Learner managed");
  }
  const backup = await api("backup");
  if (process.argv[3] === "center")
    assert.ok(backup.features.includes("career-center-v1"));
  if (process.argv[3] === "portfolio")
    assert.ok(backup.features.includes("project-documents-v1"));
  assert.ok(backup.features.includes("project-studio-v1"));
  assert.equal(mongoose.connection.name, name);
  const { Career } = await import("../dist/api/career/model.js");
  assert.equal((await Career.deleteOne({ _id: "career@1" })).deletedCount, 1);
  for (let i = 0; i < 2; i++) {
    const { token } = await api("backup/preview", { backup });
    const result = await api("backup/apply", { backup, token });
    if (i) assert.equal(result.report.added, 0);
    assert.deepEqual((await api("backup")).records, backup.records);
  }
  await p.reload();
  await wait("Learner completed · Learner managed");
  if (process.argv[3] === "portfolio") {
    const restored = (await career()).studios[project].papers;
    const resume = restored.find((d) => d.versions[0].value.kind === "resume");
    assert.equal(resume.versions.length, 4);
    await go(home + "/docs/" + resume.id);
    await p
      .getByText(/Revisit on a new adapter/)
      .first()
      .waitFor();
    console.log(
      width,
      "K restored document, four revisions and withdrawn source",
    );
  }
  if (process.argv[3] === "center") {
    const restored = await career();
    assert.deepEqual(
      restored.items
        .filter((i) => i.kind === "application")
        .map((i) => i.values.Status),
      ["Rejected", "Offer received"],
    );
    await go("career/mission/review");
    await p.getByText(/2 active records including final outcomes/).waitFor();
    console.log(
      width,
      "K exact restored outcomes, schedule, records and repeat",
    );
  }
  }
  assert.deepEqual(errors, []);
  console.log(
    width,
    "I exact v5 recovery and idempotent repeat",
    browser.browser().version(),
  );
} catch (e) {
  console.error(
    new URL(p.url()).hash,
    (await p.locator("body").innerText()).slice(-680),
    errors,
  );
  throw e;
} finally {
  await browser?.close();
  server.close();
  await mongoose.disconnect();
  await rm(profile, { recursive: true, force: true });
}
async function pRequest() {
  return fetch(base + "/api/career");
}
