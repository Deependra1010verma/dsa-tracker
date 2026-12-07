import type { Exercise } from "./javaCollections.js";

export const javaGenerics = {
  id: "java-generics",
  version: 1,
  title: "Generics for collection APIs",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a Java method and use List.add and List.get. Familiarity with Comparator helps with the collection API example.",
  objectives: [
    "Use type parameters to catch bad collection writes at compile time.",
    "Choose exact types or wildcards based on what the caller needs to read and write.",
    "Distinguish a compiler error, an unchecked warning, and a runtime cast failure.",
  ],
  sources: [
    ["JLS 21 §4 · Bounds, parameterized types, erasure, raw types and heap pollution", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html"],
    ["JLS 21 §5 · Checked casts, unchecked conversion and wildcard capture", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-5.html"],
    ["JLS 21 §8.4.4 · Generic methods", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.4"],
    ["JLS 21 §15.10.1 · Generic array creation", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.10.1"],
    ["JLS 21 §18 · Type inference", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-18.html"],
    ["Java SE 21 Collections · Copy and sort signatures", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html"],
    ["JDK 21 javac · Lint diagnostics", "https://docs.oracle.com/en/java/javase/21/docs/specs/man/javac.html"],
  ],
  stages: [
    {
      title: "Make the compiler check element types",
      intro: "A List<String> says what may go in and what type comes out. An incompatible write is rejected during compilation. A raw List omits the type argument. Legacy code can use it, but the compiler cannot enforce the same element promises.",
      example: "An interface Source<T> can expose T read(). A class Box<T> can implement Source<T> and keep a value of type T. A method such as static <T> T first(List<T> rows) declares a type parameter for that method alone.",
      tradeoff: "Prefer a concrete type argument when the API promises a specific element type. Use List<?> for a typed view of unknown elements instead of a raw List when inspection is enough.",
    },
    {
      title: "Read and write through wildcard views",
      intro: "Integer is a subtype of Number, but List<Integer> is not a subtype of List<Number>. Otherwise a caller could insert a Double through the Number view. A wildcard says the list has some unknown element type within the stated bounds.",
      example: "Read Number from List<? extends Number>. Write Integer into List<? super Integer>, whose actual element type can hold Integer. Read Object from that lower-bounded view or List<?> because the compiler does not know a narrower type.",
      tradeoff: "An upper bound usually prevents adding a new non-null value through that reference. It does not make the list immutable. Null is type-compatible with all these reference element types, but an implementation may reject it. The playground uses a mutable ArrayList that accepts null.",
    },
    {
      title: "Design collection APIs with PECS",
      intro: "Producer extends, consumer super. A generic copying method can accept List<? extends T> as a producer and List<? super T> as a consumer. Keep the same T between input and destination so the compiler checks the transfer.",
      example: "A reporter can order a List<Integer> using a Comparator<Number> because the comparator can compare every Integer. A method with <T extends Number> can use Number methods on T. Java infers type arguments from applicable constraints including inputs and target types.",
      tradeoff: "Use a named type parameter for a relationship the method must preserve. A wildcard fits when a type can stay unknown. A generic bound limits the permitted type arguments, while a wildcard changes what callers can pass to that particular view.",
    },
    {
      title: "Separate compile time from runtime",
      intro: "Erasure maps a parameterized type to its raw type and a type variable to the erasure of its leftmost bound, or Object if unbounded. Ordinary ArrayList instances do not retain their element type for runtime checks. You can check Object against List<?> but cannot check which list element type it was instantiated with using instanceof.",
      example: "A raw alias can insert an Integer into a List<String>. This unchecked write can pollute the typed list. The inserted element can sit there until a typed read performs a cast and throws ClassCastException.",
      tradeoff: "Compilation errors stop execution. Warnings can still yield a class file. Some warned programs run, and others fail later. At a legacy boundary, validate elements as you copy into a typed collection. A generic array such as new T[3] is rejected because its component type cannot be checked like an ordinary runtime array.",
    },
  ],
  summary: [
    "Exact generic types preserve the declared element type. Invariance blocks unsafe writable aliases.",
    "An extends view produces its upper bound. A super view consumes its lower bound. Unknown reads are Object.",
    "Use a shared type parameter when two arguments must agree. Use PECS for values moving between producer and consumer.",
    "Treat unchecked diagnostics as missing proof. Test legacy boundaries before relying on a typed read.",
  ],
} as const;

export const backingLists = {
  integers: { type: "Integer", first: "4", output: "4" },
  numbers: { type: "Number", first: "2.5", output: "2.5" },
  objects: { type: "Object", first: '"legacy"', output: "legacy" },
} as const;
export const listViews = {
  integer: "List<Integer>",
  number: "List<Number>",
  unknown: "List<?>",
  producer: "List<? extends Number>",
  consumer: "List<? super Integer>",
  raw: "List",
} as const;
export const typeOperations = {
  assign: { label: "Assign the list to this view", code: 'System.out.println("assigned");' },
  "read-object": { label: "Read into Object", code: "Object item = view.get(0);\nSystem.out.println(item);" },
  "read-number": { label: "Read into Number", code: "Number item = view.get(0);\nSystem.out.println(item);" },
  "add-integer": { label: "Add an Integer", code: "view.add(7);\nSystem.out.println(view);" },
  "add-double": { label: "Add a Double", code: "view.add(1.25);\nSystem.out.println(view);" },
  "add-null": { label: "Add null", code: "view.add(null);\nSystem.out.println(view);" },
  "cast-integer": { label: "Cast the first item to Integer", code: "Integer item = (Integer) view.get(0);\nSystem.out.println(item);" },
} as const;

export type TypeScenario = {
  backing: keyof typeof backingLists;
  view: keyof typeof listViews;
  operation: keyof typeof typeOperations;
};
export const initialTypeScenario: TypeScenario = { backing: "integers", view: "number", operation: "assign" };
export type JavaExpectation =
  | { compile: "error"; diagnostic: string }
  | { compile: "success"; warnings: readonly string[]; output: string; exception?: string };
export type JavaTypeFixture = {
  className: string;
  source: string;
  expected: JavaExpectation;
  bytecode?: { className: string; method: string; instructions: readonly string[] };
};

const rawWarning = "compiler.warn.raw.class.use";
const rawWriteWarning = "compiler.warn.unchecked.call.mbr.of.raw.type";
export const predictionLabels = {
  rejected: "Compilation fails",
  success: "Compiles cleanly and runs",
  warned: "Compiles with warnings and runs",
  exception: "Compiles cleanly, then throws",
  "warned-exception": "Compiles with warnings, then throws",
} as const;
export type TypePrediction = keyof typeof predictionLabels;
export function predictionFor(expected: JavaExpectation): TypePrediction {
  if (expected.compile === "error") return "rejected";
  if (expected.exception) return expected.warnings.length ? "warned-exception" : "exception";
  return expected.warnings.length ? "warned" : "success";
}

function sourceFor(className: string, imports: string, main: string, members = "") {
  return `${imports}

class ${className} {
${members ? members + "\n\n" : ""}    public static void main(String[] args) {
        ${main.split("\n").join("\n        ")}
    }
}
`;
}

export function typeScenario(scenario: TypeScenario, className = "TypeCheck") {
  const { backing, view, operation } = scenario;
  const original = backingLists[backing];
  const source = sourceFor(className, "import java.util.ArrayList;\nimport java.util.List;",
    `List<${original.type}> input = new ArrayList<>(List.of(${original.first}));
${listViews[view]} view = input;
${typeOperations[operation].code}`);
  const assignmentAllowed = view === "integer" ? backing === "integers"
    : view === "number" ? backing === "numbers" : view === "producer" ? backing !== "objects" : true;
  const warnings = view === "raw" ? [rawWarning] : [];
  let expected: JavaExpectation;
  let reason: string;
  if (!assignmentAllowed) {
    expected = { compile: "error", diagnostic: "compiler.err.prob.found.req" };
    reason = view === "producer" ? "The element type Object is not bounded by Number. A List<Object> may contain unrelated values."
      : "Generic arguments are invariant. This exact view needs the same element type as the input list.";
  } else if (operation === "read-number" && (view === "unknown" || view === "consumer" || view === "raw")) {
    expected = { compile: "error", diagnostic: "compiler.err.prob.found.req" };
    reason = "This view guarantees only Object on a read. The compiler cannot assign that result directly to Number.";
  } else if (operation.startsWith("add-")) {
    const value = operation === "add-integer" ? "7" : operation === "add-double" ? "1.25" : "null";
    const accepts = value === "null" || view === "raw" || view === "number" || (value === "7" && (view === "integer" || view === "consumer"));
    if (!accepts) {
      expected = { compile: "error", diagnostic: "compiler.err.cant.apply.symbol" };
      reason = view === "producer" || view === "unknown" ? "The element type behind this wildcard is unknown. The compiler cannot prove that the new value fits."
        : "This view can consume Integer but cannot accept Double.";
    } else {
      if (view === "raw") warnings.push(rawWriteWarning);
      expected = { compile: "success", warnings, output: `[${original.output}, ${value}]` };
      reason = view === "raw" ? "The raw alias permits the write with an unchecked-call warning. A successful write gives no proof that later typed reads will work."
        : value === "null" ? "Null fits reference element types, and this modifiable ArrayList allows it."
          : "The value is compatible with the element type this view accepts.";
    }
  } else if (operation === "cast-integer" && backing !== "integers") {
    expected = { compile: "success", warnings, output: "", exception: "java.lang.ClassCastException" };
    reason = "The explicit cast is legal at compile time. At runtime the first element is a different type, so the cast fails.";
  } else {
    expected = { compile: "success", warnings, output: operation === "assign" ? "assigned" : original.output };
    reason = operation === "assign" ? "The selected source type fits the view. An alias does not change the original list."
      : operation === "cast-integer" ? "The first element really is an Integer, so the cast succeeds."
        : "The declared result type can hold the value returned through this view.";
  }
  return { className, source, expected, reason };
}

export function typePlaygroundCases(): TypeScenario[] {
  const backing = Object.keys(backingLists) as TypeScenario["backing"][];
  const views = Object.keys(listViews) as TypeScenario["view"][];
  const operations = Object.keys(typeOperations) as TypeScenario["operation"][];
  return backing.flatMap((list) => views.flatMap((view) => operations.map((operation) => ({ backing: list, view, operation }))));
}

const utilitySource = sourceFor("GenericCollectionTools",
  "import java.util.ArrayList;\nimport java.util.Comparator;\nimport java.util.List;", `var payments = new ArrayList<>(List.of(8, 2, 5));
Comparator<Number> byAmount = Comparator.comparingDouble(Number::doubleValue);
order(payments, byAmount);
List<Number> ledger = new ArrayList<>(List.of(1.25));
appendAll(payments, ledger);
System.out.println(payments);
System.out.println(ledger);`, `    static <T extends Number> void appendAll(List<? extends T> source, List<? super T> destination) {
        for (T amount : source) destination.add(amount);
    }

    static <T> void order(List<T> rows, Comparator<? super T> order) {
        rows.sort(order);
    }`);
const boxSource = sourceFor("TypedSources", "import java.util.List;", `Source<String> label = new Box<>("invoice");
Number amount = firstOr(List.of(7), 2.5);
System.out.println(label.read());
System.out.println(amount);`, `    interface Source<T> { T read(); }

    record Box<T>(T value) implements Source<T> {
        public T read() { return value; }
    }

    static <T> T firstOr(List<? extends T> rows, T fallback) {
        return rows.isEmpty() ? fallback : rows.get(0);
    }`);
const pollutionSource = sourceFor("RawBoundary", "import java.util.ArrayList;\nimport java.util.List;", `List<String> names = new ArrayList<>();
List legacy = names;
legacy.add(42);
System.out.println("stored " + names.size());
String name = names.get(0);
System.out.println(name);`);
const legacyFix = sourceFor("CheckedBoundary", "import java.util.List;", `List<?> legacy = List.of(42, "invoice");
for (Object value : legacy) {
    if (value instanceof String name) System.out.println(name);
}`);
const erasureSource = sourceFor("SameClassAtRuntime", "import java.util.ArrayList;\nimport java.util.List;", `Object names = new ArrayList<String>();
Object counts = new ArrayList<Integer>();
System.out.println(names.getClass() == counts.getClass());
System.out.println(names instanceof List<?>);`);
const runtimeCheck = sourceFor("CannotCheckTypeArgument", "import java.util.List;", `Object items = List.of("invoice");
System.out.println(items instanceof List<String>);`);
const genericArray = sourceFor("CannotCreateGenericArray", "", "make(2);",
  "    static <T> T[] make(int size) { return new T[size]; }");
const boundError = sourceFor("BoundRejectsText", "import java.util.List;", 'total(List.of("invoice"));',
  "    static <T extends Number> double total(List<T> rows) { return rows.get(0).doubleValue(); }");
const seededCases: readonly TypeScenario[] = [
  { backing: "integers", view: "producer", operation: "add-integer" },
  { backing: "objects", view: "consumer", operation: "add-integer" },
  { backing: "numbers", view: "raw", operation: "cast-integer" },
];
const variants = seededCases.map((scenario, seed) => typeScenario(scenario, "WildcardVariant" + seed));
export const genericsExamples: readonly JavaTypeFixture[] = [
  { className: "GenericCollectionTools", source: utilitySource, expected: { compile: "success", warnings: [], output: "[2, 5, 8]\n[1.25, 2, 5, 8]" } },
  { className: "TypedSources", source: boxSource, expected: { compile: "success", warnings: [], output: "invoice\n7" } },
  { className: "RawBoundary", source: pollutionSource, expected: { compile: "success", warnings: [rawWarning, rawWriteWarning], output: "stored 1", exception: "java.lang.ClassCastException" } },
  { className: "CheckedBoundary", source: legacyFix, expected: { compile: "success", warnings: [], output: "invoice" } },
  { className: "SameClassAtRuntime", source: erasureSource, expected: { compile: "success", warnings: [], output: "true\ntrue" } },
  { className: "CannotCheckTypeArgument", source: runtimeCheck, expected: { compile: "error", diagnostic: "compiler.err.instanceof.reifiable.not.safe" } },
  { className: "CannotCreateGenericArray", source: genericArray, expected: { compile: "error", diagnostic: "compiler.err.generic.array.creation" } },
  { className: "BoundRejectsText", source: boundError, expected: { compile: "error", diagnostic: "compiler.err.cant.apply.symbol" } },
  ...variants,
];

export const genericsExerciseIds = ["typed-source", "wildcard-variant", "pecs-transfer", "bound-call", "raw-debug", "erasure-check", "generics-interview", "generics-rubric"] as const;
export function genericsExercise(id: typeof genericsExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "typed-source": return {
      title: "Predict · Generic sources and inference", mode: "output",
      prompt: "What are the two lines printed by the generic interface, record and firstOr method?",
      source: boxSource, expected: "invoice\n7",
      explanation: "The record implements Source<String>. The method call can choose a type compatible with the Integer list, the Double fallback and the Number target. The non-empty list returns its first element.",
      recallPrompt: "Where is a type parameter declared on a generic method, and how does a bounded parameter help the method implementation?",
      recallAnswer: "Declare it before the return type. A bound restricts type arguments and lets the body use the bound's methods.",
    };
    case "wildcard-variant": {
      const variant = variants[seed];
      return {
        title: "Seeded prediction · Wildcard and raw views", mode: "choice",
        prompt: "With raw-type and unchecked lint enabled, predict whether this compiles and what happens if it runs.",
        source: variant.source, options: Object.values(predictionLabels), expected: predictionLabels[predictionFor(variant.expected)],
        explanation: variant.reason + (variant.expected.compile === "success" && variant.expected.output ? " It prints " + variant.expected.output + "." : ""),
        recallPrompt: "What is safe to read and write through List<? extends Number> and List<? super Integer>?",
        recallAnswer: "The extends view gives back Number but does not accept an arbitrary non-null Number. The super view accepts Integer and guarantees only Object on a read.",
      };
    }
    case "pecs-transfer": return {
      title: "Predict · Copy and order through PECS", mode: "output",
      prompt: "Predict both output lines, including list brackets, commas and spaces.",
      source: utilitySource, expected: "[2, 5, 8]\n[1.25, 2, 5, 8]",
      explanation: "Comparator<Number> can compare the Integer items. The ledger consumes integers as Numbers. The utility appends those sorted integers after the existing amount.",
      recallPrompt: "Which wildcard fits the source, destination and comparator of a generic operation?",
      recallAnswer: "Read with extends T, write with super T, and use Comparator<? super T> to compare T values.",
    };
    case "bound-call": return {
      title: "Compiler prediction · A typed total", mode: "choice",
      prompt: "Does the call to total compile? Choose the reason.",
      source: boundError,
      options: ["Compilation fails because String does not satisfy the Number bound", "It compiles because inference chooses Object", "It compiles and doubleValue throws at runtime"],
      expected: "Compilation fails because String does not satisfy the Number bound",
      explanation: "Inference must satisfy every constraint. Choosing Object violates the bound and choosing Number does not turn the supplied String into a Number.",
      recallPrompt: "Can inference choose Object for a type parameter bounded by Number?",
      recallAnswer: "No. The inferred type must satisfy the declared bound as well as the call and target constraints.",
    };
    case "raw-debug": return {
      title: "Debug · The unsafe legacy alias", mode: "choice",
      prompt: "Identify where this program actually fails. Assume raw-type and unchecked lint are enabled.",
      source: pollutionSource, solutionSource: legacyFix,
      options: ["The raw add warns, then the typed get throws", "The compiler rejects the raw declaration", "The raw add throws before the value is stored"],
      expected: "The raw add warns, then the typed get throws",
      explanation: "The Integer is stored and the program prints stored 1. The typed read needs a String cast and throws ClassCastException. Inspect each element using a List<?> view at a legacy boundary.",
      recallPrompt: "When a raw alias adds an incompatible value, where can a ClassCastException appear?",
      recallAnswer: "The write can succeed with an unchecked warning. A later typed read can throw when it casts the stored value.",
    };
    case "erasure-check": return {
      title: "Compiler prediction · Erasure at a boundary", mode: "choice",
      prompt: "Can this Object expression determine the String type argument with instanceof?",
      source: runtimeCheck, solutionSource: erasureSource,
      options: ["No. The compiler rejects this test of Object against List<String>", "Yes. It checks every element and returns true", "Yes. The Object remembers its type argument"],
      expected: "No. The compiler rejects this test of Object against List<String>",
      explanation: "Use instanceof List<?> for the list shape. To check for strings, inspect individual entries. Ordinary list instances do not retain the element argument for this test.",
      recallPrompt: "What can a runtime instanceof List<?> check prove about the elements?",
      recallAnswer: "It proves the object implements List. It gives no proof that its elements have a particular type.",
    };
    case "generics-interview": return {
      title: "Interview · Design a typed import boundary", mode: "response",
      prompt: "Design an API that reads payments from a legacy source, appends validated items to a caller-selected collection, and accepts a sorting policy. Explain what the compiler can verify and what still needs runtime checks.",
      followUps: [
        "Why is List<Integer> unsafe to treat as List<Number>, even when all current elements happen to be integers?",
        "How do you accept a Comparator<Number> for List<Integer> without losing the relationship between types?",
        "A teammate suggests forcing a cast to List<Payment> or annotating an unchecked varargs helper. What would you review before trusting either?",
      ],
    };
    case "generics-rubric": return {
      title: "Self-assess · Typed import boundary", mode: "rubric",
      prompt: "Compare your design with the rubric and record your own assessment.",
      followUps: [
        "Used a shared type parameter and explained producer, consumer and comparator bounds.",
        "Validated each legacy element before relying on its type and distinguished an unchecked warning from a runtime failure.",
        "Explained invariance and why erasure prevents verifying every element with an instanceof test.",
      ],
      options: ["Explained bounds, validation and failure modes", "Explained the core signatures", "Need another attempt"],
      recallPrompt: "What would you verify before passing a legacy List to a typed collection API?",
      recallAnswer: "Inspect each value against the promised type, validate it, and put it in a new typed collection rather than trusting an unchecked alias.",
    };
  }
}
