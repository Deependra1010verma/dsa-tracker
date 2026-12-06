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
  LOGIN_USERNAME: "java-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const name = "Equality and hash keys learning lab";
const api = "/api/learning/java-equality@1";
const route = "**" + api + "/attempt";
const study = (page, section) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name: section, exact: true }).click();

async function login(page) {
  await page.goto(base);
  await page.getByLabel("Username").fill("java-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
}
async function openEquality(page, mobile = false) {
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open equality and hash-key lab" }).click();
}
async function accessibility(page) {
  if (!process.env.DSA_AXE_PATH) return;
  await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
  const violations = await page.evaluate(async () => (await window.axe.run(".java-learning")).violations.map(({ id, nodes }) => ({
    id, nodes: nodes.map(({ target }) => target),
  })));
  assert.deepEqual(violations, []);
}
async function capture(page, filename) {
  if (process.env.DSA_JAVA_SCREENSHOTS)
    await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + filename });
}
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  await login(page);
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await study(page, "Practice");
  await page.getByLabel("Exercise", { exact: true }).selectOption("seeded-counter");
  await page.getByLabel("Exercise seed").selectOption("1");
  await page.getByLabel("Predicted output").fill("{save=3, view=2}");
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  const savedV1 = await page.evaluate(async () => (await (await fetch("/api/learning/java-collections@1")).json()).record);

  await page.getByRole("button", { name: "Open equality and hash-key lab" }).click();
  const lab = page.getByRole("region", { name });
  await lab.getByRole("heading", { name: "Same object or same value?" }).waitFor();
  assert.equal(await page.evaluate(async (url) => (await (await fetch(url)).json()).record, api), null);
  await lab.getByRole("button", { name: "Continue lesson" }).click();
  await lab.getByText("Invoice 42 matches only Invoice 42").waitFor();
  await lab.getByRole("button", { name: "Continue lesson" }).click();
  const edit = lab.getByRole("button", { name: "Change customer number to 2" });
  await edit.focus();
  await page.keyboard.press("Enter");
  await lab.getByText("Lookup hash 2 · Bucket 2", { exact: true }).waitFor();
  assert.equal(await lab.getByText("Lookup missed", { exact: false }).count(), 0);
  assert.ok(await lab.getByRole("button", { name: "Reveal lookup" }).isDisabled());
  await lab.getByRole("radio", { name: "Finds the profile" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const result = lab.getByRole("heading", { name: "Prediction differed · Lookup missed" });
  await result.waitFor();
  assert.ok(await result.evaluate((node) => document.activeElement === node));
  assert.match(await lab.ariaSnapshot(), /Lookup missed/);
  await accessibility(page);
  await capture(page, "equality-lookup-desktop.png");
  await lab.getByRole("button", { name: "Reset experiment" }).click();
  assert.equal(await result.count(), 0);
  assert.ok(await lab.getByLabel("Key design").evaluate((node) => document.activeElement === node));

  await lab.getByRole("button", { name: "Start practice" }).click();
  await lab.getByLabel("Exercise", { exact: true }).selectOption("debug-customer");
  assert.equal(await lab.getByText("Verified fix on Java 21", { exact: true }).count(), 0);
  await lab.getByRole("radio", { name: /increase the map capacity/ }).check();
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText("Incorrect · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Verified fix on Java 21", { exact: true }).click();
  await lab.getByText(/record CustomerId/).waitFor();
  await lab.getByLabel("Exercise", { exact: true }).selectOption("collision-invoices");
  await lab.getByLabel("Exercise seed").selectOption("2");
  await lab.getByLabel("Predicted output").fill("null\n1");
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await study(page, "Practice");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("collision-invoices");
  await lab.getByLabel("Exercise seed").selectOption("2");
  assert.equal(await lab.getByLabel("Predicted output").inputValue(), "null\n1");
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (2)", { exact: true }).click();
  await lab.getByText("Seeded prediction · Invoice collisions · Correct", { exact: true }).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await lab.getByLabel("Exercise seed").inputValue(), "2");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("key-interview");
  await lab.getByText("Follow-up 3", { exact: true }).click();
  await lab.getByText(/separate poor hash distribution/).waitFor();
  await lab.getByLabel("Your interview response").fill("Use tenant and request ID. Test collisions and independent objects.");
  await lab.getByRole("button", { name: "Save response" }).click();
  await lab.getByText("Ungraded response · Saved attempt", { exact: true }).waitFor();
  await lab.getByLabel("Exercise", { exact: true }).selectOption("key-rubric");
  await lab.getByRole("radio", { name: "Explained the basic key design" }).check();
  await lab.getByRole("button", { name: "Save self-assessment" }).click();
  await lab.getByText("Self-assessed · Saved attempt", { exact: true }).waitFor();

  await study(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill("Composite keys");
  await dialog.getByLabel("Markdown", { exact: true }).fill("Keep mutable fields in the cached value.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: "Composite keys" }).waitFor();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await phone.newPage();
  await login(mobile);
  await openEquality(mobile, true);
  const mobileLab = mobile.getByRole("region", { name });
  await mobileLab.getByRole("button", { name: "Keep key identity stable" }).click();
  await mobileLab.getByLabel("Key design").selectOption("stable");
  await mobileLab.getByRole("button", { name: "Rename cached profile" }).click();
  await mobileLab.getByRole("radio", { name: "Finds the profile" }).check();
  await mobileLab.getByRole("button", { name: "Reveal lookup" }).click();
  await mobileLab.getByRole("heading", { name: "Prediction matched · Profile found" }).waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await accessibility(mobile);
  await capture(mobile, "equality-lookup-mobile.png");
  await study(mobile, "Review");
  const review = mobile.getByRole("region", { name: "Review Equality and hash keys" });
  await review.getByText(/cache entry still contributes to size/).waitFor();
  await review.getByText("Check your reasoning", { exact: true }).click();
  await review.getByText(/Inspect the fields used by equals/).waitFor();
  await review.getByLabel("Recall outcome").selectOption("with-hint");
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
  await mobile.reload();
  await study(mobile, "Review");
  await review.getByText(/Review saved · Recalled with a hint/).waitFor();
  await phone.close();

  await page.clock.setFixedTime(Date.now() + 8 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open equality review" }).click();
  await lab.getByText(/Review saved · Recalled with a hint/).waitFor();
  assert.deepEqual(await page.evaluate(async () => (await (await fetch("/api/learning/java-collections@1")).json()).record), savedV1);

  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(data.version, 5);
  assert.deepEqual(data.records.learning.find((entry) => entry._id === "java-collections@1"), savedV1);
  const equality = data.records.learning.find((entry) => entry._id === "java-equality@1");
  assert.equal(equality.attempts.length, 4);
  assert.equal(equality.reviews[0].attemptId, equality.attempts[0].operationId);
  assert.ok(data.records.notes.some((note) => note.title === "Composite keys" && note.learningItem === equality._id));
  assert.deepEqual(browserErrors, []);
  console.log("Java equality desktop and mobile flows, keyboard trace, retry, review and Collections v1 replay passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
