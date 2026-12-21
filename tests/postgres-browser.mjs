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
import { fork } from "node:child_process";
import { randomBytes } from "node:crypto";
const secret = () => randomBytes(32).toString("hex");
process.env.CAREER_WORKER_TOKEN = secret();
process.env.CAREER_RECEIPT_KEY = secret();
assert.ok(port && process.env.CAREER_PG_IMAGE);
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
const { lessons } = await import("../dist/api/postgres/cases.js");
const { books, signals, sign } = await import("../dist/api/postgres/records.js");
const { loadHub, commitHub } = await import("../dist/api/learning/hubStore.js");
const { draftScope } = await import("../dist/api/auth.js");
const endpoint = base + "api/postgres/";
async function age(id) {
  const hub = await loadHub(false),
    rows = books(hub.postgres);
  for (const b of rows.filter((b) => id.includes(b.id)))
    for (const a of b.history) {
      a.at = new Date(Date.parse(a.at) - 8 * 86400000).toISOString();
      a.signature = sign(draftScope, b.id, a);
    }
  assert.ok(
    await commitHub(false, hub.version, {
      ...hub,
      version: randomUUID(),
      postgres: rows.map((x) => JSON.stringify(x)),
    }),
  );
}
const alt = {
  salary: "select (select distinct pay from staff order by pay desc limit 1 offset 1)",
  "pg17-joins-1@1":
    "select id,(select count(*) from orders where buyer=customers.id and cents>=80) from customers order by id",
  reserve:
    "with r as (update stock set qty=qty-2 where sku='B' and qty>1 returning sku,qty) select * from r",
  leaders:
    "select s.team,s.id,s.pay from staff s join (select team,max(pay) pay from staff group by team) t using(team,pay) order by 1,2",
  pairs:
    "select b.sku,a.sku from stock a join stock b on a.sku<>b.sku where least(a.qty,b.qty)>0 order by 1 desc",
};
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
      assert.equal(r.status(), 200, id + " " + (await r.text()).slice(0, 130));
      return r.json();
    }
    async function post(id, data) {
      const r = await p.request.post(endpoint + id, {
        data: { op: randomUUID(), ...data },
        timeout: 50000,
      });
      assert.equal(r.status(), 200, id + " " + (await r.text()).slice(0, 130));
      return r.json();
    }
    async function execute(id, source, mode = "submit", op = randomUUID()) {
      const v = await view(id);
      const { version } = await post(id, { action: "save", source, expected: v.version });
      return (
        await post(id, { op, action: "execute", mode, source, assisted: false, expected: version })
      ).out;
    }
    if (process.argv.includes("--ui")) {
      const { journey } = await import("./postgres-ui.mjs");
      await journey({
        p,
        open,
        base,
        buttons,
        age,
        lessons,
        execute,
        post,
        view,
        endpoint,
        restore: () => fork("tests/postgres-browser.mjs", ["restore-fixture"]),
      });
    } else {
      let failed = 0;
      for (const [id, l] of lessons) {
        if (process.argv[2] && !process.argv.slice(2).includes(id)) continue;
        try {
          if (id.endsWith("-return")) {
            assert.equal((await p.request.get(endpoint + id)).status(), 403);
            await age(
              id === "staff-return"
                ? ["pg17-windows-1@1", "leaders"]
                : ["pg17-db-interview-2@1", "dispatch"],
            );
          }
          const v = await view(id);
          assert.ok(v.ready && !v.solution && !v.review && !v.setup);
          const defect = {
            "pg17-joins-1@1":
              "select c.id,count(*) from customers c left join orders o on c.id=o.buyer and o.cents>=80 group by c.id order by c.id",
            "pg17-constraints-1@1":
              "select 1,'A',100 union all select 2,'A',60 union all select 3,'A',20",
            "pg17-query-plan-1@1":
              "create index wrong_ones on catalog(region) where not active;select count(*) from catalog where active and region=2",
            "pg17-windows-1@1": l.sql.replace("dense_rank()", "row_number()"),
            "pg17-transactions-1@1":
              "select sku,qty from stock where sku in ('A','B') order by sku",
            "pg17-wal-1@1": "select 1,'Z','pending'",
            reserve: "select sku,qty-2 from stock where sku='B'",
            net: l.sql.replace("union all", "union"),
            "sell-through": l.sql.replace("nullif(p.units,0)", "p.units"),
          }[id];
          const bad = await execute(id, defect ?? "select 'wrong'");
          assert.ok(["wrong", "error"].includes(bad.status), JSON.stringify(bad));
          const ok = await execute(id, l.sql);
          assert.equal(ok.status, "passed", JSON.stringify(ok).slice(0, 300));
          if (alt[id]) assert.equal((await execute(id, alt[id])).status, "passed");
          console.log(id, bad.status, "→", ok.status, ok.ms);
        } catch (e) {
          failed++;
          console.log("FAIL", id, e.message.slice(0, 340));
        }
      }
      if (!process.argv[2]) {
        const s = signals((await loadHub(false)).postgres, draftScope);
        assert.equal(s.filter((x) => x.retained).length, 2);
        assert.equal(s.filter((x) => x.passed).length, lessons.size);
      }
      assert.equal(failed, 0);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await new Promise((r) => server.close(r));
    await (await import("mongoose")).default.disconnect();
  }
