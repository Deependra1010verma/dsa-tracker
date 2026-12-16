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
const read = (p) =>
  p.evaluate(async () => await (await fetch("/api/tutor")).json());
async function login(p, ready = ".tutor-next") {
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.locator(ready).waitFor();
}
async function clickSaved(p, name) {
  const [response] = await Promise.all([
    p.waitForResponse(
      (r) => r.url().endsWith("/api/tutor") && r.request().method() === "POST",
    ),
    button(p, name).first().click(),
  ]);
  assert.equal(response.status(), 200);
  await p.waitForFunction(
    () =>
      !document.querySelector(".tutor [role=status]") &&
      !document.querySelector(".tutor [role=alert]"),
  );
}
async function picture(p, name) {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  if (process.env.DSA_AXE_PATH) {
    await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await window.axe.run(".tutor")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      ),
      [],
    );
  }
  if (process.env.DSA_TUTOR_SCREENSHOTS) {
    await mkdir(process.env.DSA_TUTOR_SCREENSHOTS, { recursive: true });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({
      path: process.env.DSA_TUTOR_SCREENSHOTS + "/" + name + ".png",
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
  await p.goto(base + "/#tutor");
  await login(p);
  await button(p, "Start study session").waitFor();
  const measure = await p.evaluate(async () => {
    const times = [];
    let bytes = 0;
    for (let i = 0; i < 9; i++) {
      const t = performance.now();
      const response = await fetch("/api/tutor");
      const text = await response.text();
      bytes = new TextEncoder().encode(text).length;
      times.push(performance.now() - t);
    }
    const sorted = times.slice(1).sort((a, b) => a - b);
    return {
      bytes,
      firstMs: times[0],
      medianWarmMs: (sorted[3] + sorted[4]) / 2,
      maxWarmMs: sorted.at(-1),
    };
  });
  console.log("Tutor read", measure, "Chrome", browser.version());
  await p.locator(".tutor-next summary").focus();
  await p.keyboard.press("Enter");
  await p.getByText("Evidence source", { exact: true }).waitFor();
  await p.keyboard.press("Enter");
  const firstTitle = await p.locator(".tutor-next h2").innerText();
  await button(p, "Show an alternative").click();
  assert.notEqual(await p.locator(".tutor-next h2").innerText(), firstTitle);
  await p.getByLabel("Available time").selectOption("custom");
  await p.getByLabel("Minutes (5–240)").fill("17");
  await p.getByLabel("Session context").selectOption("backend");
  await p.getByText("Goals and priorities", { exact: true }).click();
  await p.getByLabel("Subject priority").selectOption("java");
  await p.getByText("Goals and priorities", { exact: true }).click();
  await button(p, "Start study session").isEnabled();
  await p
    .getByText("Choose a collection for a workload", { exact: true })
    .first()
    .waitFor();
  await picture(p, "tutor-desktop");
  await clickSaved(p, "Start study session");
  let v = await read(p);
  assert.equal(v.session.settings.minutes, 17);
  assert.ok(v.session.items.length >= 2);
  await button(p, "Open activity").click();
  await p.locator(".tutor").waitFor({ state: "detached" });
  await p
    .getByRole("heading", { name: /Java Collections/ })
    .first()
    .waitFor();
  assert.ok((await read(p)).session.items.every((i) => i.state === "pending"));
  await p.getByRole("button", { name: "Open Study Tutor" }).click();
  await p.getByRole("button", { name: "Pause session" }).waitFor();
  await m.goto(base + "/#home");
  await login(m, ".home-feature");
  await button(m, "Open activity").click();
  await m.getByRole("link", { name: "← Return to study session" }).click();
  await m.locator(".tutor-next").waitFor();
  assert.equal((await read(m)).session._id, v.session._id);
  await picture(m, "tutor-mobile");
  await button(m, "Replace").first().click();
  const replace = m.getByLabel("Replacement activity");
  const option = await replace.locator("option").nth(1).getAttribute("value");
  const [patched] = await Promise.all([
    m.waitForResponse(
      (r) => r.url().endsWith("/api/tutor") && r.request().method() === "POST",
    ),
    replace.selectOption(option),
  ]);
  assert.equal(patched.status(), 200);
  await clickSaved(m, "Move earlier");
  // Recover a pending pause while the initial mobile evidence read is stalled.
  const tutorPath = "**/api/tutor";
  let unlock;
  const stalled = new Promise((resolve) => { unlock = resolve; });
  const started = performance.now();
  await m.route(tutorPath, async (route) => {
    if (route.request().method() === "GET") {
      await stalled;
      await route.continue();
    } else await route.fulfill({status: 503, json: {message: "Pause unavailable"}});
  });
  await button(m, "Pause session").click();
  await m.getByText("Pause unavailable").waitFor();
  const initial = m.waitForRequest(r => r.url().endsWith("/api/tutor"));
  await m.reload();
  await initial;
  await button(m, "Retry same change").click();
  await m.getByText("Pause unavailable").waitFor();
  const resumed = m.waitForResponse(r => r.url().endsWith("/api/tutor") && r.request().method() === "GET");
  unlock();
  await resumed;
  await m.unroute(tutorPath);
  console.log("Mobile #tutor retry 503, elapsed ms", Math.round(performance.now()-started));
  await m.getByText(/Loading learning evidence/).waitFor({state:"detached"});
  await clickSaved(m, "Retry same change");
  await button(m, "Resume session").waitFor();
  await p.reload();
  await button(p, "Resume session").waitFor();
  await clickSaved(p, "Resume session");
  // A POST commits but its response is lost. The request ID and expected revision survive refresh.
  await p.route("**/api/tutor", async (route) => {
    if (route.request().method() === "POST") {
      await route.fetch();
      await route.abort("failed");
    } else await route.continue();
  });
  await button(p, "I completed this").first().click();
  await button(p, "Retry same change").waitFor();
  v = await read(p);
  assert.equal(v.session.items.filter((i) => i.state === "done").length, 1);
  const revision = v.session.revision;
  await p.unroute("**/api/tutor");
  await p.reload();
  await button(p, "Retry same change").waitFor();
  await clickSaved(p, "Retry same change");
  assert.equal((await read(p)).session.revision, revision);
  await desktop.clearCookies();
  await button(p, "Pause session").click();
  await p.getByLabel("Username").waitFor();
  await login(p);
  await clickSaved(p, "Retry same change");
  await button(p, "Resume session").waitFor();
  await clickSaved(p, "Resume session");
  await clickSaved(p, "Skip");
  await clickSaved(p, "End session");
  await button(p, "Start study session").waitFor();
  const final = await read(p);
  assert.equal(final.session, null);
  assert.equal(final.ended.length, 1);
  assert.equal(
    final.ended[0].items.filter((i) => i.state === "done").length,
    1,
  );
  assert.equal(final.summary.objective, 0);
  await m.reload();
  await button(m, "Start study session").waitFor();
  assert.equal(await m.getByLabel("Minutes (5–240)").inputValue(), "17");
  // Submit a stable fixture through the ordinary learner API, then reopen its actual curriculum prerequisite.
  const evidence = await m.evaluate(async () => {
    const response = await fetch("/api/theory/java.retained-export@1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        operation: crypto.randomUUID(),
        expected: null,
        change: {
          visual: {
            edition: "retained-export.recall@1",
            task: "transfer",
            action: "submit",
            answers: ["wrong", "wrong", "Fixture note"],
          },
        },
      }),
    });
    return response.status;
  });
  assert.equal(evidence, 200);
  // Recreate the exact refresh boundary from Batch 15. Observe the request,
  // loading state, failed read and retry before attempting to select an intent.
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await m.route("**/api/tutor", async (route) => {
    await gate;
    await route.fulfill({
      status: 503,
      json: { message: "Fixture evidence temporarily unavailable" },
    });
  });
  const requested = m.waitForRequest((r) => r.url().endsWith("/api/tutor"));
  await m.reload();
  await requested;
  await m.getByText("Loading learning evidence…", { exact: true }).waitFor();
  assert.equal(await m.getByLabel("Find an activity").count(), 0);
  await button(m, "Retry loading").click();
  await m.getByText("Loading learning evidence…", { exact: true }).waitFor();
  release();
  await m
    .getByRole("alert")
    .filter({ hasText: "Fixture evidence temporarily unavailable" })
    .waitFor();
  await m.unroute("**/api/tutor");
  await button(m, "Reload tutor").click();

  await m.getByLabel("Find an activity").selectOption("prerequisite");
  const prerequisiteView = await read(m);
  assert.ok(
    prerequisiteView.cards.some(
      (card) => card.category === "prerequisite" && card.preview,
    ),
    "Submitted transfer miss must yield a visual prerequisite after earlier session work: " +
      JSON.stringify({
        active: !!prerequisiteView.session,
        done: prerequisiteView.ended.flatMap((s) =>
          s.items.map((i) => [i.key, i.state]),
        ),
        available: prerequisiteView.cards.map((c) => [c.category, c.key]),
      }),
  );
  await m.getByText("Preview the visual lesson", { exact: true }).click();
  await m.locator(".tutor-preview svg").waitFor();
  // This caption belongs to the Tutor preview. Batch 19A opens the cart film.
  await m.locator(".tutor-preview").getByText("Shared object, separate parameters", { exact: true }).waitFor();
  await picture(m, "prerequisite-mobile");
  await button(m, "Open activity only").click();
  await m.waitForURL("**/#theory/java/java:reference-copy");
  await m.locator(".java-study-path .pilot-frame svg").waitFor();
  assert.equal(await m.getByLabel("Concept", { exact: true }).inputValue(), "java:reference-copy");
  await m.getByText("The café adds lime and ice. Why does only lime reach your cart?", { exact: true }).waitFor();
  assert.equal(await m.locator(".pilot-code [aria-current=step]").count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Passed authenticated desktop and mobile tutor flow, budget, alternatives, direct launch, reorder, cross-device pause/resume, retry, expiry, refresh and daily summary.",
  );
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
