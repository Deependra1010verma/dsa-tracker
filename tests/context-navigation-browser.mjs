import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { destination } from "./fixtures/context-navigation.mjs";

const username = "navigation-fixture", password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", LOGIN_USERNAME: username, LOGIN_PASSWORD: password,
  MONGODB_URI: "", PREVIEW_MONGODB_URI: "", VERCEL: "", VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DOTENV_CONFIG_PATH: "/dev/null",
  USERNAME: "", PASSWORD: "", DSA_DEMO: "",
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const sizes = [
  ["desktop", 1366, 900, "light"],
  ["tablet", 820, 1024, "light"],
  ["mobile", 390, 844, "dark"],
];
const before = process.argv.includes("--before");
const shots = process.env.DSA_NAV_SCREENSHOTS;
const button = (page, name) => page.getByRole("button", { name, exact: true });
const ready = (page, selector) => page.locator(selector).first().waitFor();
async function screenshot(page, name) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.screenshot({ path: shots + "/" + name + ".png", animations: "disabled" });
}
async function accessibility(page, scope) {
  if (!process.env.DSA_AXE_PATH) return;
  await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
  assert.deepEqual(await page.evaluate(async selector =>
    (await window.axe.run(selector)).violations.map(issue => [issue.id, issue.nodes.map(node => node.target)]),
  scope), []);
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const [view, width, height, colorScheme] of sizes) {
    const page = await browser.newPage({
      viewport: { width, height }, colorScheme, reducedMotion: "reduce",
      hasTouch: width < 1181, isMobile: width === 390,
    });
    page.setDefaultTimeout(12_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base + "/#home");
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.locator(".auth-form button").click();
    await ready(page, ".home-feature");
    // Compare the warm visible Today-to-Problems action, including menu opening
    // if the baseline control requires it. Browser interaction time is included.
    const times = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      await page.evaluate(() => { location.hash = "#home"; });
      await ready(page, ".home-feature");
      const start = performance.now();
      if (before && width < 1181) await button(page, "Open menu").click();
      await (before
        ? page.getByRole("button", { name: /DSA Intelligence Study overview/ })
        : button(page, "DSA")).click();
      await page.getByLabel("Search problems").waitFor();
      times.push(performance.now() - start);
    }
    console.log(view, "Today to Problems ms", times.map(Math.round),
      "warm median", Math.round(times.slice(1).sort((a, b) => a - b)[2]));
    if (before) {
      await page.evaluate(() => { location.hash = "#home"; });
      await ready(page, ".home-feature");
      if (width < 1181) {
        await button(page, "Open menu").click();
        await page.waitForFunction(() => document.querySelector(".sidebar").getBoundingClientRect().left >= 0);
      }
      await screenshot(page, "before-" + view);
      await page.close();
      continue;
    }

    const rail = page.getByRole("navigation", { name: "Workspaces", exact: true });
    const drawer = page.getByRole("dialog", { name: "Workspace navigation" });
    if (width >= 1181) {
      await page.getByRole("navigation", { name: "DSA destinations" }).waitFor();
      assert.equal(await rail.getByRole("button", { name: "DSA", exact: true }).getAttribute("aria-current"), "true");
      assert.equal(await page.locator("#context-sidebar").evaluate(el => el.scrollHeight <= el.clientHeight), true);
      await accessibility(page, ".context-rail");
      await accessibility(page, ".context-sidebar");
      await screenshot(page, "after-" + view);
      const widthBefore = await page.locator("#workspace-content").evaluate(el => el.clientWidth);
      await button(page, "Hide sidebar").press("Enter");
      await page.reload();
      await button(page, "Show sidebar").waitFor();
      assert.ok(await page.locator("#workspace-content").evaluate(el => el.clientWidth) > widthBefore + 150);
      await screenshot(page, "after-desktop-collapsed");
      await button(page, "Show sidebar").press("Enter");
    } else {
      assert.equal(await rail.isVisible(), false);
      await screenshot(page, "after-" + view + "-closed");
      const trigger = button(page, "Open menu");
      await trigger.press("Enter");
      await drawer.waitFor();
      await accessibility(page, ".context-sidebar");
      await screenshot(page, "after-" + view);
      await page.keyboard.press("Shift+Tab");
      assert.equal(await drawer.evaluate(el => el.contains(document.activeElement)), true);
      await page.keyboard.press("Escape");
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
      await trigger.click();
      await page.setViewportSize({ width: 1366, height });
      await drawer.waitFor({ state: "hidden" });
      await page.setViewportSize({ width, height });
    }

    const set = [
      ["DSA", "DSA overview", "#dsa", ".dsa-insights"],
      ["DSA", "Pattern Intelligence", "#dsa/patterns", ".dsa-insights"],
      ["DSA", "Mistake Intelligence", "#dsa/mistakes", ".pilot-overview"],
      ["DSA", "Mixed practice & transfer", "#dsa/mixed", ".mixed-practice"],
      ["DSA", /^Revision/, "#dsa/revision", ".revisit-tab-btn"],
      ["DSA", "Bookmarks", "#dsa/bookmarks", ".library-table"],
      ["DSA", "Collections & targets", "#dsa/collections", ".personal-practice[open]"],
      ["Learn", "Learn", "#learn", ".course-library"],
      ["Theory", "Curriculum", "#theory/curriculum", ".curriculum-browser"],
      ["Theory", "Knowledge map", "#knowledge", ".kmap"],
      ["Theory", "Java Collections", "#learn/collections", "[aria-label='Java lesson sections']"],
      ["Theory", "Core Java", "#learn/java", "[aria-label='Java lesson sections']"],
      ["Practice", "Interview Lab", "#career/interviews", ".career-hub"],
      ["Practice", "Company Assessment Lab", "#engineering?path=investigation", ".el-grid"],
      ["Practice", "Assessment sessions", "#career/assessments", ".career-hub"],
      ["Practice", "Engineering Lab", "#engineering", ".el-grid"],
      ["Career", "Project Studio", "#career/projects", ".ps"],
      ["Career", "Career Center", "#career/mission/review", ".career-hub"],
      ["Today", "Study planner", "#career/planner", ".career-hub"],
      ["Today", "Study notes", "#notes", ".content"],
      ["Today", "Activity", "#activity", ".revisit-tab-btn"],
    ];
    for (const [workspace, label, hash, selector] of set) {
      await destination(page, workspace, label);
      await page.waitForURL("**/" + hash);
      await ready(page, selector);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), hash);
    }
    await page.goBack();
    await page.waitForURL("**/#notes");
    await page.goForward();
    await page.waitForURL("**/#activity");
    await page.keyboard.press("Control+k");
    const search = page.getByRole("searchbox", { name: "Search learning material" });
    await search.fill("Assessment sessions");
    await search.press("Enter");
    await page.waitForURL("**/#career/assessments");
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page.goto(base + "/#career/interviews/practice/java:types");
    await ready(page, ".career-hub");
    assert.equal(await page.evaluate(() => location.hash), "#career/interviews/practice/java:types");
    await button(page, "Open Study Tutor").click();
    await ready(page, ".tutor-next");
    await page.getByLabel("Session context").selectOption("backend");
    await ready(page, ".tutor-next");
    await page.reload();
    await ready(page, ".tutor-next");
    await page.getByLabel("Workspace actions").click();
    await button(page, "Pin this destination").click();
    await page.reload();
    await ready(page, ".tutor-next");
    if (width < 1181) await button(page, "Open menu").click();
    await page.getByRole("navigation", { name: "Pinned destinations" }).getByRole("button", { name: "Study Tutor", exact: true }).waitFor();
    if (width < 1181) await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    console.log(view, "passed", browser.version());
    await page.close();
  }
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
