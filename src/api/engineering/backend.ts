import type { Brief } from "./cases.js";
import type { AssessmentBoard } from "./dossier.js";
type Stage = Brief["initial"] & {
  board: AssessmentBoard;
  repair: [string, string];
  model: {
    name: string;
    labels: [string, string];
    values: [string, string, string][];
  };
};
export type BackendTrack = Brief & { initial: Stage; return: Stage };
export const backend = {
  boundary: {
    path: "REST boundaries",
    skill: "spring:security-filters",
    requires: ["net:http", "spring:mvc"],
    goal: "Identify which layer rejected a request before changing the payload or permissions.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Rejected checkout",
      brief:
        "Three clients submit the same valid order. Support suspects a broken JSON serializer. Trace A4 before proposing a change.",
      code: "POST /orders → security filters → MVC → service",
      trace: "Rejected checkout · synthetic replay",
      board: {
        domain: "API",
        origin: "2026-11-11T10:00:00.000Z",
        focus: "A4",
        coverage:
          "Complete request decisions. Each run starts with fresh stock. Every service call emits an entry.",
        events: [
          [0, "INFO", "A4", "edge", "POST quantity=2"],
          [1, "WARN", "A3", "auth", "No principal · challenge 401"],
          [2, "INFO", "A4", "auth", "Authenticated role VIEWER"],
          [3, "INFO", "A5", "service", "BUYER entered create"],
          [4, "WARN", "A4", "policy", "Decision DENY · HTTP 403"],
          [7, "INFO", "A5", "edge", "Created order · 201"],
        ],
        files: [
          {
            file: "access.policy",
            first: 1,
            lines: [
              "POST /orders requires BUYER",
              "Missing identity → challenge",
              "Policy runs before body conversion",
            ],
          },
        ],
        claims: [
          "The caller has no authenticated identity",
          "A recognized principal lacks the required permission",
          "The service rejected stock",
        ],
        provenance:
          "Synthetic trace. Spring MVC response contract checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for A4?",
        "Service entries for A4",
      ],
      expected: [2, 0],
      hint: "Compare the principals before comparing response codes.",
      explanation:
        "E03 establishes identity. E05 denies the operation before conversion. E02 is another caller. Only A5 enters create.",
      alternative:
        "Check whether the client should offer this action. Correct a mistaken role assignment only after entitlement review. Renewing a valid session cannot grant permission.",
      verify:
        "Repeat absent, viewer and buyer requests. Expect 401, 403 and 201 respectively with a write only for the buyer.",
      reflection:
        "Could the same body still contain errors hidden behind the filter?",
      repair: [
        "Separate authentication from the policy decision.",
        "Count only service entries sharing A4.",
      ],
      model: {
        name: "Order principal",
        labels: ["HTTP", "Orders created"],
        values: [
          ["Absent", "401", "0"],
          ["Viewer", "403", "0"],
          ["Buyer", "201", "1"],
        ],
      },
    },
    return: {
      title: "Identical bad requests",
      brief:
        "V7 and V8 both fail with 400. Identify the correction for V7. Compare the different failure envelopes.",
      code: "Authenticated buyer → decode → validate → reserve",
      trace: "Identical bad requests · synthetic replay",
      board: {
        domain: "API",
        origin: "2026-11-12T10:00:00.000Z",
        focus: "V7",
        coverage:
          "All three order submissions are isolated. Initial stock 10. Each successful reservation deducts quantity.",
        events: [
          [0, "INFO", "V7", "mvc", "Read sku=PEN quantity=0"],
          [1, "WARN", "V8", "mvc", "JSON ended after sku key"],
          [2, "WARN", "V7", "advice", "Field quantity below minimum"],
          [3, "INFO", "V7", "edge", "400 invalid_request"],
          [4, "INFO", "V8", "edge", "400 malformed_json"],
          [6, "WARN", "V9", "service", "quantity=20 stock conflict · 409"],
        ],
        files: [
          {
            file: "binding.txt",
            first: 1,
            lines: [
              "quantity must be at least 1",
              "Invalid body or field → 400",
              "Inventory conflict → 409",
            ],
          },
        ],
        claims: [
          "The syntax parser rejected V7",
          "A valid purchase exceeded inventory",
          "The decoded object violated a field constraint",
        ],
        provenance:
          "Synthetic trace. Spring MVC response contract checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for V7?",
        "Stock remaining after V7",
      ],
      expected: [3, 10],
      hint: "Look for evidence that a quantity was materialized.",
      explanation:
        "E01 has a numeric zero. E03 names the constraint. V8 fails earlier and V9 reaches the service. V7 never reserves stock.",
      alternative:
        "Report a field error without exposing internals. Silently clamping zero would create a different order.",
      verify:
        "Compare truncated JSON, zero, two and twenty. Assert distinct error bodies and stock 10, 10, 8 and 10.",
      reflection:
        "Why would a status-only client test pass for the wrong reason?",
      repair: [
        "Find the last successful MVC phase.",
        "Carry forward stock until a reservation occurs.",
      ],
      model: {
        name: "Buyer quantity",
        labels: ["Status code", "Remaining units"],
        values: [
          ["0", "400", "10"],
          ["2", "201", "8"],
          ["20", "409", "10"],
        ],
      },
    },
    assignment:
      "Replay a request matrix with one changed credential, role or field per run. Check durable writes separately from response codes.",
    starter:
      "Use synthetic inputs in a local scratch project. Repeat absent, viewer and buyer requests. Expect 401, 403 and 201 respectively with a write only for the buyer.",
  },
  wiring: {
    path: "Spring lifecycle",
    skill: "spring:di",
    requires: ["spring:configuration", "spring:beans"],
    goal: "Compare effective bean selection and transaction decisions against runtime evidence.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Boot without a route",
      brief:
        "A release fails during construction of a dispatcher. Compare active profiles with the last working launch.",
      code: "Spring Boot context → constructor injection of one Dispatch",
      trace: "Boot without a route · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-13T10:00:00.000Z",
        focus: "D8",
        coverage:
          "All Dispatch definitions shown. No primary, qualifier or parameter-name match. No fallback beans.",
        events: [
          [0, "INFO", "D8", "boot", "Effective profiles local,prod"],
          [1, "INFO", "D7", "boot", "Previous launch prod only · ready"],
          [2, "WARN", "D9", "metrics", "Exporter missing a label"],
          [3, "INFO", "D8", "beans", "Registered fileSink and queueSink"],
          [
            4,
            "ERROR",
            "D8",
            "context",
            "Unsatisfied dependency · expected one Dispatch",
          ],
        ],
        files: [
          {
            file: "Routes.java",
            first: 1,
            lines: [
              '@Profile("local") @Bean Dispatch fileSink()',
              '@Profile("prod") @Bean Dispatch queueSink()',
              "Dispatcher(Dispatch sink)",
            ],
          },
        ],
        claims: [
          "Two active definitions meet a single requirement",
          "The production bean is missing",
          "The exporter prevented registration",
        ],
        provenance:
          "Synthetic trace. Spring container or transaction behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for D8?",
        "Matching Dispatch candidates for D8",
      ],
      expected: [1, 2],
      hint: "Evaluate each condition independently. Multiple profiles can be active.",
      explanation:
        "E01 activates both registrations in E04. E05 needs one candidate. E02 narrows the change but cannot identify the source of the extra profile.",
      alternative:
        "Remove accidental local activation. If both outputs are required, inject explicitly qualified sinks and define routing rather than silently choosing a default.",
      verify:
        "Boot once with prod alone and once with both. Assert the injected type and reproduce the ambiguous lookup.",
      reflection:
        "Which property source introduced local, and what redacted comparison would show it?",
      repair: [
        "Evaluate each profile against the effective set.",
        "Count matching definitions before resolving the injection point.",
      ],
      model: {
        name: "Effective Dispatch profiles",
        labels: ["Definitions", "Single lookup"],
        values: [
          ["prod", "1", "queueSink"],
          ["local + prod", "2", "Ambiguous"],
        ],
      },
    },
    return: {
      title: "Export failed after purchase",
      brief:
        "An export exception reaches the caller. Determine whether a client retry could repeat a committed purchase.",
      code: "External call through transaction proxy → reserve two → insert → export",
      trace: "Export failed after purchase · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-14T10:00:00.000Z",
        focus: "X2",
        coverage:
          "Fresh stock 10. Default Spring rollback rules. No outer transaction or rollback-only flag. Snapshot after proxy exit.",
        events: [
          [0, "INFO", "X2", "proxy", "Begin purchase transaction"],
          [1, "WARN", "X3", "database", "Unrelated stock lock timeout"],
          [3, "INFO", "X2", "sql", "Reserved 2 and inserted order"],
          [4, "ERROR", "X2", "export", "Checked IOException escaped"],
          [5, "INFO", "X2", "database", "COMMIT confirmed"],
          [6, "INFO", "X2", "reader", "Fresh count for purchase key = 1"],
        ],
        files: [
          {
            file: "service.java",
            first: 1,
            lines: [
              "@Transactional",
              "void buy() throws IOException {",
              "  reserveAndInsert();",
              "  exportReceipt();",
              "}",
            ],
          },
        ],
        claims: [
          "An error guarantees rollback",
          "The stock lock blocked this insert",
          "A checked failure propagated after writes that committed",
        ],
        provenance:
          "Synthetic trace. Spring container or transaction behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for X2?",
        "Remaining units after X2",
      ],
      expected: [3, 8],
      hint: "Distinguish the exception category from the final database decision.",
      explanation:
        "E04 is checked, so the default rule permits commit. E05 and E06 confirm it. E02 is on X3. Deduct two once.",
      alternative:
        "If atomic database failure is required, declare rollbackFor. For independently retriable export, separate delivery using a durable outbox. Database rollback cannot retract a sent file.",
      verify:
        "Force the same IOException under both rules. Read order count and stock from a new transaction. Check duplicate delivery separately.",
      reflection: "Which part of export could already have happened?",
      repair: [
        "Read the transaction outcome after the exception.",
        "Reconstruct committed units from the starting inventory.",
      ],
      model: {
        name: "IOException rule",
        labels: ["Order rows", "Final stock"],
        values: [
          ["Default", "1", "8"],
          ["Explicit rollback", "0", "10"],
        ],
      },
    },
    assignment:
      "Test the effective profile set at startup and read committed state from a fresh connection after an exceptional service exit.",
    starter:
      "Use synthetic inputs in a local scratch project. Boot once with prod alone and once with both. Assert the injected type and reproduce the ambiguous lookup.",
  },
  grain: {
    path: "SQL correctness and plans",
    skill: "db:aggregation",
    requires: ["db:joins", "db:filtering"],
    goal: "Check what one output row represents before tuning its access path.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "A costly tag report",
      brief:
        "Finance wants one cost per ticket, including untagged tickets. The report totals 29. Determine whether the amount or the join is wrong.",
      code: "Tickets → optional tags → sum",
      trace: "A costly tag report · synthetic replay",
      board: {
        domain: "SQL",
        origin: "2026-11-15T10:00:00.000Z",
        focus: "J5",
        coverage:
          "Complete snapshot. Tickets (id,cost) = (1,8),(2,8),(3,5). Tags (ticket,name) = (1,red),(1,blue),(2,NULL).",
        events: [
          [0, "INFO", "J5", "report", "Opened one consistent snapshot"],
          [1, "WARN", "J6", "sync", "Delayed update for another tenant"],
          [3, "INFO", "J5", "sql", "Joined ticket IDs 1,1,2,3"],
          [4, "INFO", "J5", "sql", "COUNT(*)=4 COUNT(ticket)=3 COUNT(name)=2"],
          [5, "INFO", "J5", "report", "Published total 29"],
        ],
        files: [
          {
            file: "totals.sql",
            first: 1,
            lines: [
              "SELECT SUM(cost) FROM tickets",
              "LEFT JOIN tags ON ticket=id",
            ],
          },
        ],
        claims: [
          "A NULL cost was converted to eight",
          "One ticket contributes its cost twice",
          "The join removed ticket three",
        ],
        provenance:
          "Synthetic trace. PostgreSQL 17 query behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for J5?",
        "Correct sum at ticket grain",
      ],
      expected: [2, 21],
      hint: "Write ticket IDs beside costs. Equal costs can belong to different IDs.",
      explanation:
        "E03 repeats ticket 1. E04 counts three matches but two names. Ticket 2 has a real NULL name, ticket 3 has a padded row. The intended sum is 8 + 8 + 5.",
      alternative:
        "Sum tickets directly. If tags are needed, aggregate them by ticket first. SUM(DISTINCT cost) collapses two different tickets.",
      verify:
        "Check a second tag changes only the tag count. Confirm two equal-priced tickets still contribute twice.",
      reflection:
        "Why does filtering for NULL names fail to isolate missing children?",
      repair: [
        "Track multiplicity by ticket key.",
        "Count each ticket once even when costs coincide.",
      ],
      model: {
        name: "Report grain",
        labels: ["Contributions", "Amount"],
        values: [
          ["Joined rows", "4", "29"],
          ["Unique costs", "2", "13"],
          ["Ticket keys", "3", "21"],
        ],
      },
    },
    return: {
      title: "Indexed but still scanning",
      brief:
        "A point lookup returns the correct mailbox. Explain the scan and quantify rejected rows. Do not assume the slowest observed request is this one.",
      code: "PostgreSQL 17 · one normalized equality predicate",
      trace: "Indexed but still scanning · synthetic replay",
      board: {
        domain: "SQL",
        origin: "2026-11-16T10:00:00.000Z",
        focus: "I4",
        coverage:
          "Analyzed inbox contains exactly u1 through u50000 once each. One loop, no parallel workers. Only a plain B-tree on email exists.",
        events: [
          [0, "INFO", "I4", "db", "Bound normalized value u42"],
          [1, "WARN", "I3", "lock", "Mailbox migration waiting on lock"],
          [2, "INFO", "I4", "plan", "Seq Scan on inbox · loops=1"],
          [5, "INFO", "I4", "plan", "Actual output rows=1"],
          [6, "INFO", "I4", "edge", "Mailbox response 200"],
        ],
        files: [
          {
            file: "lookup.plan",
            first: 1,
            lines: [
              "SELECT email FROM inbox WHERE lower(email)='u42';",
              "Seq Scan on inbox",
              "  Filter: lower(email) = 'u42'",
              "  actual rows=1 loops=1",
            ],
          },
        ],
        claims: [
          "The ordinary key lacks the requested expression ordering",
          "A missing mailbox forced a retry",
          "A lock wait on I4 is proven",
        ],
        provenance:
          "Synthetic trace. PostgreSQL 17 query behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for I4?",
        "Rows removed by the filter",
      ],
      expected: [1, 49999],
      hint: "Compare the indexed expression to the predicate and account for one survivor.",
      explanation:
        "E03 scans 50000 visible rows. E04 retains one. A plain email index does not directly index lower(email). E02 gives no wait for I4.",
      alternative:
        "Measure an expression index or maintain a normalized column. Both cost writes. Dropping lower changes semantics for mixed case.",
      verify:
        "Analyze before and after. Compare result identity, buffers and actual plans under representative values. A scan can still win on small tables.",
      reflection:
        "What would you measure before blaming a plan for end-to-end latency?",
      repair: [
        "Compare the filter expression with the key definition.",
        "Subtract emitted rows from the single scan input.",
      ],
      model: {
        name: "Inbox fixture index",
        labels: ["Observed access", "Rows returned"],
        values: [
          ["Plain email", "Sequential", "1"],
          ["lower(email)", "Index scan", "1"],
        ],
      },
    },
    assignment:
      "Build a small relation with duplicate amounts and a missing child. Test row counts before measuring a larger selective lookup.",
    starter:
      "Use synthetic inputs in a local scratch project. Check a second tag changes only the tag count. Confirm two equal-priced tickets still contribute twice.",
  },
  fetching: {
    path: "Hibernate access",
    skill: "hibernate:n-plus-one",
    requires: ["hibernate:context", "hibernate:associations"],
    goal: "Separate the number of selects from the lifetime of a managed entity.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "The chatty summary",
      brief:
        "A summary loads twelve purchases and computes their line counts. Identify why the number of selects grows.",
      code: "Hibernate 6 · fresh session · lazy collection per purchase",
      trace: "The chatty summary · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-17T10:00:00.000Z",
        focus: "H6",
        coverage:
          "No cache hits, batching or subselect fetching. One distinct collection per parent. Aggregate log entries give exact statement frequencies.",
        events: [
          [0, "INFO", "H6", "orm", "Parent SELECT once · 12 purchases"],
          [1, "WARN", "H7", "cache", "Product cache rebuild"],
          [
            2,
            "INFO",
            "H6",
            "mapper",
            "Loop reads every uninitialized lines collection",
          ],
          [4, "INFO", "H6", "sql", "Child SELECT by purchase_id ×12"],
          [5, "INFO", "H6", "view", "12 lines total"],
        ],
        files: [
          {
            file: "summary.hql",
            first: 1,
            lines: [
              "from Purchase p where p.id between 1 and 12",
              "// then for each result inside session",
              "p.lines.size()",
            ],
          },
        ],
        claims: [
          "Twelve parent queries repeat",
          "One lazy select per initialized collection follows the parent query",
          "Each child row necessarily triggers one select",
        ],
        provenance:
          "Synthetic trace. Hibernate 6 entity behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for H6?",
        "Total SELECT executions for H6",
      ],
      expected: [2, 13],
      hint: "Count executions, not the number of normalized SQL shapes.",
      explanation:
        "E01 contributes one. E03 triggers the twelve executions in E04. E05 happens to equal the parent count but cannot establish the query count.",
      alternative:
        "For counts use a grouped left projection. For actual lines consider fetch joins with bounded parents. Watch row expansion and collection pagination.",
      verify:
        "Start cold. Compare statements for one and twelve parents. Include empty and multi-line parents and verify every count.",
      reflection: "How would batch fetching change the evidence?",
      repair: [
        "Connect the first access to each lazy collection.",
        "Include the parent select and multiply by logged executions.",
      ],
      model: {
        name: "Fully traversed lazy collections",
        labels: ["Parent selects", "Child selects"],
        values: [
          ["One", "1", "1"],
          ["Twelve", "1", "12"],
        ],
      },
    },
    return: {
      title: "The ignored status",
      brief:
        "A client changes a purchase twice. After a successful commit the second edit is absent. Identify which instance was tracked.",
      code: "Hibernate merge into a fresh session · no concurrent writers",
      trace: "The ignored status · synthetic replay",
      board: {
        domain: "Performance",
        origin: "2026-11-18T10:00:00.000Z",
        focus: "M8",
        coverage:
          "The first session closed. One existing row starts at status before. A new transaction merges the detached object.",
        events: [
          [0, "INFO", "M8", "client", "Detached d.status set to copy"],
          [1, "INFO", "M8", "orm", "m = merge(d) · m != d"],
          [2, "WARN", "M7", "tx", "Different purchase rolled back"],
          [3, "INFO", "M8", "client", "Changed d.status to later"],
          [4, "INFO", "M8", "sql", "UPDATE bound status copy"],
          [5, "INFO", "M8", "tx", "Commit succeeded"],
        ],
        files: [
          {
            file: "lifecycle.java",
            first: 1,
            lines: [
              'd.status = "copy";',
              "var m = session.merge(d);",
              'd.status = "later";',
              "// transaction commits",
            ],
          },
        ],
        claims: [
          "Commit failed because another transaction rolled back",
          "Both references became managed",
          "State was copied and the later edit targeted the detached object",
        ],
        provenance:
          "Synthetic trace. Hibernate 6 entity behavior checked in a local author fixture.",
      },
      probe: [
        "Which conclusion is supported for M8?",
        "Rows with status later for this ID after commit",
      ],
      expected: [3, 0],
      hint: "Track Java identity separately from primary key identity.",
      explanation:
        "E02 establishes distinct objects. E04 touches the original. E05 writes the managed copy and E06 commits. No later change reaches the row.",
      alternative:
        "Modify the returned instance within the transaction or load the managed object and apply specific fields. Avoid copying stale unrelated values.",
      verify:
        "Repeat with the final assignment on m. Flush, close and read in another session. Include a version-conflict test.",
      reflection: "Why might checking d immediately after commit mislead you?",
      repair: [
        "Label each reference by session membership.",
        "Read the bound value before counting matching rows.",
      ],
      model: {
        name: "Last edit recipient",
        labels: ["Original d after edit", "Stored status"],
        values: [
          ["Original d", "later", "copy"],
          ["Managed m", "copy", "later"],
        ],
      },
    },
    assignment:
      "Instrument a fresh persistence context. Compare statement count and final state after closing and reopening it.",
    starter:
      "Use synthetic inputs in a local scratch project. Start cold. Compare statements for one and twelve parents. Include empty and multi-line parents and verify every count.",
  },
  transport: {
    path: "Network boundaries",
    skill: "net:tls",
    requires: ["net:dns", "net:layers"],
    goal: "Locate the last successful protocol step and bound what a missing reply proves.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "No HTTP response",
      brief:
        "A caller reports a 503. Determine how far W2 got on its own fresh HTTPS connection. No proxy or retries.",
      code: "Resolve → TCP → TLS validation → HTTP",
      trace: "No HTTP response · synthetic replay",
      board: {
        domain: "Network",
        origin: "2026-11-19T10:00:00.000Z",
        focus: "W2",
        coverage:
          "No early data. Complete client phases. W1 uses a different endpoint. Internal names are fictional.",
        events: [
          [0, "INFO", "W2", "dns", "api.example.test resolved"],
          [2, "INFO", "W2", "tcp", "Connection established"],
          [3, "WARN", "W1", "http", "Another host returned 503"],
          [5, "INFO", "W2", "tls", "Peer SAN DNS:other.example.test only"],
          [
            7,
            "ERROR",
            "W2",
            "tls",
            "Host verification failed · handshake aborted",
          ],
        ],
        files: [
          {
            file: "client.trace",
            first: 1,
            lines: [
              "Expected DNS name api.example.test",
              "Trusted chain in date",
              "HTTP send requires verified TLS",
            ],
          },
        ],
        claims: [
          "A resolver outage prevented connection",
          "Peer identity did not match the requested host",
          "The server returned 503 on W2",
        ],
        provenance: "Simulated boundaries and timing. No live traffic.",
      },
      probe: [
        "Which conclusion is supported for W2?",
        "HTTP requests sent on W2",
      ],
      expected: [2, 0],
      hint: "Separate the transport connection from the protected application exchange.",
      explanation:
        "E01 and E02 establish resolution and transport. E04 names a different host. E05 blocks HTTP. E03 does not belong to W2.",
      alternative:
        "Check routing and the certificate selected for the intended host. Correct the endpoint or certificate and retain identity verification.",
      verify:
        "Replay with a matching test certificate, then a wrong name. Assert the HTTP handler sees only the verified attempt.",
      reflection:
        "Can the client trace alone distinguish misrouting from stale certificate configuration?",
      repair: [
        "Compare the expected host to the presented names.",
        "Count HTTP sends only after successful verification.",
      ],
      model: {
        name: "Simulated peer name",
        labels: ["Identity check", "HTTP sends"],
        values: [
          ["Other host", "Fails", "0"],
          ["Matching host", "Passes", "1"],
        ],
      },
    },
    return: {
      title: "The missing handshake",
      brief:
        "A downstream call consumes its connection budget. Determine the elapsed TCP phase and whether the service handler is known to be slow.",
      code: "Fresh client connection · one address · no retry",
      trace: "The missing handshake · synthetic replay",
      board: {
        domain: "Network",
        origin: "2026-11-20T10:00:00.000Z",
        focus: "C2",
        coverage:
          "Complete client trace on one clock. No server spans or packet capture. Resolution begins at time zero.",
        events: [
          [0, "INFO", "C2", "dns", "Resolve inventory.example.test"],
          [12, "INFO", "C2", "tcp", "Address resolved · connect begins"],
          [50, "WARN", "C1", "http", "Neighbor request received 502"],
          [
            212,
            "ERROR",
            "C2",
            "tcp",
            "Connect deadline expired without establishment",
          ],
          [218, "INFO", "C2", "caller", "Fallback rendered"],
        ],
        files: [
          {
            file: "budgets.conf",
            first: 1,
            lines: [
              "Connect timeout 200 ms",
              "Read timeout 700 ms",
              "Fallback enabled",
            ],
          },
        ],
        claims: [
          "Connection establishment timed out for an unknown reason",
          "HTTP read timeout expired",
          "The handler returned 502 for C2",
        ],
        provenance: "Simulated boundaries and timing. No live traffic.",
      },
      probe: [
        "Which conclusion is supported for C2?",
        "Elapsed connect phase in ms",
      ],
      expected: [1, 200],
      hint: "Use the boundary after DNS and before fallback.",
      explanation:
        "E02 to E04 spans 212 minus 12. There is no established connection or HTTP exchange. Silence cannot distinguish path loss, filtering or server overload.",
      alternative:
        "Collect coordinated endpoint connection counters and path observations before tuning. A larger budget consumes more caller capacity.",
      verify:
        "Model connection delays of 180 and 220 ms against the same budget. Hold reads fast. Then delay only reads and compare the phase labels.",
      reflection:
        "Why would increasing the read timeout leave this symptom unchanged?",
      repair: [
        "Identify the first incomplete protocol phase.",
        "Exclude name lookup and fallback time.",
      ],
      model: {
        name: "Simulated time to connect",
        labels: ["Connected", "Next phase"],
        values: [
          ["180 ms", "Yes", "TLS"],
          ["220 ms", "No", "Fallback"],
        ],
      },
    },
    assignment:
      "Sketch a client with independent resolve, connect and response budgets. Script a different failed stage on each run.",
    starter:
      "Use synthetic inputs in a local scratch project. Replay with a matching test certificate, then a wrong name. Assert the HTTP handler sees only the verified attempt.",
  },
  checkout: {
    path: "Request to database",
    skill: "net:timeouts",
    requires: ["spring:repositories", "devops:observability"],
    goal: "Reconcile gateway deadlines with pool, database and service observations.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Timeout before SQL",
      brief:
        "A dashboard blames a slow query for a failed report. Establish where B6 spent its budget and what remains unknown.",
      code: "GET report → pool checkout → query → response",
      trace: "Timeout before SQL · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-21T10:00:00.000Z",
        focus: "B6",
        coverage:
          "One process. Every query start and acquisition is logged. Pool capacity two. Holder ages are unavailable.",
        events: [
          [0, "INFO", "B6", "edge", "Report admitted"],
          [3, "INFO", "B6", "pool", "Acquire begins · active 2 idle 0"],
          [12, "WARN", "B5", "postgres", "Report query slow · 830 ms"],
          [83, "ERROR", "B6", "pool", "Acquire timeout · no lease granted"],
          [85, "ERROR", "B6", "edge", "Report unavailable · HTTP 503"],
        ],
        files: [
          {
            file: "pool.snapshot",
            first: 1,
            lines: [
              "maximumPoolSize=2",
              "checkoutBudgetMs=80",
              "active leases B5 and B4 throughout",
              "waiting B6",
            ],
          },
        ],
        claims: [
          "B6 ran an 830 ms query",
          "A leaked connection is proven",
          "No connection became available within the checkout budget",
        ],
        provenance: "Simulated boundaries and timing. No live traffic.",
      },
      probe: [
        "Which conclusion is supported for B6?",
        "Milliseconds awaiting a lease",
      ],
      expected: [3, 80],
      hint: "Find the first event required before a query can start.",
      explanation:
        "E02 to E04 accounts for 80 ms. No lease means no B6 query. E03 can explain pressure from one holder but cannot distinguish a leak from legitimate long work.",
      alternative:
        "Trace both holders through release and inspect transaction durations. Bound admission first. Growing the pool may move contention to the database.",
      verify:
        "Use a two-slot fake pool. Hold both beyond the budget, then release one early. Verify zero and one query starts respectively.",
      reflection:
        "What observation would distinguish a lost close from a slow transaction?",
      repair: [
        "Follow the acquisition prerequisite.",
        "Use the two pool timestamps only.",
      ],
      model: {
        name: "First release after checkout",
        labels: ["Lease", "Query starts"],
        values: [
          ["40 ms", "Granted", "1"],
          ["100 ms", "Expired", "0"],
        ],
      },
    },
    return: {
      title: "A misleading not found",
      brief:
        "The gateway returned 404 during a database outage. Determine whether K9 actually established a missing record. Compare the successful lookup of an absent key.",
      code: "GET /items → repository → exception advice",
      trace: "A misleading not found · synthetic replay",
      board: {
        domain: "Production",
        origin: "2026-11-22T10:00:00.000Z",
        focus: "K9",
        coverage:
          "Every lookup result is logged. A translated resource failure is distinct from an empty result. No retries.",
        events: [
          [0, "INFO", "K9", "mvc", "Lookup key 44"],
          [1, "INFO", "K8", "sql", "Query returned zero rows"],
          [2, "INFO", "K8", "advice", "MissingItem mapped to 404"],
          [
            4,
            "ERROR",
            "K9",
            "jdbc",
            "Cannot acquire connection · SQLSTATE 08001",
          ],
          [
            5,
            "ERROR",
            "K9",
            "advice",
            "Resource failure caught by fallback handler",
          ],
          [7, "INFO", "K9", "edge", "Returned 404 for key 44"],
        ],
        files: [
          {
            file: "mapping.txt",
            first: 1,
            lines: [
              "MissingItem → 404",
              "Fallback Exception → 404",
              "Successful entity lookup → 200",
            ],
          },
        ],
        claims: [
          "The database established absence for both IDs",
          "The fallback collapsed connection failure into absence",
          "The gateway dropped a successful result",
        ],
        provenance: "Simulated boundaries and timing. No live traffic.",
      },
      probe: [
        "Which conclusion is supported for K9?",
        "Lookups that established absence across both IDs",
      ],
      expected: [2, 1],
      hint: "Find a successful empty result for each claimed absence.",
      explanation:
        "E02 supports the K8 decision. E04 prevents the K9 lookup. E05 and E06 show how two distinct paths share a status. The network cause is unresolved.",
      alternative:
        "Keep 404 for confirmed absence. Map known temporary dependency unavailability to 503 under this contract and unexpected faults to 500. Avoid caching false absence.",
      verify:
        "Stub empty, present, transient connection failure and unexpected error. Assert 404, 200, 503 and 500 with sanitized bodies and a trace ID.",
      reflection:
        "How could negative caching prolong this incident after recovery?",
      repair: [
        "Inspect which advice handled each exception.",
        "Count confirmed empty results rather than HTTP responses.",
      ],
      model: {
        name: "Temporary outage mapping",
        labels: ["Client status", "Evidence of absence"],
        values: [
          ["Catch-all", "404", "None"],
          ["Specific handler", "503", "None"],
        ],
      },
    },
    assignment:
      "Use a fake connection provider. Inject a wait before acquisition and an exception after execution. Compare application errors and durable state.",
    starter:
      "Use synthetic inputs in a local scratch project. Use a two-slot fake pool. Hold both beyond the budget, then release one early. Verify zero and one query starts respectively.",
  },
} satisfies Record<string, BackendTrack>;
