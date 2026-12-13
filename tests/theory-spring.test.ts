import assert from "node:assert/strict";
import test from "node:test";
import cases from "../src/theory/spring/verifiedCases.json";
import { springConcepts } from "../src/theory/spring/content";
import { springFeedback } from "../src/api/theory/springFeedback";

test("Spring manifest publishes exactly four fixture-backed labs across thirty objectives", () => {
  assert.equal(springConcepts.length, 30);
  assert.deepEqual(
    springConcepts.flatMap((concept) => concept.lab ?? []),
    ["request", "rejection", "transaction", "retry"],
  );
  assert.equal(new Set(springConcepts.map((concept) => concept.id)).size, 30);
  assert.deepEqual(
    cases.requests.map((item) => item.status),
    [201, 400, 400, 404, 409, 401, 403],
  );
  assert.deepEqual(
    cases.transactions.map((item) => [item.stock, item.orders, item.audit]),
    [
      [8, 1, 0],
      [10, 0, 0],
      [8, 1, 0],
      [10, 0, 0],
      [10, 0, 0],
      [10, 0, 1],
      [10, 0, 0],
      [8, 0, 0],
    ],
  );
  assert.deepEqual(
    cases.retries.map((item) => [item.status, item.orders]),
    [
      [201, 2],
      [201, 1],
      [409, 1],
      [201, 1],
      [409, 1],
    ],
  );
});
test("the Spring transfer withholds its protected reference until exposure", () => {
  const attempt = {
    id: "spring",
    startedAt: "2026-12-12T00:00:00.000Z",
    answers: ["yes", "409", ""],
  };
  assert.deepEqual(springFeedback("transfer", attempt), {});
  assert.equal(
    springFeedback("transfer", { ...attempt, hintAt: attempt.startedAt })
      .reference,
    undefined,
  );
  assert.deepEqual(
    springFeedback("transfer", {
      ...attempt,
      exposedAt: attempt.startedAt,
      submittedAt: attempt.startedAt,
    }).matches,
    [true, true],
  );
});
