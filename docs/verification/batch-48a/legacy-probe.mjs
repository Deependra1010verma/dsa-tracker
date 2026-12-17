// Confirm the historical-device reconciliation behavior using an empty,
// uniquely named loopback fixture. Run from the repository root after build.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import mongoose from "mongoose";
import { chromium } from "playwright-core";

const port = process.env.B48_MONGO_PORT;
assert.match(port ?? "", /^\d{1,5}$/);
const host = "127.0.0.1:" + port;
const name = "batch48a_legacy_" + randomUUID().replaceAll("-", "");
const uri = "mongodb://" + host + "/" + name;
const db = await mongoose.createConnection(uri).asPromise();
const hello = await db.db.admin().command({ hello: 1 });
assert.ok(hello.isWritablePrimary && hello.hosts?.length === 1 && hello.primary === host);
assert.equal(await db.db.collection("problems").estimatedDocumentCount(), 0);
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
let browser;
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
  const fixture = await db.db.collection("problems").findOne({ problemSet: "set1", status: "unsolved" });
  assert.ok(fixture);
  const path = "/api/problems/" + fixture._id;
  const saved = await fetch(base + path, {
    method: "PATCH", headers: { cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "solved", expectedUpdatedAt: fixture.updatedAt.toISOString(), expectedVersion: fixture.__v ?? 0 }),
  });
  assert.equal(saved.status, 200);
  const confirmation = (await saved.json()).problem;
  assert.equal(confirmation.status, "solved");
  browser = await chromium.launch({ channel: "chrome" });
  const oldDevice = await browser.newPage();
  await oldDevice.clock.install();
  await oldDevice.goto(base + "/#home");
  // Simulate a pre-versioned saved browser snapshot from a clock 10 minutes ahead.
  await oldDevice.evaluate(({ id, updatedAt }) => {
    localStorage.setItem("dsa-tracker-local-user-progress", JSON.stringify({
      [id]: { status: "revisit", updatedAt },
    }));
  }, { id: String(fixture._id), updatedAt: +new Date(confirmation.updatedAt) + 600_000 });
  await oldDevice.getByLabel("Username").fill(username);
  await oldDevice.getByLabel("Password", { exact: true }).fill(password);
  const deviceWrite = oldDevice.waitForResponse(response => response.url() === base + path && response.request().method() === "PATCH");
  await oldDevice.locator(".auth-form button").click();
  const response = await deviceWrite;
  const payload = response.request().postDataJSON();
  const document = await db.db.collection("problems").findOne({ _id: fixture._id });
  const result = {
    anonymousReads: 7, anonymousCacheControl: "no-store",
    newerConfirmedStatus: confirmation.status,
    historicalDeviceStatus: payload.status,
    hadPrecondition: ["expectedUpdatedAt", "expectedVersion", "expectedFields"].some(key => Object.hasOwn(payload, key)),
    deviceWriteStatus: response.status(), finalStoredStatus: document.status,
  };
  assert.deepEqual(result, {
    anonymousReads: 7, anonymousCacheControl: "no-store", newerConfirmedStatus: "solved",
    historicalDeviceStatus: "revisit", hadPrecondition: false, deviceWriteStatus: 200, finalStoredStatus: "revisit",
  });
  console.log(JSON.stringify(result));

  // Show what an idle but visible Theory tab requests at its first tick.
  await oldDevice.goto(base + "/#theory");
  await oldDevice.locator(".theory-catalog").waitFor();
  await oldDevice.waitForLoadState("networkidle");
  const background = [];
  oldDevice.on("request", request => {
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname.startsWith("/api/")) background.push(url.pathname);
  });
  await oldDevice.clock.fastForward(31_000);
  await oldDevice.waitForLoadState("networkidle");
  console.log(JSON.stringify({ visibleTheoryOneSimulatedTick: background }));

  const restricted = await browser.newPage();
  await restricted.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Storage is unavailable in this synthetic profile", "SecurityError"); },
    });
  });
  let authReads = 0;
  restricted.on("request", request => {
    if (request.url().endsWith("/api/auth/status")) authReads++;
  });
  await restricted.goto(base + "/#home");
  await restricted.getByRole("heading", { name: "Something went wrong" }).waitFor();
  await restricted.waitForLoadState("networkidle");
  assert.equal(authReads, 0);
  console.log(JSON.stringify({ deniedLocalStorage: { errorBoundary: true, authStatusRequests: authReads } }));
} finally {
  await browser?.close();
  const closed = new Promise(resolve => server.close(resolve));
  server.closeAllConnections();
  await closed;
  await db.close();
  await mongoose.disconnect();
}
