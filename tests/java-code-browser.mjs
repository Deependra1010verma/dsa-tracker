import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  DSA_RESTORE_EMPTY: process.send && process.argv[2] === "restore-fixture" ? "1" : "",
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
  MONGODB_URI: port
    ? "mongodb://127.0.0.1:" + port + "/batch49k_" + randomUUID().replaceAll("-", "")
    : "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser",
  LOGIN_PASSWORD: password,
});
import { fork, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
const secret = () => randomBytes(32).toString("hex");
process.env.CAREER_WORKER_TOKEN = secret();
process.env.CAREER_RECEIPT_KEY = secret();
assert.ok(port && process.env.CAREER_IMAGE);
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";

let browser;
const errors = [];

const buttons = (p, name) => p.getByRole("button", { name, exact: true });
async function open(width, hash) {
  const p = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 960 },
    isMobile: width === 390,
    hasTouch: width === 390,
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 500) console.log(r.status(), new URL(r.url()).pathname);
  });
  await p.goto(base + hash);
  await p.getByLabel("Username").fill("journey-browser");
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  return p;
}
assert.ok(port);
import { spec } from "../dist/api/execution/java.js";
import { corePilots as pilots } from "../dist/api/execution/contract.js";
if (process.send && process.argv[2] === "restore-fixture") {
  process.send({ base, password });
  process.once("disconnect", () =>
    server.close(async () => {
      await (await import("mongoose")).default.disconnect();
    }),
  );
} else if (process.argv.includes("--objectives")) {
  try {
    browser = await chromium.launch({ channel: "chrome" });
    const { visibleItems } = await import("../dist/api/learning/practiceCatalog.js");
    const ids = new Set(
      visibleItems
        .filter((x) => x.kind === "coding" && /^(java|oop):/.test(x.topic))
        .map((x) => x.id),
    );
    const topics = new Set();
    const page = await open(1366, "#home");
    await page.locator(".home-feature").waitFor();
    for (const [, topic, key, name] of pilots) {
      if (!ids.has(key)) continue;
      topics.add(topic);
      const hash = "#learn/topic/" + topic + "/interview";
      await page.goto(base + hash);
      await buttons(page, "Code in Java · " + name).click();
      const dialog = page.locator(".java-work");
      await dialog.locator(".cm-content").waitFor();
      assert.equal(await dialog.locator("h2").innerText(), name);
      await dialog.getByText(/Execution unavailable/).waitFor();
      assert.ok(await buttons(page, "Submit").isDisabled());
      if (topic === "java:types") {
        await dialog.locator(".cm-content").click();
        await page.keyboard.insertText("// Draft with no worker\n");
        await dialog.getByText("Saved", { exact: true }).waitFor();
        const saved = await (await page.request.get(base + "api/code/window")).json();
        assert.ok(saved.source.files["Main.java"].includes("Draft with no worker"));
      }
      await buttons(page, "Return to lesson").click();
      assert.ok(page.url().endsWith(hash));
      ids.delete(key);
    }
    assert.equal(ids.size, 0);
    assert.equal(topics.size, 49);
    assert.deepEqual(errors, []);
    console.log("All 49 objectives and 51 Java coding launch/return paths passed without a worker");
  } finally {
    await browser?.close();
    await new Promise((r) => server.close(r));
    await (await import("mongoose")).default.disconnect();
  }
} else {
  const worker = spawn(process.execPath, ["dist/api/execution/worker.js"], {
    env: {
      HOME: process.env.HOME,
      PATH: process.env.PATH,
      CAREER_IMAGE: process.env.CAREER_IMAGE,
      CAREER_WORKER_TOKEN: process.env.CAREER_WORKER_TOKEN,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  let page;
  try {
    await Promise.race([
      once(worker.stdout, "data"),
      once(worker, "exit").then(() => {
        throw Error("worker failed");
      }),
    ]);
    browser = await chromium.launch({ channel: "chrome" });
    const endpoint = base + "api/code/";
    const api = async (p, id) => (await p.request.get(endpoint + id)).json();
    const post = (p, id, data) => p.request.post(endpoint + id, { data });
    const wait = async (p, id, op) => {
      for (let i = 0; i < 160; i++) {
        const v = await api(p, id);
        if (v.history.some((a) => a.op === op)) return v;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      throw Error("No result " + id);
    };
    if (process.argv.includes("--design-ui")) {
      const { journey } = await import("./design-code-browser.mjs");
      await journey({ open, buttons, base, api });
      assert.deepEqual(errors, []);
    } else if (process.argv.includes("--design-contracts")) {
      const p = await open(1366, "#home");
      await p.locator(".home-feature").waitFor();
      const { verifyDesign } = await import("./design-contracts.mjs");
      await verifyDesign({ p, api, post, wait, endpoint, base });
    } else {
      const d = await open(1366, "#learn/topic/java:types/interview");
      const m = await open(390, "#learn/topic/java:strings/interview");
      for (const [id, p, width] of [
        ["window", d, "desktop"],
        ["unicode", m, "mobile"],
      ]) {
        page = p;
        p.setDefaultTimeout(20000);
        const link = p.getByRole("button", { name: /Code in Java/ }).first();
        await link.waitFor();
        assert.equal(
          await p.evaluate(
            () =>
              performance.getEntriesByType("resource").filter((x) => x.name.includes("/Lab-"))
                .length,
          ),
          0,
        );
        if (width === "mobile")
          await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
        const start = Date.now();
        await link.click();
        const dialog = p.locator(".java-work");
        await dialog.locator(".cm-content").waitFor();
        console.log(width, "open ms", Date.now() - start);
        const shot = async (name) => {
          assert.ok(await dialog.evaluate((x) => x.scrollWidth <= x.clientWidth + 1));
          await p.screenshot({ path: "docs/images/batch-49k2/" + width + "-" + name + ".png" });
        };
        await buttons(p, "Submit").click();
        await dialog.locator("summary").filter({ hasText: "Wrong answer" }).first().waitFor();
        await shot("failure");
        const code = dialog.locator(".cm-content");
        await code.click();
        await p.keyboard.press("ControlOrMeta+a");
        await p.keyboard.insertText(spec(id).reference["Main.java"]);
        await p.keyboard.press("Control+Enter");
        await dialog.locator("summary").filter({ hasText: "Sample passed" }).first().waitFor();
        await buttons(p, "Submit").click();
        await dialog
          .locator("summary")
          .filter({ hasText: "Protected tests passed" })
          .first()
          .waitFor();
        await shot("accepted");
        await dialog.getByText(/Submission history/).click();
        await dialog
          .locator("details details summary")
          .filter({ hasText: "Wrong answer" })
          .first()
          .click();
        await buttons(p, "Restore this version").click();
        await dialog.getByText("Files", { exact: true }).click();
        await buttons(p, "Undo replacement").click();
        await buttons(p, "Return to lesson").click();
        assert.ok(p.url().endsWith("/interview"));
        const v = await api(p, id);
        assert.equal(v.history[0].result.status, "accepted");
        console.log(
          id,
          v.history.map((a) => a.result.status),
          v.history[0].result.ms,
        );
      }
      page = d;
      const tablet = await open(820, "#learn/topic/java:types/interview");
      await tablet
        .getByRole("button", { name: /Code in Java/ })
        .first()
        .click();
      await tablet.locator(".cm-content").waitFor();
      await tablet.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      console.log(
        "axe",
        await tablet.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((x) => [x.id, x.nodes[0].target]),
        ),
      );
      assert.deepEqual(
        await tablet.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((x) => x.id),
        ),
        [],
      );
      await tablet.screenshot({ path: "docs/images/batch-49k2/tablet.png" });
      await tablet.context().setOffline(true);
      await tablet.locator(".cm-content").click();
      await tablet.keyboard.insertText("// offline draft\n");
      await tablet.getByText("Offline · local draft").waitFor();
      const previous = await api(m, "window");
      assert.equal(
        (
          await post(m, "window", {
            action: "save",
            op: randomUUID(),
            expected: previous.version,
            source: { ...previous.source, input: "1 2 3" },
          })
        ).status(),
        200,
      );
      await tablet.context().setOffline(false);
      await tablet.getByText(/Another saved version/).waitFor();
      await buttons(tablet, "Use saved copy").click();
      await buttons(tablet, "Return to lesson").click();
      const cold = await api(m, "window");
      assert.equal(cold.history[0].result.status, "accepted");
      const edit = async (id, source, expected) =>
        post(d, id, { op: randomUUID(), action: "save", source, expected });
      const run = async (id, source, expected, mode = "submit") => {
        const data = { op: randomUUID(), action: "start", source, expected, mode, assisted: false };
        const start = await post(d, id, data);
        assert.equal(start.status(), 202, id + " " + (await start.text()));
        assert.ok((await post(d, id, data)).ok());
        const result = await wait(d, id, data.op);
        assert.equal(result.history.filter((a) => a.op === data.op).length, 1);
        return result;
      };
      for (const [id] of pilots.slice(2)) {
        if (id === "recall") {
          assert.equal((await d.request.get(endpoint + id)).status(), 403);
          // Advance a disposable account's signed prerequisite only. The runtime still grades the new submission.
          const { draftScope } = await import("../dist/api/auth.js");
          const { books, pack, sign } = await import("../dist/api/execution/records.js");
          const { loadHub, commitHub } = await import("../dist/api/learning/hubStore.js");
          const hub = await loadHub(false),
            rows = books(hub.code);
          const t = rows.find((x) => x.id === "transfer");
          const first = {
            ...t.history[0],
            op: randomUUID(),
            at: new Date(Date.now() - 8 * 86400000).toISOString(),
          };
          assert.equal(first.assisted, false);
          first.signature = sign(draftScope, "transfer", first);
          t.history.push(first);
          assert.ok(
            await commitHub(false, hub.version, {
              ...hub,
              version: randomUUID(),
              code: rows.map(pack),
            }),
          );
        }
        const original = await api(d, id);
        assert.ok(!original.reference && !original.checks);
        const saved = await edit(id, original.starter, null);
        assert.equal(saved.status(), 200);
        const bad = await run(id, original.starter, (await saved.json()).version);
        assert.ok(["wrong", "runtime"].includes(bad.history[0].result.status));
        const source = { ...original.starter, files: spec(id).reference };
        if (id === "transfer")
          source.files = {
            "Main.java":
              "class Main {static long settle(int[] v){long n=0;for(int x:v)if((n+=x)<0)throw new IllegalArgumentException();return n;}}",
          };
        if (id === "recall")
          source.files = {
            "Main.java":
              "class Main {static long reserve(int[] v){long n=0,need=0;for(int x:v){n+=x;need=Math.max(need,-n);}return need;}}",
          };
        const savedGood = await edit(id, source, bad.version);
        assert.equal(savedGood.status(), 200, id + " save " + (await savedGood.text()));
        const good = await run(id, source, (await savedGood.json()).version);
        assert.equal(good.history[0].result.status, "accepted");
        console.log(id, bad.history[0].result.status, "→ accepted", good.history[0].result.ms);
      }
      await tablet
        .getByRole("button", { name: /Code in Java/ })
        .first()
        .click();
      await buttons(tablet, "Try independent reconciliation").click();
      await buttons(tablet, "Start delayed revision").click();
      await tablet
        .locator(".java-work summary")
        .filter({ hasText: "Protected tests passed" })
        .first()
        .waitFor();
      await tablet.screenshot({ path: "docs/images/batch-49k2/reassessment.png" });
      await buttons(tablet, "Return to lesson").click();
      assert.ok(tablet.url().endsWith("/interview"));
      const hint = await post(d, "window", {
        op: randomUUID(),
        action: "hint",
        expected: cold.version,
      });
      assert.equal(hint.status(), 200);
      assert.equal((await edit("window", cold.source, cold.version)).status(), 409);
      const assisted = await run("window", cold.source, (await hint.json()).version);
      assert.equal(assisted.history[0].assisted, true);
      const custom = await run("window", cold.source, assisted.version, "custom");
      assert.equal(custom.history[0].result.stdout.trim(), "6");
      const tricky = {
        files: { "Main.java": "class Main { static long total(int[] a){return 10;} }" },
        input: "",
      };
      const snapshot = await edit("window", tricky, custom.version);
      const tested = await run("window", tricky, (await snapshot.json()).version);
      assert.equal(tested.history[0].result.status, "wrong");
      assert.equal(tested.history[0].result.stdout, undefined);
      assert.equal(tested.history[0].result.stderr, undefined);
      assert.ok(!JSON.stringify(tested).includes("2147483647"));
      const restoredSource = await edit("window", cold.source, tested.version);
      const version = (await restoredSource.json()).version;
      const op = randomUUID();
      assert.equal(
        (
          await post(d, "window", {
            op,
            action: "start",
            source: cold.source,
            expected: version,
            mode: "submit",
            assisted: false,
          })
        ).status(),
        202,
      );
      assert.ok((await post(d, "window", { op, action: "stop" })).ok());
      const stopped = await wait(d, "window", op);
      assert.equal(stopped.history[0].result.status, "cancelled");
      const review = await post(d, "window", {
        op: randomUUID(),
        action: "reference",
        expected: stopped.version,
      });
      assert.equal(review.status(), 200);
      assert.ok((await api(d, "window")).reference);
      const summary = await (await d.request.get(base + "api/practice")).json();
      assert.equal(summary.status[pilots[0][2]].count, 4);
      const sourceBook = await api(d, "window");
      const archived = sourceBook.history[0].op;
      assert.equal(
        (
          await post(d, "window", {
            op: randomUUID(),
            action: "archive",
            target: archived,
            expected: sourceBook.version,
          })
        ).status(),
        200,
      );
      assert.ok((await api(m, "window")).archive.includes(archived));
      const raw = await d.request.get(base + "api/backup");
      assert.equal(raw.status(), 200);
      const backup = await raw.json();
      assert.equal(
        (await d.request.post(base + "api/backup/preview", { data: { backup } })).status(),
        200,
      );
      const { decision } = await (await d.request.get(base + "api/career/home")).json();
      assert.equal(decision.implementations.filter((x) => x.independent).length, pilots.length);
      assert.ok(decision.implementations.find((x) => x.id === "transfer").transfer);
      assert.ok(decision.implementations.find((x) => x.id === "recall").retained);
      const replica = fork(new URL(import.meta.url), ["restore-fixture"]);
      try {
        const [other] = await once(replica, "message");
        const restored = await browser.newPage();
        await restored.goto(other.base + "#home");
        await restored.getByLabel("Username").fill("journey-browser");
        await restored.getByLabel("Password", { exact: true }).fill(other.password);
        await restored.locator(".auth-form button").click();
        await restored.locator(".home-feature").waitFor();
        const view = async () =>
          await (await restored.request.get(other.base + "api/code/window")).json();
        assert.equal((await view()).version, null);
        const preview = await restored.request.post(other.base + "api/backup/preview", {
          data: { backup },
        });
        const { token } = await preview.json();
        const applied = await restored.request.post(other.base + "api/backup/apply", {
          data: { backup, token },
        });
        assert.equal(applied.status(), 200, await applied.text());
        const imported = await view();
        assert.deepEqual(imported.source, cold.source);
        assert.equal(imported.history.length, 0);
        assert.deepEqual(imported.archive, [archived]);
        assert.equal((await restored.request.get(other.base + "api/code/recall")).status(), 403);
        assert.ok(imported.advice);
        console.log("Separate workspace restore recovered source without transferring credit");
      } finally {
        replica.disconnect();
      }
      assert.deepEqual(errors, []);
      console.log("Authenticated execution, retry, stale version, v5 and assisted results passed");
    }
  } catch (e) {
    if (page) console.log((await page.locator("body").innerText()).slice(-550));
    throw e;
  } finally {
    worker.kill();
    await browser?.close();
    await new Promise((r) => server.close(r));
    await (await import("mongoose")).default.disconnect();
  }
}
