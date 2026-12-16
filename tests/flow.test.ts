import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  studioRoutes,
  pilotRoutes,
  delay,
  type StudioRef,
} from "../src/api/theory/javaPilot";
import { caseFile } from "../src/api/theory/javaFeedback";
import { applyProgress } from "../src/api/theory/progress";
import {
  validWrite,
  validProgress,
  type Write,
  type Progress,
} from "../src/api/theory/contract";
import { indexEvidence } from "../src/api/knowledge/evidence";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { stories } from "../src/theory/studio/stories";
import { pairs } from "../src/theory/studio/pairs";
import { excerpt, simulate, trials } from "../src/theory/studio/model";
import { javaConcepts } from "../src/theory/java/pathContent";
import { systemsConcepts } from "../src/theory/systems/content";
import { databaseConcepts } from "../src/theory/database/content";

const ids = Object.keys(studioRoutes) as StudioRef[];
const time = new Date("2026-12-15T08:00:00Z");
const due = new Date(+time + delay);
const response = (
  prediction: number,
  mechanism: number,
  expected: string | null = null,
  assisted = false,
): Write => ({
  operation: randomUUID(),
  expected,
  change: {
    transfer: {
      stage: expected ? "delayed" : "initial",
      first: {
        prediction,
        mechanism,
        before: 2,
        assisted,
        explanation: "Synthetic explanation",
      },
    },
  },
});
const evidence = (row: Progress) => ({
  theory: [row],
  interviews: [],
  problems: [],
  preferences: null,
  java: [],
});
test("all eighty original identities retain guided coverage with additional trace routes", () => {
  const original = [...javaConcepts, ...databaseConcepts].map((c) => c.id);
  const current = [
    ...Object.keys(pairs).filter(
      (k) => !Object.values(studioRoutes).some(([, id]) => id === k),
    ),
    ...Object.values({ ...pilotRoutes, ...studioRoutes })
      .map(([, id]) => id)
      .filter((id) => !/^(os|net):/.test(id)),
  ];
  assert.equal(original.length, 80);
  assert.equal(new Set(current).size, 80);
  assert.deepEqual(current.sort(), original.sort());
  for (const p of Object.values(pairs)) {
    assert.equal(new Set(p).size, 6);
    assert.ok(p.every((v) => v.trim()));
  }
  assert.equal(new Set(Object.values(pairs).map((p) => p[0])).size, 68);
});
test("each of the original 80 objectives has its own protected edition even without the comparison fallback", () => {
  const inventory = [...javaConcepts, ...databaseConcepts]
    .map((c) => c.id)
    .sort();
  const protectedIds = Object.values({ ...pilotRoutes, ...studioRoutes })
    .map(([, id]) => id)
    .filter((id) => !/^(os|net):/.test(id))
    .sort();
  const allSystems = systemsConcepts.map((c) => c.id);
  assert.equal(allSystems.length, 40);
  const active = ids
    .map((id) => studioRoutes[id][1])
    .filter((id) => /^(os|net):/.test(id));
  assert.equal(active.length, 40);
  assert.equal(new Set(active).size, active.length);
  for (const id of active) assert.ok(allSystems.includes(id));
  assert.deepEqual(protectedIds, inventory);
  assert.deepEqual(Object.keys(stories).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(trials).sort(), [...ids].sort());
  for (const id of ids) assert.equal(stories[id].length, 5, id);
});
test("database and Hibernate choices change the displayed example and keep policy boundaries explicit", () => {
  const additions = ids.filter(
    (id) =>
      studioRoutes[id][1] in pairs &&
      /^(db|hibernate):/.test(studioRoutes[id][1]),
  );
  assert.equal(additions.length, 36);
  const current = additions.slice(additions.indexOf("flow.redo@1"));
  assert.equal(current.length, 24);
  let batchCount = 0;
  let count = 0;
  for (const id of additions) {
    const [a, b] = trials[id].controls;
    const seen = new Set<string>();
    for (let x = 0; x < a.length - 1; x++)
      for (let y = 0; y < b.length - 1; y++) {
        const code = excerpt(id, [x, y, 0]);
        assert.ok(!seen.has(code), id);
        seen.add(code);
        count++;
        if (current.includes(id)) batchCount++;
      }
  }
  assert.equal(count, 200);
  assert.equal(batchCount, 131);
  assert.equal(simulate("flow.receipt@1", [0, 1]).at(-1), "Historical only");
  assert.equal(simulate("flow.receipt@1", [1, 1]).at(-1), "Reject reuse");
  assert.equal(simulate("flow.standby@1", [0, 1]).at(-1), "Status pending");
  assert.equal(simulate("flow.standby@1", [0, 2]).at(-1), "Status paid");
  assert.equal(
    simulate("flow.workload@1", [0, 2])[1],
    "Extra logical entries 1500",
  );
  assert.match(trials["flow.layers@1"].boundary, /simulates/);
  assert.equal(simulate("flow.layers@1", [2, 1]).at(-1), "Status draft");
  assert.equal(simulate("flow.layers@1", [2, 0]).at(-1), "Status paid");
});
test("all 580 trace cues carry timed bilingual narration and code", () => {
  const cues = Object.values(stories).flat();
  assert.equal(cues.length, 580);
  for (const k of ["en", "hinglish"] as const) {
    assert.equal(new Set(cues.map((c) => c[k])).size, 580);
    for (const cue of cues)
      assert.ok(cue.code && cue.seconds >= cue[k].split(" ").length / 2 + 2);
  }
});
test("guided models enumerate every visible combination with no empty result", () => {
  let count = 0;
  for (const id of ids) {
    const [a, b, c] = trials[id].controls;
    for (let x = 0; x < a.length - 1; x++)
      for (let y = 0; y < b.length - 1; y++)
        for (let z = 0; z < (c?.length ?? 2) - 1; z++) {
          const code = excerpt(id, [x, y, z]);
          assert.doesNotMatch(code, /undefined|NaN|−/);
          const result = simulate(id, [x, y, z]);
          count++;
          assert.ok(result.length >= 2);
          assert.doesNotMatch(result.join(" "), /undefined|NaN/);
        }
  }
  assert.equal(
    count,
    8 +
      16 +
      6 +
      18 +
      15 +
      12 +
      8 +
      4 +
      43 +
      52 +
      37 +
      32 +
      42 +
      30 +
      39 +
      40 +
      25 +
      24 +
      38 +
      4 +
      30 +
      28 +
      24 +
      32 +
      32 +
      28,
  );
});
test("checkout, ordered short circuit, abrupt assignment and rejected payment match JVM fixtures", () => {
  assert.equal(
    simulate("flow.optional@1", [0, 0, 1]).at(-1),
    "Exception before billing",
  );
  assert.deepEqual(simulate("flow.optional@1", [0, 1, 1]).slice(-2), [
    "0 pricing calls",
    "Bill 80",
  ]);
  assert.deepEqual(simulate("flow.streams@1", [0, 0, 0]), [
    "2 rejected",
    "7 qualifies",
    "First = 7",
  ]);
  assert.equal(simulate("flow.streams@1", [0, 1, 0]).at(-1), "Empty result");
  assert.equal(simulate("flow.creation@1", [2, 0]).at(-1), "p stays Parcel(6)");
  assert.deepEqual(simulate("flow.balance@1", [0, 0, 0]), [
    "3 → paid · balance 2",
    "3 → rejected · balance 2",
  ]);
  assert.match(
    simulate("flow.balance@1", [1, 1, 0])[0],
    /invalid write · balance -3/,
  );
});
test("SQL three-valued results, grouping, session identity and visibility match database fixtures", () => {
  for (const [i, set] of ["B", "B, C", "A", "none", "C"].entries())
    assert.equal(simulate("flow.nulls@1", [i, 0]).at(-1), "Kept " + set);
  for (const [i, set] of ["A", "none", "none", "none"].entries())
    assert.equal(simulate("flow.groups@1", [i, 0]).at(-1), "Kept " + set);
  assert.equal(simulate("flow.groups@1", [3, 2])[0], "A · no group");
  assert.deepEqual(simulate("flow.context@1", [0, 0, 1]), [
    "a → P",
    "b → P",
    "c → Q",
    "2 SELECTs",
    "c is distinct",
  ]);
  assert.equal(simulate("flow.context@1", [0, 1, 0]).at(-1), "a == c");
  assert.equal(simulate("flow.flush@1", [0, 0]).at(-1), "Fresh read draft");
  assert.equal(simulate("flow.flush@1", [1, 1]).at(-1), "Fresh read packed");
});
// Independent oracles from the worked examples and author fixtures. No bank key import.
const answers: Record<StudioRef, number[][]> = {
  "flow.multiplex@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.hop@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.balanceLoad@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.events@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.deadline@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.boundaryTrace@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.translate@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.deliveryMode@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.halfClose@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.gap@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.peer@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.session@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.validate@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.envelope@1": [
    [0, 1],
    [1, 2],
  ],
  "flow.origin@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.resolver@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.negative@1": [
    [1, 2],
    [0, 1],
  ],
  "flow.route@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.bits@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.neighbor@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.framing@1": [
    [1, 0],
    [0, 2],
  ],
  "flow.ready@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.reap@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.quota@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.sample@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.workers@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.repair@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.mapping@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.handles@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.pathname@1": [
    [0, 0],
    [1, 2],
  ],
  "flow.permit@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.predicate@1": [
    [0, 1],
    [2, 1],
  ],
  "flow.orderLocks@1": [
    [1, 1],
    [0, 0],
  ],
  "flow.forked@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.stacks@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.kernel@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.quantum@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.resume@1": [
    [1, 2],
    [0, 1],
  ],
  "flow.spaces@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.offset@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.defense@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.lazy@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.fanout@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.parentPage@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.tuples@1": [
    [1, 0],
    [2, 0],
  ],
  "flow.stale@1": [
    [0, 1],
    [1, 0],
  ],
  "flow.chunks@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.layers@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.generated@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.detached@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.reversal@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.owning@1": [
    [1, 0],
    [0, 1],
  ],
  "flow.orphan@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.paging@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.restore@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.standby@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.receipt@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.redo@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.scan@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.seek@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.interval@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.prefix@1": [
    [0, 1],
    [1, 0],
  ],
  "flow.loops@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.workload@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.frames@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.facts@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.atomic@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.claim@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.snapshotRead@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.cycle@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.versions@1": [
    [0, 1],
    [1, 2],
  ],
  "flow.members@1": [
    [1, 2],
    [0, 1],
  ],
  "flow.guard@1": [
    [2, 0],
    [1, 2],
  ],
  "flow.outer@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.anti@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.reporting@1": [
    [0, 1],
    [1, 0],
  ],
  "flow.lifecycle@1": [
    [1, 1],
    [0, 2],
  ],
  "flow.states@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.variants@1": [
    [0, 1],
    [2, 2],
  ],
  "flow.identity@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.ports@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.metrics@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.duplicates@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.instances@1": [
    [0, 1],
    [2, 0],
  ],
  "flow.promise@1": [
    [1, 2],
    [2, 0],
  ],
  "flow.decorate@1": [
    [0, 1],
    [1, 2],
  ],
  "flow.subtype@1": [
    [2, 0],
    [0, 1],
  ],
  "flow.dispatch@1": [
    [1, 2],
    [0, 0],
  ],
  "flow.capture@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.collect@1": [
    [0, 2],
    [1, 1],
  ],
  "flow.init@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.roots@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.future@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.cancel@1": [
    [0, 0],
    [2, 1],
  ],
  "flow.cleanup@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.bounds@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.containers@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.keys@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.ordering@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.sharing@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.cursor@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.copies@1": [
    [1, 0],
    [2, 2],
  ],
  "flow.block@1": [
    [0, 1],
    [1, 2],
  ],
  "flow.calls@1": [
    [2, 1],
    [0, 0],
  ],
  "flow.unbox@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.text@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.publishText@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.causes@1": [
    [2, 0],
    [1, 1],
  ],
  "flow.optional@1": [
    [1, 0],
    [2, 2],
  ],
  "flow.streams@1": [
    [0, 1],
    [2, 2],
  ],
  "flow.creation@1": [
    [1, 0],
    [2, 1],
  ],
  "flow.balance@1": [
    [0, 2],
    [1, 0],
  ],
  "flow.nulls@1": [
    [2, 1],
    [0, 2],
  ],
  "flow.groups@1": [
    [1, 1],
    [2, 0],
  ],
  "flow.context@1": [
    [0, 1],
    [2, 2],
  ],
  "flow.flush@1": [
    [1, 0],
    [0, 1],
  ],
};
for (const ref of ids)
  test(
    ref +
      " · independent outcome and mechanism, timing, replay, evidence and revision",
    () => {
      const [path, concept] = studioRoutes[ref];
      const first = caseFile(ref, "initial", null, +time)!;
      assert.deepEqual(Object.keys(first).sort(), ["prompt", "revision"]);
      assert.equal(caseFile(ref, "delayed", null, +due), undefined);
      const input = response(...(answers[ref][0] as [number, number]));
      const row = applyProgress(ref, null, input, time)!;
      assert.ok(validProgress(row));
      assert.deepEqual(applyProgress(ref, row, input, due), row);
      assert.equal(applyProgress(ref, row, response(0, 0), time), null);
      assert.equal(caseFile(ref, "delayed", row, +due - 1), undefined);
      assert.equal(
        applyProgress(
          ref,
          row,
          response(0, 0, row.revision),
          new Date(+due - 1),
        ),
        null,
      );
      const later = caseFile(ref, "delayed", row, +due)!;
      assert.notEqual(later.prompt.question, first.prompt.question);
      assert.equal(later.review, undefined);
      for (const stage of ["initial", "delayed"] as const) {
        const [p, m] = answers[ref][stage === "initial" ? 0 : 1];
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 3; b++) {
            const result =
              stage === "initial"
                ? applyProgress(ref, null, response(a, b), time)
                : applyProgress(ref, row, response(a, b, row.revision), due);
            const review = caseFile(ref, stage, result, +due)?.review;
            assert.ok(review?.detail && review.revisit);
            assert.equal(review.outcome, p === a);
            assert.equal(review.reason, m === b);
          }
      }
      const ledger = indexEvidence(evidence(row), due).get(concept)!;
      assert.equal(ledger.events[0].kind, "Independent match");
      assert.deepEqual(ledger.reminders[0].open, {
        kind: "theory",
        hash: "#theory/" + path,
      });
      assert.ok(
        recommend(evidence(row), defaults, due).cards.some(
          (c) => c.target === "concept/" + concept && c.category === "due",
        ),
      );
      const assisted = applyProgress(
        ref,
        null,
        response(0, 0, null, true),
        time,
      )!;
      assert.equal(
        indexEvidence(evidence(assisted), time).get(concept)!.events[0].kind,
        "Assisted",
      );
      const [a, b] = answers[ref][1];
      const second = applyProgress(
        ref,
        row,
        response(a, b, row.revision),
        due,
      )!;
      assert.deepEqual(second.pilot?.initial, row.pilot?.initial);
      assert.ok(validProgress(second));
      const finished = indexEvidence(evidence(second), due).get(concept)!;
      assert.equal(finished.reminders.length, 0);
      assert.ok(finished.events.some((e) => e.kind === "Delayed match"));
    },
  );
test("v5 preserves trace identities and requires both markers, bounded response, and genuine delay", () => {
  const theory = ids.map((id) => {
    const op = response(0, 1);
    op.change.transfer!.first!.explanation = "界".repeat(1601);
    assert.equal(validWrite(id, op), false);
    op.change.transfer!.first!.explanation = "界".repeat(1600);
    const row = applyProgress(id, null, op, time)!;
    assert.equal(
      validProgress({
        ...row,
        pilot: { ...row.pilot, delayed: row.pilot?.initial },
      }),
      false,
    );
    return applyProgress(id, row, response(1, 2, row.revision), due)!;
  });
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
    theory,
  };
  const file = makeBackup(rows, "memory");
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  for (const marker of ["theory-flow-v1", "java-transfer-v1"]) {
    assert.ok(file.features?.includes(marker));
    assert.throws(() =>
      decodeBackup(
        { ...file, features: file.features?.filter((m) => m !== marker) },
        "memory",
      ),
    );
  }
});
