import type { Exercise } from "./javaCollections.js";

export const javaIteration = {
  id: "java-iteration",
  version: 1,
  title: "Iteration and Mutation",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read an enhanced for loop and use ArrayList. The views lesson explains backing lists and shallow snapshots.",
  objectives: [
    "Use Iterator and ListIterator while respecting their cursor and mutation rules.",
    "Remove matching elements safely and decide when snapshot iteration is appropriate.",
    "Explain why a fail-fast exception is a debugging signal and cannot establish thread safety.",
  ],
  sources: [
    ["Java SE 21 Iterator · remove and mutation rules", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Iterator.html"],
    ["Java SE 21 ListIterator · cursor and mutations", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ListIterator.html"],
    ["Java SE 21 Collection · removeIf", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collection.html#removeIf(java.util.function.Predicate)"],
    ["JLS 21 §14.14.2 · Enhanced for", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.14.2"],
    ["Java SE 21 ArrayList · Structural changes and best-effort detection", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"],
    ["Java SE 21 CopyOnWriteArrayList · Snapshot iterators", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html"],
    ["OpenJDK 21 ArrayList · Iterator and cursor implementation", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/ArrayList.java"],
  ],
  stages: [
    {
      title: "Follow the iterator cursor",
      intro: "Iterator walks a sequence using hasNext and next. An enhanced for loop over an Iterable uses an iterator internally. Enhanced for over an array uses indexing. Use an explicit iterator when you need its mutation methods.",
      example: "A ListIterator can walk backward and forward. The cursor lies between elements. set and remove work on the most recent element returned by next or previous. add inserts before the element next would return and after the element previous would return.",
      tradeoff: "Iterator.remove is optional. On a supporting iterator, call it at most once after next. Calling before next or twice without advancing is illegal. An unmodifiable collection's iterator rejects removal.",
    },
    {
      title: "Choose the right mutation path",
      intro: "When you need to remove the current element while walking a supported collection, call Iterator.remove. When the whole job is filtering, call removeIf on a modifiable collection and let it own the traversal. Keep a filtering predicate free of edits to the collection.",
      example: "A queue cleanup can use jobs.removeIf(Job::isExpired). Use an iterator instead when removal depends on per-item bookkeeping. Avoid removing directly from a list while its enhanced for loop is in progress.",
      tradeoff: "Adding or deleting elements is a structural change. For ArrayList, replacing an existing slot with set is not structural. That distinction does not make arbitrary edits valid for every collection or iterator.",
    },
    {
      title: "Diagnose fail-fast behavior",
      intro: "ConcurrentModificationException can happen in one thread. ArrayList iterators check for structural changes on a best-effort basis. Do not depend on them throwing, and do not use their presence or absence to infer correctness or thread safety.",
      example: "For the fixed OpenJDK 21 examples shown here, direct removal at the first item is detected on a later next call. Direct removal of the second item in a three-item list can leave the cursor equal to the new size, ending the loop without visiting the last item. Both are incorrect mutation patterns.",
      tradeoff: "The observed stop or exception is tied to this implementation and these inputs. The Iterator API generally leaves behavior unspecified after external modification unless an implementation specifies a protocol.",
    },
    {
      title: "Choose live or snapshot traversal",
      intro: "A structural snapshot captures the sequence before traversal. Copying a list separates its slots, but mutable elements can still be shared. If other threads modify the source, make the snapshot under the collection's appropriate synchronization or use a collection with a documented snapshot iterator.",
      example: "Listener lists can use CopyOnWriteArrayList when traversal is frequent and writes are rare. Its iterator sees the sequence present when it was created. Later writes live in a new backing array. The iterator's remove and the list iterator's mutation methods are unsupported.",
      tradeoff: "Copy-on-write mutations can be expensive and older iterators may retain older states. A snapshot trades visibility of new writes for a consistent sequence. Use ordinary unsynchronized ArrayList only where access and synchronization make that safe.",
    },
  ],
  summary: [
    "Use Iterator.remove after next on a supporting iterator, or let removeIf own the filtering traversal.",
    "Use ListIterator when you need a cursor, replacement, or insertion during traversal.",
    "Treat a fail-fast exception as a bug signal. An absent exception is not a correctness guarantee.",
    "Choose a snapshot deliberately. It preserves sequence, while mutable elements may still be shared.",
  ],
} as const;

export const iterationAnswers = {
  completed: "Completes under the documented contract",
  state: "Throws IllegalStateException",
  unsupported: "Throws UnsupportedOperationException",
  failFast: "OpenJDK run observes ConcurrentModificationException",
  skipped: "OpenJDK run exits without visiting the last entry",
} as const;
type IterationAnswer = keyof typeof iterationAnswers;

const patterns = {
  iteratorRemove: {
    label: "Remove the current item through Iterator",
    code: `var cursor = jobs.iterator();
while (cursor.hasNext()) {
    var job = cursor.next();
    seen.add(job);
    if (job.equals("expired")) cursor.remove();
}`,
    answer: "completed", seen: "[expired, active, queued]", remaining: "[active, queued]",
    explanation: "Each job is visited once. The iterator owns the removal of the current item and continues with the next one.",
  },
  beforeNext: {
    label: "Call remove before next",
    code: "var cursor = jobs.iterator();\ncursor.remove();",
    answer: "state", seen: "[]", remaining: "[expired, active, queued]",
    explanation: "No item has been returned yet. For a supporting iterator, removal before next is an invalid state.",
  },
  twice: {
    label: "Remove twice after advancing once",
    code: "var cursor = jobs.iterator();\nseen.add(cursor.next());\ncursor.remove();\ncursor.remove();",
    answer: "state", seen: "[expired]", remaining: "[active, queued]",
    explanation: "The first call removes the returned item. The second is illegal until another item has been returned.",
  },
  listIterator: {
    label: "Replace and insert through ListIterator",
    code: `var cursor = jobs.listIterator();
seen.add(cursor.next());
cursor.set("done");
cursor.add("retry");
while (cursor.hasNext()) seen.add(cursor.next());`,
    answer: "completed", seen: "[expired, active, queued]", remaining: "[done, retry, active, queued]",
    explanation: "set replaces the returned item. add inserts retry at the cursor and moves past it, so the next visit is still active.",
  },
  removeFirst: {
    label: "Enhanced for removes the first item directly",
    code: `for (var job : jobs) {
    seen.add(job);
    if (job.equals("expired")) jobs.remove(job);
}`,
    answer: "failFast", seen: "[expired]", remaining: "[active, queued]",
    explanation: "In the pinned OpenJDK 21 fixture, hasNext still succeeds after the resize. The following next detects the structural change. The API does not guarantee detection.",
  },
  removeMiddle: {
    label: "Enhanced for removes the second item directly",
    code: `for (var job : jobs) {
    seen.add(job);
    if (job.equals("active")) jobs.remove(job);
}`,
    answer: "skipped", seen: "[expired, active]", remaining: "[expired, queued]",
    explanation: "In this OpenJDK 21 fixture, the cursor and new size are both 2. hasNext returns false before another next can check for modification. This is an observation, not a legal mutation pattern.",
  },
  filter: {
    label: "Filter first with removeIf",
    code: 'jobs.removeIf(job -> job.equals("expired"));\nfor (var job : jobs) seen.add(job);',
    answer: "completed", seen: "[active, queued]", remaining: "[active, queued]",
    explanation: "removeIf owns the removal, then the subsequent loop reads only the remaining values.",
  },
  snapshot: {
    label: "Iterate an independent structural copy",
    code: 'var snapshot = new ArrayList<>(jobs);\njobs.add("retry");\nfor (var job : snapshot) seen.add(job);',
    answer: "completed", seen: "[expired, active, queued]", remaining: "[expired, active, queued, retry]",
    explanation: "The new list owns its slots. The original gains retry, while the snapshot iterator walks its original sequence.",
  },
  copyOnWrite: {
    label: "Write after creating a copy-on-write iterator",
    code: 'var cursor = jobs.iterator();\njobs.add("retry");\ncursor.forEachRemaining(seen::add);',
    backing: 'new CopyOnWriteArrayList<>(List.of("expired", "active", "queued"))',
    answer: "completed", seen: "[expired, active, queued]", remaining: "[expired, active, queued, retry]",
    explanation: "CopyOnWriteArrayList documents a snapshot iterator. Adding to the list after iterator creation does not change what it visits.",
  },
  copyOnWriteRemove: {
    label: "Remove through a copy-on-write iterator",
    code: "var cursor = jobs.iterator();\nseen.add(cursor.next());\ncursor.remove();",
    backing: 'new CopyOnWriteArrayList<>(List.of("expired", "active", "queued"))',
    answer: "unsupported", seen: "[expired]", remaining: "[expired, active, queued]",
    explanation: "The snapshot iterator cannot modify the live list. The CopyOnWriteArrayList iterator contract rejects remove.",
  },
  unmodifiable: {
    label: "Remove through an unmodifiable list iterator",
    code: "var cursor = jobs.iterator();\nseen.add(cursor.next());\ncursor.remove();",
    backing: 'List.of("expired", "active", "queued")',
    answer: "unsupported", seen: "[expired]", remaining: "[expired, active, queued]",
    explanation: "Calling next puts the cursor in the right state, but the unmodifiable iterator does not support removal.",
  },
} satisfies Record<string, {
  label: string; code: string; backing?: string; answer: IterationAnswer; seen: string; remaining: string; explanation: string;
}>;

export const iterationPatterns = Object.keys(patterns) as (keyof typeof patterns)[];
export type IterationPattern = keyof typeof patterns;
export function iterationExperiment(pattern: IterationPattern, className = "TraceIteration") {
  const fixture = patterns[pattern];
  const setup = "var jobs = " + ("backing" in fixture ? fixture.backing : 'new ArrayList<>(List.of("expired", "active", "queued"))') + ";";
  const seen = "var seen = new ArrayList<String>();";
  const observed = fixture.answer === "failFast" || fixture.answer === "skipped";
  const outcome = fixture.answer === "state" ? "IllegalStateException" : fixture.answer === "unsupported" ? "UnsupportedOperationException"
    : fixture.answer === "failFast" ? "ConcurrentModificationException" : "completed";
  return {
    className, label: fixture.label, explanation: fixture.explanation, answer: fixture.answer,
    snippet: [setup, seen, "", fixture.code].join("\n"),
    provenance: observed ? "Observed in OpenJDK 21 for this input" : "Java SE 21 API contract",
    output: [outcome, fixture.seen, fixture.remaining].join("\n"),
    source: `import java.util.*;
${"backing" in fixture && fixture.backing.includes("CopyOnWrite") ? "import java.util.concurrent.CopyOnWriteArrayList;\n" : ""}
class ${className} {
    public static void main(String[] args) {
        ${setup}
        ${seen}
        try {
            ${fixture.code.split("\n").join("\n            ")}
            System.out.println("completed");
        } catch (IllegalStateException | UnsupportedOperationException | ConcurrentModificationException error) {
            System.out.println(error.getClass().getSimpleName());
        }
        System.out.println(seen);
        System.out.println(jobs);
    }
}
`,
  };
}

const variants = [
  iterationExperiment("iteratorRemove", "IterationVariant0"),
  iterationExperiment("twice", "IterationVariant1"),
  iterationExperiment("copyOnWrite", "IterationVariant2"),
] as const;
const directRemoval = iterationExperiment("removeFirst", "DirectCleanup");
const correctedCleanup = iterationExperiment("filter", "FilterCleanup");
const cursorExample = iterationExperiment("listIterator", "MoveCursor");
export const iterationExamples = [...variants, directRemoval, correctedCleanup, cursorExample];
export const iterationPlaygroundExamples = iterationPatterns.map((pattern) => iterationExperiment(pattern, "Iteration_" + pattern));
export const iterationExerciseIds = ["cursor-output", "iteration-variant", "cleanup-bug", "iterator-state", "fail-fast-contract", "copy-on-write", "iteration-interview", "iteration-rubric"] as const;
export function iterationExercise(id: typeof iterationExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "cursor-output": return {
      title: "Predict · Where does next go after add?", mode: "output",
      prompt: "Predict all three lines. The second line shows visited jobs. The third line shows the final list.",
      source: cursorExample.source, expected: cursorExample.output,
      explanation: cursorExample.explanation,
      recallPrompt: "After ListIterator.add(x), what do subsequent next and previous calls return if each is tried independently?",
      recallAnswer: "next returns the same next element it would have before insertion. previous returns the inserted element.",
    };
    case "iteration-variant": {
      const example = variants[seed];
      return { title: "Seeded prediction · Traverse an editable queue", mode: "output",
        prompt: "Predict the status, visited sequence, and final list, one per line. Use the printed exception class name if applicable.",
        source: example.source, expected: example.output, explanation: example.explanation,
        recallPrompt: "What must happen before calling Iterator.remove a second time?",
        recallAnswer: "The supporting iterator must return another item from next before remove can be called again.",
      };
    }
    case "cleanup-bug": return {
      title: "Debug · A queue cleanup loses a visit", mode: "choice",
      prompt: "The cleanup's only job is to remove every expired item. Which replacement does that safely on this ArrayList?",
      source: directRemoval.source, solutionSource: correctedCleanup.source,
      options: ['Use jobs.removeIf(job -> job.equals("expired"))', "Catch ConcurrentModificationException and ignore it", "Use a second iterator and remove through it while the first is active"],
      expected: 'Use jobs.removeIf(job -> job.equals("expired"))',
      explanation: "removeIf controls the traversal and removal. Catching the exception cannot repair which items were visited. A second iterator does not make the first iterator safe.",
      recallPrompt: "How do you remove all expired values when your traversal's only job is filtering?",
      recallAnswer: "Call removeIf with a predicate that decides whether to remove each item, without mutating the collection inside the predicate.",
    };
    case "iterator-state": return {
      title: "Concept · Remove before advancing", mode: "choice",
      prompt: "The ArrayList iterator supports removal. Which exception follows from calling remove before any next call?",
      options: ["IllegalStateException", "UnsupportedOperationException", "ConcurrentModificationException"],
      expected: "IllegalStateException",
      explanation: "The method is supported, but the iterator has not returned an element yet.",
      recallPrompt: "What is the difference between IllegalStateException and UnsupportedOperationException from iterator.remove?",
      recallAnswer: "IllegalStateException means the supporting iterator is in the wrong state. UnsupportedOperationException means this iterator does not offer that operation.",
    };
    case "fail-fast-contract": return {
      title: "Contract · The loop finished without an exception", mode: "choice",
      prompt: "An ArrayList was structurally modified outside an enhanced for loop's iterator during traversal. No exception was thrown. What can you conclude?",
      options: ["Detection is best effort, and safe traversal has not been established", "The mutation must have been thread-safe", "The loop visited every item because no exception occurred"],
      expected: "Detection is best effort, and safe traversal has not been established",
      explanation: "The absence of an exception provides no synchronization or traversal guarantee. The demonstrated OpenJDK case can exit early.",
      recallPrompt: "Can a fail-fast iterator replace synchronization or prove a loop visited every item?",
      recallAnswer: "No. Fail-fast detection is best effort and exists to help find bugs.",
    };
    case "copy-on-write": return {
      title: "Scenario · Listener callbacks need a snapshot", mode: "choice",
      prompt: "A listener registry has frequent reads and rare writes. A traversal must keep the sequence that existed when its iterator was created. Which collection documents that behavior?",
      options: ["CopyOnWriteArrayList", "ArrayList with direct mutation during traversal", "Collections.unmodifiableList wrapping a mutable ArrayList"],
      expected: "CopyOnWriteArrayList",
      explanation: "Its iterator walks the state captured at creation. Writes copy the backing array. This is appropriate only when that trade-off fits the workload.",
      recallPrompt: "Does a CopyOnWriteArrayList iterator reflect writes made after creation or support remove?",
      recallAnswer: "No. It walks a structural snapshot and rejects remove on the iterator.",
    };
    case "iteration-interview": return {
      title: "Interview · Clean and dispatch jobs", mode: "response",
      prompt: "Design a cleanup pass and dispatch traversal for a collection of jobs. Explain when to use an iterator, a filter, or a snapshot.",
      followUps: [
        "A bug appears only when removing the penultimate entry. How would you reproduce the skipped visit without treating the result as a portable contract?",
        "Listener registration is rare and callbacks run frequently. What does snapshot traversal buy you and what expense does it add?",
        "What changes if each job has mutable metadata and concurrent readers need a consistent view of the metadata too?",
      ],
    };
    case "iteration-rubric": return {
      title: "Self-assess · Safe traversal design", mode: "rubric",
      prompt: "Compare your cleanup and dispatch design with the rubric.",
      followUps: ["Chose a documented mutation path and stated the iterator state rule.",
        "Separated structural snapshots from mutable elements and explained snapshot visibility.",
        "Described fail-fast as best effort and tested skipped visits as well as detected errors."],
      options: ["Explained mutation, visibility and verification", "Explained the main traversal rule", "Need another attempt"],
      recallPrompt: "Which tests would you add after replacing a broken enhanced-for removal?",
      recallAnswer: "Check first, middle, last, consecutive and no matches. Verify both the items visited and the retained list, without relying on an exception.",
    };
  }
}
