import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { after, before, test } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// Ignore the developer's .env and generate a fresh database name for an optional disposable local mongod.
const port = process.env.DSA_TEST_MONGO_PORT;
if (port && !/^\d{1,5}$/.test(port))
  throw new Error("Expected a local test port");
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "",
  USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "", PREVIEW_MONGODB_URI: "",
  RAILWAY_ENVIRONMENT: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  MONGODB_URI: port
    ? `mongodb://127.0.0.1:${port}/qa_${randomUUID().replaceAll("-", "")}`
    : "",
  LOGIN_USERNAME: "fixture",
  LOGIN_PASSWORD: randomUUID(),
  DSA_DEMO: "",
});
let base: string, cookie: string, server: Server, topicId: string;
const request = (path: string, method = "GET", body?: unknown, auth = true, headers?: Record<string, string>) =>
  fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(auth ? { cookie } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
before(async () => {
  const { default: app } = await import("../src/api/index");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  const login = await request(
    "/auth/login",
    "POST",
    { username: "fixture", password: process.env.LOGIN_PASSWORD },
    false,
  );
  assert.equal(login.status, 200);
  const value = login.headers.get("set-cookie")!;
  assert.match(value, /HttpOnly/);
  assert.match(value, /SameSite=Strict/);
  cookie = value.split(";")[0];
  topicId = (await (await request("/topics?set=set2")).json()).topics[0]._id;
});
after(async () => {
  if (server) await new Promise<void>((done) => server.close(() => done()));
  const { default: mongoose } = await import("mongoose");
  await mongoose.disconnect();
});

test("a signed-in workspace is required for every data route", async () => {
  for (const path of [
    "/topics",
    "/problems",
    "/activity",
    "/stats",
    "/general-notes",
    "/auth/check",
  ]) {
    assert.equal(
      (await request(path, "GET", undefined, false)).status,
      401,
      path,
    );
  }
  assert.equal((await request("/auth/check")).status, 200);
  assert.equal(
    (await (await request("/health")).json()).storageMode,
    port ? "mongo" : "memory",
  );
  const logout = await request("/auth/logout", "POST");
  assert.match(
    logout.headers.get("set-cookie") || "",
    /Expires=Thu, 01 Jan 1970/,
  );
});

test("adding a problem derives its set from the topic and validates edits", async () => {
  const create = await request("/problems", "POST", {
    title: "QA contract",
    topicId,
    platformName: "LeetCode",
    platformUrl: "https://leetcode.com/problems/sqrtx/",
  });
  assert.equal(create.status, 201);
  const { problem } = await create.json();
  assert.equal(problem.status, "unsolved");
  for (const set of ["set1", "set2"]) {
    const rows = await (
      await request("/problems?search=QA%20contract&set=" + set)
    ).json();
    assert.equal(
      rows.problems.some((p: { _id: string }) => p._id === problem._id),
      set === "set2",
    );
  }
  assert.equal(
    (
      await request("/problems/" + problem._id, "PATCH", {
        difficulty: "Unknown",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/problems/" + problem._id, "PATCH", {
        platformUrl: "file:///tmp/sample",
      })
    ).status,
    400,
  );
  assert.equal(
    (await request("/problems/" + problem._id + "/snooze", "POST", { days: 1 }))
      .status,
    409,
  );
  const saved = await (
    await request("/problems/" + problem._id, "PATCH", {
      status: "solved",
      shortNote: "A confirmed edit",
      isPinned: true,
      srsIntervals: [2, 5],
    })
  ).json();
  assert.equal(saved.problem.shortNote, "A confirmed edit");
  assert.ok(
    Date.parse(saved.problem.nextRevisionAt) - Date.now() > 1.8 * 86400000,
  );
  const rescheduled = await request("/problems/reschedule-all", "POST", {
    srsIntervals: [1, 3],
  });
  assert.equal(rescheduled.status, 200);
  const overdue = new Date(Date.now() - 7 * 86400000).toISOString();
  await request("/problems/" + problem._id, "PATCH", {
    nextRevisionAt: overdue,
  });
  const snoozed = await (
    await request("/problems/" + problem._id + "/snooze", "POST", { days: 1 })
  ).json();
  assert.ok(
    Date.parse(snoozed.problem.nextRevisionAt) > Date.now() + 0.9 * 86400000,
  );
  const reviews = await Promise.all(
    [1, 2].map(() =>
      request("/problems/" + problem._id + "/revision", "POST", {
        srsIntervals: [2, 5],
      }),
    ),
  );
  assert.deepEqual(reviews.map((r) => r.status).sort(), [200, 409]);
  const load = await (await request("/problems/" + problem._id)).json();
  assert.equal(load.problem.revisionCount, 1);
  const confidence = await request("/problems/" + problem._id, "PATCH", { confidence: "needs-practice", status: "revisit" });
  assert.equal(confidence.status, 200);
  const reassessed = (await confidence.json()).problem;
  assert.equal(reassessed.revisionCount, 1);
  assert.equal(reassessed.confidence, "needs-practice");
  assert.ok(Date.parse(reassessed.nextRevisionAt) <= Date.now());
  assert.equal((await request("/problems/" + problem._id, "PATCH", { confidence: 7 })).status, 400);
  const page = await (await request("/activity?set=set2&limit=1")).json();
  assert.equal(page.activities.length, 1);
  const last = page.activities[0];
  assert.equal(page.nextCursor, last.occurredAt + "|" + last._id);
  const next = await (
    await request(
      "/activity?set=set2&limit=1&cursor=" +
        encodeURIComponent(last.occurredAt + "|" + last._id),
    )
  ).json();
  assert.notEqual(next.activities[0]._id, last._id);
  const stats = await (await request("/stats?set=set2")).json();
  assert.ok(stats.stats.revisitProblems >= 1);
  assert.equal(
    (await request("/problems/" + problem._id, "DELETE")).status,
    200,
  );
  assert.equal((await request("/problems/" + problem._id)).status, 404);
});

test("study notes support create, edit, pin, read and delete", async () => {
  assert.equal((await request("/general-notes", "POST", {})).status, 400);
  const { note } = await (
    await request("/general-notes", "POST", {
      title: "Integration note",
      content: "Base case",
    })
  ).json();
  assert.equal(
    (await request("/general-notes/" + note._id, "PATCH", { tags: 4 })).status,
    400,
  );
  await request("/general-notes/" + note._id, "PATCH", {
    isPinned: true,
    content: "Updated",
  });
  const { notes } = await (await request("/general-notes")).json();
  assert.equal(
    notes.find((n: { _id: string }) => n._id === note._id).content,
    "Updated",
  );
  assert.equal(
    (await request("/general-notes/" + note._id, "DELETE")).status,
    200,
  );
});

test("the Vite development proxy preserves the browser origin for login", async () => {
  const { createServer } = await import("vite");
  const previousPort = process.env.PORT;
  process.env.PORT = new URL(base).port;
  const vite = await createServer({
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0, watch: null, ws: false },
  });
  try {
    await vite.listen();
    const origin = "http://127.0.0.1:" + (vite.httpServer!.address() as AddressInfo).port;
    const login = await fetch(origin + "/api/auth/login", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ username: "fixture", password: process.env.LOGIN_PASSWORD }),
    });
    assert.equal(login.status, 200);
    assert.match(login.headers.get("set-cookie") || "", /^dsa_session=/);
  } finally {
    if (previousPort === undefined) delete process.env.PORT;
    else process.env.PORT = previousPort;
    await vite.close();
  }
});

test("expired sessions and mismatched write origins cannot mutate progress", async () => {
  const wrong = new URL(base);
  wrong.protocol = "https:";
  const denied = await request("/auth/logout", "POST", undefined, true, { origin: wrong.origin });
  assert.equal(denied.status, 403);
  const realNow = Date.now;
  Date.now = () => realNow() + 13 * 60 * 60 * 1000;
  try {
    assert.equal((await request("/problems")).status, 401);
  } finally {
    Date.now = realNow;
  }
});

test("practice data stays separate for the same problem across curricula", async () => {
  const loadSet = async (set: number) => {
    const { problems } = await (await request("/problems?set=set" + set + "&search=Two%20Sum")).json();
    return problems.find((problem: { title: string }) => problem.title === "Two Sum");
  };
  const first = await loadSet(1);
  const second = await loadSet(2);
  assert.notEqual(first._id, second._id);
  const revision = await request(`/problems/${first._id}/revision`, "POST");
  assert.equal(revision.status, 409);
  assert.equal((await loadSet(1)).status, "unsolved");
  const solved = await request(`/problems/${first._id}`, "PATCH", { status: "solved", solvedAt: null });
  assert.equal(solved.status, 200);
  assert.ok((await solved.json()).problem.solvedAt);
  assert.equal((await loadSet(2)).updatedAt, second.updatedAt);

  const emit = (occurredAt: string, timeZone = "Asia/Kolkata") =>
    request("/activity", "POST", { problemId: first._id, topicId: first.topic._id, kind: "revision", occurredAt },
      true, { "x-study-time-zone": timeZone });
  const dates = ["2025-01-01T18:29:00Z", "2025-01-01T18:31:00Z", "2025-01-02T00:00:00Z"];
  const events = [];
  for (const date of dates) {
    const response = await emit(date);
    assert.equal(response.status, 200);
    events.push((await response.json()).activity._id);
  }
  assert.notEqual(events[0], events[1]); // 23:59 and 00:01 in Kolkata on one UTC date
  assert.equal(events[1], events[2]); // Two different UTC dates on one Kolkata date
  assert.equal((await emit(dates[0], "Invalid/Zone")).status, 400);
});

test("login failures are limited by the server", async () => {
  for (let i = 0; i < 8; i++)
    assert.equal(
      (
        await request(
          "/auth/login",
          "POST",
          { username: "fixture", password: "incorrect" },
          false,
        )
      ).status,
      401,
    );
  const limited = await request("/auth/login", "POST", {}, false);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
});
