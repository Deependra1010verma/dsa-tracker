// Run with --import ./tests/fixtures/test-environment.mjs --import tsx after building.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir } from "node:fs/promises";
import { bank } from "../../src/api/career/domain.ts";
import { cases } from "../../src/api/career/defenses.ts";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID as uid } from "node:crypto";
import { chromium } from "playwright-core";
const port = process.env.DSA_TEST_MONGO_PORT,
  axe = process.env.DSA_AXE_PATH;
assert.match(port || "", /^[1-9]\d{0,4}$/);
assert.ok(axe);
assert.equal(process.env.DOTENV_CONFIG_PATH, "/dev/null");
const width = Number(process.argv[2] || 390);
const dir = await mkdtemp(join(tmpdir(), "decisions-"));
const name = "growth_browser_" + uid().replaceAll("-", "");
const root = "mongodb://127.0.0.1:" + port;
const uri = root + "/" + name;
const credentials = { username: "synthetic", password: uid() };
let server, base, browser;
async function start() {
  server = fork(new URL("./growth-server.mjs", import.meta.url), [], {
    execArgv: [],
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: "test",
      DOTENV_CONFIG_PATH: "/dev/null",
      MONGODB_URI: uri,
      LOGIN_USERNAME: credentials.username,
      LOGIN_PASSWORD: credentials.password,
    },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  const p = await Promise.race([
    once(server, "message"),
    once(server, "exit").then(() => {
      throw Error("API startup failed");
    }),
  ]);
  base = "http://127.0.0.1:" + p[0];
}
async function stop() {
  if (server?.connected) {
    const end = once(server, "exit");
    server.disconnect();
    await end;
  }
}
const errors = [];
async function launch() {
  browser = await chromium.launchPersistentContext(join(dir, "profile"), {
    channel: "chrome",
    viewport: { width, height: width === 390 ? 844 : 900 },
    isMobile: width === 390,
    hasTouch: width === 390,
    colorScheme: width === 390 ? "dark" : "light",
    reducedMotion: "reduce",
  });
  const p = browser.pages()[0];
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.name));
  return p;
}
async function enter(page) {
  await page.goto(base + "/#career/interviews");
  const login = page.getByLabel("Username");
  await login.or(page.locator(".career-body")).first().waitFor();
  if (await login.isVisible()) {
    await login.fill(credentials.username);
    await page
      .getByLabel("Password", { exact: true })
      .fill(credentials.password);
    await page.locator(".auth-form button").click();
  }
  await page.locator(".career-body").waitFor();
}
async function audit(p, title) {
  assert.ok(
    await p.evaluate(
      () =>
        matchMedia("(prefers-reduced-motion: reduce)").matches &&
        document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  if (!(await p.evaluate(() => !!window.axe)))
    await p.addScriptTag({ path: axe });
  const issues = await p.evaluate(async () =>
    (await window.axe.run(".career-hub")).violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]),
  );
  assert.deepEqual(issues, []);
  if (process.env.DSA_GROWTH_SHOTS) {
    await mkdir(process.env.DSA_GROWTH_SHOTS, { recursive: true });
    await p.screenshot({
      path: join(process.env.DSA_GROWTH_SHOTS, title + "-" + width + ".png"),
    });
  }
}
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function read(p, path) {
  const r = await p.request.get(base + "/api/" + path);
  assert.equal(r.status(), 200);
  assert.match(r.headers()["cache-control"], /no-store/);
  return r.json();
}
const visible = (p, s) => p.getByText(s, { exact: true }).first().waitFor();
async function scan(p) {
  const data = JSON.stringify(await read(p, "discovery"));
  assert.equal(bank.size, 223);
  for (const q of bank.values())
    assert.ok(!data.includes(q.referenceText), q.id);
  for (const [id, c] of Object.entries(cases))
    for (const v of [c.stem, c.hint, c.repair, ...c.branches.flat()])
      assert.ok(!data.includes(v), id);
  assert.ok(!data.includes("PRIVATE-TRACE"));
}
export {
  base,
  browser,
  dir,
  errors,
  launch,
  enter,
  click,
  visible,
  audit,
  read,
  scan,
  start,
  stop,
  width,
  uri,
};
