// Separate oracles for the fictional desk. No external services or wall clock.
import assert from "node:assert/strict";
import test from "node:test";
import { production } from "../src/api/engineering/production";

test("runtime model separates start, listener, route and actual query", () => {
  function instance(port: number | undefined, host: string, schema = 2) {
    const live = port === 8080,
      ready = live && host === "db";
    return {
      running: !!port,
      live,
      ready,
      status: ready ? (schema < 2 ? 500 : 201) : null,
    };
  }
  const fleet = [
    instance(undefined, "db"),
    instance(8080, "localhost"),
    instance(8080, "db", 1),
  ];
  assert.deepEqual(
    fleet.map((x) => x.running),
    [false, true, true],
  );
  assert.deepEqual(
    fleet.map((x) => x.status),
    [null, null, 500],
  );
  assert.deepEqual(
    [fleet.filter((x) => x.live).length, fleet.filter((x) => x.ready).length],
    production.dock.initial.expected,
  );
  assert.equal(instance(9090, "db").live, false);
  assert.equal(instance(8080, "db").status, 201);
  function replace(mount: boolean) {
    const volume: string[] = [];
    const create = () => (mount ? volume : []);
    const layer = create();
    layer.push("K7", "K8");
    assert.equal(layer.length, 2);
    return create().length;
  }
  assert.deepEqual(
    [replace(false), replace(true)],
    production.dock.return.expected,
  );
});

test("old reader and cached client contracts across a mixed fleet", () => {
  type Term = { days: number | null; hours?: number };
  const original = { days: 2 },
    expanded = { days: 2, hours: 48 },
    partial = { days: null, hours: 36 };
  const phases: Term[][] = [
    [original],
    [expanded],
    [expanded, partial],
    [expanded, partial],
  ];
  const legacy = (t: Term) => t.days !== null;
  assert.deepEqual(
    [
      1 + phases.findIndex((rows) => !rows.every(legacy)),
      phases[3].filter(legacy).length,
    ],
    production.rollout.initial.expected,
  );
  const bridge = { days: 2, hours: 48 };
  function errors(replicas: Term[]) {
    return replicas
      .flatMap((r) => [r.days === 2, r.hours === 48])
      .filter((v) => !v).length;
  }
  assert.deepEqual(
    [errors([original, { days: null, hours: 48 }]), errors([bridge, bridge])],
    production.rollout.return.expected,
  );
});

test("lost confirms, consumer crash order and delayed visibility are independent", () => {
  function simulate(
    lostConfirm: boolean,
    ackFirst: boolean,
    crash: "before" | "between" | "after",
  ) {
    const effects = new Set<string>();
    let calls = 0;
    const queue = lostConfirm ? ["E9", "E9"] : ["E9"];
    while (queue.length) {
      const id = queue.shift()!;
      calls++;
      const steps = ackFirst ? ["ack", "commit"] : ["commit", "ack"];
      let ack = false;
      for (const step of steps.slice(
        0,
        calls > 1 ? 2 : { before: 0, between: 1, after: 2 }[crash],
      )) {
        if (step === "commit") effects.add("desk/" + id);
        else ack = true;
      }
      if (!ack) queue.unshift(id);
    }
    return [calls, effects.size];
  }
  assert.deepEqual(
    simulate(true, false, "between"),
    production.relay.initial.expected,
  );
  assert.deepEqual(simulate(false, true, "between"), [1, 0]);
  assert.deepEqual(simulate(false, false, "between"), [2, 1]);
  for (const ackFirst of [true, false]) {
    assert.deepEqual(simulate(false, ackFirst, "before"), [2, 1]);
    assert.deepEqual(simulate(false, ackFirst, "after"), [1, 1]);
    assert.equal(simulate(true, ackFirst, "between")[1], 1);
  }
  const primary = new Map<string, number>(),
    replica = new Map(primary);
  primary.set("Blue/K7", 42);
  assert.equal(replica.has("Blue/K7"), false);
  assert.equal(primary.has("Green/K7"), false);
  assert.equal(primary.get("Blue/K7"), 42);
  for (const [k, v] of primary) replica.set(k, v);
  assert.deepEqual(replica, primary);
});

test("duplicate, stale snapshot and poison event follow different paths", () => {
  function project(input: number[]) {
    const seen = new Set<number>(),
      quarantine: number[] = [];
    let current = 4,
      guarded = 4,
      failures = 0;
    for (const version of input) {
      if (seen.has(version)) continue;
      if (version === 7) {
        for (let attempt = 0; attempt < 3; attempt++) failures++;
        quarantine.push(version);
        continue;
      }
      seen.add(version);
      current = version;
      guarded = Math.max(guarded, version);
    }
    assert.equal(failures, 3);
    assert.deepEqual(quarantine, [7]);
    return [current, guarded];
  }
  assert.deepEqual(project([6, 5, 6, 7]), production.relay.return.expected);
  assert.deepEqual(project([5, 6, 6, 7]), [6, 6]);
});
test("virtual retry clock respects deadline, operation and error class", () => {
  const durations = Array.from({ length: 20 }, () => {
    let elapsed = 0;
    for (let g = 0; g < 2; g++) for (let c = 0; c < 3; c++) elapsed += 100;
    return elapsed;
  });
  assert.equal(durations[9], 600);
  assert.equal(durations[18], 600);
  function calls(budget: number, result = "timeout", safe = true) {
    let elapsed = 0,
      calls = 0;
    for (const [i, wait] of [0, 40, 90].entries()) {
      assert.ok(wait <= Math.min(200, 50 * 2 ** (i - 1)));
      if (elapsed + wait + 100 > budget) break;
      elapsed += wait + 100;
      calls++;
      if (!safe || result !== "timeout") break;
    }
    return calls;
  }
  assert.deepEqual(
    [durations.reduce((a, b) => a + b, 0) / 100, 20 * calls(350)],
    production.surge.initial.expected,
  );
  assert.deepEqual(
    [239, 240, 429, 430, 10000].map((v) => calls(v)),
    [1, 2, 2, 3, 3],
  );
  for (const result of ["invalid", "success"])
    assert.equal(calls(350, result), 1);
  assert.equal(calls(350, "timeout", false), 1);
});
test("half-open gate serializes trial admission before any result", () => {
  function trial(healthy: boolean) {
    let permits = 0,
      forward = 0,
      shed = 0;
    function arrive() {
      if (permits > 0) {
        permits--;
        forward++;
      } else shed++;
    }
    for (let i = 0; i < 10; i++) arrive();
    permits = 1;
    for (let i = 0; i < 5; i++) arrive();
    assert.equal(forward, 1);
    if (healthy) permits = Infinity;
    arrive();
    return [forward, shed];
  }
  assert.deepEqual(trial(true), production.surge.return.expected);
  assert.deepEqual(trial(false), [1, 15]);
});
