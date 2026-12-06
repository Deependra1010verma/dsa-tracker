import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import test from "node:test";
import mongoose from "mongoose";

async function startFunction(settings: Record<string, string>) {
  const child = fork(new URL("./fixtures/vercel-function.mjs", import.meta.url), [], {
    execArgv: ["--import", "tsx"],
    env: {
      PATH: process.env.PATH, NODE_ENV: "production", VERCEL: "1",
      USERNAME: "original-user", PASSWORD: "synthetic-only",
      LOGIN_USERNAME: "other-alias", LOGIN_PASSWORD: "other-password",
      DSA_DEMO: "1", ...settings,
    },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  const port = await new Promise<number>((resolve, reject) => {
    child.once("message", (value) => resolve(Number(value)));
    child.once("error", reject);
    child.once("exit", () => reject(new Error("Fixture exited before listening")));
  });
  return {
    base: "http://127.0.0.1:" + port + "/api",
    async close() {
      const stopped = once(child, "exit");
      child.disconnect();
      await stopped;
    },
  };
}

function loginRequest(base: string, credentials = { username: "original-user", password: "synthetic-only" }) {
  return fetch(base + "/auth/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(credentials),
  });
}

async function signIn(base: string) {
  const response = await loginRequest(base);
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie") || "";
  for (const flag of ["__Host-dsa_session=", "HttpOnly", "SameSite=Strict", "Secure", "Path=/"])
    assert.ok(cookie.includes(flag), flag);
  return cookie.split(";")[0];
}

test("Preview refuses a production-only database binding and missing target metadata fails closed", async () => {
  for (const target of ["preview", "staging", ""]) {
    const host = await startFunction({
      VERCEL: target ? "1" : "", VERCEL_ENV: target ? "preview" : "",
      VERCEL_TARGET_ENV: target, MONGODB_URI: "mongodb://127.0.0.1:1/unselected",
    });
    try {
      const response = await fetch(host.base + "/health");
      assert.equal(response.status, 503);
      if (target) {
        assert.equal((await response.json()).databaseReady, false);
        const login = await loginRequest(host.base);
        assert.equal(login.status, 503);
        assert.equal(login.headers.get("set-cookie"), null);
        assert.equal((await fetch(host.base + "/problems")).status, 401);
      } else {
        assert.equal((await response.json()).message, "Vercel deployment environment is unavailable.");
      }
    } finally {
      await host.close();
    }
  }
});

test("Vercel Production and Preview deny demo and empty credential sign-ins", async () => {
  for (const VERCEL_ENV of ["production", "preview"]) {
    const host = await startFunction({ VERCEL_ENV });
    try {
      const status = await (await fetch(host.base + "/auth/status")).json();
      assert.equal(status.demo, false);
      assert.equal(status.temporary, false);
      const demo = await fetch(host.base + "/auth/demo", { method: "POST" });
      assert.equal(demo.status, 404);
      assert.equal(demo.headers.get("set-cookie"), null);
      const empty = await loginRequest(host.base, { username: "", password: "" });
      assert.equal(empty.status, 401);
      assert.equal(empty.headers.get("set-cookie"), null);
      const health = await fetch(host.base + "/health");
      assert.equal(health.status, 503);
      assert.equal((await health.json()).storageMode, "mongo");
    } finally {
      await host.close();
    }
  }
});

test("an unreachable configured database returns 503 and issues no session", async () => {
  const host = await startFunction({ VERCEL_ENV: "production", MONGODB_URI: "mongodb://127.0.0.1:1/unreachable_fixture" });
  try {
    const login = await loginRequest(host.base);
    assert.equal(login.status, 503);
    assert.equal(login.headers.get("set-cookie"), null);
  } finally {
    await host.close();
  }
});

test("environment selection and original authentication aliases remain compatible", async () => {
  process.env.NODE_ENV = "test";
  const { resolveConfig } = await import("../src/api/config");
  const shared = {
    MONGODB_URI: "production-fixture", PREVIEW_MONGODB_URI: "preview-fixture",
    LOGIN_USERNAME: "alias-user", LOGIN_PASSWORD: "alias-password", SESSION_SECRET: "alias-key",
  };
  for (const [target, expected] of [
    ["production", "production-fixture"], ["preview", "preview-fixture"],
    ["development", "preview-fixture"], ["custom", "preview-fixture"], ["", ""],
  ]) {
    const config = resolveConfig({ ...shared, VERCEL: "1", VERCEL_ENV: target });
    assert.equal(config.mongoUri, expected);
    assert.equal(config.demo, false);
    assert.equal(config.username, "alias-user");
    assert.equal(config.password, "alias-password");
    assert.equal(config.signingSecret, "alias-key");
  }
  const original = resolveConfig({ ...shared, USERNAME: "prior", PASSWORD: "prior-password", JWT_SECRET: "prior-key" });
  assert.equal(original.username, "prior");
  assert.equal(original.password, "prior-password");
  assert.equal(original.signingSecret, "prior-key");
  assert.equal(resolveConfig({ PASSWORD: "only-password" }).configured, false);
  assert.equal(resolveConfig({ LOGIN_USERNAME: "name", PASSWORD: "legacy" }).signingSecret, "legacy");
  assert.equal(resolveConfig({ DSA_DEMO: "1" }).demo, true);
  assert.equal(resolveConfig({ NODE_ENV: "development" }).demo, true);
  assert.equal(resolveConfig({ NODE_ENV: "development", DSA_DEMO: "0" }).demo, false);
  assert.equal(resolveConfig({ NODE_ENV: "development", LOGIN_USERNAME: "partial" }).demo, false);
  assert.equal(resolveConfig({ NODE_ENV: "development", DSA_DEMO: "1", MONGODB_URI: "fixture" }).demo, false);
  assert.equal(resolveConfig({ NODE_ENV: "production", DSA_DEMO: "1" }).demo, false);
  assert.equal(resolveConfig({ NODE_ENV: "development", RAILWAY_ENVIRONMENT: "test", DSA_DEMO: "1" }).demo, false);
});

const localPort = process.env.DSA_TEST_MONGO_PORT;
if (localPort && (!/^\d+$/.test(localPort) || +localPort < 1 || +localPort > 65535))
  throw new Error("Expected a disposable local MongoDB port");

test("production cold starts preserve legacy records and Preview uses a separate database", { skip: !localPort }, async () => {
  const root = "mongodb://127.0.0.1:" + localPort + "/qa_" + randomUUID().replaceAll("-", "");
  const settings = { MONGODB_URI: root + "_production_fixture", PREVIEW_MONGODB_URI: root + "_preview_fixture" };
  const conn = await mongoose.createConnection(settings.MONGODB_URI).asPromise();
  const db = conn.db!;
  const topic = new mongoose.Types.ObjectId(), problem = new mongoose.Types.ObjectId();
  const when = new Date("2023-03-02T09:00:00Z");
  const records = {
    topics: [{ _id: topic, slug: "foundation", name: "Custom foundation", updatedAt: when }],
    problems: [
      { _id: problem, topic, title: "Palindrome Number", status: "solved", shortNote: "old notes", codeSnippet: "old code", isPinned: true, rating: 8, revisionCount: 4, nextRevisionAt: when, updatedAt: when },
      { _id: new mongoose.Types.ObjectId(), problemKey: "foundation:palindrome-number", topic, title: "Palindrome Number", longNote: "other instance" },
    ],
    activities: [{ _id: new mongoose.Types.ObjectId(), topic, problem, kind: "solved", occurredAt: when }],
    generalnotes: [{ _id: new mongoose.Types.ObjectId(), title: "Personal note", content: "Edited content" }],
    deletedproblems: [{ _id: new mongoose.Types.ObjectId(), originalId: String(new mongoose.Types.ObjectId()), document: { topic: { _id: topic, slug: "foundation" }, title: "Reverse Integer" } }],
  };
  try {
    for (const [name, rows] of Object.entries(records)) await db.collection(name).insertMany(rows);
    await db.collection("topics").createIndex({ name: 1 });
    let cookie = "", firstCount = 0;
    for (let pass = 0; pass < 2; pass++) {
      const host = await startFunction({ ...settings, VERCEL_ENV: "production" });
      try {
        const health = await fetch(host.base + "/health");
        assert.equal(health.status, 200);
        assert.equal((await health.json()).storageMode, "mongo");
        assert.equal((await fetch(host.base + "/auth/demo", { method: "POST" })).status, 404);
        if (!cookie) cookie = await signIn(host.base);
        // A fresh function instance must accept the previous instance's session.
        const list = await fetch(host.base + "/problems?set=set1&search=Palindrome%20Number", { headers: { cookie } });
        assert.equal(list.status, 200);
        assert.ok((await list.json()).problems.some((row: { _id: string }) => row._id === String(problem)));
        const topics = await (await fetch(host.base + "/topics?set=set1", { headers: { cookie } })).json();
        assert.ok(topics.topics.some((row: { _id: string; solvedCount: number }) => row._id === String(topic) && row.solvedCount === 1));
        for (const [name, rows] of Object.entries(records))
          for (const row of rows)
            assert.deepEqual(await db.collection(name).findOne({ _id: row._id }), row);
        assert.ok((await db.collection("topics").indexes()).some((index) => index.name === "name_1"));
        assert.equal(await db.collection("problems").countDocuments({ topic, title: "Reverse Integer" }), 0);
        const count = await db.collection("problems").countDocuments();
        if (pass === 0) { assert.ok(count > 900); firstCount = count; }
        else assert.equal(count, firstCount);
      } finally { await host.close(); }
    }
    const noLogin = await startFunction({ ...settings, VERCEL_ENV: "preview", USERNAME: "", LOGIN_USERNAME: "" });
    try {
      assert.equal((await fetch(noLogin.base + "/health")).status, 503);
      const previewDatabase = new URL(settings.PREVIEW_MONGODB_URI).pathname.slice(1);
      assert.ok(!(await conn.listDatabases()).databases.some(({ name }) => name === previewDatabase));
    } finally { await noLogin.close(); }

    const preview = await startFunction({ ...settings, VERCEL_ENV: "preview" });
    try {
      assert.equal((await fetch(preview.base + "/health")).status, 200);
      assert.equal((await fetch(preview.base + "/auth/demo", { method: "POST" })).status, 404);
      assert.equal((await fetch(preview.base + "/auth/check", { headers: { cookie } })).status, 401);
      const previewConn = await mongoose.createConnection(settings.PREVIEW_MONGODB_URI).asPromise();
      try {
        assert.ok(await previewConn.db!.collection("problems").countDocuments() > 900);
        assert.equal(await previewConn.db!.collection("problems").countDocuments({ _id: problem }), 0);
        assert.equal(await previewConn.db!.collection("activities").countDocuments(), 0);
        assert.equal(await previewConn.db!.collection("generalnotes").countDocuments({ title: "Graph review checklist" }), 0);
        assert.equal(await db.collection("problems").countDocuments(), firstCount);
      } finally { await previewConn.close(); }
    } finally { await preview.close(); }
  } finally { await conn.close(); }
});
