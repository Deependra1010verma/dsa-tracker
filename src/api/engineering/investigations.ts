// Server-only assessment editions. Never distribute the packet with its answer.
import type { Brief } from "./cases.js";
import type { Investigation } from "./contract.js";

export const investigations = {
  decode: {
    path: "Exception investigation",
    skill: "java:exceptions",
    requires: ["java:strings", "spring:validation"],
    goal: "Trace a failed renewal through a Java service and decide which change is safe.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "The missing renewal",
      brief:
        "A librarian submits renewal R17 for fourteen days. The portal shows failure. Did a retry or a storage fault cause it? Compare with a successful request. The contract accepts bare decimal integers from 1 through 30, with no unit suffix.",
      code: "POST /renewals → Desk.accept → Periods.days → ledger.insert\nUnhandled service failure maps to HTTP 500 here.",
      trace: "Single process · synchronous writes · build D4",
      board: {
        domain: "API",
        origin: "2026-10-02T09:14:20.000Z",
        focus: "R17",
        coverage:
          "Complete gateway and handler trace for three requests. Every completed insert emits INSERT in this fixture. No background writers or retries.",
        events: [
          [0, "INFO", "R16", "edge", "POST /renewals days=14"],
          [3, "INFO", "R17", "edge", "POST /renewals days=14d"],
          [5, "WARN", "B09", "ledger", "Archive connection slow · retry read"],
          [6, "INFO", "R16", "ledger", "INSERT renewal days=14"],
          [7, "INFO", "R17", "desk", "D4 accept raw=14d"],
          [9, "ERROR", "R17", "desk", "IllegalStateException · renewal failed"],
          [11, "INFO", "R16", "edge", "201 Created"],
          [
            14,
            "ERROR",
            "R17",
            "edge",
            "POST /renewals · 500 Internal Server Error",
          ],
          [21, "INFO", "B09", "ledger", "Archive read completed"],
        ],
        files: [
          {
            file: "Desk.java",
            first: 40,
            lines: [
              "void accept(String raw) {",
              "  try {",
              "    int days = Periods.days(raw);",
              "    ledger.insert(days);",
              "  } catch (RuntimeException e) {",
              '    throw new IllegalStateException("renewal failed", e);',
              "  }",
              "}",
            ],
          },
          {
            file: "Periods.java",
            first: 16,
            lines: [
              "static int days(String raw) {",
              "  int n = Integer.parseInt(raw);",
              "  if (n < 1 || n > 30) throw new IllegalArgumentException();",
              "  return n;",
              "}",
            ],
          },
        ],
        chain: {
          request: "R17",
          causes: [
            {
              exception: "IllegalStateException · renewal failed",
              frames: [["Desk.java", 45, "accept"]],
            },
            {
              exception: 'NumberFormatException · For input string: "14d"',
              frames: [
                ["Periods.java", 17, "days"],
                ["Desk.java", 42, "accept"],
              ],
            },
          ],
        },
        claims: [
          "The archive warning proves a failed insert",
          "The submitted duration failed conversion before the write",
          "The range guard rejected a parsed number",
        ],
      },
      probe: [
        "Which account fits the correlated exception?",
        "Completed inserts for R17",
      ],
      expected: [2, 0],
      hint: "Follow R17 alone. Compare the wrapper line to the earliest application frame of its cause. Could execution have reached the next statement?",
      explanation:
        "E02 and E05 agree on 14d. Periods.java:17 cannot convert that token to an int. The call at Desk.java:42 exits abruptly, skips line 43 and is wrapped at 45. E06 and E08 are two views of one failure. E03 belongs to B09. The trace establishes the failing conversion, but cannot identify who added the suffix.",
      alternative:
        "Reject malformed input at the boundary and map that specific validation failure to a documented client error. A versioned adapter could support units if product owners agree. Blindly stripping letters changes meaning. Keep unexpected storage faults distinct.",
      verify:
        "Replay 14d, 14, 0, 31 and an oversized integer in isolation. Assert no writes for invalid requests and exactly one for 14. Force an insert failure separately and ensure it stays a server error without exposing the trace.",
      reflection:
        "Why does a passing control request weaken a global outage theory without ruling out a single failed write by itself?",
      repair: [
        "Separate conversion from the later range check. Locate the first causal application frame.",
        "Trace abrupt completion at line 42 before counting ledger calls.",
      ],
    },
    return: {
      title: "The truncated shelf tag",
      brief:
        "Two tag labels went missing from an export. A valid tag has exactly two nonempty colon-separated parts. The worker logs the first failing application frame per item. Determine which failure stopped T22 and size the affected set.",
      code: "batch → Labels.render → Shelf.code\nOne job per item. Catch each failure independently.",
      trace: "Three input items · worker build E8",
      board: {
        domain: "Production",
        origin: "2026-10-07T14:20:01.000Z",
        focus: "T22",
        coverage:
          "Complete batch. T21, T22 and T23 are the only items. M01 is a maintenance job. One clock. Only application stack frames shown.",
        events: [
          [0, "INFO", "T21", "worker", "render tag=ENG:42"],
          [1, "INFO", "T22", "worker", "render tag=ENG"],
          [2, "WARN", "M01", "cache", "label template expired · refreshed"],
          [4, "INFO", "T21", "output", "stored label 42"],
          [
            6,
            "ERROR",
            "T22",
            "worker",
            "IllegalStateException · label unavailable",
          ],
          [8, "INFO", "T23", "worker", "render tag=SCI:"],
          [
            9,
            "ERROR",
            "T23",
            "worker",
            "IllegalArgumentException · empty code",
          ],
          [10, "WARN", "T22", "output", "label skipped"],
          [11, "WARN", "T23", "output", "label skipped"],
        ],
        files: [
          {
            file: "Labels.java",
            first: 30,
            lines: [
              "String render(String tag) {",
              "  try { return Shelf.code(tag); }",
              "  catch (IndexOutOfBoundsException ex) {",
              '    throw new IllegalStateException("label unavailable", ex);',
              "  }",
              "}",
            ],
          },
          {
            file: "Shelf.java",
            first: 8,
            lines: [
              "static String code(String tag) {",
              '  String[] parts = tag.split(":", -1);',
              "  String code = parts[1];",
              '  if (code.isEmpty()) throw new IllegalArgumentException("empty code");',
              "  return code;",
              "}",
            ],
          },
        ],
        chain: {
          request: "T22",
          causes: [
            {
              exception: "IllegalStateException · label unavailable",
              frames: [["Labels.java", 33, "render"]],
            },
            {
              exception: "ArrayIndexOutOfBoundsException · index 1, length 1",
              frames: [
                ["Shelf.java", 10, "code"],
                ["Labels.java", 31, "render"],
              ],
            },
          ],
        },
        claims: [
          "A template refresh aborted rendering",
          "An empty second field reached the explicit guard",
          "The second array element was absent at lookup",
        ],
      },
      probe: [
        "What happened to T22?",
        "Distinct items skipped across the whole batch",
      ],
      expected: [3, 2],
      hint: "Sketch both arrays. With a negative split limit a trailing empty string survives. Compare item identities before counting.",
      explanation:
        "E02 has no delimiter, so T22 has one component. The access at Shelf.java:10 throws before isEmpty can run. Labels.java:33 wraps the exception. E06 ends with a delimiter so T23 has a second component, but it is empty. E08 and E09 confirm two skips, despite different causes. E03 on M01 proves no link.",
      alternative:
        "Check arity and both fields before access. Reject bad items with a typed result, or quarantine malformed records with a reason and continue. A default shelf silently changes the destination.",
      verify:
        "Assert that ENG:42 renders 42. Reject ENG, SCI:, :42 and ENG:42:X without crashing or discarding a neighboring valid item.",
      reflection:
        "What would change with the one-argument split overload? Explain the difference between a missing field and an empty one.",
      repair: [
        "Compare parts.length before testing the contents of parts[1].",
        "Count skipped item IDs, not stack frames or warnings.",
      ],
    },
    assignment:
      "In an isolated Java project, write a parser that reports malformed input separately from a failed write. Keep a redacted correlation ID and preserve the original cause internally.",
    starter:
      "Use a fake ledger that counts successful calls. Write a boundary test for an invalid duration and a separate storage failure. Do not log real request bodies.",
  },
  signal: {
    path: "Latency investigation",
    skill: "net:timeouts",
    requires: ["net:http", "devops:observability"],
    goal: "Determine what a request deadline proves, compare traces and choose the next measurement.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "A receipt behind the clock",
      brief:
        "A caller received a timeout while creating a receipt. Support wants to know whether to repeat the write. Estimate what is certain for P80 before claiming a downstream cause. The upstream deadline is measured from dispatch.",
      code: "Gateway sends once → receipt worker → store\nThe gateway stops waiting at its deadline. It does not cancel work already sent.",
      trace: "Gateway sample · no worker spans for P80",
      board: {
        domain: "Network",
        origin: "2026-11-10T10:00:00.000Z",
        focus: "P80",
        coverage:
          "Complete edge events. Worker sampling is partial. All joins require the same request ID. P79 is a control, S11 is a separate report. No ledger snapshot or idempotency guarantee supplied.",
        events: [
          [0, "INFO", "P79", "edge", "dispatch POST /receipt"],
          [10, "INFO", "P80", "edge", "accepted POST /receipt"],
          [15, "INFO", "P79", "worker", "receipt committed"],
          [
            20,
            "INFO",
            "P80",
            "edge",
            "dispatch POST /receipt · deadline 120 ms",
          ],
          [23, "INFO", "P79", "edge", "201 Created"],
          [70, "WARN", "S11", "store", "slow report query · 420 ms"],
          [119, "INFO", "S11", "worker", "report completed"],
          [140, "ERROR", "P80", "edge", "deadline exceeded · no reply"],
          [144, "WARN", "P80", "edge", "504 returned to caller"],
        ],
        files: [
          {
            file: "Gateway.java",
            first: 71,
            lines: [
              "var reply = sendOnce(command);",
              "try { return reply.get(120, MILLISECONDS); }",
              "catch (TimeoutException e) {",
              "  return gatewayTimeout();",
              "}",
            ],
          },
        ],
        chain: {
          request: "P80",
          causes: [
            {
              exception: "TimeoutException · reply wait elapsed",
              frames: [["Gateway.java", 72, "create"]],
            },
          ],
        },
        claims: [
          "The receipt definitely rolled back",
          "Storage saturation on this request is established",
          "The wait expired and the write outcome is unknown",
        ],
      },
      probe: [
        "Which conclusion is supported for P80?",
        "Milliseconds from P80 dispatch to deadline event",
      ],
      expected: [3, 120],
      hint: "Subtract two edge events on the same ID. Could a worker commit and still lose its reply?",
      explanation:
        "E04 to E08 is 140 − 20 = 120 ms. E09 is a later outward response. E06 is a different request. Missing worker spans cannot distinguish queued work, a slow dependency, a lost request or a committed receipt with a lost reply. The deadline is established. The processing cause and durable outcome are unresolved.",
      alternative:
        "Reconcile a stable business reference against an authoritative receipt store. Capture correlated worker arrival, commit and reply spans. A read that finds nothing while work can still finish is inconclusive. Resend only with a safe deduplication contract or definitive failure.",
      verify:
        "In a fake service delay delivery before processing, then commit once and drop the reply. Check that the caller sees the same deadline in both runs while the stored counts differ. Verify reconciliation prevents an extra write.",
      reflection:
        "What observation would change your decision to retry? Which two clocks must be aligned to estimate transit time?",
      repair: [
        "List two incompatible storage outcomes that fit one gateway trace.",
        "Use dispatch and timeout, excluding admission and response formatting.",
      ],
    },
    return: {
      title: "The short query in a late search",
      brief:
        "A read-only lookup has a 100 ms gateway deadline from dispatch. For Q32, isolate the interval that would make the difference if removed while other segment lengths stay fixed. Decide what still needs investigation.",
      code: "dispatch → enqueue → worker starts → query → response\nQueue wait is enqueue-to-start. A late reply cannot replace the 504.",
      trace:
        "Single synchronized trace · all times measured at the named boundaries",
      board: {
        domain: "Performance",
        origin: "2026-11-15T10:10:00.000Z",
        focus: "Q32",
        coverage:
          "Complete lookup paths on one synthetic clock. Q33 is unrelated maintenance. No worker occupancy, resource limits or queue-depth samples.",
        events: [
          [0, "INFO", "Q31", "gateway", "dispatch lookup"],
          [2, "INFO", "Q31", "queue", "enqueued"],
          [5, "INFO", "Q31", "queue", "worker starts"],
          [10, "INFO", "Q32", "gateway", "dispatch lookup"],
          [12, "INFO", "Q32", "queue", "enqueued"],
          [16, "INFO", "Q31", "gateway", "200 OK"],
          [70, "WARN", "Q33", "store", "maintenance scan slow"],
          [107, "INFO", "Q32", "queue", "worker starts"],
          [108, "INFO", "Q32", "store", "lookup begins"],
          [110, "ERROR", "Q32", "gateway", "100 ms deadline · 504"],
          [114, "INFO", "Q32", "store", "lookup ends"],
          [120, "WARN", "Q32", "gateway", "reply arrives · discarded"],
        ],
        files: [
          {
            file: "Search.java",
            first: 24,
            lines: [
              "void dispatch(Query q) {",
              "  logEnqueue(q);",
              "  pool.execute(() -> {",
              "    logStart(q);",
              "    reply(q, lookup(q));",
              "  });",
              "}",
            ],
          },
        ],
        claims: [
          "Queue wait alone exceeds the available slack for the remaining work",
          "The lookup consumed over half the end-to-end interval",
          "The maintenance warning proves lock contention on Q32",
        ],
      },
      probe: [
        "Which claim is supported by Q32?",
        "Queue wait for Q32 in milliseconds",
      ],
      expected: [1, 95],
      hint: "Find enqueue and worker start for Q32. Subtract the store interval separately. Check when the late reply reached the gateway.",
      explanation:
        "E05 to E08 gives 107 − 12 = 95 ms. E09 to E11 gives 6 ms. Dispatch to late arrival is 110 ms. With the other 15 ms held constant, the queue has less than 85 ms to finish strictly before the deadline. Removing the query alone still leaves 104 ms. This identifies the dominant delay, not why the queue grew.",
      alternative:
        "Compare admission rate, worker utilization and dependency holds before choosing bounded admission, isolation or added capacity. E07 does not establish a causal link. A longer deadline could retain excess work and make overload worse.",
      verify:
        "Replay the same segments with waits of 3, 84 and 95 ms. Check latency and late replies. Test equality separately with an explicit deadline tie rule and measure whether backpressure shifts failures upstream.",
      reflection:
        "Why would measuring only database duration miss the failure? How would you distinguish a burst from a stalled pool?",
      repair: [
        "Hold the other segments constant, then remove one interval at a time.",
        "Separate time in the queue from service and transit time.",
      ],
    },
    assignment:
      "Model a single request locally with configurable queue time and reply delay. Use synthetic events and an in-memory receipt store.",
    starter:
      "Make a deterministic clock. Compare an unprocessed request and a lost acknowledgement. Check durable count independently of caller status.",
  },
} satisfies Record<
  Exclude<
    Investigation,
    | keyof typeof import("./backend.js").backend
    | keyof typeof import("./operations.js").operations
    | keyof typeof import("./judgment.js").judgment
    | keyof typeof import("./work.js").workCases
  >,
  Brief
>;
