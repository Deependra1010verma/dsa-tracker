// Run after npm run build. Each sample logs into the loopback test app.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const film = process.argv.includes("--film");
const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", DOTENV_CONFIG_PATH: "/dev/null", DSA_DEMO: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "",
  MONGODB_URI: "", PREVIEW_MONGODB_URI: "", SESSION_SECRET: "", JWT_SECRET: "",
  USERNAME: "", PASSWORD: "", LOGIN_USERNAME: "benchmark", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  console.log("Chrome", browser.version());
  for (const name of (await readdir("dist/web/assets")).sort()) {
    if (/^(index|Workspace|WorkspaceStudio|IndexEpisode|IndexFilm|tree|studio)-/.test(name)) {
      const bytes = await readFile("dist/web/assets/" + name);
      console.log(name, gzipSync(bytes, { level: 9 }).length, "gzip bytes");
    }
  }
  const samples = [];
  for (let run = 0; run < 5; run++) {
    const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    await session.send("Emulation.setCPUThrottlingRate", { rate: 2 });
    await session.send("Network.emulateNetworkConditions", {
      offline: false, latency: 50, downloadThroughput: 262144, uploadThroughput: 262144,
    });
    await page.goto(origin);
    await page.getByLabel("Username").fill("benchmark");
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.locator(".auth-form button").click();
    await page.getByLabel("Search problems").waitFor();

    // Measure the DOM action through two animation frames after its visible result.
    const measure = (button, selector, exactText) => button.evaluate(async (element, target) => {
      const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const start = performance.now();
      element.click();
      while (!Array.from(document.querySelectorAll(target.selector)).some(node =>
        !target.exactText || node.textContent === target.exactText)) {
        if (performance.now() - start > 10000) throw new Error("Missing " + target.selector);
        await paint();
      }
      await paint();
      return performance.now() - start;
    }, { selector, exactText });
    const button = name => page.getByRole("button", { name, exact: true });
    const catalog = await measure(button("Theory Studio Interactive episodes"), ".theory-card button");
    const index = film ? await measure(button("▶ Watch the episode"), ".film-play") : await measure(page.locator(".theory-card button").filter({ hasText: "Finding One in a Million" }), ".index-map .index-page");
    const firstPage = film ? await measure(button("Play film"), ".film-play", "Pause film") : await measure(button("Run query"), ".index-page[data-active=true]");
    const receipt = page.waitForResponse(r => r.request().method() === "PUT" && r.url().includes("/api/theory/"));
    const save = await measure(button("Save progress"), ".theory-save [role=status]", "Progress saved.");
    const reply = await receipt;
    assert.equal(reply.status(), 200);
    assert.deepEqual((await reply.json()).record.position, { scene: "table", scenario: "hit", frame: film ? "intro" : "T0" });
    const request = await page.evaluate(() => performance.getEntriesByType("resource")
      .filter(r => r.name.includes("/api/theory/")).at(-1).duration);
    samples.push({ catalog, index, firstPage, save, request });
    // Only the temporary test workspace is shared across contexts.
    await button("Reset bookmark").click();
    const reset = page.waitForResponse(r => r.request().method() === "PUT" && r.url().includes("/api/theory/"));
    await button("Confirm reset").click();
    assert.equal((await (await reset).json()).record.position, null);
    await context.close();
  }
  console.table(samples);
  console.log("Median ms", Object.fromEntries(Object.keys(samples[0]).map(key =>
    [key, samples.map(row => row[key]).sort((a, b) => a - b)[2].toFixed(1)])));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
