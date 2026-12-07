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
  LOGIN_USERNAME: "interview-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port;
let browser;

async function signIn(page) {
  await page.getByLabel("Username").fill("interview-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  await page.locator(".content").waitFor();
}
const curricula = [
  { sidebar: "Java Collections", label: "Java Collections", entry: "Collections", content: "java-collections-interview@1", count: 12 },
  { sidebar: "Core Java", label: "Core Java", entry: "Core Java", content: "core-java-interview@1", count: 10 },
];
async function open(page, curriculum, mobile = false) {
  await page.goto(url);
  await signIn(page);
  if (mobile) await page.getByLabel("Open menu").click();
  await page.locator(".sidebar").getByRole("button", { name: new RegExp(curriculum.sidebar) }).click();
  await page.getByRole("button", { name: "Open " + curriculum.entry + " interview lab" }).click();
  await page.getByRole("heading", { name: "Set up an interview" }).waitFor();
}
async function a11y(page, name) {
  if (process.env.DSA_AXE_PATH) {
    await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run(".interview-lab")).violations
      .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) }))), []);
  }
  if (process.env.DSA_JAVA_SCREENSHOTS) await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + name });
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  for (const curriculum of curricula) {
    const startedAt = performance.now();
    const lab = (page) => page.getByRole("region", { name: curriculum.label + " interview lab" });
    const active = (page) => lab(page).getByRole("region", { name: "Active interview" });
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
    const page = await desktop.newPage();
    const mobile = await phone.newPage();
    const errors = [];
    for (const tab of [page, mobile]) {
      tab.setDefaultTimeout(12_000);
      tab.on("pageerror", (error) => errors.push(error.message));
    }
    await open(page, curriculum);
    await page.clock.install();
    await lab(page).getByLabel("Time limit").selectOption("5");
    await lab(page).getByLabel("Question seed").fill("23");
    const started = page.waitForResponse((response) => response.url().endsWith("/api/interviews") && response.request().method() === "POST");
    await lab(page).getByRole("button", { name: "Start interview" }).click();
    const { interview } = await (await started).json();
    assert.equal(interview.content, curriculum.content);
    await active(page).getByRole("heading", { name: "Question 1 of " + curriculum.count }).waitFor();
    assert.ok(interview.questions.every((q) => !("topic" in q) && !("title" in q)));
    assert.equal(interview.results, undefined);
    assert.equal(await active(page).getByText("Expected answer", { exact: true }).count(), 0);
    await active(page).getByRole("timer", { name: "Time remaining" }).waitFor();
    const beforeTick = await active(page).getByRole("timer").innerText();
    await page.clock.fastForward(2_000);
    assert.notEqual(await active(page).getByRole("timer").innerText(), beforeTick);
    await a11y(page, curriculum.content + "-blind-desktop.png");
    await active(page).getByRole("button", { name: "Next question" }).focus();
    await page.keyboard.press("Enter");
    const nextHeading = active(page).getByRole("heading", { name: "Question 2 of " + curriculum.count });
    await nextHeading.waitFor();
    assert.equal(await nextHeading.evaluate((heading) => document.activeElement === heading), true);

    const chosen = interview.questions.findIndex(({ kind }) => kind === "output");
    assert.ok(chosen >= 0);
    const select = async (tab) => {
      await active(tab).getByLabel("Go to question").selectOption({ value: String(chosen) });
      try {
        await active(tab).getByRole("heading", { name: "Question " + (chosen + 1) + " of " + curriculum.count }).waitFor({ timeout: 3_000 });
      } catch (error) {
        const diagnostics = await active(tab).evaluate((node) => ({
          heading: node.querySelector("h2")?.outerHTML, select: node.querySelector("select")?.outerHTML,
          value: node.querySelector("select")?.value, focused: document.activeElement?.outerHTML.slice(0, 150),
        }));
        throw new Error(JSON.stringify({ diagnostics, errors }), { cause: error });
      }
      assert.equal(await active(tab).getByLabel("Go to question").inputValue(), String(chosen));
    };
    const output = (tab) => active(tab).getByLabel("Predicted output");
    const save = (tab) => active(tab).getByRole("button", { name: "Save answer", exact: true });
    const writeRoute = "**/api/interviews/" + interview.id + "/answer";
    await select(page);
    await output(page).fill("a distinct first draft");
    await page.route(writeRoute, (route) => route.abort("internetdisconnected"));
    await save(page).click();
    await active(page).getByText(/Save unconfirmed/).waitFor();
    assert.equal(await active(page).getByText("Answer saved.", { exact: true }).count(), 0);
    await page.unroute(writeRoute);
    await page.reload();
    await select(page);
    assert.equal(await output(page).inputValue(), "a distinct first draft");
    await active(page).getByRole("button", { name: "Retry pending save" }).click();
    await active(page).getByText("Answer saved.", { exact: true }).waitFor();

    // Keep a draft open on the desktop while another device confirms a newer answer.
    await output(page).fill("local answer written before the other device");
    await open(mobile, curriculum, true);
    await lab(mobile).getByRole("button", { name: /Resume interview/ }).click();
    await select(mobile);
    assert.equal(await output(mobile).inputValue(), "a distinct first draft");
    await output(mobile).fill("second device confirmed this answer");
    await save(mobile).click();
    await active(mobile).getByText("Answer saved.", { exact: true }).waitFor();
    await page.reload();
    await select(page);
    assert.equal(await output(page).inputValue(), "local answer written before the other device");
    assert.ok(await save(page).isDisabled());
    await active(page).getByText("Compare with the saved answer").click();
    await active(page).getByText("second device confirmed this answer", { exact: true }).waitFor();
    await active(page).getByRole("button", { name: "Keep my draft for saving" }).click();
    assert.ok(await save(page).isEnabled());

    // Lose the real local session and prove the server rejects the pending write.
    await desktop.clearCookies({ name: "dsa_session" });
    const unauthorized = page.waitForResponse((response) => response.url().endsWith("/answer") && response.status() === 401);
    await save(page).click();
    await unauthorized;
    await page.getByText("Your session expired. Sign in again to continue.").waitFor();
    await signIn(page);
    await select(page);
    assert.equal(await output(page).inputValue(), "local answer written before the other device");
    await active(page).getByRole("button", { name: "Retry pending save" }).click();
    await active(page).getByText("Answer saved.", { exact: true }).waitFor();
    await output(page).fill("keep this local note if the other device finishes");

    await lab(mobile).getByRole("button", { name: "Assessment setup and history" }).click();
    await lab(mobile).getByRole("button", { name: /Resume interview/ }).click();
    await active(mobile).getByRole("button", { name: "Finish interview" }).click();
    const finishRoute = "**/api/interviews/" + interview.id + "/complete";
    await mobile.route(finishRoute, (route) => route.abort("internetdisconnected"));
    await active(mobile).getByRole("button", { name: "Complete interview" }).click();
    await active(mobile).getByText(/Save unconfirmed/).waitFor();
    await mobile.unroute(finishRoute);
    await mobile.reload();
    await active(mobile).getByRole("button", { name: "Retry pending save" }).click();
    const results = lab(mobile).getByRole("region", { name: "Interview results" });
    await results.getByText(/0 of 1 scored answers correct/).waitFor();
    await page.reload();
    const desktopResults = lab(page).getByRole("region", { name: "Interview results" });
    await desktopResults.getByText("Recover unsubmitted drafts from this browser").click();
    await desktopResults.getByText("keep this local note if the other device finishes", { exact: true }).waitFor();
    assert.equal(await results.getByText("Insufficient scored evidence", { exact: true }).count(), curriculum.count - 1);
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await a11y(mobile, curriculum.content + "-results-mobile.png");
    await mobile.reload();
    await results.getByText(/0 of 1 scored answers correct/).waitFor();
    await mobile.getByLabel("Workspace actions").click();
    await mobile.getByText("Backup and restore", { exact: true }).click();
    const downloading = mobile.waitForEvent("download");
    await mobile.getByRole("dialog").getByText("Download workspace backup").click();
    const backup = JSON.parse(await readFile(await (await downloading).path(), "utf8"));
    assert.equal(backup.version, 5);
    assert.deepEqual(new Set(backup.records.interviews.map(({ content }) => content)),
      new Set(curricula.slice(0, curricula.indexOf(curriculum) + 1).map(({ content }) => content)));
    const savedRecord = backup.records.interviews.find(({ _id }) => _id === interview.id);
    assert.equal(savedRecord.content, curriculum.content);
    assert.equal(savedRecord.writes.length, 3);
    assert.equal(savedRecord.completion.evaluation.length, curriculum.count);
    await mobile.getByRole("button", { name: "Close backup dialog" }).click();
    const replayResponse = mobile.waitForResponse((response) => response.url().endsWith("/api/interviews") && response.request().method() === "POST");
    await results.getByRole("button", { name: "Replay these questions" }).click();
    const { interview: replay } = await (await replayResponse).json();
    assert.equal(replay.content, curriculum.content);
    assert.notEqual(replay.id, interview.id);
    assert.deepEqual(replay.questions, interview.questions);
    await active(mobile).getByRole("heading", { name: "Question 1 of " + curriculum.count }).waitFor();
    await mobile.getByLabel("Open menu").click();
    await mobile.locator(".sidebar").getByRole("button", { name: /Study overview/ }).click();
    await mobile.getByRole("button", { name: "Practice interview follow-up" }).click();
    await mobile.getByRole("navigation", { name: "Java lesson sections" }).getByRole("button", { name: "Practice", exact: true }).waitFor();
    assert.deepEqual(errors, []);
    await desktop.close();
    await phone.close();
    console.log(curriculum.label + " passed desktop timing and blind presentation, interrupted saves, cross-device conflicts, reauthentication, mobile results and v5 export in " + ((performance.now() - startedAt) / 1000).toFixed(2) + " s.");
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
