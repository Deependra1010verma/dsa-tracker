import type { walks } from "./investigationWalks";
export const workWalks: typeof walks = [
  {
    title: "Read · Trace a request",
    symptom:
      "A search returns fewer results than requested. Where was the limit applied?",
    board: {
      domain: "Code review",
      origin: "2026-10-01T10:00:00.000Z",
      focus: "G0",
      coverage: "Assume enough matching items and one positive limit.",
      events: [
        [0, "INFO", "G0", "trace", "Requested 25"],
        [1, "WARN", "OTHER", "trace", "Other index updating"],
        [2, "INFO", "G0", "trace", "Repository received limit 20"],
      ],
      files: [
        {
          file: "Route.java",
          first: 1,
          lines: [
            "int size(int requested) {",
            "  return Search.cap(requested);",
            "}",
          ],
        },
        {
          file: "Search.java",
          first: 1,
          lines: ["static int cap(int n) {", "  return Math.min(n, 20);", "}"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Start at the caller",
        "Isolate G0. The value changes between E01 and E03. Before looking at storage, follow the method called by Route.",
      ],
      [
        "Substitute one value",
        "Read Search.cap with 25. The smaller value is 20. Compare the two files and check what would happen for 12.",
      ],
      [
        "Check the contract",
        "The behavior is explained but intent is unknown. Find the public maximum. Test 19, 20 and 21 before changing a cap that might protect storage.",
      ],
    ],
  },
  {
    title: "Debug · Smallest failing case",
    symptom:
      "A one-day window reports no eligible dates. Both ends should count.",
    board: {
      domain: "Code review",
      origin: "2026-10-02T10:00:00.000Z",
      focus: "G1",
      coverage: "Integer day numbers. Start cannot exceed end.",
      events: [
        [0, "INFO", "G1", "trace", "Start and end both 1"],
        [1, "WARN", "OTHER", "trace", "Clock skew on another host"],
        [2, "INFO", "G1", "trace", "Output zero"],
      ],
      files: [
        {
          file: "Dates.java",
          first: 1,
          lines: [
            "int count(int start, int end) {",
            "  return end - start;",
            "}",
          ],
        },
        {
          file: "cases.txt",
          first: 1,
          lines: ["1..1 expected 1, actual 0", "2..4 expected 3, actual 2"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Shrink the symptom",
        "Use one day. There is no timezone conversion in this function. The difference between equal endpoints is zero.",
      ],
      [
        "Name the invariant",
        "The expression counts gaps. Inclusive dates have one more point than gaps. Adding one in this function is enough if callers use inclusive ends.",
      ],
      [
        "Try to break the fix",
        "Exercise one day and several days. Widen before subtraction for extreme ints. Keep rejection of reversed ranges at the input boundary.",
      ],
    ],
  },
  {
    title: "Review · A missing tie rule",
    symptom: "Which row is newest if two changes share a timestamp?",
    board: {
      domain: "Code review",
      origin: "2026-10-03T10:00:00.000Z",
      focus: "G2",
      coverage: "The higher ID wins equal timestamps.",
      events: [
        [0, "INFO", "G2", "trace", "Two rows at stamp 12"],
        [1, "WARN", "OTHER", "trace", "Index rebuild elsewhere"],
        [2, "INFO", "G2", "trace", "One run returned 9"],
      ],
      files: [
        {
          file: "latest.sql",
          first: 1,
          lines: ["SELECT id FROM changes", "ORDER BY stamp DESC LIMIT 1;"],
        },
        {
          file: "rows.txt",
          first: 1,
          lines: ["stamp=12 id=7", "stamp=12 id=9"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Write the required order",
        "The winner must be 9. Inspect the query for the rule distinguishing 7 and 9.",
      ],
      [
        "Avoid the lucky test",
        "E03 is one legal outcome. Sorting only by stamp also permits 7. Repetition cannot establish a guaranteed tie order.",
      ],
      [
        "Make the contract visible",
        "Add id DESC as a second sort key. Test both insertion orders and inspect plans separately. A correct query can still be expensive.",
      ],
    ],
  },
  {
    title: "Tests · Shared fixture",
    symptom:
      "A second test fails only after the first one runs. Should we fix the order?",
    board: {
      domain: "Code review",
      origin: "2026-10-04T10:00:00.000Z",
      focus: "G3",
      coverage: "Both checks share the same Java list in this run.",
      events: [
        [0, "INFO", "G3", "trace", "Fresh suite empty"],
        [1, "WARN", "OTHER", "trace", "Network unavailable elsewhere"],
        [2, "INFO", "G3", "trace", "Shared suite size one"],
      ],
      files: [
        {
          file: "Suite.java",
          first: 1,
          lines: [
            "static List<String> labels = new ArrayList<>();",
            'void add() { labels.add("blue"); }',
            "int count() { return labels.size(); }",
          ],
        },
        {
          file: "run.txt",
          first: 1,
          lines: ["count alone 0", "add then count 1"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Find the shared object",
        "Compare the static field with the lifetime of a test instance. Reconstruct the order from run.txt.",
      ],
      [
        "Change only the order",
        "Run count before add. A pass here and a failure after add support shared mutation. Sorting the suite would conceal the dependency.",
      ],
      [
        "Verify isolation",
        "Create a fresh list per test. Exercise both permutations. Prefer isolated state over cleanup shared by parallel tests.",
      ],
    ],
  },
  {
    title: "Refactor · Preserve a zero",
    symptom:
      "A helper now applies a minimum to visible results. Is zero an error?",
    board: {
      domain: "Code review",
      origin: "2026-10-05T10:00:00.000Z",
      focus: "G4",
      coverage:
        "Zero hides the preview. Positive values cap at ten. Negative inputs are rejected earlier.",
      events: [
        [0, "INFO", "G4", "trace", "Requested zero"],
        [1, "WARN", "OTHER", "trace", "Another request exceeded ten"],
        [2, "INFO", "G4", "trace", "One item visible"],
      ],
      files: [
        {
          file: "before.js",
          first: 1,
          lines: ["const size = n => Math.min(n, 10);"],
        },
        {
          file: "after.js",
          first: 1,
          lines: ["const size = n => Math.max(1, Math.min(n, 10));"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Map the input partitions",
        "Compare zero, one, ten and eleven in both files. Which caller loses behavior?",
      ],
      [
        "Separate policy and cleanup",
        "Only zero changes in the supported domain. The extracted helper introduced a policy change even if the name is clearer.",
      ],
      [
        "Protect the old caller",
        "Keep zero in the existing helper. Expose an explicit minimum for a new caller if required. Freeze the boundary matrix as compatibility tests.",
      ],
    ],
  },
  {
    title: "Git · Read three versions",
    symptom:
      "One branch changes the separator while another adds a prefix. What should survive?",
    board: {
      domain: "Code review",
      origin: "2026-10-06T10:00:00.000Z",
      focus: "G5",
      coverage:
        "A product ID now needs prefix item/ and a colon between the parts.",
      events: [
        [0, "INFO", "G5", "trace", "Branches edited one expression"],
        [1, "WARN", "OTHER", "trace", "Formatting warning elsewhere"],
        [2, "INFO", "G5", "trace", "Both isolated checks passed"],
      ],
      files: [
        {
          file: "base.js",
          first: 1,
          lines: ['const key = (a,b) => a + "-" + b;'],
        },
        {
          file: "left.js",
          first: 1,
          lines: ['const key = (a,b) => a + ":" + b;'],
        },
        {
          file: "right.js",
          first: 1,
          lines: ['const key = (a,b) => "item/" + a + "-" + b;'],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Recover each delta",
        "Compare left with base, then right with base. Each branch changes a different rule on the same line.",
      ],
      [
        "Write the merged example",
        "For a=7 and b=4, require item/7:4. Taking a complete side drops one rule.",
      ],
      [
        "Check consumers",
        "Compose both edits. Verify the exact string and review persisted keys or readers before shipping a changed format.",
      ],
    ],
  },
  {
    title: "Ticket · Define done",
    symptom:
      "A ticket says archive inactive records. How would you turn that into a safe implementation plan?",
    board: {
      domain: "Workplace",
      origin: "2026-10-07T10:00:00.000Z",
      focus: "G6",
      coverage:
        "The only confirmed requirement is to keep archived items out of the default list.",
      events: [
        [0, "INFO", "G6", "trace", "Default list includes archived items"],
        [1, "WARN", "OTHER", "trace", "Separate cleanup job delayed"],
        [2, "INFO", "G6", "trace", "No inactivity threshold approved"],
      ],
      files: [
        {
          file: "issue.txt",
          first: 1,
          lines: [
            "Hide archived rows by default.",
            "Archive inactive items soon.",
          ],
        },
        {
          file: "list.sql",
          first: 1,
          lines: ["SELECT id FROM records ORDER BY id;"],
        },
      ],
      provenance:
        "Worked example with simulated logs. Compare the files before advancing.",
    },
    steps: [
      [
        "Separate two requests",
        "Filtering rows already marked archived is specified. The ticket gives no basis for writing new archive flags.",
      ],
      [
        "Ask for boundary examples",
        "Confirm which activity resets the clock, the timezone and exact cutoff. Ask who can undo a transition. Avoid a destructive migration based on an inferred policy.",
      ],
      [
        "Plan a reversible slice",
        "First test default visibility with active and archived fixtures. Keep an explicit history path. Defer the state-changing job until examples and recovery behavior are agreed.",
      ],
    ],
  },
];
