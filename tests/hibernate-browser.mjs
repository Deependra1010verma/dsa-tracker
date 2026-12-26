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
    ? "mongodb://127.0.0.1:" + port + "/batch49l_" + randomUUID().replaceAll("-", "")
    : "",
  DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser",
  LOGIN_PASSWORD: password,
});

import { randomBytes } from "node:crypto";
const secret = () => randomBytes(32).toString("hex");
process.env.CAREER_WORKER_TOKEN = secret();
process.env.CAREER_RECEIPT_KEY = secret();
assert.ok(port && process.env.CAREER_PG_IMAGE);
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";

import { fork } from "node:child_process";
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
const front = !!process.env.FRONT_TEST;
const spring = !!process.env.BOOT_TEST;
const { programs } = await import(
  front
    ? "../dist/api/browser/tasks.js"
    : spring
      ? "../dist/api/boot/cases.js"
      : "../dist/api/persistence/cases.js"
);
const { books, signals, pack, sign } = await import("../dist/api/execution/records.js");
const { loadHub, commitHub } = await import("../dist/api/learning/hubStore.js");
const { draftScope } = await import("../dist/api/auth.js");
const endpoint = base + "api/code/";
async function age(id) {
  const hub = await loadHub(false),
    rows = books(hub.code);
  for (const b of rows.filter((b) => id.includes(b.id)))
    for (const a of b.history) {
      a.at = new Date(Date.parse(a.at) - 8 * 86400000).toISOString();
      a.signature = sign(draftScope, b.id, a);
    }
  assert.ok(
    await commitHub(false, hub.version, {
      ...hub,
      version: randomUUID(),
      code: rows.map(pack),
    }),
  );
}
if (process.send && process.argv[2] === "restore-fixture") {
  process.send({ base, password });
  process.once("disconnect", () =>
    server.close(async () => {
      await (await import("mongoose")).default.disconnect();
    }),
  );
} else
  try {
    browser = await chromium.launch({ channel: "chrome" });
    const p = await open(1366, "#learn/topic/db:joins/sql-pg17-joins-1-write");
    await p.locator(".auth-form").waitFor({ state: "hidden" });
    async function view(id) {
      const r = await p.request.get(endpoint + id);
      assert.ok(r.ok(), id + " " + (await r.text()).slice(0, 130));
      return r.json();
    }
    async function post(id, data) {
      const r = await p.request.post(endpoint + id, {
        data: { op: randomUUID(), ...data },
        timeout: 50000,
      });
      assert.ok(r.ok(), id + " " + (await r.text()).slice(0, 130));
      return r.json();
    }
    async function execute(id, source, mode = "submit") {
      const v = await view(id);
      assert.ok(v.ready);
      const op = randomUUID(),
        start = Date.now();
      const { version } = await post(id, { action: "save", source, expected: v.version });
      await post(id, { op, action: "start", mode, source, assisted: false, expected: version });
      for (let i = 0; i < 350; i++) {
        await new Promise((r) => setTimeout(r, 250));
        const a = (await view(id)).history.find((x) => x.op === op);
        if (a) return { ...a.result, time: Date.now() - start };
      }
      throw Error("Timeout " + id);
    }
    if(front&&process.env.DESK_TEST){
      await (await import("./desk-browser.mjs")).journey({open,view,execute,post,buttons,p,endpoint,base})
    }else if(front&&process.env.DELIVERY_TEST){
      await (await import("./delivery-browser.mjs")).journey({open,view,execute,programs,p,endpoint,base,age})
    }else if (spring && process.env.BOOT_REPLAY) {
      const task = programs.get("web-spring-interview");
      const get = task.requests.findIndex((r) => r.method === "GET");
      assert.ok(get > 0);
      const result = await execute(
        "web-spring-interview",
        { files: task.reference, input: JSON.stringify({ ...task.requests[get], setup: get }) },
        "run",
      );
      console.log(
        "replay",
        result.status,
        result.stdout?.slice(0, 150),
        result.trace?.slice(0, 280),
      );
      assert.equal(result.status, "ran");
      assert.match(result.stdout, /HTTP 200/);
      assert.ok(result.stdout.includes('"id": "R"'));
      assert.ok(result.trace.includes("pending"));
    } else if (process.env.H_RECOVERY) {
      const id = front
          ? process.env.STACK_RECOVERY?"ui-receipts":"ui-forms"
          : process.env.CHECKOUT_TEST
            ? "web-checkout"
            : spring
              ? "web-mvc"
              : "orm-context",
        task = programs.get(id);
      const data = { ...task.starter, files: {...task.reference} };
      if(front&&process.env.STACK_RECOVERY){
        const {imports,entry,repo}=await import("../dist/api/boot/project.js")
        const {controller}=await import("../dist/api/browser/service.js")
        Object.assign(data.files,{
          "Api.java": controller(-1,0).replace("@Autowired JdbcTemplate db;","@Autowired JdbcTemplate db; @Autowired Entries entries;").replace(/return ResponseEntity.ok\(db.queryForMap\(.*;/,"var x=entries.findById(\"A\").orElseThrow(); return ResponseEntity.ok(Map.of(\"stock\",x.amount,\"revision\",x.revision));"),
          "Entries.java":repo(),"Entry.java":entry,
          "Migration.java":imports+"@Component class Migration { Migration(JdbcTemplate db){db.execute(\"create table delivery.reconciliation as select id from entries\");db.execute(\"alter table delivery.reconciliation add primary key(id)\");}}",
          "Runbook.md":"Verify a lost response by querying committed events."
        })
        const op=randomUUID()
        const version=(await post(id,{action:"save",source:data,expected:null})).version
        await post(id,{action:"start",expected:version,mode:"submit",source:data,assisted:false,op})
        await new Promise(resolve=>setTimeout(resolve,1100))
        await post(id,{action:"stop",op})
        for(let i=0;i<80&&(await view(id)).pending;i++)await new Promise(resolve=>setTimeout(resolve,250))
        const resume=await view(id)
        assert.deepEqual(resume.source,data)
        assert.equal(resume.history[0].result.status,"cancelled")
        console.log("cancelled and recovered",JSON.stringify(data).length)
      }
      assert.equal((await execute(id, data)).status, "accepted");
      const original = await view(id);
      const raw = await p.request.get(base + "api/backup");
      assert.equal(raw.status(), 200);
      const backup = await raw.json();
      const replica = fork(new URL(import.meta.url), ["restore-fixture"]);
      try {
        const [other] = await once(replica, "message");
        const page = await browser.newPage();
        await page.goto(other.base + "#home");
        await page.getByLabel("Username").fill("journey-browser");
        await page.getByLabel("Password", { exact: true }).fill(other.password);
        await page.locator(".auth-form button").click();
        await page.locator(".home-feature").waitFor();
        const restored = async () => (await page.request.get(other.base + "api/code/" + id)).json();
        assert.equal((await restored()).version, null);
        const preview = await page.request.post(other.base + "api/backup/preview", {
          data: { backup },
        });
        const { token } = await preview.json();
        const applied = await page.request.post(other.base + "api/backup/apply", {
          data: { token, backup },
        });
        assert.equal(applied.status(), 200, await applied.text());
        assert.deepEqual((await restored()).source, original.source);
        assert.equal((await restored()).history.length, 0);
        console.log("separate workspace restored files, foreign signature rejected");
      } finally {
        replica.disconnect();
        await once(replica, "exit");
      }
    } else if (process.env.H_UI) {
      await (
        await import(
          front
            ? process.env.FRONT_VARIANTS
              ? "./frontend-alternatives.mjs"
              : process.env.FRONT_ACCESS
                ? "./frontend-access.mjs"
                : process.env.BROWSER_LIFECYCLE
                  ? "./frontend-lifecycle.mjs"
                  : process.env.CONNECTED_CLIENT
                    ? "./connected-client.mjs"
                    : "./frontend-workspace.mjs"
            : process.env.CHECKOUT_TEST
              ? "./checkout-browser.mjs"
              : spring
                ? "./spring-api-ui.mjs"
                : "./hibernate-ui.mjs"
        )
      ).journey({ open, view, execute, p, post, base, programs, endpoint, buttons, age });
    } else {
      let failed = 0;
      const operationsChains = front
        ? (await import("../dist/api/browser/catalog.js")).browserChains
        : (await import("../dist/api/boot/catalog.js")).operationsChains;
      const previous = (id) => operationsChains.find((c) => c[2] === id)?.[1];
      const stage = (id) => (previous(id) ? 2 : operationsChains.some((c) => c[1] === id) ? 1 : 0);
      const order = [...programs.keys()].sort(
        front
          ? (a, b) => stage(a) - stage(b)
          : (a, b) =>
              Number(
                !!previous(a) ||
                  ["orm-audit", "orm-missing", "web-library", "web-subscription"].includes(a),
              ) -
              Number(
                !!previous(b) ||
                  ["orm-audit", "orm-missing", "web-library", "web-subscription"].includes(b),
              ),
      );
      for (const id of order) {
        if (process.env.H_ONLY && !new RegExp(process.env.H_ONLY).test(id)) continue;
        try {
          if (
            previous(id) ||
            ["orm-audit", "orm-missing", "web-library", "web-subscription"].includes(id)
          ) {
            assert.equal((await p.request.get(endpoint + id)).status(), 403);
            await age([
              previous(id) ??
                (id === "web-library"
                  ? "web-products"
                  : id === "web-subscription"
                    ? "web-reserve"
                    : id === "orm-audit"
                      ? "orm-claim"
                      : "orm-gap"),
            ]);
          }
          const task = programs.get(id);
          assert.ok(!(await view(id)).reference);
          const bad = await execute(id, task.starter);
          let files = task.reference;
          if (
            process.env.CHECKOUT_ALTERNATIVES &&
            operationsChains.some((c) => c[0] === "web-checkout" && c.includes(id))
          ) {
            const api = files["api/Api.java"];
            const variant = api
              .replace("amount-?>=5", "amount>=?+5")
              .replace("amount-?>=0", "amount>=?")
              .replace("amount+?<=100", "100-amount>=?");
            assert.notEqual(api, variant);
            files = { ...files, "api/Api.java": variant };
          }
          const good = await execute(id, { ...task.starter, files });
          if (
            front &&
            ["ui-profile", "ui-uncertain", "ui-abort", "ui-form-checks", "ui-feed-checks"].includes(
              id,
            )
          )
            console.log("measured", id, bad.stdout, good.stdout, good.trace);
          if (
            spring &&
            [
              "web-edits",
              "web-redis",
              "web-kafka",
              "web-resilience",
              "web-events",
              "web-pool",
              "web-security-boundary",
            ].includes(id)
          )
            console.log("Evidence", id, good.trace?.slice(0, 390));
          console.log(id, bad.status, bad.group, bad.time, good.status, good.time);
          if (!["wrong", "runtime", "compile"].includes(bad.status) || good.status !== "accepted") {
            failed++;
            console.log({ bad, good });
          }
          if (id.includes("n-plus-one")) console.log(bad.trace, good.trace);
        } catch (e) {
          failed++;
          console.log(id, e.message);
        }
      }
      assert.equal(failed, 0);
      if (front || (spring && process.env.H_ONLY)) {
        const expected = operationsChains.filter((c) =>
          new RegExp(process.env.H_ONLY || ".").test(c[2]),
        );
        const evidence = signals((await loadHub(false)).code, draftScope);
        for (const c of expected)
          assert.ok(
            evidence.some((x) => x.id === c[2] && x.designRetained),
            c[2],
          );
      }
      if (!front && (!process.env.H_ONLY || process.env.BOOT_GATES))
        assert.equal(
          signals((await loadHub(false)).code, draftScope).filter((x) => x.designRetained).length,
          2,
        );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await new Promise((r) => server.close(r));
    await (await import("mongoose")).default.disconnect();
  }
