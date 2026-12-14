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
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function login(p, ready = ".tutor-next") {
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.locator(ready).waitFor();
}
const { caseFile } = await import("../dist/api/theory/javaFeedback.js");
const { memoryTheory, applyProgress } =
  await import("../dist/api/theory/progress.js");
const { networkRef } = await import("../dist/api/theory/contract.js");
const { memoryCareer } = await import("../dist/api/career/model.js");
const width = Number(process.argv[2] || 390);
const output = process.env.DSA_KNOWLEDGE_SHOTS;
const errors = [];
let p;
try {
  browser = await chromium.launch({ channel: "chrome" });
  p = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 900 },
    reducedMotion: "reduce",
    colorScheme: width === 390 ? "dark" : "light",
    isMobile: width === 390,
    hasTouch: width === 390,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  const go = (hash) => p.goto(base + "/#" + hash);
  const btn = (name) => button(p, name).first();
  const link = (name) => p.getByRole("link", { name, exact: true }).first();
  const api = async (path, body) => {
    const req = await p.request.fetch(base + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { origin: base },
      data: body,
    });
    assert.equal(req.status(), 200, path + " " + req.status());
    return req.json();
  };
  const detail = async (id) => (await api("knowledge?id=" + id)).detail;
  const shot = async (name) => {
    const area = p.locator(".kmap");
    await area.locator("h2").waitFor();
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
          (await window.axe.run(".kmap")).violations.map((v) => [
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
  const heading = (t) => p.locator(".kmap h2").filter({ hasText: t }).waitFor();
  assert.equal((await p.request.get(base + "/api/knowledge")).status(), 401);
  await go("knowledge");
  await login(p, ".km-search");
  const filterStart = performance.now();
  await p
    .getByRole("combobox", { name: "Subject", exact: true })
    .selectOption("oop");
  await p
    .locator(".km-list")
    .getByText("Records and defensive copying", { exact: true })
    .waitFor();
  console.log(
    width,
    "Subject to list ms",
    Math.round(performance.now() - filterStart),
  );
  await shot("browse");
  await p.getByText("Records and defensive copying", { exact: true }).click();
  await heading("Records and defensive copying");
  await link("Aliasing and pass by value").click();
  await heading("Aliasing and pass by value");
  await link("Open lesson").click();
  await p.getByLabel("Chapter", { exact: true }).waitFor();
  assert.equal(new URL(p.url()).hash, "#theory/java/java:reference-copy");
  console.log(width, "A prerequisite reached");
  async function pilot(ref, match) {
    await btn("Explore & Experiment").click();
    await btn("Try unseen case").click();
    await p
      .locator(".pilot-lab textarea")
      .fill("Synthetic private trace " + ref);
    let pair;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const { review } = caseFile(
          ref,
          "initial",
          {
            pilot: {
              initial: {
                at: new Date().toISOString(),
                first: { prediction: i, mechanism: j },
              },
            },
          },
          Date.now(),
        );
        if (review.outcome === match && review.reason === match) pair = [i, j];
      }
    for (const [i, n] of [...pair, 1].entries())
      await p
        .locator(".pilot-lab fieldset fieldset")
        .nth(i)
        .getByRole("radio")
        .nth(n)
        .check();
    await btn("Save first response & compare").click();
    await btn("Rebuild the mechanism").waitFor();
  }
  await go("theory/java/oop:records");
  await p.waitForFunction(
    () =>
      (document.querySelector(".pilot-frame") &&
        document.querySelector("select[aria-label=Concept]")?.value ===
          "oop:records") ||
      [...document.querySelectorAll("select")].some(
        (s) => s.value === "oop:records",
      ),
  );
  await pilot("java.snapshot@1", false);
  await go("knowledge/oop:records");
  await heading("Records and defensive copying");
  const prior = await detail("oop:records");
  assert.equal(prior.hint.target, "java:reference-copy");
  assert.equal(
    (await detail("java:reference-copy")).state,
    "Not independently assessed",
  );
  await shot("diagnostic");
  await link("Study tutor").click();
  await p.locator(".tutor-next").waitFor();
  await p.getByLabel("Available time").selectOption("5");
  await p
    .locator(".tutor-next")
    .getByText("Inspect evidence and connections")
    .waitFor();
  await p
    .locator(".tutor-next")
    .getByText(/Est. 5 min/)
    .waitFor();
  await link("Inspect evidence and connections").click();
  await heading("Records and defensive copying");
  await link("Explore Aliasing and pass by value").click();
  await heading("Aliasing and pass by value");
  await link("Open lesson").click();
  await pilot("java.alias@1", true);
  await go("knowledge/java:reference-copy");
  await heading("Aliasing and pass by value");
  assert.equal(
    (await detail("java:reference-copy")).state,
    "Independent match",
  );
  const improved = await detail("oop:records");
  assert.equal(improved.state, "Check missed");
  assert.equal(improved.hint.target, "oop:records");
  assert.ok(!JSON.stringify(improved).includes("Synthetic private trace"));
  await shot("improved");
  console.log(
    width,
    "B C D fixed miss, 5 min Tutor, independent match, retest with preserved miss",
  );
  await go("knowledge/spring:transactions");
  await heading("Transactions and proxies");
  await link("Interview practice").click();
  await btn("Start this question").click();
  await p
    .getByLabel("Your response")
    .fill(
      "I can identify the service boundary but need to check visibility across sessions.",
    );
  await p
    .getByRole("combobox", { name: "Confidence" })
    .selectOption("Uncertain");
  await btn("Submit first response").click();
  await p.getByText("Finish round", { exact: true }).click();
  await btn("Confirm finish").click();
  await link("Explore related concepts and review").click();
  await heading("Transactions and proxies");
  const interview = await detail("spring:transactions");
  assert.equal(interview.hint.target, "db:isolation");
  await shot("interview");
  await p.locator(".km-hint a").click();
  await heading((await detail("db:isolation")).name);
  await link("Open lesson").click();
  await p.waitForURL("**/#theory/db/db:isolation");
  await p.getByLabel("Concept", { exact: true }).waitFor();
  console.log(width, "E completed interview uncertainty, review in DBMS");
  await go("knowledge/net:http");
  await link("Recall diagram").click();
  const stages = async () => {
    for (const [i, label] of ["DNS", "TCP", "TLS", "HTTP"].entries())
      await p.getByLabel("Stage " + (i + 1), { exact: true }).fill(label);
    await btn("Submit first response").click();
  };
  await stages();
  await btn("Remind me in three days").click();
  await p.getByText(/Optional recall ·/).waitFor();
  await go("revision");
  await link("Review concepts and scheduled checks").click();
  await p.locator(".km-list").waitFor();
  assert.equal((await detail("net:http")).scheduled, 1);
  // Recreate that history at a past instant, without bypassing the server gate.
  const earlier = new Date(Date.now() - 4 * 86400000);
  let row = null;
  for (const input of [
    {
      task: "diagram",
      action: "submit",
      answers: ["DNS", "TCP", "TLS", "HTTP"],
    },
    { task: "delayed", action: "schedule" },
  ]) {
    row = applyProgress(
      networkRef,
      row,
      {
        expected: row?.revision ?? null,
        operation: randomUUID(),
        change: { visual: { edition: "journey.visual-recall@1", ...input } },
      },
      earlier,
    );
    assert.ok(row);
  }
  memoryTheory.set(networkRef, row);
  await go("knowledge/net:http");
  await btn("Delayed diagram recall").waitFor();
  await shot("revision");
  await btn("Delayed diagram recall").click();
  await stages();
  await p.getByRole("heading", { name: "Trace the connections" }).waitFor();
  const completed = await detail("net:http");
  assert.equal(completed.scheduled, 0);
  assert.equal(completed.state, "Delayed match");
  console.log(width, "F scheduled once and completed due retrieval");
  await go("knowledge/oop:records");
  await heading("Records and defensive copying");
  const before = await api("tutor"),
    backup = await api("backup");
  memoryTheory.clear();
  memoryCareer.clear();
  await p.route(
    "**/api/knowledge?*",
    (r) => r.fulfill({ status: 503, json: { message: "Synthetic outage" } }),
    { times: 1 },
  );
  await p.reload();
  await btn("Retry map").click();
  await heading("Records and defensive copying");
  assert.equal((await detail("oop:records")).count, 0);
  const restoreStart = performance.now();
  const { token } = await api("backup/preview", { backup });
  await api("backup/apply", { backup, token });
  console.log(
    width,
    "Preview and apply ms",
    Math.round(performance.now() - restoreStart),
  );
  await p.reload();
  await heading("Records and defensive copying");
  assert.deepEqual(await detail("oop:records"), improved);
  assert.deepEqual(await detail("net:http"), completed);
  assert.deepEqual(await detail("spring:transactions"), interview);
  assert.deepEqual((await api("tutor")).plan, before.plan);
  assert.deepEqual(errors, []);
  console.log(
    width,
    "G 503 retry, v5 restore, refresh and same recommendations, no page errors",
    browser.version(),
  );
} catch (e) {
  console.error(
    new URL(p.url()).hash,
    errors,
    (await p.locator("body").innerText()).slice(-540),
  );
  throw e;
} finally {
  await browser?.close();
  server.close();
}
