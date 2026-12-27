export const javaCollections = {
  id: "java-collections",
  version: 1,
  title: "Java Collections",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a Java method, a loop and a generic type such as List<String>.",
  objectives: [
    "Choose a collection from the operations and ordering your code needs.",
    "Trace how a frequency map and a work queue change after each operation.",
    "Explain time costs and spot bugs caused by overloads or mutable keys.",
  ],
  sources: [
    ["Java SE 21 List contract", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html"],
    ["Java SE 21 ArrayList costs", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"],
    ["Java SE 21 HashSet contract", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html"],
    ["Java SE 21 LinkedHashSet order", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashSet.html"],
    ["Java SE 21 Map contract", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html"],
    ["Java SE 21 HashMap costs", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],
    ["Java SE 21 LinkedHashMap order", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html"],
    ["Java SE 21 TreeMap guarantees", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html"],
    ["Java SE 21 ArrayDeque costs", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html"],
    ["OpenJDK 21 LinkedHashMap source", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/LinkedHashMap.java"],
  ],
  stages: [
    {
      title: "Start with the contract",
      intro: "A List keeps sequence and can keep duplicates. A Set keeps distinct values. A Map keeps one value per key so you can retrieve or replace it by key. Interfaces let callers describe what they need while an implementation determines storage and performance. Decide which contract fits before picking a class.",
      example: "Display an ordered list of search results with an ArrayList. Use a HashSet to check which request IDs you have already seen when order is irrelevant.",
      tradeoff: "ArrayList provides constant-time indexing and amortized constant-time append. Inserting or removing near the front usually shifts elements. HashSet offers expected constant-time add and contains with well-distributed hashes, but gives no iteration order guarantee.",
    },
    {
      title: "Choose order and access deliberately",
      intro: "HashMap uses the key’s hash to narrow the lookup to a bucket. It fits lookups with no ordering requirement. An insertion-order LinkedHashMap keeps a stable first-seen order as values change. TreeMap keeps keys in a balanced search tree, so it can find neighbouring keys without scanning all entries.",
      example: "Use LinkedHashMap for a report ordered by the first occurrence of each event. Use TreeMap when a time-indexed application needs the first entry at or after a time. Use an ArrayDeque when processing tasks in FIFO order.",
      tradeoff: "HashMap lookup and insertion are expected constant time with good hash distribution. TreeMap lookup and insertion are O(log n). ArrayDeque has amortized constant-time operations at either end, but searching or removing an interior value can take linear time. Use a map when you need key lookup rather than a queue.",
    },
    {
      title: "Check identity, overloads and edge cases",
      intro: "In a hash-based collection, key equality and hash codes must stay consistent while the key is stored. Prefer immutable keys. With a sorted map, comparator equivalence determines whether two keys occupy the same entry.",
      example: "For deduplication across service retries, key entries by an immutable request ID. In a List<Integer>, remove(1) removes the value at index 1. Use remove(Integer.valueOf(1)) to remove the first equal value.",
      tradeoff: "A familiar iteration order does not make HashMap ordered. An ArrayDeque is not a priority queue and rejects null elements. For normal empty-queue handling use pollFirst(), which returns null when the deque is empty.",
    },
  ],
  summary: [
    "Say what identifies an element and what order the caller requires.",
    "Choose by the most frequent operation. Amortized means the cost averaged across operations. Expected hash costs depend on how well keys distribute.",
    "Give a tiny example with a repeated key, empty input or a removal edge case.",
  ],
} as const;
export { javaCollectionsRef } from "./identity.js";

const counterSource = (values: readonly string[]) => `import java.util.LinkedHashMap;
import java.util.List;

class EventCounter {
    public static void main(String[] args) {
        var counts = new LinkedHashMap<String, Integer>();
        for (var event : List.of(${values.map((value) => '"' + value + '"').join(", ")})) {
            counts.merge(event, 1, Integer::sum);
        }
        System.out.println(counts);
    }
}
`;

const queueSource = `import java.util.ArrayDeque;

class RetryQueue {
    public static void main(String[] args) {
        var queue = new ArrayDeque<String>();
        queue.addLast("email");
        queue.addLast("invoice");
        System.out.println(queue.pollFirst());
        queue.addLast("email");
        System.out.println(queue.pollFirst());
        System.out.println(queue.pollFirst());
        System.out.println(queue.pollFirst());
    }
}
`;

const queuePracticeSource = `import java.util.ArrayDeque;

class QueueBoundary {
    public static void main(String[] args) {
        var queue = new ArrayDeque<String>();
        queue.addLast("log");
        queue.addFirst("audit");
        System.out.println(queue.pollLast());
        queue.addLast("report");
        System.out.println(queue.pollFirst());
        System.out.println(queue.pollFirst());
        System.out.println(queue.pollFirst());
    }
}
`;
const queuePracticeOutput = "log\naudit\nreport\nnull";

const listSource = `import java.util.ArrayList;
import java.util.List;

class RemoveValue {
    public static void main(String[] args) {
        var ids = new ArrayList<>(List.of(10, 1, 20, 1));
        ids.remove(Integer.valueOf(1));
        System.out.println(ids);
    }
}
`;

const workedEvents = ["login", "search", "login", "checkout"];
export const workedCases = [
  {
    title: "Count events in first-seen order",
    brief: "A support report needs one count per event in the order the event first appeared. merge gives a missing event a count of 1 and adds 1 to an existing count.",
    className: "EventCounter",
    source: counterSource(workedEvents),
    output: "{login=2, search=1, checkout=1}",
    stateLabel: "Entries in iteration order",
    steps: [
      ["Start with an empty map.", []],
      ["Read login. Insert it with a count of 1.", ["login → 1"]],
      ["Read search. Append a new entry.", ["login → 1", "search → 1"]],
      ["Read login again. Change its value without moving it.", ["login → 2", "search → 1"]],
      ["Read checkout. The report now has three entries.", ["login → 2", "search → 1", "checkout → 1"]],
    ],
  },
  {
    title: "Put a failed job at the back",
    brief: "A worker gives waiting jobs a turn before retrying a failed job. Add at the back and poll from the front.",
    className: "RetryQueue",
    source: queueSource,
    output: "email\ninvoice\nemail\nnull",
    stateLabel: "Queue from front to back",
    steps: [
      ["Start with an empty queue.", []],
      ["Enqueue email and invoice, in that order.", ["email", "invoice"]],
      ["Poll email. The worker's first attempt fails.", ["invoice"]],
      ["Requeue email behind the waiting invoice.", ["invoice", "email"]],
      ["Poll invoice, then email. Polling the empty queue returns null.", []],
    ],
  },
] as const;

const streams = [
  ["view", "buy", "view", "search", "buy"],
  ["save", "view", "save", "view", "save"],
  ["sync", "login", "login", "buy", "sync"],
] as const;
const streamOutputs = ["{view=2, buy=2, search=1}", "{save=3, view=2}", "{sync=2, login=2, buy=1}"] as const;

export const javaExamples = [
  ...workedCases,
  { className: "QueueBoundary", source: queuePracticeSource, output: queuePracticeOutput },
  { className: "RemoveValue", source: listSource, output: "[10, 20, 1]" },
  ...streams.map((stream, index) => ({
    className: "EventCounter", source: counterSource(stream), output: streamOutputs[index],
  })),
];

export type ExerciseMode = "choice" | "output" | "response" | "rubric";
export type Exercise = {
  title: string;
  prompt: string;
  mode: ExerciseMode;
  options?: readonly string[];
  expected?: string;
  recallPrompt?: string;
  recallAnswer?: string;
  explanation?: string;
  source?: string;
  solutionSource?: string;
  followUps?: readonly string[];
};
export const exerciseIds = ["contract", "queue-output", "remove-bug", "select-map", "seeded-counter", "interview", "interview-rubric"] as const;
export type ExerciseId = typeof exerciseIds[number];
export function isExerciseId(value: unknown): value is ExerciseId {
  return typeof value === "string" && exerciseIds.some((id) => id === value);
}
export function isExerciseSeed(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2;
}
export function exercise(id: ExerciseId, seed: number): Exercise {
  switch (id) {
    case "contract": return {
      title: "Concept · Unique request IDs", mode: "choice",
      prompt: "Your service checks whether it has seen an ID. It needs no index and no ordering. Which contract best fits?",
      recallPrompt: "What collection contract supports membership without duplicates? What would change if you needed predictable iteration order?",
      recallAnswer: "A Set represents membership. Choose HashSet when iteration order is irrelevant or LinkedHashSet to retain insertion order.",
      options: ["List", "Set", "Queue"], expected: "Set",
      explanation: "A Set represents membership and keeps each ID once. A HashSet fits when iteration order is irrelevant.",
    };
    case "queue-output": return {
      title: "Predict the output · Retry queue", mode: "output",
      prompt: "Write the four lines printed by this program, in order.",
      recallPrompt: "Starting with an empty deque, add x at the back and y at the front. What do two pollFirst calls return? What does a third return?",
      recallAnswer: "The calls return y, x, then null. A deque has two ends. pollFirst removes the current front and returns null when empty.",
      source: queuePracticeSource, expected: queuePracticeOutput,
      explanation: "pollLast removes log from the back. audit remains in front of report. A poll on the empty deque returns null.",
    };
    case "remove-bug": return {
      title: "Fix a bug · Removing an ID", mode: "choice",
      prompt: "ids is a List<Integer> holding [10, 1, 20, 1]. Which expression removes the first value equal to 1 and leaves the second?",
      recallPrompt: "In a List<Integer>, what is the difference between remove(1) and remove(Integer.valueOf(1))?",
      recallAnswer: "The primitive argument selects the index overload. The boxed argument selects the object overload and removes the first equal value if present.",
      options: ["ids.remove(0)", "ids.remove(Integer.valueOf(1))", "ids.removeIf(id -> id == 1)"],
      expected: "ids.remove(Integer.valueOf(1))",
      explanation: "The boxed argument uses the object overload, which removes the first equal value. The int overload takes an index. removeIf removes both matches.",
      source: listSource,
    };
    case "select-map": return {
      title: "Select a collection · Range query", mode: "choice",
      prompt: "Given unique timestamps, you repeatedly need the first one at or after a requested time. Which map exposes that lookup directly?",
      recallPrompt: "Which map finds a ceiling key efficiently, and what could make two distinct inputs occupy the same entry?",
      recallAnswer: "TreeMap uses sorted key order to find the ceiling. If the comparator returns zero for two inputs, they refer to the same key for this map.",
      options: ["HashMap", "LinkedHashMap", "TreeMap"], expected: "TreeMap",
      explanation: "TreeMap keeps keys sorted and its ceilingKey method finds the least key greater than or equal to the query.",
    };
    case "seeded-counter": return {
      title: "Practice variant · Event frequencies", mode: "output",
      prompt: "Predict the printed map for this event stream. Keep entries in their printed order.",
      recallPrompt: "How could you count repeated strings and print their frequencies in first-seen order? What happens to the order when you increment an existing count?",
      recallAnswer: "Use an insertion-order LinkedHashMap and merge each event into its count. Repeated events change only the stored value, keeping the first-seen position.",
      source: counterSource(streams[seed]), expected: streamOutputs[seed],
      explanation: "The first occurrence fixes each key's position. Later occurrences only increment the count; LinkedHashMap's default order is insertion order.",
    };
    case "interview": return {
      title: "Interview · Design a deduplication window", mode: "response",
      prompt: "A single worker keeps up to N distinct immutable job IDs in first-seen order. Reject repeats without refreshing their position. When a new ID exceeds capacity, evict the oldest. Explain the collection, eviction and expected costs.",
      followUps: [
        "If a duplicate refreshes its lifetime, how does the order change?",
        "How would a time limit instead of a count limit change the design?",
        "How would you preserve an atomic check-and-insert if two workers process the same ID?",
      ],
    };
    case "interview-rubric": return {
      title: "Self-assess · Interview reasoning", mode: "rubric",
      prompt: "Compare your answer with this rubric. Which description matches what you explained?",
      followUps: [
        "Membership uses immutable IDs and a hash-backed structure.",
        "Eviction removes the oldest key and defines whether duplicates refresh order.",
        "Costs are qualified as expected where appropriate. A multi-worker solution needs an atomic shared operation.",
      ],
      recallPrompt: "Describe how a worker would deduplicate its most recent job IDs. Specify the eviction order and what happens when the same ID arrives again.",
      recallAnswer: "Use immutable IDs as keys in a bounded insertion-order map and evict the oldest key when full. Decide whether duplicates refresh the order. For multiple workers, perform the check and insert as one operation against shared state.",
      options: ["Ready to explain the trade-offs", "Explained part of the design", "Need another attempt"],
    };
  }
}
