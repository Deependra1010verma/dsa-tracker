// Run from the repository root after npm run build. Uses only generated loopback
// storage and records timings, sizes and operation names. No request bodies.
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

const paths = [
  "auth/check", "career/home", "career", "tutor", "knowledge?subject=db",
  "topics?set=set1", "problems?brief=1&set=set1", "activity?limit=5000&set=set1",
  "general-notes", "discovery", "dsa-evidence/summary", "interviews/recommendation",
  "engineering", "theory", "backup",
];
const cleanPath = path => path.replace(/[a-f\d]{24}/ig, ":id");
const time = () => performance.now();
const round = n => Math.round(n * 10) / 10;
const worker = process.argv.includes("--worker");
const localhost = "127.0.0.1";

if (worker) {
  const start = time();
  const [{ default: app }, { default: mongoose }] = await Promise.all([
    import("../../../dist/api/index.js"), import("mongoose"),
  ]);
  const importMs = round(time() - start);
  const timings = [];
  const scope = new AsyncLocalStorage();
  const installMonitoring = () => {
    const client = mongoose.connection.getClient();
    client.monitorCommands = true;
    const operations = new Map();
    const allowed = new Set(["find", "aggregate", "distinct", "getMore", "insert", "update", "delete", "findAndModify", "count"]);
    client.on("commandStarted", event => {
      const request = scope.getStore();
      if (!request || !allowed.has(event.commandName)) return;
      const collection = event.command[event.commandName];
      operations.set(event.requestId, {
        request, name: event.commandName + ":" + (typeof collection === "string" ? collection : "-"),
      });
    });
    for (const type of ["commandSucceeded", "commandFailed"]) client.on(type, event => {
      const operation = operations.get(event.requestId);
      if (!operation) return;
      const cursor = event.reply?.cursor;
      operation.request.commands.push({
        op: operation.name, ms: round(event.duration),
        returned: cursor?.firstBatch?.length ?? cursor?.nextBatch?.length ?? null,
        failed: type === "commandFailed",
      });
      operations.delete(event.requestId);
    });
  };
  const server = createServer((request, response) => {
    const path = cleanPath(new URL(request.url, "http://localhost").pathname);
    if (!path.startsWith("/api/")) return app(request, response);
    const row = { path, method: request.method, commands: [] };
    const started = time();
    response.on("finish", () => timings.push({
      ...row, ms: round(time() - started), status: response.statusCode,
    }));
    scope.run(row, () => app(request, response));
  });
  server.listen(0, localhost);
  await once(server, "listening");
  process.on("message", type => {
    if (type === "monitor") installMonitoring();
    process.send({ timings: timings.splice(0), rssBytes: process.memoryUsage().rss });
  });
  process.on("disconnect", async () => {
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
    await mongoose.disconnect();
    process.exit(0);
  });
  process.send({ port: server.address().port, importMs, readyToListenMs: round(time() - start) });
} else {
  await main();
}

async function main() {
  const { chromium } = await import("playwright-core");
  const { default: mongoose } = await import("mongoose");
  const output = process.argv[2];
  assert.ok(output, "Supply a path for JSON results.");
  const port = process.env.B48_MONGO_PORT;
  assert.match(port ?? "", /^\d{1,5}$/);
  const host = localhost + ":" + port;
  const diagnostic = process.argv.includes("--diagnostic");
  const filter = process.argv.find(value => value.startsWith("--profiles="))?.split("=")[1].split(",");
  const name = "batch48a_" + randomUUID().replaceAll("-", "");
  const uri = "mongodb://" + host + "/" + name;
  const conn = await mongoose.createConnection(uri).asPromise();
  const hello = await conn.db.admin().command({ hello: 1 });
  assert.ok(hello.isWritablePrimary && hello.primary === host && hello.hosts.length === 1);
  assert.equal(await conn.db.collection("problems").estimatedDocumentCount(), 0);
  const username = "benchmark-account", password = randomUUID();
  const artifacts = {
    format: 1, captureUTC: new Date().toISOString(), node: process.version,
    samples: [], failedJourneys: [], coldProcess: [], api: {}, queryPlans: {}, indexes: {}, diagnostic, environment: process.platform + "/" + process.arch,
  };
  const running = new Set();
  async function startServer(mode) {
    const begin = time();
    const child = fork(new URL(import.meta.url), ["--worker"], {
      env: {
        PATH: process.env.PATH, TZ: "UTC", DOTENV_CONFIG_PATH: "/dev/null",
        NODE_ENV: mode === "demo" ? "development" : "test",
        DSA_DEMO: mode === "demo" ? "1" : "0",
        MONGODB_URI: mode === "mongo" ? uri + (diagnostic ? "?monitorCommands=true" : "") : "",
        LOGIN_USERNAME: mode === "mongo" ? username : "",
        LOGIN_PASSWORD: mode === "mongo" ? password : "",
      },
      stdio: ["ignore", "inherit", "inherit", "ipc"],
    });
    running.add(child);
    const [{ port: workerPort, ...times }] = await once(child, "message");
    const base = "http://" + localhost + ":" + workerPort;
    const startHealth = time();
    const health = await fetch(base + "/api/health", { headers: { Connection: "close" }, signal: AbortSignal.timeout(25_000) });
    assert.equal(health.status, 200);
    const result = await health.json();
    assert.equal(result.storageMode, mode === "demo" ? "memory" : "mongo");
    artifacts.coldProcess.push({
      mode, firstSeed: mode === "mongo" && artifacts.coldProcess.filter(row => row.mode === mode).length === 0,
      spawnToListenMs: round(startHealth - begin), healthMs: round(time() - startHealth), ...times,
    });
    return {
      base,
      drain: async type => {
        const message = once(child, "message");
        child.send(type);
        return (await message)[0];
      },
      close: async () => {
        const exit = once(child, "exit");
        child.disconnect();
        const deadline = setTimeout(() => child.kill(), 5000);
        try { await exit; } finally { clearTimeout(deadline); }
        running.delete(child);
      },
    };
  }
  let browser;
  try {
    for (let i = 0; i < 5; i++) await (await startServer("mongo")).close();
    const mongo = await startServer("mongo");
    await mongo.drain("monitor");
    const db = conn.db;
    const seeded = await db.collection("problems").countDocuments();
    assert.equal(seeded, 938);
    artifacts.dataset = { problems: seeded, baselineActivities: await db.collection("activities").countDocuments() };
    artifacts.api.seeded = await apiPass(mongo, username, password);
    await writeFile(output, JSON.stringify(artifacts, null, 2) + "\n");
    browser = await chromium.launch({ channel: "chrome" });
    artifacts.chrome = browser.version();
    const profiles = [
      { id: "desktop", width: 1366, height: 900, samples: 7 },
      { id: "tablet", width: 820, height: 1024, samples: 5 },
      { id: "phone", width: 390, height: 844, samples: 5 },
      { id: "slow-phone", width: 390, height: 844, samples: 5, slow: true },
    ];
    artifacts.profiles = diagnostic ? [] : profiles.filter(profile => !filter || filter.includes(profile.id));
    if (diagnostic) {
      assert.ok(artifacts.api.seeded.profile.timings.some(row => row.commands.length > 0),
        "Expected Mongo driver command monitoring on the disposable client.");
      artifacts.domCommit = await focusedCommit(browser, mongo.base, username, password);
    }
    for (const profile of artifacts.profiles) {
      let complete = 0;
      for (let sample = 0; complete < profile.samples && sample < profile.samples + 2; sample++) {
        let session;
        try {
          session = await browserPass(browser, mongo.base, profile, username, password, sample, artifacts.samples, output, artifacts);
          if (profile.id === "desktop" && sample === 0)
            artifacts.memoryCycles = await cycleMemory(session.page, session.cdp);
          complete++;
        } catch (error) {
          if (!artifacts.failedJourneys.some(row => row.profile === profile.id && row.sample === sample))
            throw error;
        } finally {
          await session?.context.close();
        }
      }
      console.log("Browser profile", profile.id, "completed", complete);
      await writeFile(output, JSON.stringify(artifacts, null, 2) + "\n");
    }
    if (!diagnostic && (!filter || filter.includes("demo"))) {
      const demo = await startServer("demo");
      for (let i = 0; i < 5; i++) {
        const profile = { ...profiles[0], id: "demo", demo: true };
        const session = await browserPass(browser, demo.base, profile, "", "", i, artifacts.samples, output, artifacts);
        await session.context.close();
      }
      await demo.close();
    }
    artifacts.browserServer = await mongo.drain("read");

    // Fixed-size synthetic history. Seeded IDs come from this disposable DB.
    const problems = await db.collection("problems").find({ problemSet: "set1" }).project({ topic: 1 }).toArray();
    assert.equal(db.databaseName, name);
    const now = Date.now();
    for (let batch = 0; batch < 12; batch++) {
      await db.collection("activities").insertMany(Array.from({ length: 1000 }, (_, index) => {
        const step = batch * 1000 + index;
        const p = problems[step % problems.length];
        return { problem: p._id, topic: p.topic, kind: "solved", occurredAt: new Date(now - step * 3600000) };
      }));
    }
    await db.collection("generalnotes").insertMany(Array.from({ length: 80 }, (_, index) => ({
      title: "Synthetic note " + index, content: "Generated benchmark content. ".repeat(256),
      tags: [], category: "Other", updatedAt: new Date(now - index * 1000),
    })));
    artifacts.dataset.growth = { activities: await db.collection("activities").countDocuments(), notes: await db.collection("generalnotes").countDocuments() };
    artifacts.api.growth = await apiPass(mongo, username, password, ["backup"].concat(paths.filter(path => path !== "backup")));
    const topicIds = [...new Map(problems.map(row => [String(row.topic), row.topic])).values()];
    const jobs = [
      ["problemSet1", "problems", { problemSet: "set1" }, { roadmapSectionOrder: 1, roadmapOrder: 1, isPinned: -1, priority: -1, updatedAt: -1 }],
      ["briefByTopic", "problems", { problemSet: "set1", topic: topicIds[0] }, { roadmapSectionOrder: 1, roadmapOrder: 1, isPinned: -1, priority: -1, updatedAt: -1 }],
      ["legacySet1", "problems", { problemSet: { $in: ["set1", null] } }, { roadmapSectionOrder: 1, roadmapOrder: 1, isPinned: -1, priority: -1, updatedAt: -1 }],
      ["recentActivity", "activities", { occurredAt: { $gte: new Date(now - 8 * 86400000) } }, {}],
      ["activityPage", "activities", { topic: { $in: topicIds } }, { occurredAt: -1, _id: -1 }, 5000],
      ["notes", "generalnotes", { deletedAt: null }, { isPinned: -1, updatedAt: -1 }],
      ["discovery", "problems", { isSeeded: true }, {}],
    ];
    function plan(out) {
      const stages = new Set(), indexes = new Set();
      function visit(item) {
        if (!item || typeof item !== "object") return;
        if (item.stage) stages.add(item.stage);
        if (item.indexName) indexes.add(item.indexName);
        for (const value of Object.values(item)) if (typeof value === "object") visit(value);
      }
      visit(out.queryPlanner?.winningPlan ?? out.stages?.[0]?.$cursor?.queryPlanner?.winningPlan);
      const stats = out.executionStats ?? out.stages?.[0]?.$cursor?.executionStats;
      return { stages: [...stages], indexes: [...indexes], documents: stats?.totalDocsExamined,
        keys: stats?.totalKeysExamined, returned: stats?.nReturned, ms: stats?.executionTimeMillis };
    }
    for (const [label, collection, filter, sort, limit] of jobs) {
      let cursor = db.collection(collection).find(filter).sort(sort);
      if (limit) cursor = cursor.limit(limit);
      artifacts.queryPlans[label] = plan(await cursor.explain("executionStats"));
    }
    artifacts.queryPlans.activityMaxByProblem = plan(await db.collection("activities")
      .aggregate([{ $group: { _id: "$problem", at: { $max: "$occurredAt" } } }]).explain("executionStats"));
    for (const col of await db.listCollections({}, { nameOnly: true }).toArray())
      artifacts.indexes[col.name] = (await db.collection(col.name).indexes()).map(index => ({
        name: index.name, key: index.key, unique: index.unique ?? false, ttlSeconds: index.expireAfterSeconds,
      }));
    await mongo.close();
    await writeFile(output, JSON.stringify(artifacts, null, 2) + "\n");
  } finally {
    await browser?.close();
    for (const child of running) {
      const exit = once(child, "exit");
      if (child.connected) child.disconnect();
      if (child.exitCode === null) await exit;
    }
    // The ephemeral replica controller removes its own storage at shutdown.
    await conn.close();
  }
}

async function apiPass(server, username, password, requested = paths) {
  const login = await fetch(server.base + "/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  await server.drain("read");
  const results = {};
  for (const path of requested) {
    results[path] = [];
    for (let index = 0; index < 11; index++) {
      const start = time();
      const response = await fetch(server.base + "/api/" + path, { headers: { cookie } });
      const ttfb = round(time() - start);
      const body = await response.arrayBuffer();
      results[path].push({ status: response.status, ttfb, ms: round(time() - start), bytes: body.byteLength });
    }
  }
  const profile = await server.drain("read");
  const concurrency = {};
  for (const path of ["career/home", "career", "tutor", "activity?limit=5000&set=set1"]) {
    const start = time();
    const responses = await Promise.all(Array.from({ length: 4 }, async () => {
      const response = await fetch(server.base + "/api/" + path, { headers: { cookie } });
      await response.arrayBuffer();
      return { ms: round(time() - start), status: response.status };
    }));
    concurrency[path] = responses;
  }
  return { results, profile, concurrency };
}

async function browserPass(browser, base, profile, username, password, sample, samples, output, artifacts) {
  const context = await browser.newContext({
    viewport: { width: profile.width, height: profile.height },
    isMobile: profile.width === 390, hasTouch: profile.width < 1181, reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(18_000);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  if (profile.slow) {
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 96000, connectionType: "cellular4g",
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(2000);
    const observed = globalThis.audit48 = { lcp: [], shifts: [], long: [] };
    for (const [type, field] of [["largest-contentful-paint", "lcp"], ["layout-shift", "shifts"], ["longtask", "long"]]) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) observed[field].push([e.startTime, e.duration, e.value ?? 0]);
      }).observe({ type, buffered: true });
    }
  });
  const pending = new Set();
  let events = [];
  const sameOrigin = request => request.url().startsWith(base + "/");
  page.on("request", request => { if (sameOrigin(request)) pending.add(request); });
  page.on("requestfinished", request => {
    if (pending.delete(request)) events.push([request.method(), cleanPath(new URL(request.url()).pathname), "finished"]);
  });
  page.on("requestfailed", request => {
    if (pending.delete(request)) events.push([request.method(), cleanPath(new URL(request.url()).pathname), "failed"]);
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.name));
  const button = name => page.getByRole("button", { name, exact: true });
  const ready = selector => page.locator(selector).first().waitFor();
  const metrics = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(item => [item.name, item.value]));
  const cursor = () => page.evaluate(() => ({ origin: performance.timeOrigin, start: performance.now() })).catch(() => ({}));
  async function settle() {
    for (let check = 0; check < 60; check++) {
      const seen = events.length;
      await delay(100);
      if (events.length === seen && pending.size === 0) return;
    }
  }
  async function journey(label, action, wait, navigation = false) {
    await settle();
    events = [];
    const origin = navigation ? {} : await cursor();
    const metricsBefore = await metrics();
    const start = time();
    try {
      await action();
      await wait();
    } catch (error) {
      const failure = {
        profile: profile.id, sample, journey: label, ms: round(time() - start),
        error: error.name, failedRequests: events.filter(row => row[2] === "failed").map(row => row.slice(0, 2)),
      };
      artifacts.failedJourneys.push(failure);
      console.error("Browser journey failed", failure);
      await context.close();
      await writeFile(output, JSON.stringify(artifacts, null, 2) + "\n");
      throw error;
    }
    const ms = round(time() - start);
    await settle();
    const after = await metrics();
    const detail = await page.evaluate(({ origin, start }) => {
      const nav = origin !== performance.timeOrigin;
      const from = nav ? 0 : start;
      const resources = performance.getEntriesByType("resource").filter(row => row.startTime >= from && new URL(row.name).origin === location.origin);
      const documentEntry = nav ? performance.getEntriesByType("navigation")[0] : null;
      const entries = documentEntry ? [documentEntry, ...resources] : resources;
      const isApi = row => new URL(row.name).pathname.startsWith("/api/");
      const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] || 0), 0);
      const obs = globalThis.audit48;
      let cls = 0, cluster = 0, first = -Infinity, last = -Infinity;
      for (const [at,, value] of obs.shifts.filter(([at]) => at >= from)) {
        if (at - last >= 1000 || at - first >= 5000) { first = at; cluster = 0; }
        last = at;
        cluster += value;
        cls = Math.max(cls, cluster);
      }
      const tasks = obs.long.filter(([at]) => at >= from);
      return {
        ttfb: documentEntry ? documentEntry.responseStart - documentEntry.requestStart : null,
        lcp: nav ? obs.lcp.at(-1)?.[0] ?? null : null, cls,
        longTasks: tasks.length, blockingMs: tasks.reduce((n, [,duration]) => n + Math.max(0, duration - 50), 0),
        requests: entries.length, transfer: sum(entries, "transferSize"), apiTransfer: sum(entries.filter(isApi), "transferSize"),
        jsTransfer: sum(entries.filter(row => /\.m?js$/.test(new URL(row.name).pathname)), "transferSize"),
        zeroTransfer: entries.filter(row => row.transferSize === 0).length,
        api: resources.filter(isApi).map(row => ({
          route: new URL(row.name).pathname.replace(/[a-f\d]{24}/ig, ":id"),
          encodedBytes: row.encodedBodySize,
          startMs: row.startTime - from,
          ms: row.duration,
        })),
      };
    }, origin);
    const delta = field => round(Math.max(0, after[field] - metricsBefore[field]) * 1000);
    samples.push({
      profile: profile.id, sample, journey: label, ms, ...detail,
      scriptMs: delta("ScriptDuration"), layoutMs: delta("LayoutDuration"),
      taskMs: delta("TaskDuration"), heapBytes: after.JSHeapUsedSize,
      pendingAtCutoff: pending.size,
      failures: events.filter(row => row[2] === "failed").map(row => row.slice(0, 2)),
    });
  }
  const goto = hash => page.evaluate(route => { location.hash = route; }, hash);
  await journey("cold-sign-in-page", () => page.goto(base + "/#home", { waitUntil: "commit" }),
    () => profile.demo ? button("Open Demo Workspace").waitFor() : page.getByLabel("Username").waitFor(), true);
  if (!profile.demo) {
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(password);
  }
  await journey(profile.demo ? "demo-start" : "sign-in-to-today",
    () => profile.demo ? button("Open Demo Workspace").click() : page.locator(".auth-form button").click(),
    () => ready(".home-feature"));
  if (profile.demo) return { context, page, cdp };
  await journey("signed-in-refresh", () => page.reload({ waitUntil: "commit" }), () => ready(".home-feature"), true);
  await journey("today-to-dsa", () => button("DSA").click(), () => page.getByLabel("Search problems").waitFor());
  await page.getByLabel("Search problems").fill("Koko Eating Bananas");
  const entry = page.getByTitle("Open Problem Workspace").first();
  await entry.waitFor();
  await journey("problem-detail", () => entry.click(), () => ready(".problem-workspace"));
  await journey("problem-restored-refresh", () => page.reload({ waitUntil: "commit" }), () => ready(".problem-workspace"), true);
  await journey("theory-first", () => goto("#theory"), () => ready(".theory-catalog"));
  await journey("java-objective-first", () => goto("#theory/java/java:types"), () => page.getByLabel("Concept", { exact: true }).waitFor());
  await journey("film-first", () => goto("#theory/indexes/watch"), () => page.getByLabel("Chapter", { exact: true }).waitFor());
  await journey("tutor-first", () => button("Open Study Tutor").click(), () => ready(".tutor-next"));
  await journey("tutor-preference", async () => {
    const response = page.waitForResponse(r => r.url().includes("/api/tutor?") && r.url().includes("minutes=45"));
    await page.getByLabel("Available time").selectOption("45");
    assert.equal((await response).status(), 200);
  }, () => ready(".tutor-next"));
  await journey("tutor-refresh", () => page.reload({ waitUntil: "commit" }), () => ready(".tutor-next"), true);
  await journey("assessment-first", () => goto("#career/assessments"),
    () => page.getByRole("heading", { name: "Build a rehearsal" }).waitFor());
  await journey("investigation-first", () => goto("#engineering?path=investigation"), () => ready(".el-grid"));
  await journey("dsa-interview-first", () => goto("#dsa/interview"), () => button("Start interview").waitFor());
  await journey("career-mission-first", () => goto("#career/mission"), () => ready(".career-hub .cc"));
  await journey("notes-first", () => goto("#notes"), () => page.getByRole("heading", { name: "Reference library" }).waitFor());
  await goto("#revision");
  await button("Analytics").waitFor();
  await journey("analytics", () => button("Analytics").click(), () => ready(".analytics-dashboard"));
  await journey("command-search-first", async () => {
    await page.keyboard.press("Control+k");
    await page.getByRole("searchbox", { name: "Search learning material" }).fill("Koko Eating Bananas");
  }, () => page.locator(".finder-results button").first().waitFor());
  await button("Close").click();
  await page.locator(".workspace-finder").waitFor({ state: "detached" });

  await journey("return-to-theory", () => goto("#theory/java/java:types"), () => page.getByLabel("Concept", { exact: true }).waitFor());
  await journey("return-to-today", () => goto("#home"), () => ready(".home-feature"));
  await journey("return-to-tutor", () => button("Open Study Tutor").click(), () => ready(".tutor-next"));
  assert.deepEqual(errors, []);
  return { context, page, cdp };
}

async function cycleMemory(page, cdp) {
  const result = [];
  for (let cycle = 0; cycle <= 12; cycle++) {
    for (const [hash, selector] of [
      ["#home", ".home-feature"], ["#dsa/problems", ".library-table"], ["#theory/java/java:types", ".java-study-path"],
      ["#engineering", ".el-grid"], ["#career/mission", ".cc"],
    ]) {
      await page.evaluate(route => { location.hash = route; }, hash);
      await page.locator(selector).first().waitFor();
    }
    await delay(250);
    await cdp.send("HeapProfiler.collectGarbage");
    const metrics = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(metric => [metric.name, metric.value]));
    result.push({ cycle, heapBytes: metrics.JSHeapUsedSize, nodes: metrics.Nodes, listeners: metrics.JSEventListeners });
  }
  return result;
}

// A browser-native timing avoids locator polling when diagnosing similar-looking
// Suspense timings across network conditions. These selectors are absent before
// each route switch and reflect a committed route or populated view.
async function focusedCommit(browser, base, username, password) {
  const output = [];
  const targets = [
    ["#theory", ".theory-catalog", "/api/theory"],
    ["#theory/java/java:types", ".java-study-path select[aria-label='Concept']", "/api/theory"],
    ["#theory/indexes/watch", ".film-session .film-play", "/api/theory"],
    ["#tutor", ".tutor-next", "/api/tutor"],
    ["#career/assessments", ".career-body", "/api/career"],
    ["#engineering?path=investigation", ".el-grid", "/api/engineering"],
    ["#theory/java/java:types", ".java-study-path select[aria-label='Concept']", "/api/theory"],
    ["#home", ".home-feature", "/api/career/home"],
    ["#tutor", ".tutor-next", "/api/tutor"],
  ];
  for (let run = 0; run < 5; run++) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: "reduce" });
    await page.goto(base + "/#home");
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.locator(".auth-form button").click();
    await page.locator(".home-feature").waitFor();
    for (const [hash, selector, api] of targets) {
      const result = await page.evaluate(({ hash, selector, api }) => new Promise((resolve, reject) => {
        if (document.querySelector(selector)) {
          reject(Error("Commit selector already present on the preceding route."));
          return;
        }
        const start = performance.now();
        const observer = new MutationObserver(() => {
          if (!document.querySelector(selector)) return;
          observer.disconnect();
          clearTimeout(timeout);
          const commit = performance.now() - start;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const request = performance.getEntriesByType("resource")
              .filter(entry => entry.startTime >= start && new URL(entry.name).pathname === api).at(-1);
            resolve({
              commit, bySecondFrame: performance.now() - start,
              apiStart: request ? request.startTime - start : null,
              apiDuration: request?.duration ?? null,
            });
          }));
        });
        const timeout = setTimeout(() => {
          observer.disconnect();
          reject(Error("Commit selector missing for " + hash));
        }, 15_000);
        observer.observe(document.body, { childList: true, subtree: true });
        location.hash = hash;
      }), { hash, selector, api });
      output.push({ run, hash, ...result });
    }
    await page.context().close();
  }
  return output;
}
