// Verify version transitions using distinct loopback databases. Serve one
// build's static files alongside another build's API through the same origin.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import http from "node:http";
import { join, resolve } from "node:path";
import express from "express";
import mongoose from "mongoose";
import { chromium } from "playwright-core";

const [prePath, priorPath, output] = process.argv.slice(2);
const port = process.env.B48_MONGO_PORT;
assert.ok(prePath && priorPath && output);
assert.match(port ?? "", /^\d{1,5}$/);
const databaseHost = "127.0.0.1:" + port;
const bootstrap = await new mongoose.mongo.MongoClient("mongodb://" + databaseHost).connect();
try {
  const hello = await bootstrap.db("admin").command({ hello: 1 });
  assert.ok(hello.isWritablePrimary && hello.primary === databaseHost && hello.hosts.length === 1);
} finally { await bootstrap.close(); }
const credentials = { username: "compatibility-fixture", password: randomUUID() };
const roots = { current: process.cwd(), pre: resolve(prePath), prior: resolve(priorPath) };
const result = { compatibility: {}, restoreSamples: [] };
let otherWorkspaceCookie;
const browser = await chromium.launch({ channel: "chrome" });

async function withVersion(web, api, exercise) {
  const database = "batch16_" + randomUUID().replaceAll("-", "") + "source";
  const child = fork(join(roots[api], "tests/fixtures/problems-device.mjs"), [], {
    env: {
      PATH: process.env.PATH, TZ: "UTC", NODE_ENV: "test", DOTENV_CONFIG_PATH: "/dev/null",
      MONGODB_URI: "mongodb://" + databaseHost + "/" + database,
      LOGIN_USERNAME: credentials.username, LOGIN_PASSWORD: credentials.password,
    },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  let server;
  const context = await browser.newContext();
  try {
    const [port] = await once(child, "message");
    const app = express();
    app.use((req, res, next) => {
      if (!req.url.startsWith("/api/")) return next();
      const remote = http.request({
        hostname: "127.0.0.1", port, path: req.url, method: req.method, headers: req.headers,
      }, response => {
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      });
      remote.on("error", () => { if (!res.destroyed) res.end(); });
      req.pipe(remote);
    });
    app.use(express.static(join(roots[web], "dist/web")));
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    await exercise({ context, base, page });
  } finally {
    await context.close();
    if (server) {
      const closed = new Promise(resolve => server.close(resolve));
      server.closeAllConnections();
      await closed;
    }
    const exited = once(child, "exit");
    child.disconnect();
    await exited;
  }
}

async function signIn(page) {
  await page.getByLabel("Username").fill(credentials.username);
  await page.getByLabel("Password", { exact: true }).fill(credentials.password);
  await page.locator(".auth-form button").click();
}

try {
  await withVersion("pre", "current", async ({ base, page }) => {
    const login = await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(credentials),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie").split(";")[0];
    otherWorkspaceCookie = cookie;
    const authenticated = (path, init = {}) => fetch(base + path, {
      ...init, headers: { cookie, "content-type": "application/json", ...init.headers },
    });
    const list = await (await authenticated("/api/problems?brief=1&set=set1")).json();
    const first = list.problems.find(row => row.status === "unsolved");
    assert.ok(first);
    const target = "/api/problems/" + first._id;
    const saved = await authenticated(target, {
      method: "PATCH", body: JSON.stringify({ status: "solved", expectedVersion: first.__v ?? 0 }),
    });
    assert.equal(saved.status, 200);
    const document = (await saved.json()).problem;
    await page.goto(base + "/#home");
    await page.evaluate(({ id, timestamp }) => localStorage.setItem("dsa-tracker-local-user-progress",
      JSON.stringify({ [id]: { status: "revisit", updatedAt: timestamp } })), {
      id: first._id, timestamp: +new Date(document.updatedAt) + 600_000,
    });
    const attempted = page.waitForResponse(response => response.url() === base + target && response.request().method() === "PATCH");
    await signIn(page);
    const outcome = await attempted;
    assert.equal(outcome.status(), 428);
    const body = await outcome.json();
    assert.match(body.message, /server revision/i);
    const after = (await (await authenticated(target)).json()).problem;
    assert.equal(after.status, "solved");
    assert.equal(after.__v, document.__v);
    result.compatibility.cachedPreGuardBrowser = { attempted: 428, persisted: after.status, versionPreserved: true };
  });

  await withVersion("current", "prior", async ({ base, page }) => {
    const foreign = await fetch(base + "/api/auth/check", { headers: { cookie: otherWorkspaceCookie } });
    assert.equal(foreign.status, 401);
    result.compatibility.otherWorkspaceCookie = foreign.status;
    await page.goto(base + "/#home");
    await signIn(page);
    await page.locator(".home-feature").waitFor();
    const legacy = page.waitForResponse(response => response.url().includes("/api/problems?") && response.url().includes("view=list"));
    await page.evaluate(() => { location.hash = "#dsa/problems"; });
    const response = await legacy;
    assert.equal(response.status(), 200);
    assert.ok(Array.isArray((await response.json()).problems));
    await page.getByLabel("Search problems").fill("Koko Eating Bananas");
    await page.getByTitle("Open Problem Workspace").first().click();
    await page.locator(".problem-workspace").waitFor();
    result.compatibility.guardedOlderApi = { briefFallback: true, detailOpen: true };
  });

  await withVersion("current", "current", async ({ base, page, context }) => {
    const failed = [];
    page.on("requestfailed", request => {
      if (request.url().includes("/api/")) failed.push(new URL(request.url()).pathname.replace(/[a-f0-9]{24}/ig, ":id"));
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 96000, connectionType: "cellular4g",
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(base + "/#dsa/problems");
    await signIn(page);
    await page.getByLabel("Search problems").fill("Koko Eating Bananas");
    await page.getByTitle("Open Problem Workspace").first().click();
    await page.locator(".problem-workspace").waitFor();
    for (let attempt = 1; attempt <= 10; attempt++) {
      await page.waitForLoadState("networkidle");
      const start = performance.now();
      await page.reload({ waitUntil: "commit" });
      await page.locator(".problem-workspace").waitFor();
      result.restoreSamples.push({ attempt, elapsedMs: Math.round(performance.now() - start) });
    }
    await page.waitForLoadState("networkidle");
    result.failedRequests = failed;
    assert.deepEqual(failed, []);
  });
  await writeFile(output, JSON.stringify(result, null, 2) + "\n");
} finally {
  await browser.close();
}
