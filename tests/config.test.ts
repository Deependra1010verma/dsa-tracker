import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";

test("a hosted workspace with missing configuration refuses access and reports unavailable storage", async () => {
  Object.assign(process.env, {
    DOTENV_CONFIG_PATH: "/dev/null",
    NODE_ENV: "production",
    VERCEL: "1", VERCEL_ENV: "production", VERCEL_TARGET_ENV: "",
    PREVIEW_MONGODB_URI: "", JWT_SECRET: "", SESSION_SECRET: "",
    MONGODB_URI: "",
    LOGIN_USERNAME: "",
    LOGIN_PASSWORD: "",
    USERNAME: "",
    PASSWORD: "",
    DSA_DEMO: "1",
  });
  const { default: app } = await import("../src/api/index");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const status = await (await fetch(base + "/api/auth/status")).json();
    assert.equal(status.demo, false);
    assert.equal(status.isConfigured, false);
    const health = await fetch(base + "/api/health");
    assert.equal(health.status, 503);
    assert.equal((await health.json()).databaseReady, false);
    assert.equal(
      (await fetch(base + "/api/auth/login", { method: "POST" })).status,
      503,
    );
    assert.equal((await fetch(base + "/api/problems")).status, 503);
    const demo = await fetch(base + "/api/auth/demo", { method: "POST" });
    assert.equal(demo.status, 404);
    assert.equal(demo.headers.get("set-cookie"), null);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
