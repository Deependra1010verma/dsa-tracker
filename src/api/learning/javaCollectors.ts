import type { Exercise } from "./javaCollections.js";

export const javaCollectors = {
  id: "java-collectors",
  version: 1,
  title: "Aggregating with Collectors",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Know the difference between a stream source, intermediate operation and terminal. Read a method reference and a Map entry.",
  objectives: [
    "Choose a result container with documented order, mutability and null behavior.",
    "Build a deterministic report with grouping, partitioning and downstream aggregation.",
    "Choose an explicit duplicate-key policy and explain the collector's parallel reduction requirements.",
  ],
  sources: [
    ["Java SE 21 Collector · Contract and characteristics", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.html"],
    ["Java SE 21 Collectors · Factory methods and downstream reduction", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html"],
    ["Java SE 21 Stream · toList and collect", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"],
    ["Java SE 21 IntSummaryStatistics · Empty values and overflow", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/IntSummaryStatistics.html"],
    ["Java SE 21 Map.merge · Duplicate-value policy", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#merge(K,V,java.util.function.BiFunction)"],
    ["OpenJDK 21 Collectors · Implementations of built-in collectors", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/stream/Collectors.java"],
  ],
  stages: [
    {
      title: "Choose a result container",
      intro: "collect performs mutable reduction: it builds a result such as a list, map or summary by updating accumulation state. A Collector specifies a supplier, accumulator, combiner, finisher and characteristics. In a sequential traversal the accumulator processes elements. A parallel traversal can combine multiple partial results.",
      example: "Stream.toList returns an unmodifiable list in encounter order when one exists. Collectors.toList collects in encounter order without promising a particular implementation or mutability. If a caller needs a mutable ArrayList, use toCollection(ArrayList::new).",
      tradeoff: "toSet removes duplicates but does not guarantee a set type, mutability or encounter order. Use toCollection(LinkedHashSet::new) when encounter order is required from an ordered stream. toUnmodifiableList and toUnmodifiableMap reject null inputs or mapped nulls as documented.",
    },
    {
      title: "Group and summarize a report",
      intro: "groupingBy classifies each row by a key. A downstream collector summarizes the rows in each group. counting counts rows, summingInt adds a mapped integer, averagingInt computes the mean, and summarizingInt collects count, sum, minimum, maximum and average.",
      example: "An accounting report can count transactions by region, total amounts by team, or collect IDs within each group using mapping(..., joining(...)). Supply TreeMap::new when your printed group order must be sorted.",
      tradeoff: "An empty input has no grouping keys. A standalone averagingInt reduction returns zero on empty input. Empty summarizingInt statistics use zero count, sum and average and sentinel minimum/maximum values. Check the count before reporting extrema. For financial data, choose units and numeric types deliberately.",
    },
    {
      title: "Handle partitions, duplicates and levels",
      intro: "partitioningBy divides rows by a predicate and supplies both Boolean keys even when one or both partitions are empty. For multi-level grouping, use a second groupingBy as the downstream collector, such as region then team.",
      example: "A transaction index keyed by ID can use toMap, but the two-argument form rejects duplicate keys. For an amount report, provide a merge function such as Integer::sum if repeated IDs represent values that should be added. For an idempotency index, verify the business rule before merging.",
      tradeoff: "Avoid depending on the iteration order of the default map collector. Choose an explicit map supplier, or render sorted keys separately. Decide what to do with a missing grouping key before collecting, for example by filtering or mapping it to an explicit reporting category.",
    },
    {
      title: "Reduce safely in parallel",
      intro: "A collector needs a neutral empty accumulation and a combiner that gives an equivalent result when inputs are split and merged. UNORDERED says the result need not preserve encounter order. CONCURRENT allows simultaneous accumulation into the same result container. IDENTITY_FINISH means the finisher can be treated as the identity.",
      example: "Summing integer amounts can combine independent subtotals. For a custom collector, compare the result of collecting all rows with several split-and-combine plans. Use built-in collectors when they express the same policy clearly.",
      tradeoff: "A concurrent reduction can share one container when the collector is concurrent and the stream is unordered or the collector is unordered. Ordinary parallel collection can instead use local containers and merge. Neither implies a speedup. For complex early exits or per-row reconciliation with exceptions, a loop may be easier to audit.",
    },
  ],
  summary: [
    "Choose a result container for its contract and state the required order explicitly.",
    "Choose a classifier, then choose the downstream reduction for each group.",
    "Specify duplicate and null policies. Separate an empty report from a group with a zero total.",
    "Keep accumulation and combination equivalent before considering parallel execution.",
  ],
} as const;

export const reportDatasets = {
  payments: { label: "Payments with repeated IDs", rows: [
    { id: "T1", team: "Core", region: "APAC", cents: 120 },
    { id: "T2", team: "Ops", region: "EU", cents: 60 },
    { id: "T1", team: "Core", region: "APAC", cents: 80 },
    { id: "T3", team: "Ops", region: "EU", cents: 90 },
  ] },
  refunds: { label: "Refunds and an unassigned team", rows: [
    { id: "R1", team: null, region: "APAC", cents: -40 },
    { id: "R2", team: "Core", region: "EU", cents: 100 },
    { id: "R3", team: "Core", region: "APAC", cents: -20 },
  ] },
  empty: { label: "Empty report", rows: [] },
} as const;
export const reportGroupKeys = { region: "Region", team: "Team (missing → Unassigned)" } as const;
export const reportOperations = { count: "Count rows", sum: "Sum cents", average: "Average cents", summary: "Summarize cents", join: "Join transaction IDs" } as const;
type Dataset = keyof typeof reportDatasets;
type GroupKey = keyof typeof reportGroupKeys;
type Operation = keyof typeof reportOperations;
type Transaction = typeof reportDatasets[Dataset]["rows"][number];
const downstreamOptions = {
  count: "counting()",
  sum: "summingInt(Tx::cents)",
  average: "averagingInt(Tx::cents)",
  summary: "summarizingInt(Tx::cents)",
  join: 'mapping(Tx::id, joining(", "))',
} as const;
const emptyReport = "(no groups)";
function decimals(value: number) { return Number.isInteger(value) ? value.toFixed(1) : String(value); }

function reportRows(rows: readonly Transaction[], key: GroupKey, operation: Operation) {
  const groups = new Map<string, Transaction[]>();
  for (const row of rows) {
    const label = row[key] ?? "Unassigned";
    const group = groups.get(label) ?? [];
    group.push(row);
    groups.set(label, group);
  }
  return [...groups.keys()].sort().map((label) => {
    const group = groups.get(label)!;
    if (operation === "join") return label + "=" + group.map((row) => row.id).join(", ");
    const amounts = group.map((row) => row.cents);
    const sum = amounts.reduce((total, amount) => total + amount, 0);
    const average = decimals(sum / amounts.length);
    const summary = "n=" + group.length + ", sum=" + sum + ", min=" + Math.min(...amounts) + ", max=" + Math.max(...amounts) + ", avg=" + average;
    const byOperation = { count: group.length, sum, average, summary };
    return label + "=" + byOperation[operation];
  });
}

export function reportExperiment(dataset: Dataset, key: GroupKey, operation: Operation, className = "TraceReport") {
  const rows = reportDatasets[dataset].rows;
  const result = reportRows(rows, key, operation);
  const output = result.join(" | ") || emptyReport;
  const options = [...new Set([
    reportRows(rows, key, operation === "count" ? "sum" : "count").join(" | ") || emptyReport,
    output, reportRows(rows, key === "team" ? "region" : "team", operation).join(" | ") || emptyReport,
    emptyReport, reportRows(reportDatasets.payments.rows, key, operation).join(" | "),
    reportRows(reportDatasets.refunds.rows, key, operation).join(" | "),
  ])];
  const classifier = key === "team" ? 'tx -> Objects.toString(tx.team(), "Unassigned")' : "Tx::region";
  const snippet = `var report = rows.stream().collect(groupingBy(
    ${classifier}, TreeMap::new, ${downstreamOptions[operation]}));`;
  const source = `import java.util.*;
import static java.util.stream.Collectors.*;

class ${className} {
    record Tx(String id, String team, String region, int cents) {}

    public static void main(String[] args) {
        List<Tx> rows = List.of(${rows.map((row) =>
          `new Tx(${JSON.stringify(row.id)}, ${JSON.stringify(row.team)}, ${JSON.stringify(row.region)}, ${row.cents})`).join(", ")});
        ${snippet.split("\n").join("\n        ")}
        var lines = new ArrayList<String>();
        report.forEach((label, value) -> {
            ${operation === "summary"
              ? 'lines.add(label + "=n=" + value.getCount() + ", sum=" + value.getSum() + ", min=" + value.getMin() + ", max=" + value.getMax() + ", avg=" + value.getAverage());'
              : 'lines.add(label + "=" + value);'}
        });
        System.out.println(lines.isEmpty() ? "(no groups)" : String.join(" | ", lines));
    }
}
`;
  return { className, snippet, source, output, options, result };
}
export const reportPlaygroundExamples = (Object.keys(reportDatasets) as Dataset[]).flatMap((dataset) =>
  (Object.keys(reportGroupKeys) as GroupKey[]).flatMap((key) =>
    (Object.keys(reportOperations) as Operation[]).map((operation) =>
      reportExperiment(dataset, key, operation, "Report_" + dataset + "_" + key + "_" + operation))));

const duplicatesSource = `import java.util.*;
import static java.util.stream.Collectors.*;

class DuplicateLedger {
    record Tx(String id, int cents) {}

    public static void main(String[] args) {
        var rows = List.of(new Tx("T1", 40), new Tx("T1", 20), new Tx("T2", 5));
        try {
            rows.stream().collect(toMap(Tx::id, Tx::cents));
        } catch (IllegalStateException expected) {
            System.out.println("duplicate rejected");
        }
        var totals = rows.stream().collect(toMap(Tx::id, Tx::cents, Integer::sum, TreeMap::new));
        totals.forEach((id, amount) -> System.out.println(id + "=" + amount));
    }
}
`;
const containerSource = `import java.util.*;
import java.util.stream.Stream;
import static java.util.stream.Collectors.*;

class ContainerContracts {
    public static void main(String[] args) {
        var result = Stream.of("api", "mail").toList();
        try {
            result.add("cache");
        } catch (UnsupportedOperationException expected) {
            System.out.println("stream list rejects add");
        }
        var collected = Stream.of("api", "mail").collect(toList());
        var names = Stream.of("api", "mail", "api").collect(toSet());
        var mutable = Stream.of("api", "mail").collect(toCollection(ArrayList::new));
        mutable.add("cache");
        System.out.println(String.join(", ", collected));
        System.out.println(names.size());
        System.out.println(String.join(", ", mutable));
    }
}
`;
const nullSource = `import java.util.stream.Stream;
import static java.util.stream.Collectors.*;

class CollectorNullPolicies {
    record Entry(String key, String value) {}
    public static void main(String[] args) {
        try {
            Stream.of("api", null).collect(toUnmodifiableList());
        } catch (NullPointerException expected) {
            System.out.println("null list element rejected");
        }
        try {
            Stream.of(new Entry(null, "prod")).collect(toUnmodifiableMap(Entry::key, Entry::value));
        } catch (NullPointerException expected) {
            System.out.println("null map key rejected");
        }
        try {
            Stream.of(new Entry("api", null)).collect(toUnmodifiableMap(Entry::key, Entry::value));
        } catch (NullPointerException expected) {
            System.out.println("null map value rejected");
        }
    }
}
`;
const nestedSource = `import java.util.*;
import java.util.stream.IntStream;
import static java.util.stream.Collectors.*;

class RegionRollup {
    record Tx(String region, String team, int cents) {}
    public static void main(String[] args) {
        var rows = List.of(new Tx("EU", "Ops", 40), new Tx("APAC", "Core", 10),
            new Tx("EU", "Ops", -10), new Tx("EU", "Core", 20));
        var nested = rows.stream().collect(groupingBy(Tx::region, TreeMap::new,
            groupingBy(Tx::team, TreeMap::new, summingInt(Tx::cents))));
        nested.forEach((region, group) ->
            group.forEach((team, cents) -> System.out.println(region + "/" + team + "=" + cents)));
        var empty = List.<Tx>of().stream().collect(partitioningBy(tx -> tx.cents() < 0, counting()));
        System.out.println("non-refunds=" + empty.get(false) + ", refunds=" + empty.get(true));
        System.out.println(rows.stream().collect(summingInt(Tx::cents)));
        System.out.println(rows.parallelStream().collect(summingInt(Tx::cents)));
        var stats = IntStream.empty().summaryStatistics();
        System.out.println("empty count=" + stats.getCount() + ", empty avg=" + stats.getAverage());
    }
}
`;
const variants = [
  reportExperiment("payments", "region", "sum", "AggregationVariant0"),
  reportExperiment("refunds", "team", "count", "AggregationVariant1"),
  reportExperiment("empty", "region", "join", "AggregationVariant2"),
] as const;
export const collectorExamples = [
  { className: "DuplicateLedger", source: duplicatesSource, output: "duplicate rejected\nT1=60\nT2=5" },
  { className: "ContainerContracts", source: containerSource, output: "stream list rejects add\napi, mail\n2\napi, mail, cache" },
  { className: "CollectorNullPolicies", source: nullSource, output: "null list element rejected\nnull map key rejected\nnull map value rejected" },
  { className: "RegionRollup", source: nestedSource, output: "APAC/Core=10\nEU/Core=20\nEU/Ops=30\nnon-refunds=0, refunds=0\n60\n60\nempty count=0, empty avg=0.0" },
  ...variants,
];
export const collectorExerciseIds = ["container-contract", "aggregation-variant", "duplicate-map", "empty-partitions", "collector-null", "collector-choice", "collector-interview", "collector-rubric"] as const;
export function collectorExercise(id: typeof collectorExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "container-contract": return {
      title: "Contract · A list the caller can append to", mode: "choice",
      prompt: "The result must support later add calls. Which API establishes that requirement in its public contract?",
      options: ["collect(toCollection(ArrayList::new))", "Stream.toList()", "collect(Collectors.toList())"],
      expected: "collect(toCollection(ArrayList::new))",
      explanation: "Stream.toList returns an unmodifiable list. Collectors.toList does not guarantee mutability. Supplying ArrayList selects the needed implementation.",
      solutionSource: containerSource,
      recallPrompt: "How would you require a mutable list from a stream collector?",
      recallAnswer: "Choose the container explicitly with toCollection(ArrayList::new). Do not infer mutability from Collectors.toList.",
    };
    case "aggregation-variant": {
      const example = variants[seed];
      return {
        title: "Seeded prediction · Transaction report", mode: "output",
        prompt: "Predict the single printed line, using the separator and labels in the program.",
        source: example.source, expected: example.output,
        explanation: ["Amounts are summed within region; the repeated ID is still a transaction row and contributes to its region.",
          "There are two Core rows. The missing team is given an explicit Unassigned label.",
          "groupingBy cannot create a group without any source rows. The formatter prints the no-groups label."][seed],
        recallPrompt: "What defines the shape and order of a groupingBy report with a downstream collector?",
        recallAnswer: "The classifier defines group membership, the downstream defines each group's result, and an explicit sorted map or formatting step defines output key order.",
      };
    }
    case "duplicate-map": return {
      title: "Debug · Duplicate IDs break a map report", mode: "output",
      prompt: "Predict the three lines. The domain rule adds together amounts for repeated IDs.",
      source: duplicatesSource, expected: "duplicate rejected\nT1=60\nT2=5",
      explanation: "The first toMap call has no merge policy and rejects the duplicate. The second adds both T1 amounts and reports keys in TreeMap order.",
      recallPrompt: "When a toMap key repeats, what happens with and without an explicit merge policy?",
      recallAnswer: "The two-argument collector rejects a duplicate. With a merge function, the function combines the existing and incoming values for that key.",
    };
    case "empty-partitions": return {
      title: "Concept · Empty grouping versus empty partitioning", mode: "choice",
      prompt: "You call partitioningBy(predicate, counting()) on an empty stream. Which result is guaranteed?",
      options: ["Both Boolean keys exist and both counts are zero", "The map has no keys", "Only the false key exists"],
      expected: "Both Boolean keys exist and both counts are zero",
      explanation: "Partitioning constructs both partitions. The downstream count for either empty partition is zero. The worked example also shows region-to-team grouping.",
      solutionSource: nestedSource,
      recallPrompt: "How does empty partitioningBy differ from empty groupingBy?",
      recallAnswer: "Partitioning always supplies true and false. Grouping has no group when no element supplies a key.",
    };
    case "collector-null": return {
      title: "Predict · Nulls at the report boundary", mode: "output",
      prompt: "Predict the three printed lines.",
      source: nullSource, expected: "null list element rejected\nnull map key rejected\nnull map value rejected",
      explanation: "The unmodifiable list rejects null elements. The unmodifiable map collector rejects mapped null keys and mapped null values.",
      recallPrompt: "What should a report do before collecting nullable elements into an unmodifiable container with a null restriction?",
      recallAnswer: "State an explicit null policy and filter, map to a permitted value, or reject the source data before collecting.",
    };
    case "collector-choice": return {
      title: "Scenario · Pick a reporting approach", mode: "choice",
      prompt: "You have validated transaction rows. You need counts by team and nothing else. Which option expresses the grouping rule most directly?",
      options: ["Use groupingBy(Tx::team, counting())", "Use toMap without a merge function for all team values", "Use forEach to mutate a shared map from a parallel stream"],
      expected: "Use groupingBy(Tx::team, counting())",
      explanation: "The classifier selects a team and counting accumulates its rows. For per-row repair and early termination, an explicit loop would be a reasonable choice.",
      recallPrompt: "When might a loop be clearer than a downstream collector for a report?",
      recallAnswer: "Use a loop when reporting depends on complicated per-row control flow, external actions, or early exits that a collector would obscure.",
    };
    case "collector-interview": return {
      title: "Interview · Design a transaction rollup", mode: "response",
      prompt: "Design a report of transaction counts and totals by region and team. Explain empty and null handling, output order and the meaning of repeated IDs.",
      followUps: [
        "What changes if duplicate IDs are retry events rather than distinct amounts?",
        "How do you guarantee stable printed group order without claiming a default map type?",
        "If asked to parallelize, how would you verify equivalence of merging partial results and justify any speed claim?",
      ],
    };
    case "collector-rubric": return {
      title: "Self-assess · Rollup decisions", mode: "rubric",
      prompt: "Compare your rollup design with the rubric.",
      followUps: ["Chose a classifier and a downstream result, with explicit order and null policies.",
        "Distinguished retry deduplication from summing separate amounts.",
        "Explained how partial results combine and assessed parallel costs using representative measurements."],
      options: ["Explained aggregation, order and edge cases", "Explained the main aggregation rules", "Need another attempt"],
      recallPrompt: "Which fixtures help establish a collector report's intended behavior?",
      recallAnswer: "Test empty input, repeated keys with and without a merge policy, null handling, explicit display order, and split-versus-whole results.",
    };
  }
}
