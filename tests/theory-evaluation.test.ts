import assert from "node:assert/strict";
import test from "node:test";
import {
  followUpAt,
  phase,
  prompts,
  protocol,
  type RecordEntry,
} from "../src/theory/evaluation/protocol.ts";

test("each order replays prompts and presents each transfer only once", () => {
  for (const order of ["AB", "BA"] as const) {
    const immediate = prompts(order, "immediate");
    const delayed = prompts(order, "delayed");
    assert.deepEqual(prompts(order, "immediate"), immediate);
    assert.deepEqual(
      immediate.map((item) => item.id),
      ["interview", "recall", order === "AB" ? "lease" : "voucher"],
    );
    assert.deepEqual(
      delayed.map((item) => item.id),
      ["delayedRecall", order === "AB" ? "voucher" : "lease"],
    );
    assert.ok(
      [...immediate, ...delayed].every(
        (item) => Object.keys(item).length === 2,
      ),
    );
  }
});

test("seven-day follow-up starts from submitted immediate responses", () => {
  const start = 1_800_000_000_000;
  const record: RecordEntry = {
    protocol,
    id: "synthetic",
    format: "interactive",
    sequence: "AB",
    priorExposure: "none",
    startedAt: start,
    draft: {},
    revision: 0,
  };
  assert.equal(phase(record, start), "study");
  record.studyEndedAt = start + 1_000;
  assert.equal(phase(record, start + 1_000), "immediate");
  record.immediate = { at: start + 10_000, responses: {} };
  const due = start + 10_000 + 7 * 86_400_000;
  assert.equal(followUpAt(record), due);
  assert.equal(phase(record, due - 1), "waiting");
  assert.equal(phase(record, due), "delayed");
  record.delayed = { at: due, responses: {} };
  assert.equal(phase(record, due), "complete");
});
