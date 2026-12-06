import type { Exercise } from "./javaCollections.js";

export const javaInternals = {
  id: "java-internals", version: 1, title: "Collection Internals and Performance", javaRelease: 21, license: "MIT",
  prerequisites: "Know how lists, sets and maps differ. Revisit Equality and Hash Keys if hashCode and equals are unfamiliar.",
  objectives: [
    "Explain ArrayList resizing and amortized append.",
    "Trace hash buckets, threshold growth and OpenJDK 21 treeification.",
    "Choose a collection for an operation mix and explain time, memory and allocation trade-offs.",
  ],
  sources: [
    ["Java SE 21 ArrayList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"],
    ["Java SE 21 LinkedList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedList.html"],
    ["Java SE 21 HashMap", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],
    ["Java SE 21 HashSet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html"],
    ["Java SE 21 TreeMap", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html"],
    ["Java SE 21 PriorityQueue", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html"],
    ["OpenJDK 21 ArrayList", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/ArrayList.java"],
    ["OpenJDK 21 ArraysSupport", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/jdk/internal/util/ArraysSupport.java"],
    ["OpenJDK 21 LinkedList", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/LinkedList.java"],
    ["OpenJDK 21 HashMap", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java"],
  ],
  stages: [
    {
      title: "Trace storage and capacity",
      intro: "An ArrayList stores references in an array. Size counts elements and capacity counts available slots. With a free slot an append writes one reference. A growth append allocates a larger array and copies the old references. Java specifies amortized constant-time append, so n successive appends take O(n) total work even though a single growth can copy O(n) references.",
      example: "In the pinned OpenJDK 21 implementation, the no-arg list first allocates ten slots on append. An explicitly empty list starts with one. For these small, single-element appends, an existing array grows by half its old capacity rounded down, or by at least one slot.",
      tradeoff: "Geometric growth keeps cumulative copying linear. A useful size estimate lets you reserve space with a constructor or ensureCapacity. Spare slots use memory. Exact capacities and growth factors are outside the public API. Copying references leaves the element objects shared.",
    },
    {
      title: "Follow keys into buckets",
      intro: "HashMap uses a hash to choose a bucket and equality to distinguish keys. With the default load factor of 0.75, adding a distinct mapping beyond the load threshold normally grows the table. Replacing an equal key keeps size fixed. A smaller table can also grow when a bucket becomes crowded.",
      example: "OpenJDK 21 spreads a hash with h ^ (h >>> 16) and masks with capacity minus one. Doubling can split keys whose newly visible bit differs. In regular put, adding to a chain already holding eight entries requests treeification. Below 64 buckets the request grows the table instead. These rules describe the demonstrated implementation path.",
      tradeoff: "HashMap documents constant-time get and put when hashes disperse well. Tree bins can help with heavy collisions but give no portable worst-case guarantee for arbitrary keys. Iteration scans buckets as well as entries. A much larger initial capacity can make scans costlier, and iteration order is unspecified.",
    },
    {
      title: "Count the work behind list operations",
      intro: "LinkedList holds doubly linked nodes. Indexed access walks from the nearer end. A cursor already at its target can link or unlink a node in constant work. Reaching that cursor position can still require traversal. ArrayList addresses a slot directly, while removal shifts later references.",
      example: "For many random index reads, start with ArrayList. Repeated get(i) across a LinkedList can become a quadratic scan. A single iterator takes one pass. For FIFO work, consider a deque, or a concurrent queue when threads need a handoff.",
      tradeoff: "Contiguous array slots may help locality. The element objects can still live separately. Linked nodes require separate allocation and avoid shifting slots. Object layout, allocation, locality and GC depend on the workload and JVM. A pointer hop and a shifted reference are different units.",
    },
    {
      title: "Choose for a workload you can explain",
      intro: "HashSet documents constant-time basic operations with good hash dispersion. TreeMap gives logarithmic get, put, containsKey and remove. PriorityQueue has constant-time peek, logarithmic offer and poll, and linear contains or remove(Object). Its iterator does not sort priorities.",
      example: "Deduplicate event IDs with HashSet if order is irrelevant. Use TreeMap for deadline ranges. Use PriorityQueue for repeated extraction of the next job. For a single ordered batch export a list and one sort can be clearer.",
      tradeoff: "Ask about reads, writes, scans, lifetimes and peak sizes. Measure warmed-up representative workloads with allocation and GC visibility before claiming latency or memory improvements. An asymptotic bound gives no measured throughput or object size.",
    },
  ],
  summary: [
    "Separate list size, capacity, one resize and amortized cost.",
    "Inspect hash dispersion, load, scans and equality before choosing a hash collection.",
    "Count search, traversal and mutation separately. A positioned cursor changes the cost.",
    "Use documented bounds for a first choice and measurements for workload-specific claims.",
  ],
} as const;

export const arrayStarts = {
  default: { label: "Default constructor", capacity: 0, java: "new ArrayList<Integer>()" },
  zero: { label: "Explicit capacity 0", capacity: 0, java: "new ArrayList<Integer>(0)" },
  three: { label: "Explicit capacity 3", capacity: 3, java: "new ArrayList<Integer>(3)" },
} as const;
export const appendCounts = [0, 1, 3, 4, 10, 11, 16] as const;
export type ArrayStart = keyof typeof arrayStarts;
export const growthChoices = ["No capacity change", "Backing array grows"] as const;

export function capacityExperiment(start: ArrayStart, count: number) {
  let capacity: number = arrayStarts[start].capacity;
  let copied = 0;
  const steps = [{ size: 0, capacity, copied }];
  for (let size = 1; size <= count; size++) {
    if (size > capacity) {
      copied += capacity;
      capacity = capacity === 0 && start === "default" ? 10 : capacity + Math.max(1, Math.floor(capacity / 2));
      steps.push({ size, capacity, copied });
    }
  }
  return { steps, capacity, copied, answer: growthChoices[steps.length === 1 ? 0 : 1] };
}

type Key = readonly [id: number, rawHash: number];
export const bucketInputs = {
  spread: { label: "Spread hashes across buckets", keys: Array.from({ length: 13 }, (_, i): Key => [i, i * 65536]) },
  collide: { label: "Eleven distinct keys, same hash", keys: Array.from({ length: 11 }, (_, i): Key => [i, 7]) },
  replace: { label: "Same bucket, then replace an equal key", keys: [[1, 0], [2, 4], [3, 8], [4, -1], [1, 0]] as Key[] },
} as const;
export type BucketInput = keyof typeof bucketInputs;
export const bucketCapacities = [4, 16, 64] as const;
export const bucketChoices = ["List bin", "Tree bin"] as const;
const spread = (hash: number) => hash ^ (hash >>> 16);

export function bucketExperiment(input: BucketInput, initial: number) {
  let capacity = initial;
  let treeHash: number | undefined;
  const keys = new Map<number, number>();
  const steps = bucketInputs[input].keys.map(([id, rawHash], position) => {
    const hash = spread(rawHash);
    if (!keys.has(id)) {
      const index = hash & (capacity - 1);
      const colliders = [...keys.values()].filter((stored) => (stored & (capacity - 1)) === index).length;
      if (treeHash === undefined && colliders >= 8) {
        if (capacity < 64) capacity *= 2;
        else treeHash = hash; // Only the all-equal-hash dataset forms a tree here.
      }
      keys.set(id, hash);
      if (keys.size > Math.floor(capacity * 0.75)) capacity *= 2;
    }
    const bucket = hash & (capacity - 1);
    const entries = [...keys].filter(([, stored]) => (stored & (capacity - 1)) === bucket).map(([key]) => key);
    return { put: position + 1, id, capacity, size: keys.size, bucket, entries, tree: treeHash !== undefined && (treeHash & (capacity - 1)) === bucket };
  });
  return { steps, answer: bucketChoices[steps.at(-1)?.tree ? 1 : 0] };
}

export const costSizes = [1, 8, 17] as const;
export const costPositions = { first: "First index", middle: "Middle index", last: "Last index" } as const;
export const costActions = { read: "Read by index", remove: "Remove by index" } as const;
export const costChoices = ["LinkedList follows links", "ArrayList shifts references", "Both", "Neither"] as const;
export type CostPosition = keyof typeof costPositions;
export type CostAction = keyof typeof costActions;

export function costExperiment(size: number, position: CostPosition, action: CostAction) {
  const index = position === "first" ? 0 : position === "last" ? size - 1 : Math.floor(size / 2);
  const hops = Math.min(index, size - 1 - index);
  const shifts = action === "remove" ? size - 1 - index : 0;
  return {
    index, shifts, hops, from: index < (size >> 1) ? "head" : "tail",
    answer: costChoices[hops ? (shifts ? 2 : 0) : shifts ? 1 : 3], sizeAfter: size - Number(action === "remove"),
  };
}

const selectionSource = `import java.util.*;
class CollectionWorkload {
    public static void main(String[] args) {
        var seen = new HashSet<String>();
        System.out.println(seen.add("E7") + "/" + seen.add("E7"));
        var deadlines = new TreeMap<>(Map.of(2, "retry", 7, "report", 12, "archive"));
        System.out.println(deadlines.subMap(2, true, 12, false).values());
        var next = new PriorityQueue<>(List.of(12, 2, 7, 2));
        System.out.println(next.peek() + "/" + next.poll() + "/" + next.poll() + "/" + next.peek());
    }
}
`;
function costProgram(className: string, calls: string[]) {
  return `import java.util.*;
class ${className} {
    static void run(int size, int index, boolean remove) {
        List<Integer> array = new ArrayList<>(), linked = new LinkedList<>();
        for (int i = 0; i < size; i++) { array.add(i); linked.add(i); }
        int a = remove ? array.remove(index) : array.get(index);
        int b = remove ? linked.remove(index) : linked.get(index);
        if (a != b || !array.equals(linked)) throw new AssertionError();
        System.out.println(a + "/" + array.size());
    }
    public static void main(String[] args) {
        ${calls.join("\n        ")}
    }
}
`;
}
function costCase(size: number, position: CostPosition, action: CostAction) {
  const trace = costExperiment(size, position, action);
  return { call: "run(" + size + ", " + trace.index + ", " + (action === "remove") + ");", output: trace.index + "/" + trace.sizeAfter };
}
const variants = [costCase(1, "middle", "read"), costCase(8, "middle", "remove"), costCase(17, "first", "remove")]
  .map(({ call, output }, seed) => {
    const className = "ListOperationVariant" + seed;
    return { className, source: costProgram(className, [call]), output };
  });
const costCases = costSizes.flatMap((size) => (Object.keys(costPositions) as CostPosition[]).flatMap((position) =>
  (Object.keys(costActions) as CostAction[]).map((action) => costCase(size, position, action))));
export const costMatrixExample = {
  className: "VerifyListOperationMatrix",
  source: costProgram("VerifyListOperationMatrix", costCases.map(({ call }) => call)),
  output: costCases.map(({ output }) => output).join("\n"),
};

const arrayCases = (Object.keys(arrayStarts) as ArrayStart[]).flatMap((start) => appendCounts.map((count) => ({
  call: "array(" + arrayStarts[start].java + ", " + count + ");",
  output: capacityExperiment(start, count).steps.flatMap(({ size, capacity }, index, steps) =>
    Array.from({ length: (steps[index + 1]?.size ?? count + 1) - size }, () => capacity)).join(","),
})));
const hashCases = (Object.keys(bucketInputs) as BucketInput[]).flatMap((input) => bucketCapacities.map((initial) => ({
  call: "map(" + initial + ", new int[][] { " + bucketInputs[input].keys.map(([id, hash]) => "{" + id + ", " + hash + "}").join(", ") + " });",
  output: bucketExperiment(input, initial).steps.map(({ capacity, size, bucket, entries, tree }) =>
    [capacity, size, bucket, [...entries].sort((a, b) => a - b).join(","), tree].join("/")).join("\n"),
})));
export const internalsConfigurationCount = arrayCases.length + hashCases.length + costCases.length;
export const storageMatrixExample = {
  className: "VerifyOpenJdkStorage",
  vmArgs: ["--add-opens=java.base/java.util=ALL-UNNAMED"],
  source: `import java.lang.reflect.Field;
import java.util.*;
class VerifyOpenJdkStorage {
    record Key(int id, int rawHash) {
        @Override public int hashCode() { return rawHash; }
    }
    static Object inspect(Class<?> owner, Object target, String name) throws ReflectiveOperationException {
        Field field = owner.getDeclaredField(name);
        field.setAccessible(true);
        return field.get(target);
    }
    static void array(ArrayList<Integer> list, int count) throws ReflectiveOperationException {
        var observations = new StringJoiner(",");
        for (int i = 0; i <= count; i++) {
            if (i != 0) list.add(i);
            observations.add(Integer.toString(((Object[]) inspect(ArrayList.class, list, "elementData")).length));
        }
        System.out.println(observations);
    }
    static void map(int initial, int[][] input) throws ReflectiveOperationException {
        var map = new HashMap<Key, Integer>(initial);
        for (int i = 0; i < input.length; i++) {
            var key = new Key(input[i][0], input[i][1]);
            map.put(key, i);
            if (map.get(key) != i) throw new AssertionError("Latest value missing");
            var table = (Object[]) inspect(HashMap.class, map, "table");
            int bucket = (key.hashCode() ^ (key.hashCode() >>> 16)) & (table.length - 1);
            Object head = table[bucket];
            boolean tree = head.getClass().getSimpleName().equals("TreeNode");
            var ids = new TreeSet<Integer>();
            Class<?> type = table.getClass().getComponentType();
            for (Object node = head; node != null; node = inspect(type, node, "next")) {
                ids.add(((Key) inspect(type, node, "key")).id());
            }
            System.out.println(table.length + "/" + map.size() + "/" + bucket + "/" +
                String.join(",", ids.stream().map(String::valueOf).toList()) + "/" + tree);
        }
    }
    public static void main(String[] args) throws ReflectiveOperationException {
        ${[...arrayCases, ...hashCases].map(({ call }) => call).join("\n        ")}
    }
}
`,
  output: [...arrayCases, ...hashCases].map(({ output }) => output).join("\n"),
};
const selectionOutput = "true/false\n[retry, report]\n2/2/2/7";
export const internalsExamples = [{ className: "CollectionWorkload", source: selectionSource, output: selectionOutput }, ...variants];

export const internalsExerciseIds = ["amortized-append", "list-operation-variant", "collision-threshold", "cursor-bug", "selection-output", "allocation-scenario", "internals-interview", "internals-rubric"] as const;
export function internalsExercise(id: typeof internalsExerciseIds[number], seed: number): Exercise | undefined {
  if (!Number.isInteger(seed) || seed < 0 || seed > (id === "list-operation-variant" ? 2 : 0)) return;
  switch (id) {
    case "amortized-append": return {
      title: "Concept · Justify an amortized bound", mode: "choice",
      prompt: "Which statement accounts for resizing across n ArrayList appends?",
      options: ["Every append copies the existing items", "Occasional copies total O(n) across n appends", "Amortized constant time bounds each append"],
      expected: "Occasional copies total O(n) across n appends", explanation: "Geometric growth keeps the sum of earlier capacities linear in the final size.",
      recallPrompt: "Why can one append take linear time?", recallAnswer: "A grow copies the old references. Cheap appends between grows keep n appends O(n) overall.",
    };
    case "list-operation-variant": return {
      title: "Seeded prediction · Read or remove by index", mode: "output",
      prompt: "Predict the printed value and remaining size separated by a slash.",
      source: variants[seed].source, expected: variants[seed].output, explanation: "The content and size agree. The lists reach the index and perform a removal differently.",
      recallPrompt: "What work is hidden behind remove(index)?", recallAnswer: "ArrayList moves later references. LinkedList traverses to the node then relinks neighbors.",
    };
    case "collision-threshold": return {
      title: "Debug · The crowded bucket stays a list", mode: "choice",
      prompt: "In the pinned regular put experiment, a table of 16 buckets inserts a ninth distinct key into one bucket. Why might there be no tree?",
      options: ["The table grows instead below 64 buckets", "Equal hashes always replace earlier keys", "No resize is possible below the global load threshold"],
      expected: "The table grows instead below 64 buckets", explanation: "The long chain requests treeification and the implementation first tries expansion.",
      recallPrompt: "How can collisions resize a HashMap before the load threshold?", recallAnswer: "In OpenJDK 21 regular put, a long chain can request treeification, which grows a table smaller than 64 buckets.",
    };
    case "cursor-bug": return {
      title: "Debug · A quadratic scan", mode: "choice",
      prompt: "A job calls linked.get(i) at every index for one ordered scan. What change avoids repeated search?",
      options: ["Use a single iterator", "Scan the indices backwards", "Use a second indexed loop"],
      expected: "Use a single iterator", explanation: "One cursor advances once per element instead of starting from an end for each index.",
      recallPrompt: "When does a LinkedList insertion avoid an indexed search?", recallAnswer: "When the iterator already holds the target position or when adding directly to an end.",
    };
    case "selection-output": return {
      title: "Predict · Membership, ranges and priority", mode: "output",
      prompt: "Predict all three output lines. Follow the queue's peek and poll calls.",
      source: selectionSource, expected: selectionOutput, explanation: "The set reports a duplicate, the upper range bound is exclusive and the queue polls the lowest available priority.",
      recallPrompt: "What operations separate TreeMap and PriorityQueue?", recallAnswer: "TreeMap serves ordered key ranges. PriorityQueue exposes the next item but has linear arbitrary search and no sorted iterator guarantee.",
    };
    case "allocation-scenario": return {
      title: "Scenario · Choose a starting point", mode: "choice",
      prompt: "A pipeline appends records, then reads many random positions. It has a useful batch size estimate. What should you try first?",
      options: ["Reserve ArrayList capacity and measure", "Use LinkedList because every insertion costs O(1)", "Use PriorityQueue because its iterator sorts"],
      expected: "Reserve ArrayList capacity and measure", explanation: "The choice matches the operation mix. Measure latency and allocation before making quantitative claims.",
      recallPrompt: "What could you measure besides throughput?", recallAnswer: "Tail latency across resizes, allocation rates and GC under representative batch sizes are useful.",
    };
    case "internals-interview": return {
      title: "Interview · Design a report store", mode: "response",
      prompt: "Design a batch store that appends records, rejects duplicate IDs and answers deadline ranges. Follow-up 1. What changes when input doubles? Follow-up 2. Where do collisions or a wrong size estimate show up? Follow-up 3. Which measurements would overturn your choices?",
      explanation: "Explain the operation mix, indices, memory cost and assumptions you would verify.",
      recallPrompt: "What operations drive your collection choices?", recallAnswer: "Append and indexed access, membership and ordered ranges have different needs. Balance extra indices against query rates.",
    };
    case "internals-rubric": return {
      title: "Self-assess · Explain a documented trade-off", mode: "rubric", prompt: "Check the points your explanation covered.",
      followUps: ["Separated API guarantees and OpenJDK details.", "Counted search, traversal and mutation separately.", "Proposed a workload measurement without inventing results."],
      options: ["Explained the full trade-off", "Explained the main operations", "Need another attempt"],
      explanation: "Record your own assessment and revisit gaps after a delay.",
      recallPrompt: "How do you compare choices without guessing a speedup?", recallAnswer: "Specify operations and bounds, then measure warmed-up workloads for latency, allocation and GC.",
    };
  }
}
