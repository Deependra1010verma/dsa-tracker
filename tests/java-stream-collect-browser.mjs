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
  LOGIN_USERNAME: "stream-collector-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const streams = { title: "Transforming Collections with Streams", ref: "java-streams@1",
  exercise: "pipeline-variant", answer: "first=api", note: "A conceptual trace", outcome: "independent", recall: "Recalled independently" };
const collectors = { title: "Aggregating with Collectors", ref: "java-collectors@1",
  exercise: "aggregation-variant", answer: "Core=2 | Unassigned=1", note: "Transaction grouping", outcome: "with-hint", recall: "Recalled with a hint" };
const area = (page, lesson) => page.getByRole("region", { name: lesson.title + " learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function login(page, lesson, phone = false) {
  page.setDefaultTimeout(12_000);
  await page.goto(base);
  await page.getByLabel("Username").fill("stream-collector-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  if (phone) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open " + lesson.title + " lab", exact: true }).click();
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

async function studyWithRecovery(page, lesson) {
  const lab = area(page, lesson);
  const seed = lab.getByLabel("Exercise seed");
  const exercise = lab.getByLabel("Exercise", { exact: true });
  const field = lab.getByLabel("Predicted output");
  const path = "**/api/learning/" + lesson.ref + "/attempt";
  await section(page, "Practice");
  await exercise.selectOption(lesson.exercise);
  await seed.selectOption("1");
  await field.fill(lesson.answer);
  await page.route(path, (route) => route.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(path);
  await page.reload();
  await section(page, "Practice");
  await exercise.selectOption(lesson.exercise);
  await seed.selectOption("1");
  assert.equal(await field.inputValue(), lesson.answer);
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (1)", { exact: true }).click();
  await lab.getByText(/Seeded prediction.*Correct/).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await seed.inputValue(), "1");

  await section(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill(lesson.note);
  await dialog.getByLabel("Markdown", { exact: true }).fill("Record what is guaranteed, the edge cases, and the result.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: lesson.note }).waitFor();

  await section(page, "Review");
  const review = lab.getByRole("region", { name: "Review " + lesson.title });
  await review.getByRole("heading", { name: "Recall prompt" }).waitFor();
  await review.getByLabel("Recall outcome").selectOption(lesson.outcome);
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText("Review saved · " + lesson.recall, { exact: false }).waitFor();
  await page.reload();
  await section(page, "Review");
  await review.getByText("Review saved · " + lesson.recall, { exact: false }).waitFor();
}
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page, streams);
  const streamLab = area(page, streams);
  await streamLab.getByRole("button", { name: "Follow values through a pipeline" }).click();
  const pipeline = streamLab.getByRole("region", { name: "Stream pipeline playground" });
  const revealPipe = pipeline.getByRole("button", { name: "Reveal pipeline result" });
  assert.ok(await revealPipe.isDisabled());
  assert.equal(await pipeline.locator(".collection-trace").count(), 0);
  await pipeline.getByRole("radio", { name: "[billing, api, cache]", exact: true }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const result = pipeline.getByRole("heading", { name: "Prediction matched · [billing, api, cache]", exact: true });
  await result.waitFor();
  assert.ok(await result.evaluate((node) => document.activeElement === node));
  await pipeline.getByText("Conceptual value trace.", { exact: true }).waitFor();
  await pipeline.getByLabel("Stream data").selectOption("batches");
  await pipeline.getByLabel("Pipeline", { exact: true }).selectOption("expand");
  await pipeline.getByLabel("Terminal operation").selectOption("first");
  assert.ok(await revealPipe.isDisabled());
  await pipeline.getByText("first=api", { exact: true }).click();
  await revealPipe.click();
  await pipeline.getByRole("heading", { name: "Prediction matched · first=api" }).waitFor();
  await checkA11y(page);
  await capture(page, "stream-pipeline-desktop.png");
  assert.equal(await page.evaluate(async (ref) => (await (await fetch("/api/learning/" + ref)).json()).record, streams.ref), null);
  await studyWithRecovery(page, streams);

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await phone.newPage();
  mobile.on("pageerror", (error) => errors.push(error.message));
  await login(mobile, collectors, true);
  const collectorLab = area(mobile, collectors);
  await collectorLab.getByRole("button", { name: "Group and summarize a report" }).click();
  const report = collectorLab.getByRole("region", { name: "Collector report playground" });
  const revealReport = report.getByRole("button", { name: "Reveal collector result" });
  await report.getByLabel("Transaction data").selectOption("refunds");
  await report.getByLabel("Group by").selectOption("team");
  await report.getByLabel("Aggregation").selectOption("count");
  assert.ok(await revealReport.isDisabled());
  await report.getByText("Core=2 | Unassigned=1", { exact: true }).click();
  await revealReport.click();
  await report.getByRole("heading", { name: "Prediction matched · Core=2 | Unassigned=1" }).waitFor();
  await checkA11y(mobile);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await capture(mobile, "collector-report-mobile.png");
  await report.getByLabel("Transaction data").selectOption("empty");
  await report.getByText("(no groups)", { exact: true }).click();
  await revealReport.click();
  await report.getByText(/No source rows means no groups/).waitFor();
  await studyWithRecovery(mobile, collectors);
  await collectorLab.getByRole("button", { name: "Open Transforming Collections with Streams lab" }).click();
  const mobileStream = area(mobile, streams);
  await mobileStream.getByRole("button", { name: "Follow values through a pipeline" }).click();
  const mobilePipeline = mobileStream.getByRole("region", { name: "Stream pipeline playground" });
  await mobilePipeline.getByLabel("Stream data").selectOption("empty");
  await mobilePipeline.getByLabel("Terminal operation").selectOption("count");
  await mobilePipeline.getByText("0", { exact: true }).click();
  await mobilePipeline.getByRole("button", { name: "Reveal pipeline result" }).click();
  await mobilePipeline.getByRole("heading", { name: "Prediction matched · 0", exact: true }).waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await phone.close();

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open streams review" }).waitFor();
  await page.getByRole("button", { name: "Open collectors review" }).click();
  await area(page, collectors).getByText(/Review saved · Recalled with a hint/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.version, 5);
  for (const lesson of [streams, collectors]) {
    const row = backup.records.learning.find((entry) => entry._id === lesson.ref);
    assert.equal(row.attempts[0].seed, 1);
    assert.equal(row.reviews[0].attemptId, row.attempts[0].operationId);
    assert.ok(backup.records.notes.some((note) => note.title === lesson.note && note.learningItem === lesson.ref));
  }
  await dialog.getByLabel("Close backup dialog").click();
  await section(page, "Learn");
  const desktopCollector = area(page, collectors);
  await desktopCollector.getByRole("button", { name: "Group and summarize a report" }).click();
  const desktopReport = desktopCollector.getByRole("region", { name: "Collector report playground" });
  await desktopReport.getByLabel("Aggregation").selectOption("join");
  await desktopReport.getByText("APAC=T1, T1 | EU=T2, T3", { exact: true }).click();
  await desktopReport.getByRole("button", { name: "Reveal collector result" }).click();
  await desktopReport.getByRole("heading", { name: "Prediction matched · APAC=T1, T1 | EU=T2, T3", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Both stream and collector labs passed desktop/mobile prediction, retry, review and backup workflows.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
