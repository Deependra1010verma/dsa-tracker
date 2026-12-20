import assert from "node:assert/strict";
import test from "node:test";
import catalog from "../src/theory/curriculum-index.json";
import {
  pilotRoutes, productionRoutes,
  studioFor,
  studioRoutes,
} from "../src/api/theory/javaPilot";
import { nodes, edges } from "../src/api/knowledge/catalog";
import { stories } from "../src/theory/studio/stories";
import { flowChecks } from "../src/api/theory/flowFeedback";
import { simulate, excerpt, trials } from "../src/theory/studio/model";

const frontend = catalog.find((group) => group.area === "frontend")!.concepts;
test("the 24 frontend routes retain their protected editions and prerequisite graph", () => {
  assert.equal(frontend.length, 24);
  const ids = catalog
    .flatMap((group) => group.concepts.map((item) => item.id))
    .sort();
  assert.deepEqual(
    Object.values({ ...pilotRoutes, ...studioRoutes, ...productionRoutes })
      .map(([, id]) => id)
      .sort(),
    ids,
  );
  const questions = new Set<string>();
  for (const entry of frontend) {
    const ref = studioFor(entry.id)!;
    assert.equal(studioRoutes[ref][0], "frontend/" + entry.id + "/transfer");
    assert.ok(nodes.has(entry.id), entry.id);
    assert.equal(new Set(stories[ref].map((c) => c.name)).size, 5);
    for (const { prompt, hints } of Object.values(flowChecks[ref])) {
      questions.add(prompt.question);
      for (const options of [prompt.outcomes, prompt.mechanisms, hints])
        assert.equal(new Set(options).size, 3);
    }
  }
  assert.equal(questions.size, 48);
  assert.ok(
    edges.some(
      (edge) =>
        edge.from === "frontend:api-recovery" &&
        edge.to === "spring:idempotency",
    ),
  );
});

const expected: Record<string, string[]> = {
  forms: ["Submit once", "No request", "No request", "No request"],
  responsive: ["Overflow 160", "Fits", "Fits", "Fits"],
  focus: [
    "Focus trigger",
    "Application lost",
    "Focus list",
    "Application lost",
  ],
  closures: ["Logs A", "Logs B", "Logs A", "Logs A"],
  "event-loop": [
    "Promise reaction",
    "Promise reaction",
    "First timer",
    "First timer",
  ],
  promises: ["B completes", "B completes", "B stopped", "B completes"],
  narrowing: ["Result 3", "Result 21", "Result 3", "Reject payload"],
  unions: ["Show receipt", "Show receipt", "Retry branch", "Invalid access"],
  rendering: [
    "Four synchronous",
    "Layout may wait",
    "One synchronous",
    "Layout may wait",
  ],
  "http-cache": ["Reuse fresh", "Reuse fresh", "304 uses", "200 with"],
  storage: [
    "Draft available",
    "No draft",
    "Draft available",
    "Draft available",
  ],
  state: ["Count 1", "Count 1", "Count 2", "Count 3"],
  effects: ["Only B", "A and B", "Only A", "Only A"],
  keys: ["B inherits", "B retains", "B retains", "B retains"],
  architecture: ["Filter all", "Filter all", "Stale open", "Filter all"],
  races: ["Stale A", "B visible", "B visible", "B visible"],
  "next-rendering": [
    "Visible without",
    "Visible without",
    "Click handler",
    "Click handler",
  ],
  "next-cache": ["Price 10", "Price 12", "Price 12", "Price 12"],
  "next-routing": [
    "Toggle stays",
    "Toggle resets",
    "Toggle resets",
    "Toggle resets",
  ],
  performance: [
    "Input delay 0",
    "Input delay 5",
    "Input delay 75",
    "Input delay 85",
  ],
  security: ["Plain title", "Plain title", "Literal brackets", "Bold title"],
  testing: [
    "Receipt handling",
    "Phase unobserved",
    "Receipt handling",
    "Pending state",
  ],
  "api-recovery": [
    "Replay confirmed",
    "Compare stale",
    "Compare stale",
    "Compare stale",
  ],
  debugging: ["Stale client", "Need more", "Need more", "Need more"],
};

test("96 frontend experiment settings produce the expected observations", () => {
  assert.deepEqual(
    Object.keys(expected)
      .map((slug) => "frontend:" + slug)
      .sort(),
    frontend.map((row) => row.id).sort(),
  );
  for (const { id } of frontend) {
    const ref = studioFor(id)!;
    assert.match(trials[ref].boundary, /^Simulation/);
    const examples = new Set<string>();
    for (const [i, result] of expected[id.split(":")[1]].entries()) {
      const choice = [i >> 1, i % 2, 0];
      assert.ok(
        simulate(ref, choice).at(-1)?.startsWith(result),
        id + " " + choice,
      );
      examples.add(excerpt(ref, choice));
    }
    assert.equal(examples.size, 4, id);
  }
});
