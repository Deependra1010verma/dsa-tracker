// Exercise the built workspace with synthetic credentials and in-memory data.
// Measurements retain route categories and counts, with no learner payloads.
import "../../../tests/fixtures/test-environment.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

const output = process.argv[2];
const realClock = process.argv.includes("--real-clock");
const heapProfile = process.argv.includes("--heap-profile");
const snapshots = process.argv.includes("--heap-snapshots");
assert.ok(output, "Supply a JSON output path");
const username = "long-session-fixture", password = randomUUID();
Object.assign(process.env, { LOGIN_USERNAME: username, LOGIN_PASSWORD: password, MONGODB_URI: "" });
const { default: app } = await import("../../../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "chrome" });
const evidence = { chrome: browser.version(), clock: realClock ? "real" : "playwright", cycles: [], checkpoints: [], faultProbes: {} };
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  if (!realClock) await page.clock.install();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  if (heapProfile) {
    await cdp.send("HeapProfiler.enable");
    await cdp.send("HeapProfiler.startSampling", { samplingInterval: 32768 });
  }
  const button = name => page.getByRole("button", { name, exact: true });
  const route = hash => page.evaluate(value => { location.hash = value; }, hash);
  const ready = selector => page.locator(selector).first().waitFor();
  const search = page.getByLabel("Search problems");
  const ledger = [], pending = new Set(), errors = [];
  page.on("request", req => {
    const path = new URL(req.url()).pathname;
    if (!path.startsWith("/api/")) return;
    pending.add(req);
    ledger.push(path.replace(/[a-f0-9]{24}|[a-f0-9]{8}-[a-f0-9-]{27}/ig, ":id"));
  });
  for (const event of ["requestfinished", "requestfailed"]) page.on(event, req => pending.delete(req));
  page.on("pageerror", err => errors.push(err.name));
  const metric = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(row => [row.name, row.value]));
  async function checkpoint(cycle) {
    await page.waitForLoadState("networkidle");
    await cdp.send("HeapProfiler.collectGarbage");
    const m = await metric();
    evidence.checkpoints.push({ cycle, heapBytes: m.JSHeapUsedSize, nodes: m.Nodes, listeners: m.JSEventListeners,
      scriptMs: Math.round(m.ScriptDuration * 1000), layoutMs: Math.round(m.LayoutDuration * 1000),
      taskMs: Math.round(m.TaskDuration * 1000), pendingApi: pending.size, apiRequests: ledger.length });
    if (snapshots && [5, 45].includes(cycle)) {
      const chunks = [];
      const receive = ({ chunk }) => chunks.push(chunk);
      cdp.on("HeapProfiler.addHeapSnapshotChunk", receive);
      try {
        await cdp.send("HeapProfiler.takeHeapSnapshot");
        await writeFile(output + ".cycle-" + cycle + ".heapsnapshot", chunks.join(""));
      } finally {
        cdp.off("HeapProfiler.addHeapSnapshotChunk", receive);
      }
    }
    if (heapProfile && [5, 25, 45].includes(cycle)) {
      const allocated = new Map();
      const { profile } = await cdp.send("HeapProfiler.getSamplingProfile");
      function visit(node) {
        const frame = node.callFrame;
        if (node.selfSize) {
          const file = frame.url.split("/").at(-1)?.split("?")[0] || "(internal)";
          const label = [file, frame.functionName, frame.lineNumber + 1].join(":");
          allocated.set(label, (allocated.get(label) ?? 0) + node.selfSize);
        }
        node.children.forEach(visit);
      }
      visit(profile.head);
      (evidence.allocations ??= []).push({ cycle, top: [...allocated.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15) });
    }
  }
  async function openDsa() {
    await route("#dsa/problems");
    await search.waitFor();
    await search.fill("Koko Eating Bananas");
    await page.locator(".table-problem-row").filter({ hasText: "Koko Eating Bananas" }).first().waitFor();
  }
  await page.goto(origin + "/#home");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  await ready(".home-feature");
  await checkpoint(0);
  for (let cycle = 1; cycle <= 45; cycle++) {
    const started = performance.now();
    const reads = ledger.length;
    await openDsa();
    await page.getByTitle("Open Problem Workspace").first().click();
    await ready(".problem-workspace");
    await button("Back to list").click();
    await search.waitFor();
    if (cycle % 5 === 0) {
      await search.fill("");
      const topics = page.locator(".context-topics");
      if (!await topics.locator("details").evaluate(node => node.open)) await topics.locator("summary").click();
      const topic = topics.locator(".context-link").first();
      const name = await topic.locator("span").first().textContent();
      await topic.click();
      await page.locator(".section-note").filter({ hasText: name }).waitFor();
      await page.locator(".table-problem-row").first().waitFor();
    }
    await route(cycle % 3 === 0 ? "#theory/indexes/watch" : "#theory");
    await ready(cycle % 3 === 0 ? ".film-session" : ".theory-catalog");
    await route(cycle % 2 === 0 ? "#engineering?path=investigation" : "#career/assessments");
    if (cycle % 2 === 0) await ready(".el-grid");
    else await page.getByRole("heading", { name: "Build a rehearsal" }).waitFor();
    await route("#career/mission");
    await ready(".career-hub .cc");
    await route("#tutor");
    await ready(".tutor-next");
    if (cycle % 5 === 0) {
      const settings = page.getByLabel("Available time");
      await settings.selectOption(await settings.inputValue() === "45" ? "20" : "45");
      await ready(".tutor-next");
    }
    if (cycle === 10 || cycle === 30) {
      await openDsa();
      await page.locator(".table-problem-row").filter({ hasText: "Koko Eating Bananas" }).first().locator(".table-note-btn").click();
      const editor = page.getByLabel("Problem note", { exact: true });
      await editor.waitFor();
      const marker = "Synthetic offline study note " + cycle;
      await context.setOffline(true);
      await editor.fill(marker);
      await page.getByText("Offline · draft retained", { exact: true }).waitFor();
      await context.setOffline(false);
      await button("Save changes").click();
      await ready(".workspace-save-saved");
      assert.equal(await editor.inputValue(), marker);
      evidence.faultProbes["offlineNoteRecovered" + cycle] = true;
    }
    if (cycle === 15 || (!realClock && cycle === 35)) {
      await route("#theory");
      await ready(".theory-catalog");
      await page.waitForLoadState("networkidle");
      const from = ledger.length;
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: true, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      if (realClock) await delay(31_100);
      else await page.clock.fastForward(65_000);
      await page.waitForLoadState("networkidle");
      const hidden = ledger.slice(from);
      assert.deepEqual(hidden, []);
      await page.evaluate(() => {
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      evidence.faultProbes["hiddenRequests" + cycle] = hidden;
    }
    await route("#home");
    await ready(".home-feature");
    evidence.cycles.push({ cycle, ms: Math.round(performance.now() - started), apiRequests: ledger.length - reads });
    if (cycle % 5 === 0) await checkpoint(cycle);
    if (cycle % 5 === 0) await writeFile(output, JSON.stringify(evidence, null, 2) + "\n");
  }
  await delay(100);
  assert.deepEqual(errors, []);
  assert.equal(pending.size, 0);
  evidence.pageErrors = errors;
  evidence.finalPendingApi = pending.size;
  await writeFile(output, JSON.stringify(evidence, null, 2) + "\n");
  console.log("45 full study cycles completed");
} finally {
  await browser.close();
  const done = new Promise(resolve => server.close(resolve));
  server.closeAllConnections();
  await done;
}
