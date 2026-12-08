import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { graphAt, retainingPaths, sceneAt } from "../src/theory/jvm/graph";
import {
  heapFrames,
  jvmRef,
  networkRef,
  validProgress,
  validWrite,
  type Progress,
  type Change,
  type EpisodeRef,
} from "../src/api/theory/contract";
import { applyProgress } from "../src/api/theory/progress";
import { jvmFeedback } from "../src/api/theory/jvmFeedback";
import { recommendTheory } from "../src/api/theory/recommend";
import {
  visualEdition,
  jvmVisualEdition,
  type Activity,
} from "../src/api/theory/visualRecall";

const start = Date.parse("2026-01-01T00:00:00Z");
function change(
  ref: EpisodeRef,
  prev: Progress | null,
  change: Change,
  day = 0,
) {
  const write = {
    expected: prev?.revision ?? null,
    operation: randomUUID(),
    change,
  };
  assert.ok(validWrite(ref, write));
  const result = applyProgress(
    ref,
    prev,
    write,
    new Date(start + day * 86400000),
  )!;
  assert.ok(validProgress(result));
  return result;
}
for (const scenario of ["pinned", "local"] as const)
  test(
    "reachable identities, paths, reverse replay and scripts · " + scenario,
    () => {
      const sizes = heapFrames.map(
        (frame) => Object.keys(retainingPaths(graphAt(frame, scenario))).length,
      );
      assert.deepEqual(sizes, [
        0,
        1,
        1,
        2,
        2,
        2,
        scenario === "pinned" ? 2 : 0,
        0,
      ]);
      const alias = graphAt("alias", scenario);
      assert.equal(alias.roots.alias, alias.roots.request);
      const release = graphAt("release", scenario);
      assert.deepEqual(retainingPaths(release, ["request"]), {});
      assert.deepEqual(retainingPaths(release, ["alias"]).buffer, [
        "alias",
        "job",
        "buffer",
      ]);
      const post = graphAt("return", scenario);
      assert.deepEqual(
        retainingPaths(post, ["latest"]).buffer,
        scenario === "pinned" ? ["latest", "job", "buffer"] : undefined,
      );
      const isolated = graphAt("evict", scenario);
      assert.deepEqual(isolated.edges, { job: ["buffer"], buffer: ["job"] });
      assert.deepEqual(retainingPaths(isolated), {});
      assert.deepEqual(
        [...heapFrames]
          .reverse()
          .map((f) => graphAt(f, scenario))
          .reverse(),
        heapFrames.map((f) => graphAt(f, scenario)),
      );
      for (const f of heapFrames) {
        const scene = sceneAt(f, scenario);
        assert.ok(
          scene.caption && scene.hi && scene.caption !== scene.hi && scene.code,
        );
      }
    },
  );
test("JVM assessment cannot import another edition, self-award grades, or schedule networking follow-ups", () => {
  const act = {
    edition: jvmVisualEdition,
    task: "diagram",
    action: "submit",
    answers: ["1", "latest", "yes", "no"],
  } as const;
  const write = (visual: unknown) => ({
    expected: null,
    operation: randomUUID(),
    change: { visual },
  });
  assert.ok(validWrite(jvmRef, write(act)));
  for (const invalid of [
    { ...act, edition: visualEdition },
    { ...act, matches: [true] },
    { ...act, action: "schedule", task: "delayed" },
    { ...act, task: "delayed" },
  ])
    assert.equal(validWrite(jvmRef, write(invalid)), false);
  assert.equal(validWrite(networkRef, write(act)), false);
  assert.deepEqual(jvmFeedback("transfer"), {});
  let row = change(jvmRef, null, {
    visual: { edition: jvmVisualEdition, task: "diagram", action: "hint" },
  });
  assert.deepEqual(
    Object.keys(jvmFeedback("diagram", row.visual?.attempts.diagram)),
    ["hint"],
  );
  row = change(jvmRef, row, {
    visual: {
      edition: jvmVisualEdition,
      task: "diagram",
      action: "submit",
      answers: ["2", "latest", "no", "no"],
    },
  });
  assert.deepEqual(
    jvmFeedback("diagram", row.visual?.attempts.diagram).matches,
    [false, true, false, true],
  );
  assert.equal(
    validProgress({
      ...row,
      visual: { ...row.visual, edition: visualEdition },
    }),
    false,
  );
});
test("recommendations distinguish a bookmark, a draft, missing evidence and an explicit reveal", () => {
  assert.match(recommendTheory([], start).reason, /no saved JVM/);
  let r = change(jvmRef, null, {
    position: { scene: "trace", scenario: "pinned", frame: "alias" },
  });
  assert.match(recommendTheory([r], start).reason, /bookmark/);
  r = change(jvmRef, r, {
    visual: { edition: jvmVisualEdition, task: "diagram", action: "choices" },
  });
  assert.match(recommendTheory([r], start).reason, /unfinished.*supplied/);
  r = change(jvmRef, r, {
    visual: { edition: jvmVisualEdition, task: "diagram", action: "reveal" },
  });
  r = change(jvmRef, r, {
    position: { scene: "trace", scenario: "pinned", frame: "evict" },
    finish: true,
  });
  assert.match(recommendTheory([r], start).reason, /opened before submission/);
});
test("optional due recall and newer contradictory diagram evidence supersede an earlier missed position", () => {
  const submit = (task: Activity, answers: string[]) => ({
    visual: {
      edition: visualEdition,
      task,
      action: "submit" as const,
      answers,
    },
  });
  let row = change(
    networkRef,
    null,
    submit("diagram", ["DNS", "TLS", "TCP", "HTTP"]),
  );
  assert.equal(recommendTheory([row], start).title, "Revisit TCP transport");
  row = change(networkRef, row, {
    visual: { edition: visualEdition, task: "delayed", action: "schedule" },
  });
  assert.equal(recommendTheory([row], start + 3 * 86400000).task, "delayed");
  const earlier = row.visual!.attempts.diagram;
  row = change(
    networkRef,
    row,
    submit("delayed", ["DNS", "TCP", "TLS", "HTTP"]),
    3,
  );
  assert.match(
    recommendTheory([row], start + 4 * 86400000).reason,
    /delayed recall.*without in-task help/,
  );
  assert.deepEqual(row.visual!.attempts.diagram, earlier);
  const state = structuredClone(row);
  recommendTheory([row], start);
  assert.deepEqual(row, state);
});
test("assistance, self-review and independent responses remain distinguishable; ties are stable", () => {
  const submit = {
    edition: jvmVisualEdition,
    task: "diagram",
    action: "submit",
    answers: ["1", "latest", "yes", "no"],
  } as const;
  let r = change(jvmRef, null, {
    visual: { edition: jvmVisualEdition, task: "diagram", action: "hint" },
  });
  r = change(jvmRef, r, {
    visual: { ...submit, answers: [...submit.answers] },
  });
  assert.match(recommendTheory([r], start).reason, /matched.*with a hint/);
  const written = change(jvmRef, null, {
    visual: {
      edition: jvmVisualEdition,
      task: "interview",
      action: "submit",
      answers: ["My explanation"],
    },
  });
  assert.match(recommendTheory([written], start).reason, /learner-reported/);
  assert.equal(
    jvmFeedback("interview", written.visual?.attempts.interview).matches,
    undefined,
  );
  const other = change(networkRef, null, {
    visual: {
      edition: visualEdition,
      task: "diagram",
      action: "draft",
      answers: ["DNS", "", "", ""],
    },
  });
  const draft = change(jvmRef, null, {
    visual: {
      edition: jvmVisualEdition,
      task: "diagram",
      action: "draft",
      answers: ["1", "", "", ""],
    },
  });
  assert.deepEqual(
    recommendTheory([draft, other], start),
    recommendTheory([other, draft], start),
  );
});

test("pre-4G operation fingerprints replay exactly, new writes tolerate key order, different data conflicts", async () => {
  const { createHash } = await import("node:crypto");
  const { withTheoryMaps } = await import("../src/api/theory/progress");
  const first = {
    expected: null,
    operation: randomUUID(),
    change: { position: null },
  };
  const date = new Date(start);
  const current = applyProgress(networkRef, null, first, date)!;
  const old = {
    ...current,
    fingerprint: createHash("sha256")
      .update(JSON.stringify(first))
      .digest("hex"),
  };
  assert.deepEqual(applyProgress(networkRef, old, first, date), old);
  assert.deepEqual(
    applyProgress(
      networkRef,
      current,
      { change: first.change, operation: first.operation, expected: null },
      date,
    ),
    current,
  );
  assert.equal(
    applyProgress(
      networkRef,
      current,
      { ...first, change: { revealRecall: true } },
      date,
    ),
    null,
  );
  const { predictions, recall, ...omitted } = old;
  assert.deepEqual(withTheoryMaps(omitted), {
    ...omitted,
    predictions,
    recall,
  });
});
