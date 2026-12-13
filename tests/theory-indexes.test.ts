import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  leaves,
  queries,
  root,
  sql,
  table,
  trace,
  type Query,
} from "../src/theory/indexes/tree";
import {
  indexQueries,
  scanFrames,
  treeFrames,
} from "../src/api/theory/indexIdentity";
import {
  indexRef,
  ticketRef,
  validProgress,
  validWrite,
} from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";
import { indexFeedback } from "../src/api/theory/indexFeedback";
import { recommendTheory } from "../src/api/theory/recommend";
import {
  indexVisualEdition,
  jvmVisualEdition,
} from "../src/api/theory/visualRecall";

const sorted = Object.values(table)
  .flat()
  .sort((a, b) => a - b);
function oracle(query: Query) {
  if ("key" in query) return sorted.filter((key) => key === query.key);
  const low = query.low + Number(!query.includeLow),
    high = query.high - Number(!query.includeHigh);
  return sorted.filter((key) => key >= low && key <= high);
}
const cases = {
  hit: [["I0", "L3"], [73]],
  gap: [["I0", "L2"], []],
  separator: [["I0", "L2"], [50]],
  min: [["I0", "L1"], [12]],
  max: [["I0", "L3"], [96]],
  empty: [["I0", "L2"], []],
  single: [
    ["I0", "L2"],
    [50, 60, 65],
  ],
  range: [
    ["I0", "L1", "L2", "L3"],
    [33, 42, 50, 60, 65, 73],
  ],
  exclusive: [["I0", "L2"], [60]],
};
for (const id of indexQueries)
  test("index and table paths agree with the oracle · " + id, () => {
    const { query } = queries[id];
    const indexed = trace(query, "index"),
      scanned = trace(query, "table");
    const [visits, expected] = cases[id];
    assert.deepEqual(
      indexed.visits.map((v) => v.page),
      visits,
    );
    assert.deepEqual(
      scanned.visits.map((v) => v.page),
      ["T0", "T1", "T2", "T3"],
    );
    assert.deepEqual(indexed.rows, expected);
    assert.deepEqual(indexed.rows, oracle(query));
    assert.deepEqual(scanned.rows, oracle(query));
    assert.equal(indexed.visits.length + 2, treeFrames(id).length);
    assert.equal(scanned.visits.length + 2, scanFrames.length);
    assert.equal(scanned.comparisons, sorted.length);
  });
test("leaf chain, row locators, separator intervals and integer range sweep", () => {
  assert.equal(new Set(sorted).size, sorted.length);
  const flattened = root.children.flatMap((leaf, i) => {
    assert.equal(leaves[leaf].next, root.children[i + 1]);
    if (i > 0) assert.equal(leaves[leaf].rows[0].key, root.separators[i - 1]);
    for (const { key, page, slot } of leaves[leaf].rows)
      assert.equal(table[page][slot - 1], key);
    return leaves[leaf].rows.map((r) => r.key);
  });
  assert.deepEqual(flattened, sorted);
  assert.deepEqual(
    trace(queries.separator.query, "index").visits[0].checked,
    [50, 73],
  );
  assert.match(
    sql(queries.exclusive.query),
    /order_id > 50\n  AND order_id <= 60/,
  );
  assert.match(sql(queries.range.query), /order_id < 84/);
  for (let key = 10; key <= 98; key++)
    assert.deepEqual(trace({ key }, "index").rows, oracle({ key }));
  const bounds = [10, 12, 25, 33, 42, 49, 50, 51, 60, 65, 72, 73, 84, 96, 100];
  for (const low of bounds)
    for (const high of bounds)
      for (const includeLow of [true, false])
        for (const includeHigh of [true, false]) {
          const query = { low, high, includeLow, includeHigh };
          assert.deepEqual(trace(query, "index").rows, oracle(query));
        }
});
test("index edition validates provenance and contributes only visible, relevant recommendation evidence", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");
  const write = {
    expected: null,
    operation: randomUUID(),
    change: {
      visual: {
        edition: indexVisualEdition,
        task: "diagram",
        action: "submit",
        answers: ["root", "leaf", "right", "yes"],
      },
    },
  } as const;
  const input = {
    ...write,
    change: {
      visual: {
        ...write.change.visual,
        answers: [...write.change.visual.answers],
      },
    },
  };
  assert.ok(validWrite(indexRef, input));
  assert.equal(
    validWrite(indexRef, {
      ...input,
      change: { visual: { ...input.change.visual, edition: jvmVisualEdition } },
    }),
    false,
  );
  assert.equal(
    validWrite(indexRef, {
      ...input,
      change: {
        position: { scene: "index", scenario: "single", frame: "next" },
      },
    }),
    false,
  );
  const record = applyProgress(indexRef, null, input, now)!;
  assert.ok(validProgress(record));
  assert.deepEqual(
    indexFeedback("diagram", record.visual?.attempts.diagram).matches,
    [true, true, true, false],
  );
  assert.match(recommendTheory([record], +now).title, /missing point key/);
  assert.notEqual(recommendTheory([], +now).episode, indexRef);
  const ticket = applyProgress(
    ticketRef,
    null,
    {
      expected: null,
      operation: randomUUID(),
      change: {
        finish: true,
        position: { scene: "recall", scenario: "A", frame: "start" },
      },
    },
    now,
  )!;
  assert.equal(recommendTheory([ticket], +now).episode, indexRef);
  const empty = indexFeedback("transfer");
  assert.deepEqual(empty, {});
});

test("displayed SQL and both access paths agree with a separate relational oracle", () => {
  const boundaries = [-2147483648, 0, 11, 12, 13, 41, 42, 43, 49, 50, 51, 64, 65, 66, 72, 73, 74, 83, 84, 85, 95, 96, 97, 2147483647];
  const probes: Query[] = boundaries.map(key => ({ key }));
  for (const low of boundaries)
    for (const high of boundaries)
      for (const includeLow of [false, true])
        for (const includeHigh of [false, true])
          probes.push({ low, high, includeLow, includeHigh });

  // Exercise the exact SQL shown in the episode. This engine checks relational
  // results only. Page visits and inspection order have separate fixture checks.
  const actual = JSON.parse(execFileSync("python3", ["-c", `
import json, sqlite3, sys
queries = json.load(sys.stdin)
with sqlite3.connect(":memory:") as db:
    db.execute("CREATE TABLE orders(order_id INTEGER)")
    db.executemany("INSERT INTO orders VALUES (?)", [(n,) for n in [73,12,65,50,96,25,42,84,60,33]])
    print(json.dumps([[r[0] for r in db.execute(q)] for q in queries]))
`], { input: JSON.stringify(probes.map(sql)), encoding: "utf8" })) as number[][];
  for (const [i, query] of probes.entries()) {
    assert.deepEqual(actual[i], oracle(query), sql(query));
    for (const plan of ["table", "index"] as const)
      assert.deepEqual(trace(query, plan).rows, actual[i], sql(query));
  }
});

test("every displayed inspection is a fixture key, ending at the first decisive entry", () => {
  const inspected = {
    hit: [[50, 73], [73]],
    gap: [[50, 73], [50, 60]],
    separator: [[50, 73], [50]],
    min: [[50], [12]],
    max: [[50, 73], [73, 84, 96]],
    empty: [[50, 73], [50, 60]],
    single: [[50, 73], [50, 60, 65]],
    range: [[50], [12, 25, 33, 42], [50, 60, 65], [73, 84]],
    exclusive: [[50, 73], [50, 60]],
  };
  for (const id of indexQueries) {
    const result = trace(queries[id].query, "index");
    assert.deepEqual(result.visits.map(v => v.checked), inspected[id]);
    assert.equal(result.comparisons, inspected[id].flat().length);
  }
});

test("the pictured root ID and its role give the same recall evidence", () => {
  for (const [name, correct] of [[" I0 ", true], ["root", true], ["L1", false]] as const) {
    const submitted = applyProgress(indexRef, null, { operation: randomUUID(), expected: null,
      change: { visual: { task: "diagram", action: "submit", edition: indexVisualEdition,
        answers: [name, "leaf", "right", "no"] } } }, new Date())!;
    const attempt = submitted.visual!.attempts.diagram!;
    assert.deepEqual(indexFeedback("diagram", attempt).matches, [correct, true, true, true]);
    assert.deepEqual(indexFeedback("diagram", attempt, ["L1", "leaf", "right", "no"]).matches, [false, true, true, true]);
    assert.equal(recommendTheory([submitted], Date.now()).task, correct ? "transfer" : "diagram");
    assert.equal(attempt.answers[0], name);
  }
});
