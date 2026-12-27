import { journey, type Scenario } from "../network/trace";

export type Job = { id: string; arrival: number; burst: number; priority?:number };
export const workloads = {
  staggered: [
    { id: "A", arrival: 0, burst: 6 },
    { id: "B", arrival: 1, burst: 2 },
    { id: "C", arrival: 2, burst: 3 },
  ],
  gaps: [
    { id: "A", arrival: 2, burst: 2 },
    { id: "B", arrival: 4, burst: 3 },
    { id: "C", arrival: 9, burst: 1 },
  ],
  ties: [
    { id: "A", arrival: 0, burst: 5 },
    { id: "B", arrival: 0, burst: 2 },
    { id: "C", arrival: 2, burst: 2 },
  ],
} as const;
export const policies = {
  fcfs: "FCFS",
  sjf: "SJF",
  rr: "Round Robin",
} as const;
export type Policy = keyof typeof policies;
type Slot = { id: string; start: number; end: number; waiting: string[] };
export function schedule(jobs: readonly Job[], policy: Policy | "priority" | "srtf", quantum = 2) {
  if (!Number.isInteger(quantum) || quantum < 1)
    throw new RangeError("Quantum must be a positive integer");
  const incoming = [...jobs].sort(
    (a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id),
  );
  const queue: { job: Job; remaining: number }[] = [];
  const slots: Slot[] = [];
  const first = new Map<string, number>();
  const end = new Map<string, number>();
  let time = 0;
  function admit() {
    while (incoming[0]?.arrival <= time) {
      const job = incoming.shift()!;
      queue.push({ job, remaining: job.burst });
    }
  }
  while (incoming.length || queue.length) {
    admit();
    if (!queue.length) {
      const next = incoming[0].arrival;
      slots.push({ id: "Idle", start: time, end: next, waiting: [] });
      time = next;
      continue;
    }
    if (policy === "sjf" || policy==="srtf" || policy==="priority")
      queue.sort(
        (a, b) =>
          (policy==="priority" ? (a.job.priority??0)-(b.job.priority??0) : a.remaining-b.remaining) ||
          a.job.arrival - b.job.arrival ||
          a.job.id.localeCompare(b.job.id),
      );
    const task = queue.shift()!;
    const { id } = task.job;
    if (!first.has(id)) first.set(id, time);
    const duration =
      policy === "rr" ? Math.min(task.remaining, quantum) : policy==="srtf" && incoming.length ? Math.min(task.remaining,incoming[0].arrival-time) : task.remaining;
    slots.push({
      id,
      start: time,
      end: time + duration,
      waiting: queue.map(({ job }) => job.id),
    });
    time += duration;
    task.remaining -= duration;
    admit(); // Boundary arrivals join before the just-preempted task.
    if (task.remaining) queue.push(task);
    else end.set(id, time);
  }
  return {
    slots,
    metrics: jobs.map(({ id, arrival, burst }) => {
      const turnaround = end.get(id)! - arrival;
      return {
        id,
        turnaround,
        wait: turnaround - burst,
        response: first.get(id)! - arrival,
      };
    }),
  };
}

export const pageSize = 4096;
export const accesses = [
  {
    key: "cached",
    label: "Cached translation",
    address: 0x102c,
    page: 1,
    resident: 5,
    cached: true,
    valid: true,
  },
  {
    key: "resident",
    label: "Resident page, TLB miss",
    address: 0x2040,
    page: 2,
    resident: 9,
    cached: false,
    valid: true,
  },
  {
    key: "demand",
    label: "Valid mapping, non-present page",
    address: 0x307b,
    page: 3,
    resident: null,
    cached: false,
    valid: true,
  },
  {
    key: "invalid",
    label: "Unmapped page",
    address: 0x4801,
    page: 4,
    resident: null,
    cached: false,
    valid: false,
  },
] as const;
export function translate(item: (typeof accesses)[number], loaded = false) {
  const offset = item.address % pageSize;
  const page = Math.floor(item.address / pageSize);
  const frame = item.resident ?? (item.valid && loaded ? 12 : null);
  return {
    page,
    offset,
    frame,
    tlb: item.cached || (item.valid && loaded),
    result:
      frame === null
        ? item.valid
          ? "Page fault"
          : "Invalid access"
        : "Physical address",
    physical: frame === null ? null : frame * pageSize + offset,
  };
}

type Worker = "A" | "B";
type Lock = "L1" | "L2";
type Action = readonly [Worker, Lock | "release"];
export function lockTrace(consistent: boolean) {
  const order: readonly Action[] = consistent
    ? [
        ["A", "L1"],
        ["B", "L1"],
        ["A", "L2"],
        ["A", "release"],
        ["B", "L1"],
        ["B", "L2"],
        ["B", "release"],
      ]
    : [
        ["A", "L1"],
        ["B", "L2"],
        ["A", "L2"],
        ["B", "L1"],
      ];
  const owners: Partial<Record<Lock, Worker>> = {};
  const waiting: Partial<Record<Worker, Lock>> = {};
  return order.map(([worker, lock]) => {
    if (lock === "release") {
      for (const owned of ["L1", "L2"] as const)
        if (owners[owned] === worker) delete owners[owned];
    } else if (owners[lock] && owners[lock] !== worker) waiting[worker] = lock;
    else {
      owners[lock] = worker;
      delete waiting[worker];
    }
    const waitsFor = (candidate: Worker) =>
      waiting[candidate] ? (owners[waiting[candidate]] ?? null) : null;
    const cycle = waitsFor("A") === "B" && waitsFor("B") === "A";
    return {
      worker,
      lock,
      owners: { ...owners },
      waiting: { ...waiting },
      edges: [waitsFor("A"), waitsFor("B")],
      cycle,
    };
  });
}

// This teaching fixture uses one resource type and known maximum additional needs.
export function allocationTrace(
  available: number,
  claims: readonly { id: string; held: number; need: number }[],
) {
  const remaining = [...claims];
  const steps: {id:string; before:number; after:number; need:number}[] = [];
  while(remaining.length) {
    const index=remaining.findIndex(task=>task.need<=available);
    if(index<0)break;
    const [task]=remaining.splice(index,1);
    steps.push({id:task.id,before:available,after:available+task.held,need:task.need});
    available+=task.held;
  }
  return {steps, safe:remaining.length===0, available, pending:remaining.map(task=>task.id)};
}

export const stages = ["DNS", "TCP", "TLS", "HTTP", "Application"] as const;
export type Stage = (typeof stages)[number];
export const incidents = {
  missing: {
    title: "New release hostname",
    stage: "DNS",
    evidence: "Authoritative reply: NXDOMAIN",
    explanation:
      "The authority reports that this name does not exist. Check the exact queried name and delegation. This observation is stronger than a generic DNS timeout.",
  },
  connect: {
    title: "Port 443 immediately refuses",
    stage: "TCP",
    evidence: "DNS A answer → SYN → RST",
    explanation:
      "The TCP connection was refused in this trace. A closed listener or an intermediary can produce a reset. Compare the client and service-edge traces.",
  },
  certificate: {
    title: "Certificate for a different name",
    stage: "TLS",
    evidence: "TCP established → certificate name mismatch",
    explanation:
      "The HTTPS identity check fails before an HTTP request in this trace. Verify the requested host, certificate names, SNI and the terminating proxy.",
  },
  busy: {
    title: "Service temporarily unavailable",
    stage: "HTTP",
    evidence: "TLS succeeds → HTTP 503, Retry-After: 30",
    explanation:
      "An HTTP component returned a service-unavailable response. The status does not show whether an edge or the origin generated it. Check correlation IDs and server logs.",
  },
  stale: {
    title: "Page loads with the wrong release",
    stage: "Application",
    evidence: "HTTP 200 → valid JSON → previous release ID",
    explanation:
      "Transport and response succeeded in this trace. Inspect cache age, route selection and the application data source before concluding why the value is stale.",
  },
} as const satisfies Record<
  string,
  { title: string; stage: Stage; evidence: string; explanation: string }
>;

const frameStages: Readonly<Record<string, Stage>> = {
  authority: "DNS",
  cached: "DNS",
  absent: "DNS",
  tcp: "TCP",
  tls: "TLS",
  http: "HTTP",
  render: "Application",
};
export function diagnosticEvidence(key: keyof typeof incidents) {
  const scenario: Scenario =
    key === "missing" ? "missing" : key === "stale" ? "warm" : "cold";
  const incident = incidents[key];
  const before = stages.indexOf(incident.stage);
  const prior = journey(scenario).flatMap((frame) => {
    const stage = frameStages[frame.id];
    const visible = stage && stages.indexOf(stage) < before;
    return visible
      ? [
          {
            stage,
            evidence:
              frame.messages.map((message) => message[2]).join(" · ") ||
              frame.title,
          },
        ]
      : [];
  });
  return [...prior, { stage: incident.stage, evidence: incident.evidence }];
}

// IPv4 teaching subset: normalized unsigned dotted-decimal values and integer prefix lengths.
export function subnet(address: string, prefix: number) {
  const octets = address.split(".");
  if (
    octets.length !== 4 ||
    octets.some(
      (value) => !/^(0|[1-9]\d{0,2})$/.test(value) || Number(value) > 255,
    ) ||
    !Number.isInteger(prefix) ||
    prefix < 0 ||
    prefix > 32
  )
    throw new RangeError("Invalid IPv4 address or prefix");
  const asNumber = octets.reduce(
    (value, byte) => value * 256 + Number(byte),
    0,
  );
  const size = 2 ** (32 - prefix);
  const low = Math.floor(asNumber / size) * size;
  const format = (number: number) =>
    [24, 16, 8, 0].map((shift) => (number >>> shift) & 255).join(".");
  return {
    network: format(low),
    last: format(low + size - 1),
    addresses: size,
  };
}

export function tcpAck(
  initial: number,
  bytes: number,
  flags: "syn" | "plain" | "fin",
) {
  return (initial + bytes + (flags === "plain" ? 0 : 1)) >>> 0;
}
