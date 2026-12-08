import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  beginning,
  bookingTrace,
  claim,
  readSeat,
  restorePosition,
} from "../src/theory/episode.ts";

for (const mode of ["race", "repair"] as const) {
  for (const first of ["A", "B"] as const) {
    test(
      "Last Ticket " +
        mode +
        " with " +
        first +
        " first matches two SQLite connections at every statement",
      () => {
        const frames = bookingTrace(mode, first);
        const other = first === "A" ? "B" : "A";
        const commands = frames
          .slice(1)
          .map((frame, i) => ({
            sql: frame.sql,
            actor: i % 2 ? other : first,
          }));
        const run = spawnSync(
          "python3",
          [
            "-c",
            `
import json, sqlite3, sys, tempfile
from pathlib import Path
with tempfile.TemporaryDirectory() as root:
    def connection():
        return sqlite3.connect(Path(root) / "seats.db", isolation_level=None)
    readers = {key: connection() for key in "AB"}
    monitor = connection()
    monitor.execute("CREATE TABLE seats(id TEXT PRIMARY KEY, owner TEXT)")
    monitor.execute("INSERT INTO seats VALUES ('14A',NULL)")
    state = {"A":"Waiting", "B":"Waiting"}
    result = []
    for command in json.load(sys.stdin):
        actor, sql = command["actor"], command["sql"]
        if sql.startswith("SELECT"):
            value, = readers[actor].execute(sql).fetchone()
            state[actor] = "Saw open" if value is None else "Saw occupied"
        else:
            matches = readers[actor].execute(sql,(actor,)).fetchall()
            state[actor] = "Confirmed" if matches == [("14A",)] else "Sold out"
        owner, = monitor.execute("SELECT owner FROM seats").fetchone()
        result.append({"owner":owner, "receipts":dict(state)})
    print(json.dumps(result))
    for db in [*readers.values(),monitor]:
        db.close()
`,
          ],
          { input: JSON.stringify(commands), encoding: "utf8" },
        );
        assert.equal(run.status, 0, run.stderr);
        assert.deepEqual(
          JSON.parse(run.stdout),
          frames.slice(1).map(({ owner, receipts }) => ({ owner, receipts })),
        );
        assert.equal(frames.at(-1)?.owner, mode === "race" ? other : first);
        assert.equal(
          Object.values(frames.at(-1)!.receipts).filter(
            (v) => v === "Confirmed",
          ).length,
          mode === "race" ? 2 : 1,
        );
        assert.equal(frames[1].sql, readSeat);
        assert.equal(frames[4].sql, claim(mode));
      },
    );
  }
}
test("episode bookmarks accept only reachable scene positions", () => {
  for (const value of [
    undefined,
    {},
    { chapter: 1, step: -1, first: "A" },
    { chapter: 5, step: 0, first: "B" },
  ]) {
    assert.deepEqual(restorePosition(value), beginning);
  }
  assert.deepEqual(restorePosition({ chapter: 3, step: 3, first: "B" }), {
    chapter: 3,
    step: 0,
    first: "B",
  });
  assert.deepEqual(restorePosition({ chapter: 2, step: 4, first: "B" }), {
    chapter: 2,
    step: 4,
    first: "B",
  });
});
