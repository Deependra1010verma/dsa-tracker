import assert from "node:assert/strict";
import test from "node:test";
import {
  accesses,
  diagnosticEvidence,
  incidents,
  lockTrace,
  schedule,
  subnet,
  tcpAck,
  translate,
  workloads,
  type Job,
  type Policy,
} from "../src/theory/systems/models";
import { journey } from "../src/theory/network/trace";
import { locksFeedback } from "../src/api/theory/locksFeedback";

function tickOracle(jobs: readonly Job[], policy: Policy, quantum: number) {
  const states = jobs.map((job) => ({
    ...job,
    left: job.burst,
    ticket: 0,
    first: -1,
    finish: 0,
  }));
  let ticket = 0;
  let current: (typeof states)[number] | undefined;
  let slice = 0;
  const ticks: string[] = [];
  for (let time = 0; states.some((state) => state.left > 0); time++) {
    for (const state of states
      .filter((state) => state.arrival === time)
      .sort((a, b) => a.id.localeCompare(b.id)))
      state.ticket = ++ticket;
    if (
      current &&
      (current.left === 0 || (policy === "rr" && slice === quantum))
    ) {
      if (current.left) current.ticket = ++ticket;
      current = undefined;
    }
    if (!current) {
      const candidates = states.filter(
        (state) => time >= state.arrival && state.left > 0,
      );
      candidates.sort(
        (a, b) =>
          (policy === "sjf" ? a.left - b.left : 0) || a.ticket - b.ticket,
      );
      current = candidates[0];
      slice = 0;
    }
    ticks.push(current?.id ?? "Idle");
    if (current) {
      if (current.first < 0) current.first = time;
      slice++;
      if (--current.left === 0) current.finish = time + 1;
    }
  }
  return {
    ticks,
    metrics: states.map(({ id, arrival, burst, first, finish }) => ({
      id,
      turnaround: finish - arrival,
      wait: finish - arrival - burst,
      response: first - arrival,
    })),
  };
}
test("CPU policy matches an independent time-tick scheduler across 75 configurations", () => {
  const cases = [
    ...Object.values(workloads),
    [
      { id: "C", arrival: 3, burst: 1 },
      { id: "B", arrival: 3, burst: 1 },
      { id: "A", arrival: 3, burst: 1 },
    ],
    [
      { id: "A", arrival: 1, burst: 8 },
      { id: "B", arrival: 6, burst: 2 },
      { id: "C", arrival: 8, burst: 1 },
      { id: "D", arrival: 9, burst: 3 },
    ],
  ];
  for (const jobs of cases)
    for (const policy of ["fcfs", "sjf", "rr"] as const)
      for (let quantum = 1; quantum <= 5; quantum++) {
        const actual = schedule(jobs, policy, quantum),
          expected = tickOracle(jobs, policy, quantum);
        const ticks = actual.slots.flatMap(({ id, start, end }) =>
          Array<string>(end - start).fill(id),
        );
        assert.deepEqual(ticks, expected.ticks);
        assert.deepEqual(actual.metrics, expected.metrics);
        assert.ok(
          actual.slots.every(
            ({ id, waiting }) =>
              !waiting.includes(id) && new Set(waiting).size === waiting.length,
          ),
        );
      }
  const rr = schedule(workloads.staggered, "rr", 2);
  assert.deepEqual(rr.slots[1], {
    id: "B",
    start: 2,
    end: 4,
    waiting: ["C", "A"],
  });
  assert.deepEqual(rr.metrics, [
    { id: "A", turnaround: 11, wait: 5, response: 0 },
    { id: "B", turnaround: 3, wait: 1, response: 1 },
    { id: "C", turnaround: 7, wait: 4, response: 2 },
  ]);
});
test("fixed virtual-address cases agree with hexadecimal arithmetic and explicit fault outcomes", () => {
  const cases = [
    [1, 0x02c, 5, true, 0x502c, "Physical address"],
    [2, 0x040, 9, false, 0x9040, "Physical address"],
    [3, 0x07b, null, false, null, "Page fault"],
    [4, 0x801, null, false, null, "Invalid access"],
  ];
  accesses.forEach((entry, i) => {
    const { page, offset, frame, tlb, physical, result } = translate(entry);
    assert.deepEqual([page, offset, frame, tlb, physical, result], cases[i]);
  });
  assert.deepEqual(translate(accesses[2], true), {
    page: 3,
    offset: 0x07b,
    frame: 12,
    tlb: true,
    result: "Physical address",
    physical: 0xc07b,
  });
  assert.equal(translate(accesses[3], true).result, "Invalid access");
});
test("ownership traces match explicit oracles, and the cycle disappears with consistent order", () => {
  const mixed = lockTrace(false);
  assert.deepEqual(
    mixed.map(({ owners }) => owners),
    [
      { L1: "A" },
      { L1: "A", L2: "B" },
      { L1: "A", L2: "B" },
      { L1: "A", L2: "B" },
    ],
  );
  assert.deepEqual(
    mixed.map(({ edges, cycle }) => [edges, cycle]),
    [
      [[null, null], false],
      [[null, null], false],
      [["B", null], false],
      [["B", "A"], true],
    ],
  );
  const ordered = lockTrace(true);
  assert.deepEqual(
    ordered.map(({ edges }) => edges),
    [
      [null, null],
      [null, "A"],
      [null, "A"],
      [null, null],
      [null, null],
      [null, null],
      [null, null],
    ],
  );
  assert.ok(ordered.every(({ cycle }) => !cycle));
  assert.deepEqual(ordered.at(-1)?.owners, {});
});
test("diagnostic routes stop at the observed boundary, preserving DNS cache and TCP conventions", () => {
  const expected = {
    missing: "DNS",
    connect: "TCP",
    certificate: "TLS",
    busy: "HTTP",
    stale: "Application",
  };
  for (const key of Object.keys(expected) as (keyof typeof incidents)[]) {
    const trace = diagnosticEvidence(key);
    assert.equal(trace.at(-1)?.stage, expected[key]);
    assert.equal(trace.at(-1)?.evidence, incidents[key].evidence);
    assert.equal(
      trace.length,
      ["DNS", "TCP", "TLS", "HTTP", "Application"].indexOf(expected[key]) + 1,
    );
  }
  assert.ok(diagnosticEvidence("stale")[0].evidence.includes("Cached A"));
  assert.ok(journey("cold").some((frame) => frame.id === "root"));
  assert.ok(!journey("warm").some((frame) => frame.id === "root"));
  assert.ok(!journey("missing").some((frame) => frame.id === "tcp"));
  assert.deepEqual(
    [
      tcpAck(1000, 0, "syn"),
      tcpAck(1001, 300, "plain"),
      tcpAck(1301, 0, "fin"),
      tcpAck(0xffffffff, 2, "plain"),
    ],
    [1001, 1301, 1302, 1],
  );
});
test("IPv4 boundary calculations agree with independent bit masks for all prefixes", () => {
  const format = (value: bigint) =>
    [24n, 16n, 8n, 0n]
      .map((shift) => Number((value >> shift) & 255n))
      .join(".");
  for (const address of [
    "0.0.0.0",
    "192.0.2.70",
    "203.0.113.255",
    "255.255.255.255",
  ])
    for (let prefix = 0; prefix <= 32; prefix++) {
      const input = address
        .split(".")
        .reduce((value, octet) => (value << 8n) | BigInt(octet), 0n);
      const mask = (0xffffffffn << (32n - BigInt(prefix))) & 0xffffffffn;
      const start = input & mask,
        end = start | (mask ^ 0xffffffffn);
      assert.deepEqual(subnet(address, prefix), {
        network: format(start),
        last: format(end),
        addresses: Number(end - start + 1n),
      });
    }
  assert.throws(() => subnet("192.0.2.256", 24), RangeError);
  assert.throws(() => subnet("192.0.2.70", 33), RangeError);
});
test("lock transfer responses cannot read the key before exposure", () => {
  const attempt = {
    id: "fixture",
    startedAt: "2026-12-12T00:00:00.000Z",
    answers: ["cobalt", "no", ""],
  };
  assert.deepEqual(locksFeedback("transfer", attempt), {});
  assert.ok(
    locksFeedback("transfer", { ...attempt, hintAt: attempt.startedAt }).hint,
  );
  assert.equal(
    locksFeedback("transfer", { ...attempt, hintAt: attempt.startedAt })
      .reference,
    undefined,
  );
  assert.deepEqual(
    locksFeedback("transfer", {
      ...attempt,
      exposedAt: attempt.startedAt,
      submittedAt: attempt.startedAt,
    }).matches,
    [true, true],
  );
});
