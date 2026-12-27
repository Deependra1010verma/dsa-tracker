import { architectures, workload } from "../learning/architecture.js";
export const comparisons: Record<
  string,
  Record<"base" | "scale" | "change" | "defense" | "hi" | "diagnosis", string>
> = {
  "hld:hld-interview": {
    base: "POST /links stores code → URL, expiry and owner under a unique index. Retry generated collisions. GET /{code} checks expiry then returns a temporary redirect.",
    scale:
      "A viral code overwhelms one index page. Cache the mapping with a TTL bounded by expiry. Coalesce misses and reject overload before the pool fills.",
    change: "Abuse reports require global revocation in five seconds during a partition.",
    defense:
      "A long-lived browser redirect defeats revocation. Use short leases, purge edges and refuse stale redirects when the lease cannot renew. Compare lost availability with origin checks.",
    hi: "Code expire ho gaya toh cache se bhi redirect mat karo.",
    diagnosis:
      "Inspect browser redirect lifetime separately from edge TTL. Test a previously visited link after removal.",
  },
  "hld:rate-limit": {
    base: "At ingress authenticate tenant, atomically refill its bucket from elapsed time up to ten and deduct one or return 429 with retry advice. Persist tokens and last time together. The refill rate plus ten credits can exceed 100 in some rolling minutes. If the limit is hard, use a bounded exact rolling count with an atomic admit-and-record operation, measuring its state and contention costs.",
    scale:
      "Independent gateways multiply the limit. Route a key to one owner or lease bounded shares. Avoid an unbounded queue behind a hot tenant.",
    change: "Two regions must never overspend a shared budget during isolation.",
    defense:
      "Preallocate disjoint credits and fence expired owners before reassignment. Reject on exhaustion even if remote credit is idle. Compare central admission latency.",
    hi: "Har gateway ko poora quota doge toh total limit tootegi.",
    diagnosis:
      "Compare token consumption by tenant across old and new gateways. Test rolling replacement with a fixed budget.",
  },
  "hld:ownership": {
    base: "POST /holds locks event-seat rows in sorted order and checks availability in one transaction. Persist expiry, request key and holder. Confirm with a conditional update against database time.",
    scale:
      "A popular show serializes writers. Gate entry, bound wait and partition by event. Keep availability previews approximate and the claim authoritative.",
    change: "Payment succeeds after the hold expires and another user has the seat.",
    defense:
      "Fence confirmation by hold version. Preserve the later holder and issue a durable refund command keyed by payment. Reconcile delayed callbacks against the ledger.",
    hi: "Preview seat dikha sakta hai, final claim database karega.",
    diagnosis:
      "Compare hold epochs. Replay a release from the old epoch against a newly allocated seat and require zero changes.",
  },
  "hld:notifications": {
    base: "POST /reminders records recipient, due instant and request key with a pending job. A worker rechecks consent and sends a stable delivery ID. GET /status reads the durable result.",
    scale:
      "Provider throttling grows oldest-job age. Isolate providers with separate budgets, jitter retry and quarantine permanent refusals.",
    change: "The SMS provider times out after accepting and has no deduplication API.",
    defense:
      "Persist unknown status and request reconciliation. Avoid automatic duplicates for costly SMS or negotiate explicit repeat tolerance. State the residual uncertainty.",
    hi: "Timeout ka matlab delivery fail hona zaroori nahi hai.",
    diagnosis:
      "Correlate provider acknowledgments with message IDs and oldest pending age. Inject a timeout after provider acceptance.",
  },
  "hld:storage": {
    base: "POST /uploads checks membership and issues a scoped upload. Store owner, object key, checksum and state. Verify the immutable object before atomically publishing its version. Authorize downloads.",
    scale:
      "Proxying large bodies saturates app bandwidth. Use resumable direct uploads, short signed reads and orphan cleanup with a grace period.",
    change: "Remove access to an already issued link within ten seconds.",
    defense:
      "An offline signature cannot learn revocation. Require an online edge check or short renewable leases. Fail closed on stale policy. Already downloaded bytes cannot be recalled.",
    hi: "Upload complete hone se pehle version publish mat karo.",
    diagnosis:
      "Compare finalize time with durable object verification. Crash between upload and publication and verify cleanup cannot delete an active object.",
  },
  "hld:streaming": {
    base: "POST /rooms/id/messages deduplicates sender nonce and assigns room sequence transactionally. Persist room, sequence and body. Push after commit and resume GET after last seen sequence.",
    scale:
      "A large room strains fan-out. Keep a single sequencer per room and partition delivery workers by recipient. Fill gaps from history before advancing a cursor.",
    change: "Devices reconnect after retention expires and request an old cursor.",
    defense:
      "Return an explicit history gap and a new snapshot boundary. Track per-device cursors. A new snapshot can restore current room state. If every message is required, retrieve it from permitted archival storage or report the unrecoverable gap. Longer retention adds storage and needs a deletion policy.",
    hi: "Room ke andar order rakho, har room ko ek line mein mat lagao.",
    diagnosis:
      "Trace sender nonce through server commit and retry. Return the original sequence for a duplicate and merge by stable ID.",
  },
  "hld:feed": {
    base: "Store posts by author and timestamp plus ID. GET /feed merges recent posts for followed authors using a cursor with a tie breaker. Start with indexed reads.",
    scale:
      "High fan-in makes reads costly. Materialize ordinary inboxes asynchronously and merge high-fan-out authors at read time. Deduplicate by post ID.",
    change: "Private posts must disappear immediately after unfollow.",
    defense:
      "Recheck authorization at serving time against current membership. Purge derived entries later. Deny on policy uncertainty and measure added read cost.",
    hi: "Purana inbox permission ka proof nahi hai.",
    diagnosis:
      "Compare oldest age by author and recipients per post. Cut over a large account to pull and verify no feed gap at the transition cursor.",
  },
  "hld:cdn": {
    base: "Write source to object storage. A job produces immutable segments and publishes a playlist version only after verification. GET playlist resolves the version then the player requests edge segments.",
    scale:
      "Cold premieres saturate origin egress. Warm popular segments, collapse misses and measure bytes per second at origin versus edge.",
    change: "One rendition corrupts after partial rollout while old clients still play.",
    defense:
      "Stop advertising the bad version and roll back the manifest. Retain old segments through the playback window. Immutable URLs trade storage for safe rollback.",
    hi: "Playlist tab badlo jab uske saare segments mil rahe hon.",
    diagnosis:
      "Weight misses by segment bytes. Compare request hit rate and byte hit rate per rendition during a cold start.",
  },
  "hld:partitioning": {
    base: "Update driver cell and timestamp. POST /trips probes neighboring cells and conditionally changes driver status from idle to assigned with a unique trip ID. Confirm only after commit.",
    scale:
      "Airport cells overload. Subdivide dense cells and merge nearby candidates. Refine by distance and let the authoritative driver row settle races.",
    change: "Drivers cross cell boundaries while a region loses connectivity.",
    defense:
      "Use a fenced transfer of assignment ownership. Reject conflicting claims while ownership is unclear. Stale indexes reduce matches but cannot authorize trips.",
    hi: "Location approximate chalegi, assignment ka owner fix rakho.",
    diagnosis:
      "Compare successful conditional writes against discovery results. Race two trips and require exactly one committed owner.",
  },
  "hld:sagas": {
    base: "A modular service handles POST /orders with a request key. Lock stock rows in order, reserve all lines and create a pending order atomically. Authorize payment outside the lock.",
    scale:
      "Long payment delays tie up stock. Expire reservations by version and reconcile pending attempts. Separate inventory only when ownership or load demands it.",
    change: "Inventory becomes a remote warehouse that can accept only some lines.",
    defense:
      "Implement a saga with durable per-line reservation IDs. Compensate accepted lines on refusal and void authorization. Record compensation failures for repair. Shipping waits for all confirmations.",
    hi: "Partial stock mili toh pehle wali reservation release karni padegi.",
    diagnosis:
      "Audit outstanding reservations against cancelled orders. Retry release by reservation ID and reject stale compensation for a later order.",
  },
  "hld:outbox": {
    base: "POST /transfers validates currency and integer minor units. In one SQL transaction lock accounts in order, check funds, append balanced entries and a request fingerprint, then append dispatch intent.",
    scale:
      "Duplicate callbacks race settlement. Use unique provider event IDs and allowed state transitions. Retry publication separately from ledger changes.",
    change: "A partner reverses yesterday’s settled transfer.",
    defense:
      "Post a linked compensating entry with its own key. Keep original history and reconcile totals per currency. Never rewrite the old balance silently.",
    hi: "Ledger mein purani entry mat mitao, reversal alag record karo.",
    diagnosis:
      "Compare the ledger key, outbox event ID and provider receipts. Crash after send before checkpoint. A stable provider idempotency key can prevent a second external effect if supported. Otherwise record unknown outcomes and reconcile against provider evidence or an explicit duplicate policy. A local consumer receipt alone cannot prove the remote effect happened once.",
  },
  "hld:cache": {
    base: "Normalize input consistently. GET /suggest reads a prefix index ordered by score and stable phrase ID. Track locale, phrase and count in a source table.",
    scale:
      "Short prefixes dominate. Precompute bounded top lists and cache by locale, prefix and index version. Rebuild in the background and swap versions atomically.",
    change: "A sensitive phrase must disappear before the next rebuild.",
    defense:
      "Apply a current suppression list before responding and overfetch candidates. Fail closed for affected locales if policy is unavailable. Rebuilding faster alone leaves stale copies.",
    hi: "Ranking late chalegi, blocked word turant hatna chahiye.",
    diagnosis:
      "Inspect cache key dimensions and normalization. Alternate identical prefixes in two locales after a version swap.",
  },
  "hld:invalidation": {
    base: "GET product checks a bounded local cache then reads versioned rows on miss. Evict on commit, expire entries and keep checkout on the primary.",
    scale:
      "As replicas multiply, use shared cache shards with virtual nodes. Compare key version before filling and bound parallel origin reads. A single hot key may still saturate a shard.",
    change: "A node leaves during a synchronized TTL expiry.",
    defense:
      "Stagger expiry, collapse loads per key, cap origin concurrency and remap only affected ranges. Serve stale descriptions within policy and refuse stale price quotes.",
    hi: "Ek hi key ke liye hazaar database calls mat bhejo.",
    diagnosis:
      "Draw read, commit, invalidate and fill timestamps. Keep a version fence across deletion or revalidate before publishing the fill.",
  },
  "hld:queues": {
    base: "POST /jobs stores due time, owner and parameters. A polling worker claims indexed due rows with a lease and attempt number. Commit outputs by job ID before marking completion.",
    scale:
      "Midnight bursts starve smaller tenants. Dispatch bounded batches through fair tenant queues and monitor oldest due time. Quarantine malformed jobs.",
    change: "A paused worker resumes after its lease was reassigned.",
    defense:
      "Require a monotone fencing token at the output store. Ignore obsolete completion and use a stable effect key. Longer leases reduce churn but slow recovery.",
    hi: "Lease khatam ho toh purana worker result publish na kare.",
    diagnosis:
      "Compare committed output and completion checkpoint. Restart after output write and require one visible result.",
  },
  "hld:observability": {
    base: "POST /batches accepts source ID, sequence and timestamps. Buffer bounded batches, append raw events and index service plus time. Aggregate counters separately from sampled logs.",
    scale:
      "High-cardinality request IDs exhaust memory. Keep them in logs, limit metric labels and roll cold data to cheaper objects.",
    change: "A region disconnects for thirty minutes with limited local disk.",
    defense:
      "Reserve a spool for critical counters and shed low-priority logs first. Bound retries and expose dropped counts through an independent path. Replay with stable batch keys.",
    hi: "Har request ko metric label banaoge toh memory bhar jayegi.",
    diagnosis:
      "Inspect missing heartbeats and ingestion delay. Compare independent probes and treat absent sources as unknown.",
  },
  "hld:reliability": {
    base: "Append purchases keyed by event ID and event time. Start with indexed SQL buckets and a unique constraint. GET /counts returns bucket, count and revision.",
    scale:
      "Repeated scans grow expensive. Partition by store, aggregate incremental windows and checkpoint state with input positions. Send revisions as upserts.",
    change: "An offline branch uploads a full day of transactions.",
    defense:
      "Backfill affected windows from durable history and atomically switch revisions. Label incomplete intervals. Compare exact deduplication state with approximate estimates.",
    hi: "Late purchase ko upload wale minute mein mat jodo.",
    diagnosis:
      "Compare event IDs and sink revisions. Replay a fixed window twice and check that outputs replace instead of accumulate.",
  },
  "hld:multi-region": {
    base: "Keep POST /receipts and owner-scoped reads with PostgreSQL as the arbiter. Match the original fingerprint on retry. Commit receipt and outbox together. Inspect pool wait before adding stateless Spring instances.",
    scale:
      "Race equal keys and expect one creation. Use version-aware cache fills or bypass sensitive reads. Crash after Kafka publication and replay by event ID. Bound downstream attempts and quarantine invalid payloads.",
    change:
      "A region disappears. Require zero lost acknowledged receipts and restored writes within ten minutes. Explain what cannot be guaranteed during isolation.",
    defense:
      "Asynchronous standby alone cannot promise zero loss. Require cross-region durable agreement before acknowledging, fence stale writers and rehearse promotion with replay reconciliation. Reject writes without quorum. Price added latency against renegotiating RPO.",
    hi: "Do regions mein bina coordination ke same receipt accept mat karo.",
    diagnosis:
      "Compare owner and version across both caches. Force a late fill after eviction and require version fencing or primary reads until coherence is available.",
  },
};
export const architectureBriefs = Object.fromEntries(
  architectures.map((c) => {
    const a = comparisons[c.topic];
    return [
      c.topic,
      {
        mode: "System design" as const,
        area: "System design · " + c.title,
        stem: c.stem,
        acceptance: [
          workload(c),
          "Clarify a constraint and a measurable objective. Estimate average and peak QPS. Name the first bottleneck.",
          "Specify an API, key, invariant and request path. Explain failure recovery, cost and a simpler alternative.",
        ],
        options: [
          ["Start with the critical write", a.base],
          ["Start with the busiest read", a.scale],
          ["Start with the failure boundary", a.diagnosis],
        ] as [string, string][],
        discussion: true,
        miss: -1,
        hint: "Choose one customer action. What is promised when the service acknowledges it?",
        runHint:
          "Trace the boundary between durable and derived data. Where would a retry repeat a side effect?",
        change:
          a.change +
          " Which guarantee changes? Defend your design to an engineer, then explain the impact and fallback to the customer in two sentences.",
        changeHint:
          "Draw a timeline with one missing acknowledgment. State who can safely make progress.",
        comparison: a.defense + " " + a.hi,
        repair: "Identify a claim you could disprove with a failure drill and describe its rollback.",
        reference: [a.base, a.scale, a.defense, a.hi].join("\n\n"),
      },
    ];
  }),
);
