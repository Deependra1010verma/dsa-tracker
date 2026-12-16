import type { Dossier } from "../api/engineering/dossier";

type Lesson = {
  title: string;
  symptom: string;
  board: Dossier;
  steps: [string, string][];
};
export const walks: Lesson[] = [
  {
    title: "The rejected loan",
    symptom:
      "A valid loan fails for one member after a cache warning. Which explanation would you test first?",
    board: {
      domain: "API",
      origin: "2026-07-21T08:03:10.000Z",
      focus: "L7",
      coverage:
        "Complete gateway and policy events for L7 and L8. D1 is a background job. Missing limits are permitted on new accounts.",
      events: [
        [0, "INFO", "L7", "edge", "POST /loans • new account"],
        [1, "INFO", "L8", "edge", "POST /loans • established account"],
        [2, "WARN", "D1", "cache", "Directory refresh delayed"],
        [4, "INFO", "L8", "policy", "limit=4 active=1"],
        [5, "INFO", "L7", "policy", "limit=null active=0"],
        [
          6,
          "ERROR",
          "L7",
          "policy",
          "IllegalStateException · policy evaluation failed",
        ],
        [8, "INFO", "L8", "edge", "201 Created"],
        [9, "ERROR", "L7", "edge", "500 Internal Server Error"],
      ],
      files: [
        {
          file: "Policy.java",
          first: 11,
          lines: [
            "boolean allowed(Integer limit, int active) {",
            "  try {",
            "    return active < limit;",
            "  } catch (RuntimeException fault) {",
            '    throw new IllegalStateException("policy evaluation failed", fault);',
            "  }",
            "}",
          ],
        },
      ],
      chain: {
        request: "L7",
        causes: [
          {
            exception: "IllegalStateException · policy evaluation failed",
            frames: [["Policy.java", 15, "allowed"]],
          },
          {
            exception: "NullPointerException · Integer.intValue() on null",
            frames: [["Policy.java", 13, "allowed"]],
          },
        ],
      },
    },
    steps: [
      [
        "Define the symptom",
        "E08 is what the caller saw. A 500 does not identify the failed operation. Compare L7 with L8. One success narrows the scope but cannot prove that every dependency is healthy.",
      ],
      [
        "Try to disprove a theory",
        "The cache warning looks tempting. Filter by L7. D1 disappears. We would need a shared dependency trace to blame its refresh. Our other theory predicts a missing limit at the policy boundary.",
      ],
      [
        "Read the cause, then the code",
        "Open the inner exception frame. Line 15 wraps the failure. At line 13, comparing an int with an Integer needs unboxing. E05 supplies null. No numeric comparison can finish.",
      ],
      [
        "Separate cause from policy",
        "This establishes the immediate failure. It does not explain why the account lacks a limit. The product permits missing limits, so silently substituting unlimited borrowing would change the contract.",
      ],
      [
        "Fix and falsify",
        "Return an explicit pending-policy result before unboxing. Replay missing, zero, equal and available limits. Verify no loan for pending policy, a refusal at the boundary and one loan below a positive limit. Keep the cache warning as a separate observation.",
      ],
    ],
  },
  {
    title: "The apparent traffic spike",
    symptom:
      "An operator counts four search starts and reports four visitors. Can these events establish that?",
    board: {
      domain: "Network",
      origin: "2026-07-21T11:00:00.000Z",
      focus: "K4",
      coverage:
        "Complete for two logical request IDs. The client reuses one ID across retries. There are no visitor identities in this sample.",
      events: [
        [0, "INFO", "K4", "client", "start attempt 1"],
        [7, "WARN", "K4", "edge", "503 overload"],
        [10, "INFO", "K5", "client", "start attempt 1"],
        [18, "INFO", "K5", "edge", "200 OK"],
        [27, "INFO", "K4", "client", "start attempt 2"],
        [35, "WARN", "K4", "edge", "503 overload"],
        [42, "WARN", "N2", "metrics", "memory usage increased"],
        [55, "INFO", "K4", "client", "start attempt 3"],
        [63, "INFO", "K4", "edge", "200 OK"],
      ],
      files: [
        {
          file: "SearchClient.java",
          first: 8,
          lines: [
            "for (int n = 1; n <= 3; n++) {",
            "  logStart(id, n);",
            "  if (search(id) != 503) break;",
            "  if (n < 3) waitMs(20);",
            "}",
          ],
        },
      ],
    },
    steps: [
      [
        "Choose the unit",
        "Search for start. Four transport attempts remain. Inspect the request IDs before treating four lines as four visits.",
      ],
      [
        "Reconstruct a path",
        "Clear the text filter and isolate K4. Compare E02 to E05 and E06 to E08. The twenty millisecond gaps fit the wait in SearchClient.java. K5 completes on its first attempt.",
      ],
      [
        "Challenge the convenient story",
        "There are two logical requests and four starts. We cannot count unique people. N2 overlaps one retry but provides no proof that memory pressure caused either refusal.",
      ],
      [
        "Ask for one discriminator",
        "Compare logical arrivals, attempts per ID and denial reasons over the same time window. If arrivals are flat while attempts rise, investigate amplification before inferring demand growth.",
      ],
      [
        "Change one condition",
        "With a single attempt per request, keep the scripted first replies. Starts fall to two and K4 loses its eventual success. Before adopting a stricter budget, compare success, tail latency and downstream load.",
      ],
    ],
  },
  {
    title: "REST · Follow a conflict",
    symptom:
      "Stock exists, yet the buyer cannot order. Does changing credentials help?",
    board: {
      focus: "R2",
      origin: "2026-08-01T09:00:00.000Z",
      domain: "API",
      coverage:
        "Independent runs start with ten pens each. Audit includes all controller entries.",
      events: [
        [0, "INFO", "R2", "security", "Buyer allowed"],
        [1, "WARN", "R1", "edge", "Challenge for anonymous caller"],
        [2, "INFO", "R2", "mvc", "Validated quantity 20"],
        [4, "INFO", "R2", "stock", "Available 10 · no reservation"],
        [6, "WARN", "R2", "advice", "Insufficient stock → 409"],
      ],
      files: [
        {
          file: "order.contract",
          first: 1,
          lines: [
            "Positive quantity required",
            "Stock must cover request",
            "Success creates one order",
          ],
        },
      ],
      provenance:
        "Synthetic demonstration of a mechanism checked in the local Spring MVC fixture.",
    },
    steps: [
      [
        "Locate the refusal",
        "Filter R2. Predict which events would be impossible if credentials were rejected. The validated request already crossed the filter.",
      ],
      [
        "Test the business rule",
        "Compare E03 with E04. A positive amount passed validation but exceeds available stock. The other challenge cannot explain this conflict.",
      ],
      [
        "Check the correction",
        "Try quantity two in a fresh run. Expect 201 and eight remaining. For zero expect a field error before stock access. Never silently change the requested amount.",
      ],
    ],
  },
  {
    title: "Spring · A surviving audit",
    symptom:
      "The order rolled back, but one audit row remains. Did rollback fail?",
    board: {
      focus: "P2",
      origin: "2026-08-02T09:00:00.000Z",
      domain: "Production",
      coverage:
        "Separate proxied beans and sufficient connections. The outer failure is unchecked.",
      events: [
        [0, "INFO", "P2", "orders", "Begin outer T1"],
        [1, "INFO", "P2", "audit", "Suspend T1 · begin T2"],
        [2, "WARN", "P3", "billing", "Receipt printer offline"],
        [3, "INFO", "P2", "audit", "Commit T2 and resume T1"],
        [5, "ERROR", "P2", "orders", "Rollback T1"],
      ],
      files: [
        {
          file: "audit.policy",
          first: 1,
          lines: [
            "Outer REQUIRED",
            "Audit REQUIRES_NEW",
            "Read committed state after both finish",
          ],
        },
      ],
      provenance:
        "Synthetic demonstration of a mechanism checked in the local Spring transaction fixture.",
    },
    steps: [
      [
        "Trace transaction IDs",
        "Isolate P2. Draw a box around each transaction. A request ID groups operations but does not promise atomicity.",
      ],
      [
        "Predict visibility",
        "At E04 the audit becomes durable. E05 undoes only T1. A surviving audit cannot prove that an order committed.",
      ],
      [
        "Change propagation",
        "Join T1 with REQUIRED and repeat. Expect neither row. Decide whether failed attempts must remain observable before choosing. Separate transactions also demand pool capacity.",
      ],
    ],
  },
  {
    title: "SQL · Missing or unknown",
    symptom:
      "Find tickets without any tag. Why does a NULL filter include two tickets?",
    board: {
      focus: "S4",
      origin: "2026-08-03T09:00:00.000Z",
      domain: "SQL",
      coverage:
        "Ticket keys 1, 2, 3. Tags have a non-null ticket key but may lack a name.",
      events: [
        [0, "INFO", "S4", "join", "1 → (1,red), (1,blue)"],
        [1, "INFO", "S4", "join", "2 → (2,NULL)"],
        [2, "WARN", "S5", "sync", "Old snapshot in another job"],
        [3, "INFO", "S4", "join", "3 → (NULL,NULL)"],
        [4, "INFO", "S4", "filter", "IDs returned 2,3"],
      ],
      files: [
        {
          file: "audit.sql",
          first: 1,
          lines: [
            "SELECT id FROM tickets",
            "LEFT JOIN tags ON ticket=id",
            "WHERE name IS NULL",
          ],
        },
      ],
      provenance:
        "Synthetic demonstration of a mechanism checked in the local PostgreSQL fixture.",
    },
    steps: [
      [
        "Draw both nulls",
        "Compare E02 with E04. One NULL came from storage. The other is padding produced by the join.",
      ],
      [
        "Find a witness",
        "Filter on the non-null child key instead. A real match must have a key. Only ticket 3 lacks one.",
      ],
      [
        "Test the anti-join",
        "Compare WHERE ticket IS NULL with NOT EXISTS on the same key. Add an unnamed tag for 3. Both results should empty even though the name remains NULL.",
      ],
    ],
  },
  {
    title: "Hibernate · After close",
    symptom:
      "A view fails while reading lines. Should the database team investigate a slow SELECT?",
    board: {
      focus: "L5",
      origin: "2026-08-04T09:00:00.000Z",
      domain: "Performance",
      coverage:
        "One existing purchase with three lines. Lazy loading outside an open session is disabled.",
      events: [
        [0, "INFO", "L5", "orm", "Loaded parent only"],
        [1, "INFO", "L5", "service", "Transaction ended and Session closed"],
        [2, "WARN", "L4", "jdbc", "Slow billing query"],
        [
          3,
          "ERROR",
          "L5",
          "view",
          "LazyInitializationException at lines.size()",
        ],
        [4, "INFO", "L5", "jdbc", "No SELECT during view rendering"],
      ],
      files: [
        {
          file: "mapping.txt",
          first: 1,
          lines: [
            "Purchase.lines lazy",
            "No prior initialization",
            "Render after service returns",
          ],
        },
      ],
      provenance:
        "Synthetic demonstration of a mechanism checked in the local Hibernate fixture.",
    },
    steps: [
      [
        "Mark the lifetime",
        "Isolate L5. Identify the last point where the collection could initialize through its original session. A transaction ending and a session closing are distinct events.",
      ],
      [
        "Predict the missing query",
        "E04 needs unloaded state, but E02 removed the session. E05 is consistent with a local failure before SQL. It says nothing about whether lines exist.",
      ],
      [
        "Fetch exactly enough",
        "Project a grouped count before leaving the service. Verify three for the populated parent and zero for an empty parent. Fetching every line to display a number wastes bandwidth.",
      ],
    ],
  },
  {
    title: "Network · Before connect",
    symptom:
      "An internal URL fails while an older client still works. Should we increase the HTTP timeout?",
    board: {
      focus: "N7",
      origin: "2026-08-05T09:00:00.000Z",
      domain: "Network",
      coverage:
        "Synthetic fresh lookup and a separate cached resolution. No fallback addresses.",
      events: [
        [0, "INFO", "N7", "dns", "Query catalog.example.test"],
        [1, "INFO", "N8", "cache", "Cached address still valid"],
        [3, "ERROR", "N7", "dns", "Resolver replied NXDOMAIN"],
        [6, "INFO", "N8", "http", "Cached route received 200"],
      ],
      files: [
        {
          file: "phases.txt",
          first: 1,
          lines: [
            "Resolve host → connect → authenticate peer → send request",
            "N7 fresh cache",
            "N8 warm cache",
          ],
        },
      ],
      provenance: "Deterministic simulation with no live service.",
    },
    steps: [
      [
        "Split the clients",
        "Compare N7 and N8. A cached answer can outlive a DNS change. One successful request cannot validate the other resolver path.",
      ],
      [
        "Name the boundary",
        "NXDOMAIN is a negative reply, unlike silence. N7 has no address for TCP. Adding HTTP wait time cannot supply one.",
      ],
      [
        "Discriminate",
        "Compare the exact name, resolver view and authoritative zone in an isolated model. Replay after cache expiry. The sample alone cannot choose between a typo and a missing record.",
      ],
    ],
  },
  {
    title: "Cross-layer · Late success",
    symptom:
      "The caller sees a gateway failure. Did the database lose the write?",
    board: {
      focus: "Z2",
      origin: "2026-08-06T09:00:00.000Z",
      domain: "Production",
      coverage:
        "Correlated observations share one synthetic clock. The gateway stops waiting without cancelling the worker.",
      events: [
        [0, "INFO", "Z2", "edge", "Forward create with business key Q"],
        [10, "INFO", "Z2", "worker", "Insert pending"],
        [20, "WARN", "Z3", "pool", "Unrelated wait"],
        [60, "ERROR", "Z2", "edge", "504 sent"],
        [74, "INFO", "Z2", "database", "Committed key Q"],
        [76, "INFO", "Z2", "worker", "Response discarded"],
      ],
      files: [
        {
          file: "delivery.txt",
          first: 1,
          lines: [
            "Deadline 60 ms",
            "One committed row for Q",
            "No automatic deduplication",
          ],
        },
      ],
      provenance: "Deterministic simulation with no live service.",
    },
    steps: [
      [
        "Separate the observers",
        "Pin E04 and E05. The commit comes fourteen milliseconds after the gateway gives up. Both reports can be true.",
      ],
      [
        "Challenge the retry",
        "Hide E05 mentally. Without a commit record, success and failure both fit. With it, repeating the create risks a duplicate.",
      ],
      [
        "Verify reconciliation",
        "Replay one late acknowledgement and one failed transaction. Check a stable key against authoritative state. Test duplicate delivery under a uniqueness rule before enabling retries.",
      ],
    ],
  },
  {
    title: "Concurrency · One remaining slot",
    symptom:
      "Two workers confirm one slot despite using an atomic counter. Which decision was shared?",
    board: {
      focus: "A",
      origin: "2026-09-01T09:00:00.000Z",
      domain: "Concurrency",
      coverage:
        "Both attempts target the same slot pool, initially one. Every update is shown.",
      events: [
        [0, "INFO", "A", "worker", "Read available 1 · allowed"],
        [1, "INFO", "B", "worker", "Read available 1 · allowed"],
        [2, "INFO", "A", "counter", "Decrement returned 0"],
        [3, "WARN", "B", "counter", "Decrement returned −1"],
      ],
      files: [
        {
          file: "reservation.java",
          first: 1,
          lines: [
            "if (available.get() > 0) {",
            "  available.decrementAndGet();",
            "  confirm();",
            "}",
          ],
        },
      ],
      provenance:
        "JDK race reproduced with a barrier. Event times are illustrative.",
    },
    steps: [
      [
        "State the invariant",
        "One slot means at most one confirmation. Compare E01 and E02 before inspecting writes. Both reads are accurate at their own instant.",
      ],
      [
        "Find the race",
        "Pin E01 and E03. B checks inside this gap. Both decrements take effect. This is a stale decision across two atomic operations, unlike a lost increment.",
      ],
      [
        "Contain and replay",
        "Pause admissions and reconcile confirmations. Reserve the last slot with compareAndSet(1,0) and confirm only on success. Force the same interleaving and require one winner. Multiple processes need a shared authority.",
      ],
    ],
  },
  {
    title: "JVM · The sawtooth",
    symptom: "GC frequency doubled. Are we retaining more live data?",
    board: {
      focus: "J",
      origin: "2026-09-02T09:00:00.000Z",
      domain: "Performance",
      coverage:
        "Same heap and collector, equal-length windows and comparable full collections. Units are MiB.",
      events: [
        [0, "INFO", "J", "heap", "Before 600 · after 160"],
        [10, "INFO", "J", "heap", "Before 610 · after 159"],
        [15, "WARN", "K", "cpu", "Sibling process throttled"],
        [20, "INFO", "J", "heap", "Before 625 · after 160"],
      ],
      files: [
        {
          file: "gc.metrics",
          first: 1,
          lines: [
            "Collections per window 2 → 4",
            "Allocation rate 80 → 160 MiB/s",
            "No pause distribution captured",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Choose comparable samples",
        "Follow J only. Plot post-collection occupancy mentally. Peaks rise but the floor stays near 160.",
      ],
      [
        "Challenge the leak diagnosis",
        "Allocation doubled, so churn is plausible. A short stable floor cannot exclude a small leak. Frequency alone cannot establish user impact.",
      ],
      [
        "Test without forcing GC",
        "Capture allocation sites and pause percentiles under matched throughput. Remove a temporary copy and compare bytes per request and tail latency. Watch the floor over a longer run.",
      ],
    ],
  },
  {
    title: "Latency · Parallel branches",
    symptom: "Two spans take 70 and 50 ms. Why does the request finish in 85?",
    board: {
      focus: "R",
      origin: "2026-09-03T09:00:00.000Z",
      domain: "Performance",
      coverage:
        "Both branches must finish. Times share a clock. The merge takes five milliseconds.",
      events: [
        [0, "INFO", "R", "edge", "Request received"],
        [10, "INFO", "R", "fanout", "Started pricing and stock"],
        [60, "INFO", "R", "stock", "Stock completed"],
        [80, "INFO", "R", "pricing", "Pricing completed"],
        [85, "INFO", "R", "edge", "Merge complete"],
      ],
      files: [
        {
          file: "trace.txt",
          first: 1,
          lines: [
            "Dispatch overhead 10 ms",
            "Parallel pricing and stock",
            "Join waits for both",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Rebuild elapsed time",
        "Pin E02 and E04. Stock runs entirely inside that 70 ms. Summing the siblings counts their overlap twice.",
      ],
      [
        "Find the critical path",
        "Hold the rest fixed. Halving stock leaves 85 ms total. Halving pricing shifts the bottleneck to stock, giving 10 + 50 + 5 = 65 ms.",
      ],
      [
        "Check the trade-off",
        "Prioritize the critical span for latency. Reducing stock work could still free capacity. Measure queueing and complete request distributions under load before choosing.",
      ],
    ],
  },
  {
    title: "Freshness · Local caches",
    symptom: "Alternating requests show two prices. Did the database revert?",
    board: {
      focus: "P",
      origin: "2026-09-04T09:00:00.000Z",
      domain: "Production",
      coverage:
        "Strong primary reads. Two independent local caches serve one key. Refresh messages are best effort.",
      events: [
        [0, "INFO", "P", "db", "Commit v4"],
        [1, "INFO", "P", "node-a", "Invalidated v3"],
        [2, "WARN", "P", "bus", "Node B disconnected"],
        [3, "INFO", "P", "node-a", "Miss loaded v4"],
        [4, "INFO", "P", "node-b", "Local hit v3"],
      ],
      files: [
        {
          file: "nodes.txt",
          first: 1,
          lines: [
            "A and B keep independent entries",
            "TTL 60 seconds",
            "No replay after disconnect",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Trace each serving node",
        "Compare E04 and E05 with E01. Two versions can coexist above one primary. The second response never reached storage.",
      ],
      [
        "Test an alternative",
        "The disconnect is suggestive. Check B’s delivery offset and cached generation before claiming the invalidation was lost. A paused handler could also be behind.",
      ],
      [
        "Recover safely",
        "Refresh the affected key with bounded concurrency. Test a disconnected subscriber, reconnect and stale TTL expiry. A fleet-wide flush could overload the primary.",
      ],
    ],
  },
  {
    title: "Resilience · Synchronized retries",
    symptom:
      "Requests arrive in waves during a brief outage. Are more users arriving?",
    board: {
      focus: "Q",
      origin: "2026-09-05T09:00:00.000Z",
      domain: "Production",
      coverage:
        "Four clients each retry one failed read once. First attempts all start together.",
      events: [
        [0, "WARN", "Q", "edge", "Four initial calls fail"],
        [50, "INFO", "Q", "meter", "No new logical arrivals"],
        [100, "WARN", "Q", "edge", "Four retry calls arrive together"],
      ],
      files: [
        {
          file: "retry.txt",
          first: 1,
          lines: [
            "Fixed delay 100 ms",
            "One retry per caller",
            "Downstream admits two calls per 10 ms bucket",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Choose the unit",
        "There are four logical reads and eight attempts. Counting transport starts would double the demand estimate.",
      ],
      [
        "Predict the burst",
        "A fixed delay preserves synchronization. All four retries compete for two admissions. Staggering to 80, 90, 100 and 110 ms would fit these buckets.",
      ],
      [
        "Bound the load",
        "Limit attempts and total time first. Simulate jitter across many seeds and measure peak attempts and useful responses. Random jitter cannot guarantee separation.",
      ],
    ],
  },
  {
    title: "Release · Compare cohorts",
    symptom:
      "The error count tripled immediately after deployment. Should the release roll back?",
    board: {
      focus: "D",
      origin: "2026-09-06T09:00:00.000Z",
      domain: "Production",
      coverage:
        "Equal time intervals. New version receives three times the traffic. Endpoint mix unknown.",
      events: [
        [0, "INFO", "D", "rollout", "Start staged promotion"],
        [2, "INFO", "D", "old", "100 requests · 2 errors"],
        [3, "WARN", "D", "new", "300 requests · 6 errors"],
      ],
      files: [
        {
          file: "cohorts.txt",
          first: 1,
          lines: [
            "Error counts include all requests",
            "No per-route breakdown",
            "No previous baseline",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Normalize exposure",
        "Divide each error count by its own volume. Both point estimates are 2%. The raw increase alone does not identify a regression.",
      ],
      [
        "Look for hidden harm",
        "A failing low-volume route can disappear in this aggregate. Compare by route and region and inspect slow successes too.",
      ],
      [
        "Make a reversible decision",
        "Hold expansion while checking the affected operations and available fallback capacity. Define an error threshold and rollback compatibility before shifting traffic.",
      ],
    ],
  },
  {
    title: "Messaging · Two envelopes",
    symptom:
      "Two publications reference one shipment. Should each create a notification?",
    board: {
      focus: "E",
      origin: "2026-09-07T09:00:00.000Z",
      domain: "Production",
      coverage:
        "The publisher preserves the business event ID across resend. The delivery envelope ID changes.",
      events: [
        [0, "INFO", "E", "outbox", "Committed shipment event E"],
        [2, "INFO", "E", "broker", "Accepted envelope 41"],
        [3, "WARN", "E", "relay", "Ack lost before marking sent"],
        [5, "INFO", "E", "broker", "Accepted envelope 42"],
      ],
      files: [
        {
          file: "delivery.txt",
          first: 1,
          lines: [
            "Envelope 41 → event E",
            "Envelope 42 → event E",
            "No consumer receipt trace",
          ],
        },
      ],
      provenance: "Synthetic worked example. No live infrastructure.",
    },
    steps: [
      [
        "Separate identities",
        "Count one business event and two accepted envelopes. E03 explains why the relay tried again. Neither acceptance proves a notification was delivered.",
      ],
      [
        "Find the stable key",
        "Deduplicating by envelope would allow both. Scope the durable event key to the consumer and operation. Check whether each independent destination still needs its own effect.",
      ],
      [
        "Verify a crash window",
        "Replay after acceptance but before the sent flag. Require one durable intent per destination. For an external send, reconcile provider state or use a supported idempotency key.",
      ],
    ],
  },
];
