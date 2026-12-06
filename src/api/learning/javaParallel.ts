import type { Exercise } from "./javaCollections.js";
import { javaSplitHarness, splitAndCombine, splitPlans, type SplitTree, type SplitWidth } from "./orderedPartitions.js";

export const javaParallel = {
  id: "java-parallel",
  version: 1,
  title: "Parallel Execution and Safe Reductions",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a stream pipeline and a reduction. The Streams lab introduces terminals, encounter order and empty results.",
  objectives: [
    "Explain how splitting, work-stealing and merging differ from the logical result contract.",
    "Predict when identity, associativity or accumulator/combiner compatibility changes a split result.",
    "Choose a safe reduction and justify sequential or parallel execution from workload evidence.",
  ],
  sources: [
    ["Java SE 21 Stream · Three-argument reduce and ordering", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"],
    ["Java SE 21 stream package · Parallelism, non-interference and state", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html"],
    ["Java SE 21 Spliterator · Partitioning and order", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Spliterator.html"],
    ["Java SE 21 ForkJoinPool · Work-stealing and common pool", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html"],
    ["Java SE 21 RecursiveTask · Fork and join", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/RecursiveTask.html"],
    ["OpenJDK 21 stream AbstractTask · Task splitting", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/stream/AbstractTask.java"],
  ],
  stages: [
    {
      title: "Split the work, keep the result contract",
      intro: "Sequential streams build a single traversal. A parallel stream permits the implementation to split the source and combine partial work. A Spliterator describes traversal and may split into subranges. ForkJoinPool runs fork/join tasks with work-stealing, where workers may take available tasks from others.",
      example: "A reporting job can compute independent subtotal ranges and combine them. OpenJDK 21 stream tasks use fork/join splitting, but the Stream API does not promise a thread assignment, an exact partition size or a particular scheduling order.",
      tradeoff: "ForkJoinPool.commonPool is shared. Blocking work can occupy workers and affect unrelated tasks. A parallel stream does not give you an executor parameter. Use an explicit executor or a suitable asynchronous design when a workload needs controlled concurrency or isolation.",
    },
    {
      title: "Check the three reduction rules",
      intro: "Associativity permits regrouping while keeping the operands in order. Identity means adding a neutral starting value changes nothing. In a three-argument reduce, the combiner must agree with the accumulator: combine(u, accumulate(identity, item)) must equal accumulate(u, item).",
      example: "Adding cents with zero and addition respects those rules for the small exact integer examples. Subtracting is not associative. Starting every partial sum at ten adds the offset more than once. Accumulating with addition but combining with XOR satisfies two different contracts and can change the answer.",
      tradeoff: "Test empty and singleton input, duplicates, more than one partition width, and different merge trees. One matching test does not validate a broken rule. The playground uses fixed contiguous partitions to make a counterexample visible. It does not simulate a Java runtime schedule.",
    },
    {
      title: "Preserve order and avoid shared writes",
      intro: "An associative operation can still be order-sensitive. String concatenation changes when you swap inputs. An ordered stream can preserve encounter order even if workers run out of order. forEachOrdered respects encounter order when present. Do not expect ordinary parallel forEach to do so.",
      example: "Two workers reading the same shared total can both see zero and then overwrite each other's update. A controlled replay shows that one possible interleaving loses a write. Use independent partial reductions rather than writing a shared list or counter in a stream lambda.",
      tradeoff: "Non-interference means behavioral functions should not change the non-concurrent source during traversal. Keep reduction functions stateless. A synchronized write can protect one operation but does not make a whole read-compute-write sequence atomic.",
    },
    {
      title: "Decide whether to parallelize",
      intro: "Consider parallel execution for sufficiently independent, CPU-bound work where splitting and merging are tractable. Start sequential for small work, expensive ordering constraints, cheap per-item processing, blocking I/O, or a task that needs straightforward early-exit logic.",
      example: "An in-memory calculation can compare identical sequential and parallel results on representative batches. A backend request dispatching remote calls needs explicit timeout, backpressure and concurrency policy rather than a parallel-stream toggle.",
      tradeoff: "Measure with representative input, hardware, warmup and concurrency. Splitting, merging, synchronization, order, contention and memory allocation can outweigh the work saved. There is no universal speedup.",
    },
  ],
  summary: [
    "Use a neutral identity, associative combination and an accumulator that agrees with the combiner.",
    "Keep left-to-right order when the result depends on it. Regrouping does not imply reordering.",
    "Test several valid split shapes without asserting any worker schedule.",
    "Prefer independent partial state and choose parallel execution from measurements and workload constraints.",
  ],
} as const;

export const reductionInputs = {
  duplicates: { label: "Duplicate values", values: [4, 2, 4, 3] },
  signed: { label: "Signed values", values: [-2, 0, 5, -2, 6] },
  singleton: { label: "One value", values: [7] },
  empty: { label: "Empty input", values: [] },
} as const;
export const reductionRules = {
  sum: { label: "Zero and addition", identity: 0, accumulator: "Integer::sum", combiner: "Integer::sum" },
  subtract: { label: "Zero and subtraction", identity: 0, accumulator: "(a, b) -> a - b", combiner: "(a, b) -> a - b" },
  offset: { label: "Start each sum at ten", identity: 10, accumulator: "Integer::sum", combiner: "Integer::sum" },
  incompatible: { label: "Accumulate by addition, combine by XOR", identity: 0, accumulator: "Integer::sum", combiner: "(a, b) -> a ^ b" },
} as const;
type Dataset = keyof typeof reductionInputs;
type Rule = keyof typeof reductionRules;
export const reductionAnswers = ["The two totals match for this case", "The two totals differ for this case"] as const;
const plus = (left: number, right: number) => left + right;
const minus = (left: number, right: number) => left - right;
const xor = (left: number, right: number) => left ^ right;

export function reductionExperiment(dataset: Dataset, rule: Rule, width: SplitWidth, tree: SplitTree) {
  const data = reductionInputs[dataset].values;
  const definition = reductionRules[rule];
  const accumulate = rule === "subtract" ? minus : plus;
  const combine = rule === "subtract" ? minus : rule === "incompatible" ? xor : plus;
  const fold = (rows: readonly number[]) => rows.reduce(accumulate, definition.identity);
  const whole = fold(data);
  const { chunks, partials, result, merges } = splitAndCombine(data, width, tree, fold, combine);
  const snippet = `int identity = ${definition.identity};
BinaryOperator<Integer> accumulate = ${definition.accumulator};
BinaryOperator<Integer> combine = ${definition.combiner};
// Apply accumulate to each selected chunk; then merge partials.`;
  return { chunks, partials, whole, result, merges, snippet, answer: reductionAnswers[whole === result ? 0 : 1],
    output: "whole=" + whole + "\nsplit=" + result };
}

export const reductionCases = (Object.keys(reductionInputs) as Dataset[]).flatMap((dataset) =>
  (Object.keys(reductionRules) as Rule[]).flatMap((rule) =>
    splitPlans.map(({ width, tree }) => ({ dataset, rule, width, tree }))));

function reductionInvocation(dataset: Dataset, rule: Rule, width: SplitWidth, tree: SplitTree) {
  const entry = reductionRules[rule];
  return `show(List.of(${reductionInputs[dataset].values.join(", ")}), ${width}, "${tree}", ${entry.identity}, ${entry.accumulator}, ${entry.combiner});`;
}
function reductionProgram(className: string, invocations: readonly string[]) {
  return `import java.util.*;
import java.util.function.*;

class ${className} {
    public static void main(String[] args) {
        ${invocations.join("\n        ")}
    }

    static void show(List<Integer> input, int width, String tree, int identity,
            BinaryOperator<Integer> accumulate, BinaryOperator<Integer> combine) {
        Function<List<Integer>, Integer> fold = rows -> {
            int value = identity;
            for (int item : rows) value = accumulate.apply(value, item);
            return value;
        };
        System.out.println("whole=" + fold.apply(input));
        System.out.println("split=" + planned(input, width, tree, fold, combine));
    }

${javaSplitHarness}
}
`;
}
const variants = [
  { dataset: "duplicates", rule: "subtract", width: 2, tree: "left" },
  { dataset: "singleton", rule: "offset", width: 1, tree: "left" },
  { dataset: "signed", rule: "incompatible", width: 2, tree: "balanced" },
] as const;
const seeded = variants.map(({ dataset, rule, width, tree }, seed) => {
  const className = "ReductionVariant" + seed;
  return { className, source: reductionProgram(className, [reductionInvocation(dataset, rule, width, tree)]),
    output: reductionExperiment(dataset, rule, width, tree).output };
});
export const reductionMatrixExample = {
  className: "VerifyReductionPlans",
  source: reductionProgram("VerifyReductionPlans", reductionCases.map(({ dataset, rule, width, tree }) => reductionInvocation(dataset, rule, width, tree))),
  output: reductionCases.map(({ dataset, rule, width, tree }) => reductionExperiment(dataset, rule, width, tree).output).join("\n"),
};

const forkSource = `import java.util.concurrent.ForkJoinPool;
import java.util.concurrent.RecursiveTask;
import java.util.stream.IntStream;

class ForkReport {
    static final class Sum extends RecursiveTask<Integer> {
        private final int start, end;
        Sum(int start, int end) { this.start = start; this.end = end; }
        @Override protected Integer compute() {
            if (end - start <= 2) return IntStream.range(start, end).sum();
            int middle = (start + end) / 2;
            var left = new Sum(start, middle);
            left.fork();
            int right = new Sum(middle, end).compute();
            return left.join() + right;
        }
    }
    public static void main(String[] args) {
        try (var pool = new ForkJoinPool(2)) {
            System.out.println(pool.invoke(new Sum(1, 6)));
        }
        System.out.println(IntStream.range(1, 6).parallel().sum());
    }
}
`;
const raceSource = `import java.util.concurrent.atomic.AtomicInteger;

class ReplayLostUpdate {
    public static void main(String[] args) {
        var total = new AtomicInteger();
        // Replay a possible interleaving serially, independent of scheduler timing.
        int workerARead = total.get();
        int workerBRead = total.get();
        total.set(workerARead + 4);
        total.set(workerBRead + 7);
        System.out.println("replayed=" + total.get());
        System.out.println("complete=" + (4 + 7));
    }
}
`;
const orderSource = `import java.util.List;

class OrderedAndUnordered {
    public static void main(String[] args) {
        var events = List.of("queue", "retry", "queue");
        System.out.println(events.parallelStream().reduce("", String::concat));
        var result = events.parallelStream().unordered().toList();
        // Sort only for verification; this does not assert the iterator's order.
        System.out.println(String.join(",", result.stream().sorted().toList()));
    }
}
`;
const contractSource = `class CheckReductionContracts {
    public static void main(String[] args) {
        int a = 9, b = 4, c = 2;
        System.out.println((a - b) - c);
        System.out.println(a - (b - c));
        int partial = 4, item = 4;
        System.out.println((partial ^ (0 + item)) == (partial + item));
    }
}
`;
export const parallelExamples = [
  { className: "ForkReport", source: forkSource, output: "15\n15" },
  { className: "ReplayLostUpdate", source: raceSource, output: "replayed=7\ncomplete=11" },
  { className: "OrderedAndUnordered", source: orderSource, output: "queueretryqueue\nqueue,queue,retry" },
  { className: "CheckReductionContracts", source: contractSource, output: "3\n7\nfalse" },
  ...seeded,
];

export const parallelExerciseIds = ["parallel-contract", "reduction-variant", "compatibility-bug", "interleaving", "encounter-order", "pool-choice", "parallel-interview", "parallel-rubric"] as const;
export function parallelExercise(id: typeof parallelExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "parallel-contract": return {
      title: "Concept · Move an initial fee outside the fold", mode: "choice",
      prompt: "A report should add a fixed fee of 10 once to a stream's total. Where should you apply the fee if the subtotal reduction might split?",
      options: ["Sum with identity 0, then add 10 once", "Start each partition at 10", "Add 10 inside every combiner call"],
      expected: "Sum with identity 0, then add 10 once",
      explanation: "Zero is neutral for addition. Applying the fee outside the reduction prevents the count of partitions from changing the result.",
      recallPrompt: "Where does a one-time business fee belong in a reduction?",
      recallAnswer: "Calculate the subtotal with a neutral identity, then apply the fee once to the completed result.",
    };
    case "reduction-variant": return {
      title: "Seeded prediction · Whole input versus ordered splits", mode: "output",
      prompt: "Predict the whole and split output lines for this fixed merge plan, with the printed labels.",
      source: seeded[seed].source, expected: seeded[seed].output,
      explanation: ["Each subtraction fold starts from zero, and subtracting a negative partial changes the result.",
        "A singleton gives only one non-empty partition, so the incorrect starting value can appear to work in that case.",
        "The accumulation and combination rules disagree. Splitting keeps duplicates and input order, but the XOR combiner changes the result."][seed],
      recallPrompt: "Why is one matching input insufficient to show a reduction is valid?",
      recallAnswer: "A matching input can hide a non-neutral identity, non-associative operation or incompatible combiner. Test multiple values, partitions and merge trees.",
    };
    case "compatibility-bug": return {
      title: "Debug · The accumulator adds, the combiner does not", mode: "choice",
      prompt: "The accumulator adds each item to a subtotal, but the combiner XORs subtotals. Both operations are associative with identity zero. Which extra rule exposes the bug?",
      options: ["Combining a subtotal with one accumulated item must match accumulating the item directly", "The accumulator and combiner must both be commutative", "All partition sizes must be equal"],
      expected: "Combining a subtotal with one accumulated item must match accumulating the item directly",
      explanation: "Two associative operations can still be incompatible. Inputs with overlapping bits expose the difference, such as subtotal 4 and item 4: XOR gives 0, addition gives 8.",
      recallPrompt: "What equation checks that a combiner is compatible with its accumulator?",
      recallAnswer: "For any subtotal and item, combining the subtotal with that item accumulated from identity must match directly accumulating it into the subtotal.",
    };
    case "interleaving": return {
      title: "Predict · Replay a lost update", mode: "output",
      prompt: "Predict both printed lines. This program replays one selected interleaving using sequential statements.",
      source: raceSource, expected: "replayed=7\ncomplete=11",
      explanation: "Both reads see zero. The second stored value overwrites the first. This is a controlled example of a possible lost update, not a prediction about a real thread schedule.",
      recallPrompt: "Why do atomic reads and atomic writes alone not make a shared increment safe?",
      recallAnswer: "Each operation can be atomic while the whole read-compute-write spans multiple operations. Two workers can compute from the same stale value.",
    };
    case "encounter-order": return {
      title: "Predict · Ordered reduction and normalized membership", mode: "output",
      prompt: "Predict the printed concatenation and the sorted membership report. The second line sorts only for comparison.",
      source: orderSource, expected: "queueretryqueue\nqueue,queue,retry",
      explanation: "The ordered concatenation preserves encounter order. The unordered branch uses a sorted normalization to verify duplicates and membership without assuming encounter order.",
      recallPrompt: "Can an associative operation still require the original order?",
      recallAnswer: "Yes. Concatenation is associative but not commutative. Regrouping is valid without swapping operands.",
    };
    case "pool-choice": return {
      title: "Scenario · A request fan-out has timeouts", mode: "choice",
      prompt: "A backend response depends on remote calls with individual timeouts and a service-wide concurrency limit. Which design gives those constraints an explicit home?",
      options: ["Use explicit asynchronous scheduling or an executor with bounded concurrency", "Use parallelStream and assume a dedicated executor per request", "Rely on fork/join worker names to enforce timeouts"],
      expected: "Use explicit asynchronous scheduling or an executor with bounded concurrency",
      explanation: "The work is blocking and has operational constraints. The fork/join example instead splits a small CPU calculation without relying on worker order.",
      solutionSource: forkSource,
      recallPrompt: "What makes blocking request fan-out a poor default fit for a shared parallel stream?",
      recallAnswer: "The caller needs explicit isolation, timeouts and concurrency limits. Blocked workers can consume shared capacity.",
    };
    case "parallel-interview": return {
      title: "Interview · Parallelize a reporting job safely", mode: "response",
      prompt: "A service reports a total and an ordered row summary. Explain the reduction rules and what you would verify before trying parallel execution.",
      followUps: [
        "A defect appears only when a partition starts with a nonzero seed. How would you construct a small counterexample?",
        "How do you preserve a row order when worker execution can be interleaved?",
        "Where would you measure split and merge costs and how would you avoid interfering with other request work?",
      ],
    };
    case "parallel-rubric": return {
      title: "Self-assess · Reduction design", mode: "rubric",
      prompt: "Compare your design with the rubric.",
      followUps: ["Named the identity, associativity and compatibility checks.",
        "Separated encounter order from thread scheduling and avoided shared mutation.",
        "Defined representative correctness and performance checks before proposing parallel execution."],
      options: ["Explained the contracts and validation", "Explained the main split and merge rules", "Need another attempt"],
      recallPrompt: "What three edge inputs and execution properties would you check for a new parallel reduction?",
      recallAnswer: "Check empty, singleton and duplicate values, different valid splits and combine trees, and any required encounter order without asserting thread scheduling.",
    };
  }
}
