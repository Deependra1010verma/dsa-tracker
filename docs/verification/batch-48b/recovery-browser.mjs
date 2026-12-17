// Production-build counterpart to Batch 48A's unchanged legacy-probe.mjs.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { chromium } from "playwright-core";

const port = process.env.B48_MONGO_PORT;
assert.match(port ?? "", /^\d{1,5}$/);
const host = "127.0.0.1:" + port;
const uri = "mongodb://" + host + "/batch48b_browser_" + randomUUID().replaceAll("-", "");
const db = await mongoose.createConnection(uri).asPromise();
const hello = await db.db.admin().command({ hello: 1 });
const collection = db.db.collection("problems");
assert.ok(hello.isWritablePrimary && hello.hosts?.length === 1 && hello.primary === host);
assert.equal(await collection.estimatedDocumentCount(), 0);
const username = "legacy-fixture", password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", DOTENV_CONFIG_PATH: "/dev/null", VERCEL: "", VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", USERNAME: "", PASSWORD: "",
  MONGODB_URI: uri, PREVIEW_MONGODB_URI: "", DSA_DEMO: "0", DSA_RESTORE_EMPTY: "0",
  LOGIN_USERNAME: username, LOGIN_PASSWORD: password, JWT_SECRET: "", SESSION_SECRET: "",
});
const { default: app } = await import("../../../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const rawKey = "dsa-tracker-local-user-progress";
let browser;
async function signIn(page) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
}
const read = fixture => collection.findOne({ _id: fixture._id });
const problem = fixture => "/api/problems/" + fixture._id;
const select = (page, fixture) => page.getByLabel("Saved occurrence").selectOption(String(fixture._id));
const compare = page => page.getByRole("button", { name: "Compare with server" }).click();
const apply = page => page.getByRole("button", { name: "Apply saved fields" }).click();
const settings = page => page.getByRole("heading", { name: "Study preferences" }).waitFor();
const gate = () => {
  let open;
  const promise = new Promise(resolve => { open = resolve; });
  return { open, promise };
};

try {
  for (const route of ["tutor", "career/home", "problems", "discovery", "backup", "engineering", "theory"]) {
    const response = await fetch(base + "/api/" + route);
    assert.equal(response.status, 401, route);
    assert.equal(response.headers.get("cache-control"), "no-store", route);
  }
  const login = await fetch(base + "/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const patch = (fixture, body) => fetch(base + problem(fixture), {
    method: "PATCH", headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const fixtures = await collection.find({ problemSet: "set1", status: "unsolved" }).limit(7).toArray();
  assert.equal(fixtures.length, 7);
  const [ahead, behind, equal, malformed, missingClock, spare, ambiguous] = fixtures;
  const device = {};
  for (const fixture of [ahead, behind, equal, malformed, missingClock]) {
    const response = await patch(fixture, {
      status: "solved", expectedUpdatedAt: fixture.updatedAt.toISOString(), expectedVersion: fixture.__v ?? 0,
    });
    assert.equal(response.status, 200);
    const { problem: confirmed } = await response.json();
    const clock = +new Date(confirmed.updatedAt);
    const times = [clock + 600_000, clock - 600_000, clock, "invalid", undefined];
    device[fixture._id] = { status: "revisit", updatedAt: times[fixtures.indexOf(fixture)] };
  }
  for (const fixture of [spare, ambiguous]) device[fixture._id] = { status: "solved" };
  const missing = new mongoose.Types.ObjectId();
  device[missing] = { status: "revisit" };
  const legacyRaw = JSON.stringify(device);
  const retired = await patch(ahead, { status: "revisit", isPinned: false,
    nextRevisionAt: null, revisionCompletedAt: null });
  assert.equal(retired.status, 428);
  browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext();
  const page = await context.newPage();
  const automaticWrites = [];
  const requests = [];
  page.on("request", request => {
    requests.push(new URL(request.url()).pathname);
    if (request.method() !== "GET" && /\/api\/problems\//.test(request.url())) automaticWrites.push(request.url());
  });
  await page.goto(base + "/#settings");
  const activityKey = "dsa-tracker-activity-history:set1";
  const rawActivity = '["synthetic archival fixture"]';
  await page.evaluate(({ key, raw, activityKey, rawActivity }) => {
    localStorage.setItem(key, raw);
    localStorage.setItem(activityKey, rawActivity);
  }, { key: rawKey, raw: legacyRaw, activityKey, rawActivity });
  await signIn(page);
  await settings(page);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await settings(page);
  await page.waitForLoadState("networkidle");
  assert.deepEqual(automaticWrites, []);
  assert.equal(requests.some(path => path.endsWith("/legacy-progress")), false);
  for (const fixture of [ahead, behind, equal, malformed, missingClock]) assert.equal((await read(fixture)).status, "solved");
  assert.equal(await page.evaluate(key => localStorage.getItem(key), rawKey), legacyRaw);
  await page.getByRole("checkbox", { name: /This device copy belongs/ }).check();
  await page.getByRole("button", { name: "Review device copy" }).click();
  await page.getByLabel("Saved occurrence").waitFor();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download original device copy" }).click(),
  ]);
  assert.deepEqual(JSON.parse(await readFile(await download.path(), "utf8")), {
    rawProgress: legacyRaw, rawActivities: { [activityKey]: rawActivity },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run('[aria-labelledby="device-recovery-heading"]')).violations.map(v => v.id)), []);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByLabel("Saved occurrence").selectOption(String(missing));
  await compare(page);
  await page.getByRole("alert").getByText("This saved occurrence no longer exists.").waitFor();
  assert.equal(await collection.findOne({ _id: missing }), null);

  // First client compares. An independent API client edits before the first sends.
  await select(page, ahead);
  await compare(page);
  await page.getByText("Server solved · Device revisit", { exact: true }).waitFor();
  const external = await patch(ahead, { isPinned: true });
  assert.equal(external.status, 200);
  await apply(page);
  await page.getByRole("alert").getByText(/Server progress changed/).waitFor();
  assert.equal((await read(ahead)).status, "solved");
  await page.reload();
  await settings(page);
  await select(page, ahead);
  await page.getByRole("button", { name: "Retry saved attempt" }).click();
  await page.getByRole("alert").getByText(/Server progress changed/).waitFor();
  assert.equal((await read(ahead)).status, "solved");
  await compare(page);
  await apply(page);
  await page.getByText("Saved progress applied.", { exact: true }).waitFor();
  assert.equal((await read(ahead)).status, "revisit");
  assert.equal((await read(ahead)).isPinned, true);

  // Two tabs compare the same slot. Keep the first request in flight while the
  // second queues for the browser lock, then interrupt before either can write.
  await select(page, spare);
  await compare(page);
  const spareRoute = "**" + problem(spare) + "/legacy-progress";
  const tab = await context.newPage();
  await tab.goto(base + "/#settings");
  await settings(tab);
  await select(tab, spare);
  await compare(tab);
  const intercepted = gate(), release = gate();
  await page.route(spareRoute, async route => {
    if (route.request().method() !== "POST") return route.continue();
    intercepted.open();
    await release.promise;
    await route.abort("internetdisconnected");
  });
  await apply(page);
  await intercepted.promise;
  await apply(tab);
  release.open();
  await page.getByRole("alert").waitFor();
  await tab.getByRole("alert").getByText(/changed in another tab/).waitFor();
  await page.unroute(spareRoute);
  assert.equal((await read(spare)).status, "unsolved");
  await page.reload();
  await settings(page);
  await select(page, spare);
  await page.getByRole("button", { name: "Retry saved attempt" }).click();
  await page.getByText("Saved progress applied.", { exact: true }).waitFor();
  assert.equal((await read(spare)).status, "solved");

  // Server commits, but the browser loses the response. Exact retry is a no-op.
  await select(page, ambiguous);
  await compare(page);
  const ambiguousRoute = "**" + problem(ambiguous) + "/legacy-progress";
  await page.route(ambiguousRoute, async route => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    await route.abort("timedout");
  });
  await apply(page);
  await page.getByRole("alert").waitFor();
  const committed = await read(ambiguous);
  assert.equal(committed.status, "solved");
  await page.unroute(ambiguousRoute);
  await page.reload();
  await settings(page);
  await select(page, ambiguous);
  await page.getByRole("button", { name: "Retry saved attempt" }).click();
  await page.getByText("The saved fields already match server progress.", { exact: true }).waitFor();
  assert.deepEqual(await read(ambiguous), committed);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), rawKey), legacyRaw);

  // Late comparison cannot appear after leaving Settings.
  const late = gate(), flush = gate();
  await tab.route(spareRoute, async route => {
    const response = await route.fetch();
    late.open();
    await flush.promise;
    await route.fulfill({ response });
  });
  await compare(tab);
  await late.promise;
  await tab.evaluate(() => { location.hash = "#home"; });
  await tab.getByRole("heading", { name: "Study preferences" }).waitFor({ state: "hidden" });
  flush.open();
  await tab.unrouteAll({ behavior: "wait" });
  assert.equal(await tab.getByRole("button", { name: "Apply saved fields" }).count(), 0);

  // Simulate a different authenticated workspace in the same browser origin.
  await page.route("**/api/auth/status", async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), draftScope: "different-fixture-scope" } });
  });
  await page.reload();
  await settings(page);
  assert.equal(await page.getByRole("heading", { name: "Saved progress on this device" }).count(), 0);
  await page.unroute("**/api/auth/status");
  await page.evaluate(async () => { await fetch("/api/auth/logout", { method: "POST" }); });
  await page.reload();
  await signIn(page);
  await settings(page);
  await select(page, ahead);
  await page.getByText("Previously confirmed. The device copy is retained.").waitFor();

  const restricted = await browser.newPage();
  await restricted.addInitScript(() => {
    for (const field of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, field, {
        get() { throw new DOMException("Storage is unavailable in this synthetic profile", "SecurityError"); },
      });
    }
  });
  let authReads = 0;
  restricted.on("request", request => {
    if (request.url().endsWith("/api/auth/status")) authReads++;
  });
  await restricted.goto(base + "/#home");
  await signIn(restricted);
  await restricted.locator(".learning-home").waitFor();
  await restricted.evaluate(() => { location.hash = "#settings"; });
  await settings(restricted);
  assert.equal(authReads, 1);
  assert.equal(await restricted.getByRole("heading", { name: "Something went wrong" }).count(), 0);
  console.log(JSON.stringify({
    anonymousReads: 7, anonymousCacheControl: "no-store", automaticProgressWrites: 0,
    historicalClockCases: ["ahead ten minutes", "behind ten minutes", "equal", "malformed", "missing"],
    savedStatusAfterHydration: "solved", retiredWireStatus: retired.status,
    explicitConflict: 409, exactRetryAfterConflict: 409, explicitRecoveryStatus: "revisit",
    absentOccurrence: 404, partialFailureRetained: true, simultaneousTabsSerialized: true,
    lostResponseConvergedWithoutVersionChange: true, lateComparisonDiscarded: true,
    rawCopyByteIdentical: true, archiveDownloadVerified: true, axeMobileRecoveryViolations: 0,
    wrongScopeHidden: true, signOutRecoveryRetained: true,
    deniedStorage: { authStatusRequests: authReads, signedInSettings: true, errorBoundary: false },
  }));
} finally {
  await browser?.close();
  const closed = new Promise(resolve => server.close(resolve));
  server.closeAllConnections();
  await closed;
  await db.close();
  await mongoose.disconnect();
}
