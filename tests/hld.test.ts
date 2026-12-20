import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { capacity, failures } from "../src/theory/architecture/model";
import { architectures } from "../src/api/learning/architecture";
import { completeBoard } from "../src/api/learning/board";
import { changeHub, validHub } from "../src/api/learning/hubStore";
import { sqlCard } from "../src/api/theory/sqlFeedback";
import { comparisons } from "../src/api/career/architectureCases";

test("Decimal payload, retention, replication and headroom stay dimensionally consistent", () => {
  const v = [200000, 86400, 100, 5, 80, 10, 30, 3, 5000, 250, 20];
  assert.deepEqual(
    capacity(v)?.map((x) => x[1]),
    [100, 500, 400, 100, 40, 518.4, 518.4 * 3, 50, 3, 43.2, 518.4 / 30, 518.4 * 2],
  );
  for (const [i, n] of [
    [0, 12],
    [4, 101],
    [5, 0],
    [6, -1],
    [7, 1.5],
    [8, NaN],
    [9, 0],
    [10, 100],
  ]) {
    const copy = v.slice();
    copy[i] = n;
    assert.equal(capacity(copy), undefined);
  }
  v[4] = 100;
  v[10] = 0;
  assert.equal(capacity(v)![6][1], 0);
  assert.equal(capacity(v)![8][1], 2);
});
test("Eleven synthetic baselines, boundaries and one recovery action per failure", () => {
  const expected = {
    spike: 1000,
    database: 2500,
    stampede: 4,
    lag: 240,
    hot: 800,
    queue: 7200,
    duplicate: 430,
    timeout: 360,
    node: 300,
    partition: 1,
    region: 3200,
  };
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    const [, , , a, b, , , run] = failures[key];
    assert.equal(run(a, b), expected[key], key);
  }
  assert.equal(failures.partition[7](4, 2), 1);
  assert.equal(failures.partition[7](5, 3), 0);
  for (const key of ["spike", "database", "queue"] as const) assert.equal(failures[key][7](10, 2), 0);
  for (const key of ["lag", "hot", "node", "region"] as const) assert.equal(failures[key][7](10, 0), 0);
  for (const key of ["duplicate", "timeout"] as const) assert.equal(failures[key][7](10, 0), 10);
  assert.equal(failures.stampede[7](4, 10), 4);
});
test("Valid graph versions only, no dangling edge or cross-case disclosure", () => {
  const board = {
    nodes: [
      [1, "Client", "Desk"],
      [2, "Service", "API"],
    ],
    edges: [[1, 2, "Send"]],
    notes: "Bound fan-out under load",
    step: 0,
  };
  for (const patch of [
    { step: -1 },
    { step: 1 },
    { edges: [] },
    { edges: [[1, 3, "send"]] },
    { nodes: [board.nodes[0], board.nodes[0]] },
    { notes: "" },
  ])
    assert.ok(!completeBoard(JSON.stringify({ ...board, ...patch })));
  for (const c of architectures) {
    const id = c.id + "/write",
      cmd = { id, action: "sql", answer: JSON.stringify(board), operation: randomUUID() } as const;
    assert.equal(changeHub(null, { ...cmd, answer: "hello" }), undefined);
    assert.ok(!sqlCard(id, null)!.reference);
    const first = changeHub(null, cmd)!;
    assert.ok(validHub(first));
    assert.equal(changeHub(first, cmd), undefined);
    assert.ok(sqlCard(id, first)?.reference?.includes(comparisons[c.topic].base));
    assert.ok(!JSON.stringify(sqlCard(id, first)).includes(comparisons[c.topic].change));
    const incident = sqlCard(c.id + "/debug", first)!;
    assert.ok(!incident.reference && !incident.prompt.includes(comparisons[c.topic].diagnosis));
  }
});
