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
  LOGIN_USERNAME: "collection-mechanics-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;

const internals = { title: "Collection Internals and Performance", ref: "java-internals@1",
  exercise: "list-operation-variant", seed: "1", answer: "4/7", note: "Indexing and reference shifts",
  outcome: "with-hint", label: "Recalled with a hint" };
const concurrent = { title: "Concurrent Collections and Work Handoffs", ref: "java-concurrent-collections@1",
  exercise: "handoff-variant", seed: "0", answer: "offer B=false\ntake=A\npending=empty", note: "Handle a rejected admission",
  outcome: "independent", label: "Recalled independently" };

const lessonRegion = (page, lesson) => page.getByRole("region", { name: lesson.title + " learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function login(page, lesson, mobile = false) {
  page.setDefaultTimeout(12_000);
  await page.goto(base);
  await page.getByLabel("Username").fill("collection-mechanics-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open " + lesson.title + " lab", exact: true }).click();
}

async function prediction(page, region, answer, action, keyboard = false) {
  const reveal = region.getByRole("button", { name: action, exact: true });
  assert.ok(await reveal.isDisabled());
  const choice = region.getByRole("radio", { name: answer, exact: true });
  if (keyboard) {
    await choice.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
  } else {
    await region.getByText(answer, { exact: true }).click();
    await reveal.click();
  }
  const heading = region.getByRole("heading", { name: "Prediction matched · " + answer, exact: true });
  await heading.waitFor();
  assert.ok(await heading.evaluate((node) => document.activeElement === node));
}

async function a11yAndCapture(page, name) {
  if (process.env.DSA_AXE_PATH) {
    if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run(".java-learning")).violations
      .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) }))), []);
  }
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + name });
}

async function exerciseAndRecall(page, lesson) {
  const lab = lessonRegion(page, lesson);
  const exercise = lab.getByLabel("Exercise", { exact: true });
  const seed = lab.getByLabel("Exercise seed");
  const answer = lab.getByLabel("Predicted output");
  const route = "**/api/learning/" + lesson.ref + "/attempt";
  await section(page, "Practice");
  await exercise.selectOption(lesson.exercise);
  await seed.selectOption(lesson.seed);
  await answer.fill(lesson.answer);
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await section(page, "Practice");
  await exercise.selectOption(lesson.exercise);
  await seed.selectOption(lesson.seed);
  assert.equal(await answer.inputValue(), lesson.answer);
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
  await dialog.getByLabel("Markdown", { exact: true }).fill("State the assumptions and verify the boundary case.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: lesson.note }).waitFor();

  await section(page, "Review");
  const review = lab.getByRole("region", { name: "Review " + lesson.title });
  await review.getByRole("heading", { name: "Recall prompt" }).waitFor();
  await review.getByLabel("Recall outcome").selectOption(lesson.outcome);
  await review.getByRole("button", { name: "Record early review" }).click();
  const saved = review.getByText("Review saved · " + lesson.label, { exact: false });
  await saved.waitFor();
  await page.reload();
  await section(page, "Review");
  await saved.waitFor();
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const page = await desktop.newPage();
  const mobile = await phone.newPage();
  const errors = [];
  for (const tab of [page, mobile]) tab.on("pageerror", (error) => errors.push(error.message));

  await login(page, internals);
  const listLab = lessonRegion(page, internals);
  const capacity = listLab.getByRole("region", { name: "ArrayList capacity playground" });
  assert.equal(await capacity.locator(".collection-trace").count(), 0);
  await prediction(page, capacity, "Backing array grows", "Reveal capacity trace", true);
  await capacity.getByLabel("Append count").selectOption("11");
  await prediction(page, capacity, "Backing array grows", "Reveal capacity trace");
  await capacity.getByText(/capacity 15 · 10 references copied/).waitFor();
  await listLab.getByRole("button", { name: "Follow keys into buckets" }).click();
  const buckets = listLab.getByRole("region", { name: "HashMap bucket playground" });
  await prediction(page, buckets, "Tree bin", "Reveal hash bucket trace");
  await buckets.getByText(/64 buckets → bucket 7 → tree/).waitFor();
  await buckets.getByLabel("Hash input").selectOption("spread");
  await prediction(page, buckets, "List bin", "Reveal hash bucket trace");
  await buckets.getByText(/32 buckets → bucket 12 → list/).waitFor();
  await a11yAndCapture(page, "internals-buckets-desktop.png");
  await listLab.getByRole("button", { name: "Count the work behind list operations" }).click();
  const cost = listLab.getByRole("region", { name: "List operation cost playground" });
  await prediction(page, cost, "Both", "Reveal operation work");
  await cost.getByText("Direct index → 3 shifted references", { exact: true }).waitFor();
  await cost.getByText("tail → 3 link traversals → index", { exact: true }).waitFor();
  await exerciseAndRecall(page, internals);

  await login(mobile, concurrent, true);
  const handoffLab = lessonRegion(mobile, concurrent);
  const counter = handoffLab.getByRole("region", { name: "Atomic update playground" });
  await prediction(mobile, counter, "One contribution is lost", "Reveal update trace");
  assert.equal(await counter.locator(".java-output").innerText(), "total=5");
  await counter.getByLabel("Counter update").selectOption("atomic");
  await prediction(mobile, counter, "Both updates are represented", "Reveal update trace");
  assert.equal(await counter.locator(".java-output").innerText(), "total=7");
  await handoffLab.getByRole("button", { name: "Hand work across a bounded queue" }).click();
  const queue = handoffLab.getByRole("region", { name: "Bounded queue handoff playground" });
  await prediction(mobile, queue, "Second offer fails", "Reveal queue handoff");
  assert.equal(await queue.locator(".java-output").innerText(), concurrent.answer);
  await queue.getByLabel("Consumer schedule").selectOption("early");
  await prediction(mobile, queue, "Second job is admitted", "Reveal queue handoff");
  assert.equal(await queue.locator(".java-output").innerText(), "offer B=true\ntake=A\npending=B");
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await a11yAndCapture(mobile, "bounded-handoff-mobile.png");
  await exerciseAndRecall(mobile, concurrent);

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open collection internals review" }).waitFor();
  await page.getByRole("button", { name: "Open concurrent collections review" }).click();
  await lessonRegion(page, concurrent).getByText(/Review saved · Recalled independently/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("dialog").getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.version, 5);
  for (const lesson of [internals, concurrent]) {
    const row = backup.records.learning.find((entry) => entry._id === lesson.ref);
    assert.equal(row.attempts[0].seed, Number(lesson.seed));
    assert.equal(row.reviews[0].attemptId, row.attempts[0].operationId);
    assert.ok(backup.records.notes.some((note) => note.title === lesson.note && note.learningItem === lesson.ref));
  }
  assert.deepEqual(errors, []);
  console.log("Both collection mechanics lessons passed desktop/mobile prediction, retry, recall and v5 export workflows.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
