import type { Exercise } from "./javaCollections.js";

export const javaViewsAndCopies = {
  id: "java-views",
  version: 1,
  title: "Collection Views and Copies",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Know how List.get, set and add work, and how Map stores keys and values.",
  objectives: [
    "Predict which changes travel between a source collection and a returned view.",
    "Choose between a mutable copy, an unmodifiable snapshot, and an independent copy of mutable elements.",
    "Write a collection API whose callers cannot accidentally edit shared state.",
  ],
  sources: [
    ["Java SE 21 List · Factories, copying and subList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html"],
    ["Java SE 21 Arrays.asList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html#asList(T...)"],
    ["Java SE 21 Collections.unmodifiableList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html#unmodifiableList(java.util.List)"],
    ["Java SE 21 Map · keySet, values and entrySet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html"],
    ["Java SE 21 Stream.toList · Unmodifiable result", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#toList()"],
    ["Java SE 21 Record · Shallow immutability", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html"],
    ["OpenJDK 21 · Unmodifiable collection implementations", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/ImmutableCollections.java"],
  ],
  stages: [
    {
      title: "Separate the list from its elements",
      intro: "A mutable list supports changes to the slots it owns, such as replacing or adding an element. An unmodifiable list blocks writes through its list API. Its element objects can still change. Deeply immutable data needs all reachable state to be immutable, including objects stored inside the list.",
      example: "A published list of job IDs can be stable because String is immutable. A published list of mutable Job objects can still show changing status even when the list rejects add and set.",
      tradeoff: "A shallow copy owns independent slots but reuses element references. Copy the mutable nested state that the API must isolate, or convert elements to immutable values. A record with a mutable component is only shallowly immutable.",
    },
    {
      title: "Trace changes across a view or copy",
      intro: "A backed view reads from another object. Arrays.asList uses the supplied reference array: replacing a slot is visible in both directions, but add and remove cannot resize it. Collections.unmodifiableList blocks writes through the view while preserving visibility of later backing changes.",
      example: "A live dashboard can intentionally read an underlying list. For an audit report, take a snapshot with List.copyOf. When the source changes size or replaces a slot later, that change does not appear in the snapshot. List.of builds an unmodifiable list from supplied references.",
      tradeoff: "List.of and List.copyOf reject null elements. An ArrayList copy or an unmodifiable wrapper over an existing list can retain its nulls. Treat the copy methods by their documented behavior. They make no promise that every call allocates a new object.",
    },
    {
      title: "Work with ranges and maps",
      intro: "subList(from, to) is a backed range with an exclusive upper endpoint. Supported changes through it affect the original; replacing a slot through the backing list is visible in the range. Structural changes to the backing list outside the range view leave the view's semantics undefined.",
      example: "Clear a mutable list's selected range through subList(...).clear(). A map's keySet, values and entrySet are also backed views. Removing through a supported view removes a mapping. An entry from a mutable map can support setValue.",
      tradeoff: "Neither keySet nor values nor entrySet supports adding through the view. If the caller needs an independent result, copy the data first. Copying entry references alone may preserve a link to the map or reuse mutable values.",
    },
    {
      title: "Make ownership explicit in an API",
      intro: "When storing caller-owned data, decide whether changes after the call should be visible. When returning data, decide whether the caller can modify your internal state. Defensive copying at those boundaries protects the contract you choose.",
      example: "A report takes a list of mutable job records, converts each to an immutable record containing only strings, then returns an unmodifiable snapshot. Old reports stay stable when callers edit a job or add a new one.",
      tradeoff: "Copying structure normally costs work proportional to the number of elements. Copying mutable nested objects does more work and needs a clear policy about what is shared. Choose copying depth from the data contract.",
    },
  ],
  summary: [
    "Identify who owns the slots and who can mutate the objects in them.",
    "Backed views reflect source changes. A shallow copy separates slots and can still share elements.",
    "List.of and List.copyOf reject null. Neither makes mutable elements immutable.",
    "Specify view versus snapshot in an API. Be explicit about nulls and copying depth.",
  ],
} as const;

export const copyKinds = {
  array: { label: "Arrays.asList view", expression: "Arrays.asList(storage)", backing: "array", sharedSlots: true, append: false },
  wrapper: { label: "Collections.unmodifiableList view", expression: "Collections.unmodifiableList(original)", backing: "list", sharedSlots: true, append: false },
  range: { label: "subList range", expression: "original.subList(0, 2)", backing: "list", sharedSlots: true, append: true },
  shallow: { label: "new ArrayList shallow copy", expression: "new ArrayList<>(original)", backing: "list", sharedSlots: false, append: true },
  snapshot: { label: "List.copyOf snapshot", expression: "List.copyOf(original)", backing: "list", sharedSlots: false, append: false },
  factory: { label: "List.of with the same elements", expression: "List.of(original.get(0), original.get(1), original.get(2))", backing: "list", sharedSlots: false, append: false },
  deep: { label: "Copy each element", expression: "original.stream().map(item -> new Job(item.status)).toList()", backing: "list", sharedSlots: false, append: false },
} as const;
export const copyOperations = {
  replace: { label: "Replace a slot in the original", line: 'original.set(0, new Job("ready"));' },
  edit: { label: "Edit an object in the original", line: 'original.get(0).status = "ready";' },
  grow: { label: "Append to the original", line: 'original.add(new Job("done"));' },
  append: { label: "Append through the result", line: 'result.add(new Job("done"));' },
} as const;
export const copyAnswers = {
  both: "Both summaries change",
  original: "Only the original changes",
  result: "Only the result changes",
  rejected: "The mutation is rejected",
  undefinedRange: "The range behavior is undefined",
} as const;
type CopyKind = keyof typeof copyKinds;
type CopyOperation = keyof typeof copyOperations;

export function copyExperiment(kind: CopyKind, operation: CopyOperation, className = "TraceCopy") {
  const design = copyKinds[kind];
  const base = ["queued", "running", "review"];
  const original = [...base];
  const result = kind === "range" ? base.slice(0, 2) : [...base];
  let answer: keyof typeof copyAnswers;
  let explanation: string;
  if (operation === "replace" || operation === "edit") {
    original[0] = "ready";
    const follows = operation === "replace" ? design.sharedSlots : kind !== "deep";
    if (follows) result[0] = "ready";
    answer = follows ? "both" : "original";
    explanation = operation === "replace"
      ? follows ? "The result reads a slot backed by the original storage." : "Only the original slot is replaced. The result still holds the old reference."
      : follows ? "Both lists refer to the same job object. Changing the job is separate from changing a list slot." : "The result holds independently copied job objects.";
  } else if (operation === "grow" && kind !== "array") {
    original.push("done");
    if (kind === "range") {
      answer = "undefinedRange";
      explanation = "The original was structurally changed outside the subList. The List API leaves the existing range undefined, so the fixture leaves it unread.";
    } else if (kind === "wrapper") {
      result.push("done");
      answer = "both";
      explanation = "Reads through the unmodifiable wrapper reflect the backing list's new size.";
    } else {
      answer = "original";
      explanation = "The copied or fixed sequence is independent of later additions to the original.";
    }
  } else if (operation === "append" && design.append) {
    if (kind === "range") {
      original.splice(2, 0, "done");
      answer = "both";
      explanation = "The range inserts into the original at its exclusive end, before the item outside the range.";
    } else {
      answer = "result";
      explanation = "The mutable copy owns its own list structure, so its new element stays in that copy.";
    }
    result.push("done");
  } else {
    answer = "rejected";
    explanation = kind === "array" ? "The array-backed list is fixed-size. set is supported, but appending would require resizing the array."
      : "The result is unmodifiable and rejects add. A result can block writes to its slots while sharing element objects.";
  }
  const outcome = answer === "rejected" ? "UnsupportedOperationException" : "completed";
  const output = [outcome, "[" + original.join(", ") + "]", answer === "undefinedRange" ? "range not inspected"
    : "[" + result.join(", ") + "]"].join("\n");
  const setup = [
    'Job[] storage = {new Job("queued"), new Job("running"), new Job("review")};',
    "List<Job> original = " + (design.backing === "array" ? "Arrays.asList(storage)" : "new ArrayList<>(Arrays.asList(storage))") + ";",
    "List<Job> result = " + design.expression + ";",
  ];
  const snippet = [...setup, "", copyOperations[operation].line].join("\n");
  const source = `import java.util.*;

class ${className} {
    static final class Job {
        String status;
        Job(String status) { this.status = status; }
        @Override public String toString() { return status; }
    }

    public static void main(String[] args) {
        ${setup.join("\n        ")}
        try {
            ${copyOperations[operation].line}
            System.out.println("completed");
        } catch (UnsupportedOperationException rejected) {
            System.out.println("UnsupportedOperationException");
        }
        System.out.println(original);
        System.out.println(${answer === "undefinedRange" ? '"range not inspected"' : "result"});
    }
}
`;
  return { source, snippet, output, answer, explanation, className };
}

const mapSource = `import java.util.LinkedHashMap;

class QueueIndexViews {
    public static void main(String[] args) {
        var index = new LinkedHashMap<String, String>();
        index.put("email", "queued");
        index.put("report", "running");
        var keys = index.keySet();
        var values = index.values();
        index.entrySet().iterator().next().setValue("ready");
        values.remove("running");
        System.out.println(keys);
        System.out.println(index);
    }
}
`;
const nullSource = `import java.util.*;

class CopyNullPolicies {
    public static void main(String[] args) {
        List<String> original = new ArrayList<>(Arrays.asList("queued", null));
        System.out.println(Collections.unmodifiableList(original));
        try {
            List.copyOf(original);
        } catch (NullPointerException rejected) {
            System.out.println("copyOf rejects null");
        }
        try {
            List.of("queued", null);
        } catch (NullPointerException rejected) {
            System.out.println("of rejects null");
        }
    }
}
`;
const fixSource = `import java.util.*;

class FreezeReport {
    static final class Job {
        String name;
        Job(String name) { this.name = name; }
    }
    record PublishedJob(String name) {}

    public static void main(String[] args) {
        var jobs = new ArrayList<>(List.of(new Job("email")));
        List<PublishedJob> snapshot = jobs.stream()
            .map(job -> new PublishedJob(job.name))
            .toList();
        jobs.getFirst().name = "revised";
        jobs.add(new Job("report"));
        System.out.println(snapshot);
    }
}
`;
const nullOutput = "[queued, null]\ncopyOf rejects null\nof rejects null";
const mapOutput = "[email]\n{email=ready}";
const fixOutput = "[PublishedJob[name=email]]";
const variants = [
  copyExperiment("array", "replace", "CopyVariant0"),
  copyExperiment("snapshot", "edit", "CopyVariant1"),
  copyExperiment("range", "append", "CopyVariant2"),
] as const;
export const viewsExamples = [
  { className: "QueueIndexViews", source: mapSource, output: mapOutput },
  { className: "CopyNullPolicies", source: nullSource, output: nullOutput },
  { className: "FreezeReport", source: fixSource, output: fixOutput },
  ...variants,
];
export const copyPlaygroundExamples = (Object.keys(copyKinds) as CopyKind[]).flatMap((kind) =>
  (Object.keys(copyOperations) as CopyOperation[]).map((operation) => copyExperiment(kind, operation, "Copy_" + kind + "_" + operation)));

export const viewsExerciseIds = ["copy-contract", "copy-variant", "map-views", "null-policy", "snapshot-bug", "view-boundary", "views-interview", "views-rubric"] as const;
export function viewsExercise(id: typeof viewsExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "copy-contract": return {
      title: "Concept · Block writes or take a snapshot?", mode: "choice",
      prompt: "A consumer needs a stable report of non-null String IDs. The source list is mutable and continues to grow. What keeps old results unchanged and rejects caller writes?",
      options: ["Return List.copyOf(source)", "Return Collections.unmodifiableList(source)", "Return source.subList(0, source.size())"],
      expected: "Return List.copyOf(source)",
      explanation: "The snapshot owns the sequence independently of future source edits. The elements here are immutable strings. Assume the input contains no nulls.",
      recallPrompt: "Does Collections.unmodifiableList stop changes made through the original reference?",
      recallAnswer: "It stops writes through the wrapper. Reads still reflect changes through the backing reference.",
    };
    case "copy-variant": {
      const example = variants[seed];
      return { title: "Seeded prediction · Where do changes appear?", mode: "choice",
        prompt: "Compare the original and result summaries before and after the shown mutation. Predict which changes.",
        source: example.source, options: Object.values(copyAnswers), expected: copyAnswers[example.answer],
        explanation: example.explanation + " The three output lines are " + example.output.split("\n").join(" / ") + ".",
        recallPrompt: "Why can a shallow copy display a changed object but ignore later additions to the original?",
        recallAnswer: "It owns its own slots, so additions stay in the original. The original and the copy can still point to the same mutable element.",
      };
    }
    case "map-views": return {
      title: "Predict · A map view changes the index", mode: "output",
      prompt: "Predict the two printed lines using brackets for keys and braces for the map.",
      source: mapSource, expected: mapOutput,
      explanation: "setValue changes the email mapping through an entry. Removing the unique running value removes its report mapping. The keys view sees the change.",
      recallPrompt: "What does removing a key through map.keySet() do on a mutable map that supports removal?",
      recallAnswer: "It removes the corresponding mapping from the backing map, and the other map views reflect that.",
    };
    case "null-policy": return {
      title: "Predict · Nulls at a collection boundary", mode: "output",
      prompt: "Predict the three output lines in order.",
      source: nullSource, expected: nullOutput,
      explanation: "The wrapper reads through to a list containing null. List.copyOf and List.of reject null elements.",
      recallPrompt: "What do List.of and List.copyOf do when an element is null?",
      recallAnswer: "Both reject null elements. A wrapper can expose whatever nulls the backing list permits.",
    };
    case "snapshot-bug": return {
      title: "Debug · Yesterday’s report changed", mode: "choice",
      prompt: "An unmodifiable List.copyOf(jobs) is published. Later edits to job.name appear in old reports. What fixes the ownership bug?",
      options: ["Copy each job into an immutable report value before making the snapshot", "Wrap List.copyOf again in Collections.unmodifiableList", "Copy only the list structure with new ArrayList"],
      expected: "Copy each job into an immutable report value before making the snapshot",
      explanation: "A structural copy cannot isolate changes to shared mutable elements. Copy the fields into a value with immutable components.",
      solutionSource: fixSource,
      recallPrompt: "How do you keep a report independent of a caller's later changes to both the source list and mutable elements?",
      recallAnswer: "Copy the elements into independent immutable values, then return a structure whose contents the caller cannot change.",
    };
    case "view-boundary": return {
      title: "Contract · A range outlives its owner’s edits", mode: "choice",
      prompt: "What does the List API guarantee about using a subList after the backing list was structurally changed outside the view?",
      options: ["The view semantics are undefined", "The range always shifts to follow the original elements", "Every subsequent access must throw ConcurrentModificationException"],
      expected: "The view semantics are undefined",
      explanation: "An implementation may detect the change, but the List contract leaves the semantics undefined. Copy the range before changing its backing list independently.",
      recallPrompt: "How do you keep a backed range useful if the backing list is about to change size independently?",
      recallAnswer: "Copy the range before that change. Structural edits through the original leave the existing view's semantics undefined.",
    };
    case "views-interview": return {
      title: "Interview · Publish a read-only job report", mode: "response",
      prompt: "A service stores caller-owned mutable jobs and returns reports to multiple clients. Design the input and output ownership contracts.",
      followUps: [
        "A client needs a live view for one screen and a historical snapshot for another. How would you expose each?",
        "A job contains a list of editable labels. What exactly must you copy or freeze, and how should you handle null?",
        "A report takes a page using subList before editing the backing list. Which guarantees can you rely on and how would you test them?",
      ],
    };
    case "views-rubric": return {
      title: "Self-assess · Ownership boundaries", mode: "rubric",
      prompt: "Compare your design with the rubric and record your assessment.",
      followUps: ["Named the owner of the list slots and each mutable object.",
        "Distinguished an unmodifiable live view from a snapshot and specified a null policy.",
        "Tested input edits, output edits, mutable elements and range invalidation."],
      options: ["Explained ownership and tested both boundaries", "Explained the main copy decision", "Need another attempt"],
      recallPrompt: "What changes would you try to prove a collection-returning API gives a defensive snapshot?",
      recallAnswer: "Add or replace source elements, try editing returned slots, and mutate nested source objects. Confirm each outcome matches the API's ownership contract.",
    };
  }
}
