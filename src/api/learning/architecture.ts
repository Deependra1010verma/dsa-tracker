import { architectureIndex } from "./architectureIndex.js";
const workloads = {
  "hld:hld-interview": {
    stem: "Resolve public aliases for publishers. Can the same destination have two aliases? Yes. Redirects must not recycle an expired code.",
    n: [100000, 12, 8, 95, 1],
    incident:
      "A retired link still opens without an origin request. Trace which cache could bypass a purge.",
    fault: "stampede",
  },
  "hld:rate-limit": {
    stem: "Set a sustained refill rate of 100 requests per minute per merchant and keep at most ten tokens. The contract allows a burst above 100 in some rolling minutes. If the customer instead requires a hard 100 in every rolling minute, how would admission change?",
    n: [50000, 60, 5, 80, 1],
    incident: "Synthetic trace: gateway A admits 9 for merchant P at 12:00:01. Gateway B admits 8 for P in the same second. Both had 10 tokens. No time for material refill. Which scope violated the agreed burst?",
    fault: "partition",
  },
  "hld:ownership": {
    stem: "Hold adjacent seats for two minutes. Can two events share seat numbers? Yes. A confirmed seat belongs to one order.",
    n: [200000, 8, 25, 85, 2],
    incident: "A seat sold twice after a delayed release. Which write should have been conditional?",
    fault: "hot",
  },
  "hld:notifications": {
    stem: "Accept reminders for users in different time zones. Is acceptance delivery? No. Respect unsubscribe and expose status.",
    n: [300000, 4, 6, 20, 2],
    incident: "Queue depth falls while complaints rise. Distinguish delivery from dequeue.",
    fault: "timeout",
  },
  "hld:storage": {
    stem: "Store large versioned objects and share privately. Does a partial upload appear? Never. Estimate metadata traffic separately from object bytes.",
    n: [40000, 20, 4, 90, 8],
    incident: "Metadata is visible but downloads return missing object. Locate the broken ordering.",
    fault: "node",
  },
  "hld:streaming": {
    stem: "Preserve order per room and support reconnect. Must rooms share an order? No. Keep messages for thirty days.",
    n: [600000, 75, 6, 70, 2],
    incident: "A reconnect duplicates the last sent message after a lost acknowledgment.",
    fault: "duplicate",
  },
  "hld:feed": {
    stem: "Show the newest posts from followed authors with stable pagination. Is strict freshness needed? Up to sixty seconds of lag is fine.",
    n: [900000, 50, 6, 98, 4],
    incident: "One celebrity post delays unrelated updates. Which queue metric hides it?",
    fault: "queue",
  },
  "hld:cdn": {
    stem: "Publish adaptive video lessons. Should playback wait for all encodings? Start when one rendition is complete. Model playlist requests separately from stream bitrate.",
    n: [120000, 30, 10, 99, 8],
    incident: "Hit ratio looks healthy but origin bytes spike. Explain the mismatch.",
    fault: "spike",
  },
  "hld:partitioning": {
    stem: "Assign one nearby idle driver per trip. Can location be stale? Up to ten seconds for discovery. Never assign a busy driver.",
    n: [250000, 40, 7, 65, 1],
    incident: "Two candidate lists contain the same moving driver. Is that a double assignment?",
    fault: "hot",
  },
  "hld:sagas": {
    stem: "Place orders for multiple SKUs. May a partial order ship? No. Reject insufficient stock without charging.",
    n: [120000, 10, 12, 75, 3],
    incident: "After a failed order stock remains unavailable. Identify the missing recovery step.",
    fault: "database",
  },
  "hld:outbox": {
    stem: "Transfer funds once per customer operation. Can a timeout mean success? Yes. Preserve balanced debit and credit records.",
    n: [80000, 12, 9, 50, 2],
    incident: "Synthetic trace: ledger writes=1, outbox row E7=1, broker deliveries for E7=2, vendor accepted E7 twice. Identify the retry boundary and what evidence could establish one external effect.",
    fault: "duplicate",
  },
  "hld:cache": {
    stem: "Return the top ten allowed phrases per locale for a prefix. Can popularity lag? Five minutes. Keep the original phrase for display.",
    n: [800000, 24, 8, 98, 1],
    incident: "Results from one language appear in another after warmup.",
    fault: "lag",
  },
  "hld:invalidation": {
    stem: "Cache catalog reads for many services. Is stock authoritative here? No. Keep prices no more than one minute old.",
    n: [450000, 90, 6, 96, 2],
    incident: "Synthetic trace for product 34: read v7 +10 ms, commit v8 +20 ms, delete cache +25 ms, cache write v7 +37 ms. Identify which boundary must change.",
    fault: "stampede",
  },
  "hld:queues": {
    stem: "Execute tenant reports at a requested instant and expose terminal status. Are workers reliable? They may stop mid-job.",
    n: [40000, 8, 18, 40, 2],
    incident: "Completed reports are rerun after a worker restart. What state was lost?",
    fault: "queue",
  },
  "hld:observability": {
    stem: "Collect searchable logs and one-minute service metrics. What may be sampled? Debug logs only. Preserve error counters.",
    n: [20000, 600, 5, 10, 1],
    incident: "Telemetry says everything is healthy during an outage. Challenge the denominator.",
    fault: "region",
  },
  "hld:reliability": {
    stem: "Publish minute-level unique purchase counts per store. How late can events arrive? Ten minutes. Dashboards may show provisional totals.",
    n: [150000, 100, 4, 15, 2],
    incident:
      "Counts double after a consumer rewind. Identify which side effect escaped replay protection.",
    fault: "duplicate",
  },
  "hld:multi-region": {
    stem: "Start with the existing owner and reference uniqueness, fingerprint checks, transactional outbox, local review cache and replay-safe notification. Which operations can wait? Notifications may lag, duplicate receipts may not.",
    n: [180000, 32, 12, 70, 3],
    incident:
      "Second app instance serves an old review after commit. Why did single-node eviction pass?",
    fault: "region",
  },
} as const;
export const architectures = architectureIndex.map((row) => ({ ...row, ...workloads[row.topic] }));
export type Architecture = (typeof architectures)[number];
export const architectureFor = (topic: string) => architectures.find((c) => c.topic === topic);
export const boardPath = (topic: string) =>
  "#learn/topic/" + topic + "/arch-" + topic.slice(4) + "-write";
export function workload(c: Architecture) {
  const [users, requests, peak, read, kb] = c.n;
  return (
    "Synthetic day · " +
    users +
    " daily users × " +
    requests +
    " operations each. Peak " +
    peak +
    "× average. " +
    read +
    "% reads. " +
    kb +
    " kB per operation. Count metadata only for large objects."
  );
}
