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
const endpoint = base + "/?episode=journey";
let browser;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const folder = process.env.THEORY_SCREENSHOTS;
  if (folder) await mkdir(folder, { recursive: true });
  for (const mobile of [false, true]) {
    const ctx = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1360, height: 900 },
      reducedMotion: mobile ? "reduce" : "no-preference",
      hasTouch: mobile,
      isMobile: mobile,
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(7000);
    const requests = [];
    const errors = [];
    p.on("request", (req) => requests.push(req.url()));
    p.on("pageerror", (error) => errors.push(error.message));
    const button = (name) => p.getByRole("button", { name, exact: true });
    const heading = (name) => p.getByRole("heading", { name, exact: true });
    async function check(name) {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.DSA_AXE_PATH) {
        await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
        assert.deepEqual(
          await p.evaluate(async () =>
            (await window.axe.run()).violations.map(({ id, nodes }) => [
              id,
              nodes.map((n) => n.target),
            ]),
          ),
          [],
        );
      }
      if (folder && name)
        await p.screenshot({
          path: folder + "/" + name + ".png",
          fullPage: true,
          animations: "disabled",
        });
    }
    await p.goto(base);
    await heading("The Last Ticket").waitFor();
    assert.ok(!requests.some((url) => /assets\/Journey-/.test(url)));
    await p.getByRole("link", { name: /The Journey of a Click/ }).click();
    assert.equal(p.url(), endpoint);
    await heading("You press Enter. A page appears.").waitFor();
    await check(mobile ? "opening-mobile" : "opening-desktop");
    await p.getByRole("button", { name: /Press Enter/ }).focus();
    await p.keyboard.press("Enter");
    await heading("Turn an address into a plan").waitFor();
    assert.ok(
      await heading("Turn an address into a plan").evaluate(
        (el) => el === document.activeElement,
      ),
    );
    await button("Play").click();
    await heading("Look for a usable address").waitFor();
    await button("Play").waitFor();
    assert.equal(
      await p.getByText(/The browser hands off name resolution/).count(),
      0,
    );
    await p
      .getByRole("radio", {
        name: "The recursive resolver queries the root when needed",
      })
      .check();
    await button("Check prediction").click();
    await p.getByText(/The browser hands off name resolution/).waitFor();
    await button("Step forward").click();
    await button("Step forward").click();
    await heading("Find who handles .com").waitFor();
    assert.equal(await p.locator("animateMotion").count(), mobile ? 0 : 2);
    await check(mobile ? undefined : "cold-root-desktop");
    await button("Back").click();
    await heading("Ask a resolver to find the answer").waitFor();
    await p.reload();
    await heading("Ask a resolver to find the answer").waitFor();
    await p.getByLabel("Scenario").selectOption("warm");
    await button("DNS").click();
    await p.getByRole("radio", { name: "The TCP handshake" }).check();
    await button("Check prediction").click();
    await p.getByText(/Prediction differed/).waitFor();
    await button("Step forward").click();
    await heading("Use the unexpired DNS answer").waitFor();
    await p.getByText("Cached A · 203.0.113.24", { exact: true }).waitFor();
    await check(mobile ? "cache-mobile" : undefined);
    await ctx.setOffline(true);
    await button("Connect").click();
    await heading("Open a reliable byte stream").waitFor();
    assert.equal(
      await p.getByText(/TCP orders bytes and retransmits losses/).count(),
      0,
    );
    await button("Step forward").click();
    await heading("Authenticate the site and protect the channel").waitFor();
    await check(mobile ? "tls-mobile" : "tls-desktop");
    await button("Render").click();
    await p.getByText("All systems operational", { exact: true }).waitFor();
    await button("Replay").click();
    await heading("Turn an address into a plan").waitFor();
    await p.getByLabel("Scenario").selectOption("missing");
    await button("DNS").click();
    await p
      .getByRole("radio", {
        name: "No, this request has no destination address",
      })
      .check();
    await button("Check prediction").click();
    await button("Stop").click();
    await heading("Stop at name resolution").waitFor();
    assert.equal(await button("HTTP").count(), 0);
    assert.equal(await button("Connect").count(), 0);
    await check(mobile ? "nxdomain-mobile" : undefined);
    await p.getByRole("button", { name: /Try independent recall/ }).click();
    const response = p.getByRole("textbox", {
      name: /Reconstruct the cold path/,
    });
    await response.fill("Synthetic recall");
    assert.equal(
      await p.getByText(/Inspect certificate deployment/).count(),
      0,
    );
    await ctx.setOffline(false);
    await p.reload();
    assert.equal(await response.inputValue(), "Synthetic recall");
    await button("Review reference answers").click();
    await p.getByText(/Inspect certificate deployment/).waitFor();
    await check();
    if (mobile) {
      await p.setViewportSize({ width: 320, height: 844 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.getByRole("link", { name: /The Last Ticket/ }).click();
    await heading("The Last Ticket").waitFor();
    assert.deepEqual(errors, []);
    assert.ok(
      requests.every(
        (value) => new URL(value).origin === base && !value.includes("/api/"),
      ),
    );
    await ctx.close();
  }

  const timings = [];
  for (let i = 0; i < 5; i++) {
    const ctx = await browser.newContext({
      viewport: { width: 1360, height: 900 },
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 50,
      downloadThroughput: 256 * 1024,
      uploadThroughput: 256 * 1024,
    });
    await page.goto(endpoint);
    timings.push(
      await page.evaluate(async () => {
        const paint = () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(performance.now())),
            ),
          );
        while (!document.querySelector(".network-opening button"))
          await paint();
        const ready = await paint();
        const now = performance.now();
        document.querySelector(".network-opening button").click();
        const scene = (await paint()) - now;
        const stepStart = performance.now();
        document.querySelector(".transport button:nth-child(2)").click();
        const step = (await paint()) - stepStart;
        return { ready, scene, step };
      }),
    );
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
    "Networking desktop and mobile passed. Five-run medians in ms",
    medians,
  );
} finally {
  await browser?.close();
  await server.close();
}
