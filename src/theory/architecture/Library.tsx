import { architectures, architectureFor, boardPath } from "../../api/learning/architecture";
import { withDetour } from "../continuation";
export const guidance: Record<string, string[]> = {
  "hld:requirements": [
    "Define the customer operation, deadline and exclusions before setting a target. Separate the functional contract from latency and durability.",
    "Dono regions ka traffic barabar nahi hai. Successful calls jodo.",
  ],
  "hld:estimation": [
    "Budget storage from writes, bandwidth from bytes crossing a named link and memory from the hot working set. Round server counts up after reserving headroom.",
    "Din ka total seedha peak nahi hai.",
  ],
  "hld:apis": [
    "Scope retry keys to the caller, store outcomes atomically and keep old readers working through additive schema changes.",
    "Key wahi hai par amount badla hai.",
  ],
  "hld:ownership": [
    "Start with one SQL owner and indexes for actual predicates. A key-value store suits bounded key reads with known consistency. A modular monolith keeps local calls cheap. Split services for measurable isolation or ownership needs.",
    "Service alag karoge toh transaction boundary bhi badlegi.",
  ],
  "hld:balancing": [
    "DNS selects an endpoint. A reverse proxy can terminate TLS and route by path. A balancer checks backend readiness. Drain existing connections before shutdown.",
    "DNS update se purana connection nahi badalta.",
  ],
  "hld:scaling": [
    "Scale up a measured CPU or RAM bottleneck first. Scale out stateless handlers behind routing when the shared store has capacity. Sticky sessions delay migration but complicate failover.",
    "Do machines ka heap shared nahi hai.",
  ],
  "hld:cache": [
    "Cache-aside saves reads at the cost of stale fills. Write-through adds synchronous dependencies. Measure bytes and tail latency as well as hits.",
    "Har read ko cache mein rakhna zaroori nahi.",
  ],
  "hld:invalidation": [
    "A tombstone must outlive in-flight fills. Bypass the cache for strict reads if no trustworthy watermark exists.",
    "Delete ke baad bhi purana loader chal raha ho sakta hai.",
  ],
  "hld:cdn": [
    "Public immutable assets fit long CDN lifetimes. Bound staleness for mutable content. Treat signed URLs as scoped bearer access.",
    "Private file ko public key se serve mat karo.",
  ],
  "hld:partitioning": [
    "Consistent hashing limits reassignment to affected ranges. Virtual nodes smooth ownership, while salting a key forces scatter reads and may weaken ordering.",
    "Ek hot key ko sirf ring badalne se relief nahi milega.",
  ],
  "hld:replication": [
    "Voters grant at most one vote per term and check log freshness. Majorities intersect. A leader replicates an ordered log. Followers can lag. Linearizable reads need current authority, unlike eventual or session reads.",
    "Purana leader akela commit nahi kar sakta.",
  ],
  "hld:multi-region": [
    "During a partition, linearizability and a response to every request at a nonfailed node cannot both be guaranteed. Route writes through a quorum or accept explicit conflict resolution for mergeable data.",
    "Partition mein har side ko final approval doge toh conflict hoga.",
  ],
  "hld:queues": [
    "Bound intake and monitor age by tenant. A queue absorbs bursts but cannot erase sustained overload.",
    "Har second 200 ka gap hai.",
  ],
  "hld:streaming": [
    "A log supports independent groups and replay. Order is per partition. Keep related events on a stable key and account for rebalances.",
    "Group badhane se partitions nahi badhte.",
  ],
  "hld:outbox": [
    "Commit state and intent together. Use stable event IDs and atomic consumer effects. A remote email still needs provider cooperation.",
    "Outbox se intent bachta hai, duplicate phir bhi aa sakta hai.",
  ],
  "hld:sagas": [
    "Two-phase commit needs cooperating participants and can block. A saga trades atomic visibility for explicit recovery, reservations and idempotent compensation.",
    "Refund bhi fail ho sakta hai, pending state rakho.",
  ],
  "hld:rate-limit": [
    "Use a monotonic clock and atomic deduction. Distinguish local protection from fleet-wide fairness.",
    "Burst aur refill alag hain.",
  ],
  "hld:overload": [
    "Retry at one boundary with jitter and deadlines. Bound concurrency and shed excess work. An open breaker rejects quickly, then limited probes test recovery.",
    "Har layer retry karegi toh load multiply hoga.",
  ],
  "hld:reliability": [
    "Define SLI numerator and denominator for the same window. SLO sets the target. A fast failure still consumes the success budget. Tail latency can rise at unchanged throughput.",
    "Budget ko eligible calls par lagao.",
  ],
  "hld:observability": [
    "Trace one request across spans. Group metrics by bounded dimensions, keep specific correlation IDs in logs and alert on user impact.",
    "Chhote tenant ka pain global chart par chhup sakta hai.",
  ],
  "hld:disaster-recovery": [
    "RPO bounds acceptable lost history. RTO bounds interruption including detection and verification. Drill a point-in-time restore and fence the failed writer.",
    "Restore jaldi hona aur data bachna alag goals hain.",
  ],
  "hld:feed": [
    "Hybrid fan-out trades inbox writes for read merges. Measure both costs and deduplicate around the migration cursor.",
    "Inactive followers ke liye copies banana mehenga hai.",
  ],
  "hld:storage": [
    "Keep metadata small. Compute egress separately from object retention. Price replication, cross-region transfers and orphan cleanup.",
    "Adhoora upload publish mat karo.",
  ],
  "hld:notifications": [
    "Separate accepted, dispatched and confirmed states. Negotiate duplicate tolerance and a reconciliation path with the customer.",
    "Response nahi mila toh result unknown hai.",
  ],
  "hld:hld-interview": [
    "Start the defense with a customer promise and workload. Trace one miss, locate the first limit and introduce a component only when its operational cost is justified.",
    "Har component ke liye problem aur cost batao.",
  ],
};
const related: Record<string, string> = {
  requirements: "hld-interview",
  estimation: "cdn",
  apis: "outbox",
  balancing: "storage",
  scaling: "feed",
  replication: "ownership",
  overload: "queues",
  "disaster-recovery": "multi-region",
};
export function Guide({ topic }: { topic: string }) {
  const task = architectureFor(topic) ?? architectureFor("hld:" + related[topic.slice(4)])!;
  return (
    <>
      <details>
        <summary>Architecture reasoning and Hinglish</summary>
        <p>{guidance[topic][0]}</p>
        <p lang="hi-Latn">{guidance[topic][1]}</p>
      </details>
      <p>
        <a href={withDetour(boardPath(task.topic))}>{"Design · " + task.title} →</a>
      </p>
    </>
  );
}
export default function Library() {
  return (
    <details className="course-plan">
      <summary>Architecture studio · 17 cases</summary>
      <p>
        Start with one service. Estimate peak demand, draw the path and test a failure. For an
        independent rehearsal, take the interview before comparing designs.
      </p>
      {["Start small", "Scale reads and writes", "Operate under failure"].map((title, i) => (
        <details key={title}>
          <summary>{title}</summary>
          <ol start={i * 6 + 1}>
            {architectures.slice(i * 6, i * 6 + 6).map((t) => (
              <li key={t.id}>
                <a href={boardPath(t.topic)}>{t.title}</a> ·{" "}
                <a href={"#career/interviews/external/" + t.topic}>Interview</a>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </details>
  );
}
