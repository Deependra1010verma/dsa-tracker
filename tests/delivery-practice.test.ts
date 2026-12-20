import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { delivery } from "../src/api/learning/delivery";
import { deliveryModes, deliveryInputs } from "../src/api/learning/deliveryModes";
import { encodeSimulation, decodeSimulation } from "../src/api/learning/simulation";
import { deliveryTrace } from "../src/theory/devops/frames";
import { sqlCard } from "../src/api/theory/sqlFeedback";
import { changeHub } from "../src/api/learning/hubStore";
import { completeBoard } from "../src/api/learning/board";
import { journey } from "../src/api/learning/catalog";
import { positionFor } from "../src/api/learning/position";
import { stepLink } from "../src/theory/courseModel";

test("Delivery stages, scheduling boundaries, cost and failure isolation", () => {
  const trace = (name: string, s: number, input = "") => deliveryTrace("devops:" + name, s, input);
  assert.equal(trace("ci", 2).steps.at(-1)?.[1], "skipped");
  assert.equal(trace("image-security", 3).steps.filter((x) => x[1] === "Rebuild").length, 2);
  assert.equal(trace("containers", 1).expected, "Stored but unreachable");
  assert.equal(trace("containers", 2).expected, "Marker lost");
  assert.equal(trace("orchestration", 1, "1").expected, "None");
  assert.equal(trace("orchestration", 2, "2").expected, "All");
  assert.equal(trace("probes", 0).expected, "Readiness recovers");
  assert.equal(trace("probes", 1).expected, "Container restarts");
  assert.equal(trace("compute", 2, "4").steps.at(-1)?.[1], "6 replicas");
  assert.equal(trace("compute", 3, "9").expected, "Hold");
  assert.equal(trace("release", 2).expected, "Stop at 25%");
  assert.equal(trace("release", 3).expected, "Rollback unsafe");
  assert.equal(trace("networking", 2).steps.at(-1)?.[1], "Not reached");
  assert.equal(trace("cost", 0, "7").steps.at(-1)?.[1], "12720 credits");
});
test("All delivery cursors round-trip inputs and reject invalid frames and predictions", () => {
  for (const [key, modes] of Object.entries(deliveryModes)) {
    for (const i of modes.keys()) {
      for (const input of deliveryInputs[key] ? ["1", "9"] : [""]) {
        const { steps, choices } = deliveryTrace(key, i, input);
        for (const index of steps.keys()) {
          const encoded = encodeSimulation(input, i, index, choices.length);
          assert.deepEqual(decodeSimulation(key, encoded), {
            input,
            scenario: i,
            index,
            prediction: choices.length,
          });
        }
        assert.equal(decodeSimulation(key, encodeSimulation(input, i, steps.length)), undefined);
        assert.equal(
          decodeSimulation(key, encodeSimulation(input, i, 0, choices.length + 1)),
          undefined,
        );
        assert.equal(decodeSimulation(key, encodeSimulation("0", i, 0)), undefined);
      }
    }
  }
});
test("Written comparisons are scoped separately and fresh checks retain canonical routes", () => {
  for (const task of delivery) {
    const id = task.id + "/write";
    const row = changeHub(null, {
      action: "sql",
      id,
      operation: randomUUID(),
      answer: "Check rejection and repeat with a healthy input.",
    })!;
    assert.ok(!sqlCard(id, null)?.reference);
    assert.ok(sqlCard(id, row)?.reference);
    assert.ok(!sqlCard(task.id + "/debug", row)?.reference);
    const topic = journey.topics.get(task.topic)!;
    for (const step of topic.steps.filter(
      (s) => s.id === "repair" || s.id.startsWith("ops-") || s.id === "simulate",
    ))
      assert.ok(positionFor({ hash: stepLink(topic, step) }));
  }
});
test("HLD versions accept legacy diagrams and bounded settings, reject invalid state", () => {
  const b = {
    nodes: [
      [1, "Service", "API"],
      [2, "Database", "DB"],
    ],
    edges: [[1, 2, "read"]],
    notes: "Compare the stale read",
    step: 0,
  };
  assert.ok(completeBoard(JSON.stringify(b)));
  const check = (settings: unknown) => completeBoard(JSON.stringify({ ...b, settings }));
  assert.ok(check({ scenario: ["queue", "520", "6"], values: Array(11).fill("1") }));
  assert.ok(!check({ scenario: ["missing", "3", "5"] }));
  assert.ok(!check({ values: ["100"] }));
  assert.ok(!check({ values: Array(11).fill("Infinity") }));
});
