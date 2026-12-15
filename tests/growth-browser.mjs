// Run with --import ./tests/fixtures/test-environment.mjs --import tsx after building.
import assert from "node:assert/strict";
import { fork, execFile } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import {
  mkdtemp,
  readFile,
  stat,
  rm,
  mkdir,
  symlink,
  copyFile,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID as uid } from "node:crypto";
import { chromium } from "playwright-core";
import mongoose from "mongoose";
import { journalFixture, bytes } from "./fixtures/growth.ts";
import { Career } from "../src/api/career/model.ts";
import { TutorSession } from "../src/api/tutor/session.ts";
import { decodeBackup } from "../src/api/backup.ts";
import { recoveryBackupBytes } from "../src/api/backupFormat.ts";
const port = process.env.DSA_TEST_MONGO_PORT,
  axe = process.env.DSA_AXE_PATH;
assert.match(port || "", /^[1-9]\d{0,4}$/);
assert.ok(axe);
assert.equal(process.env.DOTENV_CONFIG_PATH, "/dev/null");
const width = Number(process.argv[2] || 390);
const dir = await mkdtemp(join(tmpdir(), "growth-"));
const name = "growth_browser_" + uid().replaceAll("-", "");
const root = "mongodb://127.0.0.1:" + port;
const uri = root + "/" + name;
const credentials = { username: "synthetic", password: uid() };
let server, base, browser;
async function start() {
  server = fork(new URL("./fixtures/growth-server.mjs", import.meta.url), [], {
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
async function enter(page, path) {
  await page.goto(base + "/#career/mission/" + path);
  const login = page.getByLabel("Username");
  await login.or(page.locator(".career-storage")).first().waitFor();
  if (await login.isVisible()) {
    await login.fill(credentials.username);
    await page
      .getByLabel("Password", { exact: true })
      .fill(credentials.password);
    await page.locator(".auth-form button").click();
  }
  await page.locator(".career-storage").waitFor();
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
const openNotes = (p) =>
  p.locator("summary").filter({ hasText: "Outcome and notes" }).click();
const notes = (p) => p.getByLabel("Notes", { exact: true });
async function measure(label, p) {
  const read = async (path) => {
    const t = performance.now(),
      response = await p.request.get(base + "/api/" + path);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"], /no-store/);
    const text = await response.text();
    return {
      text,
      ms: Math.round(performance.now() - t),
      bytes: Buffer.byteLength(text),
    };
  };
  const { text, ...view } = await read("career");
  const data = JSON.parse(text);
  if (label !== "expanded cold restart") {
    const { text: snapshot, ...stats } = await read("backup");
    const t = performance.now();
    const preview = await p.request.post(base + "/api/backup/preview", {
      data: { backup: JSON.parse(snapshot) },
    });
    assert.equal(preview.status(), 200);
    assert.equal((await preview.json()).report.added, 0);
    console.log(
      width,
      label,
      "backup",
      stats,
      "preview ms",
      Math.round(performance.now() - t),
    );
  }
  const { text: results, ...discovery } = await read("discovery");
  assert.doesNotMatch(results, /PRIVATE-/);
  assert.doesNotMatch((await read("career/home")).text, /PRIVATE-/);
  console.log(width, label, {
    view,
    discovery,
    remaining: data.capacity.maxBytes - data.capacity.bytes,
    events: data.revision,
  });
  return data;
}
async function direct() {
  const cli = async (db, ...args) =>
    (
      await promisify(execFile)(
        process.execPath,
        ["--import", "tsx", "scripts/workspace-backup.ts", ...args],
        {
          env: {
            PATH: process.env.PATH,
            HOME: process.env.HOME,
            DOTENV_CONFIG_PATH: "/dev/null",
            DSA_BACKUP_MONGODB_URI: root,
            DSA_BACKUP_DATABASE: db,
          },
        },
      )
    ).stdout;
  const src = join(dir, "src.json"),
    dst = join(dir, "dst.json"),
    other = name + "_copy";
  const t = performance.now();
  await cli(name, "export", src);
  assert.equal((await stat(src)).mode & 0o077, 0);
  const file = JSON.parse(await readFile(src, "utf8"));
  assert.ok(
    bytes(file) > 3800000 && file.features.includes("career-capacity-v2"),
  );
  decodeBackup(file, "mongo", recoveryBackupBytes);
  const preview = async () => JSON.parse(await cli(other, "preview", src));
  const plan = await preview();
  assert.equal(plan.report.conflictCount, 0);
  await assert.rejects(cli(other, "apply", src, "a".repeat(64)), /conflict/i);
  const start = performance.now();
  const result = JSON.parse(await cli(other, "apply", src, plan.token));
  const ms = Math.round(performance.now() - start);
  assert.equal(result.report.added, plan.report.added);
  const repeat = await preview();
  assert.equal(
    JSON.parse(await cli(other, "apply", src, repeat.token)).report.added,
    0,
  );
  await cli(other, "export", dst);
  assert.deepEqual(
    JSON.parse(await readFile(dst, "utf8")).records,
    file.records,
  );
  console.log(
    "Direct recovery",
    bytes(file),
    result.report.added,
    "records",
    ms,
    "ms apply",
    Math.round(performance.now() - t),
    "ms overall",
  );
  // Exercise the independent path above the JSON ceiling. Run a copy
  // whose sibling .env and HOME both live inside this synthetic fixture.
  assert.equal(mongoose.connection.name, name);
  await mongoose.connection.db.collection("generalnotes").insertMany(
    Array.from({ length: 650 }, (_, i) => ({
      title: "Growth " + i,
      content: "x".repeat(48000),
    })),
  );
  await assert.rejects(
    cli(name, "export", join(dir, "oversize.json")),
    /direct transfer limit.*BSON/,
  );
  await mkdir(join(dir, "scripts"));
  await symlink(
    join(process.cwd(), "node_modules"),
    join(dir, "node_modules"),
    "dir",
  );
  const script = join(dir, "scripts", "recovery-snapshot.mjs");
  await copyFile("scripts/recovery-snapshot.mjs", script);
  await writeFile(join(dir, ".env"), "MONGODB_URI=" + uri + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  const run = async (...args) =>
    (
      await promisify(execFile)(process.execPath, args, {
        env: { PATH: process.env.PATH, HOME: dir },
        cwd: dir,
      })
    ).stdout;
  const [folder, hash] = (await run(script, name)).split(" ");
  assert.match(folder, /^snapshot-[a-z0-9]+$/i);
  const location = join(dir, "CareerOS-Recovery", folder);
  const manifest = JSON.parse(
    await readFile(join(location, "manifest.json"), "utf8"),
  );
  assert.ok(
    manifest.collections.every((c) => c.name !== "workspaceloginsessions"),
  );
  const total = (
    await Promise.all(
      manifest.collections.map(
        async (c) => (await stat(join(location, c.name + ".bson"))).size,
      ),
    )
  ).reduce((a, b) => a + b, 0);
  assert.ok(total > recoveryBackupBytes);
  const resultBson = await run(
    join(process.cwd(), "scripts", "verify-bson-snapshot.mjs"),
    location,
    hash,
    port,
  );
  assert.match(resultBson, /matched every collection checksum/);
  console.log(
    "BSON recovery",
    total,
    manifest.collections.length,
    "collections",
    resultBson.trim(),
  );
}
try {
  const f = journalFixture();
  await mongoose.connect(uri);
  await Career.collection.insertOne(f.j);
  await start();
  assert.equal(
    (
      await fetch(
        base + "/api/career/history/" + f.key + "?revision=1&offset=0",
      )
    ).status,
    401,
  );
  assert.equal((await fetch(base + "/api/backup")).status, 401);
  let page = await launch();
  await enter(page, f.key);
  const old = await measure("old", page);
  assert.equal(old.revision, 1);
  f.mix();
  while (f.j.events.length < 2500)
    f.update("PRIVATE-REVISION-" + "n".repeat(490));
  await Career.collection.replaceOne({ _id: f.j._id }, f.j);
  await TutorSession.collection.insertOne(f.rows.tutor[0]);
  const t = performance.now();
  await page.reload();
  const enable = page.getByRole("button", { name: "Enable expanded storage" });
  await enable.waitFor();
  console.log(width, "large reload ms", Math.round(performance.now() - t));
  assert.ok(await enable.isDisabled());
  await audit(page, "limits");
  const mixed = await measure("mixed", page);
  assert.equal(mixed.revision, 2500);
  assert.deepEqual(mixed.centerHistory, {});
  const url = base + "/api/career";
  const command = {
    id: uid(),
    expected: 2500,
    action: "expand-capacity",
    data: { edition: 2, confirmed: true },
  };
  const rejected = await page.request.post(url, {
    data: { ...command, data: { edition: 2 } },
  });
  assert.equal(rejected.status(), 400);
  const backup = await page.request.get(base + "/api/backup");
  assert.equal(backup.status(), 200);
  const before = await backup.json();
  assert.deepEqual(before.records.career, [f.j]);
  assert.ok(!before.features.includes("career-capacity-v2"));
  const peer = await browser.browser().newContext();
  const other = await peer.newPage();
  await enter(other, f.key + "/edit");
  await openNotes(other);
  await notes(other).fill("PRIVATE-STALE-DRAFT");
  await page.getByLabel(/I understand the backup/).press("Space");
  let sent;
  await page.route(
    "**/api/career",
    async (r) => {
      sent = r.request().postDataJSON();
      const res = await r.fetch();
      assert.equal(res.status(), 200);
      await r.abort("failed");
    },
    { times: 1 },
  );
  await enable.press("Enter");
  await click(page, "Retry original request");
  await page.getByText(/Edition 2 ·/).waitFor({ state: "attached" });
  assert.deepEqual({ ...sent, id: command.id }, command);
  assert.equal((await page.request.post(url, { data: command })).status(), 409);
  assert.equal(
    (
      await page.request.post(url, { data: { ...sent, data: { edition: 1 } } })
    ).status(),
    409,
  );
  assert.equal(
    (
      await page.request.get(
        url + "/history/" + f.key + "?revision=2500&offset=0",
      )
    ).status(),
    409,
  );
  assert.equal(
    (
      await page.request.get(
        url + "/history/" + f.key + "?revision=2501&offset=-1",
      )
    ).status(),
    400,
  );
  await click(other, "Save application");
  await click(other, "Discard request and compare saved state");
  assert.equal(await notes(other).inputValue(), "PRIVATE-STALE-DRAFT");
  await peer.close();
  await click(page, "Chronological history");
  await page.getByText("PRIVATE-HISTORIC", { exact: false }).first().waitFor();
  await click(page, "Latest changes");
  const total = f.j.events.filter((e) => e.command.data.key === f.key).length;
  assert.equal(total, 2494);
  await page.getByText("Changes 2476–2494 of 2494", { exact: true }).waitFor();
  await audit(page, "history");
  await page.getByRole("link", { name: "Edit application" }).click();
  await openNotes(page);
  await notes(page).fill("PRIVATE-RECOVERED");
  await browser.setOffline(true);
  await click(page, "Save application");
  await page.getByRole("button", { name: "Retry original request" }).waitFor();
  await browser.close();
  page = await launch();
  await enter(page, f.key + "/edit");
  await openNotes(page);
  assert.equal(await notes(page).inputValue(), "PRIVATE-RECOVERED");
  await click(page, "Retry original request");
  await page.getByText(/Saved to server · Edits/).waitFor();
  const after = await Career.collection.findOne({ _id: f.j._id });
  assert.deepEqual(after.events.slice(0, 2500), f.j.events);
  assert.equal(after.events.length, 2502);
  assert.equal(
    after.events.at(-1).command.data.values.Notes,
    "PRIVATE-RECOVERED",
  );
  await browser.close();
  await stop();
  // Grow the synthetic journal past browser transfer size while both clients are closed.
  f.j.events = after.events;
  let n = bytes(f.j);
  while (n < 3900000) {
    f.update("PRIVATE-LARGE-" + "z".repeat(1100));
    f.j.events.at(-1).at = after.events[2501].at;
    n += bytes(f.j.events.at(-1)) + 1;
  }
  await Career.collection.replaceOne({ _id: f.j._id }, f.j);
  await start();
  page = await launch();
  await enter(page, f.key);
  const large = await measure("expanded cold restart", page);
  assert.equal(large.revision, f.j.events.length);
  assert.equal(large.capacity.edition, 2);
  assert.equal(large.blocks[0].startedAt, mixed.blocks[0].startedAt);
  assert.equal((await page.request.get(base + "/api/backup")).status(), 413);
  await page.getByRole("button", { name: "Search workspace" }).click();
  const query = page.getByLabel("Search learning material");
  await query.fill("PRIVATE-CONTACT");
  await page.getByText("0 matches", { exact: true }).first().waitFor();
  await page.keyboard.press("Escape");
  await audit(page, "expanded");
  assert.deepEqual(errors, []);
  console.log(width, "passed", browser.browser().version());
  await browser.close();
  await stop();
  if (width === 1366) await direct();
} finally {
  await browser?.close();
  await stop();
  await mongoose.disconnect();
  await rm(dir, { recursive: true, force: true });
}
