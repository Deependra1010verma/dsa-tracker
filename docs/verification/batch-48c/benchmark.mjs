// Extend the retained harness in memory so fixtures, timings and throttles stay identical.
import { readFile, writeFile, unlink } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const script = new URL("./run-" + randomUUID() + ".mjs", import.meta.url);
let source = await readFile(new URL("../batch-48a/benchmark.mjs", import.meta.url), "utf8");
function insert(before, code) {
  if (!source.includes(before)) throw new Error("Benchmark changed at " + before);
  source = source.replace(before, code + "\n" + before);
}
insert('  await journey("problem-restored-refresh"', `
  await journey("repeat-dsa", () => button("Back to list").click(), () => entry.waitFor());
  await journey("repeat-detail", () => entry.click(), () => ready(".problem-workspace"));`);
insert('  await journey("java-objective-first"', `
  if (profile.id === "desktop" && sample === 0) {
    const idle = await browser.newPage();
    await idle.context().addCookies(await context.cookies());
    await idle.clock.install();
    await idle.goto(base + "/#theory");
    await idle.locator(".theory-catalog").waitFor();
    await idle.waitForLoadState("networkidle");
    const paths = [];
    idle.on("request", req => {
      if (req.url().includes("/api/")) paths.push(new URL(req.url()).pathname);
    });
    await idle.clock.fastForward(31000);
    await idle.waitForLoadState("networkidle");
    artifacts.visibleTheory = paths.splice(0);
    await idle.evaluate(() => {
      Object.defineProperty(document,"hidden",{value:true});
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await idle.clock.fastForward(31000);
    await idle.waitForLoadState("networkidle");
    artifacts.hiddenTheory = paths;
    await idle.close();
  }`);
insert('  await journey("return-to-theory"', `
  await journey("repeat-workspace", () => goto("#dsa/problems"), () => ready(".library-table"));`);
insert('  await journey("signed-in-refresh"', `
  await journey("signed-in-cold", async () => {
    await cdp.send("Network.clearBrowserCache");
    await page.reload({waitUntil:"commit"});
  }, () => ready(".home-feature"), true);`);
source = source.replace("  await entry.waitFor();", `
  try { await entry.waitFor(); }
  catch (error) {
    console.error("DSA entry diagnostic", await page.evaluate(() => ({
      hash: location.hash, hidden: document.hidden,
      alerts: Array.from(document.querySelectorAll('[role="alert"]')).map(node => node.textContent.slice(0, 120)),
      loading: !!document.querySelector(".loading-state"),
      rows: document.querySelectorAll(".library-table tr").length,
    })), events, errors);
    throw error;
  }`);
if (process.argv.includes("--rows-only")) {
  // The original search-box readiness boundary precedes actual table data.
  insert('  await journey("signed-in-cold"', `
    await journey("first-rows", () => button("DSA").click(), () => ready(".library-table"));
    await journey("back-home", () => goto("#home"), () => ready(".home-feature"));
    await journey("repeat-rows", () => button("DSA").click(), () => ready(".library-table"));
    return { context, page, cdp };`);
  source = source.replace("artifacts.memoryCycles = await cycleMemory(session.page, session.cdp);", "artifacts.rowsOnly = true;");
}
if (process.argv.includes("--observe-home")) {
  source = source.replace('uri + (diagnostic ? "?monitorCommands=true" : "")', 'uri + "?monitorCommands=true"');
  insert('  await journey(profile.demo ?', `
    await page.evaluate(() => {
      document.querySelector(".auth-form").addEventListener("submit", () => {
        const start = performance.now();
        const observer = new MutationObserver(() => {
          if (!document.querySelector(".home-feature")) return;
          observer.disconnect();
          const commit = performance.now() - start;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            window.homeTiming = { commit, secondFrame: performance.now() - start };
          }));
        });
        observer.observe(document.body, { subtree: true, childList: true });
      }, { once: true });
    });`);
  insert('  if (profile.demo) return', `
    await page.waitForFunction(() => window.homeTiming);
    (artifacts.homeTiming ??= []).push({ sample, profile: profile.id, ...await page.evaluate(() => window.homeTiming) });
    return { context, page, cdp };`);
}
if (process.argv.includes("--today-only")) insert('  await journey("today-to-dsa"', `
  await goto("#theory/java/java:types");
  await page.getByLabel("Concept", {exact:true}).waitFor();
  await journey("return-to-today", () => goto("#home"), () => ready(".home-feature"));
  assert.deepEqual(errors, []);
  return { context, page, cdp };`);
await writeFile(script, source);
try {
  const child = spawn(process.execPath, [fileURLToPath(script), ...process.argv.slice(2)], { stdio: "inherit" });
  const [code] = await once(child, "exit");
  process.exitCode = code ?? 1;
} finally { await unlink(script); }
