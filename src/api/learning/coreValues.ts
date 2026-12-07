import { coreLessonCatalog } from "./coreCatalog.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function methodFixture(name: string, call: string, output: string) {
  return runExample(name, `class ${name} {
    static class Counter {
        int count;
        Counter(int count) { this.count = count; }
    }
    static void mutate(Counter value) { value.count += 2; }
    static void rebind(Counter value) { value = new Counter(9); }
    static Counter replacement(Counter value) { return new Counter(value.count + 2); }
    public static void main(String[] args) {
        Counter primary = new Counter(3);
        Counter alias = primary;
        ${call}
        System.out.println(primary.count + "/" + alias.count + "/" + (primary == alias));
    }
}
`, output);
}

const fixtures = {
  mutate: methodFixture("MutateCounter", "mutate(primary);", "5/5/true"),
  rebind: methodFixture("RebindCounter", "rebind(primary);", "3/3/true"),
  returned: methodFixture("ReturnCounter", "primary = replacement(primary);", "5/3/false"),
  values: runExample("ValueCopies", `class ValueCopies {
    static void bump(int value) { value++; }
    public static void main(String[] args) {
        int original = 4;
        int copy = original;
        copy++;
        bump(original);
        System.out.println(original + "/" + copy);
    }
}
`, "4/5"),
  nullable: runExample("NullableQuantity", `class NullableQuantity {
    static int read(Integer quantity) { return quantity; }
    public static void main(String[] args) {
        Integer quantity = null;
        try {
            System.out.println(read(quantity));
        } catch (NullPointerException ex) {
            System.out.println("NullPointerException");
        }
        System.out.println(read(12));
    }
}
`, "NullPointerException\n12"),
  wrapper: runExample("WrapperComparison", `class WrapperComparison {
    public static void main(String[] args) {
        Integer a = Integer.valueOf(1000);
        Integer b = Integer.valueOf(1000);
        System.out.println(a.equals(b));
        System.out.println(a == 1000);
    }
}
`, "true\ntrue"),
  overload: runExample("ArgumentOverloads", `class ArgumentOverloads {
    static String describe(long quantity) { return "primitive"; }
    static String describe(Integer quantity) { return "wrapper"; }
    public static void main(String[] args) {
        System.out.println(describe(4));
        Integer boxed = 4;
        System.out.println(describe(boxed));
    }
}
`, "primitive\nwrapper"),
  scope: rejectExample("ScopeBoundary", `class ScopeBoundary {
    public static void main(String[] args) {
        if (args.length == 0) {
            int retry = 3;
        }
        System.out.println(retry);
    }
}
`, "compiler.err.cant.resolve.location"),
  uninitialized: rejectExample("UninitializedLocal", `class UninitializedLocal {
    public static void main(String[] args) {
        int retry;
        System.out.println(retry);
    }
}
`, "compiler.err.var.might.not.have.been.initialized"),
};

const seedVariants = (["mutate", "rebind", "returned"] as const).map((fixture) => ({
  title: "Seeded prediction · What do the callers observe?", mode: "output" as const, fixture,
  prompt: "Predict the printed line as primary count/alias count/same object.",
  explanation: {
    mutate: "The method changes the object both variables refer to. The independent variable bindings still point to the same object.",
    rebind: "The method changes only its own parameter. The caller's two variables still point to the original object.",
    returned: "The caller assigns the returned object to primary. The alias continues to refer to the original object.",
  }[fixture],
  recallPrompt: "How can a method affect object state without changing which object a caller's variable refers to?",
  recallAnswer: "The parameter receives a copy of the reference to the same object. Mutating that object is observable through other references. Reassigning the parameter only changes its local value.",
}));

export const coreValues = {
  ref: coreLessonCatalog.values.ref,
  heading: "Trace what a variable holds.",
  description: "Follow values into methods and back. See when two names share an object and when one assignment separates them.",
  prerequisiteRefs: [],
  content: {
    id: "java-values-and-methods", version: 1, title: coreLessonCatalog.values.title, javaRelease: 21, license: "MIT",
    prerequisites: "Read simple Java expressions, assignments and conditions. You can follow the worked programs without installing Java. JDK 21 lets you reproduce them locally.",
    objectives: [
      "Distinguish primitive values, reference values, variables and objects.",
      "Trace aliasing, argument copies and return assignments through a method call.",
      "Diagnose scope, definite assignment and null unboxing errors.",
      "Compare wrappers by value and explain the limits of a conceptual memory diagram.",
    ],
    sources: [
      ["Java SE 21 JLS `4 · Types, values and variables", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html"],
      ["Java SE 21 JLS `5 · Boxing and unboxing", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-5.html#jls-5.1.7"],
      ["Java SE 21 JLS `6.3 · Scope", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html#jls-6.3"],
      ["Java SE 21 JLS `15.12 · Method invocation", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12"],
      ["Java SE 21 JLS `16 · Definite assignment", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-16.html"],
      ["Java SE 21 JVMS `2.7 · Object representation", "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.7"],
      ["Java SE 21 Integer", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Integer.html"],
      ["OpenJDK 21 Integer implementation", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/lang/Integer.java"],
    ],
    stages: [
      {
        title: "Separate values, variables and objects",
        intro: "A variable holds a value of its declared type. Java has eight primitive types: boolean, byte, short, int, long, char, float and double. A reference variable holds a reference to an object, including a String or an array, or the special value null.",
        example: "Copying int a to b copies the number. Assigning Counter second = first copies the reference. Both names can then reach the same Counter. An edit through either name changes that one object.",
        tradeoff: "The arrows here describe which names refer to which objects. They give no physical addresses or JVM allocation promises. A local reference can refer to a shared object. The scope of the local name does not determine that object's lifetime.",
        diagram: [["Primitive copy", "a = 4 · b = 4"], ["Reference copy", "first → Counter A ← second"], ["One object", "Counter A has one count field"]],
      },
      {
        title: "Follow a method call and return",
        intro: "Java passes argument values by value. Each parameter starts with its own value after any invocation conversion. That value may refer to the same object as a caller's reference. Changing the object and reassigning the parameter are different operations.",
        example: "A method for a retry counter can mutate the shared counter. A replacement method can instead return a new counter. Only a caller that uses the result can update its own binding. A void method supplies no result value.",
        tradeoff: "Name mutation explicitly at API boundaries. A replacement is often easier to reason about when several callers hold aliases. Method calls resolve an overload from applicable signatures at compile time. A receiver can still select an overriding implementation at run time.",
        experiment: {
          title: "Reference and method-call trace",
          prompt: "Both caller variables start at the same Counter with count 3. Change the call and predict the final line.",
          assumptions: "Object labels A and B indicate identity only. The trace describes Java source semantics and does not specify JVM layout.",
          cases: [
            { label: "Mutate the object", fixture: "mutate", choices: ["5/5/true", "5/3/false", "3/3/true"], answer: "5/5/true",
              steps: [["Before the call", "primary → A ← alias · A.count = 3"], ["Inside the call", "value → A · value.count += 2"], ["Back in the caller", "primary → A ← alias · A.count = 5"]] },
            { label: "Reassign the parameter", fixture: "rebind", choices: ["9/3/false", "3/3/true", "9/9/true"], answer: "3/3/true",
              steps: [["At entry", "primary → A ← alias · value → A"], ["Inside the call", "value → B · B.count = 9"], ["Back in the caller", "primary → A ← alias · A.count = 3"]] },
            { label: "Assign a returned replacement", fixture: "returned", choices: ["5/5/true", "3/3/true", "5/3/false"], answer: "5/3/false",
              steps: [["Before the call", "primary → A ← alias · A.count = 3"], ["Return value", "replacement returns a reference to B · B.count = 5"], ["After assignment", "primary → B · alias → A"]] },
          ],
        },
      },
      {
        title: "Read scope and null correctly",
        intro: "Scope is the source-code region where a name can be used. A block local is not visible after that block. Even inside its scope, a local variable must be definitely assigned before its value is read. Fields receive defaults when initialized, including null for reference fields and zero for numeric fields.",
        example: "A null reference points to no object. Comparing a reference to null is valid. Accessing an instance field or calling an instance method through null throws NullPointerException.",
        tradeoff: "Choose a documented missing-value policy at a boundary. A null check, an explicit default, or a type that makes absence visible can avoid an accidental dereference. Initializing a local to null merely to satisfy the compiler can move a bug to run time.",
        diagram: [["Outside scope", "Compiler cannot resolve the name"], ["Unassigned local", "Compiler cannot prove a value exists"], ["Null reference", "Valid reference value · no object to dereference"]],
      },
      {
        title: "Use wrappers at the boundary",
        intro: "Wrapper classes hold primitive values in objects. Boxing can convert int to Integer, and unboxing can convert Integer to int. Generic collections use reference types, so List<Integer> stores references. Unboxing a null wrapper throws NullPointerException.",
        example: "A database count may be missing. Decide how to represent its absence before comparing or adding it. Integer a and Integer b with a == b compare identity. Comparing Integer a to int b can instead unbox and compare values. Use equals or Objects.equals as appropriate for value comparison.",
        tradeoff: "Some boxed values share cached objects. The JLS and Integer API specify limited identity and caching behavior. Larger equal values may or may not share identity. Never use wrapper identity as a numeric correctness rule or infer allocation counts from boxing syntax.",
      },
    ],
    summary: [
      "An assignment copies a value. A copied reference may still share an object.",
      "Java parameters are fresh variables initialized with argument values.",
      "Scope and definite assignment are checked at compile time. Dereferencing or unboxing null fails at run time.",
      "Explain source-level semantics first. Measure or cite implementation evidence before making claims about memory.",
    ],
  },
  fixtures,
  exercises: [
    { id: "primitive-copy", variants: [{
      title: "Predict · Copy a number", mode: "output", fixture: "values",
      prompt: "Predict original and copy separated by a slash.", explanation: "Both assignment and method invocation copy the primitive int. The bump parameter and the copy variable are independent.",
      recallPrompt: "Why does bump(original) leave original alone?", recallAnswer: "The method receives a copy of the primitive value.",
    }] },
    { id: "method-variant", variants: [seedVariants[0], seedVariants[1], seedVariants[2]] },
    { id: "block-scope", variants: [{
      title: "Debug · A variable outside its block", mode: "choice", fixture: "scope",
      prompt: "Why does javac reject this program?", options: ["retry is outside its scope", "An if statement must have an else", "A local value cannot be printed"],
      expected: "retry is outside its scope", explanation: "The declaration is inside the if block, so the println cannot resolve that local name.",
      recallPrompt: "How do scope and definite assignment differ?", recallAnswer: "Scope controls name visibility. Definite assignment requires proof of a value before reading a local.",
    }] },
    { id: "unassigned-local", variants: [{
      title: "Predict · Read an unassigned local", mode: "choice", fixture: "uninitialized",
      prompt: "Does this compile, and why?", options: ["No, retry is not definitely assigned", "Yes, every int defaults to zero", "No, int cannot be printed"],
      expected: "No, retry is not definitely assigned", explanation: "A local has no usable default value. A field of type int would receive zero before explicit initialization.",
      recallPrompt: "When does an uninitialized int default to zero?", recallAnswer: "For example as an instance field, static field or array component. A local int must be definitely assigned before reading.",
    }] },
    { id: "nullable-unboxing", variants: [{
      title: "Debug · A missing boxed count", mode: "output", fixture: "nullable",
      prompt: "Predict both output lines.", explanation: "The return type int requires unboxing the Integer parameter. A null parameter throws, while the second call returns the numeric value.",
      recallPrompt: "Where does null become a failure in Integer-to-int conversion?", recallAnswer: "At unboxing. Supply a non-null value or explicitly handle missing input first.",
    }] },
    { id: "wrapper-equality", variants: [{
      title: "Predict · Two numeric comparisons", mode: "output", fixture: "wrapper",
      prompt: "Predict both boolean output lines.", explanation: "equals compares Integer values. Comparing to a primitive int unboxes, so the second expression also compares numeric values.",
      recallPrompt: "Why avoid Integer == Integer for numeric comparison?", recallAnswer: "Two wrapper references compare identity. Caching some values can make identity appear to behave like value comparison.",
    }] },
    { id: "overload-selection", variants: [{
      title: "Predict · Widen a value or box it", mode: "output", fixture: "overload",
      prompt: "Predict the two lines after overload selection.", explanation: "The int can widen to long in strict invocation before a boxing overload is considered. The Integer argument matches the wrapper overload directly.",
      recallPrompt: "For describe(long) and describe(Integer), why does an int argument use the first overload?", recallAnswer: "Overload resolution first looks for a strict invocation. Widening is available there, while boxing is available in the later loose invocation phase.",
    }] },
    { id: "method-interview", variants: [{
      title: "Interview · Shared request state", mode: "response",
      prompt: "A service passes a mutable request to another method. The method rebinds its parameter and the caller expects the request to change. Explain what happens.",
      followUps: ["What happens if the method mutates a field instead?", "How can a returned replacement make updates explicit?", "How do you design the null policy for the request and its optional fields?"],
      explanation: "Explain reference copying, aliasing and what the caller chooses to assign. This response is ungraded.",
      recallPrompt: "How could two callers observe an edit without passing either variable by reference?", recallAnswer: "Each caller can hold a reference to the same mutable object.",
    }] },
    { id: "method-rubric", variants: [{
      title: "Self-assess · Explain a method trace", mode: "rubric",
      prompt: "Rate your explanation after working through the reference trace.",
      options: ["Explained all three outcomes", "Explained mutation but need more on reassignments", "Need another attempt"],
      followUps: ["Distinguished mutation and parameter reassignment.", "Explained which variable receives a returned reference.", "Kept the diagram independent of JVM memory layout."],
      recallPrompt: "What must an accurate Java pass-by-value explanation cover?", recallAnswer: "Parameters receive copied values, copying a reference can preserve shared object identity, and rebinding is local.",
    }] },
  ],
} satisfies StandardLesson;
