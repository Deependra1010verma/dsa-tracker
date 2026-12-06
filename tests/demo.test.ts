import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("an empty local dotenv gives a separate, populated demo session", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dsa-demo-"));
  const envFile = join(directory, ".env");
  await writeFile(envFile, "");
  Object.assign(process.env, {
    NODE_ENV: "development",
    DOTENV_CONFIG_PATH: envFile,
    VERCEL: "", VERCEL_TARGET_ENV: "", VERCEL_ENV: "", RAILWAY_ENVIRONMENT: "",
    DSA_DEMO: "", MONGODB_URI: "", PREVIEW_MONGODB_URI: "",
    USERNAME: "", PASSWORD: "", LOGIN_USERNAME: "", LOGIN_PASSWORD: "",
    JWT_SECRET: "", SESSION_SECRET: "",
  });
  try {
    const { default: app } = await import("../src/api/index");
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    try {
      const status = await (await fetch(base + "/api/auth/status")).json();
      assert.equal(status.demo, true);
      assert.equal(status.authenticated, false);
      assert.equal((await fetch(base + "/api/problems")).status, 401);
      assert.equal((await fetch(base + "/api/auth/login", { method: "POST" })).status, 503);
      const demo = await fetch(base + "/api/auth/demo", { method: "POST" });
      assert.equal(demo.status, 200);
      const cookie = demo.headers.get("set-cookie")!.split(";")[0];
      assert.match(cookie, /^dsa_demo_session=/);
      const get = async (path: string) => {
        const response = await fetch(base + "/api" + path, { headers: { cookie } });
        assert.equal(response.status, 200);
        return response.json();
      };
      assert.equal((await get("/health")).storageMode, "memory");
      assert.equal((await get("/study-preferences")).preferences, null);
      const save = await fetch(base + "/api/study-preferences", {
        method: "PUT", headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: null,
          values: { weeklyGoal: 5, sessionSize: "short", focus: "roadmap", interviewDate: "" },
        }),
      });
      assert.equal(save.status, 200);
      assert.equal((await get("/study-preferences")).preferences.weeklyGoal, 5);
      const demoBackup = await get("/backup");
      assert.equal(demoBackup.store, "demo");
      assert.equal(demoBackup.records.preferences[0].weeklyGoal, 5);
      for (const set of ["set1", "set2", "set3"]) {
        assert.ok((await get("/stats?set=" + set)).stats.solvedProblems >= 4);
        const { activities } = await get("/activity?set=" + set);
        assert.deepEqual(new Set(activities.map((entry: { kind: string }) => entry.kind)), new Set(["solved", "revision", "revisit"]));
        assert.ok(activities.every((entry: { occurredAt: string }) => +new Date(entry.occurredAt) <= Date.now()));
        assert.ok(new Set(activities.map((entry: { occurredAt: string }) => entry.occurredAt.slice(0, 10))).size > 7);
      }
      const { problem: twoSum } = await get("/problems/demo-problem:arrays:two-sum");
      assert.equal(twoSum.revisionCount, 6);
      assert.ok(twoSum.revisionCompletedAt);
      assert.match(twoSum.shortNote, /complement/);
      assert.match(twoSum.codeSnippet, /unordered_map/);
      assert.ok((await get("/general-notes")).notes.some((note: { title: string }) => note.title === "Graph review checklist"));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
