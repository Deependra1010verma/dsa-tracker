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
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { memoryTheory } from "../dist/api/theory/progress.js";
import { advance } from "../dist/api/dsaChallenge/deck.js";
import { allCases, allGuides } from "../dist/api/dsaChallenge/mixedFeedback.js";
import { familyOf, stageOf } from "../dist/api/dsaChallenge/mixed.js";
const width = Number(process.argv[2] || 390);
const profile = await mkdtemp(join(tmpdir(), "tutor-19d-"));
const output = process.env.DSA_TUTOR_SCREENSHOTS;
const errors = [],
  trace = [];
let p;
async function launch() {
  browser = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    viewport: { width, height: width < 600 ? 844 : 900 },
    isMobile: width < 600,
    hasTouch: width < 600,
    colorScheme: width < 600 ? "dark" : "light",
    reducedMotion: "reduce",
  });
  p = browser.pages()[0];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().includes("/api/tutor"))
      trace.push([
        r.request().method(),
        r.status(),
        new URL(r.url()).searchParams.get("minutes"),
      ]);
  });
  await p.goto(base + "/#tutor");
  const field = p.getByLabel("Username");
  await field.or(p.locator(".tutor-next")).first().waitFor();
  if (await field.isVisible()) {
    await field.fill(username);
    await p.getByLabel("Password", { exact: true }).fill(password);
    await p.locator(".auth-form button").click();
  }
  await ready();
}
const btn = (name) => p.getByRole("button", { name, exact: true }).first();
const get = async (path = "/tutor") => {
  const r = await p.request.get(base + "/api" + path);
  assert.ok(r.ok(), path + " " + r.status());
  return r.json();
};
const ready = async () => {
  await p.locator(".tutor").waitFor();
  await p.waitForFunction(
    () =>
      !document.querySelector(".tutor [role=status],.tutor [role=alert]") &&
      document.querySelector(".tutor .tutor-plan"),
  );
};
async function save(name) {
  const [r] = await Promise.all([
    p.waitForResponse(
      (r) => r.url().endsWith("/api/tutor") && r.request().method() === "POST",
    ),
    btn(name).click(),
  ]);
  assert.equal(r.status(), 200);
  await ready();
  return (await r.json()).session;
}
const shot = async (name) => {
  await ready();
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  if (process.env.DSA_AXE_PATH) {
    if (!(await p.evaluate(() => !!window.axe)))
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await window.axe.run(".tutor")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      ),
      [],
    );
  }
  if (output) {
    await mkdir(output, { recursive: true });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({
      path: output + "/" + name + "-" + width + ".png",
      fullPage: true,
    });
  }
};
async function setDate(value) {
  const details = p.locator(".tutor-summary").first();
  if (!(await details.evaluate((el) => el.open)))
    await details.locator("summary").click();
  await p.getByLabel("Study interview date").fill(value);
  await Promise.all([
    p.waitForResponse(
      (r) => r.url().includes("/api/tutor") && r.request().method() === "GET",
    ),
    btn("Save interview date").click(),
  ]);
  await ready();
}
const choice = async (label, val) => {
  await Promise.all([
    p.waitForResponse(
      (r) => r.url().includes("/api/tutor?") && r.status() === 200,
    ),
    p.getByRole("combobox", { name: label, exact: true }).selectOption(val),
  ]);
  await ready();
};
try {
  await launch();
  let releaseRead;
  const hung = new Promise((resolve) => {
    releaseRead = resolve;
  });
  await p.route(
    "**/api/tutor",
    async (route) => {
      await hung;
      await route.continue().catch(() => {});
    },
    { times: 1 },
  );
  await p.reload({ waitUntil: "domcontentloaded" });
  await btn("Retry loading").click();
  await ready();
  releaseRead();
  // Confirm tomorrow's two blocks before studying independently today.
  await p.goto(base + "/#career/planner");
  const careerSave = async (name) => {
    const [r] = await Promise.all([
      p.waitForResponse(
        (r) =>
          r.url().endsWith("/api/career") && r.request().method() === "POST",
      ),
      btn(name).click(),
    ]);
    assert.equal(r.status(), 200);
    await p.waitForFunction(
      () =>
        !document.querySelector(
          ".career-hub [role=status],.career-hub [role=alert]",
        ),
    );
  };
  await btn("Edit availability").click();
  await p.getByLabel("Time zone").fill("Asia/Kolkata");
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.now() + 86400000));
  await p.getByLabel("Daily minutes", { exact: true }).fill("40");
  for (const [index, time] of ["07:00", "19:00"].entries()) {
    await btn("Add weekly window").click();
    await p
      .getByLabel("Weekday", { exact: true })
      .nth(index)
      .selectOption(weekday);
    await p.getByLabel("start", { exact: true }).nth(index).fill(time);
    await p
      .getByLabel("end", { exact: true })
      .nth(index)
      .fill(index ? "20:00" : "08:00");
  }
  await careerSave("Save availability");
  await btn("Generate week").click();
  await careerSave("Confirm proposed blocks");
  const confirmed = await get("/career");
  assert.equal(confirmed.blocks.length, 2);
  await p.goto(base + "/#tutor");
  await ready();
  const before = await get();
  assert.equal(before.week.days[1].reserved, 40);
  assert.equal(before.week.days[1].available, 0);
  await p.locator(".tutor-summary summary").first().click();
  await shot("weekly");
  assert.equal(before.settings.minutes, 20);
  assert.ok(!before.guidance.deadline);
  const when = new Date(Date.parse(before.day) + 2 * 86400000)
    .toISOString()
    .slice(0, 10);
  await setDate(when);
  const after = await get();
  assert.notDeepEqual(after.plan, before.plan);
  assert.equal(
    after.cards.find((c) => c.key === after.plan[0]).domain,
    "interview",
  );
  console.log(width, "control and near", before.plan, after.plan);
  assert.equal(after.guidance.deadline.days, 2);
  await p.getByText("Interview in 2 days", { exact: true }).waitFor();
  await p.getByText("Goals and priorities", { exact: true }).click();
  await choice("Subject priority", "java");
  await p.getByText("Goals and priorities", { exact: true }).click();
  await p
    .locator(".tutor-next h2")
    .filter({ hasText: /Rehearse/ })
    .waitFor();
  await shot("deadline");
  assert.match(await p.locator(".tutor-next h2").innerText(), /Java/);
  await btn("Open activity only").click();
  await p.getByRole("combobox", { name: "Time limit" }).waitFor();
  assert.equal(
    await p.getByRole("combobox", { name: "Time limit" }).inputValue(),
    "15",
  );
  await p.goto(base + "/#tutor");
  await ready();
  await p.getByText("Goals and priorities", { exact: true }).click();
  await choice("Subject priority", "db");
  await p.getByText("Goals and priorities", { exact: true }).click();
  const active = await save("Start study session");
  assert.ok(active.items[0].key.startsWith("question/db:"));
  await btn("Open activity").click();
  await btn("Start this question").click();
  await p
    .getByLabel("Your response")
    .fill(
      "Check the cardinality of each join. Two matching rows on the right produce two result rows for one matching left row.",
    );
  const response = p.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/api/career"),
  );
  await btn("Submit first response").click();
  assert.equal((await response).status(), 200);
  await p.goto(base + "/#tutor");
  await ready();
  await p
    .getByText(/Written interview response · ungraded/)
    .first()
    .waitFor();
  const submitAdjustment = async (data) =>
    p.request.post(base + "/api/tutor", { headers: { origin: base }, data });
  const premature = await submitAdjustment({
    action: "adjust",
    session: active._id,
    expected: active.revision,
    operation: randomUUID(),
    settings: { ...active.settings, minutes: 30 },
    keys: [active.items[1].key],
  });
  assert.equal(premature.status(), 409);
  assert.match((await premature.json()).message, /New work was recorded/);
  assert.deepEqual((await get()).session, active);
  const done = await save("Confirm and continue");
  assert.equal(done.items[0].state, "done");
  assert.notEqual(
    await p.locator(".tutor-next h2").innerText(),
    active.items[0].title,
  );
  await p.getByText("Adjust session time", { exact: true }).click();
  await p.getByLabel("New total minutes").fill("30");
  await btn("Preview remaining plan").click();
  await btn("Accept adjusted plan").waitFor();
  await btn("Keep current plan").click();
  assert.deepEqual((await get()).session, done);
  await btn("Preview remaining plan").click();
  await btn("Accept adjusted plan").waitFor();
  assert.equal((await get()).session.revision, done.revision);
  const request = p.waitForRequest(
    (r) => r.url().endsWith("/api/tutor") && r.method() === "POST",
  );
  const adjusted = await save("Accept adjusted plan");
  const command = (await request).postDataJSON();
  const duplicate = await submitAdjustment(command);
  assert.equal(duplicate.status(), 200);
  assert.deepEqual((await duplicate.json()).session, adjusted);
  const stale = await submitAdjustment({ ...command, operation: randomUUID() });
  assert.equal(stale.status(), 409);
  assert.match((await stale.json()).message, /another device/);
  assert.deepEqual((await get()).session, adjusted);
  assert.deepEqual(adjusted.items[0], done.items[0]);
  assert.equal(adjusted.settings.minutes, 30);
  const unchanged = await get("/career");
  assert.deepEqual(unchanged.blocks, confirmed.blocks);
  assert.deepEqual(unchanged.scheduleHistory, confirmed.scheduleHistory);
  console.log(
    width,
    "G passed: schedule and history unchanged through adjustment",
  );
  let dropped;
  await p.route(
    "**/api/tutor",
    async (route) => {
      dropped = route.request().postDataJSON();
      await route.abort("connectionfailed");
    },
    { times: 1 },
  );
  await btn("Pause session").click();
  await btn("Retry same change").waitFor();
  assert.equal(dropped.action, "pause");
  assert.deepEqual((await get()).session, adjusted);
  await p.reload();
  await btn("Retry same change").waitFor();
  const paused = await save("Retry same change");
  assert.equal(paused.receipts.at(-1).id, dropped.operation);
  assert.equal(paused.revision, adjusted.revision + 1);
  await browser.close();
  await launch();
  assert.deepEqual((await get()).session, paused);
  await save("Resume session");
  await shot("resumed");
  await save("End session");
  await setDate("");
  console.log(
    width,
    "A B D passed including Interview Lab submission, preview, accept, actual Chrome restart",
  );
  // Two concurrent reads, with the first withheld until the newer context has rendered.
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  const matcher = "**/api/tutor?*";
  await p.route(matcher, async (route) => {
    if (new URL(route.request().url()).searchParams.get("minutes") === "10") {
      await gate;
      await route.continue().catch(() => {});
    } else await route.continue();
  });
  const waiting = p.waitForRequest(
    (r) => r.url().includes("/api/tutor?") && r.url().includes("minutes=10"),
  );
  await p.getByLabel("Available time").selectOption("10");
  await waiting;
  await choice("Available time", "60");
  release();
  await p.unroute(matcher);
  await choice("Session context", "mixed");
  await p.getByText("Goals and priorities", { exact: true }).click();
  await choice("Subject priority", "any");
  await p.getByText("Goals and priorities", { exact: true }).click();
  await p.locator(".tutor-plan summary").click();
  await shot("mixed");
  const mixed = await save("Start study session");
  const actual = await get();
  const domains = mixed.items.map(
    (i) => actual.cards.find((c) => c.key === i.key)?.domain,
  );
  assert.ok(mixed.items.reduce((n, i) => n + i.minutes, 0) <= 60);
  for (const d of ["interview", "theory", "dsa"])
    assert.ok(domains.includes(d), JSON.stringify(domains));
  await save("End session");
  console.log(width, "E passed", domains);
  await p.goto(base + "/#dsa");
  await p.getByLabel("Search problems").fill("Koko Eating Bananas");
  await p
    .locator(".table-problem-row")
    .filter({ has: p.getByText("Koko Eating Bananas", { exact: true }) })
    .first()
    .getByTitle("Open Problem Workspace")
    .click();
  const detail = p.getByRole("button", { name: /Open Full Workspace/i });
  await detail.or(btn("Quick log")).first().waitFor();
  if (await detail.isVisible()) await detail.click();
  await btn("Quick log").waitFor();
  await p
    .context()
    .route(/^https:\/\/(www\.)?leetcode.com\//, (r) =>
      r.fulfill({ status: 200, body: "Isolated practice return" }),
    );
  const opened = p.waitForEvent("popup");
  await btn("Practice").click();
  const win = await opened;
  await win.waitForLoadState();
  assert.match(win.url(), /koko-eating-bananas/);
  await win.close();
  for (let i = 0; i < 2; i++) {
    await btn("Quick log").click();
    await p.getByLabel("Outcome", { exact: true }).selectOption("Unsuccessful");
    await p.getByText("Add optional evidence").click();
    await p
      .getByLabel("External verdict (self-reported)")
      .selectOption("Wrong answer");
    const post = p.waitForResponse(
      (r) => r.url().endsWith("/attempts") && r.request().method() === "POST",
    );
    await btn("Record outcome").click();
    const a = (await (await post).json()).attempt;
    assert.equal(a.report.verdict, "Wrong answer");
    assert.equal(a.evidence[0].assurance, "self-reported");
    assert.equal(a.mistakeEdits, undefined);
    const history = p.locator(".practice-strip details").first();
    if (!(await history.evaluate((el) => el.open)))
      await history.locator("summary").first().click();
    const label = p
      .locator(".attempt-history li")
      .filter({ has: p.locator(".attempt-mistakes") })
      .first()
      .locator(".attempt-mistakes");
    await label.locator("summary").click();
    await label.getByLabel("Off-by-one error").check();
    const edit = p.waitForResponse(
      (r) => r.url().endsWith("/mistakes") && r.request().method() === "PATCH",
    );
    await label.getByRole("button", { name: "Save mistake labels" }).click();
    assert.equal((await edit).status(), 200);
  }
  await p.goto(base + "/#tutor");
  await ready();
  await p
    .locator(".tutor-next")
    .getByText(/two adjacent candidates/)
    .waitFor();
  await shot("repair");
  // Set a deterministic pending transfer in the disposable server, then answer through the UI.
  const step = (r, action) =>
    advance(
      r,
      { operation: randomUUID(), revision: r?.revision ?? null, action },
      new Date(),
    );
  let deck = step(null, "expand");
  const pair = allCases
    .map((_, i) => i)
    .filter((id) => allGuides[familyOf(id)].family === "Binary search");
  const order = deck.mixed.order;
  deck.mixed.order = [pair[0], ...order.filter((id) => id !== pair[0])];
  deck = step(deck, {
    reasoning: "Trace a feasible range",
    assisted: false,
    confident: false,
    output: allCases[pair[0]].expected,
  });
  deck = step(deck, allCases[pair[0]].valid[0]);
  deck.mixed.order = [
    pair[0],
    pair[1],
    ...deck.mixed.order.filter((id) => id !== pair[0] && id !== pair[1]),
  ];
  assert.equal(stageOf(pair[1]), 1);
  memoryTheory.set(deck._id, deck);
  await p.goto(base + "/#dsa/mixed");
  await p.getByLabel("Integer result").fill(allCases[pair[1]].expected);
  await p
    .locator(".mixed-practice textarea")
    .fill(
      "Maintain feasible endpoints. Discard a half only after checking the monotone predicate.",
    );
  await btn("Save prediction").click();
  await p.getByRole("radio").nth(allCases[pair[1]].valid[0]).check();
  await btn("Check approach").click();
  await btn("Continue round").waitFor();
  await p.goto(base + "/#tutor");
  await ready();
  const fixed = await get();
  assert.ok(
    fixed.cards.some(
      (c) =>
        c.key.startsWith("verify-repair/") && c.reason.includes("unassisted"),
    ),
  );
  assert.ok(!fixed.cards.some((c) => c.key.startsWith("repair/")));
  assert.equal(fixed.signals.verified, 0);
  assert.deepEqual(errors, []);
  console.log(
    width,
    "C F passed with manual provenance, recurring labels and unassisted transfer, no page errors",
  );
} catch (e) {
  console.error({
    width,
    hash: new URL(p.url()).hash,
    requests: trace.slice(-9),
    errors,
    visible: (await p.locator("body").innerText()).slice(-850),
  });
  throw e;
} finally {
  await browser?.close();
  server.close();
  await rm(profile, { recursive: true, force: true });
}
