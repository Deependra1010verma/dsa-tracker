import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID as uid } from "node:crypto";
import mongoose from "mongoose";
import { bytes, journalFixture } from "./fixtures/growth";
import { replay } from "../src/api/career/domain";
import { capacity, growthFeature } from "../src/api/career/capacity";
import { newDocument } from "../src/api/career/studio";
import { usage } from "../src/api/career/studioDomain";
import { checksum } from "../src/api/checksum";
import {
  browserBackupBytes,
  recoveryBackupBytes,
} from "../src/api/backupFormat";
import {
  checkRestoreCapacity,
  compareBackup,
  decodeBackup,
  makeBackup,
  planMongoRestore,
  mongoRows,
  inSnapshot,
} from "../src/api/backup";
const consent = { edition: 2, confirmed: true };
const limit = recoveryBackupBytes;
function changes(n: number) {
  const f = journalFixture();
  f.mix();
  while (f.j.events.length < n) f.update("Note " + f.j.events.length);
  return f;
}
test("both career event ceilings reject only the excess and preserve the original edition", () => {
  const f = changes(2499);
  const saved = () => decodeBackup(makeBackup(f.rows, "mongo"), "mongo").career;
  for (const max of [2500, 5000]) {
    while (f.j.events.length < max - 1) f.update("Next");
    assert.deepEqual(saved(), [f.j]);
    f.update("Last");
    assert.equal(capacity(f.j).events, max);
    const original = structuredClone(saved());
    f.update("Overflow");
    assert.throws(() => replay(f.j), /full/);
    if (max === 2500) {
      f.add("expand-capacity", consent);
      assert.throws(() => replay(f.j), /full/);
      f.j.events.splice(max);
      f.add("expand-capacity", consent);
      assert.deepEqual(saved()[0].events.slice(0, max), original[0].events);
    }
  }
});
test("edition transition requires explicit confirmation, eligibility, a single event and exact v5 feature", () => {
  const f = changes(1999);
  f.add("expand-capacity", consent);
  assert.throws(() => replay(f.j), /80%/);
  f.j.events.pop();
  f.update("Reached");
  for (const data of [
    {},
    { edition: 3, confirmed: true },
    { edition: 2, confirmed: false },
    { ...consent, skip: true },
  ]) {
    f.add("expand-capacity", data);
    assert.throws(() => replay(f.j), /Confirm/);
    f.j.events.pop();
  }
  f.add("expand-capacity", consent);
  const file = makeBackup(f.rows, "mongo");
  assert.ok(file.features?.includes(growthFeature));
  const { checksum: _hash, ...body } = structuredClone(file);
  body.features = body.features!.filter((x) => x !== growthFeature);
  assert.throws(
    () => decodeBackup({ ...body, checksum: checksum(body) }, "mongo"),
    /matching v5 marker/,
  );
  assert.throws(
    () => makeBackup(f.rows, "mongo", { version: 4 }),
    /Career history/,
  );
  f.add("expand-capacity", consent);
  assert.throws(() => replay(f.j), /once/);
});
test("UTF-8 career journal limits include the envelope and still support exact v5 recovery", () => {
  const f = journalFixture();
  f.mix();
  let size = bytes(f.j);
  for (const max of [2_000_000, 4_000_000]) {
    while (size < max - 4000) {
      f.update("学".repeat(900));
      size += bytes(f.j.events.at(-1)) + 1;
    }
    f.update("x");
    const row = f.j.events.at(-1)!.command.data.values as { Notes: string };
    const padding = max - bytes(f.j) + 1;
    for (const d of [-1, 0, 1]) {
      const n = padding + d;
      row.Notes = "学".repeat(Math.floor(n / 3)) + "a".repeat(n % 3);
      assert.equal(bytes(f.j), max + d);
      if (d > 0) assert.throws(() => replay(f.j), /full/);
      else
        assert.deepEqual(
          decodeBackup(makeBackup(f.rows, "mongo", { limit }), "mongo", limit)
            .career,
          [f.j],
        );
    }
    row.Notes = row.Notes.slice(0, -1);
    if (max === 2_000_000) {
      f.add("expand-capacity", consent);
      size = bytes(f.j);
    }
  }
});
test("project saves can reach either edition limit without consuming all shared changes", () => {
  const f = journalFixture(),
    { project, stage } = f.mix();
  let count = usage(f.j).changes;
  const advance = () =>
    f.add("studio", {
      project,
      stage,
      op: "status",
      status: ++count % 2 ? "In progress" : "Blocked",
      note: "Logged",
    });
  for (const n of [1400, 2800]) {
    while (count < n - 1) advance();
    replay(f.j);
    advance();
    replay(f.j);
    advance();
    assert.throws(() => replay(f.j), /Studio history/);
    f.j.events.pop();
    count--;
    f.update("Still writable");
    replay(f.j);
    if (n === 1400) f.add("expand-capacity", consent);
  }
});
test("project UTF-8 allowance counts historical versions and leaves ordinary writes available", () => {
  const f = journalFixture(),
    ref = f.mix(),
    key = uid();
  let base = "";
  for (const n of [1_200_000, 2_400_000]) {
    let size = usage(f.j).bytes;
    const write = (body: string) => {
      const value = { ...newDocument(), title: "Synthetic", body };
      base = f.add("studio", { ...ref, op: "artifact", key, base, value });
      size += bytes(f.j.events.at(-1)) + 1;
      return value;
    };
    while (size < n - 11500) write("a".repeat(10000));
    const last = write("x"),
      extra = n - size + 1;
    for (const d of [-1, 0, 1]) {
      last.body = "b".repeat(extra + d);
      assert.equal(usage(f.j).bytes, n + d);
      if (d > 0) assert.throws(() => replay(f.j), /Studio history/);
      else
        assert.deepEqual(
          decodeBackup(makeBackup(f.rows, "mongo"), "mongo").career,
          [f.j],
        );
    }
    last.body = last.body.slice(0, -1);
    f.update("Shared capacity");
    replay(f.j);
    if (n === 1_200_000) f.add("expand-capacity", consent);
  }
});
function padded(n: number) {
  const f = journalFixture();
  const count = Math.ceil(n / 48000);
  f.rows.notes = Array.from({ length: count }, (_, i) => ({
    _id: new mongoose.Types.ObjectId(),
    title: "Sample " + i,
    content: "",
  }));
  const left = n - bytes(makeBackup(f.rows, "mongo", { limit }));
  f.rows.notes.forEach(
    (r, i) =>
      (r.content = "z".repeat(
        Math.floor(left / count) + Number(i < left % count),
      )),
  );
  return f.rows;
}
for (const max of [browserBackupBytes, recoveryBackupBytes]) {
  test(
    "portable file boundary " +
      max +
      " includes v5 metadata, checksum and full records",
    () => {
      const rows = padded(max - 1);
      for (const d of [-1, 0, 1]) {
        const file = makeBackup(rows, "mongo", { limit: max + 1 });
        assert.equal(bytes(file), max + d);
        if (d === 1)
          assert.throws(
            () => decodeBackup(file, "mongo", max),
            /transfer limit/,
          );
        else
          assert.deepEqual(decodeBackup(file, "mongo", max).notes, rows.notes);
        rows.notes[0].content += "x";
      }
    },
  );
}
test("a restore cannot strand two individually portable workspaces above the selected transfer budget", () => {
  const current = padded(5000),
    incoming = padded(5000);
  incoming.career = [];
  const plan = compareBackup(current, incoming);
  assert.equal(plan.report.conflictCount, 0);
  assert.throws(
    () => checkRestoreCapacity(current, plan, "mongo", 6000),
    /transfer limit/,
  );
  checkRestoreCapacity(current, plan, "mongo", 12000);
});
const port = process.env.DSA_TEST_MONGO_PORT;
test(
  "expanded Mongo snapshot retains original identifiers, sessions and citations through late failure and duplicate apply",
  { skip: !port },
  async () => {
    assert.match(port!, /^[1-9]\d{0,4}$/);
    const f = changes(2500);
    f.add("expand-capacity", consent);
    const round=f.add("defense",{op:"start",edition:1,key:"java:atomicity",minutes:5,guided:false});
    const first={round,step:"first",op:"submit",base:"",choice:0,confidence:"Certain",help:false,text:"One atomic increment"};
    f.add("defense",first);
    f.add("defense",{...first,step:"follow",choice:-1,confidence:"Uncertain",text:"Update both fields together"});
    f.add("defense",{round,op:"finish",step:"done",base:""});
    const state=replay(f.j);
    const [project,studio]=Object.entries(state.studios!)[0];
    const stage=studio.stages[0],artifact=stage.artifacts[0];
    const citation={project,stage:stage.id,artifact:artifact.id,version:artifact.versions[0].id};
    const external=f.add("defense",{op:"start",edition:1,key:"spring:idempotency",external:true,minutes:90,guided:false});
    f.add("defense",{...first,round:external,text:"Use a shared command ledger"});
    const work={implementation:"Needed rework",edgeCases:"Missed a case",outcome:"Tests failed",mistake:"state",ref:"restart.log",citation};
    f.add("defense",{...first,round:external,step:"run",choice:-1,work,text:"Lost receipt at restart"});
    f.add("defense",{...first,round:external,step:"follow",choice:-1,work:{...work,outcome:"Tests passed",mistake:"",edgeCases:"Checked relevant cases"},text:"Replayed against persisted ledger"});
    f.add("defense",{round:external,op:"finish",step:"done",base:""});
    f.add("defense",{round:external,op:"repair",text:"Check original receipt after a later credit"});
    let size = bytes(f.j);
    while (size < 3_900_000) {
      f.update("PRIVATE" + "x".repeat(1400));
      size += bytes(f.j.events.at(-1)) + 1;
    }
    assert.ok(bytes(f.j) > browserBackupBytes && bytes(f.j) <= 4_000_000);
    f.rows.notes = [0, 1].map((i) => ({
      _id: new mongoose.Types.ObjectId(),
      title: "Rollback " + i,
      content: "collision",
    }));
    assert.throws(() => makeBackup(f.rows, "mongo"), /transfer limit/);
    const file = makeBackup(f.rows, "mongo", { limit });
    const rows = decodeBackup(file, "mongo", limit);
    await mongoose.connect(
      "mongodb://127.0.0.1:" + port + "/growth_" + uid().replaceAll("-", ""),
    );
    try {
      const db = mongoose.connection.db!;
      const plan = await planMongoRestore(rows, limit);
      const notes = db.collection("generalnotes");
      await notes.createIndex({ content: 1 }, { unique: true });
      await assert.rejects(planMongoRestore(rows, limit, plan.token), {
        code: 11000,
      });
      const read = () => inSnapshot((s) => mongoRows(s, limit));
      assert.equal(Object.values(await read()).flat().length, 0);
      await notes.dropIndex("content_1");
      const t = performance.now();
      await planMongoRestore(rows, limit, plan.token);
      const ms = performance.now() - t;
      const restored = makeBackup(await read(), "mongo", { limit });
      assert.deepEqual(restored.records, file.records);
      await assert.rejects(
        planMongoRestore(rows, limit, plan.token),
        /conflict/,
      );
      const again = await planMongoRestore(rows, limit);
      assert.equal(
        (await planMongoRestore(rows, limit, again.token)).report.added,
        0,
      );
      console.log("Expanded restore", {
        bytes: bytes(file),
        ms,
        rss: process.memoryUsage().rss,
      });
    } finally {
      await mongoose.disconnect();
    }
  },
);
