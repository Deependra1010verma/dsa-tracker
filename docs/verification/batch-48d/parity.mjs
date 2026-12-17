// Compare production APIs against the same synthetic records and Mongo IDs.
// The output contains status and sizes only. Learner-shaped payloads stay in memory.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import mongoose from "mongoose";
import { unpackProblemList } from "../../../dist/api/problemList.js";

const [priorRoot, output] = process.argv.slice(2);
assert.ok(priorRoot && output);
const port = process.env.B48_MONGO_PORT;
assert.match(port ?? "", /^\d{1,5}$/);
const host = "127.0.0.1:" + port;
const database = "batch16_" + randomUUID().replaceAll("-", "") + "source";
const uri = "mongodb://" + host + "/" + database;
const conn = await mongoose.createConnection(uri).asPromise();
const db = conn.db;
const hello = await db.admin().command({ hello: 1 });
assert.ok(hello.isWritablePrimary && hello.primary === host && hello.hosts.length === 1);
assert.equal(db.databaseName, database);
assert.equal(await db.collection("problems").estimatedDocumentCount(), 0);
const username = "performance-parity", password = randomUUID();
const routes = [
  "career/home", "career", "career/plan?days=1&context=mixed&minutes=20",
  "tutor", "knowledge?subject=db", "dsa-evidence/summary",
  "dsa-evidence/pattern?name=Binary%20search", "study-calendar?set=set1",
  "problems?brief=1&set=set1",
];

async function withWorker(root, run) {
  const worker = fork(join(root, "tests/fixtures/problems-device.mjs"), [], {
    env: {
      PATH: process.env.PATH, TZ: "UTC", NODE_ENV: "test", DOTENV_CONFIG_PATH: "/dev/null",
      LOGIN_USERNAME: username, LOGIN_PASSWORD: password, MONGODB_URI: uri,
    },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  try {
    const [port] = await once(worker, "message");
    const origin = "http://127.0.0.1:" + port + "/api/";
    const login = await fetch(origin + "auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie").split(";")[0];
    return await run((path, init) => fetch(origin + path, {
      ...init, headers: { cookie, "x-study-time-zone": "UTC", ...init?.headers },
    }));
  } finally {
    const exited = once(worker, "exit");
    worker.disconnect();
    await exited;
  }
}

async function reads(request, compact) {
  return Promise.all(routes.map(async path => {
    const response = await request(path + (compact && path.startsWith("problems?") ? "&view=list" : ""));
    assert.equal(response.status, 200, path);
    const payload = await response.text();
    const value = JSON.parse(payload);
    delete value.serverNow;
    if (path.startsWith("problems?")) {
      return { payload: { problems: unpackProblemList(value).sort((a, b) => a._id.localeCompare(b._id)) }, bytes: Buffer.byteLength(payload) };
    }
    return { payload: value, bytes: Buffer.byteLength(payload) };
  }));
}

try {
  const prior = await withWorker(resolve(priorRoot), async request => {
    const problems = await db.collection("problems").find({ problemSet: "set1" }).project({ topic: 1 }).toArray();
    assert.ok(problems.length > 500);
    const at = Date.now() - 3_600_000;
    const row = problems[0];
    const changed = await request("problems/" + row._id, {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "solved", expectedVersion: 0 }),
    });
    assert.equal(changed.status, 200);
    await changed.body.cancel();
    for (let block = 0; block < 12; block++) {
      await db.collection("activities").insertMany(Array.from({ length: 1000 }, (_, index) => {
        const step = block * 1000 + index;
        const target = problems[step % problems.length];
        return { problem: target._id, topic: target.topic, kind: step % 3 === 0 ? "revisit" : "solved",
          occurredAt: new Date(at - 3_600_000 * step) };
      }));
    }
    return reads(request, false);
  });
  const next = await withWorker(process.cwd(), request => reads(request, true));
  const results = routes.map((path, index) => {
    const before = prior[index], after = next[index];
    // Keep assertion failures free of payload contents.
    const equal = isDeepStrictEqual(before.payload, after.payload);
    return { path, equal, rawBefore: before.bytes, rawAfter: after.bytes };
  });
  await writeFile(output, JSON.stringify({ events: await db.collection("activities").countDocuments(), results }, null, 2) + "\n");
  assert.ok(results.every(row => row.equal), "Output parity differed. Inspect the path and compare its contract.");
} finally {
  await conn.close();
}
