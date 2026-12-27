import { capstoneRef, coreCapstoneRef } from "../src/api/interview/contract";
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
    "/career/assessment-clock",
    "/tutor",
    "/topics",
    "/problems",
    "/activity",
    "/stats",
    "/general-notes",
    "/dsa-evidence/pattern",
    "/dsa-evidence/summary",
    "/dsa-evidence/lookup",
    "/interviews?content=dsa-problem-solving@1",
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
  const secondLogin = await request("/auth/login", "POST", { username: "fixture", password: process.env.LOGIN_PASSWORD }, false);
  const other = secondLogin.headers.get("set-cookie")!.split(";")[0];
  const logout = await request("/auth/logout", "POST", undefined, true, {cookie: other});
  assert.equal((await request("/auth/check", "GET", undefined, true, {cookie: other})).status, 401);
  assert.equal((await request("/auth/check")).status, 200);
  assert.match(
    logout.headers.get("set-cookie") || "",
    /Expires=Thu, 01 Jan 1970/,
  );
});

test("pre-filled teaching notes cannot introduce a skill for a new learner", async () => {
  const result = await request("/knowledge?id=dsa:dp");
  assert.equal(result.status, 200);
  const { detail } = await result.json();
  assert.ok(detail.examples.length > 0);
  assert.equal(detail.count, 0);
  assert.equal(detail.state, "Not independently assessed");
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

test("stale field edits conflict while unrelated updates survive", async () => {
  const {problem} = await (await request("/problems","POST",{title:"Editing fixture", topicId,platformName:"Practice",platformUrl:"https://example.org"})).json();
  const path = "/problems/"+problem._id;
  const results = await Promise.all(["first","second"].map(shortNote => request(path,"PATCH",{shortNote,expectedFields:{shortNote:""}})));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const saved = (await (await request(path)).json()).problem;
  assert.ok(["first","second"].includes(saved.shortNote));
  assert.equal((await request(path,"PATCH",{longNote:"independent field",expectedFields:{longNote:""}})).status,200);
});

test("activity projection recovers a committed solve after a failed projection", {skip: !port}, async t => {
  const { Problem, Activity } = await import("../src/api/models");
  const {problem} = await (await request("/problems","POST",{title:"Interrupted solve", topicId,platformName:"Practice",platformUrl:"https://example.org"})).json();
  const failure = t.mock.method(Activity,"updateOne",()=>{throw new Error("simulated interruption")});
  assert.equal((await request("/problems/"+problem._id,"PATCH",{status:"solved"})).status,500);
  assert.equal((await Problem.findById(problem._id)).pendingActivity.length,1);
  assert.equal(await Activity.countDocuments({problem:problem._id}),0);
  failure.mock.restore();
  const pages = await Promise.all([request("/activity"),request("/activity")]);
  assert.ok(pages.every(r=>r.ok));
  assert.equal(await Activity.countDocuments({problem:problem._id,kind:"solved"}),1);
  assert.equal((await Problem.findById(problem._id)).pendingActivity?.length ?? 0,0);
});

test("a finished attempt is idempotent and legacy status is independent",async()=>{
  const {problem}=await(await request("/problems","POST",{title:"Attempt fixture",topicId,platformName:"Practice",platformUrl:"https://example.org"})).json();
  const a={id:randomUUID(),startedAt:"2024-11-01T06:00:00Z",finishedAt:"2024-11-01T06:22:00Z",hints:1,outcome:"Solved with hints",lesson:"Track the frontier"};
  const path="/problems/"+problem._id;
  for(let i=0;i<2;i++)assert.equal((await request(path+"/attempts","POST",a)).status,200);
  assert.equal((await request(path+"/attempts","POST",{...a,outcome:"Unsuccessful"})).status,409);
  assert.equal((await request(path+"/attempts","POST",{...a,hints:-1})).status,400);
  const saved=(await(await request(path)).json()).problem;
  assert.deepEqual(saved.attempts,[a]);assert.equal(saved.status,"unsolved");
});
test("versioned notes keep prior text and reject stale or replayed changes",async()=>{
  const body={clientId:randomUUID().replaceAll("-","").slice(0,24),title:"Version fixture",content:"Before\n".repeat(2000)};
  const create=await(await request("/general-notes","POST",body)).json();
  assert.equal((await(await request("/general-notes","POST",body)).json()).note._id,create.note._id);
  const path="/general-notes/"+create.note._id;
  assert.equal((await request(path,"PATCH",{expectedVersion:0,content:"After"})).status,200);
  assert.equal((await request(path,"PATCH",{expectedVersion:0,content:"Stale"})).status,409);
  assert.equal((await(await request(path+"/history")).json()).history[0].fields.content,body.content);
  assert.equal((await request(path,"DELETE")).status,200);
  assert.equal((await request(path,"PATCH",{content:"Resurrect"})).status,404);
});
test("complete workspace exports validate and preview without mutation",async()=>{
  const res=await request("/backup");const backup=await res.json();
  if(port && !(await (await import("mongoose")).default.connection.db!.command({hello:1})).setName){assert.equal(res.status,409);return;}
  assert.equal(res.status,200,JSON.stringify(backup).slice(0,150));
  assert.equal(backup.version,5);
  assert.match(backup.checksum, /^[a-f0-9]{64}$/);
  const preview=await request("/backup/preview","POST",{backup});
  const info=await preview.json();assert.equal(preview.status,200,JSON.stringify(info).slice(0,100));
  assert.equal(info.report.added,0);assert.equal(info.report.conflicts.length,0);
  assert.ok(info.report.skipped>=938);
  backup.records.problems.push(backup.records.problems[0]);
  assert.equal((await request("/backup/preview","POST",{backup})).status,400);
});

test("archiving keeps history available after restoring the original identity",async()=>{
  const create={title:"Recoverable exercise",platformName:"Practice",platformUrl:"https://example.org",topicId,status:"solved",longNote:"retain",clientId:randomUUID().replaceAll("-","").slice(0,24)};
  const {problem}=await(await request("/problems","POST",create)).json();
  assert.equal((await(await request("/problems","POST",create)).json()).problem._id,problem._id);
  const path="/problems/"+problem._id;
  assert.equal((await request(path,"DELETE")).status,200);
  const {records}=await(await request("/archives")).json();
  const archive=records.find((a:{title:string})=>a.title===create.title);assert.ok(archive);
  if(port && !(await (await import("mongoose")).default.connection.db!.command({hello:1})).setName){assert.equal((await request("/archives/problem/"+archive.id+"/restore","POST")).status,409);return;}
  assert.equal((await request("/archives/problem/"+archive.id+"/restore","POST")).status,200);
  const restored=(await(await request(path)).json()).problem;
  assert.equal(restored.longNote,"retain");assert.equal(restored.status,"solved");assert.equal(restored._id,problem._id);
  const activities=(await(await request("/activity?set=set2")).json()).activities;
  assert.equal(activities.filter((a:{problem:{_id:string}})=>a.problem._id===problem._id).length,1);
});

test("conflicting backup is read-only and a stale preview cannot authorize insertion",async t=>{
  if(port && !(await (await import("mongoose")).default.connection.db!.command({hello:1})).setName){t.skip("Snapshot requires transaction support");return;}
  const backup=await(await request("/backup")).json();
  const dry=await(await request("/backup/preview","POST",{backup})).json();
  const note=await(await request("/general-notes","POST",{title:"Later write",content:"private"})).json();
  assert.equal((await request("/backup/apply","POST",{backup,token:dry.token})).status,409);
  const problem = backup.records.problems[0];
  const problemId = problem._id.$oid ?? problem._id;
  assert.equal((await request("/problems/" + problemId, "PATCH", { shortNote: "Divergent workspace record" })).status, 200);
  const conflict=await(await request("/backup/preview","POST",{backup})).json();
  assert.equal(conflict.report.conflicts.length,1);
  assert.equal((await request("/backup/apply","POST",{backup,token:conflict.token})).status,409);
  assert.ok((await(await request("/general-notes")).json()).notes.some((n:{_id:string})=>n._id===note.note._id));
  const corrupted = structuredClone(backup);
  corrupted.records.notes.pop();
  const invalidChecksum = await request("/backup/preview", "POST", { backup: corrupted });
  assert.equal(invalidChecksum.status, 400);
  assert.match((await invalidChecksum.json()).message, /checksum failed/);
  const broken = structuredClone(backup);
  broken.records.topics = [];
  delete broken.checksum;
  broken.version = 1;
  delete broken.records.preferences;
  delete broken.records.learning;
  delete broken.records.interviews;
  assert.equal((await request("/backup/preview","POST",{backup:broken})).status,400);
  const future = await request("/backup/preview", "POST", { backup: { ...backup, version: 999 } });
  assert.equal(future.status, 400);
  assert.match((await future.json()).message, /Unsupported backup version/);
});

test("problem note history preserves the previous code and approach through a stale edit",async()=>{
  const {problem}=await(await request("/problems","POST",{title:"History fixture",topicId,platformName:"Practice",platformUrl:"https://example.org",longNote:"Original\n\n",codeSnippet:"int main() {}"})).json();
  const path="/problems/"+problem._id;
  const saved=await(await request(path,"PATCH",{longNote:"Next",expectedFields:{longNote:problem.longNote}})).json();
  assert.equal(saved.problem.studyVersions.at(-1).fields.longNote,problem.longNote);
  assert.equal(saved.problem.studyVersions.at(-1).fields.codeSnippet,problem.codeSnippet);
  const replay = await (await request(path,"PATCH",{longNote:"Next",expectedFields:{longNote:problem.longNote}})).json();
  assert.equal(replay.problem.__v,saved.problem.__v);
  assert.equal(replay.problem.updatedAt,saved.problem.updatedAt);
  assert.deepEqual(replay.problem.studyVersions,saved.problem.studyVersions);
  assert.equal((await request(path,"PATCH",{longNote:"Lost update",expectedFields:{longNote:problem.longNote}})).status,409);
  assert.equal((await(await request(path)).json()).problem.studyVersions.length,1);
});

test("versioned bookmarks preserve sparse historical records and reject stale writes", { skip: !port }, async () => {
  const mongoose = (await import("mongoose")).default;
  const collection = mongoose.connection.db!.collection("problems");
  const timestamp = new Date("2020-01-01T00:00:00Z");
  const original = {
    _id: new mongoose.Types.ObjectId(),
    topic: new mongoose.Types.ObjectId(topicId),
    problemSet: "set2",
    title: "Historical bookmark fixture",
    status: "shaky",
    longNote: "Retain this note",
    codeSnippet: "int main() {}",
    confidence: "with-hints",
    nextRevisionAt: timestamp,
    updatedAt: timestamp,
  };
  await collection.insertOne(original);
  try {
    const path = "/problems/" + original._id;
    const bookmark = { isPinned: true, expectedVersion: 0, expectedUpdatedAt: timestamp.toISOString() };
    const response = await request(path, "PATCH", bookmark);
    assert.equal(response.status, 200);
    const { problem } = await response.json();
    assert.equal(problem.__v, 1);
    const listed = await (await request("/problems?brief=1&set=set2&search=Historical%20bookmark%20fixture")).json();
    assert.equal(listed.problems[0].__v, 1);
    assert.equal(listed.problems[0].isPinned, true);
    const stored = await collection.findOne({ _id: original._id });
    assert.deepEqual(stored, { ...original, isPinned: true, __v: 1, updatedAt: new Date(problem.updatedAt) });
    assert.equal((await request(path, "PATCH", { ...bookmark, isPinned: false })).status, 409);
    assert.deepEqual(await collection.findOne({ _id: original._id }), stored);
  } finally {
    await collection.deleteOne({ _id: original._id });
  }
});

async function createReviewFixture(title: string) {
  const response = await request("/problems", "POST", {
    title, topicId, platformName: "Practice", platformUrl: "https://example.org", status: "solved",
  });
  assert.equal(response.status, 201);
  return (await response.json()).problem;
}

function reviewSubmission(problem: { revisionCount: number; lastRevisionAt?: string }, outcome: string) {
  return {
    operationId: randomUUID(), outcome,
    expectedRevisionCount: problem.revisionCount,
    expectedLastRevisionAt: problem.lastRevisionAt ?? null,
    srsIntervals: [1, 3, 7],
  };
}

test("review outcomes are optional and preserve the existing schedule and occurrence identity", async () => {
  for (const outcome of [undefined, "independent", "with-hint", "could-not-recall"]) {
    const problem = await createReviewFixture("Recall outcome fixture");
    const path = "/problems/" + problem._id;
    const submission = outcome ? reviewSubmission(problem, outcome) : { srsIntervals: [1, 3, 7] };
    if (outcome) {
      assert.equal((await request(path + "/revision", "POST", { outcome })).status, 400);
      assert.equal((await request(path + "/revision", "POST", { ...submission, outcome: "unknown" })).status, 400);
    }
    const result = await request(path + "/revision", "POST", submission);
    assert.equal(result.status, 200);
    const saved = (await (await request(path)).json()).problem;
    assert.equal(saved._id, problem._id);
    assert.equal(saved.revisionCount, 1);
    assert.equal(saved.revisionStage, 1);
    const expected = new Date(saved.lastRevisionAt);
    expected.setDate(expected.getDate() + 3);
    assert.equal(saved.nextRevisionAt, expected.toISOString());
    assert.equal(saved.confidence, problem.confidence);
    assert.deepEqual(saved.reviewOutcomes, outcome ? [{
      operationId: "operationId" in submission && submission.operationId,
      outcome, reviewedAt: saved.lastRevisionAt,
    }] : undefined);
    const { problems } = await (await request("/problems?brief=1&set=set2&search=Recall%20outcome%20fixture")).json();
    const summary = problems.find((row: { _id: string }) => row._id === saved._id);
    assert.equal(summary.reviewOutcomes, undefined);
    assert.deepEqual(summary.studyEvidence?.recalls, outcome ? [{ outcome, reviewedAt: saved.lastRevisionAt }] : undefined);
    assert.equal(summary.nextRevisionAt, saved.nextRevisionAt);
  }
});

test("same review retries are confirmed and different concurrent outcomes cannot replace the winner", async () => {
  const duplicateProblem = await createReviewFixture("Identical concurrent recall");
  const duplicate = reviewSubmission(duplicateProblem, "independent");
  const duplicateReviews = await Promise.all([1, 2].map(() =>
    request("/problems/" + duplicateProblem._id + "/revision", "POST", duplicate)));
  assert.deepEqual(duplicateReviews.map((response) => response.status), [200, 200]);
  const duplicateResults = await Promise.all(duplicateReviews.map((response) => response.json()));
  assert.deepEqual(duplicateResults[0].problem.reviewOutcomes, duplicateResults[1].problem.reviewOutcomes);
  assert.equal(duplicateResults[1].problem.revisionCount, 1);
  assert.equal(duplicateResults[1].problem.reviewOutcomes.length, 1);

  const problem = await createReviewFixture("Concurrent recall");
  const path = "/problems/" + problem._id;
  const first = reviewSubmission(problem, "with-hint");
  const second = reviewSubmission(problem, "independent");
  const [a, b, c] = await Promise.all([first, first, second].map((body) => request(path + "/revision", "POST", body)));
  const accepted = (await (await request(path)).json()).problem.reviewOutcomes[0];
  assert.deepEqual([a.status, b.status, c.status], accepted.operationId === first.operationId
    ? [200, 200, 409] : [409, 409, 200]);
  const winner = accepted.operationId === first.operationId ? first : second;
  const retry = await request(path + "/revision", "POST", winner);
  assert.equal(retry.status, 200);
  assert.equal((await request(path + "/revision", "POST", { ...winner, outcome: "could-not-recall" })).status, 409);

  const { problem: saved } = await retry.json();
  assert.equal(saved.revisionCount, 1);
  assert.deepEqual(saved.reviewOutcomes, [accepted]);
  const { activities } = await (await request("/activity?set=set2")).json();
  assert.equal(activities.filter((activity: { kind: string; problem: { _id: string } }) =>
    activity.problem._id === problem._id && activity.kind === "revision").length, 1);
});

test("retry repairs a graded review after progress commits and activity projection fails", { skip: !port }, async (t) => {
  const { Activity, Problem } = await import("../src/api/models");
  const problem = await createReviewFixture("Interrupted graded review");
  const path = "/problems/" + problem._id + "/revision";
  const submission = reviewSubmission(problem, "could-not-recall");
  const projection = t.mock.method(Activity, "updateOne", () => { throw new Error("Interrupted projection"); });
  assert.equal((await request(path, "POST", submission)).status, 500);
  const committed = await Problem.findById(problem._id).lean();
  assert.equal(committed.revisionCount, 1);
  assert.equal(committed.reviewOutcomes[0].operationId, submission.operationId);
  assert.equal(committed.pendingActivity.length, 1);
  assert.equal(await Activity.countDocuments({ problem: problem._id, kind: "revision" }), 0);
  projection.mock.restore();
  const retry = await request(path, "POST", submission);
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).problem.revisionCount, 1);
  const repaired = await Problem.findById(problem._id).lean();
  assert.deepEqual(repaired.reviewOutcomes, committed.reviewOutcomes);
  assert.equal(repaired.pendingActivity.length, 0);
  assert.equal(await Activity.countDocuments({ problem: problem._id, kind: "revision" }), 1);
});

test("authenticated study settings validate and preserve the latest revision across retries", async () => {
  const path = "/study-preferences";
  const remote = async () => (await (await request(path)).json()).preferences;
  assert.equal((await request(path, "GET", undefined, false)).status, 401);
  assert.equal((await request(path, "PUT", {}, false)).status, 401);
  assert.equal(await remote(), null);
  const oldExport = await request("/backup?version=2");
  const oldSnapshot = oldExport.ok ? await oldExport.json() : null;
  const values = { weeklyGoal: 10, focus: "graphs-dp", sessionSize: "short", interviewDate: "2028-02-29" };
  const save = (expectedVersion: string | null, desired: unknown) => request(path, "PUT", { expectedVersion, values: desired });
  for (const invalid of [{ ...values, interviewDate: "2027-02-29" }, { ...values, weeklyGoal: 99 }, { ...values, extra: "anything" }, { ...values, focus: {"$gt": ""} }]) {
    assert.equal((await save(null, invalid)).status, 400);
  }
  assert.equal((await request(path, "PUT", { values })).status, 400);
  assert.equal(await remote(), null);

  const duplicates = await Promise.all([save(null, values), save(null, values)]);
  assert.deepEqual(duplicates.map(response => response.status), [200, 200]);
  const [a, b] = await Promise.all(duplicates.map(async response => (await response.json()).preferences));
  assert.deepEqual(a, b);
  assert.deepEqual(a, await remote());
  const competing = await Promise.all([
    save(a.version, { ...values, weeklyGoal: 14 }),
    save(a.version, { ...values, sessionSize: "balanced" }),
  ]);
  assert.deepEqual(competing.map(response => response.status).sort(), [200, 409]);
  const winner = await remote();
  assert.notEqual(winner.version, a.version);
  assert.equal((await save(a.version, values)).status, 409);
  assert.equal((await save(null, values)).status, 409);
  assert.deepEqual(await remote(), winner);

  const cleared = await save(winner.version, { weeklyGoal: winner.weeklyGoal, focus: winner.focus, sessionSize: winner.sessionSize, interviewDate: "" });
  assert.equal(cleared.status, 200);
  assert.equal((await remote()).interviewDate, "");
  const legacy = await request("/backup?version=2");
  if (legacy.status === 409) assert.match((await legacy.json()).message, /cannot restore synced study settings|transaction-capable/);
  else assert.fail("An older export must not omit a durable record.");
  if (oldSnapshot) {
    const activeSettings = await remote();
    const preview = await request("/backup/preview", "POST", { backup: oldSnapshot });
    assert.equal(preview.status, 200);
    const { token } = await preview.json();
    assert.equal((await request("/backup/apply", "POST", { backup: oldSnapshot, token })).status, 200);
    assert.deepEqual(await remote(), activeSettings);
  }
});

test("Java learning requires authentication and concurrent submissions are recorded once", async () => {
  const lesson = "/learning/java-collections@1";
  const before = (await (await request("/activity")).json()).activities;
  assert.equal((await request(lesson, "GET", undefined, false)).status, 401);
  assert.equal((await request(lesson + "/attempt", "POST", {}, false)).status, 401);
  assert.equal((await request(lesson + "/review", "POST", {}, false)).status, 401);
  assert.equal((await request("/learning/java-collections@2")).status, 404);
  assert.equal((await (await request(lesson)).json()).record, null);
  const good = { operationId: randomUUID(), exerciseId: "seeded-counter", seed: 2, answer: "{sync=2, login=2, buy=1}" };
  const wrong = { operationId: randomUUID(), exerciseId: "contract", seed: 0, answer: "Queue" };
  const interview = { operationId: randomUUID(), exerciseId: "interview", seed: 0, answer: "Keep IDs in a LinkedHashMap and evict the first key." };
  const rubric = { operationId: randomUUID(), exerciseId: "interview-rubric", seed: 0, answer: "Explained part of the design" };
  const send = (action: string, input: unknown) => request(lesson + "/" + action, "POST", input, true, { "X-Study-Time-Zone": "Asia/Kolkata" });
  assert.equal((await send("attempt", { ...good, evidence: "correct" })).status, 400);
  const concurrent = await Promise.all([good, good, wrong, interview, rubric].map((input) => send("attempt", input)));
  assert.deepEqual(concurrent.map(({ status }) => status), [200, 200, 200, 200, 200]);
  const { record: stored } = await (await request(lesson)).json();
  assert.equal(stored.version, 4);
  assert.equal(stored.attempts.length, 4);
  assert.equal(stored.attempts.find((item: { operationId: string }) => item.operationId === good.operationId).evidence, "correct");
  assert.equal(stored.attempts.find((item: { operationId: string }) => item.operationId === wrong.operationId).evidence, "incorrect");
  assert.equal(stored.attempts.find((item: { operationId: string }) => item.operationId === interview.operationId).evidence, "ungraded");
  assert.equal(stored.attempts.find((item: { operationId: string }) => item.operationId === rubric.operationId).evidence, "self-assessed");
  assert.equal((await send("attempt", { ...good, answer: "different" })).status, 409);
  assert.equal((await send("review", { operationId: randomUUID(), attemptId: interview.operationId, outcome: "with-hint" })).status, 409);
  const candidates = ["with-hint", "independent"].map((outcome) => ({
    operationId: randomUUID(), attemptId: stored.nextReviewAttemptId, outcome,
  }));
  const other = await Promise.all(candidates.flatMap((input) => [send("review", input), send("review", input)]));
  assert.deepEqual(other.map((response) => response.status).sort(), [200, 200, 409, 409]);
  const recall = candidates[other[0].status === 200 ? 0 : 1];
  assert.equal((await send("review", { ...recall, operationId: randomUUID() })).status, 409);
  assert.equal((await send("review", { ...recall, outcome: "could-not-recall" })).status, 409);
  const { record: completed } = await (await request(lesson)).json();
  assert.equal(completed.version, 5);
  assert.equal(completed.reviews.length, 1);
  assert.deepEqual(completed.reviews[0], { ...recall, at: completed.reviews[0].at });
  assert.equal(completed._id, "java-collections@1");
  const summary = await (await request(lesson + "?summary=1")).json();
  assert.deepEqual(summary, { summary: { version: 5, nextReviewAt: completed.nextReviewAt } });
  const details = { clientId: randomUUID().replaceAll("-", "").slice(0, 24),
    title: "Java study link", content: "LinkedHashMap preserves insertion order.", learningItem: completed._id };
  const notes = await Promise.all([request("/general-notes", "POST", details), request("/general-notes", "POST", details)]);
  for (const note of notes) {
    assert.equal(note.status, 200);
    const { note: saved } = await note.json();
    assert.equal(saved.learningItem, completed._id);
    assert.equal(saved._id, details.clientId);
  }
  assert.equal((await request("/general-notes", "POST", { title: "Wrong link", learningItem: "java-collections@2" })).status, 400);
  assert.deepEqual((await (await request("/activity")).json()).activities, before);
  if (port) {
    const { LearningModel } = await import("../src/api/learning/model");
    assert.deepEqual(await LearningModel.collection.findOne({ _id: completed._id }), completed);
  }
});

test("equality evidence and recall stay isolated from Collections v1", async () => {
  const lesson = "/learning/java-equality@1";
  const collections = "/learning/java-collections@1";
  const prior = (await (await request(collections)).json()).record;
  assert.equal((await request(lesson, "GET", undefined, false)).status, 401);
  assert.equal((await request(lesson + "/attempt", "POST", {}, false)).status, 401);
  assert.equal((await (await request(lesson)).json()).record, null);
  const input = { operationId: randomUUID(), exerciseId: "collision-invoices", seed: 2, answer: "null\n1" };
  const submit = (path: string, action: string, value: unknown) => request(path + "/" + action, "POST", value);
  assert.equal((await submit(collections, "attempt", input)).status, 400);
  const repeated = await Promise.all([submit(lesson, "attempt", input), submit(lesson, "attempt", input)]);
  for (const response of repeated) {
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).record.attempts.map(({ at: _at, ...entry }: Record<string, unknown>) => entry),
      [{ ...input, evidence: "correct" }]);
  }
  const recall = { operationId: randomUUID(), attemptId: input.operationId, outcome: "could-not-recall" };
  assert.equal((await submit(collections, "review", recall)).status, 409);
  const responses = await Promise.all([submit(lesson, "review", recall), submit(lesson, "review", recall)]);
  for (const response of responses) assert.equal(response.status, 200);
  const { record } = await (await request(lesson)).json();
  assert.equal(record.reviews.length, 1);
  assert.equal(record.reviews[0].attemptId, input.operationId);
  assert.equal(record.nextReviewAttemptId, input.operationId);
  assert.deepEqual((await (await request(collections)).json()).record, prior);
  const { note } = await (await request("/general-notes", "POST", { title: "Equality note", learningItem: record._id })).json();
  assert.equal(note.learningItem, record._id);
  if (port) {
    const { LearningModel } = await import("../src/api/learning/model");
    assert.deepEqual(await LearningModel.collection.findOne({ _id: record._id }), record);
    assert.equal(await LearningModel.collection.countDocuments(), 2);
  }
});

test("ordering accepts retries and isolates lesson recall and notes from earlier Java packs", async () => {
  const ordering = "/learning/java-ordering@1";
  const equality = "/learning/java-equality@1";
  const collections = "/learning/java-collections@1";
  const read = async (path: string) => (await (await request(path)).json()).record;
  const original = await Promise.all([read(collections), read(equality)]);
  assert.equal(await read(ordering), null);
  assert.equal((await request(ordering + "/attempt", "POST", {}, false)).status, 401);
  const input = { operationId: randomUUID(), exerciseId: "transaction-order", seed: 2, answer: "T7 T8 T9" };
  const send = (action: string, value: unknown) => request(ordering + "/" + action, "POST", value);
  const attempts = await Promise.all([send("attempt", input), send("attempt", input)]);
  assert.deepEqual(attempts.map((response) => response.status), [200, 200]);
  assert.equal((await send("attempt", { ...input, answer: "T8 T9 T7" })).status, 409);
  const before = await read(ordering);
  assert.equal(before.attempts.length, 1);
  assert.equal(before.attempts[0].evidence, "correct");
  const review = { operationId: randomUUID(), attemptId: input.operationId, outcome: "independent" };
  assert.equal((await send("review", { ...review, attemptId: original[1].attempts[0].operationId })).status, 409);
  const reviews = await Promise.all([send("review", review), send("review", review)]);
  assert.deepEqual(reviews.map((response) => response.status), [200, 200]);
  const saved = await read(ordering);
  assert.equal(saved.reviews.length, 1);
  assert.equal(saved.reviews[0].attemptId, input.operationId);
  assert.equal(saved.nextReviewAt, new Date(Date.parse(saved.reviews[0].at) + 7 * 86_400_000).toISOString());
  assert.deepEqual(await Promise.all([read(collections), read(equality)]), original);
  const { note } = await (await request("/general-notes", "POST", { title: "Comparator test", learningItem: saved._id })).json();
  assert.equal(note.learningItem, "java-ordering@1");
  if (port) {
    const { LearningModel } = await import("../src/api/learning/model");
    assert.deepEqual(await LearningModel.collection.findOne({ _id: saved._id }), saved);
  }
});

test("generics reuses authenticated, idempotent attempt and recall storage", async () => {
  const lesson = "/learning/java-generics@1";
  const ordering = "/learning/java-ordering@1";
  const read = async (path: string) => (await (await request(path)).json()).record;
  assert.equal((await request(lesson, "GET", undefined, false)).status, 401);
  assert.equal(await read(lesson), null);
  const prior = await read(ordering);
  const input = { operationId: randomUUID(), exerciseId: "wildcard-variant", seed: 2, answer: "Compiles with warnings, then throws" };
  const send = (path: string, action: string, payload: unknown) => request(path + "/" + action, "POST", payload);
  assert.equal((await send(ordering, "attempt", input)).status, 400);
  const attempts = await Promise.all([send(lesson, "attempt", input), send(lesson, "attempt", input)]);
  assert.deepEqual(attempts.map(({ status }) => status), [200, 200]);
  assert.equal((await send(lesson, "attempt", { ...input, answer: "Compilation fails" })).status, 409);
  const practice = await read(lesson);
  assert.equal(practice.attempts.length, 1);
  assert.equal(practice.attempts[0].evidence, "correct");
  const review = { operationId: randomUUID(), attemptId: input.operationId, outcome: "with-hint" };
  assert.equal((await send(lesson, "review", { ...review, attemptId: prior.attempts[0].operationId })).status, 409);
  const reviews = await Promise.all([send(lesson, "review", review), send(lesson, "review", review)]);
  assert.deepEqual(reviews.map(({ status }) => status), [200, 200]);
  const stored = await read(lesson);
  assert.equal(stored.reviews.length, 1);
  assert.equal(stored.nextReviewAttemptId, input.operationId);
  assert.equal(stored.nextReviewAt, new Date(Date.parse(stored.reviews[0].at) + 3 * 86_400_000).toISOString());
  assert.deepEqual(await read(ordering), prior);
  const { note } = await (await request("/general-notes", "POST", { title: "Producer and consumer", learningItem: stored._id })).json();
  assert.equal(note.learningItem, "java-generics@1");
  if (port) {
    const { LearningModel } = await import("../src/api/learning/model");
    assert.deepEqual(await LearningModel.collection.findOne({ _id: stored._id }), stored);
  }
});

test("copy and iteration lessons persist independently through retries and dated recall", async () => {
  const earlier = "/learning/java-generics@1";
  const read = async (path: string) => (await (await request(path)).json()).record;
  const prior = await read(earlier);
  const savedIds: string[] = [];
  for (const [ref, exerciseId, answer, outcome, interval] of [
    ["java-views@1", "copy-variant", "Both summaries change", "with-hint", 3],
    ["java-iteration@1", "iteration-variant", "IllegalStateException\n[expired]\n[active, queued]", "independent", 7],
  ] as const) {
    const route = "/learning/" + ref;
    const send = (action: string, input: unknown) => request(route + "/" + action, "POST", input);
    assert.equal((await request(route, "GET", undefined, false)).status, 401);
    assert.equal(await read(route), null);
    const operationId = randomUUID();
    const input = { operationId, exerciseId, seed: 1, answer };
    const retries = await Promise.all([send("attempt", input), send("attempt", input)]);
    assert.deepEqual(retries.map(({ status }) => status), [200, 200]);
    const stored = await read(route);
    assert.equal(stored.attempts.length, 1);
    assert.equal(stored.attempts[0].evidence, "correct");
    assert.equal((await send("review", { operationId: randomUUID(), attemptId: prior.attempts[0].operationId, outcome })).status, 409);
    const review = { operationId: randomUUID(), attemptId: operationId, outcome };
    const confirmations = await Promise.all([send("review", review), send("review", review)]);
    assert.deepEqual(confirmations.map(({ status }) => status), [200, 200]);
    const reviewed = await read(route);
    assert.equal(reviewed.reviews.length, 1);
    assert.equal(reviewed.nextReviewAttemptId, operationId);
    assert.equal(reviewed.nextReviewAt, new Date(Date.parse(reviewed.reviews[0].at) + interval * 86_400_000).toISOString());
    const { note } = await (await request("/general-notes", "POST", { title: "Notes " + ref, learningItem: ref })).json();
    assert.equal(note.learningItem, ref);
    if (port) {
      const { LearningModel } = await import("../src/api/learning/model");
      assert.deepEqual(await LearningModel.collection.findOne({ _id: ref }), reviewed);
    }
    savedIds.push(operationId);
  }
  assert.equal(new Set(savedIds).size, 2);
  assert.deepEqual(await read(earlier), prior);
});

test("stream and collector attempts, reviews and notes are independently retry-safe", async () => {
  const read = async (path: string) => (await (await request(path)).json()).record;
  const prior = await read("/learning/java-iteration@1");
  for (const [ref, exerciseId, answer, outcome, interval] of [
    ["java-streams@1", "pipeline-variant", "first=api", "independent", 7],
    ["java-collectors@1", "aggregation-variant", "Core=2 | Unassigned=1", "with-hint", 3],
  ] as const) {
    const path = "/learning/" + ref;
    assert.equal((await request(path, "GET", undefined, false)).status, 401);
    assert.equal(await read(path), null);
    const input = { operationId: randomUUID(), exerciseId, seed: 1, answer };
    const send = (action: string, body: unknown) => request(path + "/" + action, "POST", body);
    const receipts = await Promise.all([send("attempt", input), send("attempt", input)]);
    assert.deepEqual(receipts.map((response) => response.status), [200, 200]);
    assert.equal((await send("attempt", { ...input, answer: "other" })).status, 409);
    const records = await read(path);
    assert.equal(records.attempts.length, 1);
    assert.equal(records.attempts[0].evidence, "correct");
    const review = { operationId: randomUUID(), attemptId: input.operationId, outcome };
    assert.equal((await send("review", { ...review, attemptId: prior.attempts[0].operationId })).status, 409);
    const reviewed = await Promise.all([send("review", review), send("review", review)]);
    assert.deepEqual(reviewed.map((response) => response.status), [200, 200]);
    const saved = await read(path);
    assert.equal(saved.reviews.length, 1);
    assert.equal(saved.nextReviewAttemptId, input.operationId);
    assert.equal(saved.nextReviewAt, new Date(Date.parse(saved.reviews[0].at) + interval * 86_400_000).toISOString());
    const { note } = await (await request("/general-notes", "POST", { title: "Review note for " + ref, learningItem: ref })).json();
    assert.equal(note.learningItem, ref);
    if (port) {
      const { LearningModel } = await import("../src/api/learning/model");
      assert.deepEqual(await LearningModel.collection.findOne({ _id: ref }), saved);
    }
  }
  assert.deepEqual(await read("/learning/java-iteration@1"), prior);
});

test("reduction and custom collector records remain distinct through retries, notes and recall", async () => {
  const earlier = "/learning/java-collectors@1";
  const read = async (path: string) => (await (await request(path)).json()).record;
  const old = await read(earlier);
  for (const [ref, exerciseId, seed, answer, outcome, days] of [
    ["java-parallel@1", "reduction-variant", 0, "whole=-13\nsplit=1", "independent", 7],
    ["java-custom-collectors@1", "lifecycle-variant", 1,
      "whole count=4, cents=100, ids=A,B,A,C\nsplit count=4, cents=100, ids=A,B", "could-not-recall", 1],
  ] as const) {
    const path = "/learning/" + ref;
    const send = (action: string, payload: unknown) => request(path + "/" + action, "POST", payload);
    assert.equal((await request(path, "GET", undefined, false)).status, 401);
    assert.equal(await read(path), null);
    const operationId = randomUUID();
    const attempt = { operationId, exerciseId, seed, answer };
    const accepted = await Promise.all([send("attempt", attempt), send("attempt", attempt)]);
    assert.deepEqual(accepted.map(({ status }) => status), [200, 200]);
    assert.equal((await send("attempt", { ...attempt, answer: "wrong" })).status, 409);
    assert.equal((await read(path)).attempts[0].evidence, "correct");
    const recall = { operationId: randomUUID(), attemptId: operationId, outcome };
    assert.equal((await send("review", { ...recall, attemptId: old.attempts[0].operationId })).status, 409);
    const repeated = await Promise.all([send("review", recall), send("review", recall)]);
    assert.deepEqual(repeated.map(({ status }) => status), [200, 200]);
    const record = await read(path);
    assert.equal(record.attempts.length, 1);
    assert.equal(record.reviews.length, 1);
    assert.equal(record.nextReviewAttemptId, operationId);
    assert.equal(record.nextReviewAt, new Date(Date.parse(record.reviews[0].at) + days * 86_400_000).toISOString());
    const { note } = await (await request("/general-notes", "POST", { title: "Split notes " + ref, learningItem: ref })).json();
    assert.equal(note.learningItem, ref);
    if (port) {
      const { LearningModel } = await import("../src/api/learning/model");
      assert.deepEqual(await LearningModel.collection.findOne({ _id: ref }), record);
    }
  }
  assert.deepEqual(await read(earlier), old);
});

test("collection internals and concurrent handoffs persist retry-safe evidence and independent review anchors", async () => {
  const parent = "/learning/java-collections@1";
  const read = async (path: string) => (await (await request(path)).json()).record;
  const previous = await read(parent);
  for (const [ref, exerciseId, seed, answer, outcome, days] of [
    ["java-internals@1", "list-operation-variant", 1, "4/7", "with-hint", 3],
    ["java-concurrent-collections@1", "handoff-variant", 0, "offer B=false\ntake=A\npending=empty", "independent", 7],
  ] as const) {
    const path = "/learning/" + ref;
    const send = (kind: string, input: unknown) => request(path + "/" + kind, "POST", input);
    const attempt = { exerciseId, seed, answer, operationId: randomUUID() };
    assert.equal((await request(path + "/attempt", "POST", attempt, false)).status, 401);
    assert.equal(await read(path), null);
    const submissions = await Promise.all([send("attempt", attempt), send("attempt", attempt)]);
    assert.deepEqual(submissions.map(({ status }) => status), [200, 200]);
    assert.equal((await send("attempt", { ...attempt, answer: "different payload" })).status, 409);
    const recall = { attemptId: attempt.operationId, outcome, operationId: randomUUID() };
    const reviews = await Promise.all([send("review", recall), send("review", recall)]);
    assert.deepEqual(reviews.map(({ status }) => status), [200, 200]);
    const stored = await read(path);
    assert.equal(stored.attempts.length, 1);
    assert.equal(stored.attempts[0].evidence, "correct");
    assert.equal(stored.attempts[0].seed, seed);
    assert.equal(stored.reviews.length, 1);
    assert.equal(stored.reviews[0].outcome, outcome);
    assert.equal(stored.nextReviewAttemptId, attempt.operationId);
    assert.equal(stored.nextReviewAt, new Date(Date.parse(stored.reviews[0].at) + days * 86_400_000).toISOString());
    if (port) {
      const { LearningModel } = await import("../src/api/learning/model");
      assert.deepEqual(await LearningModel.collection.findOne({ _id: ref }), stored);
    }
  }
  assert.deepEqual(await read(parent), previous);
});

for (const [content, questionCount] of [[capstoneRef, 12], [coreCapstoneRef, 10]] as const) {
  test(content + " creation, concurrent saves, lost completion confirmation and exact replay are isolated", async () => {
    const route = "/interviews";
    const id = randomUUID();
    const start = { id, mode: "advanced", blind: true, seed: 12, minutes: 0,
      ...(content === coreCapstoneRef ? { content } : {}) };
    assert.equal((await request(route, "POST", start, false)).status, 401);
    const previous = await (await request("/learning")).json();
    const created = await Promise.all([request(route, "POST", start), request(route, "POST", start)]);
    assert.deepEqual(created.map(({ status }) => status), [200, 200]);
    const [first, retried] = await Promise.all(created.map((response) => response.json()));
    const original = first.interview;
    assert.equal(original.startedAt, retried.interview.startedAt);
    assert.equal(original.content, content);
    assert.equal(original.questions.length, questionCount);
    assert.equal(original.results, undefined);
    assert.ok(original.questions.every((question: Record<string, unknown>) => !("title" in question || "topic" in question || "expected" in question)));
    assert.equal((await request(route, "POST", { ...start, seed: 13 })).status, 409);
    const { questionFor, groupsFor } = await import("../src/api/interview/banks");
    const { id: questionId } = original.questions[0];
    const question = questionFor(content, questionId)!;
    const firstWrong = question.options?.find((option) => option !== question.expected) ?? "wrong result";
    const save = { operationId: randomUUID(), questionId, answer: firstWrong, revision: 0 };
    const different = { ...save, operationId: randomUUID(), answer: question.expected };
    const answerRoute = route + "/" + id + "/answer";
    const completeRoute = route + "/" + id + "/complete";
    const otherContent = content === capstoneRef ? coreCapstoneRef : capstoneRef;
    assert.equal((await request(route, "POST", { ...start, content: otherContent })).status, 409);
    const outside = groupsFor(otherContent)[0][0];
    assert.equal((await request(answerRoute, "POST", { ...save, questionId: outside.id })).status, 400);
    const racing = await Promise.all([request(answerRoute, "POST", save), request(answerRoute, "POST", different)]);
    assert.deepEqual(racing.map(({ status }) => status).sort(), [200, 409]);
    const winner = racing[0].ok ? save : different;
    assert.equal((await request(answerRoute, "POST", winner)).status, 200);
    const wrongConfirmed = await request(answerRoute, "POST", { ...save, operationId: randomUUID(), revision: 1 });
    assert.equal(wrongConfirmed.status, 200);
    const finish = { operationId: randomUUID(), revision: 2 };
    const completions = await Promise.all([request(completeRoute, "POST", finish), request(completeRoute, "POST", finish)]);
    assert.deepEqual(completions.map(({ status }) => status), [200, 200]);
    const [completed, duplicate] = await Promise.all(completions.map((response) => response.json()));
    assert.deepEqual(completed.interview.results.completion, duplicate.interview.results.completion);
    assert.equal(completed.interview.results.completion.evaluation[0].evidence, "incorrect");
    assert.equal((await request(completeRoute, "POST", { ...finish, operationId: randomUUID() })).status, 409);
    const recommendation = await request(route + "/recommendation");
    assert.equal((await recommendation.json()).suggestion.topic, question.topic);
    const afterFinish = await request(answerRoute, "POST", { ...save, operationId: randomUUID(), revision: 3 });
    assert.equal(afterFinish.status, 409);
    const wrongReplay = await request(route, "POST", { ...start, id: randomUUID(), content: otherContent, replay: id });
    assert.equal(wrongReplay.status, 400);
    const replay = await request(route, "POST", { ...start, id: randomUUID(), replay: id });
    assert.equal(replay.status, 200);
    assert.deepEqual((await replay.json()).interview.questions, original.questions);
    assert.deepEqual(await (await request("/learning")).json(), previous);
    const { history } = await (await request(route + "?content=" + content)).json();
    assert.equal(history.length, 2);
    assert.ok(history.every((item: { content: string }) => item.content === content));
    if (content === coreCapstoneRef) {
      const { history: olderHistory } = await (await request(route)).json();
      assert.equal(olderHistory.length, 2);
      assert.ok(olderHistory.every((item: { content: string }) => item.content === capstoneRef));
      assert.equal((await request(route + "?content=core-java-interview@2")).status, 404);
    }
    assert.equal((await request(route + "/" + id, "GET", undefined, false)).status, 401);
    if (port) {
      const { InterviewModel } = await import("../src/api/interview/model");
      const rows = await InterviewModel.find({ content }).lean();
      assert.equal(rows.length, 2);
      const persisted = rows.find(({ _id }) => _id === id)!;
      assert.equal(persisted.writes.length, 2);
      assert.deepEqual(persisted.avoid, []);
      assert.equal(persisted.revision, 3);
      assert.equal(persisted.completion?.operationId, finish.operationId);
    }
  });
}

test("standard lessons retain independent seeds, notes, graded recall and compact overview summaries", async () => {
  const { coreLessons } = await import("../src/api/learning/coreLessons");
  const { resolveStandardExercise } = await import("../src/api/learning/standardLesson");
  const { standardLessonWorkflows } = await import("./fixtures/standard-lesson-workflows.mjs");
  const read = async (path: string) => (await (await request(path)).json()).record;
  const previous = await read("/learning/java-collections@1");
  assert.equal((await request("/learning", "GET", undefined, false)).status, 401);
  const previousDates = (await (await request("/learning")).json()).summaries;
  for (const { ref, exerciseId, exercise, seed, note: title } of standardLessonWorkflows(coreLessons, resolveStandardExercise)) {
    const path = "/learning/" + ref;
    const { expected: answer } = exercise;
    const operationId = randomUUID();
    const attempt = { operationId, exerciseId, seed, answer };
    assert.equal(await read(path), null);
    assert.equal((await request(path + "/attempt", "POST", attempt, false)).status, 401);
    assert.deepEqual((await Promise.all([request(path + "/attempt", "POST", attempt),
      request(path + "/attempt", "POST", attempt)])).map(({ status }) => status), [200, 200]);
    const changedAnswer = exercise.options?.find((choice: string) => choice !== answer) ?? "different response";
    assert.equal((await request(path + "/attempt", "POST", { ...attempt, answer: changedAnswer })).status, 409);
    const review = { operationId: randomUUID(), attemptId: operationId, outcome: "independent" };
    assert.deepEqual((await Promise.all([request(path + "/review", "POST", review),
      request(path + "/review", "POST", review)])).map(({ status }) => status), [200, 200]);
    const record = await read(path);
    assert.equal(record.attempts.length, 1);
    assert.deepEqual(record.attempts[0], { ...attempt, at: record.attempts[0].at, evidence: "correct" });
    assert.equal(record.reviews.length, 1);
    assert.equal(record.nextReviewAt, new Date(Date.parse(record.reviews[0].at) + 7 * 86_400_000).toISOString());
    assert.equal(record.nextReviewAttemptId, operationId);
    const { note } = await (await request("/general-notes", "POST", { title, learningItem: ref })).json();
    assert.equal(note.learningItem, ref);
    if (port) {
      const { LearningModel } = await import("../src/api/learning/model");
      assert.deepEqual(await LearningModel.collection.findOne({ _id: ref }), record);
    }
    previousDates[ref] = record.nextReviewAt;
  }
  const response = await request("/learning");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { summaries: previousDates });
  assert.deepEqual(await read("/learning/java-collections@1"), previous);
});

test("all sixteen supported occurrences preserve identity and schedules while recording learner reports", async () => {
  const { pilotOccurrences } = await import("../src/api/dsaPilot");
  const { reportedOutcomes, mistakeCategories } = await import("../src/api/attempt");
  assert.equal((await request("/dsa-evidence/pilot", "GET", undefined, false)).status, 401);
  const initial = await (await request("/dsa-evidence/pilot")).json();
  assert.equal(initial.occurrences.length, 16);
  const beforeActivity = await (await request("/activity?set=set1")).json();
  const startedAt = new Date(Date.now() - 60_000).toISOString();
  const finishedAt = new Date().toISOString();
  const keys = Object.keys(mistakeCategories);
  const legacy = {
    id: randomUUID(), startedAt, finishedAt, hints: 0, lesson: "Original attempt note", outcome: "Optimal solution",
  };
  let otherAttemptId: string | undefined;
  for (const [index, entry] of pilotOccurrences.entries()) {
    const occurrence = initial.occurrences.find(({ title }: { title: string }) => title === entry.title);
    assert.ok(occurrence);
    const path = "/problems/" + occurrence.id;
    const readProblem = async () => (await (await request(path)).json()).problem;
    const before = await readProblem();
    assert.equal(before.evidencePilot, entry.key);
    assert.equal(before.platformUrl, entry.url);
    if (index === 0) {
      assert.equal((await request(path + "/attempts", "POST", legacy)).status, 200);
      const { occurrences } = await (await request("/dsa-evidence/pilot")).json();
      assert.equal(occurrences.find(({ id }: { id: string }) => id === occurrence.id).reports, 0);
    }
    const attempt = {
      id: randomUUID(), startedAt, finishedAt, hints: 0, lesson: "", outcome: reportedOutcomes[index % reportedOutcomes.length],
      report: { source: "learner", pattern: "Recognized independently", implementation: "Needed rework", patternName: "My chosen pattern",
        edgeCases: "Missed a case", confidence: "Low", reflection: "Original private reflection" },
    };
    const recordRoute = path + "/attempts";
    const editRoute = recordRoute + "/" + attempt.id + "/mistakes";
    const input = { operationId: randomUUID(), revision: 0, categories: [keys[index % keys.length]], note: "One specific failure" };
    if (otherAttemptId) assert.equal((await request(recordRoute + "/" + otherAttemptId + "/mistakes", "PATCH", input)).status, 404);
    else otherAttemptId = attempt.id;
    if (index === 0) {
      assert.equal((await request(recordRoute, "POST", attempt, false)).status, 401);
      assert.equal((await request(editRoute, "PATCH", input, false)).status, 401);
      assert.equal((await request(recordRoute, "POST", { ...attempt, report: { ...attempt.report, source: "judge" } })).status, 400);
      assert.equal((await request(recordRoute, "POST", { ...attempt, mistakeEdits: [] })).status, 400);
      assert.equal((await request(recordRoute + "/" + legacy.id + "/mistakes", "PATCH", input)).status, 404);
    }
    const saves = await Promise.all([request(recordRoute, "POST", attempt), request(recordRoute, "POST", attempt)]);
    assert.deepEqual(saves.map(({ status }) => status), [200, 200]);
    assert.equal((await request(recordRoute, "POST", { ...attempt, lesson: "Another copy" })).status, 409);
    assert.equal((await request(editRoute, "PATCH", { ...input, categories: ["made-up"] })).status, 400);
    const confirmed = await Promise.all([request(editRoute, "PATCH", input), request(editRoute, "PATCH", input)]);
    assert.deepEqual(confirmed.map(({ status }) => status), [200, 200]);
    const [first, duplicate] = await Promise.all(confirmed.map((response) => response.json()));
    assert.deepEqual(first.edit, duplicate.edit);
    const patch = { operationId: randomUUID(), revision: 1, categories: ["edge"], note: "Changed label" };
    const latest = index === 0
      ? await Promise.all([request(editRoute, "PATCH", patch),
        request(editRoute, "PATCH", { ...patch, operationId: randomUUID(), categories: ["hint"] })]) : [];
    if (index === 0) {
      assert.deepEqual(latest.map(({ status }) => status).sort(), [200, 409]);
      assert.equal((await request(editRoute, "PATCH", { ...input, note: "Edited retry" })).status, 409);
      assert.equal((await request(editRoute, "PATCH", { ...input, operationId: randomUUID() })).status, 409);
      const oldRetry = await (await request(editRoute, "PATCH", input)).json();
      assert.deepEqual(oldRetry.edit, first.edit);
      assert.equal(oldRetry.attempt.mistakeEdits.length, 2);
      const dismissal = { operationId: randomUUID(), revision: 2, categories: [], note: "" };
      assert.equal((await request(editRoute, "PATCH", dismissal)).status, 200);
    }
    const after = await readProblem();
    for (const field of ["_id", "title", "platformUrl", "status", "isPinned", "shortNote", "confidence", "rating", "nextRevisionAt", "lastRevisionAt", "reviewOutcomes"])
      assert.deepEqual(after[field], before[field], field);
    const saved = after.attempts.filter(({ id }: { id: string }) => id === attempt.id);
    assert.equal(saved.length, 1);
    assert.deepEqual(saved[0].report, attempt.report);
    assert.equal(saved[0].mistakeEdits.length, index === 0 ? 3 : 1);
    if (index === 0) assert.deepEqual(after.attempts.find(({ id }: { id: string }) => id === legacy.id), legacy);
    if (port) {
      const { Problem } = await import("../src/api/models");
      const raw = await Problem.collection.findOne({ _id: new (await import("mongoose")).Types.ObjectId(occurrence.id) });
      assert.deepEqual(raw?.attempts?.find(({ id }: { id: string }) => id === attempt.id), saved[0]);
    }
  }
  const after = await (await request("/dsa-evidence/pilot")).json();
  assert.equal(after.occurrences.length, 16);
  assert.ok(after.occurrences.every(({ reports, mistakes }: { reports: number; mistakes: unknown[] }) => reports === 1 && mistakes.length <= 1));
  assert.ok(after.occurrences.some(({ mistakes }: { mistakes: unknown[] }) => mistakes.length === 0));
  assert.deepEqual(await (await request("/activity?set=set1")).json(), beforeActivity);

  const pilot = pilotOccurrences[0];
  const other = await Promise.all(["set2", "set3"].map(async (set) =>
    (await (await request("/problems?brief=1&set=" + set)).json()).problems.find(({ platformUrl }: { platformUrl: string }) => platformUrl === pilot.url)));
  assert.ok(other.some(Boolean));
  const sample = other.find(Boolean);
  const path = "/problems/" + sample._id;
  const copied = { id: randomUUID(), startedAt, finishedAt, outcome: "Incomplete", hints: 0, lesson: "", report: { source: "learner" } };
  assert.equal((await request(path + "/attempts", "POST", copied)).status, 422);
  assert.equal((await request(path + "/attempts/" + copied.id + "/mistakes", "PATCH", {
    operationId: randomUUID(), revision: 0, categories: ["edge"], note: "",
  })).status, 404);
  assert.equal((await (await request(path)).json()).problem.evidencePilot, undefined);
  assert.equal((await request(path + "/attempts", "POST", { ...legacy, id: randomUUID() })).status, 200);
});

test("versioned attempt ingestion authenticates provenance and deduplicates across the occurrence", async () => {
  const { occurrences } = await (await request("/dsa-evidence/pilot")).json();
  const problem = occurrences.find(({ title }: { title: string }) => title === "House Robber");
  assert.ok(problem);
  const path = "/problems/" + problem.id;
  const response = await request(path);
  const before = (await response.json()).problem;
  const now = new Date().toISOString();
  const raw = { id: randomUUID(), startedAt: now, finishedAt: now, outcome: "Solved independently", hints: 0, lesson: "",
    report: { source: "learner", timing: "unrecorded" } };
  const report = { version: 1, attempt: raw };
  assert.equal((await request(path + "/attempts", "POST", report, false)).status, 401);
  assert.equal((await request(path + "/attempts", "POST", { ...report, version: 2 })).status, 400);
  assert.equal((await request(path + "/attempts", "POST", { ...report, attempt: { ...raw, evidence: [] } })).status, 400);
  assert.equal((await request(path + "/attempts", "POST", raw)).status, 400);
  const concurrent = await Promise.all([request(path + "/attempts", "POST", report), request(path + "/attempts", "POST", report)]);
  assert.deepEqual(concurrent.map(({ status }) => status), [200, 200]);
  const [first, repeated] = await Promise.all(concurrent.map((item) => item.json()));
  assert.deepEqual(first.attempt, repeated.attempt);
  assert.equal(first.attempt.report.timing, "unrecorded");
  const [learner] = first.attempt.evidence;
  assert.deepEqual(learner, { version: 1, operationId: raw.id, eventId: raw.id, source: "learner", producer: "careeros",
    assurance: "self-reported", kind: "learner-report", recordedAt: learner.recordedAt });
  const other = { ...raw, id: randomUUID() };
  assert.equal((await request(path + "/attempts", "POST", { ...report, attempt: other })).status, 200);

  const appendPath = path + "/attempts/" + raw.id + "/evidence";
  const event = { version: 1, kind: "practice-link-requested", operationId: randomUUID(), eventId: randomUUID() };
  assert.equal((await request(appendPath, "POST", event, false)).status, 401);
  assert.equal((await request(appendPath, "POST", { ...event, producer: "forged" })).status, 400);
  assert.equal((await request(appendPath, "POST", { ...event, observedAt: now })).status, 400);
  for (const future of [
    { kind: "problem-selected" }, { kind: "judge-verdict", result: "accepted" }, { kind: "cpp-run-result", result: "passed" },
  ]) assert.equal((await request(appendPath, "POST", { ...event, ...future })).status, 403);
  const rival = { ...event, operationId: randomUUID() };
  const produced = await Promise.all([request(appendPath, "POST", event), request(appendPath, "POST", rival)]);
  assert.deepEqual(produced.map(({ status }) => status), [200, 200]);
  const [created, replayed] = await Promise.all(produced.map((item) => item.json()));
  assert.deepEqual(created.evidence, replayed.evidence);
  assert.equal(created.evidence.source, "workspace");
  assert.equal(created.evidence.assurance, "workspace-observed");
  assert.equal((await request(path + "/attempts/" + other.id + "/evidence", "POST", event)).status, 409);
  assert.equal((await request(appendPath, "POST", { ...event, operationId: created.evidence.operationId, eventId: randomUUID() })).status, 409);

  const after = (await (await request(path)).json()).problem;
  assert.deepEqual(after.attempts.find(({ id }: { id: string }) => id === raw.id).evidence, [learner, created.evidence]);
  for (const field of ["status", "shortNote", "nextRevisionAt", "lastRevisionAt", "reviewOutcomes"])
    assert.deepEqual(after[field], before[field]);
  assert.deepEqual(after.attempts.find(({ id }: { id: string }) => id === raw.id).mistakeEdits, undefined);
  if (port) {
    const { Problem } = await import("../src/api/models");
    const row = await Problem.collection.findOne({ _id: new (await import("mongoose")).Types.ObjectId(problem.id) });
    assert.deepEqual(row?.attempts?.find(({ id }: { id: string }) => id === raw.id).evidence, [learner, created.evidence]);
  }
});

test("DSA challenge routes enforce blind views, original attempts, replay and exposure across seeds", async () => {
  assert.equal((await request("/dsa-evidence/challenges", "GET", undefined, false)).status, 401);
  const { anchors } = await (await request("/dsa-evidence/challenges")).json();
  const {challengePacks}=await import("../src/api/dsaChallenge/content");
  assert.equal(anchors.length, 10);
  const paths = anchors.map((row: { id: string }) => "/problems/" + row.id);
  for (const [index, path] of paths.entries()) {
    const { problem: before } = await (await request(path)).json();
    const attemptId = randomUUID();
    const body = { id: randomUUID(), version: 1, attemptId, seed: 0 };
    const route = path + "/challenges";
    assert.equal((await request(route, "POST", body, false)).status, 401);
    assert.equal((await request(route, "POST", body)).status, 422);
    const now = new Date().toISOString();
    const manual = { id: attemptId, startedAt: now, finishedAt: now, hints: 0, lesson: "", outcome: "Solved independently",
      report: { source: "learner", timing: "unrecorded" } };
    assert.equal((await request(path + "/attempts", "POST", { version: 1, attempt: manual })).status, 200);
    const competingStarts = await Promise.all([request(route, "POST", body), request(route, "POST", body)]);
    assert.deepEqual(competingStarts.map(({ status }) => status), [200, 200]);
    const [{ challenge: active }, { challenge: repeated }] = await Promise.all(competingStarts.map((item) => item.json()));
    assert.deepEqual(active, repeated);
    assert.equal(active.transfer, undefined);
    assert.equal(active.blind.answer, undefined);
    assert.equal(active.blind.hint, undefined);
    const endpoint = route + "/" + body.id;
    assert.equal((await request(paths[(index+1)%paths.length] + "/challenges/" + body.id)).status, 404);
    assert.equal((await request(endpoint, "GET", undefined, false)).status, 401);
    assert.equal((await request(route, "POST", { ...body, id: randomUUID(), seed: 1 })).status, 409);
    assert.equal((await request(endpoint, "POST", { action: "open-transfer", revision: 0, operationId: randomUUID() })).status, 409);
    const pack=challengePacks[index];
    const choice = pack.blind.expected;
    const answer = { action: "blind-answer", revision: 0, operationId: randomUUID(), choice, preAnswerConfidence:"confident", reasoning: "Private explanation" };
    const competingAnswers = await Promise.all([request(endpoint, "POST", answer),
      request(endpoint, "POST", { ...answer, operationId: randomUUID() })]);
    assert.deepEqual(competingAnswers.map(({ status }) => status).sort(), [200, 409]);
    const winner = competingAnswers[0].ok ? answer.operationId : undefined;
    const blindCommitted = await (await request(endpoint)).json();
    assert.equal(blindCommitted.challenge.blind.answer.correct, true);
    assert.equal(blindCommitted.challenge.transfer, undefined);
    if (winner) assert.equal((await request(endpoint, "POST", answer)).status, 200);

    const openTransfer = { action: "open-transfer", revision: 1, operationId: randomUUID() };
    const { challenge: transfer } = await (await request(endpoint, "POST", openTransfer)).json();
    assert.equal(transfer.transfer.answer, undefined);
    assert.equal(transfer.transfer.hint, undefined);
    assert.equal(transfer.transfer.solution, undefined);
    const check = {
      action: "transfer-answer", operationId: randomUUID(), revision: index === 1 ? 3 : 2,
      choice: pack.transfer.expected, output: pack.transfer.samples[0].output, preAnswerConfidence:"uncertain",
    };
    if (index === 1) {
      const exposed = await request(endpoint, "POST", { action: "show-solution", revision: 2, operationId: randomUUID() });
      assert.match((await exposed.json()).challenge.transfer.solution.source, /int main/);
    }
    assert.equal((await request(endpoint, "POST", { ...check, evidence: "judge-verified" })).status, 400);
    const replies = await Promise.all([request(endpoint, "POST", check), request(endpoint, "POST", check)]);
    assert.deepEqual(replies.map(({ status }) => status), [200, 200]);
    const [{ challenge: completed }, { challenge: retried }] = await Promise.all(replies.map((item) => item.json()));
    assert.deepEqual(completed, retried);
    assert.equal(completed.transfer.answer.heldOut, index !== 1);
    const replay = await request(route, "POST", { ...body, id: randomUUID() });
    assert.deepEqual((await replay.json()).challenge, completed);
    const { challenge: retake } = await (await request(route, "POST", { ...body, id: randomUUID(), seed: 1 })).json();
    assert.equal(retake.practiceOnly, true);
    assert.notEqual(retake.blind.prompt, completed.blind.prompt);
    const { problem: after } = await (await request(path)).json();
    assert.equal(after.challengeSessions, undefined);
    for (const field of ["status", "nextRevisionAt", "lastRevisionAt", "reviewOutcomes"])
      assert.deepEqual(after[field], before[field]);
    if (port) {
      const { Problem } = await import("../src/api/models");
      const stored = await Problem.collection.findOne({ _id: new (await import("mongoose")).Types.ObjectId(anchors[index].id) });
      assert.equal(stored?.challengeSessions.length, 2);
      assert.equal(stored?.challengeSessions[0].events.filter(({ action }: { action: string }) => action === "transfer-answer").length, 1);
    }
    if (index === 1) {
      assert.equal((await request(path, "DELETE")).status, 200);
      assert.equal((await request(endpoint)).status, 404);
      const { records } = await (await request("/archives")).json();
      const archive = records.find(({ title }: { title: string }) => title === before.title);
      assert.ok(archive);
      if (!port || (await (await import("mongoose")).default.connection.db!.command({ hello: 1 })).setName) {
        assert.equal((await request("/archives/problem/" + archive.id + "/restore", "POST")).status, 200);
        assert.deepEqual((await (await request(endpoint)).json()).challenge, completed);
      }
    }
  }
});

test("the intelligence projection reflects first-pass calibration and preserves duplicate catalog URLs", async () => {
  const summary=await request("/dsa-evidence/summary");
  assert.equal(summary.headers.get("cache-control"),"private, no-store");
  const data=await summary.json();
  assert.equal(data.version,1);
  assert.equal(data.patterns.length,23);
  assert.equal(data.actions.length,10);
  const {members}=await (await request("/dsa-evidence/pattern?name=Sliding%20window")).json();
  assert.equal(members.length,data.patterns.find((p:{name:string})=>p.name==="Sliding window").occurrences);
  assert.ok(members.some((m:{title:string})=>m.title==="Longest Substring Without Repeating Characters"));
  assert.equal((await request("/dsa-evidence/pattern?name=unsupported")).status,404);
  assert.equal(data.calibration.correctConfident,10);
  assert.equal(data.calibration.correctUncertain,9);
  assert.equal(data.transferred,9);
  assert.ok(data.total>=938);
  const json=JSON.stringify(data);
  for(const field of ["expectedChoice","expectedOutput","practiceOnly","reasoning","operationId"]) assert.ok(!json.includes(field));
  const lookup=await request("/dsa-evidence/lookup?url="+encodeURIComponent("https://leetcode.com/problems/number-of-islands/description/"));
  const {matches}=await lookup.json();
  assert.ok(matches.length>=2);
  assert.equal(new Set(matches.map((m:{id:string})=>m.id)).size,matches.length);
  assert.ok(new Set(matches.map((m:{set:string})=>m.set)).size>1);
});

test("authenticated DSA interview saves the first response, serializes reflection and rejects stale submissions", async () => {
  const id=randomUUID(), base="/interviews/"+id;
  const settings={version:1,content:"dsa-problem-solving@1",id,mode:"mixed",blind:true,minutes:15,seed:3};
  const {version:_version,...start}=settings;
  const open=await Promise.all([request("/interviews","POST",start),request("/interviews","POST",start)]);
  const [{interview:a},{interview:b}]=await Promise.all(open.map(r=>r.json()));
  assert.deepEqual(a.questions,b.questions);assert.equal(a.results,undefined);
  assert.equal((await request(base,"GET",undefined,false)).status,401);
  const answer={revision:0,operationId:randomUUID(),questionId:a.questions[0].id,answer:"Clarify input bounds"};
  const writes=await Promise.all([request(base+"/answer","POST",answer),request(base+"/answer","POST",answer)]);
  assert.deepEqual(writes.map(r=>r.status),[200,200]);
  const finish={revision:1,operationId:randomUUID()};
  const done=await request(base+"/complete","POST",finish);
  const {interview}=await done.json();
  assert.equal(interview.firstAnswers[0].answer,answer.answer);
  assert.equal(interview.results.completion.evaluation[0].evidence,"ungraded");
  assert.ok(interview.practiceProblem.url.startsWith("https://leetcode.com/problems/"));
  const ref={revision:2,operationId:randomUUID(),questionId:"reflection",answer:"Try empty input first"};
  const choices=await Promise.all([request(base+"/answer","POST",ref),request(base+"/answer","POST",{...ref,operationId:randomUUID(),answer:"Other tab"})]);
  assert.deepEqual(choices.map(r=>r.status).sort(),[200,409]);
  assert.equal((await request(base+"/answer","POST",{...answer,operationId:randomUUID(),revision:3})).status,409);
  assert.equal((await (await request(base)).json()).interview.revision,3);
});

test("theory progress validates editions, serializes concurrent saves and preserves exposure on reset", async () => {
  const ref = "dbms.last-ticket@1";
  const path = "/theory/" + encodeURIComponent(ref);
  const position = { scene: "race", scenario: "B", frame: "read-second" };
  const draft = { expected: null, operation: randomUUID(), change: {position, prediction: {id:"double-confirmation", choice:1}} };
  assert.equal((await request("/theory", "GET", undefined, false)).status, 401);
  assert.equal((await request(path, "PUT", draft, false)).status, 401);
  assert.equal((await request("/theory/dbms.last-ticket@99", "PUT", draft)).status, 409);
  assert.equal((await request(path, "PUT", {...draft, change:{position:{...position,frame:"deleted"}}})).status, 400);
  assert.equal((await request(path, "PUT", {...draft, owner:"another-account"})).status, 400);
  const repeated = await Promise.all([request(path,"PUT",draft),request(path,"PUT",draft)]);
  assert.deepEqual(repeated.map(reply=>reply.status),[200,200]);
  const {record:first} = await repeated[0].json();
  assert.deepEqual((await repeated[1].json()).record,first);
  assert.equal(first.predictions["double-confirmation"].choice,1);
  const finished = {position:{scene:"recall",scenario:"B",frame:"start"}, finish:true, revealRecall:true, recall:{invitation:"commit first"}};
  const signedWrites = [1,2].map(() => ({ expected:first.revision,operation:randomUUID(),change:finished }));
  const concurrent = await Promise.all(signedWrites.map(input=>request(path,"PUT",input)));
  assert.deepEqual(concurrent.map(reply=>reply.status).sort(),[200,409]);
  const winner = (await concurrent.find(reply=>reply.ok)!.json()).record;
  assert.equal((await request(path,"PUT",draft)).status,409);
  const reset = await request(path,"PUT",{expected:winner.revision,operation:randomUUID(),change:{position:null}});
  assert.equal(reset.status,200);
  const {record} = await reset.json();
  assert.equal(record.position,null);
  assert.equal(record.completedAt,winner.completedAt);
  assert.equal(record.recallExposedAt,winner.recallExposedAt);
  assert.deepEqual(record.predictions,first.predictions);
  assert.deepEqual(record.recall,{invitation:"commit first"});
  assert.deepEqual((await (await request("/theory")).json()).records.find((row:{_id:string})=>row._id===ref),record);
});

test("private visual transfer withholds the key, locks first evidence under races, and preserves it on reset", async () => {
  const path="/theory/networks.journey-of-a-click@1";
  const feedback=path+"/feedback/transfer";
  const action = {edition:"journey.visual-recall@1", task:"transfer", action:"submit", answers:["http","no","compare gateway and app request IDs"]};
  const first = {expected:null,operation:randomUUID(),change:{visual:action}};
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.equal((await request(path,"PUT",first,false)).status,401);
  assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
  assert.equal((await request(feedback,"POST",{answers:action.answers})).status,400);
  for (const invalid of [{matches:[true]}, {edition:"journey.visual-recall@2"}, {owner:"other"}, {answers:[]}])
    assert.equal((await request(path,"PUT",{...first,change:{visual:{...action,...invalid}}})).status,400);
  const both=await Promise.all([request(path,"PUT",first),request(path,"PUT",first)]);
  assert.deepEqual(both.map(r=>r.status),[200,200]);
  const record=(await both[0].json()).record;
  assert.deepEqual((await both[1].json()).record,record);
  assert.deepEqual((await (await request(feedback,"POST",{})).json()).matches,[true,true]);
  assert.deepEqual((await (await request(feedback,"POST",{answers:["DNS","yes",""]})).json()).matches,[false,false]);
  const contenders = ["diagram","interview"].map(task=>({expected:record.revision,operation:randomUUID(),change:{visual:{edition:action.edition,task,action:"reveal"}}}));
  const race=await Promise.all(contenders.map(s=>request(path,"PUT",s)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const winner=(await race.find(r=>r.ok)!.json()).record;
  assert.equal((await request(path,"PUT",{...first,expected:winner.revision,operation:randomUUID()})).status,409);
  const reset=(await(await request(path,"PUT",{expected:winner.revision,operation:randomUUID(),change:{position:null}})).json()).record;
  assert.deepEqual(reset.visual,winner.visual);
  if(port) assert.deepEqual((await (await import("mongoose")).default.connection.db!.collection("theoryprogress").findOne({_id:reset._id}))?.visual,winner.visual);
});

test("JVM transfer has a private key and one frozen response across competing authenticated clients", async () => {
  const path="/theory/java.retained-export@1", feedback=path+"/feedback/transfer";
  const visual={edition:"retained-export.recall@1",task:"transfer",action:"submit",answers:["pending","no","Remove the cancelled callback."]};
  const write={expected:null,operation:randomUUID(),change:{visual}};
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.equal((await request(path,"PUT",write,false)).status,401);
  assert.deepEqual(await(await request(feedback,"POST",{})).json(),{});
  assert.equal((await request(feedback,"POST",{answers:visual.answers})).status,400);
  assert.equal((await request(path,"PUT",{...write,owner:"another workspace"})).status,400);
  const race=await Promise.all([request(path,"PUT",write),request(path,"PUT",{...write,operation:randomUUID(),change:{visual:{...visual,answers:["metrics","yes","Other hypothesis"]}}})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const saved=(await race.find(r=>r.ok)!.json()).record;
  const a=saved.visual.attempts.transfer;
  const retry={operation:saved.revision,expected:null,change:{visual:{...visual,answers:a.answers}}};
  assert.deepEqual((await(await request(path,"PUT",retry)).json()).record,saved);
  const res=await(await request(feedback,"POST",{})).json();
  assert.deepEqual(res.matches,a.answers[0]==="pending"?[true,true]:[false,false]);
  assert.deepEqual((await(await request(feedback,"POST",{answers:["pending","no","replay"]})).json()).matches,[true,true]);
  assert.deepEqual((await(await request("/theory")).json()).records.find((r:{_id:string})=>r._id===saved._id),saved);
});

test("index transfer protects the reference and first response across duplicate writes and bookmark reset",async()=>{
  const db = port ? (await import("mongoose")).default.connection.db : undefined;
  const readSchedules = () => db?.collection("problems").find({}, {
    projection: { status: 1, nextRevisionAt: 1, lastRevisionAt: 1, revisionCount: 1 },
  }).sort({ _id: 1 }).toArray();
  const before = await readSchedules();
  if (db) assert.ok(before?.length, "expected populated DSA fixture");
  const path="/theory/dbms.finding-one-in-a-million@1";
  const endpoint=path+"/feedback/transfer";
  const visual={edition:"finding-one.recall@1",task:"transfer",action:"submit",answers:["table","yes","Check the match fraction and where payloads live."]};
  const input={expected:null,operation:randomUUID(),change:{visual}};
  assert.equal((await request(endpoint,"POST",{},false)).status,401);
  assert.equal((await request(path,"PUT",input,false)).status,401);
  assert.deepEqual(await(await request(endpoint,"POST",{})).json(),{});
  assert.equal((await request(endpoint,"POST",{answers:visual.answers})).status,400);
  const same=await Promise.all([request(path,"PUT",input),request(path,"PUT",input)]);
  assert.deepEqual(same.map(r=>r.status),[200,200]);
  const {record}=await same[0].json();
  assert.deepEqual((await same[1].json()).record,record);
  assert.deepEqual((await(await request(endpoint,"POST",{})).json()).matches,[true,true]);
  assert.deepEqual((await(await request(endpoint,"POST",{answers:["index","no",""]})).json()).matches,[false,false]);
  const reset=await request(path,"PUT",{expected:record.revision,operation:randomUUID(),change:{position:null}});
  assert.deepEqual((await reset.json()).record.visual,record.visual);
  assert.equal((await request(path,"PUT",{...input,change:{visual:{...visual,action:"reveal"}}})).status,409);
  const catalog = await request("/theory");
  assert.equal(catalog.status, 200);
  assert.ok((await catalog.json()).suggestion.title);
  if (db) assert.deepEqual(await readSchedules(), before);
});

test("PostgreSQL lesson persists only confirmed predictions and protects its transfer key in v5", async () => {
  const path = "/theory/dbms.same-query@1";
  const feedback = path + "/feedback/transfer";
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
  assert.equal((await request(feedback,"POST",{answers:["paid","no",""]})).status,400);
  const bookmark = { scene:"trace", scenario:"repeatable-read:commit", frame:"writer-end" };
  const write = { expected:null, operation:randomUUID(), change:{ position:bookmark, prediction:{ id:bookmark.scenario, choice:0 } } };
  const saves = await Promise.all([request(path,"PUT",write),request(path,"PUT",write)]);
  assert.deepEqual(saves.map((response) => response.status),[200,200]);
  const {record} = await saves[0].json();
  assert.deepEqual((await saves[1].json()).record,record);
  assert.equal(record.predictions[bookmark.scenario].choice,0);
  assert.deepEqual(record.position,bookmark);
  const submit = await request(path,"PUT",{
    expected:record.revision, operation:randomUUID(),
    change:{visual:{edition:"same-query.recall@1",task:"transfer",action:"submit",answers:["paid","no","The first data statement sets the snapshot."]}},
  });
  assert.equal(submit.status,200);
  const saved = (await submit.json()).record;
  assert.deepEqual((await(await request(feedback,"POST",{})).json()).matches,[true,true]);
  const backup = await (await request("/backup")).json();
  assert.equal(backup.version,5);
  assert.deepEqual(backup.records.theory.find((entry:{_id:string})=>entry._id===saved._id),saved);
});

test("protected lock-order transfer preserves its first response, hints and exposure", async () => {
  const path="/theory/os.waiting-forever@1";
  const feedback=path+"/feedback/transfer";
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
  assert.equal((await request(feedback,"POST",{answers:["cobalt","no",""]})).status,400);
  const base={edition:"waiting-forever.recall@1",task:"transfer"};
  const hint=await request(path,"PUT",{expected:null,operation:randomUUID(),change:{visual:{...base,action:"hint"}}});
  assert.equal(hint.status,200);
  const hinted=(await hint.json()).record;
  const afterHint=await (await request(feedback,"POST",{})).json();
  assert.ok(afterHint.hint);
  assert.equal(afterHint.reference,undefined);
  const submit={expected:hinted.revision,operation:randomUUID(),change:{visual:{...base,action:"submit",answers:["cobalt","no","Take Amber first across both paths."]}}};
  const same=await Promise.all([request(path,"PUT",submit),request(path,"PUT",submit)]);
  assert.deepEqual(same.map(result=>result.status),[200,200]);
  const record=(await same[0].json()).record;
  assert.deepEqual((await same[1].json()).record,record);
  assert.deepEqual((await (await request(feedback,"POST",{})).json()).matches,[true,true]);
  const reset=await request(path,"PUT",{expected:record.revision,operation:randomUUID(),change:{position:null}});
  assert.deepEqual((await reset.json()).record.visual,record.visual);
  const backup=await (await request("/backup")).json();
  assert.deepEqual(backup.records.theory.find((entry:{_id:string})=>entry._id===record._id).visual,record.visual);
});

test("Spring protected transfer validates access, idempotent submission and retained exposure", async () => {
  const path="/theory/spring.order-service@1";
  const feedback=path+"/feedback/transfer";
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
  assert.equal((await request(feedback,"POST",{answers:["yes","409",""]})).status,400);
  const submit={expected:null,operation:randomUUID(),change:{
    visual:{edition:"order-service.recall@1",task:"transfer",action:"submit",answers:["yes","409","Tenant plus key identifies the request."]},
  }};
  const responses=await Promise.all([request(path,"PUT",submit),request(path,"PUT",submit)]);
  assert.deepEqual(responses.map(response=>response.status),[200,200]);
  const saved=(await responses[0].json()).record;
  assert.deepEqual((await responses[1].json()).record,saved);
  assert.deepEqual((await (await request(feedback,"POST",{})).json()).matches,[true,true]);
  const reset=await request(path,"PUT",{expected:saved.revision,operation:randomUUID(),change:{position:null}});
  assert.deepEqual((await reset.json()).record.visual,saved.visual);
});

test("LLD and HLD keep independent protected transfers, first responses and interview rubrics", async () => {
  const editions = [
    ["lld.design-interview@1","design.lending.recall@1",["no","8","Keep active ownership under a storage constraint."]],
    ["hld.design-interview@1","design.reporting.recall@1",["1","no","Read completed reports from the authority on cache misses."]],
  ] as const;
  for (const [ref, edition, answers] of editions) {
    const path = "/theory/" + ref;
    const feedback = path + "/feedback/transfer";
    assert.equal((await request(feedback,"POST",{},false)).status,401);
    assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
    const attempt = {expected:null,operation:randomUUID(),change:{visual:{edition,task:"transfer",action:"submit",answers}}};
    const responses = await Promise.all([request(path,"PUT",attempt),request(path,"PUT",attempt)]);
    assert.deepEqual(responses.map((response) => response.status),[200,200]);
    const { record } = await responses[0].json();
    assert.deepEqual((await responses[1].json()).record,record);
    const official = await (await request(feedback,"POST",{})).json();
    assert.deepEqual(official.matches,[true,true]);
    assert.equal(official.reference.length,2);
    const open = await request(path,"PUT",{expected:record.revision,operation:randomUUID(),
      change:{visual:{edition,task:"interview",action:"submit",answers:["An independently written design."]}}});
    assert.equal(open.status,200);
    const interview = await (await request(path+"/feedback/interview","POST",{})).json();
    assert.equal(interview.reference.length,2);
    assert.equal(interview.matches,undefined);
    const { record: explanation } = await open.json();
    const selfReview = await request(path,"PUT",{expected:explanation.revision,operation:randomUUID(),
      change:{visual:{edition,task:"interview",action:"rubric",checks:[0,2]}}});
    assert.equal(selfReview.status,200);
    assert.deepEqual((await selfReview.json()).record.visual.attempts.interview.checks,[0,2]);
  }
});

test("DevOps protected transfer preserves first response and never grades open-ended explanations", async () => {
  const path = "/theory/devops.order-delivery@1";
  const feedback = path + "/feedback/transfer";
  assert.equal((await request(feedback,"POST",{},false)).status,401);
  assert.deepEqual(await (await request(feedback,"POST",{})).json(),{});
  const hint = await request(path,"PUT",{expected:null,operation:randomUUID(),change:{visual:{
    edition:"delivery.versioned-rollback@1",task:"transfer",action:"hint",
  }}});
  assert.equal(hint.status,200);
  const { record } = await hint.json();
  const before = await (await request(feedback,"POST",{})).json();
  assert.ok(before.hint);
  assert.equal(before.reference,undefined);
  const submission = {expected:record.revision,operation:randomUUID(),change:{visual:{
    edition:"delivery.versioned-rollback@1",task:"transfer",action:"submit",answers:["no","yes","Restore compatibility, then check the customer path."],
  }}};
  const responses = await Promise.all([request(path,"PUT",submission),request(path,"PUT",submission)]);
  assert.deepEqual(responses.map((response) => response.status),[200,200]);
  const saved = (await responses[0].json()).record;
  assert.deepEqual((await responses[1].json()).record,saved);
  assert.deepEqual((await (await request(feedback,"POST",{})).json()).matches,[true,true]);
  assert.equal(saved.visual.attempts.transfer.hintAt,record.visual.attempts.transfer.hintAt);
  const interview = await request(path,"PUT",{expected:saved.revision,operation:randomUUID(),change:{visual:{
    edition:"delivery.versioned-rollback@1",task:"interview",action:"submit",answers:["Pause expansion and compare schema and cohort signals."],
  }}});
  assert.equal(interview.status,200);
  const report = await (await request(path + "/feedback/interview","POST",{})).json();
  assert.ok(report.reference);
  assert.equal(report.matches,undefined);
});

test("tutor commands authenticate, withstand competing starts and edits, and keep grading independent",async()=>{
  const initial=await request("/tutor");assert.equal(initial.status,200);assert.match(initial.headers.get("cache-control")??"",/no-store/);
  const v=await initial.json();assert.ok(v.plan.length);assert.equal(v.session,null);
  const start={operation:randomUUID(),session:randomUUID(),expected:0,action:"start",settings:v.settings,keys:v.plan};
  assert.equal((await request("/tutor","POST",start,false)).status,401);
  assert.equal((await request("/tutor","POST",{...start,owner:"another"})).status,400);
  assert.equal((await request("/tutor?minutes=-1")).status,400);
  assert.equal((await request("/tutor","POST",{...start,keys:["missing-route"]})).status,409);
  const starts=await Promise.all([request("/tutor","POST",start),request("/tutor","POST",start)]);
  assert.deepEqual(starts.map(r=>r.status),[200,200]);
  assert.equal((await request("/tutor","POST",{...start,operation:randomUUID(),session:randomUUID()})).status,409);
  const compete=(action:string)=>({operation:randomUUID(),session:start.session,action,expected:1,key:v.plan[0]});
  const a=compete("skip"),b=compete("done");const edits=await Promise.all([request("/tutor","POST",a),request("/tutor","POST",b)]);
  assert.deepEqual(edits.map(r=>r.status).sort(),[200,409]);
  const winner=edits[0].status===200?a:b;
  const replay=await (await request("/tutor","POST",winner)).json();
  assert.equal(replay.session.revision,2);assert.equal(replay.session.items[0].state,winner.action==="skip"?"skipped":"done");
  const confirmed=await (await request("/tutor")).json();assert.deepEqual(confirmed.session,replay.session);
  assert.deepEqual(confirmed.summary,v.summary);
  const end=await request("/tutor","POST",{session:start.session,operation:randomUUID(),expected:2,action:"end"});assert.equal(end.status,200);
  const next=await (await request("/tutor")).json();assert.equal(next.session,null);assert.equal(next.ended[0].id,start.session);assert.deepEqual(next.settings,v.settings);
});

test("tutor review postponement checks the original date and repeated requests move it once",async()=>{
 const response=await request("/problems","POST",{title:"Tutor recall example",topicId,status:"solved",platformName:"Practice",platformUrl:"https://example.org/practice/tutor"});
 assert.equal(response.status,201);const {problem}=await response.json();
 const path="/problems/"+problem._id+"/snooze";assert.ok(problem.nextRevisionAt);
 const cmd={days:1,expectedNextRevisionAt:problem.nextRevisionAt};
 const results=await Promise.all([request(path,"POST",cmd),request(path,"POST",cmd)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const saved=await results.find(r=>r.status===200)!.json();
 assert.equal(saved.problem.revisionCount,problem.revisionCount);assert.equal(saved.problem.status,"solved");
 assert.equal(Date.parse(saved.problem.nextRevisionAt)-Date.parse(problem.nextRevisionAt),86400000);
 assert.equal((await request(path,"POST",cmd)).status,409);
});

test("career requests preserve first responses, server-side disclosure, and compare-and-swap edits", async () => {
  for(const path of ["/career","/career/plan?days=1&context=office&minutes=0"])assert.equal((await request(path,"GET",undefined,false)).status,401);
  const cmd=(expected:number,action:string,data:Record<string,unknown>)=>({expected,id:randomUUID(),action,data});
  const post=(c:ReturnType<typeof cmd>)=>request("/career","POST",c);
  const round=cmd(0,"round",{project:"",config:{Subjects:"behavior",Level:"Any","Experience lens":"Working engineer",Minutes:"30",Questions:"2",Mode:"Behavioral",Guidance:"Independent"}});
  assert.equal((await request("/career","POST",round,false)).status,401);
  assert.deepEqual((await Promise.all([post(round),post(round)])).map(r=>r.status),[200,200]);
  const view=async()=>await (await request("/career")).json();
  const started=await view();assert.equal(started.revision,1);assert.equal(started.rounds.length,1);
  const [first,second]=started.rounds[0].questions;assert.equal(first.reference,undefined);assert.equal(first.hint,undefined);
  const respond=(text:string)=>cmd(1,"answer",{round:round.id,key:first.id,text,confidence:"Uncertain"});
  const left=respond("First candidate"),right=respond("Concurrent draft");
  const results=await Promise.all([post(left),post(right)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const winner=results[0].status===200?left:right;
  assert.equal((await post(winner)).status,200);
  let v=await view();assert.equal(v.revision,2);assert.equal(v.rounds[0].answers[first.id].text,winner.data.text);
  assert.equal(v.rounds[0].questions[0].reference,undefined);assert.equal(v.rounds[0].questions[1].reference,undefined);
  assert.equal((await post(cmd(2,"reveal",{round:round.id,key:second.id}))).status,200);
  assert.equal((await post(cmd(3,"answer",{round:round.id,key:second.id,text:"After reading",confidence:"Certain"}))).status,200);
  assert.equal((await post(cmd(4,"reveal",{round:round.id,key:first.id}))).status,200);
  v=await view();assert.equal(typeof v.rounds[0].questions[0].reference,"string");assert.equal(v.rounds[0].answers[first.id].exposed,false);
  assert.equal((await post(cmd(5,"finish",{round:round.id}))).status,200);
  assert.equal((await post(cmd(6,"answer",{round:round.id,key:first.id,text:"Replacement",confidence:"Certain"}))).status,400);
  v=await view();assert.equal(v.revision,6);assert.equal(v.rounds[0].answers[second.id].exposed,true);assert.equal(v.rounds[0].answers[first.id].assisted,false);
});

test("a full mock links one original completed native section, and excludes sections outside its window",async()=>{
 const v=await(await request("/career")).json(),id=randomUUID();
 const write=(expected:number,action:string,data:Record<string,unknown>,op=randomUUID())=>request("/career","POST",{id:op,expected,action,data});
 assert.equal((await write(v.revision,"round",{project:"",config:{Subjects:"lld,hld",Level:"Any","Experience lens":"Technical lead",Minutes:"30",Questions:"2",Mode:"Full mock",Guidance:"Independent"}},id)).status,200);
 const previous=v.native.find((x:{finished?:string})=>x.finished);assert.ok(previous);
 assert.equal((await write(v.revision+1,"link",{round:id,session:previous.id})).status,400);
 const session=randomUUID(),response=await request("/interviews","POST",{content:"dsa-problem-solving@1",id:session,mode:"mixed",blind:true,minutes:15,seed:1});
 assert.equal(response.status,200);
 assert.equal((await write(v.revision+1,"link",{round:id,session})).status,400);
 const q=(await response.json()).interview.questions[0];
 assert.equal((await request("/interviews/"+session+"/answer","POST",{revision:0,operationId:randomUUID(),questionId:q.id,answer:"Clarify the bounds."})).status,200);
 assert.equal((await request("/interviews/"+session+"/complete","POST",{revision:1,operationId:randomUUID()})).status,200);
 const operation=randomUUID(),link={round:id,session};
 assert.deepEqual((await Promise.all([write(v.revision+1,"link",link,operation),write(v.revision+1,"link",link,operation)])).map(r=>r.status),[200,200]);
 assert.deepEqual((await(await request("/career")).json()).rounds.at(-1).sections,[session]);
 assert.equal((await write(v.revision+2,"link",link)).status,400);
});

test("discovery only serves authorized title projections and home only interprets existing records",async()=>{
 for(const path of ["/discovery","/career/home"])assert.equal((await request(path,"GET",undefined,false)).status,401);
 const index=await(await request("/discovery")).json();
 assert.ok(index.problems.length>900);assert.equal(index.patterns.length,23);
 assert.equal(index.prompts.length,257);
 for(const p of index.prompts){assert.deepEqual(Object.keys(p).sort(),["id","route","title"]);assert.ok(p.route.endsWith("/"+p.id+"/interview")||p.route==="#career/interviews/practice/"+p.id);}
 for(const p of index.problems)assert.deepEqual(Object.keys(p).sort(),["id","key","set","title"]);
 const before=await(await request("/career")).json();
 const home=await(await request("/career/home")).json();assert.ok(Array.isArray(home.blocks));assert.equal(home.items,undefined);assert.equal(home.rounds,undefined);
 const today=await(await request("/career/home?view=today")).json();
 assert.equal(today.decision.weeklyDeferred,true);
 assert.deepEqual(today.decision.plan[0]?.card,home.decision.plan[0]?.card);
 assert.deepEqual(today.decision.skills,[]);
 assert.equal(today.decision.context,undefined);
 assert.ok(JSON.stringify(today).length<JSON.stringify(home).length);
 assert.equal((await(await request("/career")).json()).revision,before.revision);
});

test("a searched interview question opens with its exact identity, withholding its reference across retries",async()=>{
 const id="behavior:conflict", path="/career/prompt/"+id;
 assert.equal((await request(path,"GET",undefined,false)).status,401);
 const prompt=await(await request(path)).json();assert.deepEqual(Object.keys(prompt).sort(),["id","title"]);
 const {revision}=await(await request("/career")).json();
 const command={action:"round",id:randomUUID(),expected:revision,data:{question:id,project:"",config:{Subjects:"behavior",Level:"Any","Experience lens":"Working engineer",Minutes:"0",Questions:"1",Mode:"Question practice",Guidance:"Independent"}}};
 const post=(c:typeof command)=>request("/career","POST",c);
 for(const r of await Promise.all([post(command),post(command)]))assert.equal(r.status,200);
 assert.equal((await post({...command,data:{...command.data,question:"behavior:learning"}})).status,409);
 const state=await(await request("/career")).json();assert.equal(state.revision,revision+1);
 const round=state.rounds.at(-1);assert.deepEqual(round.ids,[id]);assert.equal(round.questions[0].prompt,prompt.title);assert.equal(round.questions[0].reference,undefined);
});

test("external reports stay self-reported, idempotent and isolated from a duplicate pilot placement", async () => {
  const pilot = (await (await request("/dsa-evidence/pilot")).json()).occurrences[0];
  const read = async (id:string) => (await (await request("/problems/" + id)).json()).problem;
  const before = await read(pilot.id);
  const groups = await Promise.all(["set2","set3"].map(async set =>
    (await (await request("/problems?brief=1&set="+set)).json()).problems));
  const other = groups.flat().find(p=>p.platformUrl===before.platformUrl);
  assert.ok(other);
  const path="/problems/"+other._id+"/attempts", at=new Date().toISOString();
  const report={source:"learner",scope:"external",timing:"unrecorded",verdict:"Wrong answer",confidence:"Low"};
  const attempt={id:randomUUID(),startedAt:at,finishedAt:at,hints:0,lesson:"",outcome:"Unsuccessful",report};
  const post=(value=report)=>request(path,"POST",{version:1,attempt:{...attempt,report:value}});
  assert.equal((await post({...report,source:"judge"})).status,400);
  assert.equal((await post()).status,200);
  assert.equal((await post()).status,200);
  assert.equal((await post({...report,verdict:"Accepted"})).status,409);
  const records=(await read(other._id)).attempts.filter((a:{id:string})=>a.id===attempt.id);
  const recordedAt=records[0].evidence[0].recordedAt;
  assert.equal(new Date(recordedAt).toISOString(),recordedAt);
  assert.deepEqual(records,[{...attempt,evidence:[{version:1,source:"learner",assurance:"self-reported",
    operationId:attempt.id,eventId:attempt.id,kind:"learner-report",producer:"careeros",recordedAt}]}]);
  assert.equal((await request(path+"/"+attempt.id+"/mistakes","PATCH",{
    revision:0,operationId:randomUUID(),categories:["boundary"],note:"checked"
  })).status,200);
  assert.deepEqual(await read(pilot.id),before);
});

test("expanded Mongo or memory round rejects stale first answers, forged hints and early review",async()=>{
  const path="/dsa-evidence/mixed";
  for(const suffix of ["","/guides","/status"])assert.equal((await request(path+suffix,"GET",undefined,false)).status,401);
  const post=(revision:string|null,action:unknown)=>request(path,"POST",{operation:randomUUID(),revision,action});
  const first=await (await post(null,"expand")).json();
  assert.equal(first.stage,"predict");
  assert.equal((await post(first.revision,"hint")).status,409);
  const answers=["Trace left","Trace right"].map(reasoning=>({reasoning,confident:false,assisted:false,output:"3"}));
  const race=await Promise.all(answers.map(a=>post(first.revision,a)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const index=race.findIndex(r=>r.ok);
  const saved=await race[index].json();
  assert.equal(saved.saved.reasoning,answers[index].reasoning);
  assert.equal((await request(path+"?review=0")).status,404);
  const hinted=await (await post(saved.revision,"hint")).json();
  assert.ok(hinted.saved.hintAt);
  assert.equal((await post(saved.revision,0)).status,409);
  const checked=await (await post(hinted.revision,0)).json();
  assert.ok(checked.feedback);
  assert.equal((await post(checked.revision,{review:0,confident:true,reasoning:"After",output:"2"})).status,200);
  const review=await (await request(path+"?review=0")).json();
  assert.equal(review.saved.reasoning,answers[index].reasoning);
  assert.equal(review.saved.after[0].reasoning,"After");
  assert.equal(review.saved.hintAt,hinted.saved.hintAt);
});

test("knowledge reads expose only the note signal and leave all backed-up rows intact", async () => {
  const path = "/knowledge?id=dsa:dp";
  assert.equal((await request(path, "GET", undefined, false)).status, 401);
  assert.equal((await request(path + "&offset=-1")).status, 400);
  assert.equal((await request("/knowledge?id=missing")).status, 404);
  const created = await request("/problems", "POST", {
    title: "Map fixture",
    topicId,
    platformUrl: "https://leetcode.com/problems/edit-distance/",
    platformName: "LeetCode",
  });
  assert.equal(created.status, 201);
  const { problem } = await created.json();
  const shortNote = randomUUID();
  const updated = await request("/problems/" + problem._id, "PATCH", {
    status: "revisit",
    shortNote,
  });
  assert.equal(updated.status, 200);
  const readRows = async () => {
    const result = await request("/backup");
    assert.equal(result.status, 200);
    return (await result.json()).records;
  };
  const before = await readRows();
  assert.ok(JSON.stringify(before).includes(shortNote));
  const source = "problem/" + problem._id;
  const events: { kind: string, source: string }[] = [];
  const reminders: { id: string }[] = [];
  let count = 0, scheduled = 0;
  do {
    const offset = Math.max(events.length, reminders.length);
    const response = await request(path + "&offset=" + offset + "&reminders=" + offset);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const { detail } = await response.json();
    assert.ok(!JSON.stringify(detail).includes(shortNote));
    assert.ok(detail.events.length <= 10 && detail.reminders.length <= 10);
    count = detail.count;
    scheduled = detail.scheduled;
    events.push(...detail.events);
    reminders.push(...detail.reminders);
    assert.ok(Math.max(events.length, reminders.length) > offset);
  } while (events.length < count || reminders.length < scheduled);
  assert.equal(events.length, count);
  assert.equal(reminders.length, scheduled);
  assert.equal(events.filter(e => e.kind === "Exposure" && e.source === source).length, 1);
  assert.equal(reminders.filter(r => r.id === source).length, 1);
  assert.deepEqual(await readRows(), before);
});

test("engineering cases require authentication and only one concurrent first response can win", async () => {
  for (const id of ["client","counter","rollback","dock","rollout","relay","surge","decode","signal","boundary","wiring","grain","fetching","transport","checkout","progress","runtime","tail","freshness","cascade","canary","delivery","tracework","patchwork","reviewwork","testwork","evolve","integrate","ticket","align","escalate"]) {
    const route = "/engineering/"+id;
    for (const stage of ["initial","return"]) {
      assert.equal((await request(route+"/"+stage, "GET", undefined, false)).status,401);
    }
    const initial = await (await request(route+"/initial")).json();
    for (const key of ["task","review","external","entry"]) assert.equal(initial[key],undefined);
    assert.equal((await request(route+"/return")).status,404);
  }
  const path = "/engineering/access";
  const post = (body: unknown, auth = true) => request(path, "POST", body, auth);
  const command = (revision: string | null, action: string) => ({
    revision, operation: randomUUID(), stage: "initial", action,
  });
  assert.equal((await request("/engineering", "GET", undefined, false)).status, 401);
  const open = command(null, "open");
  assert.equal((await post(open, false)).status, 401);
  const results = await Promise.all([post(open), post(open)]);
  assert.deepEqual(results.map(x=>x.status),[200,200]);
  const first = await results[0].json();
  assert.equal(first.review,undefined);
  assert.equal(first.task.trace,undefined);
  const inspect = command(first.revision, "inspect");
  const detailed = await (await post(inspect)).json();
  assert.equal(detailed.review,undefined);
  assert.equal(detailed.task.hint,undefined);
  assert.equal((await request(path+"/return")).status,404);
  const responses = ["404","200"].map((first)=>({
    ...command(inspect.operation,"submit"),
    value:{diagnosis:"Private response "+first, hypothesis:"resource ownership",evidence:"read",
    correction:"filter rows",tradeoff:"query scoping",test:"foreign member",confidence:"High",help:"On my own",first,second:"0"},
  }));
  const outcomes=await Promise.all(responses.map(c=>post(c)));
  assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,409]);
  const n=outcomes.findIndex(r=>r.ok);
  const locked=await outcomes[n].json();
  assert.ok(locked.review);
  assert.deepEqual(locked.entry.answer,responses[n].value);
  assert.deepEqual(await (await post(responses[n])).json(),locked);
  assert.equal((await post({...responses[1-n],revision:locked.revision})).status,409);
  assert.equal((await post(command(locked.revision,"hint"))).status,409);
  const own=await request(path+"/initial");
  assert.match(own.headers.get("cache-control")??"",/no-store/);
  assert.deepEqual(await own.json(),locked);
  for(const route of ["/engineering","/knowledge?id=spring:security-boundary","/tutor","/theory","/discovery"]){
    const response=await request(route);
    assert.equal(response.status,200,route);
    const text=await response.text();
    for(const value of [locked.review.explanation,locked.review.verify,"Private response"])assert.ok(!text.includes(value),route);
  }
  const backup=await(await request("/backup")).json();
  assert.ok(backup.features.includes("engineering-lab-v1"));
  assert.deepEqual(backup.records.theory.find((t:{_id:string})=>t._id==="engineering.access@1").lab.initial.answer,locked.entry.answer);
});

test("private routes reject before parsing, login errors are bounded and uncached",async()=>{
  const send=(path:string,body:string,headers:Record<string,string>={})=>fetch(base+path,{
    method:"POST",body,headers:{"content-type":"application/json",...headers}
  });
  for(const [response,status] of [
    [await send("/backup/apply","{"),401],
    [await send("/auth/login","{",{origin:"https://example.invalid"}),403],
    [await send("/auth/login","{"),400],
    [await send("/auth/login",JSON.stringify({username:"x".repeat(17000)})),413],
    [await send("/auth/login","{}",{"content-encoding":"unsupported"}),415],
  ] as const){
    assert.equal(response.status,status);
    assert.equal(response.headers.get("cache-control"),"no-store");
    assert.equal(response.headers.get("x-frame-options"),"DENY");
    assert.equal(response.headers.get("set-cookie"),null);
    assert.ok((await response.text()).length<200);
  }
});

test("marked v5 device plans retain occurrence identity, reject downgrade and stay outside database records", async () => {
  const key = "personal-practice:set4";
  const plan = {version:1,set:"set4",targets:{"2027-01":7},collections:[{name:"Private fixture",ids:["legacy","archived"]}]};
  const devicePreferences = {[key]: JSON.stringify(plan)};
  const exported = await request("/backup/export?version=5","POST",{devicePreferences});
  assert.equal(exported.status,200);
  const backup = await exported.json();
  assert.deepEqual(backup.devicePreferences,devicePreferences);
  assert.ok(backup.features.includes("device-practice-plans-v1"));
  assert.equal(JSON.stringify(backup.records).includes("Private fixture"),false);
  assert.equal((await request("/backup/export?version=4","POST",{devicePreferences})).status,409);
  for (const bad of [{...plan, set:"set1"},{...plan,notes:"private"},{...plan,targets:{"2027-01":-1}}]) {
    assert.equal((await request("/backup/export","POST",{devicePreferences:{[key]:JSON.stringify(bad)}})).status,400);
  }
  const preview = (file:unknown) => request("/backup/preview","POST",{backup:file});
  assert.equal((await preview({...backup,features:backup.features.filter((f:string)=>f!=="device-practice-plans-v1")})).status,400);
  assert.equal((await preview({...backup,devicePreferences:{[key]:JSON.stringify({...plan,targets:{}})}})).status,400);
  const result=await preview(backup);
  assert.equal(result.status,200);
  const {token,report}=await result.json();
  assert.equal(report.added,0);
  assert.equal((await request("/backup/apply","POST",{backup,token})).status,200);
  assert.equal((await (await preview(backup)).json()).report.added,0);
  assert.equal((await (await request("/backup")).json()).devicePreferences,undefined);
});

async function legacyRecoveryFixture() {
  const { draftScope } = await (await request("/auth/status")).json();
  assert.match(draftScope, /^[a-f0-9]{64}$/);
  const create = await request("/problems", "POST", {
    title: "Device recovery " + randomUUID(), topicId, platformName: "LeetCode",
    platformUrl: "https://leetcode.com/problems/sqrtx/", longNote: "Keep the confirmed note.",
  });
  assert.equal(create.status, 201);
  const { problem } = await create.json();
  const problemPath = "/problems/" + problem._id;
  const path = problemPath + "/legacy-progress";
  const headers = { "x-careeros-draft-scope": draftScope };
  return {
    problem, path, problemPath, headers,
    compare: async () => {
      const response = await request(path, "GET", undefined, true, headers);
      assert.equal(response.status, 200);
      return response.json();
    },
    apply: (body: unknown) => request(path, "POST", body, true, headers),
    full: async () => (await (await request(problemPath)).json()).problem,
  };
}

test("retired hydration writes cannot bypass the revision check", async () => {
  const fixture = await legacyRecoveryFixture();
  const initial = await fixture.compare();
  assert.equal((await request(fixture.problemPath, "PATCH", { status: "solved" })).status, 200);
  const confirmed = await fixture.full();
  const oldPayload = { status: "revisit", isPinned: false, nextRevisionAt: null, revisionCompletedAt: null };
  for (const version of [undefined, null, -1, "1", 1.5]) {
    assert.equal((await request(fixture.problemPath, "PATCH", { ...oldPayload, expectedVersion: version })).status, 428);
  }
  assert.equal((await request(fixture.problemPath, "PATCH", { ...oldPayload, expectedVersion: initial.base.version })).status, 409);
  assert.equal((await request(fixture.problemPath, "PATCH", { ...oldPayload, expectedVersion: confirmed.__v,
    expectedUpdatedAt: "invalid" })).status, 409);
  assert.deepEqual(await fixture.full(), confirmed);
  for (const status of ["revisit", "solved"]) {
    const current = await fixture.compare();
    const response = await request(fixture.problemPath, "PATCH", {
      status, expectedVersion: current.base.version, expectedUpdatedAt: current.base.updatedAt,
    });
    assert.equal(response.status, 200);
    assert.equal((await fixture.full()).status, status);
  }
});

test("device recovery compares exact occurrences and validates scope, revision and supported fields", async () => {
  const fixture = await legacyRecoveryFixture();
  assert.equal((await request(fixture.path, "GET", undefined, false, fixture.headers)).status, 401);
  assert.equal((await request(fixture.path)).status, 403);
  for (const method of ["GET", "POST"]) {
    assert.equal((await request(fixture.path, method, undefined, true, { "x-careeros-draft-scope": "different" })).status, 403);
  }
  for (const route of ["/problems", "/activity", "/general-notes"]) {
    assert.equal((await request(route, "GET", undefined, true, { "x-careeros-draft-scope": "different" })).status, 403);
  }
  const initial = await fixture.compare();
  assert.equal(initial.progress.status, "unsolved");
  assert.equal(initial.progress.nextRevisionAt, null);
  assert.equal("longNote" in initial, false);
  for (const body of [
    { changes: { status: "revisit" } },
    { base: { version: 0 }, changes: { status: "revisit" } },
    { base: { version: "0", updatedAt: null }, changes: { status: "revisit" } },
    { base: { version: 0, updatedAt: "bad" }, changes: { status: "revisit" } },
    { base: initial.base, changes: { status: "shaky" } },
    { base: initial.base, changes: { status: "revisit", longNote: "bad" } },
    { base: initial.base, changes: { nextRevisionAt: "bad" } },
    { base: initial.base, changes: { revisionCount: -1 } },
    { base: initial.base, changes: { updatedAt: "2020-01-01T00:00:00.000Z" } },
  ]) assert.equal((await fixture.apply(body)).status, 400, JSON.stringify(body));
  const missing = "/problems/" + "9".repeat(24) + "/legacy-progress";
  assert.equal((await request(missing, "GET", undefined, true, fixture.headers)).status, 404);
  assert.equal((await request(missing, "POST", { base: initial.base, changes: { status: "solved" } }, true, fixture.headers)).status, 404);
  assert.deepEqual(await fixture.compare(), initial);
});

test("competing device recovery commands have one durable winner and exact retry converges", async () => {
  const fixture = await legacyRecoveryFixture();
  const original = await fixture.compare();
  const commands = ["solved", "revisit"].map(status => ({ base: original.base, changes: { status } }));
  const responses = await Promise.all(commands.map(command => fixture.apply(command)));
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
  const winner = responses.findIndex(response => response.status === 200);
  const { outcome, current } = await responses[winner].json();
  assert.equal(outcome, "applied");
  assert.equal(current.base.version, original.base.version + 1);
  assert.equal(current.progress.status, commands[winner].changes.status);
  assert.ok(current.progress.nextRevisionAt);
  const replay = await fixture.apply(commands[winner]);
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), { outcome: "matches", current });
  assert.equal((await fixture.apply(commands[1 - winner])).status, 409);
  assert.deepEqual(await fixture.compare(), current);
  assert.equal((await fixture.full()).longNote, "Keep the confirmed note.");
  const activity = await (await request("/activity?set=set2&limit=5000")).json();
  const transitions = activity.activities.filter((event: { problem: { _id: string } }) => event.problem?._id === fixture.problem._id);
  assert.deepEqual(transitions.map((event: { kind: string }) => event.kind), [commands[winner].changes.status]);
  const stale = { base: current.base, changes: { isPinned: true } };
  assert.equal((await request(fixture.problemPath, "PATCH", { status: "skipped" })).status, 200);
  assert.equal((await fixture.apply(stale)).status, 409);
  assert.equal((await fixture.compare()).progress.isPinned, false);
});

test("device recovery imports sparse progress once and preserves unrelated record data", async () => {
  const fixture = await legacyRecoveryFixture();
  if (port) {
    const { Problem } = await import("../src/api/models");
    const { Types } = await import("mongoose");
    await Problem.collection.updateOne({ _id: new Types.ObjectId(fixture.problem._id) },
      { $unset: { __v: 1, updatedAt: 1, revisionStage: 1 } });
  }
  const before = await fixture.compare();
  if (port) assert.deepEqual(before.base, { version: 0, updatedAt: null });
  const command = { base: before.base, changes: {
    isPinned: true, revisionCount: 3, lastRevisionAt: "2025-01-02T01:02:03.010Z",
  } };
  const applied = await fixture.apply(command);
  assert.equal(applied.status, 200);
  assert.equal((await applied.json()).outcome, "applied");
  const after = await fixture.compare();
  assert.deepEqual(after.progress, { ...before.progress, ...command.changes });
  const precise = await fixture.apply({ base: after.base, changes: { lastRevisionAt: "2025-01-02T01:02:03.020Z" } });
  assert.equal(precise.status, 200);
  assert.equal((await fixture.compare()).progress.lastRevisionAt, "2025-01-02T01:02:03.020Z");
  assert.equal((await fixture.full()).longNote, "Keep the confirmed note.");
});

test("Today calendar scopes schedule fields to the selected set and excludes notes and unrelated problems", async () => {
  const { problemPath, problem } = await legacyRecoveryFixture();
  const calendar = async (set: string) => {
    const response = await request("/study-calendar?set=" + set);
    assert.equal(response.headers.get("cache-control"), "no-store");
    return (await response.json()).schedules.find((row: { _id: string }) => row._id === problem._id);
  };
  assert.equal((await request("/study-calendar", "GET", undefined, false)).status, 401);
  assert.equal(await calendar("set2"), undefined);
  const saved = await request(problemPath, "PATCH", { status: "solved" });
  const { problem: confirmed } = await saved.json();
  const row = await calendar("set2");
  assert.equal(row.status, "solved");
  assert.equal(row.solvedAt, confirmed.solvedAt);
  assert.equal(row.nextRevisionAt, confirmed.nextRevisionAt);
  for (const key of ["title", "longNote", "attempts", "topic", "platformUrl"]) assert.equal(key in row, false);
  assert.equal(await calendar("set1"), undefined);
});

test("compact DSA lists preserve every occurrence and the legacy brief contract", async () => {
  const { unpackProblemList } = await import("../src/api/problemList");
  const sets = ["set1", "set2", "set3"];
  for (const set of sets) {
    const path = "/problems?brief=1&set=" + set;
    const legacy = await (await request(path)).json();
    const compact = await request(path + "&view=list");
    assert.equal(compact.status, 200);
    assert.equal(compact.headers.get("cache-control"), "private, no-store");
    assert.match(compact.headers.get("vary") ?? "", /Accept-Encoding/i);
    assert.equal(compact.headers.get("content-encoding"), "gzip");
    const body = await compact.json();
    const expanded = unpackProblemList(body);
    assert.deepEqual(expanded, legacy.problems);
    assert.equal(new Set(body.rows.map((row: { _id: string }) => row._id)).size, legacy.problems.length);
    assert.ok(body.topics.length < body.rows.length);
    const identity = await request(path + "&view=list", "GET", undefined, true, { "accept-encoding": "identity" });
    assert.equal(identity.headers.get("content-encoding"), null);
    assert.deepEqual(await identity.json(), body);
  }
  assert.equal((await request("/problems?view=list")).status, 400);
  assert.equal((await request("/problems?brief=1&view=unknown")).status, 400);
  assert.equal((await request("/problems?brief=1&view=list", "GET", undefined, false)).status, 401);
});

test("compact activity windows and cursor pages preserve evidence with 12,000 events", { skip: !port }, async () => {
  const { default: mongoose } = await import("mongoose");
  const { unpackActivityPage, streakFromDays } = await import("../src/api/activityView");
  const { Activity, Problem, Topic } = await import("../src/api/models");
  const db = mongoose.connection.db!;
  assert.match(db.databaseName, /^qa_[a-f0-9]{32}$/);
  await Activity.init();
  const indexes = (await Activity.collection.indexes()).map(index => index.key);
  assert.ok(indexes.some(key => key.occurredAt === -1 && key._id === -1));
  assert.ok(indexes.some(key => key.problem === 1 && key.occurredAt === -1));
  const set = "batch48d-activity";
  const topic = new mongoose.Types.ObjectId();
  const problem = new mongoose.Types.ObjectId();
  const archivedProblem = new mongoose.Types.ObjectId();
  const day = 86_400_000;
  const now = new Date();
  const today = Date.parse(now.toISOString().slice(0, 10) + "T00:00:00.000Z");
  const header = { "x-study-time-zone": "UTC" };
  const route = (query = "") => request("/activity?set=" + set + query, "GET", undefined, true, header);
  const decode = async (query: string) => unpackActivityPage(await (await route(query)).json());
  const empty = await decode("&view=study");
  assert.deepEqual(empty.activities, []);
  assert.equal(empty.nextCursor, null);
  assert.equal((await route("&view=history&limit=5001")).status, 400);
  assert.equal((await route("&view=history&limit=bad")).status, 400);
  assert.equal((await route("&view=study&cursor=invalid")).status, 400);
  assert.equal((await route("&view=history&cursor=2020-01-01T00:00:00.000Zx" + problem)).status, 400);
  assert.equal((await request("/activity?view=study&set=" + set, "GET", undefined, false)).status, 401);
  await Topic.collection.insertOne({ _id: topic, slug: set, name: "Synthetic history", problemSet: set });
  await Problem.collection.insertOne({ _id: problem, topic, title: "Synthetic activity parent", difficulty: "Easy", platformName: "Fixture", problemSet: set });
  try {
    // 20 consecutive days, including today. All other rows share the same
    // instant so a cursor must order by ID across repeated dates.
    const rows = Array.from({ length: 12_000 }, (_, i) => ({
      _id: new mongoose.Types.ObjectId(), topic, problem: i === 20 ? archivedProblem : problem,
      kind: i === 0 ? "revision" : "solved",
      occurredAt: new Date(i < 20 ? today - i * day : today - 60 * day),
    }));
    await Activity.collection.insertMany(rows);
    const study = await decode("&view=study");
    assert.ok(study.activities.length >= 15 && study.activities.length <= 16);
    assert.ok(study.activities.every(row => Date.parse(row.occurredAt) >= +now - day * 15));
    const days = new Set(study.activities.map(row => row.occurredAt.slice(0, 10)));
    assert.equal(streakFromDays(days, now, "UTC", study.earlierRun), 20);
    const collected: string[] = [];
    let cursor = "";
    do {
      const page = await decode("&view=history&limit=1000&cursor=" + encodeURIComponent(cursor));
      // The two streams retain their own order. The unavailable row is
      // compared below against the complete traversal including the archive.
      collected.push(...page.activities.map(row => row._id), ...page.historicalActivities!.map(row => row._id));
      cursor = page.nextCursor ?? "";
    } while (cursor);
    assert.deepEqual(new Set(collected), new Set(rows.map(row => String(row._id))));
    assert.equal(collected.length, 12_000);
    const first = await decode("&view=history&limit=5000");
    const legacy = await (await route("&limit=5000")).json();
    assert.deepEqual(first.activities.map(row => row._id), legacy.activities.map((row: { _id: string }) => row._id));
    assert.deepEqual(first.historicalActivities, legacy.historicalActivities);
    assert.equal(first.nextCursor, legacy.nextCursor);
  } finally {
    await Activity.collection.deleteMany({ topic });
    await Problem.collection.deleteOne({ _id: problem });
    await Topic.collection.deleteOne({ _id: topic });
  }
});

test("activity streaks span civil-day changes and ignore unrelated older days", async () => {
  const { streakFromDays } = await import("../src/api/activityView");
  const clock = new Date("2026-03-09T07:30:00.000Z");
  const active = new Set(["2026-03-07", "2026-03-08", "2026-03-09", "2026-02-01"]);
  assert.equal(streakFromDays(active, clock, "America/Los_Angeles"), 3);
  active.delete("2026-03-09");
  assert.equal(streakFromDays(active, clock, "America/Los_Angeles"), 2);
  active.delete("2026-03-08");
  assert.equal(streakFromDays(active, clock, "America/Los_Angeles"), 0);
});
