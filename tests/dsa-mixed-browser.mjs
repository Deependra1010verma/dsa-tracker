import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "dsa-evidence-browser",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
import { mkdir } from "node:fs/promises";
const { memoryTheory } = await import("../dist/api/theory/progress.js");
const { cases } = await import("../dist/api/dsaChallenge/mixedFeedback.js");
const browser = await chromium.launch({ channel: "chrome" });
const path = process.env.DSA_MIXED_SHOTS;
if (path) await mkdir(path, { recursive: true });
const errors = [];
try {
  for (const width of [1366, 390]) {
    memoryTheory.clear();
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => p.getByRole("button", { name, exact: true });
    async function check(selector, name) {
      const root = p.locator(selector);
      await root.waitFor();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + " overflow",
      );
      if (process.env.DSA_AXE_PATH) {
        if (!(await p.evaluate(() => !!window.axe)))
          await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
        const violations = await p.evaluate(
          async (s) =>
            (await window.axe.run(s)).violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target, n.failureSummary]),
            ]),
          selector,
        );
        assert.deepEqual(
          violations,
          [],
          name + " " + JSON.stringify(violations),
        );
      }
      if (name && path)
        await root.screenshot({
          path: path + "/" + name + "-" + width + ".png",
          animations: "disabled",
        });
    }
    await p.goto(base + "/#dsa");
    await p.getByLabel("Username").fill("dsa-evidence-browser");
    await p.getByLabel("Password", { exact: true }).fill(password);
    await p.locator(".auth-form button").click();
    const map = p.getByText("Pattern knowledge map", { exact: true });
    await map.click();
    async function family(name) {
      const tab = p.getByText("Browse " + name, { exact: true });
      await tab.click();
      const list = tab.locator("..");
      await list.locator(".family-placements button").first().waitFor();
      return { tab, list };
    }
    const mst = await family("minimum spanning trees");
    assert.equal(
      await mst.list.locator(".family-placements button").count(),
      5,
    );
    assert.doesNotMatch(
      await mst.list.innerText(),
      /Dijkstra|Bellman|Bus Routes/,
    );
    await mst.list.locator(".family-placements summary").first().click();
    await check(".dsa-map > li:has(> details[open])", "mst");
    await mst.tab.click();
    const paths = await family("shortest paths");
    while (await paths.list.getByText("Show more occurrences").isVisible())
      await paths.list.getByText("Show more occurrences").click();
    const bus = paths.list.getByRole("button", { name: /Bus Routes/ }).first();
    const dijkstra = paths.list.getByRole("button", { name: /Dijkstra/ });
    await bus.waitFor();
    await dijkstra.waitFor();
    await bus.locator("..").locator("summary").click();
    assert.match(await bus.locator("..").innerText(), /boarding/);
    await paths.tab.click();
    const graph = await family("graph traversal");
    while (await graph.list.getByText("Show more occurrences").isVisible())
      await graph.list.getByText("Show more occurrences").click();
    const ambiguous = graph.list.getByRole("button", {
      name: /Strongly Connected Components · set3/,
    });
    await ambiguous.locator("..").locator("summary").click();
    assert.match(
      await ambiguous.locator("..").innerText(),
      /Undirected bridges/,
    );
    await graph.tab.click();
    const unresolved = await family("unverified");
    await unresolved.list.locator(".family-placements summary").first().click();
    assert.match(await unresolved.list.innerText(), /No supported/);
    await unresolved.tab.click();
    await map.click();
    await button("Open mixed practice").click();
    await check(".mixed-practice", "start");
    const request = p.waitForResponse(
      (r) => r.url().endsWith("/mixed") && r.request().method() === "POST",
    );
    await button("Start mixed practice").press("Enter");
    const first = await (await request).json();
    assert.deepEqual(Object.keys(first).sort(), [
      "completed",
      "phase",
      "prompt",
      "revision",
      "stage",
    ]);
    const lab = p.locator(".mixed-practice");
    const route = "**/api/dsa-evidence/mixed";
    const predict = button("Save prediction");
    await predict.waitFor();
    assert.ok(p.url().endsWith("#dsa/mixed"));
    assert.equal(await p.locator("select,aside,input[type=radio]").count(), 0);
    assert.doesNotMatch(
      await lab.innerText(),
      /Minimum spanning trees|Subsequences|Prefix sums|Kruskal|Prim’s|tails array/i,
    );
    await check(".mixed-practice");
    const plan = lab.locator("textarea");
    await plan.fill("Private first reasoning");
    await p.reload();
    assert.equal(await plan.inputValue(), "Private first reasoning");
    await lab.getByLabel("Integer result").fill("0");
    await p.route(route, (r) => r.abort(), { times: 1 });
    await predict.click();
    await p.getByRole("alert").waitFor();
    assert.equal(await plan.inputValue(), "Private first reasoning");
    for (let i = 0; i < 9; i++) {
      if (i === 6) {
        await lab.getByText(/Next round opens/).waitFor();
        await check(".mixed-practice", "progress");
        // Synthetic clock shift on the isolated in-memory fixture only.
        const record = memoryTheory.get("dsa.mixed@1");
        for (const entry of record.mixed.entries)
          for (const key of ["at", "checkedAt"])
            entry[key] = new Date(
              Date.parse(entry[key]) - 8 * 86400000,
            ).toISOString();
        await button("Refresh availability").click();
        await predict.waitFor();
        await p.goto(base + "/#revision");
        await lab.waitFor({ state: "detached" });
        await p
          .getByRole("link", { name: "Open delayed mixed practice" })
          .click();
      }
      await predict.waitFor();
      const text = await lab.locator(".mixed-prompt").innerText();
      const q = cases.find((q) => q.prompt === text);
      assert.ok(q);
      if (i !== 0) {
        await plan.fill("A synthetic first answer");
        await lab.getByLabel("Integer result").fill(q.expected);
      }
      if (i === 2) await lab.getByRole("checkbox").last().check();
      await predict.press("Enter");
      await button("Check approach").waitFor();
      if (i === 0) {
        await p.reload();
        await lab.getByText(/Private first reasoning/).waitFor();
        assert.equal(await plan.count(), 0);
        await check(".mixed-practice");
      }
      const n =
        i === 0
          ? q.choices.findIndex((_, k) => !q.valid.includes(k))
          : q.valid.at(-1);
      await lab.getByRole("radio").nth(n).check();
      await button("Check approach").click();
      await button("Continue round").waitFor();
      assert.match(
        await lab.locator("h2").innerText(),
        i === 0 ? /Revisit the approach/ : /Approach accepted/,
      );
      if (i === 0) {
        await check(".mixed-practice");
        await lab.getByRole("link", { name: "Study Tutor" }).click();
        await p.getByLabel("Find an activity").selectOption("practice");
        await p.locator(".tutor-next h2").getByText("Review your last prediction").waitFor();
        await button("Open activity only").click();
        await p.waitForURL("**/#dsa/mixed?review=0");
        await button("Continue round").waitFor();
        assert.match(await lab.locator("h2").innerText(), /Revisit the approach/);
      }
      await button("Continue round").click();
    }
    await lab.getByText("All three rounds checked").waitFor();
    await p.reload();
    await lab.getByText("All three rounds checked").waitFor();
    await lab.getByText("Review saved cases").click();
    await button("Review case 1").click();
    await lab.getByText(/Saved first response/).click();
    await lab.getByText(/Private first reasoning/).waitFor();
    await lab.getByRole("link", { name: "Study Tutor" }).click();
    await p.waitForURL("**/#tutor");
    console.log(
      width,
      "map, neutral entry, draft, failure, all 9 checks, retry, delayed gate and review passed",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
