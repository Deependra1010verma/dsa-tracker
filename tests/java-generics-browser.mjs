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
  LOGIN_USERNAME: "generics-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const lesson = "/api/learning/java-generics@1";
const route = "**" + lesson + "/attempt";
const area = (page) => page.getByRole("region", { name: "Generics for collection APIs learning lab" });
const section = (page, name) => page.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name, exact: true }).click();

async function login(page, phone = false) {
  await page.goto(base);
  await page.getByLabel("Username").fill("generics-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  if (phone) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: /Java Collections/ }).click();
  await page.getByRole("button", { name: "Open generics lab" }).click();
}
async function checkA11y(page) {
  if (!process.env.DSA_AXE_PATH) return;
  await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
  const issues = await page.evaluate(async () => (await window.axe.run(".java-learning")).violations
    .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) })));
  assert.deepEqual(issues, []);
}
async function screenshot(page, name) {
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + name });
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page);
  const lab = area(page);
  await lab.getByRole("button", { name: "Read and write through wildcard views" }).click();
  const trace = lab.getByRole("region", { name: "Type-safety playground" });
  const reveal = trace.getByRole("button", { name: "Reveal type-check result" });
  assert.ok(await reveal.isDisabled());
  assert.equal(await trace.getByText("Rejected the program", { exact: true }).count(), 0);
  await trace.getByRole("radio", { name: "Compilation fails", exact: true }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const rejected = trace.getByRole("heading", { name: "Prediction matched · Compilation fails" });
  await rejected.waitFor();
  assert.ok(await rejected.evaluate((element) => element === document.activeElement));
  await trace.getByText("No execution", { exact: true }).waitFor();

  await trace.getByLabel("Reference type").selectOption("producer");
  await trace.getByLabel("Operation").selectOption("read-number");
  assert.ok(await reveal.isDisabled());
  await trace.getByRole("radio", { name: "Compiles cleanly and runs", exact: true }).check();
  await reveal.click();
  await trace.getByText("Compiled without warnings", { exact: true }).waitFor();
  assert.equal(await trace.locator(".java-output").innerText(), "4");

  await trace.getByLabel("Reference type").selectOption("raw");
  await trace.getByLabel("Operation").selectOption("add-double");
  await trace.getByRole("radio", { name: "Compiles with warnings and runs", exact: true }).check();
  await reveal.click();
  await trace.getByText("2 lint warnings", { exact: true }).waitFor();
  assert.equal(await trace.locator(".java-output").innerText(), "[4, 1.25]");
  await checkA11y(page);
  await screenshot(page, "generics-desktop.png");
  await trace.getByRole("button", { name: "Reset type rules" }).click();
  assert.equal(await trace.getByLabel("Reference type").inputValue(), "number");
  assert.ok(await trace.getByLabel("Backing list").evaluate((element) => element === document.activeElement));
  assert.equal(await page.evaluate(async (path) => (await (await fetch(path)).json()).record, lesson), null);

  await section(page, "Practice");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("wildcard-variant");
  await lab.getByLabel("Exercise seed").selectOption("2");
  await lab.getByRole("radio", { name: "Compiles with warnings, then throws", exact: true }).check();
  await page.route(route, (request) => request.abort("internetdisconnected"));
  await lab.getByRole("button", { name: "Check answer" }).click();
  await lab.getByText(/Attempt unconfirmed/).waitFor();
  await lab.getByRole("alert").waitFor();
  assert.equal(await lab.getByText("Correct · Saved attempt", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await section(page, "Practice");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("wildcard-variant");
  await lab.getByLabel("Exercise seed").selectOption("2");
  assert.ok(await lab.getByRole("radio", { name: "Compiles with warnings, then throws", exact: true }).isChecked());
  await lab.getByRole("button", { name: "Retry attempt save" }).click();
  await lab.getByText("Correct · Saved attempt", { exact: true }).waitFor();
  await lab.getByText("Saved attempts (1)", { exact: true }).click();
  await lab.getByText("Seeded prediction · Wildcard and raw views · Correct", { exact: true }).click();
  await lab.getByRole("button", { name: "Open same variant" }).click();
  assert.equal(await lab.getByLabel("Exercise seed").inputValue(), "2");
  await lab.getByLabel("Exercise", { exact: true }).selectOption("generics-interview");
  await lab.getByLabel("Your interview response").fill("Validate raw values individually before copying them.");
  await lab.getByRole("button", { name: "Save response" }).click();
  await lab.getByText("Ungraded response · Saved attempt", { exact: true }).waitFor();

  await section(page, "Notes");
  await lab.getByRole("button", { name: "New lesson note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note Title *").fill("PECS at collection boundaries");
  await dialog.getByLabel("Markdown", { exact: true }).fill("Produce from extends, consume into super.");
  await dialog.getByRole("button", { name: "Create Note" }).click();
  await lab.getByRole("button", { name: "PECS at collection boundaries" }).waitFor();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const mobile = await phone.newPage();
  await login(mobile, true);
  const mobileLab = area(mobile);
  await mobileLab.getByRole("button", { name: "Read and write through wildcard views" }).click();
  const mobileTrace = mobileLab.getByRole("region", { name: "Type-safety playground" });
  await mobileTrace.getByLabel("Backing list").selectOption("numbers");
  await mobileTrace.getByLabel("Reference type").selectOption("producer");
  await mobileTrace.getByLabel("Operation").selectOption("cast-integer");
  await mobileTrace.getByRole("radio", { name: "Compiles cleanly, then throws", exact: true }).check();
  await mobileTrace.getByRole("button", { name: "Reveal type-check result" }).click();
  await mobileTrace.getByRole("heading", { name: "Prediction matched · Compiles cleanly, then throws" }).waitFor();
  await mobileTrace.getByText("ClassCastException", { exact: true }).waitFor();
  await mobileTrace.getByLabel("Reference type").selectOption("raw");
  await mobileTrace.getByRole("radio", { name: "Compiles with warnings, then throws", exact: true }).check();
  await mobileTrace.getByRole("button", { name: "Reveal type-check result" }).click();
  await mobileTrace.getByRole("heading", { name: "Prediction matched · Compiles with warnings, then throws" }).waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await checkA11y(mobile);
  await screenshot(mobile, "generics-mobile.png");
  await section(mobile, "Review");
  const review = mobileLab.getByRole("region", { name: "Review Generics for collection APIs" });
  await review.getByText(/What is safe to read and write/).waitFor();
  await review.getByLabel("Recall outcome").selectOption("could-not-recall");
  await review.getByRole("button", { name: "Record early review" }).click();
  await review.getByText(/Review saved · Could not recall/).waitFor();
  await mobile.reload();
  await section(mobile, "Review");
  await review.getByText(/Review saved · Could not recall/).waitFor();
  await phone.close();

  await page.clock.setFixedTime(Date.now() + 2 * 86_400_000);
  await page.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
  await page.getByRole("button", { name: "Open generics review" }).click();
  await lab.getByText(/Review saved · Could not recall/).waitFor();
  await page.getByLabel("Workspace actions").click();
  await page.getByText("Backup and restore", { exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByText("Download workspace backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(backup.version, 5);
  const saved = backup.records.learning.find((row) => row._id === "java-generics@1");
  assert.equal(saved.attempts[0].seed, 2);
  assert.equal(saved.attempts[1].evidence, "ungraded");
  assert.equal(saved.reviews[0].attemptId, saved.attempts[0].operationId);
  assert.ok(backup.records.notes.some((note) => note.title === "PECS at collection boundaries" && note.learningItem === saved._id));
  assert.deepEqual(errors, []);
  console.log("Generics desktop and mobile playground, assessment retry, note, due review, and backup passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
