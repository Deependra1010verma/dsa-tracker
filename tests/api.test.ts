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
  assert.equal((await request(path,"PATCH",{longNote:"Lost update",expectedFields:{longNote:problem.longNote}})).status,409);
  assert.equal((await(await request(path)).json()).problem.studyVersions.length,1);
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

test("interview creation, concurrent saves, lost completion confirmation and exact replay are isolated", async () => {
  const route = "/interviews";
  const id = randomUUID();
  const start = { id, mode: "advanced", blind: true, seed: 12, minutes: 0 };
  assert.equal((await request(route, "POST", start, false)).status, 401);
  const previous = await (await request("/learning/java-collections@1")).json();
  const created = await Promise.all([request(route, "POST", start), request(route, "POST", start)]);
  assert.deepEqual(created.map(({ status }) => status), [200, 200]);
  const [first, retried] = await Promise.all(created.map((response) => response.json()));
  const original = first.interview;
  assert.equal(original.startedAt, retried.interview.startedAt);
  assert.equal(original.questions.length, 12);
  assert.equal(original.results, undefined);
  assert.ok(original.questions.every((question: Record<string, unknown>) => !("title" in question || "topic" in question || "expected" in question)));
  assert.equal((await request(route, "POST", { ...start, seed: 13 })).status, 409);
  const { getQuestion } = await import("../src/api/interview/javaCollections");
  const { id: questionId } = original.questions[0];
  const question = getQuestion(questionId)!;
  const firstWrong = question.options?.find((option) => option !== question.expected) ?? "wrong result";
  const save = { operationId: randomUUID(), questionId, answer: firstWrong, revision: 0 };
  const different = { ...save, operationId: randomUUID(), answer: question.expected };
  const answerRoute = route + "/" + id + "/answer";
  const completeRoute = route + "/" + id + "/complete";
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
  const replay = await request(route, "POST", { ...start, id: randomUUID(), replay: id });
  assert.equal(replay.status, 200);
  assert.deepEqual((await replay.json()).interview.questions, original.questions);
  assert.deepEqual(await (await request("/learning/java-collections@1")).json(), previous);
  assert.equal((await request(route + "/" + id, "GET", undefined, false)).status, 401);
  if (port) {
    const { InterviewModel } = await import("../src/api/interview/model");
    const rows = await InterviewModel.find().lean();
    assert.equal(rows.length, 2);
    const persisted = rows.find(({ _id }) => _id === id)!;
    assert.equal(persisted.writes.length, 2);
    assert.equal(persisted.revision, 3);
    assert.equal(persisted.completion?.operationId, finish.operationId);
  }
});
