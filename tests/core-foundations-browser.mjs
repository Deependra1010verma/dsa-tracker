import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { standardLessonWorkflows } from "./fixtures/standard-lesson-workflows.mjs";
import { coreLessons } from "../dist/api/learning/coreLessons.js";
import { resolveStandardExercise } from "../dist/api/learning/standardLesson.js";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "core-foundations-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const cases = standardLessonWorkflows(coreLessons, resolveStandardExercise);
let browser;

const area = (page, lesson) => page.getByRole("region", { name: lesson.title + " learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function openLesson(page, lesson, mobile) {
  const paths = [];
  page.on("request", (request) => {
    if (request.method() === "GET" && request.url().startsWith(base + "/api/learning")) paths.push(request.url().slice(base.length));
  });
  // The aggregate learning summary belongs to Study overview.
  await page.goto(base + "/#dsa");
  await page.getByLabel("Username").fill("core-foundations-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  const homeSummary = page.waitForResponse(base + "/api/learning");
  await page.locator(".auth-form button").click();
  assert.equal((await homeSummary).status(), 200);
  assert.deepEqual(paths, ["/api/learning"]);
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Core Java/ }).click();
  if (lesson !== cases[0]) await page.getByRole("button", { name: "Open " + lesson.title, exact: true }).click();
  await area(page, lesson).waitFor();
  assert.ok(paths.every((path) => !path.includes("?summary=")));
}

async function inspectTrace(page, lesson, mobile) {
  const lab = area(page, lesson);
  for (const { stage, experiment } of lesson.traces) {
    await lab.getByRole("button", { name: stage, exact: true }).click();
    const trace = lab.getByRole("region", { name: experiment.title, exact: true });
    const choice = experiment.cases[1];
    await trace.getByLabel("Scenario").selectOption({ label: choice.label });
    const reveal = trace.getByRole("button", { name: "Reveal trace" });
    assert.equal(await trace.getByRole("list", { name: "Program states" }).count(), 0);
    assert.ok(await reveal.isDisabled());
    const prediction = trace.getByRole("radio", { name: choice.answer.replace(/\s+/g, " "), exact: true });
    if (mobile) {
      await prediction.check();
      await reveal.click();
    }
    else {
      await prediction.focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
    }
    const feedback = trace.getByRole("heading", { name: /Prediction matched/ });
    await feedback.waitFor();
    assert.equal(await feedback.evaluate((heading) => document.activeElement === heading), true);
    if (choice.answer.includes("\n")) assert.equal(await trace.getByLabel("Program output").textContent(), choice.answer);
    const list = trace.getByRole("list", { name: "Program states" });
    assert.equal(await list.getByRole("listitem").count(), choice.steps.length);
    await list.getByText(choice.steps.at(-1)[1], { exact: true }).waitFor();
    if (mobile) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  if (process.env.DSA_AXE_PATH) {
    await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run(".java-learning")).violations
      .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) }))), []);
  }
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({
    path: process.env.DSA_JAVA_SCREENSHOTS + "/" + lesson.ref.replace("@", "-") + ".png",
  });
}

async function persistLesson(page, lesson) {
  const lab = area(page, lesson);
  const exercise = lab.getByLabel("Exercise", { exact: true });
  const seed = lab.getByLabel("Exercise seed");
  const answer = lab.getByLabel("Predicted output");
  const choice = lab.getByRole("radio", { name: lesson.exercise.expected, exact: true });
  const route = "**/api/learning/" + lesson.ref + "/attempt";
  await section(page, "Practice");
  await exercise.selectOption(lesson.exerciseId);
  if (lesson.hasSeed) await seed.selectOption(String(lesson.seed));
  if (lesson.exercise.mode === "choice") await choice.check();
  else await answer.fill(lesson.exercise.expected);
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await section(page, "Practice");
  const retry = lab.getByRole("button", { name: "Retry attempt save" });
  async function expectDraft() {
    await exercise.selectOption(lesson.exerciseId);
    if (lesson.hasSeed) await seed.selectOption(String(lesson.seed));
    if (lesson.exercise.mode === "choice") assert.equal(await choice.isChecked(), true);
    else assert.equal(await answer.inputValue(), lesson.exercise.expected);
  }
  await expectDraft();
  if (lesson.ref === "java-executors-and-cancellation@1") {
    await page.context().clearCookies({ name: "dsa_session" });
    const expired = page.waitForResponse((response) => response.url().endsWith("/attempt") && response.status() === 401);
    await retry.click();
    await expired;
    await page.getByText("Your session expired. Sign in again to continue.").waitFor();
    await page.getByLabel("Username").fill("core-foundations-browser");
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.locator(".auth-form button").click();
    await lab.waitFor();
    await section(page, "Practice");
    await expectDraft();
  }
  await retry.click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (1)", { exact: true }).click();
  await lab.getByText(lesson.exercise.title + " · Correct", { exact: true }).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  if (lesson.hasSeed) assert.equal(await seed.inputValue(), String(lesson.seed));

  await section(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill(lesson.note);
  await dialog.getByLabel("Markdown", { exact: true }).fill("Trace argument values, object state and ownership separately.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: lesson.note }).waitFor();

  await section(page, "Review");
  const review = lab.getByRole("region", { name: "Review " + lesson.title });
  await review.getByText(lesson.exercise.recallPrompt, { exact: true }).waitFor();
  await review.getByLabel("Recall outcome").selectOption("with-hint");
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
  await page.reload();
  await section(page, "Review");
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const errors = [];
  let home;
  for (const [index, lesson] of cases.entries()) {
    const mobile = index % 2 === 1;
    const context = await browser.newContext(mobile ? {
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark",
    } : { viewport: { width: 1280, height: 880 }, colorScheme: "light" });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on("pageerror", (error) => errors.push(error.message));
    await openLesson(page, lesson, mobile);
    await inspectTrace(page, lesson, mobile);
    await persistLesson(page, lesson);
    if (!mobile && !home) home = page;
  }
  assert.ok(home);
  await home.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await home.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await home.reload();
  for (const lesson of cases) await home.getByRole("button", { name: "Review " + lesson.title, exact: true }).waitFor();
  const lambdas = cases.find(({ ref }) => ref === "java-lambdas-and-optional@1");
  assert.ok(lambdas);
  await home.getByRole("button", { name: "Review " + lambdas.title, exact: true }).click();
  await area(home, lambdas).getByText(/Review saved · Recalled with a hint/).waitFor();
  await area(home, lambdas).getByRole("button", { name: "Open Transforming Collections with Streams", exact: true }).click();
  await home.getByRole("region", { name: "Transforming Collections with Streams learning lab" }).waitFor();
  await home.getByLabel("Workspace actions").click();
  await home.getByText("Backup and restore", { exact: true }).click();
  const downloading = home.waitForEvent("download");
  await home.getByRole("dialog").getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await downloading).path(), "utf8"));
  assert.equal(backup.version, 5);
  for (const lesson of cases) {
    const row = backup.records.learning.find((entry) => entry._id === lesson.ref);
    assert.equal(row.attempts[0].seed, lesson.seed);
    assert.equal(row.reviews[0].attemptId, row.attempts[0].operationId);
    assert.ok(backup.records.notes.some((note) => note.title === lesson.note && note.learningItem === lesson.ref));
  }
  assert.deepEqual(errors, []);
  console.log(cases.length + " standard lessons passed desktop/mobile prediction, retry, seeded recall and v5 export workflows, including attempt draft recovery after session loss.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
