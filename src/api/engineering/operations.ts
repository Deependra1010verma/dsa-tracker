import type { BackendTrack } from "./backend.js";
// Synthetic author cases. The server releases the comparison only after submission.
export const operations = {
  progress: {
    path: "Concurrency and progress",
    skill: "os:deadlock",
    requires: ["os:sync", "os:threads"],
    goal: "Use ownership and queued work to explain a loss of progress.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Frozen transfers",
      brief:
        "Two transfers stop completing. A dashboard reports contention. Determine whether either worker can finish unaided.",
      code: "One JVM · two exclusive ReentrantLocks · blocking acquisition",
      trace: "Frozen transfers · synthetic replay",
      board: {
        domain: "Concurrency",
        origin: "2026-11-11T10:00:00.000Z",
        focus: "T1",
        coverage:
          "The second snapshot covers all owners. Each worker releases its first lock only after obtaining both. No timeout or external interrupt.",
        events: [
          [0, "INFO", "T1", "worker", "Held account A"],
          [1, "INFO", "T2", "worker", "Held account B"],
          [2, "INFO", "T1", "lock", "Requested B"],
          [3, "INFO", "T2", "lock", "Requested A"],
          [5, "WARN", "T3", "worker", "Waiting for A without holding a lock"],
          [50, "ERROR", "T1", "watch", "No completed transfers"],
        ],
        files: [
          {
            file: "workers.dump",
            first: 1,
            lines: [
              "Two successive thread samples agree",
              "T1 WAITING lock B owned by T2 at transfer",
              "T2 WAITING lock A owned by T1 at transfer",
              "T3 WAITING lock A owned by T1 at balance",
            ],
          },
        ],
        claims: [
          "A closed ownership cycle prevents progress",
          "T3 owns both locks",
          "Long GC pauses alone explain the stop",
        ],
        provenance:
          "JDK 21 mechanism reproduced. Thread snapshots are synthetic.",
      },
      probe: [
        "Which conclusion is supported for T1?",
        "Workers in the smallest closed wait cycle",
      ],
      expected: [1, 2],
      hint: "Draw one arrow from each waiter to its owner. Which arrows lead back?",
      explanation:
        "E01 and E02 identify owners. E03 and E04 close a cycle. E05 joins the queue but no arrow returns to T3. Waiting state alone would be inconclusive.",
      alternative:
        "Pause conflicting transfers and preserve dumps. Reconcile partially executed work before recovery. Order acquisitions by immutable account ID and treat a self-transfer separately.",
      verify:
        "Force opposite transfers to overlap. Assert bounded completion and conserved total balances. Vary account order and include the same key twice.",
      reflection:
        "Why would adding another blocked reader change impact without changing the cycle?",
      repair: [
        "Follow ownership in both directions.",
        "Exclude incoming edges from outside the loop.",
      ],
      model: {
        name: "Acquisition discipline",
        labels: ["Closed cycle", "Progress possible"],
        values: [
          ["Opposing first locks held", "Yes", "No"],
          ["Consistent total order", "No", "Yes"],
        ],
      },
    },
    return: {
      title: "Workers waiting for their own queue",
      brief:
        "Two exports hang, yet the lock detector finds no owner cycle. Inspect the executor before proposing more threads.",
      code: "Fixed pool of two · unbounded FIFO queue · no other executor",
      trace: "Workers waiting for their own queue · synthetic replay",
      board: {
        domain: "Concurrency",
        origin: "2026-11-12T10:00:00.000Z",
        focus: "U1",
        coverage:
          "Each parent blocks until its own child finishes. No work stealing, timeout or cancellation. The listed jobs account for the whole pool.",
        events: [
          [0, "INFO", "U1", "pool", "Parent takes worker one"],
          [1, "INFO", "U2", "pool", "Parent takes worker two"],
          [2, "INFO", "U1", "submit", "Child C1 queued"],
          [3, "INFO", "U2", "submit", "Child C2 queued"],
          [4, "WARN", "U3", "io", "Slow file read on separate executor"],
          [70, "WARN", "U1", "pool", "No queue movement"],
        ],
        files: [
          {
            file: "pool.dump",
            first: 1,
            lines: [
              "worker-1 Future.get(C1) WAITING",
              "worker-2 Future.get(C2) WAITING",
              "queued C1 and C2 require this pool",
              "active=2 maximum=2",
            ],
          },
        ],
        claims: [
          "The file read holds both workers",
          "A Java monitor cycle was detected",
          "Blocking parents occupy the slots their children require",
        ],
        provenance:
          "JDK 21 mechanism reproduced. Thread snapshots are synthetic.",
      },
      probe: [
        "Which conclusion is supported for U1?",
        "Child tasks queued without a worker",
      ],
      expected: [3, 2],
      hint: "A future can depend on a task that has never started.",
      explanation:
        "E01–E04 place both parents on workers before either child runs. Waiting does not release executor capacity. E05 concerns another pool.",
      alternative:
        "Stop admitting more blocking parents. Drain or cancel safely with idempotent recovery. Compose completion asynchronously or isolate bounded child work. Extra threads only shift the threshold.",
      verify:
        "Run two synchronized parents against two slots. Confirm both children are queued. Repeat with nonblocking composition and check completion and cancellation.",
      reflection: "What dependency would a lock-only detector miss?",
      repair: [
        "Map each future to its executor.",
        "Separate waiting parents from queued children.",
      ],
      model: {
        name: "Parent behavior in two slots",
        labels: ["Slots held while waiting", "Children can start"],
        values: [
          ["Block both", "2", "No"],
          ["Return continuations", "0", "Yes"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Force opposite transfers to overlap. Assert bounded completion and conserved total balances. Vary account order and include the same key twice.",
    starter:
      "Keep a baseline, change one variable and record the outcome. Why would adding another blocked reader change impact without changing the cycle?",
  },
  runtime: {
    path: "JVM diagnostics",
    skill: "java:reachability",
    requires: ["java:collections", "os:threads"],
    goal: "Compare retained payloads with CPU samples before choosing a JVM intervention.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Completed previews remain live",
      brief:
        "Heap peaks trigger a leak alert. Decide whether the sample identifies unnecessary retention or just rapid allocation.",
      code: "Each finished preview has one unique 1024-byte payload. There is no reuse requirement.",
      trace: "Completed previews remain live · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-13T10:00:00.000Z",
        focus: "J1",
        coverage:
          "Snapshots follow full collections under equal load. Only completed jobs count. Report payload bytes alone. Exclude object headers and map overhead.",
        events: [
          [0, "INFO", "J1", "heap", "After GC · 16 completed payloads"],
          [10, "WARN", "J2", "gc", "Separate JVM had long pause"],
          [20, "INFO", "J1", "heap", "After GC · 32 completed payloads"],
          [40, "INFO", "J1", "heap", "After GC · 48 completed payloads"],
          [
            41,
            "INFO",
            "J1",
            "roots",
            "Static completed map is sole strong path to these arrays",
          ],
        ],
        files: [
          {
            file: "roots.txt",
            first: 1,
            lines: [
              "Class → static completed → values → byte[]",
              "On completion put(jobId, payload)",
              "Job IDs unique · no remove or expiry",
            ],
          },
        ],
        claims: [
          "Peak allocation proves the collector is broken",
          "The map keeps obsolete payloads reachable",
          "The pause in J2 prevented collection on J1",
        ],
        provenance:
          "JDK payload counts checked. Heap and GC observations simulated.",
      },
      probe: [
        "Which conclusion is supported for J1?",
        "Last snapshot payload bytes held by this map",
      ],
      expected: [2, 49152],
      hint: "Compare the floors after collection and the paths to roots.",
      explanation:
        "E01, E03 and E04 show growth after collection. E05 explains why these completed buffers survive. The trace supports a retention defect but does not account for every heap byte.",
      alternative:
        "Bound admissions under pressure. Release entries on every terminal path after consumers finish. More heap delays exhaustion without removing this reference.",
      verify:
        "Replay successes, cancellations and errors. Check map size and retained paths after repeated batches. Track allocation rate and pause time independently.",
      reflection: "What if a documented replay window required recent results?",
      repair: [
        "Look for a strong path after the useful lifetime.",
        "Multiply live payload count by bytes per array.",
      ],
      model: {
        name: "End-of-batch cleanup",
        labels: ["Map entries", "Payload bytes reachable via map"],
        values: [
          ["Keep all", "48", "49152"],
          ["Remove completed", "0", "0"],
        ],
      },
    },
    return: {
      title: "Busy process, quiet queue",
      brief:
        "The process uses nearly a core. Several threads appear runnable. Decide where to profile first without assuming an infinite loop.",
      code: "Same process and stable thread IDs · one second sample",
      trace: "Busy process, quiet queue · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-14T10:00:00.000Z",
        focus: "P7",
        coverage:
          "Cumulative CPU counters are milliseconds per thread. Worker samples include native I/O. Counters are comparable across endpoints.",
        events: [
          [0, "INFO", "P7", "sample", "Parser CPU 120 · socket 500 · GC 20"],
          [200, "WARN", "P8", "watch", "Separate JVM backlog rising"],
          [400, "INFO", "P7", "stack", "Parser in normalize · socket in read"],
          [800, "INFO", "P7", "stack", "Parser in normalize · socket in read"],
          [1000, "INFO", "P7", "sample", "Parser CPU 940 · socket 510 · GC 60"],
        ],
        files: [
          {
            file: "threads.txt",
            first: 1,
            lines: [
              "parser RUNNABLE Parser.normalize",
              "socket RUNNABLE Native.read",
              "No per-input progress counter collected",
            ],
          },
        ],
        claims: [
          "The parser consumed most measured CPU but progress is unknown",
          "Both runnable threads consumed equal CPU",
          "The samples establish a permanent infinite loop",
        ],
        provenance: "Simulated CPU counters and stack samples.",
      },
      probe: [
        "Which conclusion is supported for P7?",
        "Parser CPU increase in milliseconds",
      ],
      expected: [1, 820],
      hint: "Subtract cumulative counters before interpreting a sampled stack.",
      explanation:
        "E01 to E05 gives 820 parser, 10 socket and 40 GC milliseconds. E03 and E04 locate a candidate hot path. A runnable native read can use little CPU. Repeated samples cannot distinguish large valid work from a spin.",
      alternative:
        "Cap expensive inputs temporarily if safe. Compare progress and CPU per byte on bounded fixtures before changing parser logic.",
      verify:
        "Replay small and pathological valid inputs. Check termination, output equivalence, CPU per item and cancellation. Profile multiple windows.",
      reflection:
        "Would a higher request rate alone explain a constant cost per byte?",
      repair: [
        "Use CPU deltas alongside stack samples.",
        "Subtract the initial thread counter, not wall time.",
      ],
      model: {
        name: "Same sampled frame",
        labels: ["Progress counter", "Supported interpretation"],
        values: [
          ["Increasing", "100 more items", "Productive work observed"],
          ["Flat", "0 more items", "Investigate possible spin"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Replay successes, cancellations and errors. Check map size and retained paths after repeated batches. Track allocation rate and pause time independently.",
    starter:
      "Keep a baseline, change one variable and record the outcome. What if a documented replay window required recent results?",
  },
  tail: {
    path: "API performance",
    skill: "hld:requirements",
    requires: ["net:http", "spring:metrics"],
    goal: "Reconstruct a tail percentile and test which resource limits useful throughput.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "A quiet median",
      brief:
        "A search dashboard reports a healthy median. Reconstruct the fleet p95 before declaring the release healthy.",
      code: "Nearest rank · sort all requests and use ceil(0.95 × count), starting at one",
      trace: "A quiet median · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-15T10:00:00.000Z",
        focus: "F1",
        coverage:
          "All 100 successful requests in the same interval. Durations are exact and include the entire gateway path.",
        events: [
          [0, "INFO", "F1", "east", "90 requests at 20 ms"],
          [1, "WARN", "F2", "batch", "Long offline export"],
          [2, "INFO", "F1", "west", "4 requests at 40 ms"],
          [3, "INFO", "F1", "west", "5 requests at 360 ms"],
          [4, "INFO", "F1", "west", "1 request at 900 ms"],
        ],
        files: [
          {
            file: "window.metrics",
            first: 1,
            lines: [
              "Objective p95 ≤ 250 ms",
              "East and west counts are disjoint",
              "No segment traces available",
            ],
          },
        ],
        claims: [
          "The median certifies the tail objective",
          "A west database fault is established",
          "Fleet p95 breaches the objective and the slow samples are in west",
        ],
        provenance: "Synthetic load. Arithmetic checked offline.",
      },
      probe: [
        "Which conclusion is supported for F1?",
        "Fleet p95 in milliseconds",
      ],
      expected: [3, 360],
      hint: "Accumulate request counts across both regions. Which bucket contains rank 95?",
      explanation:
        "E01 plus E03 reaches 94. E04 covers ranks 95 through 99. E05 is the maximum. Region narrows the search but workload mix could differ.",
      alternative:
        "Pause expansion and compare matched requests by route, payload and region. Confirm spare capacity before shifting traffic. Avoid averaging region percentiles.",
      verify:
        "Reduce one 360 ms request to 40 in the model. Rank 95 moves to 40 while the worst request stays at 900. Check errors and higher percentiles too.",
      reflection:
        "Could shedding slow requests improve the success-only metric while hurting users?",
      repair: [
        "Pool exact distributions before computing ranks.",
        "Find the first cumulative count at least 95.",
      ],
      model: {
        name: "Requests moved from 360 to 40 ms",
        labels: ["Fleet p95", "Maximum"],
        values: [
          ["None", "360 ms", "900 ms"],
          ["One", "40 ms", "900 ms"],
        ],
      },
    },
    return: {
      title: "More workers, same throughput",
      brief:
        "An API adds workers but the backlog keeps growing. Bound throughput using the constrained resource.",
      code: "Each request occupies one of four exclusive permits for exactly 200 ms. Continuous demand.",
      trace: "More workers, same throughput · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-16T10:00:00.000Z",
        focus: "G2",
        coverage:
          "All permits stay busy. No queue abandonment. Steady arrivals 27 per second. Other work can overlap. No batching.",
        events: [
          [0, "INFO", "G2", "limits", "Four permits in use · queue 10"],
          [1, "WARN", "G3", "jobs", "Batch CPU peaked on separate host"],
          [10, "INFO", "G2", "api", "Threads increased from 8 to 16"],
          [
            1010,
            "INFO",
            "G2",
            "meter",
            "27 arrivals and 20 completions in interval",
          ],
          [2010, "WARN", "G2", "meter", "Queue growing · host CPU 32 percent"],
        ],
        files: [
          {
            file: "permit.metrics",
            first: 1,
            lines: [
              "Permit occupancy 1.0",
              "Hold duration 0.2 seconds",
              "One permit per request",
              "No waiting inside permit acquisition counted as hold",
            ],
          },
        ],
        claims: [
          "More threads guarantee lower latency",
          "The permit stage limits capacity below arrivals",
          "CPU is established as the sole bottleneck",
        ],
        provenance: "Synthetic load. Arithmetic checked offline.",
      },
      probe: [
        "Which conclusion is supported for G2?",
        "Ideal permit ceiling in requests per second",
      ],
      expected: [2, 20],
      hint: "Compute completions per permit before multiplying.",
      explanation:
        "Each permit completes five holds per second. E01 fixes capacity at four and E04 confirms the ceiling. Seven requests per second accumulate under these assumptions.",
      alternative:
        "Limit admissions while measuring hold time. Move unrelated work outside the permit if safe. Raise concurrency only after validating downstream headroom.",
      verify:
        "Replay a steady 27/s with 200 and 100 ms holds. Measure queue slope, rejections and dependency latency. The ceiling is an upper bound.",
      reflection:
        "Why can measured throughput remain at 27 when theoretical capacity reaches 40?",
      repair: [
        "Start with the saturated stage.",
        "Convert milliseconds to seconds before division.",
      ],
      model: {
        name: "Permit hold",
        labels: ["Ceiling per second", "Demand fits"],
        values: [
          ["200 ms", "20", "No"],
          ["100 ms", "40", "Yes"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Reduce one 360 ms request to 40 in the model. Rank 95 moves to 40 while the worst request stays at 900. Check errors and higher percentiles too.",
    starter:
      "Keep a baseline, change one variable and record the outcome. Could shedding slow requests improve the success-only metric while hurting users?",
  },
  freshness: {
    path: "Data freshness",
    skill: "hld:invalidation",
    requires: ["hld:cache", "db:transactions"],
    goal: "Locate a stale read using commit, fill and replay boundaries.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Yesterday after eviction",
      brief:
        "A price update evicts the cache successfully. A subsequent read still shows the old price. Follow the key through the miss.",
      code: "Cache-aside with unconditional fills · authoritative primary reads only",
      trace: "Yesterday after eviction · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-17T10:00:00.000Z",
        focus: "K",
        coverage:
          "All operations for item K shown. Versions increase by one. No replica or hidden writer.",
        events: [
          [0, "INFO", "K", "reader", "Cache miss · loaded primary version 7"],
          [2, "INFO", "K", "writer", "Committed version 8"],
          [3, "INFO", "K", "cache", "Eviction completed"],
          [4, "WARN", "Z", "cache", "Refresh failed for item Z"],
          [6, "INFO", "K", "reader", "Installed earlier load v7"],
          [9, "INFO", "K", "cache", "Hit served v7"],
        ],
        files: [
          {
            file: "fill.trace",
            first: 1,
            lines: [
              "miss → read → pause → put",
              "writer commits before evict",
              "No generation check",
            ],
          },
        ],
        claims: [
          "An in-flight read refilled stale data after eviction",
          "The eviction never executed",
          "The primary lost its commit",
        ],
        provenance: "Modeled versions and timing. No live replica.",
      },
      probe: [
        "Which conclusion is supported for K?",
        "Version served at the last hit",
      ],
      expected: [1, 7],
      hint: "Trace the age of the loaded value separately from when it entered the cache.",
      explanation:
        "E01 predates E02. E03 removes cached state but cannot cancel the paused read. E05 installs its earlier value. E06 explains the observation without replica lag.",
      alternative:
        "Bypass this key if primary capacity allows. Retain a generation token across invalidation and conditionally install only against the unchanged generation. A plain delete loses the comparison point.",
      verify:
        "Pause a miss, commit and invalidate, then release the fill. Verify rejection and reload. Test concurrent valid fills and token expiry.",
      reflection: "Why can another unconditional eviction still race?",
      repair: [
        "Order the primary read against invalidation.",
        "Use the value actually installed, not the latest database version.",
      ],
      model: {
        name: "Late fill rule",
        labels: ["Installed old value", "Next read after reload if needed"],
        values: [
          ["Unconditional", "Yes", "7"],
          ["Generation checked", "No", "8"],
        ],
      },
    },
    return: {
      title: "A saved profile rolls back on screen",
      brief:
        "The writer receives a successful commit. A cache-bypassed read briefly returns the previous profile. Separate durability from visibility.",
      code: "One ordered log · follower applies in order · time in ms",
      trace: "A saved profile rolls back on screen · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-18T10:00:00.000Z",
        focus: "S2",
        coverage:
          "The reader opens a fresh snapshot on the follower. The only change to this key commits at position 52. Shared clock.",
        events: [
          [0, "INFO", "S2", "primary", "Position 52 committed"],
          [4, "INFO", "S2", "replica", "Received 52 · applied 51"],
          [6, "WARN", "S3", "cache", "Another key expired"],
          [
            10,
            "INFO",
            "S2",
            "read",
            "Bypass cache · follower returned previous value",
          ],
          [35, "INFO", "S2", "replica", "Applied position 52"],
          [38, "INFO", "S2", "read", "New snapshot returned updated profile"],
        ],
        files: [
          {
            file: "replication.txt",
            first: 1,
            lines: [
              "Commit token 52",
              "Follower receive and apply are separate",
              "No failover during sample",
            ],
          },
        ],
        claims: [
          "The write was permanently lost",
          "The follower received the entry before it was visible",
          "Stale cache content was served",
        ],
        provenance: "Modeled versions and timing. No live replica.",
      },
      probe: [
        "Which conclusion is supported for S2?",
        "Commit to apply interval in ms",
      ],
      expected: [2, 35],
      hint: "Which watermark matters for a fresh read?",
      explanation:
        "E02 distinguishes receipt from application. E04 precedes E05. E06 shows convergence. The sample cannot identify why apply was delayed.",
      alternative:
        "Route read-your-write requests to the primary or wait for the applied token with a bounded fallback. Reserve capacity for redirected reads.",
      verify:
        "Hold apply at 51 after receipt. Test a token-aware reader before and after release. Keep a long-lived snapshot as a separate control.",
      reflection:
        "Why might a refreshed replica still serve old data inside an earlier transaction?",
      repair: [
        "Compare visibility to the applied watermark.",
        "Measure from commit to apply, excluding the next read.",
      ],
      model: {
        name: "Follower token at new snapshot",
        labels: ["Can serve token 52", "Action"],
        values: [
          ["51", "No", "Wait or redirect"],
          ["52", "Yes", "Read locally"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Pause a miss, commit and invalidate, then release the fill. Verify rejection and reload. Test concurrent valid fills and token expiry.",
    starter:
      "Keep a baseline, change one variable and record the outcome. Why can another unconditional eviction still race?",
  },
  cascade: {
    path: "Dependency resilience",
    skill: "spring:resilience",
    requires: ["net:timeouts", "net:http"],
    goal: "Trace amplified traffic and evaluate a recovery decision without overloading a dependency.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Three retries or nine calls",
      brief:
        "An optional recommendation service stalls and a separate cart route starts failing. Bound downstream work for batch R9.",
      code: "Two logical reads. Gateway makes up to three total attempts per read. Each invokes a client with three total attempts.",
      trace: "Three retries or nine calls · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-19T10:00:00.000Z",
        focus: "R9",
        coverage:
          "All attempts fail, retries are sequential within each layer, no deadline cuts them short. Both routes use the same bounded admission pool.",
        events: [
          [
            0,
            "INFO",
            "R9",
            "edge",
            "Two logical recommendation reads admitted",
          ],
          [
            1,
            "INFO",
            "R9",
            "gateway",
            "Retryable errors · six client invocations total",
          ],
          [3, "WARN", "C4", "cart", "Shared admission slots exhausted"],
          [
            4,
            "WARN",
            "R9",
            "client",
            "Every invocation exhausted its three calls",
          ],
          [8, "INFO", "R9", "meter", "Zero useful recommendation replies"],
        ],
        files: [
          {
            file: "attempts.conf",
            first: 1,
            lines: [
              "Gateway retries after first = 2",
              "Client retries after first = 2",
              "Optional enrichment shares cart capacity",
            ],
          },
        ],
        claims: [
          "Only six downstream attempts occurred",
          "Nested retries amplified load but the original failure is unresolved",
          "The cart is proven to have caused the outage",
        ],
        provenance: "Deterministic dependency simulation. No live calls.",
      },
      probe: [
        "Which conclusion is supported for R9?",
        "Total downstream calls for R9",
      ],
      expected: [2, 18],
      hint: "Expand a single client invocation before multiplying by gateway attempts.",
      explanation:
        "E01 and E02 give six invocations. E04 expands each to three calls. E03 shows concurrent saturation but does not isolate which route occupied every slot.",
      alternative:
        "Shed optional enrichment first. Give one layer the retry budget with a deadline, jitter and isolation. Verify safe repeat semantics before retrying writes.",
      verify:
        "Repeat two failed reads with client retries disabled. Expect six calls. Track cart admissions and useful responses under recovery.",
      reflection:
        "Why would jitter alone leave the worst-case count unchanged?",
      repair: [
        "Separate logical reads from attempts at each layer.",
        "Include the original call at both layers.",
      ],
      model: {
        name: "Client retries after first",
        labels: ["Calls for two reads", "Useful replies during outage"],
        values: [
          ["Two", "18", "0"],
          ["Zero", "6", "0"],
        ],
      },
    },
    return: {
      title: "Recovery probe pileup",
      brief:
        "A breaker stays open after a health signal turns green. Determine what reached the dependency.",
      code: "Breaker opens at t=0 and enters half-open at t=50. One trial permitted. Failed trial reopens for 50 ms.",
      trace: "Recovery probe pileup · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-20T10:00:00.000Z",
        focus: "B3",
        coverage:
          "Window starts with breaker open. Trial slot is exclusive until completion. No retries. The separate health endpoint does no business work.",
        events: [
          [0, "INFO", "B3", "breaker", "Call rejected locally"],
          [41, "INFO", "H1", "health", "Health endpoint returned OK"],
          [50, "INFO", "B3", "trial", "One business call forwarded"],
          [
            51,
            "WARN",
            "B3",
            "breaker",
            "Second arrival rejected while trial active",
          ],
          [60, "ERROR", "B3", "trial", "Forwarded call failed"],
          [70, "WARN", "B3", "breaker", "Next arrival short-circuited"],
        ],
        files: [
          {
            file: "breaker.conf",
            first: 1,
            lines: [
              "Half-open concurrency 1",
              "One failed trial reopens immediately",
              "Local fallback makes no call",
            ],
          },
        ],
        claims: [
          "The health response must close the breaker",
          "Every rejection was a downstream failure",
          "One failed trial reopened the gate",
        ],
        provenance: "Deterministic dependency simulation. No live calls.",
      },
      probe: [
        "Which conclusion is supported for B3?",
        "Business calls actually sent during this window",
      ],
      expected: [3, 1],
      hint: "Mark forwarded starts separately from results and local rejections.",
      explanation:
        "E03 is the only start. E04 arrives during the trial. E05 restarts the cooldown through t=110. E02 tests another operation.",
      alternative:
        "Keep degraded behavior visible. Verify a bounded representative probe before increasing admission. Forcing all clients closed can recreate the cascade.",
      verify:
        "Script arrivals at 50, 51 and 70. Compare a failure at 60 with a success that closes immediately. Verify no parallel probe escapes.",
      reflection:
        "How could many independent breaker instances still overload recovery?",
      repair: [
        "Read the state at each arrival.",
        "Do not count completion as a second send.",
      ],
      model: {
        name: "Trial result at 60 ms",
        labels: ["State just afterward", "Forward arrival at 70"],
        values: [
          ["Failure", "Open", "No"],
          ["Success", "Closed", "Yes"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Repeat two failed reads with client retries disabled. Expect six calls. Track cart admissions and useful responses under recovery.",
    starter:
      "Keep a baseline, change one variable and record the outcome. Why would jitter alone leave the worst-case count unchanged?",
  },
  canary: {
    path: "Release triage",
    skill: "devops:config",
    requires: ["devops:deployment", "devops:containers"],
    goal: "Compare cohorts and separate readiness signals from application outcomes.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "A noisy canary",
      brief:
        "A release changes both image and request budget. Identify the best immediate containment and isolate what the comparison proves.",
      code: "Read-only replay · identical request mix · fixed dependency delay of 80 ms",
      trace: "A noisy canary · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-21T10:00:00.000Z",
        focus: "V2",
        coverage:
          "100 independent requests per cohort. No retries. Caller enforces the effective timeout. Only the listed combinations have been measured.",
        events: [
          [
            0,
            "INFO",
            "V2",
            "release",
            "Canary image blue2 · config C2 activated",
          ],
          [1, "INFO", "V1", "stable", "blue1 with C1 · zero failures"],
          [5, "WARN", "V2", "gateway", "100 of 100 calls expired before reply"],
          [8, "WARN", "V3", "storage", "Unrelated archive volume high"],
          [12, "INFO", "V2", "replay", "Same blue2 using C1 · 100 successes"],
        ],
        files: [
          {
            file: "effective.diff",
            first: 1,
            lines: [
              "C1 dependency budget 120 ms",
              "C2 dependency budget 50 ms",
              "Same route and request class",
              "No migration or data format change",
            ],
          },
        ],
        claims: [
          "The image must be defective",
          "Changing the budget explains the reproduced timeouts",
          "Storage pressure explains all failed calls",
        ],
        provenance: "Synthetic rollout and probe model. No deployment.",
      },
      probe: [
        "Which conclusion is supported for V2?",
        "Extra milliseconds of budget restored by switching C2 to C1",
      ],
      expected: [2, 70],
      hint: "Hold the canary image constant. Place 80 between both deadlines.",
      explanation:
        "E01 changed two variables. E05 keeps the image and changes the configuration. At 80 ms C2 expires while C1 succeeds. This does not certify unrelated paths.",
      alternative:
        "Pause rollout. Restore the known configuration on a small cohort after checking caller deadlines and capacity. Preserve evidence and compare error and occupancy before widening.",
      verify:
        "Run both images under both budgets. Vary latency across 50 and 120 ms. Verify expiry and cancellation without shifting failures upstream.",
      reflection:
        "What would a successful binary rollback with unchanged configuration actually establish?",
      repair: [
        "Compare two runs of blue2.",
        "Subtract the effective budgets, not observed latency.",
      ],
      model: {
        name: "blue2 deadline at 80 ms delay",
        labels: ["Result", "Budget left at reply"],
        values: [
          ["50 ms", "Expired", "None"],
          ["120 ms", "Success", "40 ms"],
        ],
      },
    },
    return: {
      title: "Running but absent",
      brief:
        "Traffic to surviving containers rises after a route change. Classify lost capacity and distinguish admission from restart.",
      code: "Three equal-capacity containers. Only registered ready endpoints receive new traffic. Measure after convergence.",
      trace: "Running but absent · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-22T10:00:00.000Z",
        focus: "A",
        coverage:
          "All three are running with passing liveness. A and B use new probe settings. C retains the old settings. No restarts.",
        events: [
          [0, "INFO", "A", "deploy", "New readiness path activated"],
          [2, "WARN", "A", "probe", "GET /readyz returned 404"],
          [3, "WARN", "B", "probe", "GET /readyz returned 404"],
          [4, "INFO", "C", "probe", "GET /ready returned 200"],
          [6, "INFO", "A", "local", "GET /ready returned 200"],
          [
            8,
            "WARN",
            "C",
            "edge",
            "Only registered endpoint after convergence",
          ],
        ],
        files: [
          {
            file: "routes.diff",
            first: 1,
            lines: [
              "App readiness handler /ready",
              "New readiness check /readyz",
              "Liveness /live unchanged",
              "A and B failed threshold",
            ],
          },
        ],
        claims: [
          "Probe path mismatch removed running instances",
          "Every process crashed",
          "C proves the new path works",
        ],
        provenance: "Synthetic rollout and probe model. No deployment.",
      },
      probe: [
        "Which conclusion is supported for A?",
        "Instances eligible for new traffic after convergence",
      ],
      expected: [1, 1],
      hint: "Count registered endpoints separately from healthy processes.",
      explanation:
        "E02 and E03 check a missing route. E05 tests the intended handler. E04 and E06 explain why C bears the new traffic. A passing probe alone cannot certify real requests.",
      alternative:
        "Freeze rollout and protect C with admission limits. Correct the path on one replica and verify routing before expanding. Never force readiness true to mask a failure.",
      verify:
        "Test missing, healthy and intentionally unavailable handlers. Check endpoint membership, restart count and successful requests after convergence.",
      reflection:
        "Why would restarting A without changing its settings fail to repair this?",
      repair: [
        "Compare configured and registered paths.",
        "Count only members of the ready endpoint set.",
      ],
      model: {
        name: "Probe configuration",
        labels: ["Running", "Eligible after convergence"],
        values: [
          ["Two wrong paths", "3", "1"],
          ["All corrected with healthy handlers", "3", "3"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Run both images under both budgets. Vary latency across 50 and 120 ms. Verify expiry and cancellation without shifting failures upstream.",
    starter:
      "Keep a baseline, change one variable and record the outcome. What would a successful binary rollback with unchanged configuration actually establish?",
  },
  delivery: {
    path: "Message consistency",
    skill: "hld:outbox",
    requires: ["db:transactions", "hld:queues"],
    goal: "Reconcile durable effects with delivery identities and consumer checkpoints.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Duplicate detected, balance unchanged",
      brief:
        "The broker delivered a credit twice. Logs say duplicate suppressed, but the customer balance never changed. Find the consistency gap.",
      code: "At-least-once delivery · receipt and credit are local SQL rows · consumer skips an existing receipt",
      trace: "Duplicate detected, balance unchanged · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-23T10:00:00.000Z",
        focus: "E41",
        coverage:
          "Fresh account and event E41. No other writers. Full transaction outcomes for this event. Producer retries preserve the event ID.",
        events: [
          [0, "INFO", "E41", "consumer", "First delivery starts"],
          [1, "INFO", "E41", "sql", "Receipt committed in transaction A"],
          [2, "WARN", "E42", "worker", "Other account credited"],
          [4, "ERROR", "E41", "sql", "Credit transaction B rolled back"],
          [8, "INFO", "E41", "broker", "Same event delivered again"],
          [9, "INFO", "E41", "consumer", "Existing receipt · skipped effect"],
        ],
        files: [
          {
            file: "consumer.tx",
            first: 1,
            lines: [
              "Commit receipt in A",
              "Attempt balance change in B",
              "On duplicate skip and acknowledge",
            ],
          },
        ],
        claims: [
          "Two deliveries imply two durable credits",
          "The broker lost the original delivery",
          "A durable receipt suppressed a missing effect",
        ],
        provenance:
          "PostgreSQL transaction behavior reproduced. Broker events simulated.",
      },
      probe: [
        "Which conclusion is supported for E41?",
        "Committed credit rows for E41",
      ],
      expected: [3, 0],
      hint: "Draw separate commit lines for the receipt and the business effect.",
      explanation:
        "E02 survives E04. E05 retries the same identity but E06 stops processing. Delivery counts cannot establish durable outcomes.",
      alternative:
        "Quarantine mismatches and reconcile the ledger before any repair. Insert the unique event marker and effect in one local transaction. Acknowledge after commit. External effects need their own protocol.",
      verify:
        "Fail after inserting the marker. Roll back both, then replay twice. Require exactly one effect. Also drop acknowledgement after a successful commit.",
      reflection: "Why is deleting every receipt unsafe for unrelated events?",
      repair: [
        "Check the atomic boundary of the deduplication decision.",
        "Count durable effects after rollback and replay.",
      ],
      model: {
        name: "Failure before first effect commits",
        labels: ["Receipt survives failure", "Credits after replay"],
        values: [
          ["Separate commits", "Yes", "0"],
          ["One local transaction", "No", "1"],
        ],
      },
    },
    return: {
      title: "A hole below the watermark",
      brief:
        "A parallel consumer commits the highest finished offset. Determine which work a restart could skip and how to resume safely.",
      code: "One partition · committed position is the next offset to fetch · processing may finish out of order",
      trace: "A hole below the watermark · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-24T10:00:00.000Z",
        focus: "P4",
        coverage:
          "Starting position 20. Only offsets 20 through 22 delivered. Independent durable effects. No retry topic or previous pending records.",
        events: [
          [0, "INFO", "P4", "broker", "Delivered offsets 20,21,22"],
          [2, "INFO", "P4", "worker", "20 effect committed"],
          [3, "WARN", "P5", "broker", "Unrelated partition rebalanced"],
          [5, "ERROR", "P4", "worker", "21 effect rolled back"],
          [6, "INFO", "P4", "worker", "22 effect committed"],
          [7, "WARN", "P4", "consumer", "Stored next position 23"],
        ],
        files: [
          {
            file: "partition.log",
            first: 1,
            lines: [
              "Start 20",
              "Completed set {20,22}",
              "Automatic restart begins at stored next position",
            ],
          },
        ],
        claims: [
          "Position 23 guarantees all earlier effects",
          "Offset 21 is skipped on ordinary restart",
          "Offset 22 must have failed as well",
        ],
        provenance: "Simulated partition and checkpoint model.",
      },
      probe: [
        "Which conclusion is supported for P4?",
        "Largest safe next position without skipping unfinished work",
      ],
      expected: [2, 21],
      hint: "Scan forward from the previous position until the first hole.",
      explanation:
        "E02 finishes 20. E04 leaves 21 unfinished. E05 cannot close the gap. E06 resumes beyond it. Position 21 replays 22 as well, requiring deduplication.",
      alternative:
        "Pause this partition, preserve checkpoints and confirm retention. Reconcile before targeted replay. Track the contiguous completed prefix or explicitly transfer failed work to durable recovery.",
      verify:
        "Complete 22 before 21 and crash. Check restart at 21, idempotent handling of 22 and advancement to 23 only after closing the gap.",
      reflection: "What if offset 21 cannot be read from the broker anymore?",
      repair: [
        "Distinguish a maximum from a contiguous prefix.",
        "Store the next unfinished offset, not the last success.",
      ],
      model: {
        name: "Completed offsets from 20",
        labels: ["Safe next", "Replay of 22 needed on restart"],
        values: [
          ["20 and 22", "21", "Yes"],
          ["20 through 22", "23", "No"],
        ],
      },
    },
    assignment:
      "In an isolated local model, test the following change with synthetic inputs. Fail after inserting the marker. Roll back both, then replay twice. Require exactly one effect. Also drop acknowledgement after a successful commit.",
    starter:
      "Keep a baseline, change one variable and record the outcome. Why is deleting every receipt unsafe for unrelated events?",
  },
} satisfies Record<string, BackendTrack>;
