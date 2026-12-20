export const fields = [
  "Active users per month",
  "Active users per day",
  "Operations per daily user",
  "Peak multiplier",
  "Read %",
  "kB per operation",
  "Retention days",
  "Copies including primary",
  "Hot objects",
  "Requests/s per server",
  "Reserved capacity %",
];
export const limits = [1e9, 1e9, 10000, 100, 100, 10000, 3650, 10, 1e9, 1e6, 99];
export function capacity(v: number[]) {
  const [monthly, daily, requests, peak, reads, kb, days, copies, hot, rate, reserve] = v;
  if (
    v.length !== fields.length ||
    Array.from(v).some(
      (n, i) => !Number.isInteger(n) || n < ([4, 8, 10].includes(i) ? 0 : 1) || n > limits[i],
    ) ||
    daily > monthly
  )
    return;
  const q = (daily * requests) / 86400,
    p = q * peak,
    r = (p * reads) / 100,
    w = (p * (100 - reads)) / 100;
  const gb = (((daily * requests * (100 - reads)) / 100) * kb * days) / 1e6;
  return [
    ["Average QPS", q, "daily users × operations ÷ 86,400"],
    ["Peak QPS", p, "average × peak multiplier"],
    ["Peak reads/s", r, "peak × read fraction"],
    ["Peak writes/s", w, "peak × write fraction"],
    ["Peak Mbit/s", (p * kb * 8) / 1000, "peak × kB × 8 ÷ 1,000"],
    ["Logical GB", gb, "daily writes × kB × days ÷ 1,000,000"],
    ["Physical GB", gb * copies, "logical GB × total copies"],
    ["Cache MB", (hot * kb) / 1000, "hot objects × kB ÷ 1,000"],
    [
      "Servers",
      Math.ceil((daily * requests * peak * 100) / (86400 * rate * (100 - reserve))),
      "round up peak ÷ (server rate × usable fraction)",
    ],
    ["Daily active share %", (daily / monthly) * 100, "daily users ÷ monthly users × 100"],
    ["Growth GB/day", gb / days, "daily writes × kB ÷ 1,000,000"],
    ["Extra copies GB", gb * (copies - 1), "logical GB × (copies − 1)"],
  ] as const;
}
export const failures = {
  spike: [
    "Traffic spike",
    "Peak requests/s",
    "Healthy instances",
    3000,
    4,
    "rejected requests/s",
    "Each instance serves 500/s. Bound admission before work accumulates.",
    (a, b) => Math.max(0, a - 500 * b),
  ],
  database: [
    "Database overload",
    "Queries/s",
    "Connections",
    500,
    10,
    "queued after 10 s",
    "Each connection completes 25/s. More clients cannot remove this bottleneck.",
    (a, b) => 10 * Math.max(0, a - 25 * b),
  ],
  stampede: [
    "Cache loss",
    "Simultaneous misses",
    "Distinct keys",
    800,
    4,
    "origin calls with coalescing",
    "Without coalescing every miss reaches origin. Assume overlapping calls and one owner per key, at most one key per miss.",
    (a, b) => Math.min(a, b),
  ],
  lag: [
    "Replica lag",
    "Committed writes/s",
    "Lag seconds",
    80,
    3,
    "writes missing from replica",
    "Constant write rate. Read the primary for read-your-writes or wait for the commit position.",
    (a, b) => a * b,
  ],
  hot: [
    "Hot partition",
    "Writes/s",
    "Share on busiest shard %",
    2000,
    70,
    "excess writes/s on hot shard",
    "Capacity 600/s on this shard. Adding idle shards does not split one popular key.",
    (a, b) => Math.max(0, (a * b) / 100 - 600),
  ],
  queue: [
    "Queue backlog",
    "Arrivals/s",
    "Workers",
    520,
    4,
    "waiting after one minute",
    "Empty queue, 100 jobs/s per worker. More workers help only if partitions allow it.",
    (a, b) => 60 * Math.max(0, a - 100 * b),
  ],
  duplicate: [
    "Duplicate events",
    "Original events",
    "Repeated deliveries",
    400,
    30,
    "effects without deduplication",
    "Every delivery applies once. With durable atomic event keys only original events apply. Replays can repeat one event.",
    (a, b) => (a ? a + b : 0),
  ],
  timeout: [
    "Downstream timeout",
    "Concurrent callers",
    "Retries per caller",
    120,
    2,
    "total attempts",
    "Every call times out and retries fully. Use deadlines, retry budgets and a breaker to stop amplification.",
    (a, b) => a * (1 + b),
  ],
  node: [
    "Node loss",
    "Requests/s",
    "Failed nodes of five",
    1800,
    2,
    "rejected requests/s",
    "Five equal nodes at 500/s before failures. Assume instant rerouting and no spare tier.",
    (a, b) => Math.max(0, a - (5 - b) * 500),
  ],
  partition: [
    "Network partition",
    "Voters",
    "Reachable voters",
    5,
    2,
    "additional reachable votes needed",
    "Fixed membership. Majority is floor(N/2) + 1. Zero means enough votes in principle, without guaranteeing election or log safety.",
    (a, b) => Math.max(0, Math.floor(a / 2) + 1 - b),
  ],
  region: [
    "Region outage",
    "Standby lag seconds",
    "Writes/s",
    8,
    400,
    "acknowledged writes at risk",
    "An asynchronous standby trails the lost primary. Recovery also takes detection, fencing, promotion and validation time.",
    (a, b) => a * b,
  ],
} satisfies Record<
  string,
  [string, string, string, number, number, string, string, (a: number, b: number) => number]
>;
