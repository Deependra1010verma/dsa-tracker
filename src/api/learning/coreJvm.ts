import { coreLessonCatalog } from "./coreCatalog.js";
import { runExample, type StandardLesson } from "./standardLesson.js";

function initialization(name: string, statement: string, output: string) {
  return runExample(name, `class ${name} {
    static final class Report {
        static final int LIMIT = 7;
        static { System.out.println("initialized"); }
        static int add(int left, int right) { return left + right; }
    }
    public static void main(String[] args) throws ClassNotFoundException {
        Class.forName(Report.class.getName(), false, Report.class.getClassLoader());
        System.out.println("loaded");
        ${statement}
    }
}`, output);
}

function reachability(name: string, rootChanges: string, output: string) {
  return runExample(name, `import java.util.*;
class ${name} {
    static Set<String> reachable(Set<String> roots, Map<String, List<String>> edges) {
        Set<String> visited = new TreeSet<>();
        Deque<String> pending = new ArrayDeque<>(roots);
        while (!pending.isEmpty()) {
            String node = pending.removeFirst();
            if (visited.add(node)) pending.addAll(edges.getOrDefault(node, List.of()));
        }
        return visited;
    }
    public static void main(String[] args) {
        Map<String, List<String>> edges = new HashMap<>();
        edges.put("cache", List.of("entry"));
        edges.put("entry", List.of("payload"));
        edges.put("payload", List.of("entry"));
        Set<String> roots = new HashSet<>(Set.of("cache"));
        ${rootChanges}
        System.out.println(reachable(roots, edges));
    }
}`, output);
}

const fixtures = {
  load: initialization("LoadOnly", "", "loaded"),
  constant: initialization("ReadConstant", "System.out.println(Report.LIMIT);", "loaded\n7"),
  active: {
    ...initialization("InvokeReport", "System.out.println(Report.add(3, 4));", "loaded\ninitialized\n7"),
    bytecode: { className: "InvokeReport$Report", method: "static int add(int, int);", instructions: ["iload_0", "iload_1", "iadd", "ireturn"] },
  },
  retained: reachability("RetainedCacheEntry", "", "[cache, entry, payload]"),
  evicted: reachability("EvictedCacheEntry", 'edges.remove("cache");', "[cache]"),
  secondRoot: reachability("LiveRequestEntry", 'edges.remove("cache"); roots.add("entry");', "[cache, entry, payload]"),
  referenceApi: runExample("InspectReferenceContract", `import java.lang.ref.*;
class InspectReferenceContract {
    public static void main(String[] args) {
        Object value = new Object();
        var weak = new WeakReference<>(value);
        var phantom = new PhantomReference<>(value, new ReferenceQueue<>());
        System.out.println(weak.get() == value);
        System.out.println(phantom.get() == null);
        weak.clear();
        System.out.println(weak.get() == null);
        Reference.reachabilityFence(value);
    }
}`, "true\ntrue\ntrue"),
};

export const coreJvm = {
  ref: coreLessonCatalog.jvm.ref,
  heading: "Follow the code and the retaining path.",
  description: "Trace initialization through a Java call and predict which objects a cache can still reach.",
  prerequisiteRefs: [coreLessonCatalog.values.ref, coreLessonCatalog.records.ref],
  relatedRefs: [coreLessonCatalog.exceptions.ref],
  content: {
    id: "java-jvm-execution-and-reachability", version: 1, title: coreLessonCatalog.jvm.title, javaRelease: 21, license: "MIT",
    prerequisites: "Trace a Java method call and recognize object references and aliases. Resource ownership is reviewed in the related exceptions lesson.",
    objectives: ["Describe the source-to-bytecode path and distinguish loading, linking and initialization.", "Trace a frame and a retaining path without predicting a physical object address or collection time.", "Choose a diagnostic and distinguish resource cleanup from garbage collection."],
    sources: [
      ["JVMS 21 §2 · Frames, runtime areas and implementation freedom", "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html"],
      ["JVMS 21 §5 · Loading, linking and initializing", "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html"],
      ["JLS 21 §12.4 · Class initialization", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.4"],
      ["Java 21 java.lang.ref · Reachability and reference queues", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html"],
      ["Java 21 Reference · clear and reachabilityFence", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/Reference.html"],
      ["Java 21 javap command", "https://docs.oracle.com/en/java/javase/21/docs/specs/man/javap.html"],
      ["Java 21 HotSpot VM performance enhancements", "https://docs.oracle.com/en/java/javase/21/vm/java-hotspot-virtual-machine-performance-enhancements.html"],
      ["Java 21 jcmd documentation", "https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html"],
    ],
    stages: [
      {
        title: "From Java source to a running method",
        intro: "javac compiles Java source to class files containing JVM instructions and metadata. A loader creates a class from its binary representation. Linking includes verification and preparation, with resolution allowed to occur lazily. Initialization executes class initialization code on specific uses.",
        example: "javap -c shows instructions for a compiled method. For a simple int addition method, javac 21 loads both locals, uses iadd and returns the result. The virtual operand stack in this trace helps explain the bytecode. It is not a native stack diagram.",
        tradeoff: "JVM semantics do not require interpretation or a JIT. OpenJDK HotSpot 21 can interpret and compile methods, gathering profiles and optimizing selected code paths. Thresholds, inlining and native placement depend on the implementation and workload.",
        experiment: {
          title: "Class initialization and execution trace",
          prompt: "The program loads Report with initialization disabled. Predict the printed lines for the next operation.",
          assumptions: "Report has not previously been initialized. Only class initialization and the listed Java output are observed.",
          cases: [
            { label: "Load without active use", fixture: "load", choices: ["loaded", "initialized\nloaded"], answer: "loaded", steps: [["Load", "Class.forName requests no initialization"], ["Return", "The static block has not run"]] },
            { label: "Read a compile-time constant", fixture: "constant", choices: ["loaded\n7", "loaded\ninitialized\n7"], answer: "loaded\n7", steps: [["Load", "No initialization requested"], ["Read", "javac uses the constant value"], ["Output", "The Report static block still has not run"]] },
            { label: "Invoke the static method", fixture: "active", choices: ["loaded\n7", "loaded\ninitialized\n7"], answer: "loaded\ninitialized\n7", steps: [["Initialize", "The active static call triggers Report initialization"], ["Frame", "Load the int arguments 3 and 4 and add"], ["Return", "Print the result 7"]] },
          ],
        },
      },
      {
        title: "Trace object reachability",
        intro: "The abstract JVM describes per-thread stacks of frames and a shared heap. A frame has locals and an operand stack. Objects can outlive a call when another retaining path exists. The abstract model does not promise where live machine values reside after optimization.",
        example: "A static cache of a live class can hold an entry that points to a payload. Removing a local variable does not remove the cache path. A pair of objects that refer only to each other can become unreachable once all paths from roots disappear.",
        tradeoff: "Eligibility and reclamation are separate. This exercise models strong graph traversal. It does not choose a collector, simulate pauses or promise collection on method return.",
        experiment: {
          title: "Object reachability trace", prompt: "Predict the nodes reached from the explicit roots after a cache or request changes.",
          assumptions: "The code models roots and strong edges as data and prints a sorted set. It does not ask the JVM to collect these objects.",
          cases: [
            { label: "Cache still owns the entry", fixture: "retained", choices: ["[cache, entry, payload]", "[cache]"], answer: "[cache, entry, payload]", steps: [["Root", "cache"], ["Follow", "cache → entry → payload"], ["Result", "The whole graph retains a root path"]] },
            { label: "Evict the only retaining edge", fixture: "evicted", choices: ["[cache]", "[cache, entry, payload]"], answer: "[cache]", steps: [["Root", "cache"], ["Remove", "cache → entry disappears"], ["Result", "The entry and payload cycle has no modeled root path"]] },
            { label: "An active request still owns the entry", fixture: "secondRoot", choices: ["[cache]", "[cache, entry, payload]"], answer: "[cache, entry, payload]", steps: [["Roots", "cache and the request's reference to entry"], ["Remove", "Eviction drops only the cache edge"], ["Result", "The request still reaches entry and payload"]] },
          ],
        },
      },
      {
        title: "Distinguish the reference strengths",
        intro: "An ordinary retaining path makes an object strongly reachable. A softly reachable object can be cleared at the collector's discretion in response to memory demand. A weak reference can be cleared once no stronger reachability remains. A phantom reference is for reachability notification and get always returns null.",
        example: "A weak mapping can avoid keeping a key alive through the mapping, but a value that strongly retains that key may defeat the intent. A reference queue reports reachability processing asynchronously. The example uses reachabilityFence to keep the value strongly reachable while it checks reference behavior.",
        tradeoff: "Soft references are not a bounded cache policy. Do not predict when a weak or phantom reference will be enqueued, and do not use a collector to decide when scarce external resources are released.",
        diagram: [["Strong", "An ordinary root path retains the object"], ["Soft and weak", "Weaker references have collector-specific clearing rules under their API contracts"], ["Phantom", "Notification only · get returns null"]],
      },
      {
        title: "Diagnose retention and close resources",
        intro: "A Java memory leak often means the program still reaches objects it no longer needs. Typical retainers include unbounded caches, listeners, queued work and thread-local state in long-lived workers. GC cannot infer that a reachable object is obsolete.",
        example: "For a local JVM, use jcmd with the target process ID to confirm VM.version. Thread.print helps investigate blocked work. A class histogram can show which types grow, while a heap dump and retention paths can explain which objects still own them.",
        tradeoff: "Diagnostics have different documented costs. A single histogram does not prove a leak. Compare representative observations and verify eviction, listener removal or thread-local cleanup. Close owned handles with try-with-resources even when the wrapper may later become unreachable.",
      },
    ],
    summary: ["Loading, linking and initialization have different triggers.", "Frames explain results without specifying native object placement.", "Follow retaining paths and distinguish eligibility from collection time.", "Use explicit ownership for resources and measurements for diagnosis."],
  },
  fixtures,
  exercises: [
    { id: "initialization-variant", variants: [
      { title: "Seeded prediction · Load only", mode: "output", fixture: "load", prompt: "Predict every line when the class is requested without initialization.", recallPrompt: "Does loading a class always execute its static block?", recallAnswer: "No. Loading and initialization are distinct, and this call disables initialization." },
      { title: "Seeded prediction · Read the constant", mode: "output", fixture: "constant", prompt: "Predict every line when the caller reads the compile-time constant.", recallPrompt: "Does reading a constant variable initialize its declaring class?", recallAnswer: "No. The caller can use the constant value directly." },
      { title: "Seeded prediction · Invoke the method", mode: "output", fixture: "active", prompt: "Predict every line when the caller actively invokes Report.add.", recallPrompt: "When does an active static invocation initialize the declaring class?", recallAnswer: "Before execution of the method if its declaring class has not yet been initialized." },
    ] },
    { id: "lost-root", variants: [{
      title: "Predict · Evict a cache entry", mode: "output", fixture: "evicted", prompt: "Predict the sorted set still reached after eviction.",
      explanation: "The modeled entry and payload cycle lacks any path from a root.", recallPrompt: "Can an isolated cycle be collected?", recallAnswer: "Yes. A graph of objects with no retaining path need not remain alive because of its own internal references.",
    }] },
    { id: "request-root", variants: [{
      title: "Debug · Eviction does not remove the request path", mode: "output", fixture: "secondRoot", prompt: "Predict the reachable set while the request root still refers to the entry.",
      explanation: "Eviction removes the cache's edge. The active request is a second source of reachability.", recallPrompt: "Why can an evicted value still be reachable?", recallAnswer: "A different object or live computation can retain it.",
    }] },
    { id: "reference-contract", variants: [{
      title: "Predict · Inspect references without waiting for GC", mode: "output", fixture: "referenceApi", prompt: "Predict the three boolean results. The weak lookup compares with a still-needed object.",
      explanation: "The weak reference gets the live object, phantom get always returns null, and explicit clear removes the weak reference.", recallPrompt: "Can PhantomReference.get return its original referent?", recallAnswer: "No. It always returns null.",
    }] },
    { id: "diagnostic-choice", variants: [{
      title: "Debug · Confirm a retaining path", mode: "choice", prompt: "A histogram shows an entry class growing after sustained traffic. Which next check can explain why those entries remain reachable?",
      options: ["Inspect retaining paths in a heap dump", "Measure only the size of the .class files", "Assume a forced collection proves there is no leak"],
      expected: "Inspect retaining paths in a heap dump", explanation: "Paths to roots show owners. A growing type count is a signal to investigate.", recallPrompt: "Which evidence distinguishes growth from a retaining path?", recallAnswer: "A histogram counts types, while a heap graph shows the objects that retain instances.",
    }] },
    { id: "runtime-interview", variants: [{
      title: "Interview · A cache grows during the day", mode: "response", prompt: "Investigate a service retaining report objects after requests complete.",
      followUps: ["Which paths could keep a report alive?", "How would you distinguish transient growth from accumulation?", "What can you promise about releasing a file handle?"],
      recallPrompt: "Why is resource ownership independent of reachability?", recallAnswer: "A resource needs deterministic release by its owner, regardless of when its Java wrapper becomes unreachable.",
    }] },
    { id: "runtime-rubric", variants: [{
      title: "Self-assess · Separate two models", mode: "rubric", prompt: "Rate your JVM explanation and diagnostic plan.",
      options: ["Explained bytecode, retention and evidence", "Explained only part of the model", "Need another attempt"],
      followUps: ["Distinguished loading from initialization.", "Identified an actual retaining path.", "Avoided promises about layout or timing."],
      recallPrompt: "Which invariants belong to the JVM specification?", recallAnswer: "The abstract machine and bytecode behavior, with freedom over layouts, collectors and execution strategies.",
    }] },
  ],
} satisfies StandardLesson;
