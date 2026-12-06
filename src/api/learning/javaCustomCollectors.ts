import type { Exercise } from "./javaCollections.js";
import { javaSplitHarness, splitAndCombine, splitPlans, type SplitTree, type SplitWidth } from "./orderedPartitions.js";

export const javaCustomCollectors = {
  id: "java-custom-collectors",
  version: 1,
  title: "Custom Collectors and Split-and-Combine Testing",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Understand groupingBy, downstream aggregation, and the basic identity and associativity rules for a split reduction.",
  objectives: [
    "Design a collector with fresh mutable state, complete merging and an immutable finished report.",
    "Validate count, total and ordered record identities across more than one split-and-combine plan.",
    "Choose collector characteristics that match the actual state and finisher contracts.",
  ],
  sources: [
    ["Java SE 21 Collector · Construction, independence and equivalence", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.html"],
    ["Java SE 21 Collector.Characteristics", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.Characteristics.html"],
    ["Java SE 21 Collectors · Downstream composition", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html"],
    ["Java SE 21 Stream.collect · Concurrent collection conditions", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"],
    ["OpenJDK 21 · Built-in collector implementations", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/stream/Collectors.java"],
  ],
  stages: [
    {
      title: "Give every partition its own state",
      intro: "A Collector<T, A, R> consumes values of type T into accumulation state A and finishes as R. The supplier creates fresh empty state. The accumulator records every item. The combiner merges both partial reports. The finisher converts state into the result the caller sees.",
      example: "A settlement report retains the count, total cents and transaction IDs in encounter order. Each task can fill its own mutable buffer. The finisher returns a report with an unmodifiable copy of the recorded IDs.",
      tradeoff: "Prefer a built-in collector or a straightforward loop when it expresses the report cleanly. A custom collector is useful when a single reusable reduction must retain several related pieces of evidence and compose downstream.",
    },
    {
      title: "Compare whole input with split results",
      intro: "A collector's identity law requires combining a partial result with fresh empty state to finish equivalently. Its associativity requirement says accumulating input together or splitting and combining it must finish equivalently. For an ordered result, keep partition order when constructing test trees.",
      example: "A merge that adds count and total but omits right-side IDs can pass numerical assertions. Check the finished record sequence as well. A supplier that starts count at one can agree for one partition but causes extra counts when split.",
      tradeoff: "Use fresh state on each run. Test empty input, singleton, duplicate IDs, signed amounts, unequal chunk sizes, and different parenthesizations. Follow reference identity as well as value equality in tests that check supplier independence.",
    },
    {
      title: "Declare only the characteristics you satisfy",
      intro: "IDENTITY_FINISH says the accumulation object can be treated as the result and a runtime may skip the finisher. UNORDERED says the result does not depend on encounter order. CONCURRENT says multiple threads may update the same container concurrently.",
      example: "This report uses a mutable buffer and produces a different immutable record. It preserves the order of IDs and uses an ordinary ArrayList internally. It declares none of those characteristics. A non-concurrent collector can still run in parallel with thread-confined partial states.",
      tradeoff: "A shared supplier breaks partition isolation even without multiple threads. Do not mark a collector concurrent to request more parallelism. If order matters, do not mark it unordered. Test the flags and observable finished result directly.",
    },
    {
      title: "Compose a verified report downstream",
      intro: "A groupingBy classifier can use your collector downstream, so each group has its own report state. A map supplier can define presentation key order without changing the collector that defines order within each group.",
      example: "Group incoming transactions by region, merge all count, sum and ID fields, and return stable reports for audit. Repeated IDs are distinct rows in this example. If the domain wants retry deduplication, specify that policy before aggregation.",
      tradeoff: "For a custom collector, compare sequential and parallel finished results only after checking the contract with controlled splits. That confirms these inputs, not performance or every possible input. Use a loop when the task needs effects or control flow that would make the collector hard to reason about.",
    },
  ],
  summary: [
    "Supply fresh empty state and test it for both independence and identity.",
    "Merge every field and preserve encounter order when the report requires it.",
    "Finish to the promised type and declare only valid characteristics.",
    "Compare full finished reports across several ordered merge trees before using a collector downstream.",
  ],
} as const;

type Transaction = { id: string; cents: number; region: string };
export const collectorInputs = {
  repeated: { label: "Repeated IDs and a refund", rows: [
    { id: "A", cents: 50, region: "EU" }, { id: "B", cents: 20, region: "APAC" },
    { id: "A", cents: -10, region: "EU" }, { id: "C", cents: 40, region: "EU" },
  ] },
  uneven: { label: "Uneven partitions", rows: [
    { id: "D", cents: 3, region: "APAC" }, { id: "E", cents: -5, region: "EU" },
    { id: "F", cents: 8, region: "EU" }, { id: "E", cents: 0, region: "EU" },
    { id: "G", cents: 9, region: "APAC" },
  ] },
  singleton: { label: "One transaction", rows: [{ id: "S", cents: 7, region: "EU" }] },
  empty: { label: "Empty ledger", rows: [] },
} as const;
export const collectorRules = {
  correct: "Fresh empty state and full merge",
  missing: "Merge totals but drop the right-hand IDs",
  offset: "Start each group with count one",
} as const;
type Dataset = keyof typeof collectorInputs;
type Rule = keyof typeof collectorRules;
type Report = { count: number; cents: number; ids: readonly string[] };
export const lifecycleAnswers = ["The finished reports match", "Only the recorded IDs differ", "The numerical totals differ"] as const;

export const formatReport = (value: Report) => "count=" + value.count + ", cents=" + value.cents + ", ids=" + (value.ids.join(",") || "-");

export function lifecycleExperiment(dataset: Dataset, rule: Rule, width: SplitWidth, tree: SplitTree) {
  const values = collectorInputs[dataset].rows;
  const fold = (rows: readonly Transaction[]): Report => ({
    count: rows.length + Number(rule === "offset"),
    cents: rows.reduce((total, row) => total + row.cents, 0),
    ids: rows.map((row) => row.id),
  });
  const combine = (left: Report, right: Report): Report => ({
    count: left.count + right.count, cents: left.cents + right.cents,
    ids: rule === "missing" ? [...left.ids] : [...left.ids, ...right.ids],
  });
  const whole = fold(values);
  const { chunks, partials, result, merges } = splitAndCombine(values, width, tree, fold, combine);
  const answer = whole.count !== result.count || whole.cents !== result.cents ? lifecycleAnswers[2]
    : formatReport(whole) === formatReport(result) ? lifecycleAnswers[0] : lifecycleAnswers[1];
  const snippet = `var state = new Bag(${rule === "offset" ? "1" : "0"}); // supplier
// Accumulator records each row's count, cents and ID.
left.count += right.count;
left.cents += right.cents;
${rule === "missing" ? "// Right-hand IDs were accidentally omitted." : "left.ids.addAll(right.ids);"}
return new Report(left.count, left.cents, List.copyOf(left.ids));`;
  return {
    chunks, partials, whole, result, merges, answer, snippet, identity: combine(whole, fold([])),
    output: "whole " + formatReport(whole) + "\nsplit " + formatReport(result),
  };
}

export const lifecycleCases = (Object.keys(collectorInputs) as Dataset[]).flatMap((dataset) =>
  (Object.keys(collectorRules) as Rule[]).flatMap((rule) =>
    splitPlans.map(({ width, tree }) => ({ dataset, rule, width, tree }))));

function datasetSource(dataset: Dataset) {
  return "List.of(" + collectorInputs[dataset].rows.map((row) =>
    `new Tx("${row.id}", ${row.cents}, "${row.region}")`).join(", ") + ")";
}
const reportCollector = `    record Tx(String id, int cents, String region) {}
    record Report(int count, int cents, List<String> ids) {}
    static final class Bag {
        int count, cents;
        final List<String> ids = new ArrayList<>();
        Bag(int count) { this.count = count; }
    }

    static Collector<Tx, Bag, Report> report(boolean offset, boolean dropRightIds) {
        return Collector.of(() -> new Bag(offset ? 1 : 0),
            (bag, tx) -> {
                bag.count++;
                bag.cents += tx.cents();
                bag.ids.add(tx.id());
            },
            (left, right) -> {
                left.count += right.count;
                left.cents += right.cents;
                if (!dropRightIds) left.ids.addAll(right.ids);
                return left;
            },
            bag -> new Report(bag.count, bag.cents, List.copyOf(bag.ids)));
    }

    static String format(Report report) {
        return "count=" + report.count() + ", cents=" + report.cents() + ", ids="
            + (report.ids().isEmpty() ? "-" : String.join(",", report.ids()));
    }`;
function lifecycleInvocation(dataset: Dataset, rule: Rule, width: SplitWidth, tree: SplitTree) {
  return `show(${datasetSource(dataset)}, ${width}, "${tree}", ${rule === "offset"}, ${rule === "missing"});`;
}
function lifecycleProgram(className: string, invocations: readonly string[], checkIdentity = false) {
  return `import java.util.*;
import java.util.function.*;
import java.util.stream.Collector;

class ${className} {
    public static void main(String[] args) {
        ${invocations.join("\n        ")}
    }

${reportCollector}

    static void show(List<Tx> rows, int width, String tree, boolean offset, boolean missing) {
        var collector = report(offset, missing);
        Function<List<Tx>, Bag> fold = part -> {
            var bag = collector.supplier().get();
            part.forEach(row -> collector.accumulator().accept(bag, row));
            return bag;
        };
        System.out.println("whole " + format(collector.finisher().apply(fold.apply(rows))));
        var merged = planned(rows, width, tree, fold, collector.combiner());
        System.out.println("split " + format(collector.finisher().apply(merged)));
        ${checkIdentity ? 'System.out.println("with empty " + format(collector.finisher().apply(collector.combiner().apply(fold.apply(rows), fold.apply(List.of())))));' : ""}
    }

${javaSplitHarness}
}
`;
}
const variants = [
  { dataset: "repeated", rule: "correct", width: 2, tree: "right" },
  { dataset: "repeated", rule: "missing", width: 2, tree: "balanced" },
  { dataset: "uneven", rule: "offset", width: 2, tree: "left" },
] as const;
const seeded = variants.map(({ dataset, rule, width, tree }, seed) => {
  const className = "CollectorLifecycleVariant" + seed;
  return { className, source: lifecycleProgram(className, [lifecycleInvocation(dataset, rule, width, tree)]),
    output: lifecycleExperiment(dataset, rule, width, tree).output };
});
export const lifecycleMatrixExample = {
  className: "VerifyCollectorPlans",
  source: lifecycleProgram("VerifyCollectorPlans", lifecycleCases.map(({ dataset, rule, width, tree }) => lifecycleInvocation(dataset, rule, width, tree)), true),
  output: lifecycleCases.map(({ dataset, rule, width, tree }) => {
    const experiment = lifecycleExperiment(dataset, rule, width, tree);
    return experiment.output + "\nwith empty " + formatReport(experiment.identity);
  }).join("\n"),
};

const downstreamSource = `import java.util.*;
import java.util.stream.Collector;
import static java.util.stream.Collectors.groupingBy;

class RegionalCustomReport {
    public static void main(String[] args) {
        List<Tx> rows = ${datasetSource("repeated")};
        var collector = report(false, false);
        var sequential = rows.stream().collect(groupingBy(Tx::region, TreeMap::new, collector));
        var parallel = rows.parallelStream().collect(groupingBy(Tx::region, TreeMap::new, collector));
        sequential.forEach((region, value) -> System.out.println(region + " " + format(value)));
        System.out.println(sequential.equals(parallel));
        System.out.println(format(List.<Tx>of().stream().collect(collector)));
    }

${reportCollector}
}
`;
const sharedSource = `import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

class CheckSupplierIsolation {
    public static void main(String[] args) {
        List<String> shared = new ArrayList<>();
        Supplier<List<String>> broken = () -> shared;
        var left = broken.get();
        var right = broken.get();
        left.add("A");
        System.out.println(left == right);
        System.out.println(String.join(",", right));

        Supplier<List<String>> fixed = ArrayList::new;
        System.out.println(fixed.get() == fixed.get());
    }
}
`;
const identitySource = `import java.util.*;
import java.util.stream.Collector;

class CheckEmptyCollectorIdentity {
    static String addEmpty(Collector<Tx, Bag, Report> collector) {
        Bag partial = collector.supplier().get();
        collector.accumulator().accept(partial, new Tx("A", 5, "EU"));
        Bag empty = collector.supplier().get();
        return format(collector.finisher().apply(collector.combiner().apply(partial, empty)));
    }

    public static void main(String[] args) {
        System.out.println(addEmpty(report(false, false)));
        System.out.println(addEmpty(report(true, false)));
    }

${reportCollector}
}
`;
const flagsSource = `import java.util.*;
import java.util.stream.Collector;

class CheckReportCharacteristics {
    public static void main(String[] args) {
        var collector = report(false, false);
        var characteristics = collector.characteristics();
        System.out.println(characteristics.contains(Collector.Characteristics.IDENTITY_FINISH));
        System.out.println(characteristics.contains(Collector.Characteristics.CONCURRENT));
        System.out.println(characteristics.contains(Collector.Characteristics.UNORDERED));
    }

${reportCollector}
}
`;
export const customCollectorExamples = [
  { className: "RegionalCustomReport", source: downstreamSource,
    output: "APAC count=1, cents=20, ids=B\nEU count=3, cents=80, ids=A,A,C\ntrue\ncount=0, cents=0, ids=-" },
  { className: "CheckSupplierIsolation", source: sharedSource, output: "true\nA\nfalse" },
  { className: "CheckEmptyCollectorIdentity", source: identitySource, output: "count=1, cents=5, ids=A\ncount=3, cents=5, ids=A" },
  { className: "CheckReportCharacteristics", source: flagsSource, output: "false\nfalse\nfalse" },
  ...seeded,
];

export const customCollectorExerciseIds = ["collector-lifecycle", "lifecycle-variant", "missing-records", "shared-supplier", "false-characteristics", "custom-downstream", "custom-interview", "custom-rubric"] as const;
export function customCollectorExercise(id: typeof customCollectorExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "collector-lifecycle": return {
      title: "Predict · Combine with empty state", mode: "output",
      prompt: "Predict both printed lines. The second collector incorrectly starts each state at count one.",
      source: identitySource, expected: "count=1, cents=5, ids=A\ncount=3, cents=5, ids=A",
      explanation: "The correct supplier is neutral. In the second run the one transaction was accumulated on top of a count of one, then a supposed empty state improperly added another one.",
      recallPrompt: "How do you check a custom collector's identity requirement?",
      recallAnswer: "Accumulate a partial result and combine it with fresh supplier state. The finished result must equal finishing the partial without the empty addition.",
    };
    case "lifecycle-variant": return {
      title: "Seeded prediction · Full report after ordered splits", mode: "output",
      prompt: "Predict the whole and split output lines. Include the count, cents and IDs in the format printed by the program.",
      source: seeded[seed].source, expected: seeded[seed].output,
      explanation: ["All fields merge and the duplicate ID is a separate row, so the two reports agree.",
        "The broken combiner adds count and cents but never appends the right-hand ID sequence.",
        "The nonempty supplier adds one to every partition, so splitting changes the count."][seed],
      recallPrompt: "Why should a collector test assert more than the final numerical total?",
      recallAnswer: "A broken combiner can preserve numbers and lose rows, order or other evidence. Compare the entire finished result.",
    };
    case "missing-records": return {
      title: "Debug · Right-hand evidence disappears", mode: "choice",
      prompt: "A combiner adds count and sum, then returns left. Downstream reports unexpectedly omit IDs from some partial reports. Which repair preserves ordered IDs?",
      options: ["Append right.ids to left.ids before returning left", "Remove duplicate IDs with a Set after combining", "Mark the collector CONCURRENT so right-hand IDs appear automatically"],
      expected: "Append right.ids to left.ids before returning left",
      explanation: "Every field the finisher uses must be combined, and appending left then right preserves ordered partition semantics. A characteristic does not implement missing work.",
      recallPrompt: "Why might a total-only smoke test miss a collector combiner defect?",
      recallAnswer: "The combiner can merge numeric fields correctly while losing auxiliary rows or their order.",
    };
    case "shared-supplier": return {
      title: "Debug · Two partitions receive the same buffer", mode: "output",
      prompt: "Predict the three printed lines. The program checks partition isolation serially.",
      source: sharedSource, expected: "true\nA\nfalse",
      explanation: "The captured list is shared across supplier calls. Updating left is visible through right without any threads. The constructor reference makes new independent lists.",
      recallPrompt: "What must two separate supplier calls return for a non-concurrent collector?",
      recallAnswer: "Fresh independent, empty accumulation objects, so each partition can be accumulated without changing the other.",
    };
    case "false-characteristics": return {
      title: "Contract · Pick honest characteristics", mode: "choice",
      prompt: "The buffer has an unsynchronized ArrayList, its ID order matters, and the finisher returns a different immutable Report type. Which characteristics fit?",
      options: ["Declare none of these three characteristics", "Declare IDENTITY_FINISH and CONCURRENT", "Declare UNORDERED because workers can run out of order"],
      expected: "Declare none of these three characteristics",
      explanation: "Thread-confined buffers are safe in the ordinary non-concurrent collector. Ordered IDs and a distinct finisher prevent those other flags.",
      solutionSource: flagsSource,
      recallPrompt: "When would IDENTITY_FINISH be misleading in a custom report?",
      recallAnswer: "When finishing changes the type or content, for example turning a mutable buffer into an immutable report. The runtime may omit an identity finisher.",
    };
    case "custom-downstream": return {
      title: "Scenario · Group settlement reports", mode: "choice",
      prompt: "One immutable count, sum, and ordered ID report is needed per region. Which composition can reuse the tested custom collector?",
      options: ["Use groupingBy with region as the classifier and the report collector downstream",
        "Put all regions in one captured buffer and reuse it as the supplier", "Collect the first element and treat it as the full regional report"],
      expected: "Use groupingBy with region as the classifier and the report collector downstream",
      explanation: "groupingBy supplies distinct accumulation state per group. The verified example compares full sequential and parallel maps and uses an explicit map supplier for the display order.",
      solutionSource: downstreamSource,
      recallPrompt: "What does the classifier decide, and what does the downstream collector decide?",
      recallAnswer: "The classifier selects each row's group. The downstream collector determines the finished report for that group.",
    };
    case "custom-interview": return {
      title: "Interview · Verify a settlement report", mode: "response",
      prompt: "Design a reusable collector for transaction counts, cents and audit IDs. Explain how to test the supplier, merge logic, finisher and characteristics.",
      followUps: [
        "How would you reproduce a missing-record bug if published amounts still match?",
        "What tests distinguish a wrong identity from a wrong merge order?",
        "If a teammate marks the collector CONCURRENT, what must be true before you accept that change?",
      ],
    };
    case "custom-rubric": return {
      title: "Self-assess · Custom collector validation", mode: "rubric",
      prompt: "Compare your design and test strategy with the rubric.",
      followUps: ["Created independent empty state and tested a combined empty partition.",
        "Merged every reported field and compared expected order across distinct split shapes.",
        "Justified collector flags and kept real execution timing out of objective assertions."],
      options: ["Explained the lifecycle and full verification", "Explained the main accumulation rules", "Need another attempt"],
      recallPrompt: "Which cases would you use before publishing a custom collector?",
      recallAnswer: "Use empty input, singleton, duplicate records, signed values, independent state tests, several ordered split-and-merge shapes and full report equality.",
    };
  }
}
