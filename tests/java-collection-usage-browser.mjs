import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "collection-usage-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const copies = "Collection Views and Copies";
const iteration = "Iteration and Mutation";
const refCopies = "java-views@1";
const refIteration = "java-iteration@1";
const area = (page, title) => page.getByRole("region", { name: title + " learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function login(page, title, mobile = false) {
  page.setDefaultTimeout(10_000);
  await page.goto(base);
  await page.getByLabel("Username").fill("collection-usage-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open " + title + " lab", exact: true }).click();
}
async function checkA11y(page) {
  if (!process.env.DSA_AXE_PATH) return;
  await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run(".java-learning")).violations
    .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) }))), []);
}
async function capture(page, name) {
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + name });
}

async function practiceWithRetry(page, { title, ref, exercise, seed, answer, choice }) {
  const lab = area(page, title);
  const exerciseSelect = lab.getByLabel("Exercise", { exact: true });
  const seedSelect = lab.getByLabel("Exercise seed");
  const input = choice ? lab.getByRole("radio", { name: answer, exact: true }) : lab.getByLabel("Predicted output");
  const path = "**/api/learning/" + ref + "/attempt";
  await section(page, "Practice");
  await exerciseSelect.selectOption(exercise);
  await seedSelect.selectOption(seed);
  if (choice) await input.check();
  else await input.fill(answer);
  await page.route(path, (route) => route.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(path);
  await page.reload();
  await section(page, "Practice");
  await exerciseSelect.selectOption(exercise);
  await seedSelect.selectOption(seed);
  if (choice) assert.ok(await input.isChecked());
  else assert.equal(await input.inputValue(), answer);
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (1)", { exact: true }).click();
  await lab.getByText(/Seeded prediction.*Correct/).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await seedSelect.inputValue(), seed);
}

async function saveReview(page, title, outcome, label) {
  await section(page, "Review");
  const review = area(page, title).getByRole("region", { name: "Review " + title });
  await review.getByRole("heading", { name: "Recall prompt" }).waitFor();
  await review.getByLabel("Recall outcome").selectOption(outcome);
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText("Review saved · " + label, { exact: false }).waitFor();
  await page.reload();
  await section(page, "Review");
  await review.getByText("Review saved · " + label, { exact: false }).waitFor();
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page, copies);
  const copyLab = area(page, copies);
  await copyLab.getByRole("button", { name: "Trace changes across a view or copy" }).click();
  const copy = copyLab.getByRole("region", { name: "Views and copies playground" });
  const revealCopy = copy.getByRole("button", { name: "Reveal view or copy result" });
  assert.ok(await revealCopy.isDisabled());
  await copy.getByRole("radio", { name: "Only the original changes", exact: true }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const result = copy.getByRole("heading", { name: "Prediction matched · Only the original changes" });
  await result.waitFor();
  assert.ok(await result.evaluate((element) => document.activeElement === element));
  await copy.getByLabel("Change to make").selectOption("edit");
  assert.ok(await revealCopy.isDisabled());
  await copy.getByRole("radio", { name: "Both summaries change", exact: true }).check();
  await revealCopy.click();
  await copy.getByText(/Both lists refer to the same job object/).waitFor();
  await copy.getByLabel("Result list").selectOption("range");
  await copy.getByLabel("Change to make").selectOption("grow");
  await copy.getByRole("radio", { name: "The range behavior is undefined", exact: true }).check();
  await revealCopy.click();
  await copy.getByRole("heading", { name: "Prediction matched · The range behavior is undefined" }).waitFor();
  assert.match(await copy.locator(".java-output").innerText(), /range not inspected/);
  await checkA11y(page);
  await capture(page, "collection-views-desktop.png");
  await copy.getByRole("button", { name: "Reset copy experiment" }).click();
  assert.ok(await copy.getByLabel("Result list").evaluate((element) => element === document.activeElement));
  assert.equal(await page.evaluate(async (ref) => (await (await fetch("/api/learning/" + ref)).json()).record, refCopies), null);

  await practiceWithRetry(page, { title: copies, ref: refCopies, exercise: "copy-variant", seed: "1", answer: "Both summaries change", choice: true });
  await section(page, "Notes");
  await copyLab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill("Copy ownership");
  await dialog.getByLabel("Markdown", { exact: true }).fill("Structural snapshots still share mutable elements.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await copyLab.getByRole("button", { name: "Copy ownership" }).waitFor();
  await saveReview(page, copies, "with-hint", "Recalled with a hint");

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await phone.newPage();
  mobile.on("pageerror", (error) => errors.push(error.message));
  await login(mobile, iteration, true);
  const iterationLab = area(mobile, iteration);
  await iterationLab.getByRole("button", { name: "Choose the right mutation path" }).click();
  const trace = iterationLab.getByRole("region", { name: "Iteration and mutation playground" });
  const revealTrace = trace.getByRole("button", { name: "Reveal traversal result" });
  await trace.getByLabel("Mutation pattern").selectOption("removeFirst");
  await trace.getByText("OpenJDK run observes ConcurrentModificationException", { exact: true }).click();
  await revealTrace.click();
  await trace.getByText(/API does not guarantee detection/).waitFor();
  await trace.getByLabel("Mutation pattern").selectOption("removeMiddle");
  await trace.getByText("OpenJDK run exits without visiting the last entry", { exact: true }).click();
  await revealTrace.click();
  assert.equal(await trace.locator(".java-output").innerText(), "completed\n[expired, active]\n[expired, queued]");
  await trace.getByText(/Observed in OpenJDK 21 for this input/).waitFor();
  await checkA11y(mobile);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await capture(mobile, "iteration-mobile.png");
  await trace.getByLabel("Mutation pattern").selectOption("copyOnWrite");
  await trace.getByText("Completes under the documented contract", { exact: true }).click();
  await revealTrace.click();
  assert.equal(await trace.locator(".java-output").innerText(), "completed\n[expired, active, queued]\n[expired, active, queued, retry]");
  await trace.getByText(/Java SE 21 API contract/).waitFor();
  await practiceWithRetry(mobile, {
    title: iteration, ref: refIteration, exercise: "iteration-variant", seed: "2",
    answer: "completed\n[expired, active, queued]\n[expired, active, queued, retry]",
  });
  await saveReview(mobile, iteration, "independent", "Recalled independently");
  await iterationLab.getByRole("button", { name: "Open Collection Views and Copies lab" }).click();
  await area(mobile, copies).getByRole("button", { name: "Trace changes across a view or copy" }).click();
  const mobileCopy = area(mobile, copies).getByRole("region", { name: "Views and copies playground" });
  await mobileCopy.getByText("Only the original changes", { exact: true }).click();
  await mobileCopy.getByRole("button", { name: "Reveal view or copy result" }).click();
  await mobileCopy.getByRole("heading", { name: "Prediction matched · Only the original changes" }).waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await phone.close();

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open views and copies review" }).waitFor();
  await page.getByRole("button", { name: "Open iteration review" }).click();
  await area(page, iteration).getByText(/Review saved · Recalled independently/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.version, 5);
  const restored = [refCopies, refIteration].map((ref) => backup.records.learning.find((row) => row._id === ref));
  assert.deepEqual(restored.map((row) => row.attempts[0].seed), [1, 2]);
  for (const row of restored) assert.equal(row.reviews[0].attemptId, row.attempts[0].operationId);
  assert.ok(backup.records.notes.some((note) => note.title === "Copy ownership" && note.learningItem === refCopies));
  await dialog.getByLabel("Close backup dialog").click();
  await section(page, "Learn");
  const desktopIteration = area(page, iteration);
  await desktopIteration.getByRole("button", { name: "Choose the right mutation path" }).click();
  await desktopIteration.getByText("Completes under the documented contract", { exact: true }).click();
  await desktopIteration.getByRole("button", { name: "Reveal traversal result" }).click();
  await desktopIteration.getByRole("heading", { name: "Prediction matched · Completes under the documented contract" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Both collection usage lessons passed desktop/mobile prediction, retry, review and backup workflows.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
