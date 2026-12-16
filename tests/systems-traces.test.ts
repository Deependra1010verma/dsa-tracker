import assert from "node:assert/strict";
import test from "node:test";
import { studioRoutes, type StudioRef } from "../src/api/theory/javaPilot";
import { trials, simulate, excerpt } from "../src/theory/studio/model";
import { schedule, subnet } from "../src/theory/systems/models";
import { stories } from "../src/theory/studio/stories";
import { systemsConcepts } from "../src/theory/systems/content";

// Rows correspond to the first control, columns to the second. These expected
// boundaries are deliberately independent of the presentation code.
const outcomes = {
  forked: ["Next C", "Next B", "Next A", "Next A"],
  stacks: ["B sees 3", "B sees 0", "B sees 2", "B sees 2"],
  kernel: ["Wait", "EOF", "EAGAIN", "EOF"],
  quantum: ["Response 5", "Response 3", "Response 1", "Response 1"],
  resume: ["Switches 0", "Switches 0", "Switches 2", "Switches 2"],
  spaces: ["A reads 4", "A reads 4", "A reads 8", "A reads 4"],
  offset: [25, 25, 27, 27, 8, 8].map((n) => "Physical " + n),
  repair: ["Zero fill", "Denied", "Read storage", "Denied"],
  mapping: ["File ABC", "File ABC", "File XBC", "File AXC"],
  handles: [
    "Original reads B",
    "Original reads C",
    "Original reads A",
    "Original reads A",
  ],
  pathname: ["OLD", "OLD", "NEW", "Missing"],
  permit: ["Enter", "Enter", "Wait", "Enter"],
  predicate: ["B waits again", "B consumes", "Empty dequeue", "B consumes"],
  orderLocks: ["Deadlock", "Can progress", "Can progress", "Can progress"],
  framing: [2, 1, 2, 1].map((n) => "Emitted " + n),
  ready: ["Would block", "EOF", "X", "X"],
  reap: ["Reaped", "Zombie", "Live child", "Live child"],
  quota: [50, 0, 75, 50].map((n) => "Wait " + n),
  sample: [100, 100, 25, 12.5].map((n) => "Peak " + n + "%"),
  workers: [125, 45, 5, 5].map((n) => "B waits " + n + " ms"),
  envelope: ["A → B", "A → C", "R2 → B", "R2 → C"].map((s) => "Frame " + s),
  origin: ["tea", "coffee", "tea", "coffee"].map((s) => "Target /items?q=" + s),
  resolver: [3, 1, 0, 0].map((n) => "Questions " + n),
  negative: [
    "Use negative entry",
    "Query authority",
    "Query authority",
    "Query authority",
  ],
  route: ["C", "B", "B", "B", "A", "A"].map((s) => "Hop " + s),
  bits: ["Inside", "Outside", "Outside", "Outside", "Inside", "Outside"],
  neighbor: ["Peer MAC", "Peer MAC", "Gateway MAC", "Gateway MAC"],
  translate: [
    "To 10.0.0.7:5000",
    "To 10.0.0.7:5000",
    "To 10.0.0.8:5000",
    "No match",
  ],
  deliveryMode: ["First ABC", "First A", "First AB", "First A"],
  halfClose: [104, 101, 105, 102].map((n) => "ACK " + n),
  gap: [50, 200, 50, 200].map((n) => "New budget " + n),
  peer: ["Pass", "Reject", "Reject", "Reject"],
  session: ["200", "401", "401", "200", "401", "401"],
  validate: [
    "Local English",
    "304 plus stored body",
    "200 new English",
    "200 Hindi",
    "200 Hindi",
    "200 Hindi",
  ],
  multiplex: ["B waits", "B waits", "B may proceed", "B waits"],
  hop: [
    "Edge",
    "Edge",
    "Origin",
    "Origin",
    "Insufficient evidence",
    "Insufficient evidence",
  ],
  balanceLoad: ["A 8 · B 2", "A 10 · B 0", "A 5 · B 5", "A 10 · B 0"],
  events: ["Replay 41,42", "Resnapshot", "Replay 42", "Replay 42"],
  deadline: ["Reconcile", "Reconcile", "Eligible", "Too late"],
  boundaryTrace: [
    "Resolution",
    "Unknown stage",
    "Identity",
    "Unknown stage",
    "Response layer",
    "Unknown stage",
  ],
};

test("all forty systems routes preserve their concept and 174 simulation outcomes", () => {
  const actual: string[] = [];
  let count = 0;
  for (const [name, expected] of Object.entries(outcomes)) {
    const key = ("flow." + name + "@1") as StudioRef;
    const [path, concept] = studioRoutes[key];
    assert.equal(path, concept.split(":")[0] + "/" + concept + "/transfer");
    actual.push(concept);
    const labels = stories[key].map((cue) => cue.name);
    assert.equal(new Set(labels).size, 5, key);
    assert.ok(labels.every((label) => label.length <= 16), key);
    const {
      controls: [a, b],
      boundary,
    } = trials[key];
    assert.match(boundary, /^Simulation/);
    const codes = new Set<string>();
    const results = [];
    for (let x = 0; x < a.length - 1; x++)
      for (let y = 0; y < b.length - 1; y++) {
        const choices = [x, y, 0];
        codes.add(excerpt(key, choices));
        results.push(simulate(key, choices).at(-1));
        count++;
      }
    assert.deepEqual(results, expected, key);
    assert.equal(codes.size, expected.length, key);
  }
  assert.equal(count, 174);
  assert.deepEqual(actual.sort(), systemsConcepts.map((c) => c.id).sort());
});
test("response times agree with the original scheduler for both late arrivals", () => {
  for (const [x, policy] of (["fcfs", "rr"] as const).entries())
    for (const [y, arrival] of [1, 3].entries()) {
      const result = schedule(
        [
          { id: "A", arrival: 0, burst: 6 },
          { id: "B", arrival, burst: 1 },
        ],
        policy,
        2,
      );
      assert.equal(
        simulate("flow.quantum@1", [x, y]).at(-1),
        "Response " + result.metrics[1].response,
      );
    }
});
test("prefix containment, URL origin and cumulative ACK are separate from delivery limits", () => {
  for (const [y, prefix] of [26, 31].entries()) {
    for (const [x, address] of [127, 128, 78].entries()) {
      const inside =
        subnet("192.0.2." + address, prefix).network ===
        subnet("192.0.2.77", prefix).network;
      assert.equal(
        simulate("flow.bits@1", [x, y]).at(-1),
        inside ? "Inside" : "Outside",
      );
    }
    for (const x of [0, 1]) {
      const input = [x, y, 0];
      const url = new URL(excerpt("flow.origin@1", input));
      assert.equal(
        simulate("flow.origin@1", input)[0],
        url.origin === "https://menu.example"
          ? "Same origin"
          : "Different origin",
      );
      assert.equal(simulate("flow.gap@1", input)[0], x ? "ACK 301" : "ACK 101");
    }
  }
});
