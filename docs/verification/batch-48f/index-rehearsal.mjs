// Rehearse the shipped Mongoose index declarations on a populated synthetic DB.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import mongoose from "mongoose";
import { Activity } from "../../../dist/api/models.js";

const [output] = process.argv.slice(2);
const port = process.env.B48_MONGO_PORT;
assert.ok(output);
assert.match(port ?? "", /^\d{1,5}$/);
const host = "127.0.0.1:" + port;
const name = "batch48f_indexes_" + randomUUID().replaceAll("-", "");
const uri = "mongodb://" + host + "/" + name;
const clock = +new Date("2026-12-17T12:00:00Z");
const id = () => new mongoose.Types.ObjectId();
const topics = Array.from({ length: 24 }, id);
const problems = Array.from({ length: 542 }, id);
const priorKeys = [
  { problem: 1 }, { topic: 1 }, { kind: 1 }, { occurredAt: 1 },
  { problem: 1, kind: 1, occurredAt: 1 }, { topic: 1, occurredAt: -1 },
];
const ordered = { occurredAt: -1, _id: -1 };
const latest = { problem: 1, occurredAt: -1 };
const keysEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const within = { topic: { $in: topics } };
const order = { occurredAt: -1, _id: -1 };
const latestOld = [{ $group: { _id: "$problem", at: { $max: "$occurredAt" } } }];
const latestNew = [{ $sort: latest }, { $group: { _id: "$problem", at: { $first: "$occurredAt" } } }];

function stats(explain) {
  const root = explain.executionStats ? explain : explain.stages[0].$cursor;
  const stages = new Set(), indexes = new Set();
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (value.stage) stages.add(value.stage);
    if (value.indexName) indexes.add(value.indexName);
    Object.values(value).forEach(visit);
  }
  visit(root.queryPlanner.winningPlan);
  const { nReturned, totalDocsExamined, totalKeysExamined, executionTimeMillis } = root.executionStats;
  return { stages: [...stages], indexes: [...indexes], nReturned, totalDocsExamined, totalKeysExamined, executionTimeMillis };
}
function rows(offset, count) {
  return Array.from({ length: count }, (_, i) => {
    const n = offset + i;
    return { _id: id(), problem: problems[n % problems.length], topic: topics[n % topics.length],
      kind: n % 3 === 0 ? "revision" : "solved", occurredAt: new Date(clock - Math.trunc(n / 3) * 3_600_000) };
  });
}
try {
  await mongoose.connect(uri, { autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  const hello = await db.admin().command({ hello: 1 });
  assert.ok(hello.isWritablePrimary && hello.hosts?.length === 1 && hello.primary === host);
  assert.equal(db.databaseName, name);
  const live = db.collection("activities");
  const reference = db.collection("prior_activities");
  await db.createCollection("activities");
  await db.createCollection("prior_activities");
  for (const key of priorKeys) {
    await live.createIndex(key);
    await reference.createIndex(key);
  }
  const seeds = rows(0, 12_000);
  await live.insertMany(seeds);
  await reference.insertMany(seeds);
  const baselineNames = (await live.indexes()).map(x => x.name);
  const result = { mongo: (await db.admin().command({ buildInfo: 1 })).version, fixtures: [], writeSamples: [] };
  const start = performance.now();
  await Activity.createIndexes();
  result.indexBuildMs = performance.now() - start;
  const indexes = await live.indexes();
  result.indexes = indexes.map(({ name, key }) => ({ name, key }));
  assert.ok(baselineNames.every(name => indexes.some(x => x.name === name)));
  assert.ok(indexes.some(x => keysEqual(x.key, ordered)) && indexes.some(x => keysEqual(x.key, latest)));
  await Activity.createIndexes();
  assert.equal((await live.indexes()).length, indexes.length);
  for (const size of [12_000, 36_000]) {
    if (size === 36_000) {
      const extension = rows(12_000, 24_000);
      await live.insertMany(extension);
      await reference.insertMany(extension);
    }
    const page = col => col.find(within).sort(order).limit(5000);
    const modern = await live.aggregate(latestNew).toArray();
    const historical = await reference.aggregate(latestOld).toArray();
    const shape = rows => Object.fromEntries(rows.map(entry => [String(entry._id), +entry.at]));
    assert.deepEqual(shape(modern), shape(historical));
    assert.deepEqual((await page(live).toArray()).map(x => String(x._id)), (await page(reference).toArray()).map(x => String(x._id)));
    result.fixtures.push({
      size,
      historyBefore: stats(await page(reference).explain("executionStats")),
      historyAfter: stats(await page(live).explain("executionStats")),
      latestBefore: stats(await reference.aggregate(latestOld).explain("executionStats")),
      latestAfter: stats(await live.aggregate(latestNew).explain("executionStats")),
      indexSizes: (await db.command({ collStats: "activities" })).indexSizes,
      parity: true,
    });
  }
  for (let sample = 0; sample < 10; sample++) {
    const batch = rows(36_000 + sample * 200, 200);
    const timing = {};
    const targets = [["prior", reference], ["candidate", live]];
    if (sample % 2) targets.reverse();
    for (const [label, col] of targets) {
      const start = performance.now();
      await col.insertMany(batch, { writeConcern: { w: "majority" } });
      timing[label] = performance.now() - start;
    }
    result.writeSamples.push(timing);
  }
  result.finalCounts = [await live.countDocuments(), await reference.countDocuments()];
  assert.deepEqual(result.finalCounts, [38_000, 38_000]);
  await writeFile(output, JSON.stringify(result, null, 2) + "\n");
} finally {
  await mongoose.disconnect();
}
