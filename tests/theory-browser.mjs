import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  configFile: "scripts/theory-vite.mjs",
  ...(process.env.THEORY_BASELINE_DIR
    ? { build: { outDir: process.env.THEORY_BASELINE_DIR } }
    : {}),
  preview: { host: "127.0.0.1", port: 0 },
});
const base = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const captures = process.env.THEORY_SCREENSHOTS;
  if (captures) await mkdir(captures, { recursive: true });
  const errors = [];
  async function inspect(page, name) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await page.evaluate(async () =>
        (await window.axe.run()).violations.map(({ id, nodes }) => [
          id,
          nodes.map((n) => n.target),
        ]),
      );
      assert.deepEqual(violations, []);
    }
    if (captures && name)
      await page.screenshot({
        path: captures + "/" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  }
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1360, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    const p = await context.newPage();
    p.setDefaultTimeout(5500);
    p.on("pageerror", (error) => errors.push(error.message));
    const requests = [];
    p.on("request", (req) => {
      if (req.url().startsWith("http"))
        requests.push([req.method(), req.url()]);
    });
    const button = (name) => p.getByRole("button", { name, exact: true });
    await p.goto(base);
    await p.getByRole("heading", { name: "The Last Ticket" }).waitFor();
    await inspect(p, mobile ? undefined : "departure-desktop");
    await p.getByRole("button", { name: /Trace the requests/ }).focus();
    await p.keyboard.press("Enter");
    assert.equal(
      await p.locator("h2").evaluate((el) => el === document.activeElement),
      true,
    );
    await button("Play").click();
    await button("Pause").click();
    await button("Read 1").click();
    await button("Play").click();
    await p.getByRole("radio", { name: "Both callers" }).waitFor();
    assert.equal(await button("Play").count(), 1);
    await p
      .getByRole("radio", { name: mobile ? "One caller" : "Both callers" })
      .check();
    await button("Check prediction").click();
    await p
      .getByText(mobile ? /Prediction differed/ : /Prediction matched/)
      .waitFor();
    await button("Write 2").click();
    assert.equal(await p.getByText("Confirmed", { exact: true }).count(), 2);
    await p.reload();
    await p
      .getByRole("heading", { name: "Two confirmations for one seat" })
      .waitFor();
    await p.getByRole("button", { name: /Try the atomic claim/ }).click();
    await p.getByLabel("First request in this trace").selectOption("B");
    await button("Write 2").click();
    await p.getByText("Owner B", { exact: true }).waitFor();
    assert.equal(await p.getByText("Confirmed", { exact: true }).count(), 1);
    assert.equal(await p.getByText("Sold out", { exact: true }).count(), 1);
    await p.getByLabel("Hinglish explanation").check();
    await p.locator("[lang=hi-Latn]").waitFor();
    await inspect(p, mobile ? "repair-mobile" : "repair-desktop");
    await context.setOffline(true);
    await button("Replay").click();
    await p.getByRole("heading", { name: "One seat available" }).waitFor();
    await p
      .getByRole("navigation")
      .getByRole("button", { name: /Field card/ })
      .click();
    await p.getByText("Model assumptions and limits").click();
    await p.getByText(/SQLite, two connections/).waitFor();
    await p.getByRole("button", { name: /Try independent recall/ }).click();
    const draft = "Apply the availability predicate in the write.";
    await p.getByRole("textbox").fill(draft);
    await context.setOffline(false);
    await p.reload();
    assert.equal(await p.getByRole("textbox").inputValue(), draft);
    await button("Compare with the rubric").click();
    await p.getByText(/A rollback leaves the invitation/).waitFor();
    await inspect(p);
    assert.ok(
      requests.every(
        ([method, url]) =>
          method === "GET" &&
          new URL(url).origin === base &&
          !url.includes("/api/"),
      ),
    );
    await context.close();
  }
  const blocked = await browser.newContext();
  await blocked.addInitScript(() => {
    for (const method of ["getItem", "setItem"])
      Storage.prototype[method] = () => {
        throw new Error("Storage unavailable");
      };
  });
  const unavailable = await blocked.newPage();
  await unavailable.goto(base);
  await unavailable
    .getByText("Position available only while this page is open")
    .waitFor();
  await unavailable
    .getByRole("navigation")
    .getByRole("button", { name: /Recall/ })
    .click();
  await unavailable.getByRole("textbox").fill("Still editable");
  await unavailable
    .getByText("Tab storage is unavailable. Keep a copy of your answer.")
    .waitFor();
  await blocked.close();
  assert.deepEqual(errors, []);
  const timings = [];
  for (let i = 0; i < 5; i++) {
    const ctx = await browser.newContext({
      viewport: { width: 1360, height: 900 },
    });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 50,
      downloadThroughput: 256 * 1024,
      uploadThroughput: 256 * 1024,
    });
    await p.goto(base);
    const stats = await p.evaluate(async () => {
      const paint = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(performance.now())),
          ),
        );
      const ready = await paint();
      const start = performance.now();
      document.querySelector(".intro button").click();
      const scene = (await paint()) - start;
      const stepStart = performance.now();
      document.querySelector(".transport button:nth-child(2)").click();
      const step = (await paint()) - stepStart;
      const intervals = [];
      let prior;
      await new Promise((resolve) => {
        function sample(t) {
          if (prior !== undefined) intervals.push(t - prior);
          prior = t;
          if (intervals.length < 45) requestAnimationFrame(sample);
          else resolve();
        }
        requestAnimationFrame(sample);
      });
      return {
        ready,
        scene,
        step,
        frameP95: intervals.sort((a, b) => a - b)[42],
      };
    });
    timings.push(stats);
    await ctx.close();
  }
  const medians = Object.fromEntries(
    Object.keys(timings[0]).map((key) => [
      key,
      Number(
        timings
          .map((row) => row[key])
          .sort((a, b) => a - b)[2]
          .toFixed(1),
      ),
    ]),
  );
  console.log(
    "Desktop and mobile workflows passed. Five-run medians in ms",
    medians,
  );
} finally {
  await browser?.close();
  await server.close();
}
