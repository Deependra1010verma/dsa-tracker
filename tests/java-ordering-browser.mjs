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
  LOGIN_USERNAME: "ordering-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const lesson = "/api/learning/java-ordering@1";
const route = "**" + lesson + "/attempt";
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();
const area = (page) => page.getByRole("region", { name: "Ordering and comparators learning lab" });
const notesDialog = (page) => page.getByRole("dialog");

async function login(page, mobile = false) {
  await page.goto(base);
  await page.getByLabel("Username").fill("ordering-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open ordering and comparators lab" }).click();
}

async function checkA11y(page) {
  if (!process.env.DSA_AXE_PATH) return;
  await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run(".java-learning")).violations
    .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) }))), []);
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page);
  const lab = area(page);
  await lab.getByRole("button", { name: "Compose an order one decision at a time" }).click();
  const playground = lab.getByRole("region", { name: "Comparator playground" });
  assert.ok(await playground.getByRole("button", { name: "Reveal employee order" }).isDisabled());
  assert.equal(await playground.getByRole("table", { name: "Sorted employee order" }).count(), 0);
  await playground.getByLabel("Tie-breaking field").selectOption("name");
  await playground.getByRole("radio", { name: "Chen" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const heading = playground.getByRole("heading", { name: "Prediction matched · Chen is first" });
  await heading.waitFor();
  assert.ok(await heading.evaluate((node) => document.activeElement === node));
  assert.deepEqual(await playground.getByRole("table", { name: "Sorted employee order" }).getByRole("rowheader").allTextContents(), ["E3", "E1", "E2", "E4", "E5"]);
  await playground.getByText("Show the Java comparator", { exact: true }).click();
  assert.match(await playground.locator("code").innerText(), /comparingInt\(Employee::score\)\.reversed\(\)\s*\.thenComparing/);
  await checkA11y(page);
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/ordering-desktop.png" });
  await playground.getByLabel("Primary direction").selectOption("asc");
  assert.equal(await playground.getByRole("table", { name: "Sorted employee order" }).count(), 0);
  assert.ok(await playground.getByRole("button", { name: "Reveal employee order" }).isDisabled());
  assert.equal(await page.evaluate(async (path) => (await (await fetch(path)).json()).record, lesson), null);

  await section(page, "Practice");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("repair-schedule");
  assert.equal(await lab.getByText("Verified fix on Java 21", { exact: true }).count(), 0);
  await lab.getByRole("radio", { name: "Reverse the minute-only comparator" }).check();
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText("Incorrect · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Verified fix on Java 21", { exact: true }).click();
  assert.ok((await lab.locator("code").allTextContents()).some((code) => code.includes("thenComparing(Slot::job)")));
  await lab.getByLabel("Exercise", { exact: true }).selectOption("transaction-order");
  await lab.getByLabel("Exercise seed").selectOption("2");
  await lab.getByLabel("Predicted output").fill("T7 T8 T9");
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await section(page, "Practice");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("transaction-order");
  await lab.getByLabel("Exercise seed").selectOption("2");
  assert.equal(await lab.getByLabel("Predicted output").inputValue(), "T7 T8 T9");
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (2)", { exact: true }).click();
  await lab.getByText("Seeded prediction · Transaction report · Correct", { exact: true }).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await lab.getByLabel("Exercise seed").inputValue(), "2");
  await section(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = notesDialog(page);
  await dialog.getByLabel("Note Title *").fill("Schedule tie breaking");
  await dialog.getByLabel("Markdown", { exact: true }).fill("Compare minute and then job ID.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: "Schedule tie breaking" }).waitFor();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await mobileContext.newPage();
  await login(mobile, true);
  const mobileLab = area(mobile);
  await mobileLab.getByRole("button", { name: "Compose an order one decision at a time" }).click();
  const demo = mobileLab.getByRole("region", { name: "Comparator playground" });
  await demo.getByLabel("Primary sort field").selectOption("team");
  await demo.getByLabel("Primary direction").selectOption("asc");
  await demo.getByLabel("Tie-breaking field").selectOption("name");
  await demo.getByLabel("Tie-breaking direction").selectOption("desc");
  await demo.getByLabel("Missing teams").selectOption("first");
  await demo.getByRole("radio", { name: "Ava" }).check();
  await demo.getByRole("button", { name: "Reveal employee order" }).click();
  await demo.getByRole("heading", { name: "Prediction differed · Dev is first" }).waitFor();
  assert.deepEqual(await demo.getByRole("table", { name: "Sorted employee order" }).getByRole("rowheader").allTextContents(), ["E5", "E2", "E1", "E4", "E3"]);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await checkA11y(mobile);
  if (process.env.DSA_JAVA_SCREENSHOTS) await mobile.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/ordering-mobile.png" });
  await demo.getByRole("button", { name: "Reset sorting rules" }).click();
  assert.equal(await demo.getByLabel("Primary sort field").inputValue(), "score");
  assert.ok(await demo.getByLabel("Primary sort field").evaluate((node) => node === document.activeElement));

  await section(mobile, "Review");
  const review = mobileLab.getByRole("region", { name: "Review Ordering and comparators" });
  await review.getByText(/two objects that compare as zero/).waitFor();
  await review.getByLabel("Recall outcome").selectOption("with-hint");
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
  await mobile.reload();
  await section(mobile, "Review");
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
  await mobileContext.close();

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.getByRole("button", { name: "Open ordering review" }).click();
  await lab.getByText(/Review saved · Recalled with a hint/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backupPath = await (await download).path();
  const backup = JSON.parse(await readFile(backupPath, "utf8"));
  assert.equal(backup.version, 5);
  const saved = backup.records.learning.find((row) => row._id === "java-ordering@1");
  assert.equal(saved.attempts[1].seed, 2);
  assert.equal(saved.reviews[0].attemptId, saved.attempts[0].operationId);
  assert.ok(backup.records.notes.some((note) => note.title === "Schedule tie breaking" && note.learningItem === saved._id));
  await dialog.getByLabel("Close backup dialog").click();
  await lab.getByRole("button", { name: "Open equality and hash-key lab" }).click();
  await page.getByRole("region", { name: "Equality and hash keys learning lab" }).getByRole("heading", { name: "Same object or same value?" }).waitFor();
  await page.getByRole("button", { name: "Back to Java Collections" }).click();
  await page.getByRole("region", { name: "Java Collections learning path" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Ordering desktop and mobile playground, assessment retry, note, due review, backup, and companion navigation passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
