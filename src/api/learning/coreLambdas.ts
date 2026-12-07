import { coreLessonCatalog } from "./coreCatalog.js";
import { javaCollectorsRef, javaStreamsRef } from "./identity.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function fallback(name: string, value: string, expression: string, output: string) {
  return runExample(name, `import java.util.Optional;
class ${name} {
    static String loadDefault() {
        System.out.println("fetch");
        return "backup";
    }
    public static void main(String[] args) {
        Optional<String> region = ${value};
        System.out.println(${expression});
    }
}`, output);
}

const fixtures = {
  eager: fallback("EagerRegionDefault", 'Optional.of("east")', "region.orElse(loadDefault())", "fetch\neast"),
  lazyPresent: fallback("LazyPresentRegion", 'Optional.of("east")', "region.orElseGet(LazyPresentRegion::loadDefault)", "east"),
  lazyEmpty: fallback("LazyMissingRegion", "Optional.empty()", "region.orElseGet(LazyMissingRegion::loadDefault)", "fetch\nbackup"),
  capture: rejectExample("ReassignedCapture", `import java.util.function.IntSupplier;
class ReassignedCapture {
    static IntSupplier limit() {
        int maximum = 10;
        IntSupplier read = () -> maximum;
        maximum = 20;
        return read;
    }
}`, "compiler.err.cant.ref.non.effectively.final.var"),
  pipeline: runExample("FunctionShapes", `import java.util.*;
import java.util.function.*;
class FunctionShapes {
    public static void main(String[] args) {
        Predicate<String> present = text -> !text.isBlank();
        Function<String, String> trim = String::strip;
        Supplier<List<String>> create = ArrayList::new;
        List<String> logs = create.get();
        Consumer<String> write = logs::add;
        List.of(" ", "  confirmed  ", "", " retry ").stream()
            .filter(present).map(trim).forEachOrdered(write);
        System.out.println(logs);
    }
}`, "[confirmed, retry]"),
  absent: runExample("OptionalLookupChain", `import java.util.*;
class OptionalLookupChain {
    static Optional<String> query(String id) {
        return id.equals("A") ? Optional.of(" Ready ") : Optional.empty();
    }
    public static void main(String[] args) {
        var ready = Optional.of("A").flatMap(OptionalLookupChain::query).map(String::strip);
        var missing = Optional.of("B").flatMap(OptionalLookupChain::query);
        System.out.println(ready.filter(s -> !s.isEmpty()).orElseThrow());
        System.out.println(missing.or(() -> Optional.of("fallback")).stream().count());
        System.out.println(ready.map(text -> (String) null).isEmpty());
    }
}`, "Ready\n1\ntrue"),
  sharedCapture: runExample("CapturedMutableObject", `import java.util.function.IntSupplier;
class CapturedMutableObject {
    public static void main(String[] args) {
        int[] count = {1};
        IntSupplier report = () -> count[0];
        count[0] = 2;
        System.out.println(report.getAsInt());
    }
}`, "2"),
};

export const coreLambdas = {
  ref: coreLessonCatalog.lambdas.ref,
  heading: "Pass behavior and handle absence deliberately.",
  description: "Compose functions in a Streams pipeline and predict when a missing-value fallback runs.",
  prerequisiteRefs: [coreLessonCatalog.interfaces.ref, coreLessonCatalog.values.ref],
  relatedRefs: [javaStreamsRef, javaCollectorsRef],
  content: {
    id: "java-lambdas-and-optional", version: 1, title: coreLessonCatalog.lambdas.title, javaRelease: 21, license: "MIT",
    prerequisites: "Read an interface, a method signature and a generic type such as List<String>. Use the related Streams lessons to practice pipeline execution in more depth.",
    objectives: ["Match each lambda or method reference to a functional interface.", "Explain effectively final capture and distinguish copies from mutable shared state.", "Use Optional transformations and defaults with intentional evaluation order."],
    sources: [
      ["JLS 21 `9.8 · Functional interfaces", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.8"],
      ["JLS 21 `15.13 · Method reference expressions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13"],
      ["JLS 21 `15.27 · Lambda expressions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.27"],
      ["Java 21 java.util.function", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html"],
      ["Java 21 Optional API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html"],
      ["Java 21 Stream API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"],
    ],
    stages: [
      {
        title: "Choose a type for behavior",
        intro: "A functional interface supplies one abstract operation in its function type, ignoring public Object methods. It can also have default or static methods. A lambda supplies the behavior for that operation. Use inputs -> expression for one expression, or a block with return where a result is required.",
        example: "Predicate<T> tests a value, Function<T,R> transforms it, Consumer<T> receives it without a result, and Supplier<T> produces a value without inputs. String::strip describes an operation on each string. logs::add binds one particular list as the receiver.",
        tradeoff: "Lambda and method reference types depend on the target context. Choose a method reference when the method name communicates intent. Prefer a lambda or named method if a method reference obscures arguments, overload selection or side effects.",
        diagram: [["Predicate", "Input → boolean"], ["Function", "Input → output"], ["Consumer and Supplier", "Input → no result · no input → result"]],
      },
      {
        title: "Capture a value without assuming deep immutability",
        intro: "A lambda that uses a local variable from its enclosing scope requires that variable to be final or effectively final. If the local is initialized and later reassigned, javac rejects capture.",
        example: "A local reference to an array can remain effectively final while the array changes. A supplier reading its element later sees the element at the time it runs.",
        tradeoff: "Capture does not freeze objects or make access safe across threads. Avoid using mutable side effects to pass state between Stream operations. Start with the linked Streams lessons for stateless filtering, mapping and reduction.",
      },
      {
        title: "Choose when a fallback runs",
        intro: "Optional represents a present non-null value or an empty result. of rejects null, ofNullable maps null to empty, and empty expresses absence directly. Values passed as arguments are evaluated before a method runs.",
        example: "A present region still triggers loadDefault() in orElse(loadDefault()). Passing a supplier with orElseGet defers invoking it until the Optional is empty. The result can match while the side effects differ.",
        tradeoff: "Use orElse with an already available fallback. Use orElseGet when lookup or computation should run only on absence. get throws on empty. For a required value, orElseThrow lets you choose an exception that describes the missing state.",
        experiment: {
          title: "Optional default trace", prompt: "Predict which text appears and whether the fallback prints fetch.", assumptions: "The default loader prints fetch each time it is called.",
          cases: [
            { label: "Present value and orElse", fixture: "eager", choices: ["fetch\neast", "east", "fetch\nbackup"], answer: "fetch\neast", steps: [["Argument", "loadDefault runs before orElse"], ["Result", "The present east value wins"]] },
            { label: "Present value and orElseGet", fixture: "lazyPresent", choices: ["fetch\neast", "east", "fetch\nbackup"], answer: "east", steps: [["Argument", "Pass a supplier method reference"], ["Result", "Presence skips calling the supplier"]] },
            { label: "Empty value and orElseGet", fixture: "lazyEmpty", choices: ["fetch\neast", "east", "fetch\nbackup"], answer: "fetch\nbackup", steps: [["Argument", "Pass the same supplier"], ["Result", "The empty result calls it and uses backup"]] },
          ],
        },
      },
      {
        title: "Build an absence-aware pipeline",
        intro: "map transforms a present value and wraps the result, treating a null mapped value as empty. flatMap joins a transformation that already returns Optional and requires a non-null Optional result. filter can discard a present value. stream yields a stream with zero or one element.",
        example: "Parse an optional job ID, use flatMap to call a lookup returning Optional, and map to normalize the value. For a stream of lookup results, flatMap(Optional::stream) can pass only present results downstream. The related Streams and Collectors lessons cover the next operations.",
        tradeoff: "Optional is primarily a return type for absence. Return empty in place of a null Optional. Avoid treating a missing value as an infrastructure error or hiding a failure in an empty result. Use a richer result type when failure reasons matter.",
      },
    ],
    summary: ["Choose a functional interface by input and result shape.", "Effectively final capture protects the local binding.", "Use the correct lazy or eager fallback.", "Use map for values and flatMap when the function already returns Optional."],
  },
  fixtures,
  exercises: [
    { id: "optional-variant", variants: [
      {
        title: "Seeded prediction · Eager fallback",
        mode: "output",
        fixture: "eager",
        prompt: "Predict every line when a present region is passed to orElse.",
        explanation: "Java evaluates loadDefault before calling orElse.",
        recallPrompt: "Why can orElse trigger work even when present?",
        recallAnswer: "The fallback expression is evaluated as a method argument.",
      },
      {
        title: "Seeded prediction · Skip supplier invocation",
        mode: "output",
        fixture: "lazyPresent",
        prompt: "Predict every line for a present value and a supplier default.",
        explanation: "orElseGet does not call its supplier when the Optional has a value.",
        recallPrompt: "What defers fallback work in orElseGet?",
        recallAnswer: "Passing the behavior as a Supplier rather than evaluating it upfront.",
      },
      {
        title: "Seeded prediction · Compute a missing default",
        mode: "output",
        fixture: "lazyEmpty",
        prompt: "Predict every line for an empty value using the fallback supplier.",
        explanation: "The method calls the supplier and uses its result.",
        recallPrompt: "When does orElseGet use the supplier result?",
        recallAnswer: "When the Optional is empty.",
      },
    ] },
    { id: "capture-reassignment", variants: [{
      title: "Debug · Capture of a reassigned local",
      mode: "choice",
      fixture: "capture",
      prompt: "What prevents this supplier from compiling?",
      options: ["maximum is reassigned and is not effectively final", "Suppliers require one argument", "A lambda cannot return an int"],
      expected: "maximum is reassigned and is not effectively final",
      explanation: "Reassigning the outer local breaks the capture rule.",
      recallPrompt: "What local values can a lambda capture?",
      recallAnswer: "Values of local variables that are final or effectively final.",
    }] },
    { id: "mutable-capture", variants: [{
      title: "Debug · A stable binding holds changing state",
      mode: "output",
      fixture: "sharedCapture",
      prompt: "Predict the value reported after the array element changes.",
      explanation: "The captured reference remains the same and the array element is mutable.",
      recallPrompt: "Does effectively final protect the referred object?",
      recallAnswer: "No. It protects the local binding from reassignment.",
    }] },
    { id: "pipeline-shapes", variants: [{
      title: "Predict · A functional interface pipeline",
      mode: "output",
      fixture: "pipeline",
      prompt: "Predict the final log list after filtering and trimming.",
      explanation: "The predicate filters blank strings, the function strips text and the consumer receives the ordered survivors.",
      recallPrompt: "Which functional interface shapes fit filter, map and a terminal side effect?",
      recallAnswer: "Predicate, Function and Consumer respectively.",
    }] },
    { id: "absence-pipeline", variants: [{
      title: "Predict · An Optional lookup pipeline",
      mode: "output",
      fixture: "absent",
      prompt: "Predict the normalized label, stream count and absence check.",
      explanation: "flatMap keeps the lookup flat, or supplies an alternative, and map converts a null result to an empty Optional.",
      recallPrompt: "When should a lookup chain use flatMap?",
      recallAnswer: "When the mapping function already returns Optional.",
    }] },
    { id: "lookup-interview", variants: [{
      title: "Interview · Design a lookup with a fallback",
      mode: "response",
      prompt: "Design a preference lookup that distinguishes absence from a database outage and falls back without reading unnecessary data.",
      followUps: ["What should the return type express?", "How do you avoid eager work?", "Where can you flatten present values into a stream?"],
      recallPrompt: "Why keep an outage distinct from Optional.empty?",
      recallAnswer: "An outage means the service could not determine presence. Empty means the service determined no value exists.",
    }] },
    { id: "lookup-rubric", variants: [{
      title: "Self-assess · Explain the absence boundary",
      mode: "rubric",
      prompt: "Rate how clearly your design explained absence, failure and fallback work.",
      options: ["Specified all three and tested them", "Specified the normal lookup", "Need another attempt"],
      followUps: ["Distinguished a missing result from failure.", "Chose an appropriate functional interface.", "Named when fallback executes."],
      recallPrompt: "Why can a supplier improve an Optional API?",
      recallAnswer: "It provides deferred behavior and lets the API call that behavior only when necessary.",
    }] },
  ],
} satisfies StandardLesson;
