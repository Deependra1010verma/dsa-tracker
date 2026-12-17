// Use only generated databases on a disposable replica. The baseline screenshots
// can also be captured from an isolated in-memory server built before the changes.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import mongoose from "mongoose";
import "./fixtures/test-environment.mjs";

const username = "notebook-fixture",
  password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
const before = process.argv.includes("--before");
if (!before) assert.ok(port, "Supply the disposable DSA_TEST_MONGO_PORT.");
const prefix = "batch16_" + randomUUID().replaceAll("-", "");
const uri = (name) =>
  port ? "mongodb://127.0.0.1:" + port + "/" + prefix + name : "";
const children = [];
async function device(name) {
  const child = fork(
    new URL("./fixtures/problems-device.mjs", import.meta.url),
    [],
    {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NODE_ENV: "test",
        DOTENV_CONFIG_PATH: "/dev/null",
        MONGODB_URI: uri(name),
        LOGIN_USERNAME: username,
        LOGIN_PASSWORD: password,
        DSA_RESTORE_EMPTY: name === "restore" ? "1" : "0",
      },
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    },
  );
  children.push(child);
  return "http://127.0.0.1:" + (await once(child, "message"))[0];
}
const base = await device("source");
const client = port ? new mongoose.mongo.MongoClient(uri("source")) : null;
const browser = await chromium.launch({ channel: "chrome" });
const dir = process.env.DSA_PROBLEMS_SCREENSHOTS ?? "docs/images/sprint-batch-16";
await mkdir(dir, { recursive: true });
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function login(page) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
}
async function saved(page) {
  await page.locator(".workspace-save-saved").waitFor();
}
async function checkView(page, selector) {
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    selector + " horizontal overflow",
  );
  if (process.env.DSA_AXE_PATH) {
    await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
    const violations = await page.evaluate(
      async (s) =>
        (await window.axe.run(s)).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      selector,
    );
    assert.deepEqual(violations, []);
  }
}
const noteText =
  "## Key intuition\n\nKeep a map of earlier values.\n\n- [ ] Check repeated inputs.\n\n```cpp\nint target = 9;\n```";
const fixtureTitle = "Two Sum · notebook rehearsal";
let fixtureId, legacyId, originalLegacy, backup;
try {
  for (const [deviceName, width] of [
    ["desktop", 1366],
    ["mobile", 390],
    ["tablet", 820],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 },
      colorScheme: deviceName === "mobile" ? "dark" : "light",
      hasTouch: deviceName !== "desktop",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (dialog) => dialog.accept());
    await page.goto(base + "/#tutor");
    await login(page);
    await page.locator(".tutor-next").waitFor();
    const shot = async (name) =>
      page.screenshot({
        path:
          dir +
          "/" +
          (before ? "before" : "after") +
          "-" +
          name +
          "-" +
          deviceName +
          ".png",
        animations: "disabled",
      });
    if (!before && !fixtureId) {
      const db = client.db();
      const origin = await db
        .collection("problems")
        .findOne({ title: "Two Sum", problemSet: "set1" });
      assert.ok(origin);
      const synthetic = {
        ...origin,
        _id: new mongoose.Types.ObjectId(),
        title: fixtureTitle,
        problemKey: "batch16:notebook",
        isSeeded: false,
        tags: ["fixture"],
        isPinned: false,
        status: "unsolved",
        shortNote: "",
        longNote: "",
        codeSnippet: "",
        revisionCount: 0,
      };
      delete synthetic.nextRevisionAt;
      await db.collection("problems").insertOne(synthetic);
      fixtureId = synthetic._id.toString();
      originalLegacy = {
        ...synthetic,
        _id: new mongoose.Types.ObjectId(),
        title: "Historical rehearsal",
        problemKey: "batch16:historical",
        status: "shaky",
        nextRevisionAt: new Date("2020-01-01"),
        solvedAt: new Date("2019-01-01"),
      };
      await db.collection("problems").insertOne(originalLegacy);
      legacyId = originalLegacy._id.toString();
      await page.reload();
      // A real historical flag must lead to its own occurrence and accept a learner-rated review.
      await page.getByLabel("Available time").selectOption("30");
      await page.getByLabel("Session context").selectOption("mixed");
      await page
        .locator(".tutor-next h2")
        .filter({ hasText: "Historical rehearsal" })
        .waitFor();
      await shot("tutor");
      await button(page,"Reschedule review").click();
      await button(page,"Cancel").click();
      assert.deepEqual((await db.collection("problems").findOne({_id:originalLegacy._id})).nextRevisionAt,originalLegacy.nextRevisionAt);
      await button(page, "Start study session").click();
      await button(page, "Open activity").click();
      await page
        .locator(".problem-workspace h3")
        .filter({ hasText: "Historical rehearsal" })
        .waitFor();
      await page.getByLabel("Recall outcome").selectOption("independent");
      await button(page, "Complete with outcome").click();
      await page.getByText(/Last recorded outcome/).waitFor();
      await page
        .getByRole("link", { name: "← Return to study session" })
        .click();
      await button(page, "Confirm and continue").click();
      await page.waitForFunction(
        () =>
          document.querySelector(".tutor-next h2")?.textContent &&
          !document
            .querySelector(".tutor-next h2")
            .textContent.includes("Historical rehearsal"),
      );
      await button(page, "End session").click();
      await button(page, "Start study session").waitFor();
    } else await shot("tutor");
    await page.goto(base + "/#dsa");
    const search = page.getByLabel("Search problems");
    if (!before && deviceName === "desktop") {
      const company = page.getByLabel("Company", { exact: true });
      await company.selectOption("Apple");
      await page.getByLabel("Difficulty", { exact: true }).selectOption("Medium");
      await page.getByLabel("Problem status filter").selectOption("unsolved");
      const matched = page.locator(".table-problem-row");
      await matched.first().getByText("Time Based Key-Value Store", { exact: true }).waitFor();
      assert.equal(await matched.count(), 1);
      const companyControl = matched.locator(".company-marks summary");
      assert.equal(await companyControl.getAttribute("title"), "Apple");
      assert.equal(await matched.locator(".company-mark").innerText(), "AP");
      assert.equal(await matched.locator(".company-mark img").count(), 0);
      await companyControl.click();
      const source = matched.getByRole("link", { name: "Community-reported variant" });
      assert.match(await source.getAttribute("href"), /leetcode\.com\/discuss\/post\/8504935/);
      await checkView(page, ".problem-list");
      await page.getByLabel("Difficulty", { exact: true }).selectOption("Hard");
      await page.getByText(/No matching problems/).waitFor();
      await button(page, "Clear filters").click();
    }
    await search.fill(before ? "two sum" : fixtureId);
    const row = page.locator(".table-problem-row").first();
    await row.waitFor();
    if (before) {
      await row.scrollIntoViewIfNeeded();
      await shot("problems");
      await row.locator(".table-note-btn").click();
      await page.locator(".drawer").waitFor();
      await shot("notes");
      await context.close();
      continue;
    }
    assert.equal(await row.getAttribute("data-pid"), fixtureId);
    if (deviceName === "desktop") {
      assert.equal(await row.locator(".company-unknown").count(), 1);
      const path = "**/api/problems/" + fixtureId;
      const star = row.getByRole("button", { name: "Bookmark " + fixtureTitle });
      const briefPath = "**/api/problems?brief=1&set=*";
      // Reproduce the older API process paired with the live-updated frontend.
      await page.route(briefPath, async (route) => {
        const url = new URL(route.request().url());
        url.searchParams.delete("view");
        const response = await route.fetch({ url: url.href });
        const body = await response.json();
        for (const problem of body.problems) delete problem.__v;
        await route.fulfill({ response, json: body });
      });
      await page.reload();
      await star.waitFor();
      await page.route(path, async (route) => {
        if (route.request().method() === "PATCH" &&
            Object.hasOwn(route.request().postDataJSON().expectedFields ?? {}, "isPinned")) {
          await route.fulfill({ status: 409, json: {
            message: "Edit conflict. Your draft is retained. Compare the latest server copy before saving.",
          } });
        } else await route.continue();
      });
      const bookmarkedCount = page.locator(".stat-card").filter({ hasText: "Bookmarked" }).locator("strong");
      const originalCount = Number(await bookmarkedCount.innerText());
      const [result] = await Promise.all([
        page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith(fixtureId)),
        star.click(),
      ]);
      assert.equal(result.status(), 200, "bookmark must work with the older API field allowlist");
      assert.equal(result.request().postDataJSON().expectedVersion + 1, (await result.json()).problem.__v);
      assert.equal(Number(await bookmarkedCount.innerText()), originalCount + 1);
      await page.waitForFunction(() => !document.querySelector(".problem-star[aria-busy=true]"));
      const [removed] = await Promise.all([
        page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith(fixtureId)),
        star.click(),
      ]);
      assert.equal(removed.status(), 200);
      await page.waitForFunction(() => !document.querySelector(".problem-star[aria-busy=true]"));
      await page.unroute(briefPath);
      await page.unroute(path);
      await page.reload();
      await star.waitFor();

      // Rapid toggles while the first PATCH is delayed must converge on the last tap.
      await page.route(path, async (r) => {
        if (r.request().method() === "PATCH")
          await new Promise((resolve) => setTimeout(resolve, 180));
        await r.continue();
      });
      assert.equal(await star.locator("svg").evaluate(el=>getComputedStyle(el).fill),"rgba(0, 0, 0, 0)");
      await star.focus();
      await page.keyboard.press("Space");
      assert.equal(await star.getAttribute("aria-pressed"), "true");
      await star.click();
      await star.click();
      await page.waitForFunction(
        () =>
          document.querySelector(".problem-star")?.getAttribute("aria-busy") !==
          "true",
      );
      assert.equal(await star.getAttribute("aria-pressed"), "true");
      await page.waitForFunction(()=>getComputedStyle(document.querySelector(".problem-star svg")).fill==="rgb(238, 183, 47)");
      assert.equal(await star.locator("svg").evaluate(el=>getComputedStyle(el).animationName),"star-pop");
      await page.emulateMedia({reducedMotion:"reduce"});
      assert.equal(await star.locator("svg").evaluate(el=>getComputedStyle(el).animationName),"none");
      await page.unroute(path);
      await page.reload();
      await star.waitFor();
      assert.equal(await star.getAttribute("aria-pressed"), "true");
      const secondTab = await context.newPage();
      await secondTab.goto(base + "/#dsa");
      await secondTab.getByLabel("Search problems").fill(fixtureId);
      const secondRow = secondTab.locator(".table-problem-row").first();
      await secondRow.locator(".table-note-btn").click();
      await secondTab.getByLabel("Problem note", { exact: true }).fill("Saved in the other tab");
      await saved(secondTab);
      const attempts = [];
      const trackBookmark = response => {
        if (response.request().method() === "PATCH" && response.url().endsWith(fixtureId))
          attempts.push(response.status());
      };
      page.on("response", trackBookmark);
      await star.click();
      await page.waitForFunction(() => !document.querySelector(".problem-star[aria-busy=true]"));
      page.off("response", trackBookmark);
      assert.deepEqual(attempts, [409, 200]);
      const afterRace = await client.db().collection("problems").findOne({ _id: new mongoose.Types.ObjectId(fixtureId) });
      assert.equal(afterRace.longNote, "Saved in the other tab");
      assert.equal(afterRace.isPinned, false);
      assert.equal(await page.getByText(/Edit conflict/).count(), 0);
      await secondTab.close();
      await star.click();
      await page.waitForFunction(() => !document.querySelector(".problem-star[aria-busy=true]"));
      await page.getByText("More filters", { exact: true }).click();
      await page.getByLabel("Bookmarked only").check();
      await star.click();
      await row.waitFor({ state: "detached" });
      await page.reload();
      await page.getByText(/No matching problems/).waitFor();
      await button(page, "Clear filters").click();
      await search.fill(fixtureId);
      await page.route(path, (r) =>
        r.request().method() === "PATCH"
          ? r.fulfill({
              status: 503,
              json: { message: "Test bookmark failure" },
            })
          : r.continue(),
      );
      await star.click();
      await page
        .getByRole("alert")
        .filter({ hasText: "Test bookmark failure" })
        .waitFor();
      assert.equal(await star.getAttribute("aria-pressed"), "false");
      await page.unroute(path);
      await star.click();
      await page.waitForFunction(
        () =>
          document.querySelector(".problem-star")?.getAttribute("aria-busy") !==
          "true",
      );
      await row.getByTitle("Open Problem Workspace").click();
      await page.getByText("Company reports", { exact: true }).click();
      for (const name of ["GitHub", "GitLab", "Docker", "Example Studio"]) {
        await page.getByLabel("Company name").fill(name);
        await button(page, "Add learner report").click();
        await button(page, "Remove " + name).waitFor();
      }
      await page.getByLabel("Solution language").selectOption("cpp");
      const code=page.getByLabel("Solution code (cpp)");
      await code.fill("int main() {");await code.press("Enter");assert.match(await code.inputValue(),/\n  $/);
      await code.fill("int answer = 42;");
      await context.grantPermissions(["clipboard-read","clipboard-write"],{origin:base});
      await button(page,"Copy code").click();
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),"int answer = 42;");
      const exercise=await page.evaluate(async id=>(await (await fetch("/api/problems/"+id)).json()).problem.platformUrl,fixtureId);
      await context.route(exercise,r=>r.fulfill({status:200,contentType:"text/plain",body:"Local interview link fixture"}));
      const [external] = await Promise.all([
        page.waitForEvent("popup"),
        button(page.locator(".problem-workspace"), "Practice").click(),
      ]);
      await external.waitForLoadState();assert.equal(external.url(),exercise);await external.close();

      await saved(page);
      await button(page, "Back to list").click();
      await page.getByLabel("Company", { exact: true }).selectOption("GitHub");
      await page.getByLabel("Difficulty", { exact: true }).selectOption("Easy");
      await search.fill("GitHub");
      await row.waitFor();
      await row.locator(".company-marks summary").click();
      await row
        .locator(".company-marks li")
        .filter({ hasText: "Example Studio" })
        .waitFor();
      const logoLink = row.getByRole("link", { name: "Visit GitHub" });
      assert.equal(await logoLink.getAttribute("href"), "https://github.com/");
      assert.equal(await logoLink.locator("img").evaluate(img => img.complete && img.naturalWidth > 0), true);
      assert.equal(await row.locator(".company-marks summary .company-mark").count(), 3);
      assert.match(await row.locator(".company-marks summary").innerText(), /\+1/);
      await row.locator(".company-marks summary").click();
    }
    await row.scrollIntoViewIfNeeded();
    await shot("problems");
    await checkView(page, ".problem-list");
    await row.locator(".table-note-btn").click();
    const editor = page.getByLabel("Problem note", { exact: true });
    await editor.waitFor();
    if (deviceName === "desktop") {
      await editor.fill(noteText);
      await saved(page);
      await page.getByLabel("Insert note section").selectOption("Edge cases");
      await button(page, "Undo").first().click();
      assert.equal(await editor.inputValue(), noteText);
      await button(page, "Redo").first().click();
      assert.match(await editor.inputValue(), /## Edge cases/);
      await button(page, "Find in note").click();
      await page.getByLabel("Find text in note").fill("target");
      await button(page, "Find next").click();
      assert.equal(
        await editor.evaluate((el) =>
          el.value.slice(el.selectionStart, el.selectionEnd),
        ),
        "target",
      );
      await button(page, "Close search").click();
      await editor.fill(noteText);
      await button(page, "Preview").click();
      await page
        .locator(".note-paper code[data-language=cpp] .syn-type")
        .waitFor();
      await button(page, "Workspace").click();
      assert.equal(
        await page.getByLabel("Solution code (cpp)").inputValue(),
        "int answer = 42;",
      );
      await button(page, "Notes", { exact: true }).click();
      await page.reload();
      assert.equal(await editor.inputValue(), noteText);
      await button(page, "Focus mode").click();
      await page.getByRole("dialog", { name: "Focused practice" }).waitFor();
      await page.keyboard.press("Escape");
      await button(page, "Back to list").click();
      assert.equal(await search.inputValue(), "GitHub");
      assert.equal(
        await page.getByLabel("Company", { exact: true }).inputValue(),
        "GitHub",
      );
      await row.locator(".table-note-btn").click();
      // Server commits, response is lost, login expires. Retry from the recovered note.
      const path = "**/api/problems/" + fixtureId;
      await page.route(path, async (r) => {
        if (r.request().method() === "PATCH") {
          await r.fetch();
          await r.abort("failed");
        } else await r.continue();
      });
      await editor.fill(noteText + "\nSaved once.");
      await page.getByText("Save failed", { exact: true }).waitFor();
      const versions = await page.evaluate(
        async (id) =>
          (await (await fetch("/api/problems/" + id)).json()).problem
            .studyVersions.length,
        fixtureId,
      );
      await page.unroute(path);
      await context.clearCookies();
      await button(page, "Save changes").click();
      await login(page);
      await editor.waitFor();
      await saved(page);
      assert.equal(await editor.inputValue(), noteText + "\nSaved once.");
      assert.equal(
        await page.evaluate(
          async (id) =>
            (await (await fetch("/api/problems/" + id)).json()).problem
              .studyVersions.length,
          fixtureId,
        ),
        versions,
      );
      // Two separate authenticated devices edit the same field.
      await context.setOffline(true);
      await editor.fill("Offline notebook draft");
      await page
        .getByText("Offline · draft retained", { exact: true })
        .waitFor();
      await context.setOffline(false);
      await button(page, "Save changes").click();
      await saved(page);
      const second = await browser.newPage();
      await second.goto(base + "/#dsa");
      await login(second);
      await second.getByLabel("Search problems").fill(fixtureId);
      await second
        .locator(".table-problem-row .table-note-btn")
        .first()
        .click();
      await second
        .getByLabel("Problem note", { exact: true })
        .fill("Other device note");
      await saved(second);
      await editor.fill("My retained draft");
      await page
        .getByText("Conflict · draft retained", { exact: true })
        .waitFor();
      await button(page, "Compare latest server version").click();
      await page.getByText("Other device note", { exact: true }).waitFor();
      await button(page, "Keep my draft for saving").click();
      await button(page, "Save changes").click();
      await saved(page);
      await second.close();
      await page.getByText("Note history", { exact: true }).click();
      const version = page
        .locator(".problem-notebook details details")
        .filter({ hasText: "Other device note" })
        .first();
      await version.locator("summary").click();
      await version.getByRole("button").click();
      await saved(page);
      assert.equal(await editor.inputValue(), "Other device note");
      await editor.fill(noteText);
      await saved(page);
    }
    if (deviceName === "tablet") {
      await editor.fill("");
      await editor.focus();
      await button(page, "C++ block").click();
      await page.keyboard.insertText("int count = 2;");
      const fenced = await editor.inputValue();
      assert.match(fenced, /```cpp\nint count = 2;\n```/);
      await editor.evaluate((el) =>
        el.setSelectionRange(el.value.length, el.value.length),
      );

      await page.keyboard.insertText(
        "\n| A | B |\n| --- | --- |\n| one | two |\n\n[Example](https://example.org) **bold** *italic* <test-element>literal</test-element>",
      );
      await button(page, "Preview").click();
      const paper = page.locator(".note-paper");
      await paper.getByRole("cell", { name: "two" }).waitFor();
      assert.equal(await paper.locator("test-element").count(), 0);
      assert.equal(await paper.locator("strong").innerText(), "bold");
      assert.equal(await paper.locator("em").innerText(), "italic");
      assert.equal(
        await paper.getByRole("link", { name: "Example" }).getAttribute("href"),
        "https://example.org/",
      );
      await button(page, "Write").click();
      await editor.fill(noteText);
      await saved(page);
    }
    await page.locator(".work-tabs").scrollIntoViewIfNeeded();
    await shot("notes");
    await checkView(page, ".problem-notebook");
    if (deviceName === "desktop") {
      await button(page, "Back to list").click();
      await button(page, "Clear filters").click();
      await search.fill(legacyId);
      await row.locator(".table-note-btn").click();
      await editor.fill("Disposable historical edit");
      await saved(page);
      const found = await client
        .db()
        .collection("problems")
        .findOne({ _id: originalLegacy._id });
      for (const field of [
        "status",
        "_id",
        "problemKey",
        "topic",
        "solvedAt",
        "tags",
        "platformUrl",
      ])
        assert.deepEqual(found[field], originalLegacy[field]);
      assert.equal(found.reviewOutcomes.at(-1).outcome, "independent");
      assert.equal(found.longNote, "Disposable historical edit");
      await button(page, "Back to list").click();
      await button(page, "Clear filters").click();
      await page.getByLabel("Problem status filter").selectOption("shaky");
      assert.equal(await row.getAttribute("data-pid"), legacyId);
      await button(page, "Clear filters").click();
      await search.fill("two sum");
      await page.getByTitle("Sort solving order").selectOption("title");
      const titles = await page
        .locator(".table-problem-row .problem-title-text")
        .allTextContents();
      assert.ok(titles.length >= 3);
      assert.deepEqual(
        titles,
        [...titles].sort((a, b) => a.localeCompare(b)),
      );
      await row.locator(".table-note-btn").click();
      const firstTitle = await page
        .locator(".problem-workspace h3")
        .innerText();
      await button(page, "Next").click();
      await page.waitForFunction(
        (t) =>
          document.querySelector(".problem-workspace h3")?.textContent &&
          document.querySelector(".problem-workspace h3").textContent !== t,
        firstTitle,
      );
      await button(page, "Previous").click();
      await page
        .getByRole("heading", { name: firstTitle, exact: true })
        .waitFor();
      await page.goto(base + "/#settings");
      await button(page, "Backup and restore").click();
      const pending = page.waitForEvent("download");
      await button(page, "Download workspace backup").click();
      const file = await pending;
      backup = await readFile(await file.path());
      const target = await device("restore");
      const restored = await browser.newPage();
      await restored.goto(target + "/#settings");
      await login(restored);
      await button(restored, "Backup and restore").click();
      await restored.getByLabel("Preview a workspace backup").setInputFiles({
        name: "fixture.json",
        mimeType: "application/json",
        buffer: backup,
      });
      await button(restored, "Confirm restore").click();
      await restored
        .getByText(/Restore completed\./)
        .first()
        .waitFor();
      const result = await restored.evaluate(
        async () => await (await fetch("/api/backup")).json(),
      );
      assert.deepEqual(result.records, JSON.parse(backup).records);
      await button(restored, "Close backup dialog").click();
      await restored.goto(target + "/#dsa");
      await restored.getByLabel("Search problems").fill(fixtureId);
      await restored
        .locator(".table-problem-row .table-note-btn")
        .first()
        .click();
      assert.equal(
        await restored.getByLabel("Problem note", { exact: true }).inputValue(),
        noteText,
      );
      await restored.close();
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(deviceName + " passed");
  }
  if (!before) {
    const profile = await mkdtemp(join(tmpdir(), "batch16-draft-"));
    const launch = () =>
      chromium.launchPersistentContext(profile, { channel: "chrome" });
    let persistent = await launch();
    try {
      const first = await persistent.newPage();
      await first.goto(base + "/#dsa");
      await login(first);
      await first.getByLabel("Search problems").fill(fixtureId);
      await first.locator(".table-problem-row .table-note-btn").first().click();
      await persistent.setOffline(true);
      await first
        .getByLabel("Problem note", { exact: true })
        .fill("Recovered after a browser restart");
      await first
        .getByText("Offline · draft retained", { exact: true })
        .waitFor();
      await persistent.close();
      persistent = await launch();
      const reopened = await persistent.newPage();
      await reopened.goto(base);
      const note = reopened.getByLabel("Problem note", { exact: true });
      await note.or(reopened.getByLabel("Username")).waitFor();
      if (await reopened.getByLabel("Username").isVisible())
        await login(reopened);
      assert.equal(
        await note.inputValue(),
        "Recovered after a browser restart",
      );
      await saved(reopened);
      console.log(
        "Closed and restarted Chrome with a pending offline note; recovered and saved to the same occurrence.",
      );
    } finally {
      await persistent.close();
      await rm(profile, { recursive: true, force: true });
    }
  }
} finally {
  await browser.close();
  for (const child of children) child.disconnect();
  await client?.close();
}
