import type { Exercise } from "./javaCollections.js";

export const javaOrdering = {
  id: "java-ordering",
  version: 1,
  title: "Ordering and comparators",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a Java record and a method reference. The Collections and Equality labs introduce list, map, and key identity.",
  objectives: [
    "Choose natural or custom ordering and compose a multi-field comparator.",
    "Predict the effect of ties in a stable sort, a sorted set or map, and a priority queue.",
    "Check comparator laws, handle null explicitly, and compare extreme integers safely.",
  ],
  sources: [
    ["Java SE 21 Comparable", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Comparable.html"],
    ["Java SE 21 Comparator", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html"],
    ["Java SE 21 List.sort", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#sort(java.util.Comparator)"],
    ["Java SE 21 TreeSet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html"],
    ["Java SE 21 TreeMap", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html"],
    ["Java SE 21 PriorityQueue", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html"],
    ["Java Language Specification 21 §4.2.2 · Integer operations", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.2.2"],
    ["OpenJDK 21 PriorityQueue · Heap implementation", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/PriorityQueue.java"],
  ],
  stages: [
    {
      title: "Let the domain or the caller choose",
      intro: "Comparable<T> puts a natural order on a type through compareTo. It is a good fit when the domain has one clear default. A Comparator<T> lets the caller select an independent order, such as timestamp for an audit report or amount for reconciliation. The sign of the result says before, tied, or after. Its magnitude does not matter.",
      example: "A ticket number can have one natural ascending order. An employee directory might sort by name in one view and score in another, so the caller should supply a comparator.",
      tradeoff: "Use Integer.compare(a, b) or comparingInt for int fields. The subtraction a - b can overflow and return the wrong sign. Natural ordering usually assumes comparable, non-null objects. Specify a policy for nulls if the domain allows them.",
    },
    {
      title: "Compose an order one decision at a time",
      intro: "Use comparing for comparable keys such as names and comparingInt for primitive int keys. Start with ascending order. Use reversed on the part you want to flip, then add thenComparing for ties. Calling reversed after building the whole chain flips every part.",
      example: "For an employee report, sort score descending and break ties by name ascending. Reverse the score comparator before adding the name. With no secondary rule, List.sort preserves the input order among rows where the comparator returns zero.",
      tradeoff: "Use nullsLast or nullsFirst on the extracted key for an optional field. Wrap the whole object comparator only when entire objects can be null. Reverse the non-null key comparator inside the null wrapper if missing values must stay at the same end.",
    },
    {
      title: "A list tie and a tree identity are different",
      intro: "A comparator must flip its result sign when you swap the arguments, be transitive, and have tied values compare with the same sign against any third value. Consistency with equals means exactly the pairs that equals considers equal also compare as zero.",
      example: "TreeSet suppresses a second element that compares as zero. TreeMap treats a second zero-comparing key as the same key and replaces its value. Comparing schedule entries by minute alone can collapse distinct jobs. Compare minute, then job ID when those two fields define identity.",
      tradeoff: "A list sort can intentionally group unequal rows as ties. Use an equals-consistent ordering when a TreeSet or TreeMap must obey the general Set or Map contract. TreeSet documents logarithmic add, remove and contains, while TreeMap documents logarithmic get, put and remove.",
    },
    {
      title: "Use a queue for the next task",
      intro: "PriorityQueue exposes the least element under its comparator at the head. With a descending priority comparator that is the largest priority number. If multiple tasks tie for first, the queue can choose any of them. Add a sequence number for deterministic FIFO among equal priorities.",
      example: "A dispatcher can repeatedly poll the next task. To show a full sorted snapshot without consuming tasks, copy the queue contents to a list and sort with the same comparator. The queue iterator has no sorted-order guarantee and PriorityQueue rejects null elements.",
      tradeoff: "Java documents logarithmic offer and poll and constant-time peek. OpenJDK 21 uses a binary heap. The first slot can be the highest-priority task while the rest of the internal array is only partially ordered. A heap layout is an implementation detail.",
    },
  ],
  summary: [
    "Pick the business order, then state the fields, directions, tie-break and null policy.",
    "Use compare or comparingInt for int keys. Reverse only the part of the chain you want to flip.",
    "A stable sort retains input order for ties. Trees treat comparator zero as the same element or key.",
    "A priority queue orders removal at the head. Use a sequence number when tied tasks need FIFO.",
  ],
} as const;

export const orderingFields = { score: "Score", name: "Name", team: "Team" } as const;
export type OrderingField = keyof typeof orderingFields;
type Direction = "asc" | "desc";
export type OrderingRules = {
  field: OrderingField;
  direction: Direction;
  tie: OrderingField | "input";
  tieDirection: Direction;
  nulls: "first" | "last";
};
export const defaultOrderingRules: OrderingRules = {
  field: "score", direction: "desc", tie: "input", tieDirection: "asc", nulls: "last",
};
export const employees = [
  { id: "E4", name: "Imani", team: "Support", score: 80 },
  { id: "E2", name: "Bao", team: "Design", score: 95 },
  { id: "E5", name: "Dev", team: null, score: -2147483648 },
  { id: "E1", name: "Ava", team: "Design", score: 95 },
  { id: "E3", name: "Chen", team: "Support", score: 2147483647 },
] as const;
type Employee = typeof employees[number];

function compareField(a: Employee, b: Employee, field: OrderingField, direction: Direction, nulls: OrderingRules["nulls"]) {
  const left = a[field], right = b[field];
  if (left === right) return 0;
  if (left === null) return nulls === "first" ? -1 : 1;
  if (right === null) return nulls === "first" ? 1 : -1;
  return (left < right ? -1 : 1) * (direction === "asc" ? 1 : -1);
}
export function employeeComparator(rules: OrderingRules) {
  return (a: Employee, b: Employee) => compareField(a, b, rules.field, rules.direction, rules.nulls) ||
    (rules.tie === "input" ? 0 : compareField(a, b, rules.tie, rules.tieDirection, rules.nulls));
}
export function javaComparator(rules: OrderingRules) {
  function by(field: OrderingField, direction: Direction) {
    if (field === "team") {
      const nulls = rules.nulls === "first" ? "nullsFirst" : "nullsLast";
      const order = direction === "asc" ? "naturalOrder" : "reverseOrder";
      return `Comparator.comparing(Employee::team, Comparator.${nulls}(Comparator.${order}()))`;
    }
    const method = field === "score" ? "comparingInt" : "comparing";
    return `Comparator.${method}(Employee::${field})${direction === "desc" ? ".reversed()" : ""}`;
  }
  const primary = by(rules.field, rules.direction);
  return rules.tie === "input" ? primary : primary + "\n    .thenComparing(" + by(rules.tie, rules.tieDirection) + ")";
}
export function playgroundCases(): OrderingRules[] {
  const fields = Object.keys(orderingFields) as OrderingField[];
  const directions = ["asc", "desc"] as const;
  return fields.flatMap((field) => directions.flatMap((direction) => (["first", "last"] as const).flatMap((nulls) => [
    { field, direction, nulls, tie: "input", tieDirection: "asc" },
    ...fields.filter((tie) => tie !== field).flatMap((tie) => directions.map((tieDirection) => ({
      field, direction, nulls, tie, tieDirection,
    }))),
  ])));
}

const naturalSource = `import java.util.ArrayList;
import java.util.List;

class NaturalTicketOrder {
    record Ticket(int id) implements Comparable<Ticket> {
        @Override public int compareTo(Ticket other) {
            return Integer.compare(id, other.id);
        }
    }

    public static void main(String[] args) {
        var tickets = new ArrayList<>(List.of(new Ticket(14), new Ticket(8)));
        tickets.sort(null);
        System.out.println(tickets.stream().map(Ticket::id).toList());
    }
}
`;

const scheduleSource = (fixed: boolean) => `import java.util.Comparator;
import java.util.TreeMap;
import java.util.TreeSet;

class ${fixed ? "ScheduleFixed" : "ScheduleBroken"} {
    record Slot(int minute, String job) {}

    public static void main(String[] args) {
        var order = Comparator.comparingInt(Slot::minute)${fixed ? ".thenComparing(Slot::job)" : ""};
        var index = new TreeMap<Slot, String>(order);
        var unique = new TreeSet<Slot>(order);
        var audit = new Slot(9, "audit");
        var billing = new Slot(9, "billing");
        index.put(audit, "first");
        index.put(billing, "second");
        unique.add(audit);
        unique.add(billing);
        System.out.println(index.size() + " " + unique.size());
        System.out.println(index.get(audit));
    }
}
`;
const overflowSource = `import java.util.Comparator;

class CompareExtremeAmounts {
    public static void main(String[] args) {
        Comparator<Integer> broken = (left, right) -> left - right;
        Comparator<Integer> fixed = Integer::compare;
        int low = Integer.MIN_VALUE;
        int high = Integer.MAX_VALUE;
        System.out.println(Integer.signum(broken.compare(low, high)));
        System.out.println(Integer.signum(fixed.compare(low, high)));
    }
}
`;
const prioritySource = `import java.util.Comparator;
import java.util.PriorityQueue;

class DispatchTasks {
    record Task(String id, int priority, long sequence) {}

    public static void main(String[] args) {
        var order = Comparator.comparingInt(Task::priority).reversed()
            .thenComparingLong(Task::sequence);
        var tasks = new PriorityQueue<Task>(order);
        tasks.offer(new Task("report", 2, 1));
        tasks.offer(new Task("retry", 5, 2));
        tasks.offer(new Task("alert", 5, 3));
        while (!tasks.isEmpty()) System.out.println(tasks.poll().id());
    }
}
`;
const transactionVariants = [
  { ids: ["T3", "T2", "T1"], amounts: [40, 10, 40], reversed: false, tie: false, output: "T2 T3 T1" },
  { ids: ["T3", "T2", "T1"], amounts: [40, 10, 40], reversed: true, tie: true, output: "T1 T3 T2" },
  { ids: ["T9", "T7", "T8"], amounts: [-2147483648, 2147483647, 0], reversed: true, tie: false, output: "T7 T8 T9" },
] as const;
const transactionExamples = transactionVariants.map((entry, seed) => ({
  className: "TransactionOrder" + seed,
  output: entry.output,
  source: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

class TransactionOrder${seed} {
    record Tx(String id, int amount) {}

    public static void main(String[] args) {
        var rows = new ArrayList<>(List.of(
            ${entry.ids.map((id, i) => `new Tx("${id}", ${entry.amounts[i]})`).join(", ")}));
        var order = Comparator.comparingInt(Tx::amount)${entry.reversed ? ".reversed()" : ""}${entry.tie ? ".thenComparing(Tx::id)" : ""};
        rows.sort(order);
        System.out.println(String.join(" ", rows.stream().map(Tx::id).toList()));
    }
}
`,
}));
const nullSource = `import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;

class ReverseKeepingNullsLast {
    public static void main(String[] args) {
        var rows = new ArrayList<>(Arrays.asList(null, "Zoe", "Ava"));
        Comparator<String> order = Comparator.nullsLast(Comparator.reverseOrder());
        rows.sort(order);
        System.out.println(rows);
    }
}
`;

export const orderingExamples = [
  { className: "NaturalTicketOrder", source: naturalSource, output: "[8, 14]" },
  { className: "ScheduleBroken", source: scheduleSource(false), output: "1 1\nsecond" },
  { className: "ScheduleFixed", source: scheduleSource(true), output: "2 2\nfirst" },
  { className: "CompareExtremeAmounts", source: overflowSource, output: "1\n-1" },
  { className: "DispatchTasks", source: prioritySource, output: "retry\nalert\nreport" },
  { className: "ReverseKeepingNullsLast", source: nullSource, output: "[Zoe, Ava, null]" },
  ...transactionExamples,
];
export const orderingExerciseIds = ["natural-order", "transaction-order", "repair-schedule", "int-overflow", "missing-names", "poll-tasks", "order-interview", "order-rubric"] as const;
export function orderingExercise(id: typeof orderingExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "natural-order": return {
      title: "Concept · Default ticket order", mode: "choice",
      prompt: "Ticket has one natural order and two alternate report orders. Which design lets tickets.sort(null) use the default while keeping report rules separate?",
      options: ["Comparable for the default, separate comparators for reports", "One compareTo that reads the current report setting", "Override equals to sort each report"],
      expected: "Comparable for the default, separate comparators for reports",
      explanation: "Comparable supplies natural order. Each report passes its own comparator without changing the ticket type's default. The example sorts the tickets as [8, 14].",
      recallPrompt: "When would you implement Comparable, and when would you pass a Comparator?",
      recallAnswer: "Use Comparable for a domain's natural order. Pass a comparator for a view-specific or use-case-specific order.",
      solutionSource: naturalSource,
    };
    case "transaction-order": return {
      title: "Seeded prediction · Transaction report", mode: "output",
      prompt: "Predict the transaction IDs in sorted order. Enter them on one line, separated by single spaces.",
      source: transactionExamples[seed].source, expected: transactionExamples[seed].output,
      explanation: [
        "Amount is ascending. The 40s tie and stay in input order, T3 before T1.",
        "Amount is descending, then ID is ascending for equal amounts. T1 comes before T3.",
        "The comparison handles extreme integers without subtraction. The maximum comes first, then zero, then the minimum.",
      ][seed],
      recallPrompt: "If you want amount descending and ID ascending, where do you put reversed relative to thenComparing?",
      recallAnswer: "Reverse the amount comparison first. Then add the ascending ID. Reversing the whole chain would also flip ID ties.",
    };
    case "repair-schedule": return {
      title: "Debug · Two jobs, one minute", mode: "choice",
      prompt: "The two jobs have distinct names and share one minute. Which comparator keeps both as separate keys ordered by minute, then job?",
      source: scheduleSource(false), solutionSource: scheduleSource(true),
      options: ["Compare minute, then job", "Reverse the minute-only comparator", "Change the map value so it includes the job name"],
      expected: "Compare minute, then job",
      explanation: "Minute alone makes the two jobs tie. The broken program prints 1 1 and second. Adding job breaks the tie and matches Slot equality. The fixed program prints 2 2 and first.",
      recallPrompt: "What happens to two objects that compare as zero in a list sort, TreeSet and TreeMap?",
      recallAnswer: "A stable list sort keeps both in input order. TreeSet treats them as one element. TreeMap treats them as one key and put replaces the mapped value.",
    };
    case "int-overflow": return {
      title: "Debug · Compare extreme amounts", mode: "output",
      prompt: "Predict the signs printed by the broken and fixed comparators, one number per line.",
      source: overflowSource, expected: "1\n-1",
      explanation: "MIN_VALUE - MAX_VALUE overflows to 1 as an int. Integer.compare reports the correct negative sign.",
      recallPrompt: "Why is left - right unsafe for an int comparator and how do you replace it?",
      recallAnswer: "Subtraction can overflow and invert the sign. Use Integer.compare(left, right) or comparingInt for a field.",
    };
    case "missing-names": return {
      title: "Predict · Descending names, missing last", mode: "output",
      prompt: "Predict the single printed line, keeping brackets, commas and spaces.",
      source: nullSource, expected: "[Zoe, Ava, null]",
      explanation: "The inner comparator reverses the non-null names. The outside nullsLast wrapper keeps null at the end.",
      recallPrompt: "How do you reverse a nullable department key while keeping null at the end?",
      recallAnswer: "Use comparing(Employee::team, nullsLast(reverseOrder())). Reversing after nullsLast would also reverse null placement.",
    };
    case "poll-tasks": return {
      title: "Predict · Dispatch order", mode: "output",
      prompt: "Predict the three IDs returned by poll, on separate lines.",
      source: prioritySource, expected: "retry\nalert\nreport",
      explanation: "Descending priority puts both priority-5 tasks first. Ascending sequence puts retry before alert. The poll order is deliberate. The iterator has no ordered traversal guarantee.",
      recallPrompt: "How do you make a priority queue serve equal-priority tasks FIFO and show a sorted snapshot without removing tasks?",
      recallAnswer: "Compare priority and then enqueue sequence. Copy the queue to a list and sort with the same comparator for a snapshot.",
    };
    case "order-interview": return {
      title: "Interview · Order outgoing work", mode: "response",
      prompt: "Design an ordered task dispatcher and a separate dashboard. Higher priority wins; equal priority is FIFO. Missing deadlines go last in the dashboard. Explain the fields, data structures and expected operations.",
      followUps: [
        "A TreeMap indexed only by scheduled minute suddenly holds fewer tasks than expected. Explain why and explain a fix.",
        "One report needs newest-first with stable ID ties. Which part of the chain do you reverse, and how do you test the null policy?",
        "A task's priority changes after enqueue. How would you update safely? How would you distinguish a comparator bug from an unsuitable data structure?",
      ],
    };
    case "order-rubric": return {
      title: "Self-assess · Ordering design", mode: "rubric",
      prompt: "Compare your interview response with these criteria and choose the closest description.",
      followUps: [
        "Identified priority and sequence for dispatch, and deadline with explicit null placement for a separate sorted view.",
        "Explained TreeMap zero ties and the difference between polling and iterating a priority queue.",
        "Proposed extreme values, equal keys with different identities, order reversal and nulls as test cases. A queued priority change requires removal and reinsertion or another supported update strategy.",
      ],
      options: ["Explained ordering, invariants and test cases", "Explained most of the ordering rules", "Need another attempt"],
      recallPrompt: "What three comparator laws would you check with pairs and triples of representative values?",
      recallAnswer: "Swapping arguments flips the sign. Strict ordering is transitive. Tied elements compare with the same sign against any third value.",
    };
  }
}
