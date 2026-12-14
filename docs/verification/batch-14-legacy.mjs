// Offline reproducer for the three legacy backup boundaries. No database connection.
// Run from the repository root with node --import tsx docs/verification/batch-14-legacy.mjs
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { BackupError, makeBackup, tables } from "../../src/api/backup.ts";

const newId = () => new mongoose.Types.ObjectId();
function fixture() {
  const rows = Object.fromEntries(tables.map(table => [table, []]));
  const topic = { _id: newId(), slug: "fixture", name: "Fixture", problemSet: "set1" };
  const problem = { _id: newId(), title: "Synthetic example", status: "unsolved", topic: topic._id };
  rows.topics.push(topic);
  rows.problems.push(problem);
  rows.activities.push({
    _id: newId(), topic: topic._id, problem: problem._id, kind: "revision", occurredAt: new Date(0),
  });
  return rows;
}

assert.doesNotThrow(() => makeBackup(fixture(), "mongo"));
for (const [change, message] of [
  [rows => { rows.topics[0].problemSet = "set4"; }, "Invalid curriculum."],
  [rows => { rows.problems[0].status = "legacy-enum"; }, "Invalid text for status"],
  [rows => { rows.activities[0].problem = newId(); }, "Broken backup relationship."],
]) {
  const rows = fixture();
  change(rows);
  // The original unmarked contract remains strict. Current marked files are covered in legacy-recovery.test.ts.
  assert.throws(() => makeBackup(rows, "mongo", { version: 4 }),
    error => error instanceof BackupError && error.status === 400 && error.message === message);
}
console.log("A current workspace exported. The older unmarked format still rejects each legacy variant explicitly.");
