import { destination } from "./fixtures/context-navigation.mjs";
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
  const context=await browser.newContext({ viewport: { width: 1280, height: 880 } });
  await context.addInitScript(() => {
    if (!sessionStorage.getItem("fixture-device")) {
      sessionStorage.setItem("fixture-device", "1");
      localStorage.setItem("dsa-weekly-target", "5");
      localStorage.setItem("dsa-interview-date", "2028-05-17");
    }
  });
  const p = await context.newPage(),
    errors = [];
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  let releaseInitialLoad;
  const loadingGate = new Promise((resolve) => {
    releaseInitialLoad = resolve;
  });
  await p.route("**/api/problems?brief=1&set=set1&view=list", async (route) => {
    await loadingGate;
    await route.continue();
  });
  await p.goto(base+"/#dsa");
  await p.getByLabel("Username").fill("browser-test");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.getByText("Loading problems…").waitFor();
  releaseInitialLoad();
  await p.locator(".table-topic-header-row").first().waitFor();
  const goal = p.getByLabel("Weekly practice goal");
  await p.getByRole("button", { name: "Use this device’s settings" }).waitFor();
  assert.equal(await goal.inputValue(), "7");
  await p.getByRole("button", { name: "Use this device’s settings" }).click();
  await p.getByText("Device settings synced.", { exact: true }).waitFor();
  assert.equal(await goal.inputValue(), "5");
  const deviceContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await deviceContext.addInitScript(() => localStorage.setItem("dsa-weekly-target", "14"));
  const device = await deviceContext.newPage();
  await device.goto(base+"/#dsa");
  await device.getByLabel("Username").fill("browser-test");
  await device.getByLabel("Password", { exact: true }).fill(password);
  await device.locator(".auth-form button").click();
  await device.getByRole("button", { name: "Keep synced settings" }).waitFor();
  assert.equal(await device.getByLabel("Weekly practice goal").inputValue(), "5");
  const mobileSettings = await device.locator(".study-preference-status").boundingBox();
  assert.ok(mobileSettings && mobileSettings.x >= 0 && mobileSettings.x + mobileSettings.width <= 391);
  await device.getByRole("button", { name: "Keep synced settings" }).click();

  let releasePreference;
  const preferenceGate = new Promise((resolve) => { releasePreference = resolve; });
  const preferenceRoute = "**/api/study-preferences";
  await p.route(preferenceRoute, async (route) => {
    if (route.request().method() === "PUT") await preferenceGate;
    await route.continue();
  });
  await goal.selectOption("10");
  await p.getByText("Saving study settings…", { exact: true }).waitFor();
  await device.getByText("Study plan settings", { exact: true }).click();
  await device.getByLabel("Interview date").fill("2028-06-17");
  await device.getByText("Study settings saved.", { exact: true }).waitFor();
  releasePreference();
  await p.getByRole("button", { name: "Apply my edits to latest settings" }).waitFor();
  await p.unroute(preferenceRoute);
  await p.getByRole("button", { name: "Apply my edits to latest settings" }).click();
  await p.getByText("Study settings saved.", { exact: true }).waitFor();
  await device.evaluate(() => window.dispatchEvent(new Event("focus")));
  await device.waitForFunction(() => document.querySelector('[aria-label="Weekly practice goal"]')?.value === "10");
  assert.equal(await device.getByLabel("Interview date").inputValue(), "2028-06-17");
  await device.reload();
  await device.waitForFunction(() => document.querySelector('[aria-label="Weekly practice goal"]')?.value === "10");
  assert.equal(await device.getByRole("button", { name: "Keep synced settings" }).count(), 0);
  await deviceContext.close();

  await p.route(preferenceRoute, (route) => route.request().method() === "PUT" ? route.abort("internetdisconnected") : route.continue());
  await goal.selectOption("7");
  await p.getByRole("alert").filter({ hasText: "Study settings were not confirmed" }).waitFor();
  assert.equal(await goal.inputValue(), "10");
  await p.unroute(preferenceRoute);
  await p.reload();
  await p.getByRole("button", { name: "Retry study settings save" }).click();
  await p.getByText("Study settings saved.", { exact: true }).waitFor();
  assert.equal(await goal.inputValue(), "7");

  await p.route(preferenceRoute, (route) => route.request().method() === "PUT"
    ? route.fulfill({ status: 401, contentType: "application/json", body: '{"message":"Sign in to continue."}' })
    : route.continue());
  await goal.selectOption("10");
  await p.getByRole("heading", { name: "Sign in", exact: true }).waitFor();
  await p.unroute(preferenceRoute);
  await p.getByLabel("Username").fill("browser-test");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.getByRole("button", { name: "Retry study settings save" }).click();
  await p.getByText("Study settings saved.", { exact: true }).waitFor();
  assert.equal(await goal.inputValue(), "10");
  const overview = () =>
    destination(p, "DSA", "Problems & roadmap");
  await p.getByText("More filters",{exact:true}).click();
  await p.getByLabel("Interview focus",{exact:true}).selectOption("Pattern transfer");
  await p.getByLabel("Search problems").fill("graph");
  await p.locator(".table-problem-row").first().getByTitle("Open Problem Workspace").click();
  await p.getByText("Study flags and interview focus",{exact:true}).click();
  await p.locator(".interview-col[open]").getByText("Editorial study guidance").waitFor();
  await p.locator(".interview-col[open]").getByText("Pattern transfer",{exact:true}).waitFor();
  await p.getByRole("button",{name:"Back to list"}).click();
  await p.getByText("More filters",{exact:true}).click();
  await p.getByLabel("Interview focus",{exact:true}).selectOption("");
  await p.getByLabel("Search problems").fill("");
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
  await row.getByTitle("Open Problem Workspace").click();
  const fullWorkspace = p.getByRole("button",{name:/Open Full Workspace/i});
  await fullWorkspace.or(p.getByTitle("Toggle bookmark")).first().waitFor();
  if(await fullWorkspace.isVisible()) await fullWorkspace.click();
  await p.getByTitle("Toggle bookmark").click();
  await p.waitForFunction(()=>document.querySelector('button[title="Toggle bookmark"]')?.getAttribute("aria-pressed")==="true");
  await p.getByRole("button",{name:"Start attempt"}).click();
  await p.getByLabel("Outcome",{exact:true}).selectOption("Solved independently");
  await p.getByRole("button",{name:"Record outcome"}).click();
  await p.getByText("Attempt history (1)").waitFor();
  await p.getByRole("button",{name:"Focus mode",exact:true}).click();
  await p.getByRole("dialog",{name:"Focused practice"}).waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("button",{name:"Focus mode",exact:true}).waitFor();
  const noteInput=p.getByLabel("Short note",{exact:true});
  await noteInput.fill("Isolated while switching");
  // The active search narrows the library to one row. Return via another curriculum entry.
  await p.getByRole("button",{name:"Back to list"}).click();
  await p.getByLabel("Search problems").fill("");
  await p.locator(".study-action").last().click();
  await noteInput.waitFor();
  assert.notEqual(await noteInput.inputValue(),"Isolated while switching");
  await p.getByRole("button",{name:"Back to list"}).click();
  await p.getByLabel("Search problems").fill(name);
  await p.getByTitle("Open Problem Workspace").click();
  await fullWorkspace.or(noteInput).first().waitFor();
  if(await fullWorkspace.isVisible())await fullWorkspace.click();
  assert.equal(await noteInput.inputValue(),"Isolated while switching");
  await p.getByRole("button",{name:"Save changes",exact:true}).click();
  await destination(p, "Today", /^Due revision/);
  await p.locator(".revisit-tab-btn").nth(1).click();
  await p.getByText("Covered today", { exact: true }).waitFor();
  await p.locator(".revisit-tab-btn").nth(0).click();
  await p.getByRole("button", { name: "Start next" }).click();
  await p.getByRole("button", { name: /Revision done/ }).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  const reviewPanel = p.getByRole("region", { name: "Review outcomes" });
  const outcome = reviewPanel.getByLabel("Recall outcome", { exact: true });
  const saveReview = reviewPanel.getByRole("button", { name: "Complete with outcome" });
  assert.equal(await saveReview.isEnabled(), false);
  await outcome.focus();
  assert.equal(await outcome.evaluate((element) => element === document.activeElement), true);
  await outcome.selectOption({ label: "Recalled with a hint" });
  assert.equal(await outcome.inputValue(), "with-hint");
  const bounds = await reviewPanel.boundingBox();
  assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 391);
  let firstSubmission;
  let releaseReview;
  const reviewGate = new Promise((resolve) => { releaseReview = resolve; });
  await p.route("**/api/problems/*/revision", async (route) => {
    firstSubmission = route.request().postDataJSON();
    await reviewGate;
    await route.fulfill({
      status: 503, contentType: "application/json",
      body: JSON.stringify({ message: "Simulated review failure" }),
    });
  });
  await saveReview.press("Enter");
  await reviewPanel.getByRole("status").filter({ hasText: "Saving recall outcome" }).waitFor();
  assert.equal(await reviewPanel.getByText(/Last recorded outcome/).count(), 0);
  releaseReview();
  await reviewPanel.getByRole("status").filter({ hasText: "awaiting confirmation" }).waitFor();
  assert.equal(await reviewPanel.getByText(/Last recorded outcome/).count(), 0);
  await p.unroute("**/api/problems/*/revision");
  await p.reload();
  const retriedRequest = p.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/revision"));
  await reviewPanel.getByRole("button", { name: "Retry review save" }).click();
  assert.deepEqual((await retriedRequest).postDataJSON(), firstSubmission);
  await reviewPanel.getByRole("status").filter({ hasText: "Last recorded outcome · Recalled with a hint" }).waitFor();
  await p.reload();
  await reviewPanel.getByRole("status").filter({ hasText: "Last recorded outcome · Recalled with a hint" }).waitFor();
  await reviewPanel.getByText("Recorded recall outcomes (1)", { exact: true }).click();
  assert.equal(await reviewPanel.getByRole("listitem").filter({ hasText: "Recalled with a hint" }).count(), 1);
  await p.setViewportSize({ width: 1280, height: 880 });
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
  const plannerFixtures = await p.evaluate(async () => {
    const call = async (path, method = "GET", body) => {
      const res = await fetch("/api/" + path, {
        method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Planner fixture request failed: " + res.status);
      return res.json();
    };
    const { topics: [topic] } = await call("topics?set=set2");
    const common = { topicId: topic._id, platformName: "Example", pattern: "Browser practice pattern" };
    await call("problems", "POST", { ...common, title: "Plan practice A", platformUrl: "https://example.org/plan-a" });
    await call("problems", "POST", { ...common, title: "Plan practice B", platformUrl: "https://example.org/plan-b" });
    const { problem: review } = await call("problems", "POST", { ...common, title: "Plan overdue review", platformUrl: "https://example.org/plan-review", status: "solved" });
    const { problem: scheduled } = await call("problems/" + review._id, "PATCH", { nextRevisionAt: "2024-04-01T10:00:00Z" });
    return { scheduled };
  });
  await p.reload();
  const plan = p.getByRole("region", { name: "Study plan" });
  const reviewStep = plan.getByRole("button", { name: "Review Plan overdue review", exact: true });
  await reviewStep.waitFor();
  await plan.getByText(/Overdue by/).first().waitFor();
  await plan.getByText("Study plan settings", { exact: true }).click();
  await plan.getByLabel("Practice pattern").selectOption("browser practice pattern");
  await plan.getByRole("button", { name: "Practice Plan practice A", exact: true }).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await plan.getByLabel("Session size").selectOption("short");
  await plan.getByText("Study settings saved.", { exact: true }).waitFor();
  assert.equal(await plan.locator(".study-action").count(), 1);
  assert.equal(await reviewStep.isVisible(), true);
  const mobilePlan = await plan.boundingBox();
  assert.ok(mobilePlan && mobilePlan.x >= 0 && mobilePlan.x + mobilePlan.width <= 391);
  const unchanged = await p.evaluate(async (id) => (await (await fetch("/api/problems/" + id)).json()).problem, plannerFixtures.scheduled._id);
  assert.equal(unchanged.nextRevisionAt, plannerFixtures.scheduled.nextRevisionAt);
  assert.equal(unchanged.revisionCount, plannerFixtures.scheduled.revisionCount);
  await reviewStep.click();
  await p.getByRole("button", { name: /Revision done/ }).click();
  await p.getByRole("button", { name: /Revision done/ }).waitFor({ state: "detached" });
  await p.getByRole("button", { name: "Back to list", exact: true }).click();
  await plan.getByRole("button", { name: "Practice Plan practice A", exact: true }).waitFor();
  await p.setViewportSize({ width: 1280, height: 880 });
  await p.getByLabel("Search problems").fill("Plan practice B");
  await p.getByTitle("Open Problem Workspace").click();
  await p.getByRole("button", { name: "Start attempt" }).click();
  await p.getByRole("button", { name: "Record outcome" }).click();
  await p.getByText("Attempt history (1)").waitFor();
  await p.getByRole("button", { name: "Back to list", exact: true }).click();
  await plan.getByRole("button", { name: "Practice Plan practice B", exact: true }).waitFor();
  await plan.getByText(/Recent attempt was unsuccessful/).waitFor();
  await p.reload();
  await plan.getByRole("button", { name: "Practice Plan practice B", exact: true }).waitFor();
  await plan.getByText(/Recent attempt was unsuccessful/).waitFor();
  await destination(p, "Today", "Study notes");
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
  await overview();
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
  await destination(p, "Today", "Study notes");
  if (!await p.locator(".workspace-menu").evaluate(el=>el.open)) await p.getByLabel("Workspace actions").click();
  await p.locator(".workspace-menu").getByText("Backup and restore",{exact:true}).click();
  const backupDownload=p.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backupPath=await(await backupDownload).path();
  const stored=JSON.parse(await fs.readFile(backupPath,"utf8"));
  assert.equal(stored.version, 5);
  assert.deepEqual(stored.records.interviews, []);
  assert.match(stored.checksum, /^[a-f0-9]{64}$/);
  assert.equal(stored.devicePreferences["dsa-weekly-target"], undefined);
  assert.equal(stored.records.preferences[0].weeklyGoal, 10);
  assert.equal(stored.records.preferences[0].interviewDate, "2028-06-17");
  assert.ok(stored.records.problems.some(v=>v.title===name&&v.attempts[0].outcome==="Solved independently"));
  const backupInput = dialog.locator('input[type="file"]');
  const file = (buffer) => ({ name: "backup.json", mimeType: "application/json", buffer });
  await backupInput.setInputFiles(file(Buffer.from('{"format":"dsa-workspace"')));
  await dialog.getByRole("alert").filter({ hasText: "incomplete or invalid JSON" }).waitFor();
  await backupInput.setInputFiles(file(Buffer.alloc(3_800_001, " ")));
  await dialog.getByRole("alert").filter({ hasText: "direct database recovery command" }).waitFor();
  await backupInput.setInputFiles(file(Buffer.concat([
    Buffer.from('{"format":"dsa-workspace","version":5,"data":"'),
    Buffer.from([0xff]),
    Buffer.from('"}'),
  ])));
  await dialog.getByRole("alert").filter({ hasText: "incomplete or invalid JSON" }).waitFor();
  assert.equal(await dialog.getByRole("button", { name: "Confirm restore" }).count(), 0);
  const corrupted = structuredClone(stored);
  corrupted.devicePreferences["dsa-weekly-target"] = "14";
  await backupInput.setInputFiles(file(Buffer.from(JSON.stringify(corrupted))));
  await dialog.getByRole("alert").filter({ hasText: "checksum failed" }).waitFor();
  assert.equal(await dialog.getByRole("button", { name: "Confirm restore" }).count(), 0);
  await dialog.getByText("Restore with an older release", { exact: true }).click();
  await dialog.getByRole("button", { name: "Download Phase 3A-compatible backup" }).click();
  await dialog.getByRole("alert").filter({ hasText: "cannot restore these recall outcomes" }).waitFor();
  await backupInput.setInputFiles(file(await fs.readFile(backupPath)));
  await dialog.getByText("Restore preview",{exact:true}).waitFor();
  await dialog.getByText("Version 5 · checksum verified", { exact: true }).waitFor();
  await dialog.getByRole("button",{name:"Confirm restore"}).click();
  await dialog.getByText(/Restore completed/).waitFor();
  await dialog.getByLabel("Close backup dialog").click();
  if (await p.locator(".workspace-menu").evaluate(el=>el.open)) await p.getByLabel("Workspace actions").click();
  await p.getByText("New Note",{exact:true}).click();
  const recoveryText="## Approach\n"+"Long private reasoning. ".repeat(1200);
  await dialog.getByLabel("Markdown",{exact:true}).fill(recoveryText);
  await p.route("**/api/general-notes",r=>r.request().method()==="POST"?r.fulfill({status:401,contentType:"application/json",body:JSON.stringify({message:"Sign in to continue."})}):r.continue());
  await dialog.getByLabel("Note Title *").fill("Recovered session");
  await dialog.getByRole("button",{name:"Create Note"}).click();
  await p.getByRole("heading",{name:"Sign in",exact:true}).waitFor();
  await p.unroute("**/api/general-notes");
  await p.getByLabel("Username").fill("browser-test");await p.getByLabel("Password",{exact:true}).fill(password);
  await p.locator(".auth-form button").click();
  await p.getByText("New Note",{exact:true}).click();
  assert.equal(await dialog.getByLabel("Markdown",{exact:true}).inputValue(),recoveryText);
  await dialog.getByRole("button",{name:"Create Note"}).click();
  const recoveredCard=p.locator(".compact-vcard").filter({hasText:"Recovered session"});
  await recoveredCard.getByTitle("Edit note").click();
  await p.context().setOffline(true);
  await dialog.getByLabel("Markdown",{exact:true}).fill("Offline recovered text");
  await dialog.getByRole("button",{name:"Save Changes"}).click();
  await dialog.getByText("Offline · draft retained").waitFor();
  await p.context().setOffline(false);
  await p.reload();
  await recoveredCard.getByTitle("Edit note").click();
  assert.equal(await dialog.getByLabel("Markdown",{exact:true}).inputValue(),"Offline recovered text");
  await dialog.getByRole("button",{name:"Save Changes"}).click();
  await recoveredCard.waitFor();
  const other=await p.context().newPage();
  await other.goto(base);
  await other.locator(".compact-vcard").filter({hasText:"Recovered session"}).getByTitle("Edit note").click();
  await recoveredCard.getByTitle("Edit note").click();
  await dialog.getByLabel("Markdown",{exact:true}).fill("First tab persisted");
  await dialog.getByRole("button",{name:"Save Changes"}).click();
  await other.getByRole("dialog").getByLabel("Markdown",{exact:true}).fill("Second tab retained");
  await other.getByRole("button",{name:"Save Changes"}).click();
  await other.getByRole("alert").filter({hasText:"Edit conflict"}).waitFor();
  assert.equal(await other.getByLabel("Markdown",{exact:true}).inputValue(),"Second tab retained");
  assert.equal(await p.evaluate(async()=>(await(await fetch("/api/general-notes")).json()).notes.find(n=>n.title==="Recovered session").content),"First tab persisted");
  await other.close();
  const java = p.getByRole("region", { name: "Java Collections learning path" });
  const openJava = (page) => destination(page, "Theory", "Java Collections");
  const javaSection = (page, section) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name: section, exact: true }).click();
  const attemptRoute = "**/api/learning/java-collections@1/attempt";
  await openJava(p);
  await java.getByRole("button", { name: "Continue lesson" }).click();
  const step = java.getByRole("button", { name: "Next step in Count events in first-seen order" });
  await step.focus();
  await p.keyboard.press("Enter");
  await java.getByText("Read login. Insert it with a count of 1.").waitFor();
  await p.keyboard.press("Enter");
  await p.keyboard.press("Enter");
  await java.getByText("login → 2", { exact: true }).waitFor();
  const ax = await java.ariaSnapshot();
  assert.match(ax, /Next step in Count events in first-seen order/);
  assert.match(ax, /Put a failed job at the back/);
  if (process.env.DSA_JAVA_SCREENSHOTS) {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/java-worked-desktop.png", fullPage: true });
  }
  if (process.env.DSA_AXE_PATH) {
    await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    await java.getByText("Java 21 source and verified output", { exact: true }).first().click();
    const violations = await p.evaluate(async () => (await axe.run(".java-learning")).violations.map(({ id, nodes }) => ({
      id, nodes: nodes.map(({ target }) => target),
    })));
    assert.deepEqual(violations, []);
  }
  await java.getByRole("button", { name: "Continue lesson" }).click();
  await java.getByRole("button", { name: "Start practice" }).click();
  await java.getByRole("radio", { name: "List", exact: true }).check();
  let releaseAttempt;
  const attemptGate = new Promise((resolve) => { releaseAttempt = resolve; });
  await p.route(attemptRoute, async (route) => {
    const saved = await route.fetch();
    assert.equal(saved.status(), 200);
    await attemptGate;
    await route.abort("internetdisconnected");
  });
  await java.getByRole("button", { name: "Check answer" }).click();
  await java.getByText("Awaiting server confirmation.").waitFor();
  assert.equal(await java.getByText(/Saved attempt$/).count(), 0);
  releaseAttempt();
  await java.getByRole("alert").waitFor();
  await p.unroute(attemptRoute);
  await p.reload();
  await javaSection(p, "Practice");
  await java.getByText("Incorrect · Saved attempt").waitFor();
  assert.equal((await p.evaluate(async () => (await (await fetch("/api/learning/java-collections@1")).json()).record.attempts)).length, 1);

  await java.getByLabel("Exercise", { exact: true }).selectOption("seeded-counter");
  await java.getByLabel("Exercise seed").selectOption("1");
  await java.getByLabel("Predicted output").fill("{save=3, view=2}");
  await p.route(attemptRoute, (route) => route.fulfill({
    status: 401, contentType: "application/json", body: JSON.stringify({ message: "Session expired." }),
  }));
  await java.getByRole("button", { name: "Check answer" }).click();
  await p.getByRole("heading", { name: "Sign in", exact: true }).waitFor();
  await p.unroute(attemptRoute);
  await p.getByLabel("Username").fill("browser-test");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await javaSection(p, "Practice");
  await java.getByLabel("Exercise", { exact: true }).selectOption("seeded-counter");
  await java.getByLabel("Exercise seed").selectOption("1");
  assert.equal(await java.getByLabel("Predicted output").inputValue(), "{save=3, view=2}");
  await java.getByRole("button", { name: "Retry attempt save" }).click();
  await java.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await java.getByLabel("Exercise", { exact: true }).selectOption("interview");
  await java.getByText("Follow-up 1", { exact: true }).click();
  await java.getByText(/duplicate refreshes its lifetime/).waitFor();
  await java.getByLabel("Your interview response").fill("Use an insertion-order map and remove the oldest key at capacity.");
  await java.getByRole("button", { name: "Save response" }).click();
  await java.getByText("Ungraded response · Saved attempt").waitFor();
  await java.getByLabel("Exercise", { exact: true }).selectOption("interview-rubric");
  await java.getByRole("radio", { name: "Explained part of the design" }).check();
  await java.getByRole("button", { name: "Save self-assessment" }).click();
  await java.getByText("Self-assessed · Saved attempt").waitFor();
  await javaSection(p, "Notes");
  await java.getByRole("button", { name: "New lesson note" }).click();
  await dialog.getByLabel("Note Title *").fill("Java map trade-offs");
  await dialog.getByLabel("Markdown", { exact: true }).fill("## Takeaway\nDecide which order the caller needs.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await java.getByRole("button", { name: "Java map trade-offs" }).waitFor();

  const javaMobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  try {
    const phone = await javaMobileContext.newPage();
    await phone.goto(base+"/#dsa");
    await phone.getByLabel("Username").fill("browser-test");
    await phone.getByLabel("Password", { exact: true }).fill(password);
    await phone.locator(".auth-form button").click();
    await openJava(phone);
    await javaSection(phone, "Review");
    const review = phone.getByRole("region", { name: "Review Java Collections" });
    await review.getByText(/supports membership without duplicates/).waitFor();
    await review.getByText("Show a hint", { exact: true }).click();
    await review.getByText("Check your reasoning", { exact: true }).click();
    await review.getByText(/LinkedHashSet to retain insertion order/).waitFor();
    await review.getByLabel("Recall outcome").selectOption("with-hint");
    const reviewRoute = "**/api/learning/java-collections@1/review";
    await phone.route(reviewRoute, (route) => route.abort("internetdisconnected"));
    await review.getByRole("button", { name: "Record early review" }).click();
    await review.getByRole("alert").waitFor();
    await phone.unroute(reviewRoute);
    await review.getByRole("button", { name: "Retry review save" }).click();
    await review.getByText(/Review saved · Recalled with a hint/).waitFor();
    await phone.reload();
    await javaSection(phone, "Review");
    await review.getByText(/Review saved · Recalled with a hint/).waitFor();
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.DSA_JAVA_SCREENSHOTS) {
      await phone.evaluate(() => window.scrollTo(0, 0));
      await phone.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/java-review-mobile.png", fullPage: true });
    }
    if (process.env.DSA_AXE_PATH) {
      for (const page of [p, phone]) {
        await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
        const violations = await page.evaluate(async () => (await axe.run(".java-learning")).violations.map(({ id, nodes }) => ({
          id, nodes: nodes.map(({ target }) => target),
        })));
        assert.deepEqual(violations, []);
      }
    }
  } finally { await javaMobileContext.close(); }
  await javaSection(p, "Review");
  await p.reload();
  await javaSection(p, "Review");
  await java.getByText(/Review saved · Recalled with a hint/).waitFor();
  await p.getByLabel("Workspace actions").click();
  await p.locator(".workspace-menu").getByText("Backup and restore", { exact: true }).click();
  const javaBackup = p.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const javaBackupPath = await (await javaBackup).path();
  const portable = JSON.parse(await fs.readFile(javaBackupPath, "utf8"));
  assert.equal(portable.records.learning[0]._id, "java-collections@1");
  assert.equal(portable.records.learning[0].attempts.length, 4);
  assert.equal(portable.records.learning[0].reviews.length, 1);
  assert.ok(portable.records.notes.some((note) => note.title === "Java map trade-offs" && note.learningItem === "java-collections@1"));
  await backupInput.setInputFiles(file(await fs.readFile(javaBackupPath)));
  await dialog.getByRole("button", { name: "Confirm restore" }).click();
  await dialog.getByText(/Restore completed/).waitFor();
  await dialog.getByLabel("Close backup dialog").click();
  if(!await p.locator(".workspace-menu").getByText("Sign out",{exact:true}).isVisible())await p.getByLabel("Workspace actions").click();
  await p.locator(".workspace-menu").getByText("Sign out", { exact: true }).click();
  await p.getByRole("heading", { name: "Sign in", exact: true }).waitFor();
  assert.equal(
    await p.evaluate(async () => (await fetch("/api/problems")).status),
    401,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed study settings migration, mobile and desktop sync, conflict recovery, refresh and session-expiry retry, planner recommendations, Java lesson through recall and backup, and existing workspace regressions.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
