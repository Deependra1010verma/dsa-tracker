import assert from "node:assert/strict";
import test from "node:test";
import {
  joinRows,
  joinTypes,
  isolationReadings,
  queryStrategies,
} from "../src/theory/database/models";
import {
  isolationFrames,
  isolationScenarios,
} from "../src/api/theory/isolationIdentity";

import {
  isolationRef,
  recallEdition,
  validPosition,
} from "../src/api/theory/contract";
import { isolationFeedback } from "../src/api/theory/isolationFeedback";

test("database visuals match the four SQL result sets and pinned isolation observations", () => {
  assert.deepEqual(
    joinTypes.map((type) => joinRows(type)),
    [
      [
        ["Ada", "Fulfillment"],
        ["Bo", "Fulfillment"],
        ["Di", "Support"],
      ],
      [
        ["Ada", "Fulfillment"],
        ["Bo", "Fulfillment"],
        ["Cy", null],
        ["Di", "Support"],
      ],
      [
        ["Ada", "Fulfillment"],
        ["Bo", "Fulfillment"],
        ["Di", "Support"],
        [null, "Finance"],
      ],
      [
        ["Ada", "Fulfillment"],
        ["Bo", "Fulfillment"],
        ["Cy", null],
        ["Di", "Support"],
        [null, "Finance"],
      ],
    ],
  );
  assert.deepEqual(isolationReadings("read-committed", "commit"), {
    first: 12,
    pending: 12,
    second: 7,
    fresh: 7,
  });
  assert.deepEqual(isolationReadings("repeatable-read", "commit"), {
    first: 12,
    pending: 12,
    second: 12,
    fresh: 7,
  });
  for (const level of ["read-committed", "repeatable-read"] as const)
    assert.deepEqual(isolationReadings(level, "rollback"), {
      first: 12,
      pending: 12,
      second: 12,
      fresh: 12,
    });
  assert.deepEqual(
    Object.values(queryStrategies).map(({ count }) => count),
    [101, 1, 1],
  );
});
test("isolation bookmarks validate exact scenario identities and feedback follows exposure", () => {
  for (const scenario of isolationScenarios)
    for (const frame of isolationFrames)
      assert.ok(
        validPosition(isolationRef, { scene: "trace", scenario, frame }),
      );
  assert.equal(
    validPosition(isolationRef, {
      scene: "trace",
      scenario: "repeatable-read:fail",
      frame: "first",
    }),
    false,
  );
  assert.equal(recallEdition(isolationRef), "same-query.recall@1");
  const draft = {
    id: "attempt",
    startedAt: "2026-12-12T00:00:00.000Z",
    answers: ["paid", "no", ""],
  };
  assert.deepEqual(isolationFeedback("transfer", draft), {});
  assert.deepEqual(
    isolationFeedback("transfer", {
      ...draft,
      exposedAt: draft.startedAt,
      submittedAt: draft.startedAt,
    }).matches,
    [true, true],
  );
});
