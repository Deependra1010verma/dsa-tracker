import type { Exercise } from "./javaCollections.js";

export const javaStreams = {
  id: "java-streams",
  version: 1,
  title: "Transforming Collections with Streams",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a Java list, a loop and a generic method. The first stage introduces lambdas and method references.",
  objectives: [
    "Read a pipeline from its source through transformations to its terminal result.",
    "Predict encounter order, empty results, short-circuiting and single-use lifecycle effects.",
    "Choose between a pipeline and an ordinary loop based on clarity and control flow.",
  ],
  sources: [
    ["Java SE 21 Stream · Operations, lifecycle and reduction", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"],
    ["Java SE 21 stream package · Execution, ordering and side effects", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html"],
    ["Java SE 21 Optional", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html"],
    ["JLS 21 §9.8 · Functional interfaces", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.8"],
    ["JLS 21 §15.13–15.27 · Method references and lambdas", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13"],
    ["OpenJDK 21 AbstractPipeline · Stage construction and evaluation", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/stream/AbstractPipeline.java"],
  ],
  stages: [
    {
      title: "Describe a traversal",
      intro: "A collection stores elements. A stream describes a traversal from a source, with operations that produce a result. A functional interface has one abstract operation. A Predicate answers yes or no and a Function transforms a value. Java uses the surrounding type to interpret a lambda such as name -> !name.isBlank(). String::strip is a method reference that can stand for name -> name.strip() in a mapping operation.",
      example: "A loop can inspect each service name, skip blanks, normalize the others, and append to a result list. A pipeline can say filter, then map, then toList. Both let you state the rules in order.",
      tradeoff: "Use a pipeline when each step reads as a small transformation. A loop is often clearer for backtracking, complicated branching, checked error handling, or keeping several values of changing state. Choose by readability and measured needs.",
    },
    {
      title: "Follow values through a pipeline",
      intro: "filter keeps matching items. map turns one item into one result. flatMap maps an item to a stream and flattens those streams, so one input can yield many results. distinct uses equality and keeps the first occurrence for an ordered stream. sorted orders the elements, skip drops the first n of an ordered stream, and limit keeps at most n.",
      example: "A service report can split event batches into labels, strip whitespace, discard empty labels, then sort. Paginating after sorting chooses a sorted page. Putting limit before sorting chooses a prefix first and sorts only that prefix.",
      tradeoff: "Intermediate operations are lazy. A terminal operation such as toList, count, or findFirst starts evaluation. The playground's stage-by-stage lists describe values and order for explanation. A runtime can fuse steps, stop early, or elide work. It need not build those intermediate lists.",
    },
    {
      title: "Stop early and handle empty input",
      intro: "findFirst can stop when it finds the first element in an ordered pipeline. anyMatch can stop at the first match. Some upstream stages still need more input. For example, sorting an unsorted finite source generally needs to see its candidates before producing the first sorted result.",
      example: "An empty pipeline yields Optional.empty from findFirst or reduce without an identity, zero from count, and the identity from reduce(identity, operator). Optional lets the caller choose a fallback or handle absence explicitly.",
      tradeoff: "Use an identity that leaves values unchanged and an associative combining operation, such as zero and addition for these integer totals. Subtraction is order-sensitive and unsuitable for parallel reduction. A selected null cannot be wrapped by findFirst into Optional, so handle nullable data explicitly.",
    },
    {
      title: "Keep effects and lifecycle deliberate",
      intro: "Build a fresh stream for a second traversal. Operations consume the stream pipeline, and a runtime can report detected reuse with IllegalStateException. Close resource-backed streams such as Files.lines, typically with try-with-resources.",
      example: "List streams have encounter order, but unordered sources may not. forEach on a parallel stream need not preserve encounter order. forEachOrdered respects encounter order if present. You can ask findFirst for ordered semantics or findAny when matching any element is acceptable.",
      tradeoff: "Keep behavior stateless and avoid modifying a non-concurrent source during traversal. Intermediate side effects such as peek are unreliable for essential work because operations can be elided. Parallel execution is a workload choice. Account for splitting, order constraints and merging, and measure representative work instead of assuming a speedup.",
    },
  ],
  summary: [
    "Name the source, intermediate operations, terminal and order requirement.",
    "Separate the conceptual value trace from work actually demanded by the terminal.",
    "Use Optional to represent an empty result and a neutral identity for reductions with a default.",
    "Use fresh pipelines and avoid source mutation or essential intermediate side effects.",
  ],
} as const;

export const pipelineInputs = {
  services: { label: "Repeated service names", rows: ["BILLING", "api", "#internal", "billing", "Cache"] },
  batches: { label: "Comma-separated event batches", rows: ["mail, api", "api,cache", "#internal", " ,mail"] },
  empty: { label: "Empty input", rows: [] },
} as const;
export const pipelineRecipes = {
  normalize: "Filter, normalize, deduplicate",
  expand: "Flatten batches and sort",
  page: "Sort, skip one, take two",
} as const;
export const pipelineTerminals = { list: "toList", first: "findFirst", count: "count" } as const;
type Input = keyof typeof pipelineInputs;
type Recipe = keyof typeof pipelineRecipes;
type Terminal = keyof typeof pipelineTerminals;
const displayList = (rows: readonly string[]) => "[" + rows.join(", ") + "]";

function terminalOutput(terminal: Terminal, rows: readonly string[]) {
  if (terminal === "first") return rows.length ? "first=" + rows[0] : "empty";
  return terminal === "count" ? String(rows.length) : displayList(rows);
}

export function pipelineExperiment(input: Input, recipe: Recipe, terminal: Terminal, className = "TracePipeline") {
  const sourceRows = pipelineInputs[input].rows;
  let rows: string[] = [...sourceRows];
  const stages: { label: string; rows: readonly string[] }[] = [{ label: "Source", rows }];
  const operations: string[] = [];
  function step(label: string, operation: string, next: string[]) {
    rows = next;
    stages.push({ label, rows });
    operations.push(operation);
  }
  step("Filter out comments", '.filter(label -> !label.startsWith("#"))', rows.filter((label) => !label.startsWith("#")));
  if (recipe === "expand") {
    step("Split batches", '.flatMap(batch -> Arrays.stream(batch.split(",")))', rows.flatMap(splitBatch));
    step("Strip whitespace", ".map(String::strip)", rows.map((label) => label.trim()));
    step("Keep non-blank labels", ".filter(label -> !label.isBlank())", rows.filter((label) => label.trim() !== ""));
  } else {
    step("Normalize case", ".map(label -> label.toLowerCase(Locale.ROOT))", rows.map((label) => label.toLowerCase()));
  }
  if (recipe === "normalize") step("Keep first occurrences", ".distinct()", [...new Set(rows)]);
  else step("Sort by natural String order", ".sorted()", [...rows].sort());
  if (recipe === "page") {
    step("Skip one", ".skip(1)", rows.slice(1));
    step("Take at most two", ".limit(2)", rows.slice(0, 2));
  }
  const output = terminalOutput(terminal, rows);
  const options = [...new Set([
    terminalOutput(terminal, sourceRows), output, terminalOutput(terminal, [...rows].reverse()),
    terminalOutput(terminal, []), terminalOutput(terminal, ["mail"]), terminalOutput(terminal, ["cache", "api"]),
  ])];
  const snippet = `List<String> rows = List.of(${sourceRows.map((label) => JSON.stringify(label)).join(", ")});
var result = rows.stream()
    ${operations.join("\n    ")}
    .${pipelineTerminals[terminal]}();
System.out.println(${terminal === "list" ? '"[" + String.join(", ", result) + "]"'
    : terminal === "first" ? 'result.map(value -> "first=" + value).orElse("empty")' : "result"});`;
  const source = `import java.util.*;

class ${className} {
    public static void main(String[] args) {
        ${snippet.split("\n").join("\n        ")}
    }
}
`;
  return { className, snippet, source, output, options, stages };
}
function splitBatch(batch: string) {
  const parts = batch.split(",");
  // Java split with the default limit discards trailing empty strings after a match.
  if (batch.includes(",")) while (parts.at(-1) === "") parts.pop();
  return parts;
}
export const pipelinePlaygroundExamples = (Object.keys(pipelineInputs) as Input[]).flatMap((input) =>
  (Object.keys(pipelineRecipes) as Recipe[]).flatMap((recipe) =>
    (Object.keys(pipelineTerminals) as Terminal[]).map((terminal) =>
      pipelineExperiment(input, recipe, terminal, "Pipeline_" + input + "_" + recipe + "_" + terminal))));

const shortCircuitSource = `import java.util.*;
import java.util.stream.*;

class DemandProbe {
    public static void main(String[] args) {
        var visits = new ArrayList<Integer>();
        var first = IntStream.of(1, 4, 6, 8)
            .filter(n -> { visits.add(n); return n % 2 == 0; });
        System.out.println(visits);
        System.out.println(first.findFirst().orElseThrow());
        System.out.println(visits);
        long size = Stream.of("a", "b").peek(System.out::println).count();
        System.out.println(size);
    }
}
`;
const reductionSource = `import java.util.stream.IntStream;

class EmptyTotals {
    public static void main(String[] args) {
        System.out.println(IntStream.empty().reduce(0, Integer::sum));
        var optional = IntStream.empty().reduce(Integer::sum);
        System.out.println(optional.isEmpty() ? "empty" : optional.getAsInt());
        System.out.println(IntStream.of(2, 3, 5).reduce(0, Integer::sum));
        System.out.println(IntStream.of(2, 3, 5).parallel().reduce(0, Integer::sum));
    }
}
`;
const lifecycleSource = `import java.util.List;
import java.util.stream.Stream;

class StreamBoundaries {
    public static void main(String[] args) {
        var rows = List.of("api", "mail");
        var stream = rows.stream();
        System.out.println(stream.count());
        try {
            stream.count();
        } catch (IllegalStateException expected) {
            System.out.println("reuse detected");
        }
        System.out.println(rows.stream().count());
        try {
            Stream.<String>of((String) null).findFirst();
        } catch (NullPointerException expected) {
            System.out.println("selected null rejected");
        }
    }
}
`;
const loopSource = `import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

class NormalizeLabels {
    public static void main(String[] args) {
        var source = List.of(" MAIL ", "", "Api", "  ");
        var loop = new ArrayList<String>();
        for (String raw : source) {
            String label = raw.strip();
            if (label.isEmpty()) continue;
            loop.add(label.toLowerCase(Locale.ROOT));
        }
        var pipeline = source.stream()
            .map(String::strip)
            .filter(label -> !label.isEmpty())
            .map(label -> label.toLowerCase(Locale.ROOT))
            .toList();
        System.out.println(String.join(", ", loop));
        System.out.println(String.join(", ", pipeline));
    }
}
`;
const variants = [
  pipelineExperiment("services", "normalize", "list", "PipelineVariant0"),
  pipelineExperiment("batches", "expand", "first", "PipelineVariant1"),
  pipelineExperiment("empty", "page", "count", "PipelineVariant2"),
] as const;
export const streamExamples = [
  { className: "DemandProbe", source: shortCircuitSource, output: "[]\n4\n[1, 4]\n2" },
  { className: "EmptyTotals", source: reductionSource, output: "0\nempty\n10\n10" },
  { className: "StreamBoundaries", source: lifecycleSource, output: "2\nreuse detected\n2\nselected null rejected" },
  { className: "NormalizeLabels", source: loopSource, output: "mail, api\nmail, api" },
  ...variants,
];

export const streamExerciseIds = ["stream-contract", "pipeline-variant", "empty-reduce", "demand", "reuse-bug", "loop-choice", "stream-interview", "stream-rubric"] as const;
export function streamExercise(id: typeof streamExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "stream-contract": return {
      title: "Concept · Filter, transform or expand?", mode: "choice",
      prompt: "One report needs every individual service label from a list of comma-separated batches. Which operation lets each batch contribute zero or more output labels?",
      options: ["flatMap", "map", "filter"], expected: "flatMap",
      explanation: "flatMap can convert each batch to a stream of labels and combine the individual labels into one traversal. Plain map would keep one result per input batch.",
      recallPrompt: "When do you use flatMap rather than map in a collection pipeline?",
      recallAnswer: "Use flatMap when each input yields its own stream of zero or more results and you want one flattened sequence.",
    };
    case "pipeline-variant": {
      const example = variants[seed];
      return {
        title: "Seeded prediction · Service event pipeline", mode: "output",
        prompt: "Predict the single printed line, preserving brackets, punctuation and spaces.",
        source: example.source, expected: example.output,
        explanation: ["The comment is removed, case is normalized, and distinct preserves the first occurrence in order.",
          "Split each batch into labels, strip whitespace, drop blanks, and sort before taking the first label.",
          "Each intermediate operation still has empty input. The terminal count returns zero."][seed],
        recallPrompt: "Why can sorting or skipping before limit change which values are returned?",
        recallAnswer: "The order of intermediate operations defines which values reach the terminal. Sorting first chooses from sorted order, while limiting first constrains the original traversal.",
      };
    }
    case "empty-reduce": return {
      title: "Predict · Empty totals and Optional", mode: "output",
      prompt: "Predict the four output lines. The second line displays an explicit label if the OptionalInt is empty.",
      source: reductionSource, expected: "0\nempty\n10\n10",
      explanation: "An empty identity-based reduction returns zero, while the other overload returns an empty OptionalInt. Integer addition here has a neutral identity and associative combination.",
      recallPrompt: "How do the two reduce overloads handle no elements?",
      recallAnswer: "reduce(identity, operator) returns the identity. reduce(operator) returns an empty Optional when there are no elements.",
    };
    case "demand": return {
      title: "Contract · Is peek safe for audit events?", mode: "choice",
      prompt: "A pipeline calls peek(writeAuditEvent) and then count. Which statement is safe to rely on under Streams' API contract?",
      options: ["The count can be computed without invoking peek", "Every source element must produce one audit event", "peek is reliable whenever the stream is sequential"],
      expected: "The count can be computed without invoking peek",
      explanation: "The runtime can compute count from the source size and omit peek when it cannot affect the result. The JDK 21 example also shows lazy filter invocation and a short-circuiting findFirst.",
      solutionSource: shortCircuitSource,
      recallPrompt: "Can a sequential count depend on all intermediate side effects happening?",
      recallAnswer: "No. The implementation may elide stages if it can prove they cannot affect the result. Use an explicit audit step.",
    };
    case "reuse-bug": return {
      title: "Debug · Read the same source twice", mode: "choice",
      prompt: "The program consumes a stream using count and then calls count on the same object again. How should a second traversal be written?",
      options: ["Create a fresh stream from the source", "Call sequential on the consumed stream", "Call close on the stream and then call count again"],
      expected: "Create a fresh stream from the source",
      explanation: "Stream objects are single-use. The fixture observes detected reuse, then counts with a new stream. Selecting a null with findFirst throws, so define a null policy for such sources.",
      source: lifecycleSource,
      recallPrompt: "How do you perform two terminal operations over the same list?",
      recallAnswer: "Create a fresh stream for each traversal, or combine the work in one pass if both results can be produced clearly.",
    };
    case "loop-choice": return {
      title: "Scenario · Keep control flow easy to audit", mode: "choice",
      prompt: "A parser tracks prior invalid rows, retries after a recoverable error, and exits on the first unrecoverable record. Which is the clearest starting point?",
      options: ["Use a loop with explicit state, branching and exit", "Put all control flow and shared writes inside peek", "Use a parallel stream so retries preserve the sequential state automatically"],
      expected: "Use a loop with explicit state, branching and exit",
      explanation: "The rules depend on mutable state and control flow. A simple independent transformation is often expressible as a stream, as the normalization example shows.",
      solutionSource: loopSource,
      recallPrompt: "When might an ordinary loop be clearer than a stream?",
      recallAnswer: "When behavior depends on previous steps, several mutable state variables, complex branching, or unusual control flow.",
    };
    case "stream-interview": return {
      title: "Interview · Normalize and sample an event feed", mode: "response",
      prompt: "Design a transformation from event batches to a stable report of service names. Explain filtering, flattening, order, optional results and where side effects belong.",
      followUps: [
        "What changes when a source has no encounter order and a caller asks for the first five?",
        "How would you return both the first error and a total without reusing the same stream?",
        "Before enabling parallel execution, how would you validate correctness and measure whether it helps?",
      ],
    };
    case "stream-rubric": return {
      title: "Self-assess · Pipeline design", mode: "rubric",
      prompt: "Compare your event-feed design with the rubric.",
      followUps: ["Explained transformation, terminal demand and empty-input handling.",
        "Specified encounter order and kept essential side effects outside intermediate stages.",
        "Justified a loop or pipeline based on the task and validated parallel assumptions before changing execution."],
      options: ["Explained data flow, boundaries and checks", "Explained the main transformations", "Need another attempt"],
      recallPrompt: "What do you verify before changing a sequential stream to parallel?",
      recallAnswer: "Verify purity and non-interference, associative reduction, ordering requirements, and performance on representative inputs.",
    };
  }
}
