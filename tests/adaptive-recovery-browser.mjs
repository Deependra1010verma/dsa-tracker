import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fork } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test",
  DSA_RESTORE_EMPTY: process.send && process.argv[2] === "restore-fixture" ? "1" : "",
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
    ? "mongodb://127.0.0.1:" + port + "/batch49j2_" + randomUUID().replaceAll("-", "")
    : "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";

if (process.send && process.argv[2] === "restore-fixture") {
  process.send({ base, password });
  process.once("disconnect", () =>
    server.close(async () => {
      await (await import("mongoose")).default.disconnect();
    }),
  );
} else {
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
  const { caseFile } = await import("../dist/api/theory/javaFeedback.js");
  const { journey } = await import("../dist/api/learning/catalog.js");
  const topic = "frontend:state",
    ref = journey.topics.get(topic).edition;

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
      const a = { first: first(...pair), at };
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
        path: "docs/images/batch-49j2/" + name + ".png",
        animations: "disabled",
      });
    }
    await d.locator(".home-feature").waitFor();
    assert.equal((await read(d)).plan[0].href, "#learn/topic/java:types/overview");
    await capture(d, "desktop-today");
    for (const [entry, root] of Object.entries({
      learn: ".course",
      practice: ".hub",
      knowledge: ".kmap",
      revision: ".revision-dashboard",
    })) {
      await d.goto(base + "#" + entry);
      const summary = d.locator(root + " .plan-link summary");
      await summary.focus();
      await d.keyboard.press("Enter");
      const activity = d.locator(root + " .plan-link a");
      await activity.waitFor();
      assert.equal(await activity.getAttribute("href"), "#learn/topic/java:types/overview");
      assert.equal(await activity.innerText(), (await read(d)).plan[0].title);
      await d.keyboard.press("Enter");
      await activity.waitFor({ state: "hidden" });
    }
    console.log(
      "Learn, Practice, Knowledge and Revision share the keyboard-accessible daily choice",
    );
    const p = await open(390, "#career/planner");
    const show = async (x) => {
      const panel = x.getByText("Roadmap priorities and targets");
      await panel.waitFor();
      if (!(await x.getByLabel("Weekend minutes per day").isVisible())) await panel.click();
    };
    const choose = (page, v) =>
      page.getByRole("combobox", { name: "Priority", exact: true }).selectOption(v);
    await d.goto(base + "#career/planner");
    await show(p);
    await show(d);
    await p.context().setOffline(true);
    await choose(p, "frontend");
    await buttons(p, "Save priorities").click();
    await p.getByText(/Save pending on this device/).waitFor();
    await choose(d, "spring");
    await buttons(d, "Save priorities").click();
    await d.waitForFunction(
      async () =>
        (await (await fetch("/api/career/home")).json()).decision.profile.focus === "spring",
    );
    await p.context().setOffline(false);
    await p.getByText(/Another device changed/).waitFor();
    await p.getByText(/Compare saved and local/).click();
    await capture(p, "mobile-conflict");
    await p.reload();
    await p.getByText(/Another device changed/).waitFor();
    assert.equal((await read(d)).profile.focus, "spring");
    await buttons(p, "Use my version instead").click();
    await p.waitForFunction(
      async () =>
        (await (await fetch("/api/career/home")).json()).decision.profile.focus === "frontend",
    );
    await show(p);
    await choose(p, "db");
    await p.route(
      "**/api/career",
      async (r) => {
        if (r.request().method() !== "POST") return r.continue();
        await r.fetch();
        await r.abort();
      },
      { times: 1 },
    );
    await buttons(p, "Save priorities").click();
    await p.getByText(/Save unconfirmed/).waitFor();
    const revision = (await read(d)).revision;
    await p.reload();
    await p.getByText("Roadmap priorities and targets").waitFor();
    await p.waitForFunction(
      async () => (await (await fetch("/api/career/home")).json()).decision.profile.focus === "db",
    );
    assert.equal((await read(d)).revision, revision);
    const origin = "#learn/topic/frontend:state/trace";
    await d.goto(base + origin);
    await d.getByRole("heading", { name: "React state snapshots and batching" }).first().waitFor();

    await d.goto(base + "#tutor");
    await d.getByText("Work through this concept").click();
    await d.getByText("Simple explanation · Hinglish").click();
    await d.locator(".teaching [lang=hi-Latn]").waitFor();
    await capture(d, "desktop-teaching");
    await d.getByText("Check a possible prerequisite gap").click();
    await d.getByText(/Which render supplied/).click();
    await d.getByText("Trace the example").click();
    await d.getByRole("button", { name: "Return to original step" }).waitFor();
    await d.reload();
    await d.getByText("Practice a variation").click();
    await buttons(d, "Return to original step").click();
    await d.waitForURL("**/" + origin);
    const second = "#learn/topic/frontend:effects/trace";
    await d.goto(base + second);
    await d.locator(".course-reader h1").waitFor();
    await d.goto(base + "#tutor");
    await d.getByText("Check a possible prerequisite gap").click();
    await d.getByText(/Which updates depend/).click();
    await d.locator(".course-reader .course-prep summary").click();
    await d.locator(".course-reader .course-prep a").first().click();
    await d.getByText("Back one step").click();
    await d.getByText("Trace the example").click();
    await d.getByText("Practice a variation").click();
    await d.getByText("Try independent verification").click();
    await submit(d, correct("initial"));
    await d.getByText(/Independent check matched/).waitFor();
    await d.waitForURL("**/" + second, { timeout: 20000 });
    console.log("Nested prerequisite and automatic return after first independent check passed");
    const tablet = await open(820, "#home");
    await tablet.locator(".home-feature").waitFor();
    await tablet.getByRole("button", { name: /Switch to dark/ }).click();
    await capture(tablet, "tablet-dark");
    await tablet.setViewportSize({ width: 410, height: 620 });
    await tablet.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await capture(tablet, "large-text");
    await p.goto(base + "#home");
    await p.locator(".home-feature").waitFor();
    await capture(p, "mobile-today");
    console.log(
      "offline conflict, reload, idempotent lost response, guided return, dark and reflow passed",
    );
    await p.goto(base + "#career/planner");
    await show(p);
    await choose(p, "hld");
    await p.context().clearCookies();
    await buttons(p, "Save priorities").click();
    await p.getByLabel("Username").waitFor();
    const storageState = await p.context().storageState();
    await p.context().close();
    const restart = await chromium.launch({ channel: "chrome" });
    try {
      const restored = await restart.newPage({ storageState });
      await restored.goto(base + "#career/planner");
      await restored.getByLabel("Username").fill("journey-browser");
      await restored.getByLabel("Password", { exact: true }).fill(password);
      await restored.locator(".auth-form button").click();
      await restored.getByText("Roadmap priorities and targets").waitFor();
      await restored.waitForFunction(
        async () =>
          (await (await fetch("/api/career/home")).json()).decision.profile.focus === "hld",
        null,
        { timeout: 9000 },
      );
      assert.equal((await read(d)).profile.focus, "hld");
      console.log("Expired session and fresh Chrome process with persisted device storage passed");
    } finally {
      await restart.close();
    }
    const backup = await (await d.request.get(base + "api/backup")).json();

    assert.equal(
      (await d.request.post(base + "api/backup/preview", { data: { backup } })).status(),
      200,
    );
    const replica = fork(new URL(import.meta.url), ["restore-fixture"]);
    try {
      const [other] = await once(replica, "message");
      const page = await browser.newPage();
      await page.goto(other.base + "#home");
      await page.getByLabel("Username").fill("journey-browser");
      await page.getByLabel("Password", { exact: true }).fill(other.password);
      await page.locator(".auth-form button").click();
      await page.locator(".home-feature").waitFor();
      const get = async () => await (await page.request.get(other.base + "api/career/home")).json();
      assert.equal((await get()).decision.profile.focus, "backend");
      const preview = await page.request.post(other.base + "api/backup/preview", {
        data: { backup },
      });
      assert.equal(preview.status(), 200);
      const { token } = await preview.json();
      const apply = await page.request.post(other.base + "api/backup/apply", {
        data: { backup, token },
      });
      assert.equal(apply.status(), 200, await apply.text());
      const after = await get();
      assert.equal(after.decision.profile.focus, "hld");
      assert.equal(after.continuation.position.hash, second);
      assert.equal(after.decision.week.matched, 1);
      await page.close();
      console.log("Separate database v5 restore preserved roadmap, cursor and independent match");
    } finally {
      replica.disconnect();
    }
    assert.deepEqual(errors, []);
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
}
