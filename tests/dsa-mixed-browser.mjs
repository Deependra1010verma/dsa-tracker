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
const { cases, allCases } =
  await import("../dist/api/dsaChallenge/mixedFeedback.js");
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
      if (name && path) {
        const viewport = p.viewportSize();
        const height = Math.ceil((await root.boundingBox()).height) + 240;
        if (height > viewport.height)
          await p.setViewportSize({ ...viewport, height });
        await root.evaluate((e) =>
          e.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        await root.screenshot({
          path: path + "/" + name + "-" + width + ".png",
          animations: "disabled",
        });
        if (height > viewport.height) await p.setViewportSize(viewport);
      }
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
    assert.equal(await lab.locator("select,aside,input[type=radio]").count(), 0);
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
      await lab.getByRole("heading", {
        name: i === 0 ? /Revisit the approach/ : /Approach accepted/,
      }).waitFor();
      if (i === 0) {
        await check(".mixed-practice");
        await p.getByRole("button", { name: "Open Study Tutor" }).click();
        await p.getByLabel("Find an activity").selectOption("practice");
        await p
          .locator(".tutor-next h2")
          .getByText("Review your last prediction")
          .waitFor();
        await button("Open activity only").click();
        await p.waitForURL("**/#dsa/mixed?review=0");
        await button("Continue round").waitFor();
        await lab.getByRole("heading", { name: /Revisit the approach/ }).waitFor();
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
    await p.getByRole("button", { name: "Open Study Tutor" }).click();
    await p.waitForURL("**/#tutor");
    console.log(
      width,
      "map, neutral entry, draft, failure, all 9 checks, retry, delayed gate and review passed",
    );
    // Continue the old account without discarding the original nine answers.
    await p.goto(base + "/#dsa/mixed");
    await button("Open full rotation").click();
    await predict.waitFor();
    const mixedURL = base + "/api/dsa-evidence/mixed";
    const firstRotation = await (await p.request.get(mixedURL)).json();
    assert.equal(firstRotation.total, 69);
    assert.equal(firstRotation.completed, 9);
    assert.deepEqual(Object.keys(firstRotation).sort(), [
      "completed",
      "phase",
      "prompt",
      "revision",
      "stage",
      "total",
    ]);
    assert.equal(
      await lab.locator("aside,select,input[type=radio],.pattern-guide").count(),
      0,
    );
    assert.equal((await p.request.get(mixedURL + "?review=9")).status(), 404);
    await plan.fill("Commit the first plan before exposing the guided step.");
    await lab.getByLabel("Integer result").fill("0");
    await predict.click();
    await button("Get a hint · marks this check assisted").click();
    await lab.getByText(/Assisted check/).waitFor();
    await p.reload();
    await lab.getByText(/Assisted check/).waitFor();
    await lab.getByRole("radio").first().check();
    await button("Check approach").click();
    const reflect = lab.getByText("Reflect or retry after feedback");
    await reflect.click();
    await lab.getByLabel("Revised integer").fill("1");
    await lab
      .getByLabel("What changed?")
      .fill("I revised the trace after the comparison.");
    await button("Save uncertain").click();
    await lab.getByText(/Follow-up 1/).waitFor({ state: "attached" });
    await reflect.click();
    await lab.getByText(/Follow-up 1/).waitFor();
    await check(".mixed-practice");
    await lab.getByText(/Guided practice ·/).click();
    await lab.getByText("Trace the example").click();
    await button("Continue round").click();
    await predict.waitFor();
    let view = await (await p.request.get(mixedURL)).json();
    const post = async (action) => {
      const response = await p.request.post(mixedURL, {
        data: { revision: view.revision, operation: randomUUID(), action },
      });
      assert.equal(response.status(), 200);
      view = await response.json();
    };
    // Fast-forward submissions through the same authenticated HTTP routes.
    for (let i = 10; i < 69; i++) {
      if (view.stage === "waiting") {
        assert.equal(i, 49);
        await p.reload();
        await lab.getByText(/Next round opens/).waitFor();
        await check(".mixed-practice", "rotation");
        const record = memoryTheory.get("dsa.mixed@1");
        for (const e of record.mixed.entries) {
          for (const key of ["at", "checkedAt", "hintAt"])
            if (e[key])
              e[key] = new Date(
                Date.parse(e[key]) - 8 * 86400000,
              ).toISOString();
          for (const a of e.after ?? [])
            a.at = new Date(Date.parse(a.at) - 8 * 86400000).toISOString();
        }
        await p.goto(base + "/#revision");
        await p
          .getByRole("link", { name: "Open delayed mixed practice" })
          .click();
        await predict.waitFor();
        view = await (await p.request.get(mixedURL)).json();
      }
      assert.equal(view.stage, "predict");
      const item = allCases.find((q) => q.prompt === view.prompt);
      await post({
        output: item.expected,
        reasoning: "Synthetic plan before choices",
        assisted: false,
        confident: false,
      });
      assert.equal(view.stage, "compare");
      assert.ok(!view.feedback);
      await post(item.valid[0]);
      assert.ok(view.feedback.result && view.feedback.approach);
      view = await (await p.request.get(mixedURL)).json();
    }
    assert.equal(view.stage, "finished");
    const preserved = await (
      await p.request.get(mixedURL + "?review=9")
    ).json();
    assert.ok(
      preserved.saved.hintAt && preserved.saved.after[0].confident === false,
    );
    await p.goto(base + "/#dsa");
    await map.click();
    const guides = p.locator(".dsa-map .pattern-guide");
    assert.equal(await guides.count(), 23);
    const guide = guides.filter({
      hasText: "Guided practice · Arrays and hashing",
    });
    await guide.locator("summary").first().click();
    await guide.getByText("Trace the example").click();
    await guide.getByRole("button").first().waitFor();
    await check(".dsa-map .pattern-guide[open]", "guided");
    await guide
      .getByRole("button")
      .nth(width === 390 ? 1 : 0)
      .click();
    await button("Quick log").waitFor();
    await p
      .context()
      .route(/^https:\/\/(www\.)?(leetcode.com|geeksforgeeks.org)\//, (r) =>
        r.fulfill({ status: 200, body: "Local external exercise fixture" }),
      );
    const [external] = await Promise.all([
      p.waitForEvent("popup"),
      p.locator(".problem-workspace").getByRole("button", { name: "Practice", exact: true }).click(),
    ]);
    await external.waitForLoadState();
    assert.match(external.url(), /\/problems\//);
    await external.close();
    await button("Quick log").click();
    await p.getByLabel("Outcome", { exact: true }).selectOption("Unsuccessful");
    await p.getByText("Add optional evidence").click();
    await p
      .getByLabel("External verdict (self-reported)")
      .selectOption("Wrong answer");
    await p.getByLabel("Attempt confidence").selectOption("Low");
    const saved = p.waitForResponse(
      (r) => r.url().endsWith("/attempts") && r.request().method() === "POST",
    );
    await button("Record outcome").click();
    const response = await saved;
    assert.equal(response.status(), 200);
    const receipt = (await response.json()).attempt;
    assert.equal(receipt.report.scope, "external");
    assert.equal(receipt.report.verdict, "Wrong answer");
    assert.equal(receipt.mistakeEdits, undefined);
    await p.getByText(/Attempt history \(/).click();
    await p
      .getByText("External verdict (self-reported) · Wrong answer")
      .waitFor();
    await p.locator(".attempt-mistakes > summary").waitFor();
    await check(".practice-strip[aria-label='Practice attempts']", "return");
    const status = p.waitForResponse(
      (r) =>
        r.request().method() === "PATCH" && r.url().includes("/api/problems/"),
    );
    await p
      .getByLabel("Problem status", { exact: true })
      .selectOption("revisit");
    const progressResponse = await status;
    assert.equal(progressResponse.status(), 200, "status after a saved quick log must use the confirmed revision");
    const savedProblem = (await progressResponse.json()).problem;
    assert.equal(savedProblem.status, "revisit");
    assert.ok(savedProblem.nextRevisionAt);
    const detail = await p.request.get(progressResponse.url());
    const persisted = (await detail.json()).problem;
    assert.equal(persisted.__v, savedProblem.__v);
    assert.equal(persisted.status, "revisit");
    assert.ok(persisted.attempts.some(attempt => attempt.id === receipt.id));
    await p.reload();
    await button("Quick log").waitFor();
    await p.getByText(/Attempt history \(/).click();
    await p
      .getByText("External verdict (self-reported) · Wrong answer")
      .waitFor();
    await button("Start attempt").click();
    await p.getByLabel("Lesson (optional)").fill("Recheck boundary");
    await button("Add external report").click();
    await p.getByText("Add optional evidence").click();
    await p
      .getByLabel("External verdict (self-reported)")
      .selectOption("Time limit");
    const pending = p.waitForResponse(
      (r) => r.url().endsWith("/attempts") && r.request().method() === "POST",
    );
    await button("Record outcome").click();
    const timed = (await (await pending).json()).attempt;
    assert.equal(timed.lesson, "Recheck boundary");
    assert.equal(timed.report.timing, undefined);
    assert.equal(timed.report.verdict, "Time limit");
    assert.ok(Date.parse(timed.finishedAt) > Date.parse(timed.startedAt));
    console.log(
      width,
      "expanded round, hint, reflection, 69 via UI + HTTP, delayed return, guide, external stub, manual verdict and schedule passed",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
