import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "",
  USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "", PREVIEW_MONGODB_URI: "",
  RAILWAY_ENVIRONMENT: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "browser-test",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const name = "UI fixture " + Date.now();
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const p = await browser.newPage({ viewport: { width: 1280, height: 880 } }),
    errors = [];
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  let releaseInitialLoad;
  const loadingGate = new Promise((resolve) => {
    releaseInitialLoad = resolve;
  });
  await p.route("**/api/problems?brief=1&set=set1", async (route) => {
    await loadingGate;
    await route.continue();
  });
  await p.goto(base);
  await p.getByLabel("Username").fill("browser-test");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.getByText("Loading problems…").waitFor();
  releaseInitialLoad();
  await p.locator(".table-topic-header-row").first().waitFor();
  const overview = () =>
    p.locator(".sidebar button").filter({ hasText: "Study overview" }).click();
  await p.getByLabel("Weekly practice goal").selectOption("10");
  await p.getByLabel("Curriculum", { exact: true }).selectOption("set2");
  await p.waitForFunction(() =>
    document
      .querySelector(".problem-list .section-note")
      ?.textContent?.includes("183"),
  );
  await p.getByRole("button", { name: "+ Add problem" }).click();
  const dialog = p.getByRole("dialog");
  await dialog.getByLabel("Title", { exact: true }).fill(name);
  await dialog.getByLabel("Platform", { exact: true }).fill("LeetCode");
  await dialog
    .getByLabel("Link", { exact: true })
    .fill("https://leetcode.com/problems/sqrtx/");
  await dialog.locator("button.primary-btn").last().click();
  await p.getByRole("heading", { name, exact: true }).waitFor();
  await p
    .getByLabel("Short note", { exact: true })
    .fill("Recovered practice reasoning");
  await p.getByRole("button", { name: "Back to list" }).click();
  await p.getByLabel("Search problems").fill(name);
  await p.getByTitle("Open Problem Workspace").click();
  await p.getByLabel("Short note", { exact: true }).waitFor();
  await p.getByLabel("Recall confidence").selectOption("with-hints");
  await p.waitForFunction(async (n) => {
    const { problems } = await (await fetch("/api/problems?set=set2&search=" + encodeURIComponent(n))).json();
    return problems[0]?.confidence === "with-hints";
  }, name);
  assert.equal(
    await p.getByLabel("Short note", { exact: true }).inputValue(),
    "Recovered practice reasoning",
  );
  await p.waitForFunction(
    async (n) =>
      (
        await (
          await fetch("/api/problems?set=set2&search=" + encodeURIComponent(n))
        ).json()
      ).problems[0].shortNote === "Recovered practice reasoning",
    name,
  );
  await p.getByRole("button", { name: "Back to list" }).click();
  const row = p.locator(".table-problem-row").filter({ hasText: name });
  await row.getByRole("button", { name: "Mark " + name + " solved" }).click();
  await row
    .getByRole("button", { name: "Mark " + name + " unsolved" })
    .waitFor();
  await row.getByTitle("Toggle bookmark").click();
  await p.waitForFunction(
    () =>
      document
        .querySelector(".table-star-btn")
        ?.getAttribute("aria-pressed") === "true",
  );
  await p.locator(".sidebar button").filter({ hasText: "Revision" }).click();
  await p.locator(".revisit-tab-btn").nth(1).click();
  await p.getByText("Covered today", { exact: true }).waitFor();
  await p.locator(".revisit-tab-btn").nth(0).click();
  await p.getByRole("button", { name: "Start next" }).click();
  await p.getByRole("button", { name: /Revision done/ }).click();
  await p.waitForFunction(
    async (n) =>
      (
        await (
          await fetch("/api/problems?set=set2&search=" + encodeURIComponent(n))
        ).json()
      ).problems[0].revisionCount === 1,
    name,
  );
  await overview();
  await p.reload();
  await p.getByLabel("Weekly practice goal").waitFor();
  assert.equal(await p.getByLabel("Weekly practice goal").inputValue(), "10");
  assert.equal(await p.getByLabel("Curriculum", { exact: true }).inputValue(), "set2");
  await p.locator(".sidebar button").filter({ hasText: "Study notes" }).click();
  await p.getByText("New Note", { exact: true }).click();
  await dialog.getByLabel("Note Title *").fill(name + " note");
  await p.route("**/api/general-notes", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ message: "Simulated save failure" }),
        })
      : route.continue(),
  );
  await dialog.getByText("Create Note", { exact: true }).click();
  await dialog.getByRole("alert").waitFor();
  assert.equal(
    await dialog.getByLabel("Note Title *").inputValue(),
    name + " note",
  );
  await p.unroute("**/api/general-notes");
  await dialog.getByText("Create Note", { exact: true }).click();
  await p.getByRole("heading", { name: name + " note" }).waitFor();
  await p.getByLabel("Workspace actions").click();
  const dl = p.waitForEvent("download");
  await p.getByText("Export set as JSON", { exact: true }).click();
  const exp = JSON.parse(await fs.readFile(await (await dl).path(), "utf8"));
  assert.ok(
    exp.problems.some((x) => x.title === name && x.revisionCount === 1 && x.confidence === "with-hints"),
  );
  assert.ok(exp.generalNotes.some((n) => n.title === name + " note"));
  assert.ok(
    exp.activities.some(
      (a) => a.kind === "revision" && a.problem.title === name,
    ),
  );
  await p.getByText("Sign out", { exact: true }).click();
  await p.getByRole("heading", { name: "Sign in", exact: true }).waitFor();
  assert.equal(
    await p.evaluate(async () => (await fetch("/api/problems")).status),
    401,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed sign-in, curriculum, create, draft recovery, autosave, status, bookmark, review, activity, weekly goal, reload, failed note save/retry, export and sign-out.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
