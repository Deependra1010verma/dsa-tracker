import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPlan, monthlySolved, planLimit } from "../src/utils/personalPlan";
const plan = {
  version: 1,
  set: "set1",
  targets: { "2026-02": 3 },
  collections: [{ name: "Graphs", ids: ["a", "b", "archived"] }],
};
test("personal plan retains exact placements, archived IDs and target month across export", () => {
  const encoded = JSON.stringify(plan);
  assert.deepEqual(checkPlan(encoded, "set1"), plan);
  assert.throws(() => checkPlan(encoded, "set2"));
  assert.equal(
    checkPlan(encoded.padEnd(planLimit), "set1").collections[0].ids.length,
    3,
  );
  assert.throws(() => checkPlan(encoded.padEnd(planLimit + 1), "set1"));
});
test("personal plan rejects duplicate members, invalid quantities and conflicting names", () => {
  for (const patch of [
    { version: 2 },
    { targets: { "2026-13": 1 } },
    { targets: { "2026-01": 0 } },
    { collections: [{ name: "A", ids: ["x", "x"] }] },
    { collections: [...plan.collections, { name: "graphs", ids: [] }] },
  ]) {
    assert.throws(() =>
      checkPlan(JSON.stringify({ ...plan, ...patch }), "set1"),
    );
  }
  const large = {
    ...plan,
    collections: [
      {
        name: "All",
        ids: Array.from({ length: 938 }, (_, i) => String(i).padStart(24, "0")),
      },
    ],
  };
  assert.equal(
    checkPlan(JSON.stringify(large), "set1").collections[0].ids.length,
    938,
  );
});
test("monthly count uses local solve dates, ignores missing dates, repeats and reopened work", () => {
  const a = {
    _id: "1",
    status: "solved" as const,
    solvedAt: new Date(2026, 1, 28, 23, 59).toISOString(),
  };
  assert.equal(
    monthlySolved(
      [
        a,
        a,
        { ...a, _id: "2" },
        { ...a, _id: "3", status: "unsolved" },
        { ...a, _id: "4", solvedAt: null },
        { ...a, _id: "5", solvedAt: new Date(2026, 2, 1).toISOString() },
      ],
      "2026-02",
    ),
    2,
  );
});
