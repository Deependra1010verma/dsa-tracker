import { isolationRef, locksRef, springRef, lldRef, hldRef, devopsRef } from "../src/api/theory/contract";
import assert from "node:assert/strict";
import { execFile, fork } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { browserBackupBytes } from "../src/api/backupFormat";
import { learningReferences, javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaIterationRef, javaViewsRef, javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef, javaConcurrentCollectionsRef } from "../src/api/learning/identity";
import { recordLearning } from "../src/api/learning/record";
import { startInterview, updateInterview } from "../src/api/interview/record";
import { coreLessons } from "../src/api/learning/coreLessons";
import { resolveStandardExercise } from "../src/api/learning/standardLesson";
import { standardLessonWorkflows } from "./fixtures/standard-lesson-workflows.mjs";
import { questionFor } from "../src/api/interview/banks";
import { capstoneRef, coreCapstoneRef, dsaInterviewRef } from "../src/api/interview/contract";
import { observationFrom, type EvidenceInput } from "../src/api/attemptEvidence";
import { challengePacks } from "../src/api/dsaChallenge/content";
import { type ChallengeSession } from "../src/api/dsaChallenge/session";
import { pilotOccurrences } from "../src/api/dsaPilot";
import { networkRef, ticketRef, jvmRef, indexRef } from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";
import {changeSession} from "../src/api/tutor/session";
import {defaults} from "../src/api/tutor/contract";
import {recommend} from "../src/api/tutor/engine";
import { makeBackup, type Rows } from "../src/api/backup";
import { once } from "node:events";
import { createHash, randomUUID } from "node:crypto";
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
      const guest = await fetch(host.base + "/auth/status?path=auth/status");
      assert.match(guest.headers.get("cache-control") ?? "", /no-store/);
      assert.equal(guest.headers.get("set-cookie"), null);
      const status = await guest.json();
      assert.deepEqual(status, { isConfigured: true, authenticated: false, demo: false, temporary: false });
      const rejected = await fetch(host.base + "/auth/status", { headers: { cookie: "__Host-dsa_session=invalid" } });
      assert.deepEqual(await rejected.json(), status);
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

test("simultaneous requests replace one stale Mongo client and reuse its replacement", { skip: !localPort }, async () => {
  const { connectDb } = await import("../src/api/db");
  const uri = "mongodb://127.0.0.1:" + localPort + "/connection_" + randomUUID().replaceAll("-", "");
  const initial = await connectDb(uri);
  const oldClient = initial.connection.getClient();
  const closed = once(oldClient, "topologyClosed", { signal: AbortSignal.timeout(10000) });
  void closed.catch(() => {});
  try {
    // Simulate the heartbeat gap reported after a suspended serverless process resumes.
    const connection = initial.connection as typeof initial.connection & { _lastHeartbeatAt: number };
    connection._lastHeartbeatAt = Date.now() - 120_000;
    assert.equal(connection.readyState, 0);
    const clients = await Promise.all(Array.from({ length: 6 }, async () =>
      (await connectDb(uri)).connection.getClient()));
    await closed;
    assert.notEqual(clients[0], oldClient);
    assert.ok(clients.every(client => client === clients[0]));
    assert.equal((await mongoose.connection.db!.command({ ping: 1 })).ok, 1);
    assert.equal((await connectDb(uri)).connection.getClient(), clients[0]);
  } finally {
    await mongoose.disconnect();
  }
});

test("hosted login isolates curriculum errors and fails closed on auth writes", { skip: !localPort }, async () => {
  const name = "login_recovery_" + randomUUID().replaceAll("-", "");
  const uri = "mongodb://127.0.0.1:" + localPort + "/" + name;
  const conn = await mongoose.createConnection(uri).asPromise();
  const db = conn.db!;
  const host = await startFunction({ VERCEL_ENV: "production", MONGODB_URI: uri });
  try {
    // A read-only namespace injects a deterministic write failure without
    // altering privileges or reaching another database.
    await db.createCollection("topics", { viewOn: "empty_topics" });
    const cookie = await signIn(host.base);
    const headers = { cookie };
    const status = () => fetch(host.base + "/auth/status", { headers });
    assert.equal((await (await status()).json()).authenticated, true);
    assert.equal((await fetch(host.base + "/health")).status, 503);
    assert.equal((await fetch(host.base + "/problems", { headers })).status, 503);

    await db.collection("topics").drop();
    for (let attempt = 0; attempt < 3; attempt++) {
      const ready = await fetch(host.base + "/health");
      assert.equal(ready.status, 200);
      assert.match(ready.headers.get("server-timing") ?? "", /^storage;dur=\d+\.\d$/);
      assert.equal((await ready.json()).databaseReady, true);
    }
    assert.equal((await (await status()).json()).authenticated, true);
    assert.equal((await fetch(host.base + "/auth/logout", { method: "POST", headers })).status, 200);
    assert.equal((await (await status()).json()).authenticated, false);
    assert.equal((await fetch(host.base + "/problems", { headers })).status, 401);

    await db.collection("workspaceloginwindows").drop();
    await db.createCollection("workspaceloginwindows", { viewOn: "empty_windows" });
    const throttleError = await loginRequest(host.base);
    assert.equal(throttleError.status, 503);
    assert.equal(throttleError.headers.get("set-cookie"), null);
    await db.collection("workspaceloginwindows").drop();

    await db.collection("workspaceloginsessions").drop();
    await db.createCollection("workspaceloginsessions", { viewOn: "empty_sessions" });
    const sessionError = await loginRequest(host.base);
    assert.equal(sessionError.status, 503);
    assert.equal(sessionError.headers.get("set-cookie"), null);
  } finally {
    await host.close();
    await conn.dropDatabase();
    await conn.close();
  }
});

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
    studypreferences: [{ _id: "study", version: randomUUID(), weeklyGoal: 14, focus: "graph", sessionSize: "short", interviewDate: "" }],
    learningevidences: [recordLearning(null, "attempt", { operationId: randomUUID(), exerciseId: "contract", seed: 0, answer: "Set" }, when, "Asia/Kolkata")],
    theoryprogress: [applyProgress(ticketRef, null, { operation: randomUUID(), expected: null, change: {
      position: { scene: "race", scenario: "A", frame: "write-first" }, recall: { invitation: "private fixture" },
    } }, when)!],
    deletedproblems: [{ _id: new mongoose.Types.ObjectId(), originalId: String(new mongoose.Types.ObjectId()), document: { topic: { _id: topic, slug: "foundation" }, title: "Reverse Integer" } }],
  };
  try {
    for (const [name, rows] of Object.entries(records)) await db.collection(name).insertMany(rows);
    await db.collection("topics").createIndex({ name: 1 });
    let cookie = "", firstCount = 0;
    const tutorId=randomUUID(), careerId=randomUUID();
    for (let pass = 0; pass < 2; pass++) {
      const host = await startFunction({ ...settings, VERCEL_ENV: "production" });
      try {
        const health = await fetch(host.base + "/health");
        assert.equal(health.status, 200);
        assert.equal((await health.json()).storageMode, "mongo");
        assert.equal((await fetch(host.base + "/auth/demo", { method: "POST" })).status, 404);
        if (!cookie) cookie = await signIn(host.base);
        const readTutor = (query: string) => fetch(host.base + "/tutor" + query, { headers: { cookie } });
        const rewritten = await readTutor("?path=tutor");
        assert.equal(rewritten.status, 200);
        const plan = await rewritten.json();
        assert.equal(plan.settings.minutes, 10);
        assert.deepEqual(plan.settings, (await (await readTutor("")).json()).settings);
        const requested = new URLSearchParams({
          ...defaults, minutes: "17", path: "tutor", preview: "adjust", bookmark: "java:types",
        });
        const preview = await readTutor("?" + requested);
        assert.equal(preview.status, 200);
        assert.equal((await preview.json()).settings.minutes, 17);
        for (const invalid of ["?path=tutor&minutes=-1", "?path=other", "?path=tutor&path=tutor", "?" + requested + "&unknown=1"]) {
          const response = await readTutor(invalid);
          assert.equal(response.status, 400);
          assert.equal((await response.json()).message, "Choose valid time and study preferences.");
        }
        assert.ok(plan.cards.some((c:{key:string})=>c.key==="review/"+problem));
        if(pass===0){
          const created=await fetch(host.base+"/career",{method:"POST",headers:{cookie,"content-type":"application/json"},body:JSON.stringify({id:randomUUID(),expected:0,action:"item",data:{key:careerId,kind:"profile",archived:false,values:{"Target roles":"Fixture backend"}}})});
          assert.equal(created.status,200);
          const saved=await fetch(host.base+"/tutor",{method:"POST",headers:{cookie,"content-type":"application/json"},body:JSON.stringify({session:tutorId,operation:randomUUID(),expected:0,action:"start",keys:["review/"+problem],settings:plan.settings})});
          assert.equal(saved.status,200);
        }else{assert.equal(plan.session._id,tutorId);assert.equal(plan.session.items[0].state,"pending");}
        const career=await (await fetch(host.base+"/career",{headers:{cookie}})).json();
        assert.equal(career.items[0].id,careerId);
        assert.equal(career.items[0].values["Target roles"],"Fixture backend");
        // A fresh function instance must accept the previous instance's session.
        const list = await fetch(host.base + "/problems?set=set1&search=Palindrome%20Number", { headers: { cookie } });
        assert.equal(list.status, 200);
        assert.ok((await list.json()).problems.some((row: { _id: string }) => row._id === String(problem)));
        assert.deepEqual((await (await fetch(host.base + "/theory", { headers: { cookie } })).json()).records, records.theoryprogress);
        const privateSettings = await (await fetch(host.base + "/study-preferences", { headers: { cookie } })).json();
        assert.deepEqual(privateSettings.preferences, records.studypreferences[0]);
        const lesson = await (await fetch(host.base + "/learning/" + javaCollectionsRef, { headers: { cookie } })).json();
        assert.deepEqual(lesson.record, records.learningevidences[0]);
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
      assert.equal((await fetch(preview.base + "/theory", { headers: { cookie } })).status, 401);
      assert.equal((await fetch(preview.base+"/tutor",{headers:{cookie}})).status,401);
      const previewCookie = await signIn(preview.base);
      assert.equal((await fetch(preview.base+"/career",{headers:{cookie}})).status,401);
      assert.deepEqual((await (await fetch(preview.base+"/career",{headers:{cookie:previewCookie}})).json()).items,[]);
      const isolatedTutor=await (await fetch(preview.base+"/tutor",{headers:{cookie:previewCookie}})).json();
      assert.equal(isolatedTutor.session,null);
      assert.ok(!isolatedTutor.cards.some((c:{source:string})=>c.source.includes(String(problem))));
      assert.deepEqual((await (await fetch(preview.base + "/theory", { headers: { cookie: previewCookie } })).json()).records, []);
      assert.equal((await (await fetch(preview.base + "/study-preferences", { headers: { cookie: previewCookie } })).json()).preferences, null);
      assert.equal((await (await fetch(preview.base + "/learning/" + javaCollectionsRef, { headers: { cookie: previewCookie } })).json()).record, null);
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

test("exact-ID recovery into an empty replica and rollback of a late insert failure",{skip:!localPort},async t=>{
  const prefix="mongodb://127.0.0.1:"+localPort+"/rehearsal_"+randomUUID().replaceAll("-","");
  const source=await startFunction({VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:prefix+"_source"});
  const destination=await startFunction({VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:prefix+"_restore",DSA_RESTORE_EMPTY:"1"});
  let connection;
  try{
    connection=await mongoose.createConnection(prefix+"_restore").asPromise();
    if(!(await connection.db!.command({hello:1})).setName){t.skip("Rehearsal needs a disposable replica set");return;}
    const sourceCookie=await signIn(source.base),targetCookie=await signIn(destination.base);
    const call=(base:string,cookie:string,path:string,body?:unknown,method=body?"POST":"GET")=>fetch(base+path,{method,headers:{cookie,"content-type":"application/json"},body:body?JSON.stringify(body):undefined});
    const {problems}=await(await call(source.base,sourceCookie,"/problems?set=set3&brief=1")).json();
    const path="/problems/"+problems[0]._id;
    const { problem: scheduled } = await (await call(source.base,sourceCookie,path,{status:"solved",longNote:"restore me",isPinned:true},"PATCH")).json();
    const graded = {
      operationId: randomUUID(), outcome: "with-hint",
      expectedRevisionCount: scheduled.revisionCount,
      expectedLastRevisionAt: scheduled.lastRevisionAt,
    };
    const review = await call(source.base, sourceCookie, path + "/revision", graded);
    assert.equal(review.status, 200);
    const { problem: reviewed } = await review.json();
    assert.ok((await call(source.base,sourceCookie,path+"/attempts",{id:randomUUID(),startedAt:"2024-03-01T08:00:00Z",finishedAt:"2024-03-01T08:24:00Z",outcome:"Solved independently",hints:0,lesson:"Trace ties"})).ok);
    await call(source.base,sourceCookie,"/general-notes",{title:"restore rehearsal",content:"exact content"});
    await call(source.base,sourceCookie,"/problems/"+problems[1]._id,undefined,"DELETE");
    const exported=await call(source.base,sourceCookie,"/backup");const backup=await exported.json();
    assert.equal(exported.status,200,JSON.stringify(backup).slice(0,160));
    assert.equal(backup.version, 5);
    const downgraded = await call(source.base, sourceCookie, "/backup?version=1");
    assert.equal(downgraded.status, 409);
    assert.match((await downgraded.json()).message, /cannot restore these recall outcomes/);
    async function preview(){const r=await call(destination.base,targetCookie,"/backup/preview",{backup});const data=await r.json();assert.ok(r.ok,JSON.stringify(data));return data;}
    assert.equal(backup.records.problems.find((p:{_id:{$oid:string}})=>p._id.$oid===problems[0]._id).attempts[0].lesson,"Trace ties");
    const gradedRow = backup.records.problems.find((p: { _id: { $oid: string } }) => p._id.$oid === scheduled._id);
    const record = gradedRow.reviewOutcomes[0];
    const legacy = structuredClone(backup);
    // Previously emitted v1 files can contain grades. A valid-looking duplicate must still fail schema validation.
    legacy.version = 1;
    delete legacy.records.preferences;
    delete legacy.records.learning;
    delete legacy.records.interviews;
    delete legacy.checksum;
    assert.equal((await call(destination.base, targetCookie, "/backup/preview", { backup: legacy })).status, 200);
    const invalid = structuredClone(legacy);
    invalid.records.problems.find((p: { _id: { $oid: string } }) => p._id.$oid === scheduled._id).reviewOutcomes.push(record);
    assert.equal((await call(destination.base, targetCookie, "/backup/preview", { backup: invalid })).status, 400);
    const dry=await preview();assert.ok(dry.report.added>938);
    const apply=()=>call(destination.base,targetCookie,"/backup/apply",{backup,token:dry.token});
    // A disposable destination index rejects the notes insert after earlier collections were written.
    await connection.db!.collection("generalnotes").createIndex({failureFixture:1},{unique:true,name:"rehearsal_failure"});
    assert.equal((await apply()).status,409);
    assert.equal(await connection.db!.collection("topics").countDocuments(),0);
    assert.equal(await connection.db!.collection("problems").countDocuments(),0);
    await connection.db!.collection("generalnotes").dropIndex("rehearsal_failure");
    const success=await apply();assert.equal(success.status,200,await success.text());
    assert.deepEqual((await(await call(destination.base,targetCookie,"/backup")).json()).records,backup.records);
    const restoredReview = await call(destination.base, targetCookie, path + "/revision", graded);
    assert.equal(restoredReview.status, 200);
    const { problem: restored } = await restoredReview.json();
    assert.equal(restored._id, scheduled._id);
    assert.equal(restored.revisionCount, reviewed.revisionCount);
    assert.deepEqual(restored.reviewOutcomes, reviewed.reviewOutcomes);
    assert.equal(await connection.db!.collection("activities").countDocuments({
      problem: new mongoose.Types.ObjectId(restored._id), kind: "revision",
    }), 1);
    assert.equal((await preview()).report.added,0);
  }finally{await connection?.close();await source.close();await destination.close();}
});

test("sparse legacy documents remain restorable without filling in fields on disk",{skip:!localPort},async t=>{
  const uri="mongodb://127.0.0.1:"+localPort+"/legacy_restore_"+randomUUID().replaceAll("-","");
  const conn=await mongoose.createConnection(uri).asPromise();
  let host, target;
  try{
    if(!(await conn.db!.command({hello:1})).setName){t.skip("Snapshot needs a replica set");return;}
    const topic=new mongoose.Types.ObjectId(),problem=new mongoose.Types.ObjectId(),note=new mongoose.Types.ObjectId();
    await conn.collection("topics").insertOne({_id:topic,name:"Legacy",slug:"legacy"});
    await conn.collection("problems").insertOne({_id:problem,topic,title:"Legacy exercise",longNote:"Preserve exact spacing  \n",status:"solved",revisionCount:3,lastRevisionAt:new Date("2024-09-01T09:00:00Z")});
    await conn.collection("generalnotes").insertOne({_id:note,title:"Legacy note",content:"Old text"});
    host=await startFunction({VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:uri,DSA_RESTORE_EMPTY:"1"});
    const headers={cookie:await signIn(host.base)};
    const result=await fetch(host.base+"/backup?version=1",{headers});const backup=await result.json();
    assert.equal(result.status,200,JSON.stringify(backup).slice(0,120));
    assert.equal(backup.version, 1);
    assert.equal(Object.hasOwn(backup, "checksum"), false);
    assert.equal(backup.records.problems[0].longNote,"Preserve exact spacing  \n");assert.equal(Object.hasOwn(backup.records.problems[0],"tags"),false);
    assert.equal(backup.records.problems[0].revisionCount, 3);
    assert.equal(Object.hasOwn(backup.records.problems[0], "reviewOutcomes"), false);
    target = await startFunction({ VERCEL_ENV: "preview", PREVIEW_MONGODB_URI: uri + "_target", DSA_RESTORE_EMPTY: "1" });
    const restoreHeaders = { cookie: await signIn(target.base), "content-type": "application/json" };
    const dryRun = await fetch(target.base + "/backup/preview", {
      method: "POST", headers: restoreHeaders,
      body: JSON.stringify({ backup }),
    });
    assert.equal(dryRun.status, 200);
    const previous = await (await fetch(host.base + "/backup?version=2", { headers })).json();
    assert.equal(previous.version, 2);
    assert.equal(Object.hasOwn(previous.records, "preferences"), false);
    const previousPreview = await fetch(target.base + "/backup/preview", {
      method: "POST", headers: restoreHeaders, body: JSON.stringify({ backup: previous }),
    });
    assert.equal(previousPreview.status, 200);
    const { token } = await dryRun.json();
    const restore = await fetch(target.base + "/backup/apply", {
      method: "POST", headers: restoreHeaders, body: JSON.stringify({ backup, token }),
    });
    assert.equal(restore.status, 200);
    const { problem: legacy } = await (await fetch(target.base + "/problems/" + problem, { headers: restoreHeaders })).json();
    assert.equal(legacy._id, String(problem));
    assert.equal(legacy.revisionCount, 3);
    assert.equal(Object.hasOwn(legacy, "reviewOutcomes"), false);
    const {notes}=await(await fetch(host.base+"/general-notes",{headers})).json();
    assert.deepEqual(notes[0].tags,[]);assert.equal(notes[0].content,"Old text");
    const {problems}=await(await fetch(host.base+"/problems?brief=1&set=set1",{headers})).json();
    assert.deepEqual(problems[0].tags,[]);assert.equal(problems[0].status,"solved");
    assert.equal(Object.hasOwn((await conn.collection("problems").findOne({_id:problem}))!,"tags"),false);
  }finally{await target?.close();await host?.close();await conn.close();}
});

function canonicalJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)
    .map(([key, nested]) => [key, canonicalJson(nested)]));
}

test("browser and direct recovery rehearse exact snapshots below, at and above 3.8 MB", { skip: !localPort }, async (t) => {
  const uri = "mongodb://127.0.0.1:" + localPort;
  const admin = await mongoose.createConnection(uri).asPromise();
  let directory: string | undefined;
  const exec = promisify(execFile);
  const prefix = "backup_budget_" + randomUUID().replaceAll("-", "");
  const now = new Date("2025-01-01T10:00:00Z");
  const due = new Date("2025-01-04T10:00:00Z");
  const topicId = new mongoose.Types.ObjectId();
  const problemId = new mongoose.Types.ObjectId();
  const attemptId = randomUUID();
  const practice = recordLearning(null, "attempt",
    { operationId: attemptId, exerciseId: "seeded-counter", seed: 1, answer: "{save=3, view=2}" }, now, "Asia/Kolkata");
  const learning = recordLearning(practice, "review",
    { operationId: randomUUID(), attemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const equalityAttemptId = randomUUID();
  const equalityPractice = recordLearning(null, "attempt",
    { operationId: equalityAttemptId, exerciseId: "collision-invoices", seed: 2, answer: "null\n1" }, now, "Asia/Kolkata", javaEqualityRef);
  const equalityReview = recordLearning(equalityPractice, "review",
    { operationId: randomUUID(), attemptId: equalityAttemptId, outcome: "independent" }, due, "Asia/Kolkata");
  const orderingAttemptId = randomUUID();
  const orderingPractice = recordLearning(null, "attempt",
    { operationId: orderingAttemptId, exerciseId: "transaction-order", seed: 1, answer: "T1 T3 T2" }, now, "Asia/Kolkata", javaOrderingRef);
  const orderingReview = recordLearning(orderingPractice, "review",
    { operationId: randomUUID(), attemptId: orderingAttemptId, outcome: "could-not-recall" }, due, "Asia/Kolkata");
  const genericsAttemptId = randomUUID();
  const genericsPractice = recordLearning(null, "attempt",
    { operationId: genericsAttemptId, exerciseId: "wildcard-variant", seed: 2, answer: "Compiles with warnings, then throws" }, now, "Asia/Kolkata", javaGenericsRef);
  const genericsReview = recordLearning(genericsPractice, "review",
    { operationId: randomUUID(), attemptId: genericsAttemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const copiesAttemptId = randomUUID();
  const copiesPractice = recordLearning(null, "attempt", {
    operationId: copiesAttemptId, exerciseId: "copy-variant", seed: 1, answer: "Both summaries change",
  }, now, "Asia/Kolkata", javaViewsRef);
  const copiesReview = recordLearning(copiesPractice, "review",
    { operationId: randomUUID(), attemptId: copiesAttemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const iterationAttemptId = randomUUID();
  const iterationPractice = recordLearning(null, "attempt", {
    operationId: iterationAttemptId, exerciseId: "iteration-variant", seed: 2,
    answer: "completed\n[expired, active, queued]\n[expired, active, queued, retry]",
  }, now, "Asia/Kolkata", javaIterationRef);
  const iterationReview = recordLearning(iterationPractice, "review",
    { operationId: randomUUID(), attemptId: iterationAttemptId, outcome: "independent" }, due, "Asia/Kolkata");
  const streamAttemptId = randomUUID();
  const streamPractice = recordLearning(null, "attempt", {
    operationId: streamAttemptId, exerciseId: "pipeline-variant", seed: 1, answer: "first=api",
  }, now, "Asia/Kolkata", javaStreamsRef);
  const streamReview = recordLearning(streamPractice, "review",
    { operationId: randomUUID(), attemptId: streamAttemptId, outcome: "independent" }, due, "Asia/Kolkata");
  const collectorAttemptId = randomUUID();
  const collectorPractice = recordLearning(null, "attempt", {
    operationId: collectorAttemptId, exerciseId: "aggregation-variant", seed: 1, answer: "Core=2 | Unassigned=1",
  }, now, "Asia/Kolkata", javaCollectorsRef);
  const collectorReview = recordLearning(collectorPractice, "review",
    { operationId: randomUUID(), attemptId: collectorAttemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const reductionAttemptId = randomUUID();
  const reductionPractice = recordLearning(null, "attempt", {
    operationId: reductionAttemptId, exerciseId: "reduction-variant", seed: 0, answer: "whole=-13\nsplit=1",
  }, now, "Asia/Kolkata", javaParallelRef);
  const reductionReview = recordLearning(reductionPractice, "review",
    { operationId: randomUUID(), attemptId: reductionAttemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const lifecycleAttemptId = randomUUID();
  const lifecyclePractice = recordLearning(null, "attempt", {
    operationId: lifecycleAttemptId, exerciseId: "lifecycle-variant", seed: 1,
    answer: "whole count=4, cents=100, ids=A,B,A,C\nsplit count=4, cents=100, ids=A,B",
  }, now, "Asia/Kolkata", javaCustomCollectorsRef);
  const lifecycleReview = recordLearning(lifecyclePractice, "review",
    { operationId: randomUUID(), attemptId: lifecycleAttemptId, outcome: "independent" }, due, "Asia/Kolkata");
  const internalsAttemptId = randomUUID();
  const internalsPractice = recordLearning(null, "attempt", {
    operationId: internalsAttemptId, exerciseId: "list-operation-variant", seed: 1, answer: "4/7",
  }, now, "Asia/Kolkata", javaInternalsRef);
  const internalsReview = recordLearning(internalsPractice, "review",
    { operationId: randomUUID(), attemptId: internalsAttemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  const handoffAttemptId = randomUUID();
  const handoffPractice = recordLearning(null, "attempt", {
    operationId: handoffAttemptId, exerciseId: "handoff-variant", seed: 0, answer: "offer B=false\ntake=A\npending=empty",
  }, now, "Asia/Kolkata", javaConcurrentCollectionsRef);
  const handoffReview = recordLearning(handoffPractice, "review",
    { operationId: randomUUID(), attemptId: handoffAttemptId, outcome: "independent" }, due, "Asia/Kolkata");
  const lessonRefs = [javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaViewsRef,
    javaIterationRef, javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef, javaConcurrentCollectionsRef,
    ...coreLessons.map(({ ref }) => ref)];
  const coreRecords = standardLessonWorkflows(coreLessons, resolveStandardExercise).map(({ ref, exerciseId, seed, exercise }) => {
    const attemptId = randomUUID();
    const practice = recordLearning(null, "attempt", { operationId: attemptId, exerciseId, seed, answer: exercise.expected }, now, "Asia/Kolkata", ref);
    return recordLearning(practice, "review", { operationId: randomUUID(), attemptId, outcome: "with-hint" }, due, "Asia/Kolkata");
  });
  const interviewSettings = { mode: "practical" as const, seed: 33, blind: true, minutes: 25 };
  const interviews = [capstoneRef, coreCapstoneRef].flatMap((content) => {
    const settings = { ...interviewSettings, content };
    const active = startInterview({ ...settings, id: randomUUID() }, now, []);
    const firstQuestion = questionFor(content, active.questionIds[0])!;
    const inProgress = updateInterview(active, {
      questionId: firstQuestion.id, answer: firstQuestion.expected!, revision: active.revision, operationId: randomUUID(),
    }, now);
    const finished = updateInterview(inProgress, { revision: inProgress.revision, operationId: randomUUID() }, due);
    const replay = startInterview({ ...settings, id: randomUUID(), replay: finished._id }, due, [], finished);
    return [finished, replay];
  });
  const scenario = startInterview({...interviewSettings,mode:"mixed",content:dsaInterviewRef,id:randomUUID()},now,[]);
  const draft = updateInterview(scenario,{operationId:randomUUID(),revision:0,questionId:scenario.questionIds[3],answer:"Private independent code"},now);
  const complete = updateInterview(draft,{operationId:randomUUID(),revision:1},due);
  interviews.push(updateInterview(complete,{operationId:randomUUID(),revision:2,questionId:"reflection",answer:"Trace the empty case."},due));
  assert.deepEqual([...lessonRefs].sort(), [...learningReferences].sort());
  let recoveredNetwork = applyProgress(networkRef, null, {expected:null,operation:randomUUID(),change:{
    position:{scene:"trace",scenario:"warm",frame:"lookup"},prediction:{id:"dns-warm",choice:0},
  }},now)!;
  for (const visual of [
    {task:"diagram",action:"choices"}, {task:"diagram",action:"submit",answers:["DNS","TCP","TLS","HTTP"]},
    {task:"interview",action:"submit",answers:["An explanation retained exactly."]}, {task:"interview",action:"rubric",checks:[0,3]},
    {task:"transfer",action:"submit",answers:["HTTP","no","Inspect both logs."]}, {task:"delayed",action:"schedule"},
  ] as const) {
    recoveredNetwork = applyProgress(networkRef,recoveredNetwork,{expected:recoveredNetwork.revision,operation:randomUUID(),
      change:{visual:structuredClone({...visual,edition:"journey.visual-recall@1"}) as import("../src/api/theory/visualRecall").RecallAction}},now)!;
  }
  recoveredNetwork = applyProgress(networkRef,recoveredNetwork,{expected:recoveredNetwork.revision,operation:randomUUID(),
    change:{visual:{edition:"journey.visual-recall@1",task:"delayed",action:"draft",answers:["DNS","","",""]}}},new Date(recoveredNetwork.visual!.dueAt!))!;
  const tutorCards=recommend({problems:[],theory:[],java:[],interviews:[],preferences:null},defaults,now).cards;
  const plannedSessionId=randomUUID(), plannedOperation=randomUUID();
  const journal:import("../src/api/career/contract").Journal={_id:"career@1",events:[]};
  const record=(action:string,data:Record<string,unknown>,time=now)=>{
    const id=randomUUID();journal.events.push({at:time.toISOString(),command:{id,action,data,expected:journal.events.length}});return id;
  };
  const projectKey=randomUUID();
  record("item",{key:projectKey,kind:"project",archived:false,values:{Name:"Recovery project",Visibility:"Private"}});
  record("item",{key:randomUUID(),kind:"application",archived:false,values:{Company:"Recovery fixture",Role:"Engineer",Status:"Interview"}});
  record("item",{key:randomUUID(),kind:"profile",archived:false,values:{"Target roles":"Backend engineer",Priority:"db"}});
  const future=new Date(now.getTime()+86400000);future.setUTCHours(19,0,0,0);
  record("availability",{zone:"UTC",minutes:30,light:10,blackouts:[],rules:[{day:future.getUTCDay(),kind:"Study",start:"19:00",end:"20:00"}]});
  record("plan",{blocks:[{id:plannedSessionId,start:future.toISOString(),minutes:20,keys:["java-start"],titles:[tutorCards.find(c=>c.key==="java-start")!.title],settings:defaults,state:"planned"}]});
  const changeable=randomUUID(), spareDate=new Date(+future+86400000);
  record("availability",{zone:"UTC",minutes:60,light:10,blackouts:[],rules:[future,spareDate].map(d=>({day:d.getUTCDay(),kind:"Study",start:"19:00",end:"21:00"}))});
  const plannedStart=spareDate.toISOString();
  record("plan",{blocks:[{id:changeable,start:plannedStart,minutes:20,keys:["java-start"],titles:["Java practice"],settings:defaults,state:"planned"}]});
  record("move",{key:changeable,start:new Date(+spareDate+600000).toISOString()});
  record("move",{key:changeable,start:new Date(+spareDate+1200000).toISOString()});
  record("skip",{key:changeable});
  const studySession=changeSession(null,{session:plannedSessionId,operation:plannedOperation,action:"start",expected:0,planRevision:journal.events.length,settings:defaults,keys:["java-start"]},tutorCards,now);
  journal.events.push({at:now.toISOString(),command:{id:studySession.receipts[0].id,expected:journal.events.length,action:"start-block",data:{key:studySession._id}}});
  const roundId=record("round",{project:projectKey,config:{Subjects:"project",Level:"Any","Experience lens":"Working engineer",Minutes:"20",Questions:"1",Mode:"Project deep dive",Guidance:"Independent"}});
  const {replay}=await import("../src/api/career/domain");
  const key=replay(journal).rounds[0].ids[0];
  record("hint",{round:roundId,key});record("answer",{round:roundId,key,text:"I measured queue depth.",confidence:"Uncertain"});
  const mockId=record("round",{project:"",config:{Subjects:"hld,lld",Level:"Any","Experience lens":"Technical lead",Minutes:"0",Questions:"2",Mode:"Full mock",Guidance:"Independent"}});
  journal.events.at(-1)!.rubricEdition = 2;
  const mockQuestions=replay(journal).rounds.at(-1)!.ids;
  journal.events.at(-1)!.selected=[...mockQuestions];
  const draftVersion=record("draft",{round:mockId,key:mockQuestions[0],text:"Clarify the throughput target.",confidence:"Uncertain",base:""});
  record("link",{round:mockId,session:scenario._id},due);
  const rows: Rows = {
    career:[journal],
    tutor:[changeSession(studySession,{session:studySession._id,operation:randomUUID(),action:"pause",expected:1},[],now)],
    interviews,
    theory: [
      applyProgress(ticketRef, null, { expected: null, operation: randomUUID(), change: {
        position: { scene: "recall", scenario: "B", frame: "start" }, finish: true, recall: { invitation: "Commit first" }, revealRecall: true,
      } }, now)!,
      applyProgress(jvmRef,null,{expected:null,operation:randomUUID(),change:{visual:{edition:"retained-export.recall@1",task:"transfer",action:"submit",answers:["pending","no","Drop the cancelled callback."]}}},now)!,
      applyProgress(indexRef,null,{expected:null,operation:randomUUID(),change:{visual:{edition:"finding-one.recall@1",task:"diagram",action:"submit",answers:["root","leaf","right","no"]}}},now)!,
      applyProgress(isolationRef, null, { expected: null, operation: randomUUID(), change: {
        position: { scene: "trace", scenario: "repeatable-read:commit", frame: "second" },
        prediction: { id: "repeatable-read:commit", choice: 0 },
        visual: { edition: "same-query.recall@1", task: "transfer", action: "submit", answers: ["paid","no","The first SELECT starts the snapshot."] },
      } }, now)!,
      applyProgress(locksRef, null, { expected:null, operation:randomUUID(), change:{
        visual:{edition:"waiting-forever.recall@1",task:"transfer",action:"submit",answers:["cobalt","no","Give both lanes a stable lock order."]},
      } }, now)!,
      applyProgress(springRef, null, { expected:null, operation:randomUUID(), change:{
        visual:{edition:"order-service.recall@1",task:"transfer",action:"submit",answers:["yes","409","Scope requests by tenant and compare payload."]},
      } }, now)!,
      applyProgress(lldRef, null, { expected:null, operation:randomUUID(), change:{
        visual:{edition:"design.lending.recall@1",task:"transfer",action:"submit",answers:["no","8","Use shared storage constraints."]},
      } }, now)!,
      applyProgress(hldRef, null, { expected:null, operation:randomUUID(), change:{
        visual:{edition:"design.reporting.recall@1",task:"interview",action:"submit",answers:["Keep completed export metadata authoritative."]},
      } }, now)!,
      applyProgress(devopsRef, null, { expected:null, operation:randomUUID(), change:{
        visual:{edition:"delivery.versioned-rollback@1",task:"transfer",action:"submit",answers:["no","yes","Recover through a compatible reader."]},
      } }, now)!,
      recoveredNetwork,
    ],
    learning: [learning, equalityReview, orderingReview, genericsReview, copiesReview, iterationReview,
      streamReview, collectorReview, reductionReview, lifecycleReview, internalsReview, handoffReview, ...coreRecords],
    topics: [{ _id: topicId, name: "Recovery graph", slug: "recovery-graph", problemSet: "set1" }],
    problems: [{
      _id: problemId, topic: topicId, title: "Graph occurrence", status: "solved", shortNote: "Note π", nextRevisionAt: due,
      revisionCount: 2, lastRevisionAt: now,
      attempts: [{ id: randomUUID(), startedAt: "2025-01-01T09:00:00Z", finishedAt: "2025-01-01T09:30:00Z",
        outcome: "Solved with hints", hints: 1, lesson: "Review the graph invariant" }],
      reviewOutcomes: [{ operationId: randomUUID(), outcome: "with-hint", reviewedAt: now }],
    }],
    activities: [{ _id: new mongoose.Types.ObjectId(), topic: topicId, problem: problemId, occurredAt: now, kind: "revision" }],
    preferences: [{ _id: "study", version: randomUUID(), weeklyGoal: 14, focus: "graph", sessionSize: "short", interviewDate: "2028-05-17" }],
    notes: lessonRefs.map((learningItem) => ({ _id: new mongoose.Types.ObjectId(), title: "Recovery note", content: "", updatedAt: now, learningItem })),
    archives: [{
      _id: new mongoose.Types.ObjectId(), originalId: String(problemId), deletedAt: now,
      document: { _id: problemId, topic: topicId, title: "Archived occurrence", longNote: "Stored archive" },
    }],
  };
  const pilotGroups = [...new Set(pilotOccurrences.map(p=>p.topic))].map((slug) => ({
    _id: new mongoose.Types.ObjectId(), name: slug, slug, problemSet: "set1",
  }));
  const duplicateTopic = { _id: new mongoose.Types.ObjectId(), name: "Other graphs", slug: "graph-set2", problemSet: "set2" };
  rows.topics.push(...pilotGroups, duplicateTopic);
  const originalAttempt = {
    id: randomUUID(), startedAt: "2025-01-01T09:00:00Z", finishedAt: "2025-01-01T09:30:00Z",
    outcome: "Solved after explanation", hints: 0, lesson: "",
    report: { source: "learner", confidence: "Low", reflection: "My original reflection" },
    mistakeEdits: [
      { operationId: randomUUID(), revision: 0, at: now.toISOString(), source: "learner", categories: ["pattern"], note: "First label" },
      { operationId: randomUUID(), revision: 1, at: due.toISOString(), source: "learner", categories: ["edge"], note: "Corrected label" },
    ],
  };
  const annotated = challengePacks.map((pack, index) => {
    const topic=pilotGroups.find(t=>pack.anchor.startsWith(t.slug+":"))!;
    const seed = pilotOccurrences.find((row) => row.key === pack.anchor)!;
    const id = randomUUID();
    const inputs: [EvidenceInput["kind"], Parameters<typeof observationFrom>[1]["source"], string, EvidenceInput["result"]?][] = [
      ["learner-report", "learner", "careeros"], ["practice-link-requested", "workspace", "careeros"],
      ["problem-selected", "browser-extension", "fixture-extension"],
      ["judge-verdict", "external-judge", "fixture-judge", "accepted"],
      ["cpp-run-result", "local-cpp", "fixture-runner", "passed"],
    ];
    const evidence = inputs.map(([kind, source, producer, result]) => {
      const operationId = kind === "learner-report" ? id : randomUUID();
      return observationFrom({ version: 1, operationId, eventId: operationId, kind, ...(result ? { result } : {}) },
        { source, producer }, now)!;
    });
    const start = { version: 1, id: randomUUID(), attemptId: id, seed: 0, content: pack.ref,
      startedAt: now.toISOString(), practiceOnly: false } as const;
    const challenge: ChallengeSession = { ...start, events: index === 0 ? [
      { action: "blind-answer", operationId: randomUUID(), at: now.toISOString(), preAnswerConfidence:"confident", choice: pack.blind.expected },
      { action: "open-transfer", operationId: randomUUID(), at: now.toISOString() },
      { action: "transfer-answer", operationId: randomUUID(), at: due.toISOString(), choice: pack.transfer.expected, output: pack.transfer.samples[0].output },
    ] : [] };
    return { _id: new mongoose.Types.ObjectId(), topic: topic._id, ...(index === 0 ? { problemKey: seed.key, isSeeded: true } : {}),
      challengeSessions: [challenge],
      title: seed.title, platformUrl: seed.url, nextRevisionAt: due, status: "revisit",
      attempts: [{ ...originalAttempt, id, ...(index === 1 ? { outcome: "Incomplete", evidence } : {}) }],
    };
  });
  const duplicate = { _id: new mongoose.Types.ObjectId(), topic: duplicateTopic._id,
    title: annotated[0].title, platformUrl: annotated[0].platformUrl, attempts: rows.problems[0].attempts };
  rows.problems.push(...annotated, duplicate);
  // The archive belongs to a different original occurrence.
  const archived = new mongoose.Types.ObjectId();
  rows.archives[0].originalId = String(archived);
  rows.archives[0].document._id = archived;
  rows.archives[0].document.attempts = [{ ...originalAttempt, id: randomUUID(), mistakeEdits: [
    ...originalAttempt.mistakeEdits,
    { operationId: randomUUID(), revision: 2, at: due.toISOString(), source: "learner", categories: [], note: "" },
  ] }];
  const collections = { career:"careerjournals",tutor:"tutorsessions",topics: "topics", problems: "problems", activities: "activities", notes: "generalnotes", archives: "deletedproblems", preferences: "studypreferences", learning: "learningevidences", interviews: "interviewassessments", theory: "theoryprogress" } as const;

  const cli = (database: string, ...args: string[]) =>
    exec(process.execPath, ["--import", "tsx", "scripts/workspace-backup.ts", ...args], {
      env: { PATH: process.env.PATH, DSA_BACKUP_MONGODB_URI: uri, DSA_BACKUP_DATABASE: database },
    });

  try {
    if (!(await admin.db!.command({ hello: 1 })).setName) { t.skip("Rehearsal needs a disposable replica set"); return; }
    directory = await mkdtemp(path.join(tmpdir(), "dsa-backup-rehearsal-"));
    for (const [label, size] of [["below", browserBackupBytes - 1], ["at", browserBackupBytes], ["above", 8_000_000]] as const) {
      const sourceName = prefix + "_" + label + "_source";
      const targetName = prefix + "_" + label + "_target";
      const sourceDb = admin.getClient().db(sourceName);
      const targetDb = admin.getClient().db(targetName);
      const fixture = rows.notes.map((note) => ({ ...note }));
      const baseSize = Buffer.byteLength(JSON.stringify(makeBackup(rows, "mongo")));
      const filler = size - baseSize;
      for (let i = 0; i < fixture.length; i++) {
        const bytes = Math.floor(filler / fixture.length) + Number(i < filler % fixture.length);
        fixture[i].content = ("graph practice note ".repeat(Math.ceil(bytes / 20))).slice(0, bytes);
        assert.equal(Buffer.byteLength(fixture[i].content), bytes);
      }
      const sourceRows = { ...rows, notes: fixture };
      for (const table of Object.keys(collections) as (keyof Rows)[]) {
        await sourceDb.collection(collections[table]).insertMany(sourceRows[table]);
      }
      const file = path.join(directory, label + ".json");
      await cli(sourceName, "export", file);
      const contents = await readFile(file);
      assert.equal(contents.length, size);
      const snapshot = JSON.parse(contents.toString("utf8"));
      assert.equal(snapshot.version, 5);
      assert.deepEqual(snapshot.features, ["learner-attempt-evidence-v1", "attempt-observations-v1", "dsa-challenge-sessions-v1", "career-workspace-v1", "career-confirmations-v2", "tutor-sessions-v1", "theory-progress-v1", "theory-visual-recall-v1"]);
      const source = await startFunction({ VERCEL_ENV: "preview", PREVIEW_MONGODB_URI: uri + "/" + sourceName, DSA_RESTORE_EMPTY: "1" });
      const target = await startFunction({ VERCEL_ENV: "preview", PREVIEW_MONGODB_URI: uri + "/" + targetName, DSA_RESTORE_EMPTY: "1" });
      const request = (host: typeof source, cookie: string, route: string, body?: unknown) =>
        fetch(host.base + route, { method: body === undefined ? "GET" : "POST", headers: { cookie, "content-type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body) });
      try {
        const sourceCookie = await signIn(source.base);
        const targetCookie = await signIn(target.base);
        const download = await request(source, sourceCookie, "/backup");
        if (size <= browserBackupBytes) {
          const olderExport = await request(source, sourceCookie, "/backup?version=4");
          assert.equal(olderExport.status, 409);
          assert.match((await olderExport.json()).message, /Theory progress requires a marked version 5 backup/);
          assert.equal(download.status, 200);
          const file = await download.text();
          assert.equal(Buffer.byteLength(file), size);
          const backup = JSON.parse(file);
          const preview = await request(target, targetCookie, "/backup/preview", { backup });
          assert.equal(preview.status, 200);
          const { token } = await preview.json();
          if (label === "below") {
            async function rejectUnknownVersion(table: "learning" | "notes" | "interviews" | "theory", field: string,
              from: string, to: string, message: RegExp) {
              const { checksum: _oldChecksum, ...payload } = structuredClone(backup);
              // Replace a known @1 suffix with a same-length unsupported version to stay within the byte budget.
              const linked = payload.records[table].find((row: Record<string, unknown>) => row[field] === from);
              assert.ok(linked);
              linked[field] = to;
              const checksum = createHash("sha256").update(JSON.stringify(canonicalJson(payload))).digest("hex");
              const bad = { ...payload, checksum };
              const rejected = await request(target, targetCookie, "/backup/preview", { backup: bad });
              assert.equal(rejected.status, 400);
              assert.match((await rejected.json()).message, message);
              const refused = await request(target, targetCookie, "/backup/apply", { backup: bad, token });
              assert.equal(refused.status, 400);
              assert.match((await refused.json()).message, message);
            }
            const { features: _marker, checksum: _checksum, ...unmarked } = structuredClone(backup);
            delete unmarked.records.theory;
            delete unmarked.records.tutor;
            delete unmarked.records.career;
            const malformed = { ...unmarked, checksum: createHash("sha256").update(JSON.stringify(canonicalJson(unmarked))).digest("hex") };
            const denied = await request(target, targetCookie, "/backup/apply", { backup: malformed, token });
            assert.equal(denied.status, 400);
            assert.match((await denied.json()).message, /DSA challenge histories require a marked version 5 backup/);
            await rejectUnknownVersion("learning", "_id", javaInternalsRef, "java-internals@9", /Unsupported learning lesson identity or version/);
            await rejectUnknownVersion("theory", "_id", networkRef, "networks.journey-of-a-click@9", /Invalid or unsupported theory episode/);
            await rejectUnknownVersion("interviews", "content", coreCapstoneRef, "core-java-interview@9", /Unsupported interview content version/);
            for (const name of Object.values(collections)) assert.equal(await targetDb.collection(name).countDocuments(), 0);
            const apply = await request(target, targetCookie, "/backup/apply", { backup, token });
            assert.equal(apply.status, 200);
            await rejectUnknownVersion("notes", "learningItem", javaInternalsRef, "java-internals@9", /Unsupported notebook lesson identity or version/);
            const coreRefs = new Set(coreLessons.map(({ ref }) => ref));
            const legacyRows = { ...sourceRows, career:[],tutor:[],interviews: [], theory: [],
              problems: [sourceRows.problems[0], duplicate],
              archives: [],
              learning: sourceRows.learning.filter(({ _id }) => !coreRefs.has(_id)),
              notes: sourceRows.notes.filter(({ learningItem }) => !coreRefs.has(learningItem)),
            };
            // Omitting the new archive from the old snapshot avoids replacing an existing row.
            const legacyBackup = makeBackup(legacyRows, "mongo", { version: 4 });
            const legacyPreview = await request(target, targetCookie, "/backup/preview", { backup: legacyBackup });
            assert.equal(legacyPreview.status, 200);
            const legacyPlan = await legacyPreview.json();
            assert.equal(legacyPlan.report.added, 0);
            assert.equal(legacyPlan.report.skipped, Object.values(legacyBackup.records)
              .reduce<number>((count, records) => count + records.length, 0));
            const legacyApply = await request(target, targetCookie, "/backup/apply", { backup: legacyBackup, token: legacyPlan.token });
            assert.equal(legacyApply.status, 200);
            assert.equal(await targetDb.collection("interviewassessments").countDocuments(), interviews.length);
          } else {
            const apply = await request(target, targetCookie, "/backup/apply", { backup, token });
            assert.equal(apply.status, 200);
          }
        } else {
          assert.equal(download.status, 413);
          assert.match((await download.json()).message, /direct recovery command/);
          const truncated = path.join(directory, "truncated.json");
          await writeFile(truncated, contents.subarray(0, -10));
          await assert.rejects(cli(targetName, "preview", truncated), /incomplete or invalid JSON/);
          const corrupted = path.join(directory, "corrupted.json");
          const changed = structuredClone(snapshot);
          changed.records.notes[0].title = "Changed after export";
          await writeFile(corrupted, JSON.stringify(changed));
          await assert.rejects(cli(targetName, "preview", corrupted), /checksum failed/);
          assert.equal(await targetDb.collection("topics").countDocuments(), 0);
          const { token } = JSON.parse((await cli(targetName, "preview", file)).stdout);
          await targetDb.collection("theoryprogress").createIndex({ uniqueFixture: 1 }, { unique: true });
          await assert.rejects(cli(targetName, "apply", file, token), /uniqueness constraint/);
          for (const name of Object.values(collections)) assert.equal(await targetDb.collection(name).countDocuments(), 0);
          await targetDb.collection("theoryprogress").dropIndex("uniqueFixture_1");
          const result = JSON.parse((await cli(targetName, "apply", file, token)).stdout);
          assert.equal(result.report.added, Object.values(sourceRows).reduce((count, entries) => count + entries.length, 0));
          // Simulate losing the successful result and retry the original token.
          await assert.rejects(cli(targetName, "apply", file, token), /Preview the backup again/);
          const again = JSON.parse((await cli(targetName, "preview", file)).stdout);
          assert.equal(again.report.added, 0);
          assert.equal(again.report.skipped, result.report.added);
          const repeated = JSON.parse((await cli(targetName, "apply", file, again.token)).stdout);
          assert.equal(repeated.report.added, 0);
        }
        const careerResponse=await request(target,targetCookie,"/career");
        assert.equal(careerResponse.status,200);
        const career=await careerResponse.json();
        assert.equal(career.revision,journal.events.length);assert.equal(career.blocks[0].id,studySession._id);
        assert.equal(career.blocks[1].state,"skipped");
        assert.equal(career.blocks[1].start,new Date(+spareDate+1200000).toISOString());
        const savedJournal=await targetDb.collection("careerjournals").findOne({});
        assert.equal(savedJournal!.events.find((e:typeof journal.events[number])=>e.command.action==="plan" && (e.command.data.blocks as {id:string}[])[0].id===changeable).command.data.blocks[0].start,plannedStart);
        assert.deepEqual(career.items,replay(journal).items);assert.equal(career.rounds[0].project,projectKey);
        assert.equal(career.rounds[0].answers[key].text,"I measured queue depth.");assert.equal(career.rounds[0].answers[key].assisted,true);
        assert.equal(career.rounds[0].rubricEdition,1);assert.equal(career.rounds[1].rubricEdition,2);
        assert.deepEqual(career.rounds[1].sections,[scenario._id]);
        assert.deepEqual(career.rounds[1].ids,mockQuestions);
        assert.equal(career.rounds[1].drafts[mockQuestions[0]].version,draftVersion);
        assert.equal(career.rounds[1].drafts[mockQuestions[0]].text,"Clarify the throughput target.");
        const restoredTutor=await request(target,targetCookie,"/tutor");
        assert.equal(restoredTutor.status,200);
        assert.deepEqual((await restoredTutor.json()).session,rows.tutor[0]);
        for (const expected of [...annotated, duplicate]) {
          const found = await request(target, targetCookie, "/problems/" + expected._id);
          const { problem } = await found.json();
          assert.equal(problem._id, String(expected._id));
          assert.equal(problem.platformUrl, expected.platformUrl);
          assert.deepEqual(problem.attempts, expected.attempts);
          const pilotIndex = annotated.indexOf(expected as typeof annotated[number]);
          assert.equal(problem.evidencePilot, pilotIndex >= 0
            ? challengePacks[pilotIndex].anchor : undefined);
          if (pilotIndex >= 0) {
            const receipt = await request(target, targetCookie, "/problems/" + expected._id + "/challenges/" + annotated[pilotIndex].challengeSessions[0].id);
            const { challenge } = await receipt.json();
            assert.equal(challenge.stage, pilotIndex === 0 ? "complete" : "blind");
            assert.equal(challenge.transfer?.answer?.heldOut, pilotIndex === 0 ? true : undefined);
          }
        }
        const pilotSummary = await (await request(target, targetCookie, "/dsa-evidence/pilot")).json();
        assert.equal(pilotSummary.occurrences.length, 10);
        assert.ok(pilotSummary.occurrences.every((row: { reports: number; mistakes: { category: string }[] }) =>
          row.reports === 1 && row.mistakes.length === 1 && row.mistakes[0].category === "edge"));
        assert.deepEqual(await targetDb.collection("deletedproblems").findOne({ _id: rows.archives[0]._id }), rows.archives[0]);
        assert.deepEqual((await (await request(target, targetCookie, "/theory")).json()).records.sort((a: {_id:string}, b: {_id:string}) => a._id.localeCompare(b._id)), [...rows.theory].sort((a,b)=>a._id.localeCompare(b._id)));
        const restoredLearning = await request(target, targetCookie, "/learning/" + javaCollectionsRef);
        assert.deepEqual((await restoredLearning.json()).record, learning);
        const restoredEquality = await request(target, targetCookie, "/learning/" + javaEqualityRef);
        assert.deepEqual((await restoredEquality.json()).record, equalityReview);
        const restoredOrdering = await request(target, targetCookie, "/learning/" + javaOrderingRef);
        assert.deepEqual((await restoredOrdering.json()).record, orderingReview);
        const restoredGenerics = await request(target, targetCookie, "/learning/" + javaGenericsRef);
        assert.deepEqual((await restoredGenerics.json()).record, genericsReview);
        const restoredCopies = await request(target, targetCookie, "/learning/" + javaViewsRef);
        assert.deepEqual((await restoredCopies.json()).record, copiesReview);
        const restoredIteration = await request(target, targetCookie, "/learning/" + javaIterationRef);
        assert.deepEqual((await restoredIteration.json()).record, iterationReview);
        const restoredStreams = await request(target, targetCookie, "/learning/" + javaStreamsRef);
        assert.deepEqual((await restoredStreams.json()).record, streamReview);
        const restoredCollectors = await request(target, targetCookie, "/learning/" + javaCollectorsRef);
        assert.deepEqual((await restoredCollectors.json()).record, collectorReview);
        const restoredReductions = await request(target, targetCookie, "/learning/" + javaParallelRef);
        assert.deepEqual((await restoredReductions.json()).record, reductionReview);
        const restoredLifecycle = await request(target, targetCookie, "/learning/" + javaCustomCollectorsRef);
        assert.deepEqual((await restoredLifecycle.json()).record, lifecycleReview);
        const restoredInternals = await request(target, targetCookie, "/learning/" + javaInternalsRef);
        assert.deepEqual((await restoredInternals.json()).record, internalsReview);
        const restoredHandoffs = await request(target, targetCookie, "/learning/" + javaConcurrentCollectionsRef);
        assert.deepEqual((await restoredHandoffs.json()).record, handoffReview);
        for (const restored of coreRecords) {
          const response = await request(target, targetCookie, "/learning/" + restored._id);
          assert.deepEqual((await response.json()).record, restored);
        }
        const { summaries } = await (await request(target, targetCookie, "/learning")).json();
        for (const saved of rows.learning) assert.equal(summaries[saved._id], saved.nextReviewAt);
        for (const expected of interviews) {
          const response = await request(target, targetCookie, "/interviews/" + expected._id);
          const { interview } = await response.json();
          assert.equal(interview.content, expected.content);
          assert.deepEqual(interview.questions.map((q: { id: string }) => q.id), expected.questionIds);
          assert.deepEqual(interview.results?.completion ?? null, expected.completion);
        }
        const settings = await request(target, targetCookie, "/study-preferences");
        assert.deepEqual((await settings.json()).preferences, rows.preferences[0]);
        const recovered = path.join(directory, label + "-recovered.json");
        await cli(targetName, "export", recovered);
        assert.deepEqual(JSON.parse(await readFile(recovered, "utf8")).records, snapshot.records);
      } finally {
        await target.close();
        await source.close();
      }
    }
  } finally {
    await admin.close();
    if (directory) await rm(directory, { recursive: true });
  }
});

test("two function instances serialize confirmed planner changes and revoke only the selected login", {skip: !localPort}, async () => {
    for (const order of ["skip-first", "move-first", "start-first", "race-skip", "race-move"]) {
  const uri = "mongodb://127.0.0.1:" + localPort + "/qa_claim_" + randomUUID().replaceAll("-", "");
  const settings = { VERCEL_ENV: "preview", PREVIEW_MONGODB_URI: uri };
  const a = await startFunction(settings), b = await startFunction(settings);
  const conn = await mongoose.createConnection(uri).asPromise();
  try {
    const ca = await signIn(a.base), cb = await signIn(b.base);
    const call = (host: typeof a, cookie: string, route: string, body?: unknown) => fetch(host.base + route, {
      method: body === undefined ? "GET" : "POST", headers: {cookie, "content-type": "application/json"},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const state = async () => (await call(a, ca, "/career")).json();
    const edit = (expected: number, action: string, data: unknown) =>
      call(a, ca, "/career", {expected, action, data, id:randomUUID()});
    const nextDay = new Date(Date.now() + 86400000).getUTCDay();
    assert.equal((await edit(0, "availability", {zone:"UTC", rules:[{day:nextDay,kind:"Study",start:"09:00",end:"15:00"}], blackouts:[], minutes:120, light:10})).status,200);
    {
      const plan = await (await call(a, ca, "/career/plan?days=7&context=office&minutes=20")).json();
      const block = plan.blocks[0]; assert.ok(block, order);
      assert.equal((await edit((await state()).revision, "plan", {blocks:[block]})).status,200);
      const rev = (await state()).revision;
      const command = { session:block.id, operation:randomUUID(), expected:0, planRevision:rev, action:"start", keys:block.keys, settings:block.settings };
      const start = () => call(b, cb, "/tutor", command);
      const action = order.includes("move") ? "move" : "skip";
      const change = () => edit(rev, action, {key:block.id,...(action === "move" ? { start:new Date(Date.parse(block.start)+60000).toISOString()} : {})});
      let started: boolean;
      if (order.endsWith("-first") && order !== "start-first") {
        assert.equal((await change()).status,200);
        const stale = await start(); assert.equal(stale.status,409); assert.match((await stale.json()).message,/refresh/i);
        started = false;
      } else if (order === "start-first") {
        const other = randomUUID();
        const ordinary = {session:other,operation:randomUUID(),expected:0,action:"start",settings:block.settings,keys:block.keys};
        assert.equal((await call(a, ca, "/tutor", ordinary)).status,200);
        assert.equal((await start()).status,409);
        assert.equal((await state()).revision,rev);
        assert.equal(await conn.db!.collection("tutorsessions").countDocuments({_id:block.id}),0);
        assert.equal((await call(a, ca, "/tutor",{action:"end",operation:randomUUID(),session:other,expected:1})).status,200);
        assert.deepEqual((await Promise.all([start(), start()])).map(r=>r.status),[200,200]);
        assert.equal((await start()).status,200);
        assert.equal((await change()).status,409);
        assert.equal((await edit((await state()).revision, "move", {key:block.id,start:block.start})).status,409);
        started = true;
      } else {
        const [x,y] = await Promise.all([start(),change()]);
        assert.deepEqual([x.status,y.status].sort(),[200,409],order);
        started = x.status === 200;
      }
      const db = conn.db!;
      assert.equal(await db.collection("tutorsessions").countDocuments({_id:block.id}),Number(started));
      const journal = await db.collection("careerjournals").findOne({}); assert.ok(journal);
      const claims = journal.events.filter((e: {command:{action:string,data:{key?:string}}}) => e.command.action==="start-block" && e.command.data.key===block.id);
      assert.equal(claims.length,Number(started));
      const saved = await call(a, ca, "/backup"); assert.equal(saved.status,200);
      assert.deepEqual((await saved.json()).records.career[0].events,journal.events);
      if (started) assert.equal((await call(b, cb, "/tutor",{action:"end",operation:randomUUID(),session:block.id,expected:1})).status,200);
      else if (action === "move") assert.equal((await edit((await state()).revision,"skip",{key:block.id})).status,200);
    }
    assert.equal((await call(a, ca, "/auth/logout",{})).status,200);
    assert.equal((await call(b, ca, "/career")).status,401);
    assert.equal((await call(a, cb, "/career")).status,200);
    if (order !== "start-first") continue;
    const cold = await startFunction(settings);
    try {
      assert.equal((await call(cold, ca, "/auth/check")).status,401);
      assert.equal((await call(cold, cb, "/auth/check")).status,200);
    } finally {await cold.close();}
  } finally {await a.close();await b.close();await conn.close();}
  }
});

test("every written prompt withholds its rubric until disclosure in the saved edition", {skip:!localPort}, async () => {
  const uri="mongodb://127.0.0.1:"+localPort+"/qa_disclosure_"+randomUUID().replaceAll("-","");
  const db=await mongoose.createConnection(uri).asPromise();
  const host=await startFunction({VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:uri});
  try {
    const {bank}=await import("../src/api/career/domain");
    const journal:import("../src/api/career/contract").Journal={_id:"career@1",events:[]};
    const entries=[...bank.values()];
    const at="2026-01-01T00:00:00.000Z";
    const append=(action:string,data:Record<string,unknown>)=>{
      const event:import("../src/api/career/contract").Event={at,command:{id:randomUUID(),expected:journal.events.length,action,data}};
      journal.events.push(event);return event;
    };
    const ids=entries.map(q=>{
      const e=append("round",{project:"",config:{Subjects:q.id.split(":")[0],Mode:"Question practice",Minutes:"0",Level:"Any",Questions:"1",Guidance:"Independent","Experience lens":"Working engineer"}});
      e.rubricEdition=2;e.selected=[q.id];return e.command.id;
    });
    const store=db.collection<import("../src/api/career/contract").Journal>("careerjournals");
    await store.insertOne(journal);
    const cookie=await signIn(host.base);
    const read=async()=>{const r=await fetch(host.base+"/career",{headers:{cookie}});assert.equal(r.status,200);return r.json();};
    assert.equal((await fetch(host.base+"/career")).status,401);
    assert.equal(entries.length,257);
    for(const stage of ["initial","locked","opened"]) {
      if(stage!=="initial") {
        entries.forEach((q,i)=>stage==="locked" ? append("answer",{round:ids[i],key:q.id,text:"Original independent response",confidence:"Unrated"}) : append("reveal",{round:ids[i],key:q.id}));
        await store.updateOne({_id:"career@1"},{$set:{events:journal.events}});
      }
      const state=await read();assert.equal(state.rounds.length,257);
      for(const [i,round] of state.rounds.entries()){
        const q=round.questions[0];
        assert.equal(q.id,entries[i].id);assert.equal(q.prompt,entries[i].prompt);
        assert.equal(q.kind,entries[i].kind);
        assert.equal(q.reference,stage==="opened"?entries[i].referenceText:undefined);
        if(stage!=="initial")assert.equal(round.answers[q.id].exposed,false);
      }
    }
    const fresh=append("round",{project:"",config:{Subjects:"behavior",Mode:"Question practice",Minutes:"0",Level:"Any",Questions:"1",Guidance:"Independent","Experience lens":"Working engineer"}});
    fresh.rubricEdition=2;fresh.selected=["behavior:conflict"];
    await store.updateOne({_id:"career@1"},{$set:{events:journal.events}});
    const retake=(await read()).rounds.at(-1);
    assert.deepEqual(retake.prior,["behavior:conflict"]);assert.equal(retake.questions[0].reference,undefined);
  } finally {await host.close();await db.close();}
});

test("preview refuses identical preview and production bindings", async () => {
  const { resolveConfig } = await import("../src/api/config");
  const uri = "mongodb://127.0.0.1:1/shared_fixture";
  const preview = resolveConfig({VERCEL_ENV:"preview",MONGODB_URI:uri,PREVIEW_MONGODB_URI:" "+uri});
  assert.equal(preview.mongoUri,"");
  assert.ok(preview.missingPrivateSettings.includes("PREVIEW_MONGODB_URI"));
});

test("hosted login window is atomic across workers and expires without TTL cleanup", {skip: !localPort}, async () => {
  const uri = "mongodb://127.0.0.1:"+localPort+"/qa_limits_"+randomUUID().replaceAll("-","");
  const settings = {VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:uri,DSA_RESTORE_EMPTY:"1"};
  const conn = await mongoose.createConnection(uri).asPromise();
  const hosts = await Promise.all([startFunction(settings),startFunction(settings)]);
  try {
    const failed = (i:number) => loginRequest(hosts[i%2].base,{username:"fixture-"+i,password:"invalid"});
    const results = await Promise.all(Array.from({length:12},(_,i)=>failed(i)));
    assert.equal(results.filter(r=>r.status===401).length,8);
    assert.equal(results.filter(r=>r.status===429).length,4);
    const blocked = await loginRequest(hosts[1].base);
    assert.equal(blocked.status,429);
    assert.ok(Number(blocked.headers.get("retry-after"))>0);
    assert.equal(blocked.headers.get("set-cookie"),null);
    assert.equal(blocked.headers.get("cache-control"),"no-store");
    const windows = conn.db!.collection<{_id:string;count:number;until:Date}>("workspaceloginwindows");
    assert.equal((await windows.findOne({_id:"owner"}))?.count,8);
    await windows.updateOne({_id:"owner"},{$set:{until:new Date(0)}});
    const cookie = await signIn(hosts[0].base);
    const check = () => fetch(hosts[1].base+"/auth/check",{headers:{cookie}});
    assert.equal((await check()).status,200);
    const logout = await fetch(hosts[0].base+"/auth/logout",{method:"POST",headers:{cookie}});
    assert.equal(logout.status,200);
    assert.equal((await check()).status,401);
    assert.equal((await failed(1)).status,401);
  } finally {
    await Promise.all(hosts.map(h=>h.close()));
    assert.match(conn.name!,/^qa_limits_[a-f0-9]{32}$/);
    await conn.dropDatabase();
    await conn.close();
  }
});
