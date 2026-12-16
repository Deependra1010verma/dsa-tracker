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

import { operations } from "../src/api/engineering/operations";
import { walks } from "../src/components/investigationWalks";

test("operational guides and JVM evidence distinguish progress, payload and CPU", () => {
  const { progress, runtime } = operations;
  const owners = new Map([
    ["T1", "T2"],
    ["T2", "T1"],
    ["T3", "T1"],
  ]);
  const cycle = [...owners.keys()].filter(
    (id) => owners.get(owners.get(id)!) === id,
  );
  assert.deepEqual(cycle, ["T1", "T2"]);
  assert.equal(progress.initial.expected[1], cycle.length);
  assert.equal(
    progress.return.expected[1],
    progress.return.board.events.filter((e) => e[3] === "submit").length,
  );
  assert.equal(runtime.initial.expected[1], 48 * 1024);
  const cpu = runtime.return.board.events
    .filter((e) => e[3] === "sample")
    .map((e) => e[4].match(/\d+/g)!.map(Number));
  const deltas = cpu[1].map((n, i) => n - cpu[0][i]);
  assert.deepEqual(deltas, [820, 10, 40]);
  assert.equal(runtime.return.expected[1], Math.max(...deltas));
  assert.equal(walks.length, 15);
  for (const w of walks.slice(8)) {
    assert.equal(w.steps.length, 3);
    assert.ok(w.board.provenance);
    for (const [, s] of w.steps)
      for (const m of s.matchAll(/\bE(\d+)\b/g))
        assert.ok(w.board.events[Number(m[1]) - 1]);
  }
});

test("tail distribution and concurrency ceiling have different denominators", () => {
  const { tail } = operations;
  const observations = tail.initial.board.events
    .filter((e) => e[2] === "F1")
    .flatMap((e) => {
      const [, count, duration] = e[4].match(/(\d+) requests? at (\d+) ms/)!;
      return Array<number>(Number(count)).fill(Number(duration));
    });
  assert.equal(observations.length, 100);
  const rank = (p: number) =>
    observations.slice().sort((a, b) => a - b)[
      Math.ceil(observations.length * p) - 1
    ];
  assert.deepEqual(
    [rank(0.5), rank(0.95), rank(1)],
    [20, tail.initial.expected[1], 900],
  );
  observations[observations.indexOf(360)] = 40;
  assert.equal(rank(0.95), 40);
  const capacity = (ms: number) => (4 * 1000) / ms;
  assert.equal(capacity(200), tail.return.expected[1]);
  assert.equal(27 - capacity(200), 7);
  assert.equal(capacity(100), 40);
});

test("a generation guard and applied token prevent distinct stale reads", () => {
  const { freshness } = operations;
  function lateFill(guard: boolean) {
    let generation = 1;
    const snapshot = generation,
      loaded = 7;
    generation++;
    return guard && generation !== snapshot ? 8 : loaded;
  }
  assert.equal(lateFill(false), freshness.initial.expected[1]);
  assert.equal(lateFill(true), 8);
  const events = freshness.return.board.events;
  const applied = events.find((e) => e[4].startsWith("Applied position"))![0];
  assert.equal(applied - events[0][0], freshness.return.expected[1]);
  assert.ok(events[3][0] < applied && events[5][0] > applied);
});

test("retry amplification, half-open permit, canary budget and routing", () => {
  const { cascade, canary } = operations;
  const sends = (client: number) =>
    Array.from({ length: 2 }, () =>
      Array.from({ length: 3 }, () => Array(client).fill(1)),
    ).flat(2).length;
  assert.equal(sends(3), cascade.initial.expected[1]);
  assert.equal(sends(1), 6);
  function gate(success: boolean) {
    let next = 50;
    return [0, 50, 51, 70].filter((t) => {
      if (t < next) return false;
      next = t === 50 ? (success ? 60 : 110) : Infinity;
      return true;
    });
  }
  assert.deepEqual(gate(true), [50, 70]);
  assert.equal(gate(false).length, cascade.return.expected[1]);
  const budgets = [50, 120];
  assert.deepEqual(
    budgets.map((ms) => 80 < ms),
    [false, true],
  );
  assert.equal(budgets[1] - budgets[0], canary.initial.expected[1]);
  const paths = ["/readyz", "/readyz", "/ready"];
  assert.equal(
    paths.filter((p) => p === "/ready").length,
    canary.return.expected[1],
  );
});

test("only the contiguous prefix is safe even when a later effect committed", () => {
  const { delivery } = operations;
  const completed = new Set([20, 22]);
  const resume = () => {
    let pos = 20;
    while (completed.has(pos)) pos++;
    return pos;
  };
  assert.equal(resume(), delivery.return.expected[1]);
  completed.add(21);
  assert.equal(resume(), 23);
  assert.equal(delivery.initial.expected[1], 0);
  assert.deepEqual(
    delivery.initial.model.values.map((v) => v[2]),
    ["0", "1"],
  );
});
