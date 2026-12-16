import type { BackendTrack } from "./backend.js";
export const workCases = {
  tracework: {
    path: "Reading a service",
    skill: "java:method-calls",
    requires: ["java:types", "spring:service"],
    goal: "Trace one input across Java files and locate the boundary that changes its meaning.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "The quote that changed twice",
      brief:
        "A customer questions a two-seat quote. Reconstruct the execution before asking for a policy change.",
      code: "Acceptance criteria · Return cents after a fixed order rebate and then a per-seat fee. Apply each rule once.",
      trace: "Work item W1A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-01T10:00:00.000Z",
        focus: "W1A",
        coverage:
          "Java 21. Nonnegative inputs in the shown range. One request, two seats at 500 cents each.",
        events: [
          [0, "INFO", "W1A", "api", "Quote.amount(2)"],
          [1, "WARN", "OTHER", "noise", "Another order had a coupon override"],
          [2, "INFO", "W1A", "pricing", "Entered rebate with base 1000"],
          [3, "INFO", "W1A", "billing", "Fee applied for two seats"],
        ],
        files: [
          {
            file: "Quote.java",
            first: 1,
            lines: [
              "class Quote {",
              "  static int amount(int seats) {",
              "    int base = Rates.base(seats);",
              "    return Rates.rebate(base) + Fees.forSeats(seats);",
              "  }",
              "}",
            ],
          },
          {
            file: "Rates.java",
            first: 1,
            lines: [
              "class Rates {",
              "  static int base(int n) { return n * 500; }",
              "  static int rebate(int total) { return total - 100; }",
              "}",
            ],
          },
          {
            file: "Fees.java",
            first: 1,
            lines: [
              "class Fees {",
              "  static int forSeats(int n) { return 30 * n; }",
              "}",
            ],
          },
        ],
        claims: [
          "Rebate applies to each seat",
          "One rebate and two seat fees match the contract",
          "Fees are subtracted before rebate",
        ],
        provenance:
          "Synthetic ticket and trace. Java behavior checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W1A?",
        "Final quote in cents",
      ],
      expected: [2, 960],
      hint: "Annotate every intermediate amount with its unit and scope.",
      explanation:
        "E01 supplies two seats. Rates.base yields 1000 in E03. The only rebate call reduces it to 900. E04 adds two lots of 30. No defect is established.",
      alternative:
        "Keep the calculation. Expose a breakdown or rename rebate to indicate order scope. Moving the discount inside the per-seat multiplication changes the policy.",
      verify:
        "Check one and two seats against an independent breakdown. Verify that adding a seat changes the result by 530 and leaves the rebate fixed.",
      reflection:
        "What policy decision is needed before accepting a zero-seat order?",
      repair: [
        "Follow the method arguments across all three files.",
        "Subtract once, then add the fee for each seat.",
      ],
      model: {
        name: "Quote size",
        labels: ["After rebate", "With fees"],
        values: [
          ["One", "400", "430"],
          ["Two", "900", "960"],
        ],
      },
    },
    return: {
      title: "The short reading list",
      brief:
        "A caller wants two visible titles. Find the earliest boundary that discards a candidate.",
      code: "Acceptance criteria · Return the first two visible IDs in source order when available.",
      trace: "Work item W1B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-02T10:00:00.000Z",
        focus: "W1B",
        coverage:
          "Stable list. Negative IDs are hidden. No database pagination or parallel stream.",
        events: [
          [0, "INFO", "W1B", "api", "Ordered list contains four entries"],
          [1, "INFO", "W1B", "policy", "Checked -3"],
          [2, "WARN", "OTHER", "noise", "Index update lagged on another list"],
          [3, "INFO", "W1B", "policy", "Checked 4"],
          [4, "ERROR", "W1B", "test", "List length mismatch"],
        ],
        files: [
          {
            file: "Shelf.java",
            first: 1,
            lines: [
              "import java.util.List;",
              "class Shelf {",
              "  static List<Integer> list(List<Integer> ids) {",
              "    return ids.stream().limit(2)",
              "      .filter(Policy::visible).toList();",
              "  }",
              "}",
            ],
          },
          {
            file: "Policy.java",
            first: 1,
            lines: [
              "class Policy {",
              "  static boolean visible(int id) { return id > 0; }",
              "}",
            ],
          },
          {
            file: "ShelfTest.txt",
            first: 1,
            lines: ["input [-3,4,5,6]", "expected [4,5]"],
          },
        ],
        claims: [
          "The predicate never sees the third input",
          "Visibility inverts all positive IDs",
          "The source is missing ID 5",
        ],
        provenance:
          "Synthetic ticket and trace. Java behavior checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W1B?",
        "Number of IDs returned by current code",
      ],
      expected: [1, 1],
      hint: "Write the input and output sequence at each stream operation.",
      explanation:
        "E02 and E04 account for the two candidates admitted by limit. Only 4 survives. The predicate is correct. The placement of the limit changes the meaning.",
      alternative:
        "Filter before taking two, or apply the same visibility rule before limiting in a stable repository query. Loading a whole table to repair pagination is unnecessary.",
      verify:
        "Include hidden prefixes, all hidden and fewer than two visible items. Assert both order and size.",
      reflection: "What extra information would a paged upstream source need?",
      repair: [
        "Track where traversal stops.",
        "Count surviving IDs, not inspected candidates.",
      ],
      model: {
        name: "Order on the given list",
        labels: ["Candidates checked", "Visible IDs"],
        values: [
          ["Limit first", "2", "4"],
          ["Filter first", "3", "4 and 5"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Check one and two seats against an independent breakdown. Verify that adding a seat changes the result by 530 and leaves the rebate fixed.",
    starter:
      "Record acceptance examples before editing. What policy decision is needed before accepting a zero-seat order?",
  },
  patchwork: {
    path: "Minimal repairs",
    skill: "java:types",
    requires: ["java:scope", "java:collections"],
    goal: "Find the smallest counterexample and repair a bug without losing boundary behavior.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "Full warehouse, negative report",
      brief:
        "A report sometimes shows a negative byte total. Review the proposed long return type.",
      code: "Acceptance criteria · Multiply two nonnegative int inputs and return the exact long product, including zero.",
      trace: "Work item W2A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-03T10:00:00.000Z",
        focus: "W2A",
        coverage:
          "Java int arithmetic. Report the corrected total in millions of bytes.",
        events: [
          [0, "INFO", "W2A", "job", "Count and size both 50000"],
          [
            1,
            "WARN",
            "OTHER",
            "noise",
            "A different import had negative counts",
          ],
          [2, "ERROR", "W2A", "test", "Long result still negative after cast"],
        ],
        files: [
          {
            file: "Volume.java",
            first: 1,
            lines: [
              "class Volume {",
              "  static long bytes(int count, int size) {",
              "    return count * size;",
              "  }",
              "}",
            ],
          },
          {
            file: "attempt.diff",
            first: 1,
            lines: [
              "- return count * size;",
              "+ return (long) (count * size);",
            ],
          },
          {
            file: "red.txt",
            first: 1,
            lines: [
              "bytes(50000,50000)",
              "expected 2500000000",
              "observed -1794967296",
            ],
          },
        ],
        claims: [
          "The return type alone widens both inputs",
          "A negative parameter is required",
          "The proposed cast runs after overflowing int multiplication",
        ],
        provenance:
          "Synthetic ticket and trace. Java counterexamples checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W2A?",
        "Correct total in whole millions of bytes",
      ],
      expected: [3, 2500],
      hint: "Place a type next to each operand before evaluating the parentheses.",
      explanation:
        "E01 uses valid inputs. The int product wraps before either return conversion or outer cast. E03 follows even when the receiving variable is long.",
      alternative:
        "Promote one operand first, or use Math.multiplyExact with long operands. Every product of two nonnegative int values fits long. Preserve input checks.",
      verify:
        "Test zero, 46340 squared, 46341 squared and 50000 squared. Assert exact values rather than just positivity.",
      reflection: "What changes if inputs become long?",
      repair: [
        "Locate the first operation that loses information.",
        "Convert the mathematical product to millions after widening.",
      ],
      model: {
        name: "Cast location",
        labels: ["Arithmetic type", "Returned bytes"],
        values: [
          ["After product", "int", "-1794967296"],
          ["First operand", "long", "2500000000"],
        ],
      },
    },
    return: {
      title: "The recurring expired job",
      brief:
        "A cleanup pass reports success but leaves expired work. Trace the list after each mutation.",
      code: "Acceptance criteria · Delete all negative values from the same mutable list, retaining remaining order.",
      trace: "Work item W2B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-04T10:00:00.000Z",
        focus: "W2B",
        coverage:
          "ArrayList input [-1,-2,3,-4]. Single thread. No external aliases mutate the list.",
        events: [
          [0, "INFO", "W2B", "job", "Started with four jobs"],
          [1, "INFO", "W2B", "job", "Removed index zero"],
          [2, "WARN", "OTHER", "noise", "Concurrent update elsewhere"],
          [3, "INFO", "W2B", "job", "Removed index two"],
          [4, "ERROR", "W2B", "test", "Negative work remains"],
        ],
        files: [
          {
            file: "Cleanup.java",
            first: 1,
            lines: [
              "import java.util.List;",
              "class Cleanup {",
              "  static void purge(List<Integer> xs) {",
              "    for (int i=0; i<xs.size(); i++)",
              "      if (xs.get(i)<0) xs.remove(i);",
              "  }",
              "}",
            ],
          },
          {
            file: "proposed.diff",
            first: 1,
            lines: ["- i<xs.size()", "+ i<=xs.size()"],
          },
        ],
        claims: [
          "A concurrent writer must have restored an item",
          "The index advances past a shifted neighbor",
          "Including the upper bound fixes deletion",
        ],
        provenance:
          "Synthetic ticket and trace. Java counterexamples checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W2B?",
        "List size after current pass",
      ],
      expected: [2, 2],
      hint: "Redraw indices immediately after E02.",
      explanation:
        "Removing -1 shifts -2 into position zero. The increment visits 3 next. E04 removes -4. The result is [-2,3]. The inclusive bound risks an invalid access.",
      alternative:
        "Use removeIf on the mutable list or iterate backward. An iterator with remove also preserves order. Replacing the list breaks the identity requirement.",
      verify:
        "Run adjacent negatives, all negatives, empty and already-clean lists. Assert the same instance, exact order and an idempotent second pass.",
      reflection: "What would change for an unmodifiable input?",
      repair: [
        "Trace the shifted element before increment.",
        "Count successful removals, not negative inputs.",
      ],
      model: {
        name: "Pass strategy",
        labels: ["Size", "Remaining negatives"],
        values: [
          ["Forward increment", "2", "1"],
          ["removeIf", "1", "0"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Test zero, 46340 squared, 46341 squared and 50000 squared. Assert exact values rather than just positivity.",
    starter:
      "Record acceptance examples before editing. What changes if inputs become long?",
  },
  reviewwork: {
    path: "Review a change",
    skill: "spring:security-boundary",
    requires: ["db:filtering", "db:joins"],
    goal: "Review a query diff for access scope, stable ordering and bounded work.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "Review the export projection",
      brief:
        "A refactor makes a support export easier to extend. Review the data boundary before discussing naming.",
      code: "Acceptance criteria · Only ticket ID and public label may cross the export boundary. Private columns stay inside storage.",
      trace: "Work item W3A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-05T10:00:00.000Z",
        focus: "W3A",
        coverage:
          "Synthetic schema only. The writer serializes every result column. Row ownership filtering is unchanged.",
        events: [
          [0, "INFO", "W3A", "export", "Requested public support CSV"],
          [1, "INFO", "W3A", "schema", "Migration added staff_code"],
          [2, "WARN", "OTHER", "noise", "Formatter requested a naming change"],
          [3, "ERROR", "W3A", "test", "Header contract expected two fields"],
        ],
        files: [
          {
            file: "Export.diff",
            first: 1,
            lines: [
              "- SELECT id, label FROM support ORDER BY id;",
              "+ SELECT * FROM support ORDER BY id;",
            ],
          },
          {
            file: "schema.sql",
            first: 1,
            lines: [
              "CREATE TABLE support(id int primary key,",
              " label text, internal_note text, staff_code text);",
            ],
          },
          {
            file: "Writer.java",
            first: 1,
            lines: [
              "// For every selected column",
              "// emit its label and value in CSV order.",
            ],
          },
        ],
        claims: [
          "Wildcard selection expands the export past its allowlist",
          "Row ordering restricts output columns",
          "A column rename alone restores confidentiality",
        ],
        provenance:
          "Synthetic ticket and trace. Query behavior checked on disposable PostgreSQL.",
      },
      probe: [
        "Which finding belongs in the handoff for W3A?",
        "Extra columns selected per row",
      ],
      expected: [1, 2],
      hint: "Compare the result metadata with the allowed header before looking at any values.",
      explanation:
        "E02 changes the shape of SELECT *. E04 concerns a two-column contract. Four columns reach the writer regardless of row order. A row filter cannot constrain columns.",
      alternative:
        "Block the change. Restore an explicit projection or use a restricted view and typed export object. Keep a header allowlist as a second check. Avoid logging sensitive samples.",
      verify:
        "Add another internal field to a disposable schema. Assert exact exported headers and stable order before and after. Include empty results.",
      reflection:
        "What prevents a future schema migration from silently changing the public contract?",
      repair: [
        "Compare selected names to the declared allowlist.",
        "Subtract the permitted columns from the schema width.",
      ],
      model: {
        name: "Projection after schema growth",
        labels: ["Columns now", "After one more internal field"],
        values: [
          ["Wildcard", "4", "5"],
          ["Explicit pair", "2", "2"],
        ],
      },
    },
    return: {
      title: "A cheaper feed page",
      brief:
        "Review a proposed faster second page. A teammate wants to remove the tie breaker. Decide which guarantees must survive.",
      code: "Acceptance criteria · Newest first with descending ID for ties. Continue strictly after the last pair and return at most two rows.",
      trace: "Work item W3B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-06T10:00:00.000Z",
        focus: "W3B",
        coverage:
          "Static snapshot. Rows (stamp,id) are (9,8),(9,7),(9,6),(8,5). Page one ends at (9,7). Both columns non-null.",
        events: [
          [0, "INFO", "W3B", "api", "Cursor carries stamp 9 and id 7"],
          [1, "WARN", "OTHER", "noise", "Other feed reported a cold index"],
          [2, "INFO", "W3B", "repo", "Current predicate binds stamp only"],
          [3, "ERROR", "W3B", "test", "Second page missing an eligible row"],
        ],
        files: [
          {
            file: "Feed.sql",
            first: 1,
            lines: [
              "SELECT id FROM feed",
              "WHERE stamp < 9",
              "ORDER BY stamp DESC, id DESC LIMIT 2;",
            ],
          },
          {
            file: "patch.diff",
            first: 1,
            lines: ["- ORDER BY stamp DESC, id DESC", "+ ORDER BY stamp DESC"],
          },
          {
            file: "index.sql",
            first: 1,
            lines: ["CREATE INDEX feed_order ON feed(stamp DESC,id DESC);"],
          },
        ],
        claims: [
          "The new index guarantees a faster execution",
          "Ties can be discarded at page boundaries",
          "The predicate loses a tied row and the patch weakens ordering",
        ],
        provenance:
          "Synthetic ticket and trace. Query behavior checked on disposable PostgreSQL.",
      },
      probe: [
        "Which finding belongs in the handoff for W3B?",
        "Eligible IDs skipped by the current predicate",
      ],
      expected: [3, 1],
      hint: "List the ordered tuples after the cursor before applying the SQL.",
      explanation:
        "E01 retains both fields but E03 discards one. ID 6 is later in the order despite sharing stamp 9. The current query returns 5 alone. No timing evidence establishes a speedup.",
      alternative:
        "Use a strict tuple comparison on (stamp,id) or its equivalent disjunction. Keep both sort keys. Measure plans on representative data before accepting index write cost.",
      verify:
        "Walk all pages with many ties, an empty final page and a boundary cursor. Compare concatenated IDs to one ordered snapshot and measure buffers separately.",
      reflection:
        "How would updates to sort keys between page requests change the guarantee?",
      repair: [
        "Compare the sort tuple to the cursor predicate.",
        "Count the rows sharing the last timestamp after ID 7.",
      ],
      model: {
        name: "Continuation condition",
        labels: ["Page IDs", "Skipped"],
        values: [
          ["Stamp only", "5", "1"],
          ["Full pair", "6 and 5", "0"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Add another internal field to a disposable schema. Assert exact exported headers and stable order before and after. Include empty results.",
    starter:
      "Record acceptance examples before editing. What prevents a future schema migration from silently changing the public contract?",
  },
  testwork: {
    path: "Failing test triage",
    skill: "spring:testing",
    requires: ["spring:mvc", "db:relational"],
    goal: "Identify a missing test boundary and choose a regression that reaches it.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "The green controller unit",
      brief:
        "A direct controller test passes while an HTTP test rejects the same quantity. Decide which test reaches the public boundary.",
      code: "Acceptance criteria · For valid JSON with quantity zero, reject before order service invocation. Isolate MVC with security filters disabled.",
      trace: "Work item W4A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-07T10:00:00.000Z",
        focus: "W4A",
        coverage:
          "Spring MVC slice. Direct Java calls use a permissive service double. No method-validation proxy in the direct test.",
        events: [
          [
            0,
            "INFO",
            "W4A",
            "unit",
            "Direct method entered with quantity zero",
          ],
          [1, "INFO", "W4A", "unit", "Stub accepted argument"],
          [
            2,
            "WARN",
            "OTHER",
            "noise",
            "Another test rejected an expired login",
          ],
          [3, "INFO", "W4A", "mvc", "Request bound to quantity zero"],
          [
            4,
            "ERROR",
            "W4A",
            "test",
            "Field validation rejected request before dispatch to controller method",
          ],
        ],
        files: [
          {
            file: "OrderInput.java",
            first: 1,
            lines: ["record OrderInput(@Min(1) int quantity) {}"],
          },
          {
            file: "Controller.java",
            first: 1,
            lines: [
              '@PostMapping("/orders")',
              "void submit(@Valid @RequestBody OrderInput body) {",
              "  orders.create(body);",
              "}",
            ],
          },
          {
            file: "test-output.txt",
            first: 1,
            lines: [
              "Direct new Controller(fake).submit(zero) → accepted",
              "MockMvc POST valid JSON, quantity 0 → 400",
            ],
          },
        ],
        claims: [
          "The service rejected the MVC call",
          "The direct call omits the MVC validation boundary",
          "The request failed JSON parsing",
        ],
        provenance:
          "Synthetic ticket and trace. MVC validation and direct Java calls checked separately.",
      },
      probe: [
        "Which finding belongs in the handoff for W4A?",
        "Service calls from the MVC request alone",
      ],
      expected: [2, 0],
      hint: "Separate the two test runners and trace who invokes the controller.",
      explanation:
        "E01 and E02 only prove behavior of an ordinary Java call. E04 confirms decoding. E05 stops the second path before the controller. Filters are disabled in this slice.",
      alternative:
        "Keep the direct test for delegation with valid data. Add an MVC test for status, field errors and zero service calls. Validate domain invariants at the service too if other callers exist.",
      verify:
        "Use malformed JSON, zero and one. Assert conversion and validation errors separately. Include a full authenticated request in a distinct integration test.",
      reflection:
        "Which claim about authentication would this slice be unable to support?",
      repair: [
        "Locate the framework step the direct call bypasses.",
        "Do not include calls made by the unit-test double.",
      ],
      model: {
        name: "Invalid quantity entry point",
        labels: ["Validation performed by MVC", "Service calls"],
        values: [
          ["Direct", "No", "1"],
          ["HTTP slice", "Yes", "0"],
        ],
      },
    },
    return: {
      title: "False confidence in uniqueness",
      brief:
        "A fake repository reports duplicates but duplicate reservations appear in storage. Decide which invariant the tests actually exercise.",
      code: "Acceptance criteria · Allow at most one reservation for a given account and key. Every reservation must have a key.",
      trace: "Work item W4B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-08T10:00:00.000Z",
        focus: "W4B",
        coverage:
          "PostgreSQL 17 default unique semantics. Both requests use account 8 and missing keys. Both inserts commit individually.",
        events: [
          [0, "INFO", "W4B", "unit", "Fake rejected second missing token"],
          [
            1,
            "WARN",
            "OTHER",
            "noise",
            "A retry test used two different accounts",
          ],
          [2, "INFO", "W4B", "db", "First insert committed"],
          [3, "INFO", "W4B", "db", "Second insert also committed"],
          [4, "ERROR", "W4B", "test", "Expected duplicate rejection"],
        ],
        files: [
          {
            file: "reservations.sql",
            first: 1,
            lines: [
              "CREATE TABLE holds(account int NOT NULL, token text,",
              " UNIQUE(account,token));",
            ],
          },
          {
            file: "Fake.java",
            first: 1,
            lines: [
              "// fake uses Set of (account, token)",
              "// equal missing tokens count as duplicates",
            ],
          },
          {
            file: "run.txt",
            first: 1,
            lines: [
              "INSERT INTO holds VALUES (8,NULL);",
              "INSERT INTO holds VALUES (8,NULL);",
            ],
          },
        ],
        claims: [
          "Nullable keys invalidate the assumed uniqueness guarantee",
          "The second request changed account",
          "A committed duplicate proves the unique constraint is absent",
        ],
        provenance:
          "Synthetic ticket and trace. Constraint behavior checked on disposable PostgreSQL.",
      },
      probe: [
        "Which finding belongs in the handoff for W4B?",
        "Rows committed for account 8",
      ],
      expected: [1, 2],
      hint: "Check how the database treats two NULLs in a normal unique constraint.",
      explanation:
        "E03 and E04 are legal with default distinct NULLs. E01 models a different rule. Uniqueness alone cannot require a present token.",
      alternative:
        "Reject missing tokens and migrate to NOT NULL plus scoped uniqueness after reconciling historical rows. NULLS NOT DISTINCT alone still permits one missing token.",
      verify:
        "Test missing, repeated non-null and same token on different accounts against PostgreSQL. Race two equal requests and verify the final count from a new transaction.",
      reflection:
        "Why should a migration avoid inventing keys for historical duplicates?",
      repair: [
        "Compare nullability and uniqueness separately.",
        "Count actual commits rather than fake outcomes.",
      ],
      model: {
        name: "Two missing tokens",
        labels: ["Accepted", "Rejected"],
        values: [
          ["Unique only", "2", "0"],
          ["Also NOT NULL", "0", "2"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Use malformed JSON, zero and one. Assert conversion and validation errors separately. Include a full authenticated request in a distinct integration test.",
    starter:
      "Record acceptance examples before editing. Which claim about authentication would this slice be unable to support?",
  },
  evolve: {
    path: "Contract evolution",
    skill: "hld:apis",
    requires: ["net:http", "spring:mvc"],
    goal: "Preserve caller behavior while extracting defaults and adding stricter validation.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "A default that erases a choice",
      brief:
        "A TypeScript migration extracts retry settings. Determine whether a legacy opt-out survives.",
      code: "Acceptance criteria · Zero disables retries. Null or absent configuration uses two retries. Values are already validated nonnegative integers.",
      trace: "Work item W5A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-09T10:00:00.000Z",
        focus: "W5A",
        coverage:
          "One client. Every send fails. There is always one initial send.",
        events: [
          [0, "INFO", "W5A", "config", "Explicit retry count zero"],
          [1, "WARN", "OTHER", "noise", "Another tenant has default settings"],
          [2, "INFO", "W5A", "client", "First attempt failed"],
          [3, "ERROR", "W5A", "test", "Observed unexpected resend"],
        ],
        files: [
          {
            file: "policy.ts",
            first: 1,
            lines: [
              "export function retries(n?: number | null) {",
              "  return n || 2;",
              "}",
            ],
          },
          {
            file: "legacy.js",
            first: 1,
            lines: ["export const retries = n => n == null ? 2 : n;"],
          },
          {
            file: "adapter.ts",
            first: 1,
            lines: ["const attempts = 1 + retries(0);"],
          },
        ],
        claims: [
          "Both defaults preserve zero",
          "The adapter should remove the initial send",
          "Truthiness replaces the explicit opt-out",
        ],
        provenance:
          "Synthetic ticket and trace. JavaScript defaults checked offline.",
      },
      probe: [
        "Which finding belongs in the handoff for W5A?",
        "Total sends with the new helper",
      ],
      expected: [3, 3],
      hint: "Evaluate the default for zero and undefined independently.",
      explanation:
        "E01 carries a valid zero. JavaScript treats zero as falsy. The helper returns two, so the adapter schedules three sends. E04 is consistent with this change.",
      alternative:
        "Use nullish coalescing or an explicit null and undefined check. Keep one initial send. Keep invalid input validation at the boundary.",
      verify:
        "Compare old and new functions for undefined, null, zero, one and two. Assert actual total sends under a failure stub.",
      reflection: "Why would a default parameter alone fail for null?",
      repair: [
        "List values that trigger each defaulting rule.",
        "Add the initial send exactly once.",
      ],
      model: {
        name: "Explicit zero setting",
        labels: ["Retries", "Total sends"],
        values: [
          ["Logical OR", "2", "3"],
          ["Nullish default", "0", "1"],
        ],
      },
    },
    return: {
      title: "Required in the next version",
      brief:
        "A shared validator now rejects legacy submissions. Decide where the new requirement belongs.",
      code: "Acceptance criteria · Version 1 allows a missing label. Version 2 requires a nonblank label. Both reject a supplied blank label.",
      trace: "Work item W5B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-10T10:00:00.000Z",
        focus: "W5B",
        coverage:
          "Null represents omission in these Java adapters. Only the four cases in the test matrix are counted.",
        events: [
          [0, "INFO", "W5B", "api", "Legacy version 1 submitted no label"],
          [
            1,
            "INFO",
            "W5B",
            "validator",
            "Both versions now use one unconditional rule",
          ],
          [
            2,
            "WARN",
            "OTHER",
            "noise",
            "Another client submitted a blank label",
          ],
          [3, "ERROR", "W5B", "test", "Compatibility snapshot changed"],
        ],
        files: [
          {
            file: "Rules.java",
            first: 1,
            lines: [
              "class Rules {",
              "  static boolean accepts(int version, String label) {",
              "    return label != null && !label.isBlank();",
              "  }",
              "}",
            ],
          },
          {
            file: "matrix.txt",
            first: 1,
            lines: [
              "v1 missing → allow",
              "v1 blank → reject",
              "v2 missing → reject",
              "v2 named → allow",
            ],
          },
        ],
        claims: [
          "Both versions should accept missing labels",
          "A v2 presence rule was applied to v1",
          "Blank and absent are always interchangeable",
        ],
        provenance:
          "Synthetic ticket and trace. Java validation model checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W5B?",
        "Matrix cases the current rule rejects incorrectly",
      ],
      expected: [2, 1],
      hint: "Separate presence from content. Follow the omitted value in each version.",
      explanation:
        "E01 and E02 explain the v1 regression. Both blank rejection and v2 missing rejection still match. Only the first matrix cell changed incorrectly.",
      alternative:
        "Use versioned adapters with a shared nonblank check or branch only for absence. Reject unsupported versions before the adapter. Avoid turning blank into missing.",
      verify:
        "Run the matrix plus v2 whitespace and v1 named values. Verify whether explicit JSON null and omission are meant to be distinct before binding.",
      reflection: "When is it safe to remove the v1 branch?",
      repair: [
        "Compare each row to the versioned contract.",
        "Count false rejections, not all rejections.",
      ],
      model: {
        name: "Missing label rule",
        labels: ["v1", "v2"],
        values: [
          ["Unconditional required", "Reject", "Reject"],
          ["Version aware", "Allow", "Reject"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Compare old and new functions for undefined, null, zero, one and two. Assert actual total sends under a failure stub.",
    starter:
      "Record acceptance examples before editing. Why would a default parameter alone fail for null?",
  },
  integrate: {
    path: "Git integration",
    skill: "devops:git",
    requires: ["java:method-calls", "devops:build"],
    goal: "Resolve overlapping edits by preserving invariants and detect silent integration failures.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "Both branches fixed the limit",
      brief:
        "Two teams edited the same Java return line. Explain the conflict and propose one resolution that keeps both contracts.",
      code: "Acceptance criteria · Clamp any integer to the inclusive interval 1 through 50. Avoid changing valid values.",
      trace: "Work item W6A · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-11T10:00:00.000Z",
        focus: "W6A",
        coverage:
          "Three versions of the same method in a three-way merge. Test inputs -4, 1, 20, 50, 80.",
        events: [
          [0, "INFO", "W6A", "git", "Common base returned raw input"],
          [1, "INFO", "W6A", "branch", "Ours changed lower bound"],
          [2, "INFO", "W6A", "branch", "Theirs changed upper bound"],
          [
            3,
            "WARN",
            "OTHER",
            "noise",
            "Whitespace warning in a separate file",
          ],
          [4, "ERROR", "W6A", "test", "Overlapping return lines unresolved"],
        ],
        files: [
          { file: "base.java", first: 1, lines: ["return n;"] },
          { file: "ours.java", first: 1, lines: ["return Math.max(1, n);"] },
          { file: "theirs.java", first: 1, lines: ["return Math.min(50, n);"] },
          {
            file: "merge.diff",
            first: 1,
            lines: [
              "<<<<<<< ours",
              "return Math.max(1, n);",
              "=======",
              "return Math.min(50, n);",
              ">>>>>>> theirs",
            ],
          },
        ],
        claims: [
          "Either side alone loses a bound",
          "Choosing ours also enforces the upper bound",
          "A text conflict proves incompatible requirements",
        ],
        provenance:
          "Synthetic ticket and trace. Conflict reproduced with Git and resolution checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W6A?",
        "Inputs that violate the contract if only ours is kept",
      ],
      expected: [1, 1],
      hint: "Evaluate both branch functions at each extreme.",
      explanation:
        "E02 raises -4 to 1 but leaves 80 unchanged. E03 caps 80 but leaves -4 unchanged. E05 concerns the text. Both business rules can coexist.",
      alternative:
        "Compose min and max or use an explicit range branch. Compare against the common base before resolving. Preserve the intended API and both branches’ tests.",
      verify:
        "Test Integer.MIN_VALUE and MAX_VALUE plus the five samples. Check that applying the clamp twice never changes the result.",
      reflection: "Why is picking the branch with more passing tests unsafe?",
      repair: [
        "Recover both invariants from the branch edits.",
        "Count values above 50 after the lower clamp.",
      ],
      model: {
        name: "Resolution at input 80",
        labels: ["Output", "Inside contract"],
        values: [
          ["Ours", "80", "No"],
          ["Both bounds", "50", "Yes"],
        ],
      },
    },
    return: {
      title: "Clean merge, empty page",
      brief:
        "Two branches passed their tests. A merged API now skips the first page. Trace the index contract through both changes.",
      code: "Acceptance criteria · Public pages are numbered from one. Internal offsets start at zero. Page size ten. Inputs 1 through 100.",
      trace: "Work item W6B · static excerpts",
      board: {
        domain: "Code review",
        origin: "2026-12-12T10:00:00.000Z",
        focus: "W6B",
        coverage:
          "Base passed a one-based page to the repository. Each branch changed a different file and ran only its own isolated test. No reserved block is specified.",
        events: [
          [
            0,
            "INFO",
            "W6B",
            "git",
            "Controller and repository files merged cleanly",
          ],
          [1, "INFO", "W6B", "unit", "Controller mock accepts zero"],
          [
            2,
            "INFO",
            "W6B",
            "unit",
            "Repository starts after one reserved page",
          ],
          [
            3,
            "WARN",
            "OTHER",
            "noise",
            "Fixture cleanup warning in another suite",
          ],
          [4, "ERROR", "W6B", "test", "First page starts at second block"],
        ],
        files: [
          {
            file: "Controller.java",
            first: 1,
            lines: [
              "class Controller {",
              "  static int start(int page) {",
              "    return Repo.offset(page - 1);",
              "  }",
              "}",
            ],
          },
          {
            file: "Repo.java",
            first: 1,
            lines: [
              "class Repo {",
              "  static int offset(int index) {",
              "    return (index + 1) * 10;",
              "  }",
              "}",
            ],
          },
          {
            file: "branches.txt",
            first: 1,
            lines: [
              "Base controller: Repo.offset(page)",
              "Base repository: (page - 1) * 10",
              "Branch A changed only controller. Stub expects index 0 for page 1.",
              "Branch B changed only repository. Unit expects offset 10 for index 0.",
            ],
          },
        ],
        claims: [
          "No change is needed after a conflict-free merge",
          "The two local assumptions disagree with the public offset contract",
          "The client sent page two",
        ],
        provenance:
          "Synthetic ticket and trace. Combined Java revision checked with JDK 21.",
      },
      probe: [
        "Which finding belongs in the handoff for W6B?",
        "Current merged offset for page one",
      ],
      expected: [2, 10],
      hint: "Substitute one into the actual caller and then into the actual repository.",
      explanation:
        "E02 checks an argument. E03 imposes a reserved block not in the public contract. At page one the caller sends zero, which becomes ten. E01 says nothing about behavior.",
      alternative:
        "Keep normalization at the controller and multiply the index directly. Alternatively restore the base one-based contract end to end. Clarify the reserved-block proposal separately.",
      verify:
        "Run actual caller and repository together for pages 1 and 2 against ordered rows. Require offsets 0 and 10 and disjoint adjacent results.",
      reflection:
        "Which CI gate would catch a passing mock and a wrong repository policy?",
      repair: [
        "Trace both sides of the mock boundary.",
        "Evaluate the merged index, including the added one.",
      ],
      model: {
        name: "Page one implementation",
        labels: ["Index passed", "Offset"],
        values: [
          ["Merged", "0", "10"],
          ["Normalize once", "0", "0"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Test Integer.MIN_VALUE and MAX_VALUE plus the five samples. Check that applying the clamp twice never changes the result.",
    starter:
      "Record acceptance examples before editing. Why is picking the branch with more passing tests unsafe?",
  },
  ticket: {
    path: "Developer tickets",
    skill: "hld:requirements",
    requires: ["java:collections", "net:http"],
    goal: "Separate confirmed requirements from open decisions and plan a verifiable change.",
    minutes: 15,
    level: "Intermediate",
    initial: {
      title: "Select visible, keep my work",
      brief:
        "Ticket UI-42 asks to add visible rows to selection. The reporter also mentions clearing filters. Identify the reproducible bug and separate the unresolved behavior.",
      code: "Acceptance criteria · One click adds all visible IDs exactly once and keeps hidden selections. The effect of clearing a filter has not been specified.",
      trace: "Work item W7A · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-13T10:00:00.000Z",
        focus: "W7A",
        coverage:
          "React batches calls within one click. Existing selection [9]. Visible IDs [2,4]. No other updates.",
        events: [
          [0, "INFO", "W7A", "ui", "Click starts with hidden ID 9 selected"],
          [
            1,
            "INFO",
            "W7A",
            "render",
            "Both replacements use the same snapshot",
          ],
          [
            2,
            "WARN",
            "OTHER",
            "noise",
            "Search latency warning on another page",
          ],
          [3, "ERROR", "W7A", "test", "Only last visible row retained"],
        ],
        files: [
          {
            file: "Picker.tsx",
            first: 1,
            lines: [
              "function addVisible() {",
              "  for (const id of visible) {",
              "    setSelected([...selected, id]);",
              "  }",
              "}",
            ],
          },
          {
            file: "state.ts",
            first: 1,
            lines: [
              "const selected: number[] = [9];",
              "const visible: number[] = [2,4];",
            ],
          },
          {
            file: "issue.txt",
            first: 1,
            lines: [
              "Please keep my selections when I add this page.",
              "Also make filter reset work as expected.",
            ],
          },
        ],
        claims: [
          "The ticket requires clearing every hidden ID",
          "Network latency discarded the first result",
          "Replacement updates share stale input and reset policy remains open",
        ],
        provenance:
          "Synthetic ticket and trace. React state transitions checked with TypeScript and React. Product choices remain open.",
      },
      probe: [
        "Which finding belongs in the handoff for W7A?",
        "Selected ID count after one click today",
      ],
      expected: [3, 2],
      hint: "Write each queued array. Which operations replace rather than transform the previous value?",
      explanation:
        "E01 and E02 yield [9,2] then [9,4]. The latter wins. E04 does not determine what a separate filter-reset action should do.",
      alternative:
        "Apply one functional update using a Set union, or dispatch a reducer action with the visible IDs. Ask what reset should retain before changing it. Keep selection order stable.",
      verify:
        "Render the component and click twice with overlap. Check hidden IDs, duplicates, empty pages and rapid updates. Obtain separate reset acceptance examples.",
      reflection:
        "Which assumption would you document before implementing cross-page select-all?",
      repair: [
        "Distinguish confirmed add behavior from unconfirmed reset behavior.",
        "Track the final replacement array including ID 9.",
      ],
      model: {
        name: "One click with two new IDs",
        labels: ["Total selected", "New IDs kept"],
        values: [
          ["Snapshot replacements", "2", "1"],
          ["Functional union", "3", "2"],
        ],
      },
    },
    return: {
      title: "Retry the invoice safely",
      brief:
        "Ticket PAY-8 says make retry safe after a lost response. Draft a client and server plan without claiming what happened to the original write.",
      code: "Acceptance criteria · One logical invoice command must keep one identity across retries. A distinct submission needs a new identity. Reuse with different content must be rejected.",
      trace: "Work item W7B · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-14T10:00:00.000Z",
        focus: "W7B",
        coverage:
          "The ID supplier returns a different value on every call. Only client sends are recorded. Server outcomes and retention policy are missing.",
        events: [
          [0, "INFO", "W7B", "client", "One draft submitted"],
          [1, "INFO", "W7B", "client", "First send used key K1"],
          [2, "WARN", "OTHER", "noise", "Separate account received a receipt"],
          [3, "INFO", "W7B", "client", "No acknowledgement seen"],
          [4, "INFO", "W7B", "client", "Retry used key K2"],
        ],
        files: [
          {
            file: "send.js",
            first: 1,
            lines: [
              "export function submit(invoice, newKey, send) {",
              "  return send(invoice, newKey());",
              "}",
            ],
          },
          {
            file: "client.js",
            first: 1,
            lines: [
              "submit(draft, newKey, send);",
              "// no response received",
              "submit(draft, newKey, send);",
            ],
          },
          {
            file: "issue.txt",
            first: 1,
            lines: [
              "Avoid repeated invoices when users retry.",
              "How long should a pending request survive?",
            ],
          },
        ],
        claims: [
          "Retry identity changed and durable outcome is unknown",
          "Two invoices definitely committed",
          "A missing response proves the first transaction rolled back",
        ],
        provenance:
          "Synthetic ticket and trace. JavaScript request identity checked offline. Delivery is simulated.",
      },
      probe: [
        "Which finding belongs in the handoff for W7B?",
        "Distinct command keys observed for this draft",
      ],
      expected: [1, 2],
      hint: "Separate transport attempts, command identity and committed records.",
      explanation:
        "E02 and E05 identify two different keys. E04 is a client observation. No server trace proves the durable count. Even a server deduplicating by key could treat these as separate commands.",
      alternative:
        "Allocate a key at intent creation and reuse it for the unchanged command. Alternatively use a client-chosen resource ID with conditional creation. Require scoped atomic deduplication, payload checks and reconciliation. Clarify expiry and recovery after reload.",
      verify:
        "Simulate lost replies before and after commit. Race identical submissions, change the payload under a reused key and verify a new intent can succeed independently.",
      reflection:
        "What should happen when the pending command outlives the server deduplication window?",
      repair: [
        "Separate lost response from failed transaction.",
        "Count key values across sends, not business intents.",
      ],
      model: {
        name: "Two sends of one command",
        labels: ["Distinct keys", "Known durable count"],
        values: [
          ["Generate per send", "2", "Unknown"],
          ["Generate per intent", "1", "Unknown"],
        ],
      },
    },
    assignment:
      "Reproduce the issue or baseline behavior in an isolated project. Render the component and click twice with overlap. Check hidden IDs, duplicates, empty pages and rapid updates. Obtain separate reset acceptance examples.",
    starter:
      "Record acceptance examples before editing. Which assumption would you document before implementing cross-page select-all?",
  },
} satisfies Record<string, BackendTrack>;
