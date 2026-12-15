import test from "node:test";
import assert from "node:assert/strict";
import { journalFixture } from "./fixtures/growth";
import { cases } from "../src/api/career/defenses";
import { defenseView } from "../src/api/career/defense";
import { replay } from "../src/api/career/domain";
import { nodes } from "../src/api/knowledge/catalog";
import { indexEvidence } from "../src/api/knowledge/evidence";
import { defaults } from "../src/api/tutor/contract";
import { recommend } from "../src/api/tutor/engine";
import { makeBackup, decodeBackup } from "../src/api/backup";

const expected: Record<string, [number, RegExp[], RegExp[]]> = {
  "java:atomicity": [
    1,
    [/last-caller/, /AtomicInteger/, /second JVM/],
    [/9,A/, /both sets store 8/, /database sequence/],
  ],
  "db:conditional-update": [
    2,
    [/two legs/, /replenished/, /CHECK/],
    [/Roll back/, /unique request key/, /constraint passes/],
  ],
  "net:timeouts": [
    0,
    [/TCP/, /lagging/, /30 hours/],
    [/peer stack/, /writer/, /expired/],
  ],
  "dsa:paths": [1, [/−3/, /zero|0/, /T→B/], [/−1/, /front/, /cycle/]],
  "hld:queues": [
    2,
    [/email/, /projection/, /duplicate/],
    [/outbox/, /atomically/, /single balance change/],
  ],
  "project:incident": [
    1,
    [/CI/, /green/, /test expectation/],
    [/runtime/, /signature/, /old and corrected/],
  ],
  "behavior:conflict": [
    0,
    [/staging/, /unaccounted/, /cannot migrate/],
    [/mixed-version/, /coverage gap/, /extension/],
  ],
};
const now = new Date("2026-12-14T00:06:00.000Z");
const start = (key: string, guided = false) => ({
  op: "start",
  edition: 1,
  key,
  minutes: 5,
  guided,
});
const first = (round: string, choice: number) => ({
  op: "submit",
  round,
  step: "first",
  choice,
  help: false,
  base: "",
  confidence: "Certain",
  text: "PRIVATE reasoning",
});
const follow = (round: string) => ({
  ...first(round, -1),
  step: "follow",
  text: "PRIVATE second",
});
const op = (round: string, step: string, name: string) => ({
  round,
  op: name,
  step,
  base: "",
});
function trial(key = "java:atomicity", guided = false) {
  const f = journalFixture(),
    round = f.add("defense", start(key, guided));
  const add = (data: Record<string, unknown>) => f.add("defense", data);
  const r = () => replay(f.j).rounds.at(-1)!;
  const view = () => defenseView(r());
  const input = () => ({
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
    career: replay(f.j),
  });
  const ledger = () => indexEvidence(input(), now, "UTC").get(key);
  const reject = (
    data: Record<string, unknown>,
    late = false,
    action = "defense",
  ) => {
    f.add(action, data);
    if (late) f.j.events.at(-1)!.at = "2026-12-14T00:05:00.000Z";
    assert.throws(r);
    f.j.events.pop();
  };
  return { ...f, round, write: add, r, view, input, ledger, reject };
}

test("seven canonical cases with different changed constraints and no discovery of references from setup", () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(expected).sort());
  assert.equal(
    new Set(Object.values(cases).flatMap((c) => c.branches.map((b) => b[2])))
      .size,
    21,
  );
  for (const key in expected) assert.ok(nodes.has(key), key);
});
for (const [key, [miss, prompts, answers]] of Object.entries(expected)) {
  test(
    key +
      " · all three independent branches, alternatives, private feedback and confidence",
    () => {
      for (let i = 0; i < 3; i++) {
        const { round, write, r, view, ledger, reject } = trial(key);
        assert.deepEqual(Object.keys(view()).sort(), [
          "area",
          "choices",
          "stem",
        ]);
        write(first(round, i));
        const original = r().answers[key];
        assert.equal(original.assisted || original.exposed, false);
        assert.match(view().prompt!, prompts[i]);
        assert.ok(
          !view().alternatives &&
            !view().comparison &&
            !view().debrief &&
            !ledger(),
        );
        reject(first(round, miss));
        write({ ...follow(round), confidence: "Uncertain" });
        reject(follow(round));
        assert.ok(!view().comparison && !ledger());
        write(op(round, "done", "finish"));
        assert.deepEqual(r().answers[key], original);
        assert.equal(r().defense?.follow?.confidence, "Uncertain");
        assert.match(view().comparison!, answers[i]);
        assert.equal(view().alternatives!.length, 3);
        const discussion = /^(project|behavior)/.test(key);
        assert.equal(view().debrief?.discussion, discussion);
        assert.equal(view().debrief?.risk, i === miss);
        assert.equal(
          ledger()!.events.filter((e) => e.kind === "Mismatch").length,
          !discussion && i === miss ? 1 : 0,
        );
        assert.ok(
          ledger()!.events.every(
            (e) =>
              e.scope === "decision/v1/" + key &&
              e.kind !== "Independent match",
          ),
        );
        assert.ok(!JSON.stringify(ledger()).includes("PRIVATE"));
        assert.equal(ledger()!.reminders[0].id, "defense/" + round);
        assert.match(view().debrief!.repair, /\w/);
      }
    },
  );
  test(
    key + " · deadlines, exposure, help and retakes for each decision",
    () => {
      for (let i = 0; i < 3; i++) {
        const { round, write, reject, view, r, ledger } = trial(key);
        for (const step of ["first", "follow"]) {
          const data = step === "first" ? first(round, i) : follow(round);
          for (const item of [
            data,
            { ...data, op: "draft" },
            op(round, step, "hint"),
            op(round, step, "reveal"),
          ])
            reject(item, true);
          write(op(round, step, "hint"));
          assert.ok(step === "first" ? view().hint : view().followHint);
          assert.ok(!view().comparison);
          write(op(round, step, "reveal"));
          if (step === "first")
            assert.ok(view().alternatives && !view().prompt);
          else assert.match(view().comparison!, answers[i]);
          write(data);
        }
        write(op(round, "done", "finish"));
        assert.ok(ledger()!.events.every((e) => e.kind === "Assisted"));
        const id = write(start(key));
        write(first(id, i));
        assert.equal(r().answers[key].exposed, true);
      }
    },
  );
}
test("server draft version, late closure, isolated round transitions and forged outcomes", () => {
  const { round, write, reject, r, j, view } = trial();
  for (const data of [
    { ...start("__proto__") },
    { ...start("java:atomicity"), edition: 2 },
    { ...first(round, 2), assisted: false },
    first(round, 3),
    follow(round),
    { ...first(round, 1), text: " " },
  ])
    reject(data);
  reject({ round }, false, "finish");
  const base = write({ ...first(round, 0), op: "draft" });
  reject(first(round, 1));
  reject(op(round, "first", "finish"));
  write({ ...op(round, "first", "finish"), base });
  j.events.at(-1)!.at = now.toISOString();
  assert.ok(view().alternatives && !view().debrief && r().defense?.draft?.text);
  assert.deepEqual(r().answers, {});
});
test("help after a locked answer and guidance never award independent credit. Tutor return retires only with a reflection", () => {
  for (const guided of [true, false]) {
    const { round, write, r, input, ledger, reject } = trial(
      "java:atomicity",
      guided,
    );
    write(first(round, 1));
    write(op(round, "follow", "hint"));
    write(follow(round));
    write(op(round, "done", "finish"));
    assert.equal(r().answers["java:atomicity"].assisted, guided);
    assert.equal(r().defense!.follow!.assisted, true);
    const cards = () =>
      recommend(
        input(),
        { ...defaults, minutes: 5, context: "revision" },
        now,
        "UTC",
      ).cards.filter((c) => c.key === "defense/" + round);
    assert.equal(cards().length, 1);
    assert.deepEqual(cards()[0].destination, {
      kind: "question",
      question: "java:atomicity",
      round,
    });
    assert.equal(cards()[0].minutes, 5);
    const reflection = { op: "repair", round, text: "PRIVATE retry" };
    write(reflection);
    reject(reflection);
    assert.equal(cards().length, 0);
    assert.equal(ledger()!.reminders.length, 0);
    assert.ok(ledger()!.events.some((e) => e.kind === "Revision"));
  }
});
test("mixed history replays through v5, rejects omitted and unearned feature markers", () => {
  const f = journalFixture();
  f.mix();
  const old = makeBackup(f.rows, "mongo");
  const feature = "interview-decisions-v1";
  assert.throws(() =>
    decodeBackup({ ...old, features: [...old.features!, feature] }, "mongo"),
  );
  for (const key in cases) {
    const round = f.add("defense", start(key));
    f.add("defense", first(round, 0));
    f.add("defense", { ...follow(round), op: "draft" });
  }
  const saved = makeBackup(f.rows, "mongo");
  assert.ok(saved.features!.includes(feature));
  assert.deepEqual(decodeBackup(saved, "mongo").career, [f.j]);
  assert.throws(() =>
    decodeBackup(
      { ...saved, features: saved.features!.filter((x) => x !== feature) },
      "mongo",
    ),
  );
});

test("A concurrent reveal taints the still-open follow-up only. A different written edition keeps its own exposure", () => {
  const key = "java:atomicity";
  const { round, write, r, j, add } = trial(key);
  write(first(round, 0));
  const original = structuredClone(r().answers[key]);
  const another = write(start(key));
  write(op(another, "first", "reveal"));
  write(follow(round));
  const earlier = replay(j).rounds[0];
  assert.deepEqual(earlier.answers[key], original);
  assert.equal(earlier.defense!.follow!.exposed, true);
  assert.equal(original.exposed, false);
  const legacy = add("round", {
    project: "",
    config: {
      Name: "",
      Subjects: "java",
      Level: "Any",
      "Experience lens": "Working engineer",
      Minutes: "0",
      Questions: "1",
      Mode: "Question practice",
      Guidance: "Independent",
    },
  });
  j.events.at(-1)!.selected = [key];
  j.events.at(-1)!.rubricEdition = 2;
  add("answer", {
    round: legacy,
    key,
    text: "A separate public exercise",
    confidence: "Unrated",
  });
  assert.equal(r().answers[key].exposed, false);
  assert.equal(r().defense, undefined);
});
test("A valid alternative and a complete unaided defense introduce no artificial due work. Disclosed help and skipped responses have precise reasons", () => {
  for (const help of [false, true]) {
    const { round, write, view, ledger } = trial("dsa:paths");
    write({ ...first(round, 2), help });
    write(follow(round));
    write(op(round, "done", "finish"));
    assert.equal(ledger()!.reminders.length, Number(help));
    assert.equal(
      view().debrief!.reasons,
      help ? "You used guidance or help." : "",
    );
    assert.equal(
      ledger()!.events.filter((e) => e.kind === "Assisted").length,
      help ? 2 : 0,
    );
  }
  const { round, write, view } = trial("project:incident");
  write(first(round, 2));
  write(op(round, "follow", "finish"));
  assert.equal(view().debrief!.reasons, "You skipped the changed constraint.");
});
