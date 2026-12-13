// Run with DSA_TEST_MONGO_PORT pointing at a disposable loopback replica.
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import mongoose from "mongoose";

const port = process.env.DSA_TEST_MONGO_PORT;
assert.ok(port && /^\d{1,5}$/.test(port) && +port <= 65535);
const children = [];
const username = "audit-fixture", password = randomUUID();
const prefix = "mongodb://127.0.0.1:" + port + "/audit14_" + randomUUID().replaceAll("-", "");
async function device(uri, empty = false) {
  const child = fork(new URL("../../tests/fixtures/vercel-function.mjs", import.meta.url), [], {
    execArgv: ["--import", "tsx"],
    env: { PATH: process.env.PATH, NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview",
      PREVIEW_MONGODB_URI: uri, USERNAME: username, PASSWORD: password, DSA_RESTORE_EMPTY: empty ? "1" : "0" },
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  children.push(child);
  const [listener] = await once(child, "message");
  const base = "http://127.0.0.1:" + listener + "/api";
  let cookie = "";
  async function request(route, body, status = 200) {
    const response = await fetch(base + route, { method: body ? "POST" : "GET", headers: {
      "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    assert.equal(response.status, status, route);
    return response;
  }
  const login = await request("/auth/login", { username, password });
  cookie = login.headers.get("set-cookie").split(";")[0];
  return async (route, body, status) => (await request(route, body, status)).json();
}

const dbClient = new mongoose.mongo.MongoClient(prefix);
try {
  const a = await device(prefix), b = await device(prefix);
  const db = dbClient.db();
  const saved = () => db.collection("careerjournals").findOne({});
  const change = async (action, data, worker = a) => worker("/career", {
    expected: (await worker("/career")).revision, id: randomUUID(), action, data,
  });
  const day = new Date(Date.now() + 86400000).getUTCDay();
  await change("availability", { zone:"UTC", minutes:60, light:10, blackouts:[],
    rules: [{day,kind:"Study",start:"07:00",end:"08:00"}, {day,kind:"Study",start:"19:00",end:"21:00"}] });
  const {blocks} = await a("/career/plan?days=7&context=office&minutes=40&split=1");
  assert.equal(blocks.length, 2);
  await change("plan", {blocks});
  const [morning, evening] = blocks;
  const confirmed = structuredClone((await saved()).events[1]);
  const start = (block, planRevision) => ({action:"start",expected:0,session:block.id,operation:randomUUID(),
    keys:block.keys,settings:block.settings,planRevision});
  const first = start(morning, 2);
  const results = await Promise.all([a("/tutor",first), b("/tutor",first)]);
  assert.deepEqual(results[0], results[1]);
  await b("/tutor", first);
  assert.equal(await db.collection("tutorsessions").countDocuments({_id:morning.id}),1);
  const stale = start(evening, (await a("/career")).revision);
  let last;
  for (const minutes of [7,19]) {
    last = new Date(Date.parse(evening.start) + 60000 * minutes).toISOString();
    await change("move",{key:evening.id,start:last});
    assert.deepEqual((await saved()).events[1],confirmed);
  }
  await change("skip",{key:evening.id});
  await b("/tutor",stale,409);
  assert.equal(await db.collection("tutorsessions").countDocuments({_id:evening.id}),0);
  const effective = (await b("/career")).blocks.find(x=>x.id===evening.id);
  assert.equal(effective.start,last);
  assert.equal(effective.state,"skipped");
  const exportFile = await a("/backup");
  assert.deepEqual(exportFile.records.career[0].events,(await saved()).events);
  const target = await device(prefix+"_restore",true);
  const restore = async () => {
    const preview = await target("/backup/preview",{backup:exportFile});
    return target("/backup/apply",{backup:exportFile,token:preview.token});
  };
  assert.ok((await restore()).report.added>0);
  assert.equal((await restore()).report.added,0);
  assert.deepEqual((await target("/backup")).records,exportFile.records);
  const mark = {action:"done",session:morning.id,key:morning.keys[0],expected:1,operation:randomUUID()};
  const resumed = await target("/tutor",mark);
  assert.equal(resumed.session.items[0].state,"done");
  assert.equal((await a("/tutor")).session.items[0].state,"pending");
  const end = await target("/tutor",{action:"end",session:morning.id,expected:2,operation:randomUUID()});
  assert.equal(end.session.active,false);
  console.log("Two devices, concurrent and repeated starts, two moves, skip, stale start, raw journal, exact re-export, duplicate restore and continued study on restored data passed.");
} finally {
  await dbClient.close();
  await Promise.all(children.filter(c=>c.connected).map(async c=>{const done=once(c,"exit");c.disconnect();await done;}));
}
