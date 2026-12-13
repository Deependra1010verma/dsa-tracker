import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  updateVisual,
  validVisual,
  visualEdition,
  type VisualRecall,
  type RecallAction,
} from "../src/api/theory/visualRecall";
import { visualFeedback } from "../src/api/theory/visualFeedback";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { networkRef } from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";

const at = "2026-01-01T12:00:00.000Z";
const later = "2026-01-04T12:00:00.000Z";
function apply(
  state: VisualRecall | undefined,
  fields: Omit<RecallAction, "edition"> & {
    answers?: string[];
    checks?: number[];
  },
  when = at,
) {
  return updateVisual(
    state,
    { ...fields, edition: visualEdition } as RecallAction,
    randomUUID(),
    when,
  );
}
test("label-free diagram, supplied choices and hints retain distinct evidence; replay cannot replace it", () => {
  const independent = apply(undefined, {
    task: "diagram",
    action: "submit",
    answers: ["dns", "TLS", "TCP", "http"],
  })!;
  assert.deepEqual(
    visualFeedback("diagram", independent.attempts.diagram).matches,
    [true, false, false, true],
  );
  const a = apply(undefined, { task: "diagram", action: "choices" })!;
  assert.deepEqual(Object.keys(visualFeedback("diagram", a.attempts.diagram)), [
    "choices",
  ]);
  const b = apply(a, { task: "diagram", action: "hint" })!;
  const c = apply(b, {
    task: "diagram",
    action: "submit",
    answers: ["DNS", "TCP", "TLS", "HTTP"],
  })!;
  assert.equal(c.attempts.diagram!.id, a.attempts.diagram!.id);
  assert.ok(c.attempts.diagram!.hintAt && c.attempts.diagram!.choicesAt);
  assert.deepEqual(visualFeedback("diagram", c.attempts.diagram).matches, [
    true,
    true,
    true,
    true,
  ]);
  assert.equal(apply(c, { task: "diagram", action: "reveal" }), null);
  assert.equal(validVisual({ ...c, edition: "future" }, at), false);
});
test("one optional follow-up enforces real eligibility, supports skip and postponement and preserves the first delayed response", () => {
  assert.equal(apply(undefined, { task: "delayed", action: "schedule" }), null);
  const viewed = apply(undefined, { task: "diagram", action: "reveal" })!;
  const scheduled = apply(viewed, { task: "delayed", action: "schedule" })!;
  assert.equal(scheduled.dueAt, later);
  const postponed = apply(scheduled, { task: "delayed", action: "postpone" })!;
  assert.equal(postponed.dueAt, "2026-01-05T12:00:00.000Z");
  assert.equal(
    apply(postponed, { task: "delayed", action: "skip" })!.dueAt,
    undefined,
  );
  assert.equal(
    apply(
      scheduled,
      { task: "delayed", action: "hint" },
      "2026-01-04T11:59:59.999Z",
    ),
    null,
  );
  const draft = apply(
    scheduled,
    { task: "delayed", action: "draft", answers: ["DNS", "", "", ""] },
    later,
  )!;
  const done = apply(
    draft,
    {
      task: "delayed",
      action: "submit",
      answers: ["DNS", "TCP", "TLS", "HTTP"],
    },
    later,
  )!;
  assert.equal(done.attempts.delayed!.id, draft.attempts.delayed!.id);
  assert.ok(validVisual(done, later));
  assert.equal(
    apply(done, { task: "delayed", action: "schedule" }, later),
    null,
  );
});
test("explicit exposure yields practice only and interview self-review never returns objective matches", () => {
  const seen = apply(undefined, { task: "transfer", action: "reveal" })!;
  assert.equal(seen.attempts.transfer?.submittedAt, undefined);
  assert.equal(
    apply(seen, {
      task: "transfer",
      action: "submit",
      answers: ["HTTP", "no", ""],
    }),
    null,
  );
  assert.deepEqual(
    visualFeedback("transfer", seen.attempts.transfer, ["HTTP", "yes", ""])
      .matches,
    [true, false],
  );
  const written = apply(seen, {
    task: "interview",
    action: "submit",
    answers: ["my explanation"],
  })!;
  const reviewed = apply(written, {
    task: "interview",
    action: "rubric",
    checks: [1, 3],
  })!;
  assert.equal(
    visualFeedback("interview", reviewed.attempts.interview).matches,
    undefined,
  );
  assert.ok(validVisual(reviewed, at));
});
test("old and marked v5 theory records round-trip independently with strict edition validation", () => {
  const old = applyProgress(
    networkRef,
    null,
    { expected: null, operation: randomUUID(), change: { position: null } },
    new Date(at),
  )!;
  const rows: Rows = {
    tutor: [],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    theory: [old],
  };
  assert.deepEqual(decodeBackup(makeBackup(rows, "memory"), "memory"), rows);
  const current = applyProgress(
    networkRef,
    old,
    {
      expected: old.revision,
      operation: randomUUID(),
      change: {
        visual: { edition: visualEdition, task: "transfer", action: "reveal" },
      },
    },
    new Date(at),
  )!;
  rows.theory = [current];
  const file = makeBackup(rows, "memory");
  assert.deepEqual(file.features, [
    "theory-progress-v1",
    "theory-visual-recall-v1",
  ]);
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  assert.throws(
    () =>
      makeBackup(
        {
          ...rows,
          theory: [
            { ...current, visual: { ...current.visual, edition: "future" } },
          ],
        },
        "memory",
      ),
    /unsupported theory/,
  );
});
