import "./fixtures/test-environment.mjs";
import { chromium } from "playwright-core";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", LOGIN_USERNAME: "workspace-test", LOGIN_PASSWORD: password,
  MONGODB_URI: "", PREVIEW_MONGODB_URI: "", DSA_DEMO: "", DOTENV_CONFIG_PATH: "/dev/null",
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const reads = [];
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => {
    if (r.method() === "GET" && r.url().includes("/api/")) reads.push(new URL(r.url()).pathname);
  });
  const route = hash => page.evaluate(value => { location.hash = value; }, hash);
  const ready = selector => page.locator(selector).first().waitFor();
  const count = path => reads.filter(item => item === "/api/" + path).length;
  const settle = () => page.waitForLoadState("networkidle");
  await page.goto(origin + "/#home");
  await page.getByLabel("Username").fill("workspace-test");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  await ready(".home-feature");
  await settle();
  assert.equal(count("study-calendar"), 1);
  for (const name of ["problems", "activity", "topics", "general-notes", "discovery"]) assert.equal(count(name), 0);
  await page.locator(".personal-practice summary").click();
  await page.getByLabel("Target solves").waitFor();
  assert.equal(count("problems"), 1);
  await route("#dsa/problems");
  await ready(".library-table");
  await route("#theory");
  await ready(".theory-catalog");
  await route("#dsa/problems");
  await ready(".library-table");
  await page.getByLabel("Search problems").fill("Koko Eating Bananas");
  await page.getByTitle("Open Problem Workspace").first().click();
  await ready(".problem-workspace");
  assert.equal(count("problems"), 1);
  const path = reads.find(p => p.startsWith("/api/problems/"));
  assert.ok(path);
  const status = page.getByLabel("Problem status", { exact: true });
  const initial = await status.inputValue();
  const target = initial === "solved" ? "revisit" : "solved";
  await status.selectOption(target);
  await page.waitForFunction(value => document.querySelector('[aria-label="Problem status"]')?.value === value, target);
  assert.equal(await page.evaluate(async url => (await (await fetch(url)).json()).problem.status, path), target);

  // Hold authentication and list separately. Detail recovery can complete while the list is stalled.
  const gate = () => {
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    return { wait, release };
  };
  const auth = gate(), list = gate();
  await page.route("**/api/auth/status", async r => { await auth.wait; await r.continue(); });
  await page.route("**/api/problems?brief=1&set=*", async r => {
    await list.wait;
    await r.continue().catch(() => {});
  });
  reads.length = 0;
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector(".session-loading"));
  assert.equal(count("problems"), 0);
  auth.release();
  await ready(".problem-workspace");
  assert.equal(await status.inputValue(), target);
  list.release();
  await settle();
  await page.unrouteAll({ behavior: "wait" });

  await page.route(origin + path, r => r.abort("internetdisconnected"), { times: 1 });
  await page.reload();
  await page.getByRole("alert").filter({ hasText: "Failed to fetch" }).waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await ready(".problem-workspace");
  assert.equal(await status.inputValue(), target);
  const held = gate(), started = gate();
  await page.route(origin + path, async r => {
    started.release();
    await held.wait;
    await r.continue().catch(() => {});
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await started.wait;
  await route("#theory");
  await ready(".theory-catalog");
  held.release();
  await page.unrouteAll({ behavior: "wait" });
  await settle();
  assert.equal(await page.locator(".problem-workspace").count(), 0);
  await route("#dsa/problems");
  await ready(".library-table");
  await page.goBack();
  await ready(".theory-catalog");
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("Control+k");
    await page.getByRole("searchbox", { name: "Search learning material" }).fill("Koko Eating Bananas");
    await ready(".finder-results button");
    await page.getByRole("button", { name: "Close", exact: true }).click();
  }
  assert.equal(count("discovery"), 1);
  const clockPage = await page.context().newPage();
  await clockPage.clock.install();
  const background = [];
  clockPage.on("request", req => {
    if (req.url().includes("/api/")) background.push(new URL(req.url()).pathname);
  });
  await clockPage.goto(origin + "/#theory");
  await clockPage.locator(".theory-catalog").waitFor();
  await clockPage.waitForLoadState("networkidle");
  assert.ok(background.includes("/api/theory"));
  for (const unrelated of ["problems", "topics", "general-notes", "activity", "career/home", "study-calendar"]) {
    assert.ok(!background.includes("/api/" + unrelated));
  }
  background.length = 0;
  await clockPage.clock.fastForward(31_000);
  await clockPage.waitForLoadState("networkidle");
  assert.deepEqual(background.splice(0), ["/api/study-preferences"]);
  await clockPage.evaluate(() => { location.hash = "#dsa/problems"; });
  await clockPage.locator(".library-table").waitFor();
  await clockPage.waitForLoadState("networkidle");
  background.length = 0;
  await clockPage.evaluate(() => Object.defineProperty(document, "hidden", { value: true, configurable: true }));
  await clockPage.clock.fastForward(31_000);
  assert.deepEqual(background, []);
  await clockPage.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });
  await clockPage.waitForLoadState("networkidle");
  for (const path of ["/api/problems", "/api/topics", "/api/activity"]) {
    assert.equal(background.filter(item => item === path).length, 1);
  }
  await clockPage.close();

  // Library rows and exact client-side search remain usable while history is held.
  const focused = await context.newPage();
  const activity = gate(), activityStarted = gate();
  await focused.route("**/api/activity?*view=study", async request => {
    activityStarted.release();
    await activity.wait;
    await request.continue().catch(() => {});
  });
  await focused.goto(origin + "/#dsa/problems");
  await activityStarted.wait;
  await focused.locator(".library-table tbody tr[data-pid]").last().waitFor();
  const search = focused.getByLabel("Search problems");
  await search.fill("a query with no synthetic matches");
  await focused.getByText("No matching problems.", { exact: false }).waitFor();
  await search.fill("Koko Eating Bananas");
  await focused.getByTitle("Open Problem Workspace").first().waitFor();
  const difficulty = focused.getByRole("combobox", { name: "Difficulty", exact: true });
  await difficulty.selectOption("Easy");
  await focused.getByText("No matching problems.", { exact: false }).waitFor();
  await difficulty.selectOption("Medium");
  await focused.getByTitle("Open Problem Workspace").first().waitFor();

  // Changing the visible row limit must preserve the global title ordering
  // and occurrence identity, including rows beyond the initial display.
  await search.fill("");
  await difficulty.selectOption("all");
  await focused.getByTitle("Sort solving order").selectOption("title");
  const shownRows = focused.locator(".library-table tbody tr[data-pid]");
  const loadMore = focused.getByRole("button", { name: "Load more rows", exact: true });
  await loadMore.waitFor();
  const ids = () => shownRows.evaluateAll(rows => rows.map(row => row.dataset.pid));
  const firstPage = await ids();
  assert.equal(firstPage.length, 20);
  await loadMore.click();
  await focused.waitForFunction(() => document.querySelectorAll(".library-table tbody tr[data-pid]").length === 50);
  const expandedPage = await ids();
  assert.deepEqual(expandedPage.slice(0, firstPage.length), firstPage);
  assert.equal(new Set(expandedPage).size, expandedPage.length);
  activity.release();
  await focused.unrouteAll({ behavior: "wait" });
  await focused.route("**/api/problems?*view=list", req => req.abort("internetdisconnected"), { times: 1 });
  await focused.reload();
  const banner = focused.getByRole("alert").filter({ hasText: "Failed to fetch" });
  await banner.getByRole("button", { name: "Retry" }).click();
  await focused.locator(".library-table tbody tr[data-pid]").first().waitFor();

  // Hold a confirmed list response from one login across sign-out and a later
  // sign-in. The previous session must not repopulate the new browser state.
  const pending = gate(), pendingStarted = gate();
  const lateTitle = "Synthetic title from the signed-out session";
  await focused.route("**/api/problems?*view=list", async request => {
    const response = await request.fetch();
    const body = await response.json();
    body.rows[0].title = lateTitle;
    pendingStarted.release();
    await pending.wait;
    await request.fulfill({ status: 200, json: body }).catch(() => {});
  }, { times: 1 });
  const menu = focused.getByLabel("Workspace actions");
  await menu.click();
  await focused.getByRole("button", { name: "Refresh data" }).click();
  await pendingStarted.wait;
  if (!await focused.getByRole("button", { name: "Sign out" }).isVisible()) await menu.click();
  await focused.getByRole("button", { name: "Sign out" }).click();
  await focused.getByLabel("Username").fill("workspace-test");
  await focused.getByLabel("Password", { exact: true }).fill(password);
  await focused.locator(".auth-form button").click();
  await focused.locator(".library-table").waitFor();
  pending.release();
  await focused.unrouteAll({ behavior: "wait" });
  await focused.waitForLoadState("networkidle");
  await focused.locator(".library-table").waitFor();
  await focused.getByLabel("Search problems").fill(lateTitle);
  await focused.getByText("No matching problems.", { exact: false }).waitFor();
  await focused.close();
  assert.deepEqual(errors, []);
  console.log("Passed Today, plan expansion, warm DSA, persisted status, gated auth/list, failed detail and reconnect, aborted navigation, history and shared Finder.");
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
