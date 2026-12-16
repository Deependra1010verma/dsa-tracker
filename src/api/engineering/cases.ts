import {judgment} from "./judgment.js";

import { workCases } from "./work.js";
import { operations } from "./operations.js";
import { backend } from "./backend.js";
import { investigations } from "./investigations.js";
import type { AssessmentBoard } from "./dossier.js";
// Server only. Never project a whole case into a list, a card or a pre-submission view.
import type { Lab } from "./contract.js";
type Incident = {
  board?: AssessmentBoard;
  repair?: [string, string];
  title: string;
  brief: string;
  code: string;
  trace: string;
  probe: [string, string];
  expected: [number, number];
  hint: string;
  explanation: string;
  alternative: string;
  verify: string;
  reflection: string;
};
export type Brief = {
  path: string;
  skill: string;
  requires: string[];
  level: string;
  minutes: number;
  goal: string;
  initial: Incident;
  return: Incident;
  assignment: string;
  starter: string;
};
import { production } from "./production.js";
export const cases: Record<Lab, Brief> = {
  ...production,
  ...investigations,
  ...backend,
  ...operations,
  ...judgment,
  ...workCases,
  client: {
    path: "Frontend engineering",
    skill: "spring:idempotency",
    requires: ["net:http", "net:timeouts"],
    level: "Intermediate",
    minutes: 25,
    goal: "Build a keyboard-friendly loan form that survives uncertain saves and reordered replies.",
    initial: {
      title: "The second Enter key",
      brief:
        "A reader presses Enter again after a connection failure. Each distinct key creates a loan. Reusing a key with identical input returns its receipt. The desk must keep the book editable and announce uncertainty. Inspect the submit handler and sketch the focus path for invalid input.",
      code: `<input placeholder="Book"><button>Borrow</button>
form.onsubmit = async event => {
  event.preventDefault()
  const key = newKey()
  await post(book.value, key)
  form.reset()
}`,
      trace: `Enter   42 / K1 → committed, reply dropped
Retry   42 / K2 → accepted
Blank   Enter   → request sent`,
      probe: ["Loans for book 42 as written", "Loans for 42 if retry uses K1"],
      expected: [2, 1],
      hint: "Draw the lifetime of the command beside the lifetime of the HTTP attempt.",
      explanation:
        "A new key creates a second intent. Keep an immutable request while its outcome is unknown. Retry that exact command. Give an edited request a new identity and warn that the earlier loan may still exist. A disabled button alone cannot reconcile a lost acknowledgement.",
      alternative:
        "Look up the receipt before resending, or serialize edits until reconciliation. A lookup needs an authoritative store. Separate validation and transport from painting the status so keyboard and pointer submissions share one policy.",
      verify:
        "Use a visible label, associated error, invalid-field focus and live status. With Enter try blank, 0 and 42. Check zero invalid sends, retained input after loss, one stored effect after retry and a new key for 43. Test at 390 px and time input to the next frame.",
      reflection:
        "Which state can disappear on reload? How would you recover an uncertain receipt across devices without storing credentials?",
    },
    return: {
      title: "A late receipt takes the screen",
      brief:
        "A timeout releases the editor without cancelling the original callback. Both commands are intentional. Show the latest submission while retaining both receipts. Predict the final book in the status line.",
      code: `function send(book) {
  post(book).then(r => status.textContent = r.book)
}`,
      trace: `send 42 → timeout
send 43 → receipt for 43
late callback → receipt for 42`,
      probe: [
        "Book displayed by the handler",
        "Book under latest-submission policy",
      ],
      expected: [42, 43],
      hint: "Order each request twice, by submission and by completion.",
      explanation:
        "A local timeout stops waiting. It cannot prove cancellation. Each callback currently owns the same output. Assign a sequence at dispatch and restrict the active panel to the latest sequence. Preserve historical receipts separately.",
      alternative:
        "Use one status row per command. This makes both operations visible but needs a clear current selection and bounded history.",
      verify:
        "Resolve deferred promises in both orders. Assert two stored receipts, current 43, unchanged unsent input and no stale error announcement.",
      reflection: "Why is an attempt sequence different from the business key?",
    },
    assignment:
      "Patch the offline lending client. Run the broken mode first. In your copy add a separate Retry original button. Drop the reply for 42, type 43 and retry 42 without changing the unsent 43 or creating a second loan. Keep the button out of the default Enter path. Compare a narrow screen with a laptop, including Tab, Enter and error recovery.",
    starter: `<form novalidate>
  <label for="book">Book number</label>
  <input id="book" aria-describedby="error">
  <span id="error"></span><button>Borrow</button>
  <output role="status"></output>
</form>
Draft 42 → submit K1 → unknown → retry K1
Draft 43 → keep editing while K1 settles
Use type="button" for Retry original.
Keep status mounted. Measure before changing CSS,
then allow the action row to wrap and retest.
Check focus order without positive tabindex.
Record the two response orders and frame timings.`,
  },
  counter: {
    path: "Java concurrency",
    skill: "java:atomicity",
    requires: ["java:memory-model", "os:threads"],
    level: "Advanced",
    minutes: 20,
    goal: "Reconcile two completed checkouts with a short activity count.",
    initial: {
      title: "Two workers, one missing increment",
      brief:
        "One JVM counts completed loans. The counter starts at zero. Both workers finish before the report reads it. Diagnose this specific schedule and identify another legal execution.",
      code: `volatile int total;
void record() {
  int n = total;
  total = n + 1;
}`,
      trace: `A reads 0   B reads 0
B stores    A stores
join both → read report`,
      probe: [
        "Reported count for this order",
        "Reported count if A completes before B starts",
      ],
      expected: [1, 2],
      hint: "Mark each read and store separately. Which operation reserves the old value?",
      explanation:
        "Both reads precede either write. Visibility of volatile stores cannot combine the read and write into one operation. Both publish one. A serial schedule reaches two. The lost update is possible, never inevitable.",
      alternative:
        "Synchronize every increment on the same monitor or use AtomicInteger.incrementAndGet for one JVM. A lock can include related invariants. Neither protects multiple replicas or gives durable accounting.",
      verify:
        "Force both reads with a barrier before either store. Join workers and compare with two known completions. Keep the barrier outside the repaired critical section. Also run the serial order and check zero work.",
      reflection:
        "When should the report query durable receipts instead of a process counter?",
    },
    return: {
      title: "The export changes after dispatch",
      brief:
        "A worker starts only after the producer adds a second book. The export must describe the original queue. No concurrent mutation occurs during traversal.",
      code: `record Batch(List<Integer> ids) {}
var batch = new Batch(ids);
ids.add(43);
startWorker(batch);`,
      trace: "Before dispatch [42] → before worker start [42, 43]",
      probe: [
        "Worker size as written",
        "Worker size with List.copyOf at construction",
      ],
      expected: [2, 1],
      hint: "Which object is reachable through both variables?",
      explanation:
        "The record fixes a reference. Its list still belongs to the producer. Snapshot the list at the handoff. Immutable integers make a shallow copy sufficient here.",
      alternative:
        "Transfer exclusive ownership and allocate a new producer buffer. A read-only view alone still observes producer changes.",
      verify:
        "Append and clear the source after construction. Preserve original membership and order. Repeat with mutable elements and specify a deeper boundary.",
      reflection: "When would a set discard meaningful repeats?",
    },
    assignment:
      "Write two JUnit regressions for a local desk counter and export. Compare contention and ownership separately. Explain the cost of copying and which invariant needs synchronization.",
    starter: `var gate = new CyclicBarrier(2);
// Submit two tasks to two workers. Each reads,
// waits with a timeout, then stores. Join both.
// Keep a separate oracle of accepted commands.`,
  },
  rollback: {
    path: "Spring testing",
    skill: "spring:testing",
    requires: ["spring:transactions", "spring:service"],
    level: "Advanced",
    minutes: 25,
    goal: "Expose a passing mock test that misses committed stock loss.",
    initial: {
      title: "Green build, shrinking inventory",
      brief:
        "A failed notification must leave all three copies available. The local adapter throws before delivery. There is no outer transaction. The test asserts false and verifies one adapter call. Find a stronger oracle and separate policy from persistence.",
      code: `return tx.execute(s -> {
  decrementStock();
  try { gateway.notifyDesk(); return true; }
  catch (IllegalStateException e) { return false; }
});`,
      trace: `Mockito gateway throws → service returns false
verify(gateway).notifyDesk() → PASS
JDBC UPDATE affected 1 → normal callback exit`,
      probe: [
        "Stored copies after this attempt",
        "Copies if catch marks rollback-only instead",
      ],
      expected: [2, 3],
      hint: "What outcome does TransactionTemplate see when the callback returns?",
      explanation:
        "The mock verifies an interaction. It cannot observe durable state. The callback returns normally without marking rollback. The JDBC transaction commits the decrement even though the method returns false.",
      alternative:
        "Mark rollback-only or let a typed runtime failure escape and translate outside the transaction. Extract a notification port for fault injection. For slow or uncertain delivery, an outbox changes the contract to eventual delivery and needs deduplication. Rolling back SQL cannot recall a message.",
      verify:
        "Start at three in disposable PostgreSQL. Inject failure and query after transaction completion. Expect three on failure and two on success. Also test exhausted stock with no notification. Keep local policy tests fast and assert outcomes across the real boundary.",
      reflection:
        "Which responsibility belongs to the HTTP adapter? How would you distinguish a refused operation from uncertain delivery without exposing internal errors?",
    },
    return: {
      title: "Missing audit after refusal",
      brief:
        "An attempt marker must survive a business rollback. The outer transaction updates stock and later rolls back. A separate TransactionTemplate writes one marker into an unrelated empty table with no shared locks. Two connections are available.",
      code: `outer.executeWithoutResult(s -> {
  reserve();
  audit.executeWithoutResult(a -> insertAttempt());
  s.setRollbackOnly();
});`,
      trace:
        "Same JDBC transaction manager · audit finishes normally · outer rolls back",
      probe: [
        "Durable markers with REQUIRED",
        "Durable markers with REQUIRES_NEW",
      ],
      expected: [0, 1],
      hint: "Draw the physical commit boundaries. Which connection owns the marker?",
      explanation:
        "REQUIRED joins the outer scope here and loses the marker. REQUIRES_NEW suspends that scope and commits separately. Keep the marker about the attempt, never a claim of successful reservation.",
      alternative:
        "Record the outcome after rollback in a fresh transaction. This avoids holding two connections but leaves a crash window. Independent transactions can exhaust a small pool.",
      verify:
        "Force rollback after writing the marker. Query both tables after exit for each propagation mode. Bound connection waits and test marker failure separately.",
      reflection:
        "How would you retain minimal audit data without logging credentials?",
    },
    assignment:
      "In a throwaway lending service introduce a notification adapter. Reproduce the green interaction test, add a failing state assertion, then compare explicit rollback with exception translation outside the service.",
    starter: `interface Gateway { void notifyDesk(); }
var g = mock(Gateway.class);
doThrow(new IllegalStateException()).when(g).notifyDesk();
// Use real TransactionTemplate + JdbcTemplate.
// Query stock outside the service transaction.`,
  },
  replay: {
    path: "API reliability",
    skill: "spring:idempotency",
    requires: ["db:constraints", "spring:transactions", "spring:validation"],
    level: "Advanced",
    minutes: 25,
    goal: "Preserve one loan when two desks repeat the same request.",
    initial: {
      title: "One timeout, two loans",
      brief:
        "POST /loans accepts a member, book and request key. Each accepted request consumes one copy. The same member and key with the same book must return the original loan. A changed book conflicts. Stock starts at three. The client saw no first response.",
      code: `@Transactional
Loan borrow(User me, String key, String book) {
  stock.takeOne(book);
  return loans.insert(me.id(), book, key);
}
// loans has a generated primary key only
// takeOne uses a conditional UPDATE`,
      trace: `R17  me=7  key=K9  book=42
     UPDATE stock  rows=1
     INSERT loans  id=51
     COMMIT
     gateway: response lost
R18  me=7  key=K9  book=42
     UPDATE stock  rows=1
     INSERT loans  id=52
     COMMIT`,
      probe: [
        "Remaining copies after this trace",
        "Remaining copies after a correct replay",
      ],
      expected: [1, 2],
      hint: "Compare business request identity with the two generated row identities. Mark the commit before the lost response.",
      explanation:
        "Each transaction is individually atomic. Both succeed because nothing arbitrates ownership of K9. Claim (member, key) under a unique constraint in the same transaction as the conditional stock update and loan. Persist the requested book and result. At READ COMMITTED a loser can read the committed receipt in a subsequent statement. Compare payloads before replaying.",
      alternative:
        "A client-chosen resource ID with conditional creation can also work. Serializing an existing member row works if every writer obeys that lock, at the cost of unrelated contention. A read followed by an unguarded insert still races.",
      verify:
        "Race two independent connections, assert one loan and one decrement, replay the same ID, then change the book and expect 409. A forced failure after the decrement must roll back the claim as well.",
      reflection:
        "Where would the guarantee end if the loan also sent an email?",
    },
    return: {
      title: "The lost acknowledgement",
      brief:
        "A worker receives the same return event twice. One logical return restores exactly one copy. The broker may redeliver after commit. Start at zero available copies.",
      code: `onReturn(event) {
  tx.run(() -> inventory.add(event.book(), 1));
  broker.ack(event.deliveryTag());
}`,
      trace: `tag 8   event R4   increment committed
worker stopped before acknowledgement
tag 19  event R4   increment committed, acknowledged`,
      probe: [
        "Copies with the current handler",
        "Copies if a durable event claim and increment commit together once",
      ],
      expected: [2, 1],
      hint: "One ID belongs to delivery, the other to the business event.",
      explanation:
        "Tag 19 is a second delivery of R4. An inbox keyed by stable event identity can reject the duplicate inside the inventory transaction. Acknowledge after durable success. Acknowledging first can instead lose a return.",
      alternative:
        "Condition the update on a loan changing once from borrowed to returned. This needs a stable loan lifecycle identifier and a handling policy for late events.",
      verify:
        "Stop after commit before acknowledgement and replay with another tag. Also abort before commit, retry, then process a different return for that book.",
      reflection: "How long can the consumer safely retain event identities?",
    },
    assignment:
      "Build POST /loans as a Spring service in an isolated local repository. Derive member from authentication. Require BORROW permission and positive book ID. Use 201 for creation, 200 for an identical replay, 400 for invalid input, 403 for insufficient permission and 409 for a changed payload or unavailable copy. Store the successful loan and stock change atomically. Return the same ID on replay.",
    starter: `CREATE TABLE stock(book int PRIMARY KEY,
  copies int NOT NULL CHECK (copies >= 0));
CREATE TABLE loans(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member text NOT NULL, request_key text NOT NULL,
  book int NOT NULL REFERENCES stock,
  UNIQUE(member, request_key));
-- Keep connection ownership in the transaction manager.
// Java service boundary
interface Desk {
  Receipt borrow(String member, String key, int book);
}
record Receipt(long id, boolean replay) {}`,
  },
  access: {
    path: "Security review",
    skill: "spring:security-boundary",
    requires: [
      "spring:security-filters",
      "spring:security-testing",
      "db:constraints",
    ],
    level: "Intermediate",
    minutes: 15,
    goal: "Review a read boundary and specify a negative integration test.",
    initial: {
      title: "A reader sees another member’s loan",
      brief:
        "Two authenticated members have READ permission. A member may read only their own loans. Both missing and foreign records must return 404 with an empty body. Logs may contain a request ID and outcome only. Review this proposed change.",
      code: `// GET /loans/{id} • READ checked by filter
LoanView detail(long id, Principal me) {
  var row = repo.findById(id).orElseThrow(Missing::new);
  log.info("loan {}", row);
  return view(row);
}`,
      trace: `Fixture    L6 • owner Blue
Request    Green • READ • L6
Filter     granted
Repository selected one row by ID
Response   200 • one loan
Log        full loan object (redacted)`,
      probe: [
        "HTTP status required for Green",
        "Current object log entries for Blue reading L6, Green reading L6 and Green reading a missing ID, once each",
      ],
      expected: [404, 2],
      hint: "Separate permission for the action from permission for this particular row. Check the second output channel.",
      explanation:
        "The filter covers the READ action. The query does not bind the resource to the authenticated owner. Scope the query to the trusted principal and ID and map an empty result to the same empty 404. Both successful ID lookups reach the logger, including the foreign read. A missing row throws before logging. Replace object logging with a request ID and outcome.",
      alternative:
        "A centralized policy check before any disclosure is defensible if every read path uses it and its missing and denied responses agree. Repository scoping also reduces accidental access. A method rename alone changes neither guarantee.",
      verify:
        "Seed two real owners and run the same ID through both identities and a missing ID. Assert status, empty denials, sanitized logs and unchanged state. A mock that always returns empty cannot establish the query predicate.",
      reflection:
        "Which assertion would catch a regression even if every authenticated request passes the filter?",
    },
    return: {
      title: "The collection leaks a total",
      brief:
        "The list displays two items per page with a total count. The count must use exactly the same authorization and open-loan predicates as the rows.",
      code: `SELECT id FROM loans
 WHERE member = :me AND open ORDER BY id LIMIT 2;
SELECT count(*) FROM loans WHERE open;`,
      trace: `member   open   closed
Blue       3       1
Green      4       2
Signed in as Blue, first page`,
      probe: [
        "Total returned by the current count",
        "Total the client is entitled to see",
      ],
      expected: [7, 3],
      hint: "The length of one page, the count of filtered rows and the global count are distinct quantities.",
      explanation:
        "The page query is scoped, but the count omits the member predicate. The response reveals a cross-member aggregate. Share the authorization and filter specification across both queries.",
      alternative:
        "A cursor and a scoped has-next query can avoid exact counts if the product contract permits it. Use a stable ordering and preserve scope on every continuation.",
      verify:
        "Add only Green rows. Blue’s total and first page must remain unchanged. Test a Blue member with no visible rows and a second page.",
      reflection:
        "How would you detect a count and page taken from different snapshots?",
    },
    assignment:
      "Implement GET /loans/{id} in the same local service. Enforce READ and owner scope from authenticated identity. Verify own, missing and different-owner reads. Keep exception responses and operational logs free of private details. Document what an isolated policy unit test cannot prove.",
    starter: `record LoanView(long id, int book) {}
interface LoanQueries {
  java.util.Optional<LoanView> visibleTo(
      String authenticatedMember, long loanId);
}
// Seed Blue and Green with one loan each.
// Exercise the real lookup with both identities.`,
  },
  report: {
    path: "Database performance",
    skill: "hibernate:fetch",
    requires: [
      "db:joins",
      "hibernate:fetch-pagination",
      "spring:integration-tests",
    ],
    level: "Advanced",
    minutes: 20,
    goal: "Account for ORM reads and protect the correctness of a summary.",
    initial: {
      title: "The growing circulation report",
      brief:
        "A staff-only report needs one count per branch including empty branches. In one fresh session the root query loads 100 branches, each with one loan. Ordinary lazy collections, no batch, subselect, extra-lazy or shared cache. The team suspects a missing index. Explain what the trace actually establishes.",
      code: `var branches = session.createQuery(
  "from Branch b order by b.id", Branch.class).list();
for (var b : branches)
  emit(b.id, b.loans.size());`,
      trace: `SELECT ... FROM branches ORDER BY id
SELECT ... FROM loans WHERE branch_id=?   [1]
SELECT ... FROM loans WHERE branch_id=?   [2]
...
SELECT ... FROM loans WHERE branch_id=?   [100]
Only SQL shape and cardinality were captured.`,
      probe: [
        "SELECT count for 100 branches",
        "SELECT count if the same report loads 12 branches instead",
      ],
      expected: [101, 13],
      hint: "Track the first access to each uninitialized collection. A faster individual statement need not change the statement count.",
      explanation:
        "A root query is followed by one collection initialization per branch. The trace measures fan-out, not elapsed time. A grouped left join projecting branch ID and count(child.id) avoids materializing the children and preserves zero-loan branches.",
      alternative:
        "For a small bounded result that also needs child data, a left fetch join can be appropriate. It multiplies physical rows. With pagination, page parent IDs first and fetch children separately. Batching reduces trips without guaranteeing one query.",
      verify:
        "Instrument SQL on a cold session. Assert the counts for zero, one and many loans and a bounded statement count as branch cardinality grows. Compare rows and plans before claiming a speedup.",
      reflection:
        "When might one joined query be more expensive than two bounded queries?",
    },
    return: {
      title: "Serialization after checkout",
      brief:
        "The report now returns a detached branch with a lazy loan collection. The DTO constructor runs after the transaction and session close. No open-session-in-view or lazy loading outside the session. Branch 9 has three loans.",
      code: `var b = loadAndClose(9);
return new Summary(b.id, b.loans.size());`,
      trace: `SELECT ... FROM branches WHERE id=9
Session closed
LazyInitializationException: could not initialize proxy
  at report.SummaryMapper.map(SummaryMapper.java:18)
  at report.Export.write(Export.java:44)`,
      probe: [
        "Additional SELECTs successfully issued after close",
        "Loan count required in a correct summary for branch 9",
      ],
      expected: [0, 3],
      hint: "A detached object retains its ID. Which operation still needs a live persistence context?",
      explanation:
        "The count forces access to uninitialized state after its session is gone. No collection query can run under these settings. Build the projection before closing the transaction.",
      alternative:
        "Initialize a deliberately bounded graph inside the transaction if later work needs the children. Keeping sessions open across serialization hides the query boundary and can surprise callers.",
      verify:
        "Close the session before rendering the DTO. Assert its data and zero SQL during serialization. Include an empty branch.",
      reflection:
        "What promise should a service make to code consuming its result?",
    },
    assignment:
      "Build a read-only report over a disposable database. Compare cold-session SELECT counts and output rows for the original traversal and a replacement. Include a branch with no loans. Keep timing claims separate from statement counts.",
    starter: `record Summary(int branchId, long loans) {}
interface Report {
  java.util.List<Summary> summarize();
}
// Fixtures • branch 1 empty, branch 2 has two loans.
// Assert consecutive calls in separate sessions.`,
  },
  merge: {
    path: "Change review",
    skill: "devops:git",
    requires: ["devops:ci", "java:exceptions", "lld:testing"],
    level: "Intermediate",
    minutes: 15,
    goal: "Trace a clean merge through a broken contract and design a regression.",
    initial: {
      title: "The renewal that lasts a month",
      brief:
        "The service accepts whole days. Internally expiry is hours. A renewal should extend by exactly the requested days. Both branches pass the same one-day contract in isolation. Git merges them without a conflict. Inspect the combined behavior before approving release.",
      code: `// Base: expiry = normalize(days) * multiplier()
// Base normalize returns days, multiplier returns 24.
// Branch A in normalization
- return days
+ return days * 24
// Branch A also sets multiplier to 1.
// Branch B in caller
- return normalize(days) * multiplier()
+ return normalize(days) * 24`,
      trace: `merge-file   exit 0
parse        passed
normalize(1) => 24
caller       normalize(days) * 24
renewal-contract: expected 24 hours, observed mismatch`,
      probe: [
        "Hours produced for one day by the merge",
        "Hours required for two days",
      ],
      expected: [576, 48],
      hint: "Follow the unit returned by each function across both changes. Count conversions on the integrated path.",
      explanation:
        "The independently valid changes compose two conversions. A clean textual merge checks neither parsing nor domain units. Restore a single conversion boundary and make its units explicit. A named duration value reduces ambiguity.",
      alternative:
        "Keep normalization in days and convert at the edge, or normalize once to hours and consume hours. Revert the incompatible change if the release window is too short. Existing wrong expiry data needs a separate audit.",
      verify:
        "Test the merged public entry for one and two days against a duration contract, plus rejection of zero and negative input at the API. A mocked normalizer could conceal the defect. Gate deployment on the integrated build.",
      reflection:
        "Could reverting the binary repair previously persisted expiry timestamps?",
    },
    return: {
      title: "The green build with a broken check",
      brief:
        "One branch adds a test expecting a fresh counter. A second independently adds an export test. Both use the same static service in the merged test process. Each test starts with zero in isolation. Determine why the failure appears only in the combined run.",
      code: `static int exports;
void exportTest() { exports++; }
void emptyTest() { assertEquals(0, exports); }`,
      trace: `build A      emptyTest alone     PASS
build B      exportTest alone    PASS
merged       exportTest then emptyTest
AssertionFailedError at ReportsTest.emptyTest`,
      probe: [
        "Value seen by emptyTest in merged order",
        "Value seen by emptyTest if run first in a fresh process",
      ],
      expected: [1, 0],
      hint: "A fresh JUnit test instance does not recreate static state. Draw the write that survives between methods.",
      explanation:
        "The two changes share mutable process state. Construct a fresh service per test and inject it. A fixed run order merely masks the dependency. If a shared resource is unavoidable, isolate its namespace and lifecycle.",
      alternative:
        "Resetting in a fixture can work for strictly serialized tests. Parallel tests still need isolation or explicit synchronization. Avoid a production singleton solely for a test convenience.",
      verify:
        "Run both orders and repeat in the same process. Exercise parallel workers only when state is isolated. Test a real counter boundary instead of mocking the increment.",
      reflection:
        "How would a test-only rollback differ from rolling back a database migration?",
    },
    assignment:
      "In a disposable Git repository, split duration normalization and its caller into two changes. Check each branch, then the merged behavior. Record the failing contract, a correction and a rollback decision. Keep the existing clean-merge parse counterexample as a separate check.",
    starter: `// Renewal.java
class Renewal {
  static int normalize(int days) { return days; }
  static int multiplier() { return 24; }
  static int hours(int days) {
    return normalize(days) * multiplier();
  }
}`,
  },
};

// Vary a single input after submission. Each row names a fully specified local model.
export function compare(id: Lab, second: boolean) {
  const rows = (
    name: string,
    labels: [string, string],
    values: [string, string, string][],
  ) => ({ name, labels, values });
  switch (id) {
    case "escalate": case "align": return judgment[id][second?"return":"initial"].model;
    case "tracework":
    case "patchwork":
    case "reviewwork":
    case "testwork":
    case "evolve":
    case "integrate":
    case "ticket":
      return workCases[id][second ? "return" : "initial"].model;
    case "progress":
    case "runtime":
    case "tail":
    case "freshness":
    case "cascade":
    case "canary":
    case "delivery":
      return operations[id][second ? "return" : "initial"].model;
    case "boundary":
    case "wiring":
    case "grain":
    case "fetching":
    case "transport":
    case "checkout":
      return backend[id][second ? "return" : "initial"].model;
    case "decode":
      return second
        ? rows(
            "Tag shape",
            ["Components with split limit −1", "Current outcome"],
            [
              ["ENG", "1", "Index error"],
              ["SCI:", "2", "Empty code rejected"],
              ["ART:7:9", "3", "Silently uses 7"],
              ["ART:9", "2", "Uses 9"],
            ],
          )
        : rows(
            "Submitted token",
            ["Conversion", "Insert calls"],
            [
              ["14d", "Conversion fails", "0"],
              ["0", "0 · range fails", "0"],
              ["14", "14 · accepted", "1"],
              ["2147483648", "Outside int range", "0"],
            ],
          );
    case "signal":
      return second
        ? rows(
            "Queue delay",
            ["Arrival from dispatch", "Client before 100 ms"],
            [3, 84, 95].map((n) => [
              n + " ms",
              15 + n + " ms",
              n + 15 < 100 ? "Success" : "Timeout",
            ]),
          )
        : rows(
            "Worker fate",
            ["Gateway observes", "Durable receipts"],
            [
              ["No delivery", "Timeout", "0"],
              ["Commit and lose reply", "Timeout", "1"],
              ["Commit and timely reply", "Success", "1"],
            ],
          );
    case "dock":
      return second
        ? rows(
            "Container data lifecycle",
            ["Writable layer", "Retained mount"],
            [
              ["Restart", "2 receipts", "2 receipts"],
              ["Replace", "0 receipts", "2 receipts"],
              ["Replace and discard volume", "0 receipts", "0 receipts"],
            ],
          )
        : rows(
            "D8 instance at the routing gate",
            ["Live → ready", "Checkout result"],
            [
              ["A · missing port", "Exit → no route", "No listener"],
              ["B · loopback DB", "200 → 503", "Withheld"],
              ["C · old schema", "200 → 200", "500 · missing column"],
              ["C · compatible schema", "200 → 200", "Success in this fixture"],
            ],
          );
    case "rollout":
      return second
        ? rows(
            "Cached client compatibility",
            ["Old client", "New client"],
            [
              ["Days only", "2 days", "Parse failure"],
              ["Hours only", "Parse failure", "48 hours"],
              ["Both fields", "2 days", "48 hours"],
            ],
          )
        : rows(
            "Last completed release phase",
            ["Old reader", "Compatible reader"],
            [
              [
                "P1 · before expansion",
                "L1 · 2 days",
                "Hours query unavailable",
              ],
              ["P2 · backfill", "L1 · 2 days", "L1 · 48 h"],
              ["P3 · first new insert", "L2 unreadable", "L2 · 36 h"],
              [
                "P4 · binary revert attempted",
                "Rollback unsafe",
                "Keep hours support",
              ],
            ],
          );
    case "relay":
      return second
        ? rows(
            "Snapshot arrival sequence",
            ["Only deduplicate", "Also check version"],
            [
              ["5 then 6", "6 · returned", "6 · returned"],
              ["6 then 5", "5 · on loan", "6 · returned"],
              ["6 then 5 then 6 again", "5 · on loan", "6 · returned"],
            ],
          )
        : rows(
            "Consumer crash with one confirmed publication",
            ["Ack before commit", "Commit before ack"],
            [
              [
                "Before either step",
                "Redelivery → 1 credit",
                "Redelivery → 1 credit",
              ],
              [
                "Between steps",
                "No redelivery → 0 credits",
                "Redelivery → 1 credit",
              ],
              ["After both", "1 credit", "1 credit"],
            ],
          );
    case "surge":
      return second
        ? rows(
            "Trial outcome for sixteen arrivals",
            ["Forwarded", "Shed"],
            [
              ["Probe succeeds", "2 calls", "14 requests"],
              ["Probe fails and reopens through 12s", "1 call", "15 requests"],
            ],
          )
        : rows(
            "Single-owner search deadline",
            ["Nested · unbounded time", "One retry owner"],
            [
              ["239 ms", "120 calls", "20 calls"],
              ["350 ms", "120 calls", "40 calls"],
              ["429 ms", "120 calls", "40 calls"],
              ["430 ms", "120 calls", "60 calls"],
            ],
          );
    case "client":
      return second
        ? rows(
            "Receipt arrival",
            ["Last callback", "Current request"],
            [
              ["42 then 43", "43", "43"],
              ["43 then 42", "42", "43"],
            ],
          )
        : rows(
            "Attempts for one intent",
            ["Fresh keys", "Stable key"],
            [
              ["One", "1", "1"],
              ["Two", "2", "1"],
              ["Three", "3", "1"],
            ],
          );
    case "counter":
      return second
        ? rows(
            "Source after dispatch",
            ["Alias size", "Snapshot size"],
            [
              ["Append", "2", "1"],
              ["Clear", "0", "1"],
            ],
          )
        : rows(
            "Worker schedule",
            ["Split update", "Atomic increment"],
            [
              ["Serial", "2", "2"],
              ["Both read first", "1", "2"],
            ],
          );
    case "rollback":
      return second
        ? rows(
            "Outer outcome",
            ["Joined markers", "Separate markers"],
            [
              ["Commit", "1", "1"],
              ["Rollback", "0", "1"],
            ],
          )
        : rows(
            "Notification outcome inside the loan transaction",
            ["Catch only", "Explicit rollback"],
            [
              ["Delivered", "2 copies", "2 copies"],
              ["Throws", "2 copies", "3 copies"],
            ],
          );
    case "replay":
      return second
        ? rows(
            "Failure instant",
            ["Increment then acknowledge", "Transactional event claim"],
            [
              [
                "Crash before commit, then retry",
                "1 copy restored",
                "1 copy restored",
              ],
              [
                "Crash after commit, then retry",
                "2 copies restored",
                "1 copy restored",
              ],
              ["Two distinct events", "2 copies restored", "2 copies restored"],
            ],
          )
        : rows(
            "Requests for book 42, three copies available",
            ["Generated loan ID only", "Unique member and request key"],
            [
              ["One request", "1 loan · 2 left", "1 loan · 2 left"],
              [
                "Same member and key twice",
                "2 loans · 1 left",
                "1 loan · 2 left",
              ],
              [
                "Different members, same key",
                "2 loans · 1 left",
                "2 loans · 1 left",
              ],
            ],
          );
    case "access":
      return second
        ? rows(
            "Other members’ open loans",
            ["Global total", "Blue’s scoped total"],
            [0, 4, 9].map((n) => [String(n), String(3 + n), "3"]),
          )
        : rows(
            "Reader and resource",
            ["Current implementation", "Scoped and redacted"],
            [
              ["Blue reads L6", "200 · object logged", "200 · outcome only"],
              ["Green reads L6", "200 · object logged", "404 · outcome only"],
              [
                "Green reads missing ID",
                "404 · no object",
                "404 · outcome only",
              ],
            ],
          );
    case "report":
      return second
        ? rows(
            "Session boundary",
            ["Read lazy size after close", "Project count before close"],
            [
              ["Empty branch", "Initialization error", "0 · no extra SQL"],
              ["Three loans", "Initialization error", "3 · no extra SQL"],
            ],
          )
        : rows(
            "Branches, one loan each",
            ["Cold lazy traversal", "Grouped projection"],
            [1, 12, 100].map((n) => [
              String(n),
              1 + n + " SELECTs",
              "1 SELECT",
            ]),
          );
    case "merge":
      return second
        ? rows(
            "Test order in fresh process",
            ["Shared counter", "Per-test counter"],
            [
              ["Empty check only", "0 · pass", "0 · pass"],
              ["Export then empty check", "1 · fail", "0 · pass"],
              ["Empty check then export", "0 · pass", "0 · pass"],
            ],
          )
        : rows(
            "Days requested",
            ["Integrated version", "One conversion"],
            [1, 2, 7].map((n) => [
              String(n),
              n * 24 * 24 + " hours",
              n * 24 + " hours",
            ]),
          );
  }
}
export function assessedSkill(id: Lab, stage: "initial" | "return") {
  if(stage==="return"&&id==="escalate")return "hld:observability";
  if(stage==="return"&&id==="align")return "devops:release";
  if (stage === "return" && id === "tracework") return "java:streams";
  if (stage === "return" && id === "patchwork") return "java:iteration";
  if (stage === "return" && id === "reviewwork") return "db:pagination";
  if (stage === "return" && id === "testwork") return "db:constraints";
  if (stage === "return" && id === "evolve") return "spring:validation";
  if (stage === "return" && id === "integrate") return "devops:ci";
  if (stage === "return" && id === "ticket") return "spring:idempotency";
  if (stage === "return" && id === "progress") return "java:executors";
  if (stage === "return" && id === "runtime") return "os:observability";
  if (stage === "return" && id === "tail") return "hld:overload";
  if (stage === "return" && id === "freshness") return "db:replication";
  if (stage === "return" && id === "cascade") return "hld:reliability";
  if (stage === "return" && id === "canary") return "devops:probes";
  if (stage === "return" && id === "delivery") return "hld:streaming";
  if (stage === "return" && id === "boundary") return "spring:validation";
  if (stage === "return" && id === "wiring") return "spring:transactions";
  if (stage === "return" && id === "grain") return "db:query-plan";
  if (stage === "return" && id === "fetching") return "hibernate:states";
  if (stage === "return" && id === "transport") return "net:tcp";
  if (stage === "return" && id === "checkout") return "spring:errors";
  if (stage === "return" && id === "merge") return "devops:ci";
  if (stage === "return" && id === "replay") return "hld:queues";
  if (stage === "return" && id === "client") return "net:timeouts";
  if (stage === "return" && id === "counter") return "java:reference-copy";
  if (stage === "return" && id === "rollback") return "spring:transactions";
  if (stage === "return") {
    if (id === "dock") return "devops:storage";
    if (id === "rollout") return "hld:apis";
    if (id === "relay") return "hld:streaming";
    if (id === "surge") return "hld:overload";
  }
  return cases[id].skill;
}
