import { coreLessonCatalog, type CoreLessonReference } from "../learning/coreCatalog.js";
import { coreLessons } from "../learning/coreLessons.js";
import { resolveStandardExercise, runExample } from "../learning/standardLesson.js";
import { type BankQuestion, seedRank } from "./bank.js";
import { coreCapstoneRef } from "./contract.js";

const scenario = "A receipt delivery service accepts a draft, validates it, sends a receipt through a pluggable channel and publishes the outcome. Each request has a deadline. The service owns its shared executor.";
type Choice = readonly [title: string, prompt: string, answer: string, distractor: string, distractor: string, explanation: string, mistake: string];
type Section = {
  topic: CoreLessonReference;
  reuse: readonly [exercise: string, seed?: number];
  basics: readonly [Choice, Choice];
  advanced: Choice;
  practical: Choice | {
    title: string; prompt: string; fixture: keyof typeof coreCaseFixtures; explanation: string; mistake: string;
  };
  discussion: readonly [prompt: string, reference: string, first: string, second: string, third: string];
  selfAssess?: true;
};
const jls = "https://docs.oracle.com/javase/specs/jls/se21/html/";
const api = "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/";

export const coreCaseFixtures = {
  snapshot: {
    ...runExample("ReceiptSnapshot", `import java.util.*;
class ReceiptSnapshot {
    record Receipt(List<String> lines) {
        Receipt { lines = List.copyOf(lines); }
    }
    static Receipt freeze(List<String> draft) {
        var receipt = new Receipt(draft);
        draft.add("tracking");
        draft = new ArrayList<>();
        return receipt;
    }
    public static void main(String[] args) {
        var draft = new ArrayList<>(List.of("item"));
        var receipt = freeze(draft);
        System.out.println(receipt.lines());
        System.out.println(draft);
    }
}`, "[item]\n[item, tracking]"),
    sourceUrls: [jls + "jls-8.html#jls-8.10.4", jls + "jls-15.html#jls-15.12.4.5", api + "java/util/List.html#copyOf(java.util.Collection)"],
  },
  failedDelivery: {
    ...runExample("ReceiptSendFailure", `import java.io.IOException;
class ReceiptSendFailure {
    static class Channel implements AutoCloseable {
        @Override public void close() throws IOException {
            throw new IOException("close");
        }
    }
    static void deliver() throws IOException {
        try (var channel = new Channel()) {
            throw new IOException("send");
        }
    }
    public static void main(String[] args) {
        try {
            deliver();
        } catch (IOException cause) {
            System.out.println(cause.getMessage());
            System.out.println(cause.getSuppressed()[0].getMessage());
        }
    }
}`, "send\nclose"),
    sourceUrls: [jls + "jls-14.html#jls-14.20.3", api + "java/lang/Throwable.html#getSuppressed()"],
  },
  stopDelivery: {
    ...runExample("ReceiptCancel", `import java.util.concurrent.*;
class ReceiptCancel {
    static final class Channel implements AutoCloseable {
        private final CountDownLatch closed;
        Channel(CountDownLatch closed) { this.closed = closed; }
        @Override public void close() { closed.countDown(); }
    }
    public static void main(String[] args) throws Exception {
        var opened = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var closed = new CountDownLatch(1);
        var task = new FutureTask<Void>(() -> {
            try (var channel = new Channel(closed)) {
                opened.countDown();
                release.await();
                return null;
            }
        });
        try (var executor = Executors.newSingleThreadExecutor()) {
            executor.execute(task);
            try {
                if (!opened.await(5, TimeUnit.SECONDS)) throw new AssertionError("not opened");
                System.out.println(task.cancel(true));
                if (!closed.await(5, TimeUnit.SECONDS)) throw new AssertionError("not closed");
                System.out.println("channel closed");
                try {
                    task.get();
                } catch (CancellationException cancelled) {
                    System.out.println("no result");
                }
            } finally {
                release.countDown();
            }
        }
    }
}`, "true\nchannel closed\nno result"),
    sourceUrls: [api + "java/util/concurrent/FutureTask.html#cancel(boolean)", api + "java/util/concurrent/CountDownLatch.html", jls + "jls-14.html#jls-14.20.3"],
  },
};

const sections: readonly Section[] = [
  {
    topic: coreLessonCatalog.values.ref, reuse: ["unassigned-local"],
    basics: [
      ["Parameter rebinding", "A method sets its String parameter to null. The caller holds a non-null local reference and ignores the return value. What is true after a normal return?", "The caller still has its reference", "The caller's local now contains null", "The String has been mutated", "The argument's reference value was copied to the parameter.", "Confusing assignment to the parameter with assignment to the caller's local."],
      ["Aliases", "Two variables hold the same mutable draft. What is the consequence of changing a field through one variable?", "The other variable can observe the change to that same object", "The other variable owns an automatic copy", "Only the first variable changes its reference", "Both references name the same object. The assignment updates the object.", "Confusing variable identity with object identity."],
    ],
    advanced: ["A nullable retry count", "Which change safely substitutes zero for a null Integer retry count before arithmetic?", "Use count == null ? 0 : count.intValue()", "Use count + 0", "Assign count directly to an int first", "The conditional selects the null branch without unboxing the null reference.", "Assuming unboxing converts null to zero."],
    practical: { title: "Freeze the receipt and keep the draft", fixture: "snapshot", prompt: "Predict the two printed lists after the handler freezes a draft, edits it and rebinds its local parameter.", explanation: "The constructor copies the original list structure before the mutation. The caller and method initially share the draft. Rebinding the parameter leaves the caller's reference alone.", mistake: "Treating pass-by-value as a defensive copy or expecting rebinding to replace the caller's variable." },
    discussion: ["Explain how a handler can return a normalized argument while still allowing the caller to keep the original.", "Distinguish the parameter value, callers that share the same object and any snapshot returned by the handler.", "What if the fields contain mutable elements?", "Where should a null input be handled?", "Which test distinguishes mutation from rebinding?"],
  },
  {
    topic: coreLessonCatalog.records.ref, reuse: ["compact-constructor"],
    basics: [
      ["Constructor invariant", "Where should a receipt with a strictly positive amount reject zero if every successfully constructed instance must be valid?", "In the constructor", "Only in toString", "Only in one caller after creation", "A constructor can stop an invalid instance from being returned.", "Checking an invariant only on paths that some callers use."],
      ["Reference component", "A record has a List<String> component and assigns a mutable input list directly. What can change afterward?", "The list contents through an alias", "The record component field can be reassigned through its accessor", "Nothing reachable from the record can change", "A final reference prevents field reassignment. It does not freeze what it refers to.", "Equating final fields with deep immutability."],
    ],
    advanced: ["Mutable elements", "A constructor uses List.copyOf on List<MutableLine>. What else is needed to preserve quantities after callers mutate the original elements?", "Capture each line's required values into immutable elements", "Wrap the copied list in Collections.unmodifiableList", "Declare the constructor private without copying any elements", "A structural copy can still share element references. A stable snapshot needs independent values.", "Testing only additions and removals while overlooking element mutation."],
    practical: ["Validate amount and currency together", "An immutable receipt requires positive cents and a currency. Callers can supply either missing or invalid data. Which API keeps partially initialized receipts out of the workflow?", "Require both values at construction and reject invalid combinations", "Expose public writable fields and validate after delivery", "Use a static field shared by all receipts to record validity", "Validate the whole combination at the ownership boundary.", "Protecting individual fields while allowing an invalid combination."],
    discussion: ["Review a proposed receipt record that exposes a mutable list through its accessor.", "Check constructor inputs, object invariants and the representation handed back to clients.", "Design one mutation test for input aliases.", "What changes if the elements themselves can change?", "Explain how your test proves the receipt remains valid."], selfAssess: true,
  },
  {
    topic: coreLessonCatalog.interfaces.ref, reuse: ["constructor-dispatch"],
    basics: [
      ["Program to a contract", "What lets a delivery service use a production sender or an in-memory test sender without changing its algorithm?", "Depend on a sender interface and receive an implementation", "Extend both sender implementations", "Declare every sender method static in the service", "Composition lets a caller supply behavior that meets the service contract.", "Coupling orchestration to a concrete transport."],
      ["Class versus instance behavior", "Which dispatch mechanism chooses a concrete implementation when an interface-typed reference invokes an overridden instance method?", "Runtime dispatch on the receiver", "The reference variable name", "The leftmost implements clause", "Instance method overriding uses the runtime receiver after compile-time method resolution.", "Confusing selection of an overload with dispatch to an override."],
    ],
    advanced: ["Two defaults", "A class inherits unrelated default methods with the same signature. There is no superclass implementation. What resolves the conflict?", "Implement a compatible override in the class", "Reorder the implements list", "Make the method static in the implementing class", "A concrete override can choose or combine inherited behavior. Declaration order does not resolve the conflict.", "Assuming Java chooses the first listed interface."],
    practical: ["Add sender tracing", "You need timing around email and SMS sends without changing protocols or creating one subclass per sender. Which design fits?", "Wrap the sender interface and delegate inside the wrapper", "Add a timestamp to every sender subclass and require inheritance", "Move all protocol steps into one switch in the service", "A wrapper implements the same contract and delegates, so timing composes independently.", "Inheriting for an orthogonal feature that only needs delegation."],
    discussion: ["Design a sender contract that separates formatting, transport and retry policy.", "Give the orchestration code a small explicit boundary. Preserve causes and let test senders follow the same contract.", "Where do checked failures become domain outcomes?", "How would a fake verify one send per claim?", "Who owns a delegate supplied by the caller?"],
  },
  {
    topic: coreLessonCatalog.enums.ref, reuse: ["missing-branch"],
    basics: [
      ["Closed state set", "The service has exactly DRAFT, READY and SENT states. What gives those values their own compile-time type?", "A DeliveryState enum", "Arbitrary strings stored in Object", "A writable integer that accepts any number", "Enum constants belong to one declared type, making invalid literal values harder to introduce.", "Representing a closed domain with unconstrained values."],
      ["Sealed result models", "What does a sealed interface directly restrict?", "Which types can directly implement or extend it", "The values every method can return", "Whether permitted implementations can hold mutable fields", "A sealed declaration restricts direct subtypes. Each permitted subtype still has its own design constraints.", "Assuming sealing implies immutability."],
    ],
    advanced: ["Open branch", "A sealed outcome permits one non-sealed interface for plugins. What may a plugin do under ordinary access rules?", "Implement the non-sealed branch", "Implement the sealed outcome directly without permission", "Never introduce a new outcome subtype", "The root restricts direct branches. Its non-sealed branch deliberately reopens extension beneath it.", "Conflating direct subtypes with all descendants."],
    practical: ["Durable outcome representation", "The service must keep reading stored receipt statuses after enum constants are reordered. Which representation is safest among these options?", "Use explicit stable codes with a policy for unknown codes", "Persist ordinal values", "Persist the current display label and localize it in place", "Ordinals depend on declaration order. A stable external code preserves meaning across internal changes.", "Treating ordinal as an external identifier."],
    discussion: ["Review a closed model for sent, retryable and rejected outcomes where each outcome carries different data.", "Check the exhaustiveness strategy, the data each outcome requires and the external version boundary.", "Where should retry delay live?", "How does an older reader handle a future outcome?", "Which producer and parser tests would you pair?"], selfAssess: true,
  },
  {
    topic: coreLessonCatalog.strings.ref, reuse: ["unicode-cut"],
    basics: [
      ["Receipt ID equality", "Two separately constructed non-null String objects hold identical receipt IDs. Which comparison tests content?", "first.equals(second)", "first == second", "first.hashCode() == second.hashCode() alone", "String.equals compares the character sequence. Identity and hash equality answer different questions.", "Relying on identity or hashes alone for content equality."],
      ["An immutable text value", "A String method returns a trimmed value. What is true of the original String?", "Its contents are unchanged", "Its contents change if referenced by only one variable", "It mutates when the return value is ignored", "Strings are immutable. Keep the returned value when the normalized form is required.", "Expecting a transformation method to edit its receiver."],
    ],
    advanced: ["Meaning of a length limit", "A network field limits UTF-8 bytes. Which assertion measures the specified unit for a valid Unicode receipt label?", "Check label.getBytes(StandardCharsets.UTF_8).length", "Check label.length()", "Check label.codePointCount(0, label.length())", "UTF-8 bytes, UTF-16 code units and Unicode code points can have different counts.", "Using the host string length as a protocol byte count."],
    practical: ["Keep empty trailing data", "An input format has exactly three pipe-separated fields, with no escaping. A blank third field is valid. What can parse the fields without dropping it?", "Use split with an escaped pipe and a negative limit, then validate the count", "Use the default split against an escaped pipe", "Use split at any run of punctuation", "A negative limit retains trailing empty fields. Escaping makes the pipe literal in the regular expression.", "Dropping an intentionally empty field during validation."],
    discussion: ["Design validation for a human-facing label and a UTF-8 receipt header.", "Make the units explicit. Preserve the original or normalize only according to a documented policy.", "Which tests involve supplementary code points or combining marks?", "What is the protocol's invalid-input policy?", "How would you handle display truncation separately?" ],
  },
  {
    topic: coreLessonCatalog.exceptions.ref, reuse: ["catch-order"],
    basics: [
      ["Handle or declare", "A method calls an operation declared to throw IOException. The caller cannot handle the failure locally. What must its ordinary method declaration allow?", "Declare IOException or an appropriate supertype", "Nothing because all exceptions are unchecked", "Declare only NullPointerException", "Checked exceptions that may escape must be handled or declared.", "Treating every exception as unchecked."],
      ["Owned resource", "A helper opens a private channel used only during one send. What ensures that its close is attempted when the operation throws?", "Wrap that channel in try-with-resources", "Close it only after printing success", "Wait for GC", "Try-with-resources attempts to close owned resources on scope exit.", "Making cleanup depend on the successful path."],
    ],
    advanced: ["Keep the failing cause", "A public boundary should translate a checked I/O failure into DeliveryException. How can it retain the original diagnostic chain?", "Construct DeliveryException with the IOException as its cause", "Save only the original message in an unrelated String", "Create a success result with an error message", "The cause preserves the original exception and its diagnostic context.", "Discarding the causal exception during translation."],
    practical: { title: "A send fails and closing fails", fixture: "failedDelivery", prompt: "Predict the two printed messages when both the send body and channel close throw.", explanation: "The send exception remains primary. The close exception is suppressed on it.", mistake: "Replacing the failure from the send with the cleanup failure." },
    discussion: ["Review a two-channel delivery attempt that acquires the first channel successfully and then fails to open the second.", "Check the acquisition boundary and explain which failures leave a resource to be closed.", "Which exception becomes primary if closing also fails?", "How do you preserve that evidence through translation?", "Which branch needs a test with an injected close failure?"], selfAssess: true,
  },
  {
    topic: coreLessonCatalog.lambdas.ref, reuse: ["capture-reassignment"],
    basics: [
      ["Transform when present", "What does map do when applied to Optional.empty() with a valid mapping function?", "Returns an empty Optional without calling the function", "Calls the function with null", "Throws NoSuchElementException", "map invokes its mapper only on a present value.", "Treating absence as a null input to the mapper."],
      ["Shape of a rule", "Which Java functional interface describes a rule accepting a Receipt and returning a boolean?", "Predicate<Receipt>", "Supplier<Receipt>", "Consumer<Receipt>", "Predicate takes an argument and tests it. A Supplier has no input and a Consumer returns no result.", "Choosing a functional type based on its name instead of its signature."],
    ],
    advanced: ["A mutable capture", "A lambda captures an effectively final local List variable. What restriction applies to the captured variable itself?", "The local binding cannot be reassigned, while operations may mutate the list", "The list is guaranteed immutable", "The binding and list are always thread-safe", "Effective finality concerns the local binding. It supplies no lock or immutability for the captured object.", "Assuming capture automatically creates a safe snapshot."],
    practical: ["Fallback transport lookup", "A remote lookup should run only if the local Optional<Channel> is empty. Which expression matches that policy?", "local.orElseGet(() -> lookupRemote())", "local.orElse(lookupRemote())", "local.map(channel -> lookupRemote()).get()", "The supplier in orElseGet is invoked only on absence. An argument to orElse is evaluated before the call.", "Performing an expensive fallback even on a hit."],
    discussion: ["Design a lookup API that reports a missing route separately from a network failure.", "An empty Optional can express absence. Transport failure needs its own cause or typed outcome.", "When should the fallback run?", "Where does a transformation returning an Optional need flattening?", "Which tests distinguish missing, found and failed?" ],
  },
  {
    topic: coreLessonCatalog.jvm.ref, reuse: ["initialization-variant", 2],
    basics: [
      ["Class file versus native code", "What does javac normally produce for Java source?", "Class files with JVM instructions and metadata", "A native binary for the current CPU only", "A fixed heap snapshot", "javac targets class files. A JVM may later interpret or compile instructions as it executes them.", "Expecting javac to dictate native layout or JIT decisions."],
      ["Live after return", "A method returns after storing an object in a long-lived cache reachable from a root. What does method return imply?", "The cache path can keep the object reachable", "The object must be collected immediately", "The object is still reachable only through the ended frame", "Reachability depends on all live retaining paths.", "Equating one frame's lifetime with object lifetime."],
    ],
    advanced: ["Class initialization boundary", "What can normally read a static final primitive constant variable without triggering its declaring class's initialization?", "Reading the compile-time constant by name", "Invoking a static method declared by that class for the first time", "Constructing an instance of that class for the first time", "The class initialization rules exempt reading a constant variable. Ordinary active calls and construction can trigger initialization.", "Confusing all references to a class with active initialization."],
    practical: ["Retained receipt payloads", "A receipt cache grows under steady traffic. Which evidence can identify objects that still retain payloads after delivery?", "Inspect paths to roots in a heap dump of the local reproduction", "Read only the average request duration", "Call System.gc once and use the duration as proof", "Heap retaining paths can identify actual owners. Timing alone gives no ownership evidence.", "Treating a GC request as proof of collection or retention."],
    discussion: ["Investigate a cache that still owns sent receipts after deadlines have passed.", "Identify the retaining path, compare live workload observations and define an ownership or eviction rule.", "What does a histogram tell you?", "How would a second retaining path change your conclusion?", "Which facts depend on JVM specification versus one HotSpot run?" ],
  },
  {
    topic: coreLessonCatalog.visibility.ref, reuse: ["increment-variant", 0],
    basics: [
      ["A complete update", "Which statement about a volatile int total and total++ is correct?", "Its individual accesses do not make the entire increment atomic", "The increment becomes one atomic action", "Every thread gets a separate volatile field", "The increment reads, computes and writes. Two threads may still use the same old value.", "Conflating visibility with a compound atomic update."],
      ["Monitor matching", "Which pair creates the relevant monitor ordering edge for a shared receipt state?", "An unlock followed by a later lock on the same monitor", "An unlock of any monitor followed by a lock of another", "Two unrelated workers yielding", "The unlock orders subsequent acquisition of the same monitor.", "Protecting reads and writes with different guards."],
    ],
    advanced: ["Coherent pair", "An invariant couples receipt status and version. The states must be read as a coherent pair. Which design meets that requirement?", "Guard both read and write paths with the same lock around both fields", "Make each field atomic and read them independently", "Add a fixed delay between the two reads", "A common lock can protect the pair as one logical unit. Independent operations allow intermediate combinations.", "Protecting individual accesses while exposing a broken multi-field invariant."],
    practical: ["Prevent opposite-order deadlock", "One operation locks receipt then account, and another locks account then receipt. Both need both guards. Which change addresses the cycle?", "Enforce one common acquisition order on both paths", "Use distinct private locks for each call", "Increase every waiting interval", "A common order prevents cycles among participating paths.", "Relying on changes in timing while retaining opposite acquisition orders."],
    discussion: ["Review a publication design for an immutable receipt and its terminal state.", "Identify the shared state, one publication edge and the contract that keeps changes coherent.", "Which action happens-before the read?", "Where would separate atomic fields still allow a broken pair?", "Design a latch-controlled test for the smallest incorrect interleaving."], selfAssess: true,
  },
  {
    topic: coreLessonCatalog.executors.ref, reuse: ["cancellation-variant", 0],
    basics: [
      ["Caller timeout", "A timed Future.get throws TimeoutException. What does that establish by itself?", "This wait ended without a result", "The task has stopped", "The executor has shut down", "A timeout ends the caller's wait. Cancelling work is a separate action.", "Treating an observer's deadline as worker termination."],
      ["Submission versus shutdown", "Which action asks an ExecutorService to stop taking new work while allowing accepted tasks to execute?", "shutdown()", "get() on one result", "cancel(true) on one future", "Orderly shutdown closes submissions and allows accepted work to finish.", "Confusing a task's future with executor ownership."],
    ],
    advanced: ["Compose dependent work", "A stage must call a function that returns CompletableFuture<Receipt>. Which combinator yields one stage of Receipt without nesting?", "thenCompose", "thenApply without a subsequent flatten", "thenRun", "thenCompose flattens a dependent stage. thenApply would normally wrap the returned future as its value.", "Building a nested future then treating outer completion as receipt delivery."],
    practical: { title: "Cancel a delivery and observe cleanup", fixture: "stopDelivery", prompt: "Predict the three printed lines when the handler cancels a running receipt send that is waiting on the release latch.", explanation: "The opening latch establishes a started task. FutureTask attempts an interrupt and the interruptible wait throws. Try-with-resources closes the channel, and the separate closed latch confirms cleanup.", mistake: "Treating the cancelled future as proof that the channel has already closed." },
    discussion: ["Review a service that handles many waiting sends but has only twenty transport connections.", "Check deadlines, a separate resource limit and ownership. Treat a cancelled result and completed cleanup as different states.", "Where would per-task virtual threads help?", "What confirms worker cleanup after a timeout?", "What happens if a remote side effect succeeded before local cancellation?" ], selfAssess: true,
  },
];

function buildGroup(section: Section): BankQuestion[] {
  const { topic, basics, advanced, practical, discussion, selfAssess } = section;
  const lesson = coreLessons.find((item) => item.ref === topic)!;
  const sourceUrls = lesson.content.sources.map(([, url]) => url);
  const identity = (key: string) => "q" + seedRank(13, coreCapstoneRef + "/" + topic + "/" + key).toString(36);
  function choice(key: string, role: BankQuestion["role"], row: Choice, prefix = ""): BankQuestion {
    const [title, prompt, expected, distractorA, distractorB, explanation, mistake] = row;
    return { id: identity(key), topic, role, title, mode: "choice", prompt: prefix + prompt,
      expected, options: [expected, distractorA, distractorB], explanation, mistake, sourceUrls };
  }
  const [exercise, seed = 0] = section.reuse;
  const reused = resolveStandardExercise(lesson, exercise, seed);
  if (!reused?.expected) throw new Error("An interview reuse must be scorable: " + topic + "/" + exercise);
  const [prompt, explanation, ...followUps] = discussion;
  const context = scenario + "\n\n";
  let caseQuestion: BankQuestion;
  if ("fixture" in practical) {
    const fixture = coreCaseFixtures[practical.fixture];
    if (fixture.expected.compile !== "success") throw new Error("A practical output fixture must compile.");
    caseQuestion = {
      id: identity("case"), topic, role: "case", title: practical.title, mode: "output", prompt: context + practical.prompt,
      source: fixture.source, expected: fixture.expected.output, explanation: practical.explanation, mistake: practical.mistake,
      sourceUrls: fixture.sourceUrls,
    };
  } else {
    caseQuestion = choice("case", "case", practical, context);
  }
  return [
    choice("foundation", "foundation", basics[0]),
    { ...reused, id: identity("verified"), topic, role: "advanced", sourceUrls,
      from: { exercise, seed }, explanation: reused.explanation ?? reused.recallAnswer, mistake: reused.recallAnswer },
    caseQuestion,
    { id: identity("discussion"), topic, role: "follow-up", title: "Receipt service · " + lesson.content.title,
      mode: selfAssess ? "rubric" : "response", prompt: context + prompt, explanation,
      options: selfAssess ? ["I can explain the contract and verify the edge cases", "I can explain part of the design", "I need another attempt"] : undefined,
      followUps, sourceUrls },
    choice("foundation-alternative", "foundation", basics[1]),
    choice("advanced", "advanced", advanced),
  ];
}

export const coreQuestionGroups = sections.map(buildGroup);
export const coreQuestionBank = coreQuestionGroups.flat();
