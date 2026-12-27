import { caseVersion } from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { applyProgress } from "../src/api/theory/progress";
import {
  validWrite,
  validProgress,
  type Write,
  type Progress,
} from "../src/api/theory/contract";
import { caseFile } from "../src/api/theory/javaFeedback";
import { delay, pilotRoutes, type PilotRef } from "../src/api/theory/javaPilot";
import { decodeBackup, makeBackup, type Rows } from "../src/api/backup";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import {
  cart,
  initialCart,
  observation,
  receipt,
  schedule,
} from "../src/theory/java/pilot/model";
import { filmFrame, filmTimeline } from "../src/theory/film/playback";
import { stories } from "../src/theory/java/pilot/stories";

const refs = Object.keys(pilotRoutes) as PilotRef[];
const date = new Date("2026-12-13T00:00:00Z");
const entry = {
  prediction: 0,
  mechanism: 0,
  before: 0,
  explanation: "A synthetic check",
  assisted: false,
};
const write = (
  expected: string | null = null,
  stage: "initial" | "delayed" = "initial",
  id: PilotRef = ref,
): Write => ({
  operation: randomUUID(),
  expected,
  change: { transfer: { stage, caseVersion: caseVersion(id, stage), first: entry } },
});
const ref = refs[0];
const submitted = applyProgress(ref, null, write(), date)!;
test("each timed Java chapter has a bilingual cue and a synchronized code step", () => {
  for (const id of refs) {
    const scenes = stories[id].scenes;
    const timeline = filmTimeline(scenes);
    assert.ok(scenes.length >= 7);
    scenes.forEach((s, i) => {
      assert.ok(
        s.en !== s.hinglish &&
          s.hinglish.length > 25 &&
          s.lines[s.active].trim(),
      );
      assert.equal(filmFrame(timeline, timeline[i]).chapter, i);
    });
    assert.equal(filmFrame(timeline, timeline.at(-1)!).progress, 1);
  }
});
test("reassignment and reordered calls change which object mutates", () => {
  const before = cart(cart(initialCart, "rebind"), "append");
  assert.deepEqual(before.lists, [["tea"], ["lime"]]);
  assert.deepEqual(cart(cart(before, "call"), "append").lists, [
    ["tea", "lime"],
    ["lime"],
  ]);
  assert.deepEqual(cart(cart(initialCart, "copy"), "append").lists, [
    ["tea"],
    ["tea", "lime"],
  ]);
  assert.equal(cart(initialCart, "replace").parameter, 0);
});
test("views follow backing edits, shallow copies share nested objects, immutable projections hold", () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(
      receipt(i, true, false, false).bill,
      i < 2 ? "empty" : "qty 1",
    );
    assert.equal(
      receipt(i, false, true, false).bill,
      i === 3 ? "qty 1" : "qty 2",
    );
    assert.equal(receipt(i, false, false, true).blocked, i !== 0);
  }
});
test("publication requires a matching synchronization edge under stated assumptions", () => {
  assert.deepEqual([0, 1, 2, 3].map(observation), [
    [0, 42],
    [0, 42],
    [42],
    [42],
  ]);
});
test("all two-worker schedules expose the gap only for split operations", () => {
  for (const seq of [
    [0, 0, 1, 1],
    [0, 1, 0, 1],
    [0, 1, 1, 0],
    [1, 0, 1, 0],
    [1, 0, 0, 1],
    [1, 1, 0, 0],
  ]) {
    assert.equal(schedule(0, seq).value, seq[0] === seq[1] ? 2 : 1);
    assert.equal(schedule(3, seq).reserved, 2);
    assert.equal(schedule(3, seq.slice(0, 1)).stock, 1);
  }
  for (const seq of [
    [0, 1],
    [1, 0],
  ]) {
    for (const mode of [1, 2]) assert.equal(schedule(mode, seq).value, 2);
    for (let i = 0; i < 3; i++) {
      const s = schedule(4, seq.slice(0, i));
      assert.equal(s.stock + s.reserved, 2);
    }
  }
  assert.throws(() => schedule(1, [1, 1]));
});
test("undisclosed cases reveal no keys and exactly one pair matches per version and stage", () => {
  for (const id of refs) {
    assert.deepEqual(
      Object.keys(caseFile(id, "initial", null, +date)!).sort(),
      caseVersion(id,"initial") ? ["caseVersion","prompt","revision"] : ["prompt","revision"],
    );
    for (const stage of ["initial", "delayed"] as const) {
      let matches = 0;
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          const initial = applyProgress(id, null, write(null,"initial",id), date)!;
          const input = write(
            stage === "initial" ? null : initial.revision,
            stage, id,
          );
          input.change.transfer!.first = {
            ...entry,
            prediction: a,
            mechanism: b,
          };
          const record = applyProgress(
            id,
            stage === "initial" ? null : initial,
            input,
            new Date(+date + delay),
          )!;
          const review = caseFile(id, stage, record, +date + delay)!.review!;
          if (review.outcome && review.reason) matches++;
        }
      assert.equal(matches, 1);
    }
  }
});
test("first response, delayed eligibility, replay, simultaneous tabs and immutable reflection", () => {
  const op = write();
  const row = applyProgress(ref, null, op, date)!;
  assert.equal(applyProgress(ref, row, op, date), row);
  assert.equal(applyProgress(ref, row, write(), date), null);
  assert.equal(applyProgress(ref, row, write(row.revision), date), null);
  assert.equal(caseFile(ref, "delayed", row, +date + delay - 1), undefined);
  const delayed = write(row.revision, "delayed");
  assert.equal(applyProgress(ref, row, delayed, date), null);
  const next = applyProgress(ref, row, delayed, new Date(+date + delay))!;
  assert.equal(validProgress(next), true);
  const reflection = {
    ...write(next.revision),
    change: { transfer: { stage: "initial" as const, after: 0 } },
  };
  const last = applyProgress(ref, next, reflection, new Date(+date + delay))!;
  assert.deepEqual(last.pilot?.initial.first, entry);
  assert.equal(last.pilot?.initial.after, 0);
  assert.equal(
    applyProgress(
      ref,
      last,
      { ...reflection, expected: last.revision, operation: randomUUID() },
      date,
    ),
    null,
  );
});
test("unsupported transfer shapes and forged fields are rejected on write and restore", () => {
  for (const patch of [
    { before: 3 },
    { mechanism: -1 },
    { explanation: " " },
    { assisted: 0 },
    { score: 1 },
  ]) {
    const op = write();
    op.change.transfer!.first = { ...entry, ...patch } as typeof entry;
    assert.equal(validWrite(ref, op), false);
  }
  assert.equal(
    validProgress({ ...submitted, completedAt: submitted.updatedAt }),
    false,
  );
  assert.equal(
    validProgress({
      ...submitted,
      pilot: { initial: { ...submitted.pilot!.initial, after: 3 } },
    }),
    false,
  );
  assert.equal(
    validWrite(ref, { ...write(), change: { revealRecall: true } }),
    false,
  );
});
test("pilot and older theory rows round-trip together without changing the v5 envelope", () => {
  const old = applyProgress(
    "dbms.last-ticket@1",
    null,
    { ...write(), change: { position: null } },
    date,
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
    theory: [old, submitted],
  };
  const backup = makeBackup(rows, "memory");
  assert.ok(backup.features?.includes("java-transfer-v1"));
  assert.deepEqual(decodeBackup(backup, "memory"), rows);
  assert.throws(() =>
    decodeBackup(
      {
        ...backup,
        features: backup.features?.filter((f) => f !== "java-transfer-v1"),
      },
      "memory",
    ),
  );
});
test("Tutor uses supported transfer errors for practice without inflating mastery", () => {
  const result = recommend(
    {
      problems: [],
      java: [],
      interviews: [],
      theory: [submitted as Progress],
      preferences: null,
    },
    defaults,
    date,
  );
  assert.ok(
    result.cards.some(
      (c) =>
        c.target === "concept/java:reference-copy" &&
        c.category === "practice" &&
        c.reason.includes("Transfer check"),
    ),
  );
  assert.equal(result.summary.independentChecks, 0);
});

// Private review fixture. Treat any scoring change as an edition change.
test("reviewed outcomes and causal mechanisms stay paired for all eight cases", () => {
  const cases: Record<PilotRef, number[][]> = {
    "java.alias@1": [
      [1, 2],
      [0, 1],
    ],
    "java.snapshot@1": [
      [2, 0],
      [1, 2],
    ],
    "java.publish@1": [
      [0, 1],
      [2, 0],
    ],
    "java.reserve@1": [
      [1, 2],
      [0, 1],
    ],
  };
  const current: Record<PilotRef, number[][]> = {
    "java.alias@1": [[1,1],[0,0]],
    "java.snapshot@1": [[2,0],[2,0]],
    "java.publish@1": [[0,1],[0,2]],
    "java.reserve@1": [[1,2],[2,1]],
  };
  for (const id of refs) {
    let record: Progress | null = null;
    for (const stage of ["initial", "delayed"] as const) {
      const index = stage === "initial" ? 0 : 1;
      const [prediction, mechanism] = current[id][index];
      const legacy = cases[id].map(([prediction,mechanism],i)=>({
        first:{...entry,prediction,mechanism},at:new Date(+date+i*delay).toISOString(),
      }));
      const old = caseFile(id,stage,{pilot:{initial:legacy[0],delayed:legacy[1]}} as Progress,+date+delay)?.review;
      assert.ok(old?.outcome && old.reason,id+" legacy "+stage);
      const input = write(record?.revision ?? null, stage, id);
      input.change.transfer!.first = { ...entry, prediction, mechanism };
      const now = new Date(+date + (stage === "initial" ? 0 : delay));
      record = applyProgress(id, record, input, now);
      const review = caseFile(id, stage, record, +now)?.review;
      assert.ok(review?.outcome && review.reason, id + " " + stage);
      const result = recommend(
        {
          problems: [],
          java: [],
          interviews: [],
          theory: [record!],
          preferences: null,
        },
        defaults,
        now,
      );
      assert.ok(!result.cards.some((c) => c.reason.includes("Transfer check")));
      assert.equal(result.summary.independentChecks, 0);
    }
  }
});
