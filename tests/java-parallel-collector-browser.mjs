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
  LOGIN_USERNAME: "split-collector-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const reductions = { title: "Parallel Execution and Safe Reductions", ref: "java-parallel@1",
  exercise: "reduction-variant", seed: "0", answer: "whole=-13\nsplit=1",
  note: "Associativity and identity", outcome: "with-hint", label: "Recalled with a hint" };
const collectors = { title: "Custom Collectors and Split-and-Combine Testing", ref: "java-custom-collectors@1",
  exercise: "lifecycle-variant", seed: "1", answer: "whole count=4, cents=100, ids=A,B,A,C\nsplit count=4, cents=100, ids=A,B",
  note: "Merge every field", outcome: "independent", label: "Recalled independently" };
const area = (page, lesson) => page.getByRole("region", { name: lesson.title + " learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function login(page, lesson, phone = false) {
  page.setDefaultTimeout(12_000);
  await page.goto(base);
  await page.getByLabel("Username").fill("split-collector-browser");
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

async function practiceAndReview(page, lesson) {
  const lab = area(page, lesson);
  const selected = lab.getByLabel("Exercise", { exact: true });
  const seed = lab.getByLabel("Exercise seed");
  const field = lab.getByLabel("Predicted output");
  const route = "**/api/learning/" + lesson.ref + "/attempt";
  await section(page, "Practice");
  await selected.selectOption(lesson.exercise);
  await seed.selectOption(lesson.seed);
  await field.fill(lesson.answer);
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await section(page, "Practice");
  await selected.selectOption(lesson.exercise);
  await seed.selectOption(lesson.seed);
  assert.equal(await field.inputValue(), lesson.answer);
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (1)", { exact: true }).click();
  await lab.getByText(/Seeded prediction.*Correct/).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await seed.inputValue(), lesson.seed);

  await section(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill(lesson.note);
  await dialog.getByLabel("Markdown", { exact: true }).fill("Check the result with several ordered split trees.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: lesson.note }).waitFor();

  await section(page, "Review");
  const review = lab.getByRole("region", { name: "Review " + lesson.title });
  await review.getByRole("heading", { name: "Recall prompt" }).waitFor();
  await review.getByLabel("Recall outcome").selectOption(lesson.outcome);
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText("Review saved · " + lesson.label, { exact: false }).waitFor();
  await page.reload();
  await section(page, "Review");
  await review.getByText("Review saved · " + lesson.label, { exact: false }).waitFor();
}
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page, reductions);
  const reductionLab = area(page, reductions);
  await reductionLab.getByRole("button", { name: "Check the three reduction rules" }).click();
  const trace = reductionLab.getByRole("region", { name: "Split-and-combine playground" });
  const reveal = trace.getByRole("button", { name: "Reveal reduction result" });
  assert.ok(await reveal.isDisabled());
  assert.equal(await trace.locator(".collection-trace").count(), 0);
  await trace.getByRole("radio", { name: "The two totals match for this case" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const heading = trace.getByRole("heading", { name: "Prediction matched · The two totals match for this case" });
  await heading.waitFor();
  assert.ok(await heading.evaluate((node) => document.activeElement === node));
  await trace.getByLabel("Reduction rule").selectOption("subtract");
  assert.ok(await reveal.isDisabled());
  await trace.getByText("The two totals differ for this case", { exact: true }).click();
  await reveal.click();
  assert.equal(await trace.locator(".java-output").innerText(), reductions.answer);
  await trace.getByLabel("Partition size").selectOption("1");
  await trace.getByLabel("Merge tree").selectOption("right");
  await trace.getByText("The two totals differ for this case", { exact: true }).click();
  await reveal.click();
  assert.equal(await trace.locator(".java-output").innerText(), "whole=-13\nsplit=-3");
  await checkA11y(page);
  await capture(page, "parallel-split-desktop.png");
  await practiceAndReview(page, reductions);

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await phone.newPage();
  mobile.on("pageerror", (error) => errors.push(error.message));
  await login(mobile, collectors, true);
  const collectorLab = area(mobile, collectors);
  await collectorLab.getByRole("button", { name: "Compare whole input with split results" }).click();
  const lifecycle = collectorLab.getByRole("region", { name: "Collector lifecycle playground" });
  const revealCollector = lifecycle.getByRole("button", { name: "Reveal collector lifecycle" });
  await lifecycle.getByLabel("Collector rule").selectOption("missing");
  await lifecycle.getByText("Only the recorded IDs differ", { exact: true }).click();
  await revealCollector.click();
  await lifecycle.getByRole("heading", { name: "Prediction matched · Only the recorded IDs differ" }).waitFor();
  assert.equal(await lifecycle.locator(".java-output").first().innerText(), collectors.answer);
  await lifecycle.getByRole("list", { name: "Collector merge steps" }).getByText(/Result count=4, cents=100, ids=A,B/).waitFor();
  await lifecycle.getByLabel("Collector rule").selectOption("offset");
  assert.ok(await revealCollector.isDisabled());
  await lifecycle.getByText("The numerical totals differ", { exact: true }).click();
  await revealCollector.click();
  assert.equal(await lifecycle.locator(".java-output").last().innerText(), "count=6, cents=100, ids=A,B,A,C");
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await checkA11y(mobile);
  await capture(mobile, "collector-lifecycle-mobile.png");
  await practiceAndReview(mobile, collectors);
  await phone.close();

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open reductions review" }).waitFor();
  await page.getByRole("button", { name: "Open custom collectors review" }).click();
  await area(page, collectors).getByText(/Review saved · Recalled independently/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.version, 5);
  for (const lesson of [reductions, collectors]) {
    const row = backup.records.learning.find((entry) => entry._id === lesson.ref);
    assert.equal(row.attempts[0].seed, Number(lesson.seed));
    assert.equal(row.reviews[0].attemptId, row.attempts[0].operationId);
    assert.ok(backup.records.notes.some((note) => note.title === lesson.note && note.learningItem === lesson.ref));
  }
  assert.deepEqual(errors, []);
  console.log("Both split and collector lifecycle labs passed desktop/mobile prediction, retry, review and backup workflows.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
