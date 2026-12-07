import { coreLessonCatalog } from "./coreCatalog.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function closeTrace(name: string, configure: string, output: string) {
  return runExample(name, `import java.io.IOException;
class ${name} {
    record Resource(String name, boolean failClose) implements AutoCloseable {
        static Resource open(String name, boolean failOpen, boolean failClose) throws IOException {
            if (failOpen) throw new IOException("open:" + name);
            System.out.println("opened:" + name);
            return new Resource(name, failClose);
        }
        @Override public void close() throws IOException {
            System.out.println("closed:" + name);
            if (failClose) throw new IOException("close:" + name);
        }
    }
    static void export(boolean failBody, boolean failSecondOpen, boolean failClose) {
        try (var first = Resource.open("A", false, failClose);
             var second = Resource.open("B", failSecondOpen, failClose)) {
            System.out.println("body");
            if (failBody) throw new IOException("body failure");
        } catch (IOException ex) {
            System.out.println("primary=" + ex.getMessage());
            for (var suppressed : ex.getSuppressed()) System.out.println("suppressed=" + suppressed.getMessage());
        }
    }
    public static void main(String[] args) { export(${configure}); }
}`, output);
}

const fixtures = {
  success: closeTrace("SuccessfulExport", "false, false, false", "opened:A\nopened:B\nbody\nclosed:B\nclosed:A"),
  bodyAndClose: closeTrace("ExportWithSuppression", "true, false, true",
    "opened:A\nopened:B\nbody\nclosed:B\nclosed:A\nprimary=body failure\nsuppressed=close:B\nsuppressed=close:A"),
  failedAcquisition: closeTrace("ExportAcquisitionFailure", "false, true, true", "opened:A\nclosed:A\nprimary=open:B\nsuppressed=close:A"),
  catchOrder: rejectExample("UnreachableSpecificCatch", `import java.io.IOException;
class UnreachableSpecificCatch {
    static void run() {
        try { throw new IOException("read"); }
        catch (Exception ex) { System.out.println("general"); }
        catch (IOException ex) { System.out.println("specific"); }
    }
}`, "compiler.err.except.already.caught"),
  leak: runExample("SkippedClose", `import java.io.IOException;
class SkippedClose {
    static final class Export implements AutoCloseable {
        boolean closed;
        void write() throws IOException { throw new IOException("storage unavailable"); }
        @Override public void close() { closed = true; }
    }
    public static void main(String[] args) {
        var owned = new Export();
        try {
            owned.write();
            owned.close();
        } catch (IOException ex) {
            System.out.println("closed=" + owned.closed);
        }
    }
}`, "closed=false"),
  finallyReturn: runExample("MaskingFinally", `class MaskingFinally {
    static String status() {
        try { throw new IllegalStateException("write failed"); }
        finally { return "looks successful"; }
    }
    public static void main(String[] args) { System.out.println(status()); }
}`, "looks successful"),
  cause: runExample("TranslateExportFailure", `import java.io.IOException;
class TranslateExportFailure {
    static final class ExportFailure extends Exception {
        ExportFailure(String message, Throwable cause) { super(message, cause); }
    }
    static void export() throws ExportFailure {
        try { throw new IOException("storage unavailable"); }
        catch (IOException ex) { throw new ExportFailure("export failed", ex); }
    }
    public static void main(String[] args) {
        try { export(); }
        catch (ExportFailure ex) {
            System.out.println(ex.getMessage());
            System.out.println(ex.getCause().getMessage());
        }
    }
}`, "export failed\nstorage unavailable"),
};

export const coreExceptions = {
  ref: coreLessonCatalog.exceptions.ref,
  heading: "Close what you own and preserve the failure.",
  description: "Trace propagation, reverse-order closure and suppressed errors through a failing export.",
  prerequisiteRefs: [coreLessonCatalog.interfaces.ref],
  content: {
    id: "java-exceptions-and-resources", version: 1, title: coreLessonCatalog.exceptions.title, javaRelease: 21, license: "MIT",
    prerequisites: "Read an interface and a constructor. The examples introduce throw, catch and AutoCloseable.",
    objectives: ["Describe checked and unchecked exceptions and how a handler is selected.", "Keep cleanup and ownership explicit with try-with-resources.", "Distinguish the primary exception, its cause and suppressed exceptions."],
    sources: [
      ["JLS 21 `11 · Exceptions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html"],
      ["JLS 21 `14.20 · Try, finally and try-with-resources", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20"],
      ["Java 21 AutoCloseable API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/AutoCloseable.html"],
      ["Java 21 Throwable API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html"],
    ],
    stages: [
      {
        title: "Follow a failure to its handler",
        intro: "throw transfers control to the first compatible catch in the active try, or propagates to a caller. Checked exceptions generally must be caught or declared. RuntimeException and Error subtypes are unchecked. That distinction affects compiler checking, while recovery still depends on the operation and caller.",
        example: "IOException can propagate through an export method declared with throws. If the service catches an IOException and calls it an ExportFailure, the custom exception can carry domain context and preserve the original cause.",
        tradeoff: "Catch the failures you can handle or translate. Put specific catch clauses before a broader one that can catch them. Ignoring an error or catching every Throwable can turn unexpected failure into an apparently successful response.",
        diagram: [["Throw", "Leave the current control path"], ["Handler", "First compatible catch handles it"], ["Propagation", "No matching catch in the current call → caller"]],
      },
      {
        title: "Make ownership and closure explicit",
        intro: "A resource may hold a file descriptor, socket or another scarce capability. If your method acquires and owns it, arrange to close it on all relevant paths. Accepting a borrowed resource need not transfer ownership. Document who closes it.",
        example: "owned.write() can throw before a subsequent close statement. Declare an owned AutoCloseable in try-with-resources so cleanup runs after normal or abrupt completion. Java can also use an already declared final or effectively final variable as a resource.",
        tradeoff: "If a factory throws before returning the handle, it remains responsible for its own partial acquisition. For a borrowed stream, closing it inside a helper can break the caller's next read.",
      },
      {
        title: "Trace close order and suppression",
        intro: "Resources initialize left to right and close in reverse order. If later acquisition fails, earlier resources that initialized successfully still close. When the body throws and closure also throws, the body failure remains primary and the later close failures are suppressed.",
        example: "When resource B cannot open, A still closes. If A throws during cleanup, inspect getSuppressed on the acquisition error to see both failures. When the body succeeds and several closes throw, the first closing failure is primary.",
        tradeoff: "A cause explains why a new exception was raised. A suppressed exception records another failure that occurred while preserving the primary failure. Retain both when diagnosing an export.",
        experiment: {
          title: "Resource ownership trace", prompt: "Predict the ordered events, including which exception stays primary.", assumptions: "Handles represent in-memory test resources. No actual files or sockets are opened.",
          cases: [
            { label: "Successful export", fixture: "success", choices: ["opened:A\nopened:B\nbody\nclosed:B\nclosed:A", "opened:B\nopened:A\nbody\nclosed:A\nclosed:B"], answer: "opened:A\nopened:B\nbody\nclosed:B\nclosed:A", steps: [["Acquire", "Open A, then B"], ["Body", "No error"], ["Close", "Close B first, then A"]] },
            { label: "Body and both closes fail", fixture: "bodyAndClose", choices: [
              "opened:A\nopened:B\nbody\nclosed:B\nclosed:A\nprimary=body failure\nsuppressed=close:B\nsuppressed=close:A",
              "opened:A\nopened:B\nbody\nclosed:B\nclosed:A\nprimary=close:B\nsuppressed=body failure\nsuppressed=close:A",
            ], answer: "opened:A\nopened:B\nbody\nclosed:B\nclosed:A\nprimary=body failure\nsuppressed=close:B\nsuppressed=close:A", steps: [["Body", "Records the primary failure"], ["Close", "B and then A fail"], ["Catch", "The two closing exceptions are suppressed in close order"]] },
            { label: "Second resource fails to open", fixture: "failedAcquisition", choices: ["opened:A\nclosed:A\nprimary=open:B\nsuppressed=close:A", "opened:A\nclosed:A\nprimary=close:A\nsuppressed=open:B"], answer: "opened:A\nclosed:A\nprimary=open:B\nsuppressed=close:A", steps: [["Acquire", "A opens. B throws before opening."], ["Close", "Only A needs closing"], ["Catch", "Keep B's acquisition failure primary"]] },
          ],
        },
      },
      {
        title: "Keep finally from masking the outcome",
        intro: "finally normally runs when control leaves a matching try or catch, even during a return or exception. If finally itself completes abruptly, such as by returning or throwing, its outcome can replace the earlier one. It is not a guarantee of cleanup after a process crash.",
        example: "A return in finally can turn an exception from a write into a success message. Keep finally focused on unavoidable cleanup for resources that cannot use try-with-resources.",
        tradeoff: "At boundaries, translate errors to suitable outcomes with useful context. Retry only when the failure is transient and an operation can be repeated safely. Report at the layer responsible for handling the failure.",
      },
    ],
    summary: ["Catch specific, actionable exceptions before broader ones.", "Define the owner and close every successfully acquired owned handle.", "Keep the primary, cause and suppressed failures distinguishable.", "Avoid returning or blindly throwing from finally."],
  },
  fixtures,
  exercises: [
    { id: "close-variant", variants: [
      {
        title: "Seeded prediction · Reverse-order closure",
        mode: "output",
        fixture: "success",
        prompt: "Predict all five events when both handles open and the body succeeds.",
        explanation: "Close visits the resources in the reverse order of acquisition.",
        recallPrompt: "If A, B, C open successfully, in what order do they close?",
        recallAnswer: "C, B, A.",
      },
      {
        title: "Seeded prediction · Multiple failures",
        mode: "output",
        fixture: "bodyAndClose",
        prompt: "Predict every event when the body and both closes throw.",
        explanation: "The body stays primary and both closing failures become suppressed.",
        recallPrompt: "Where do close failures go when the body already threw?",
        recallAnswer: "They are attached as suppressed exceptions to the primary exception.",
      },
      {
        title: "Seeded prediction · Partial acquisition",
        mode: "output",
        fixture: "failedAcquisition",
        prompt: "Predict every event when the second acquisition throws.",
        explanation: "A is closed, but B never finishes initialization.",
        recallPrompt: "Who closes an earlier successfully opened resource when a later initializer fails?",
        recallAnswer: "Try-with-resources closes the earlier resource before propagating the acquisition failure.",
      },
    ] },
    { id: "catch-order", variants: [{
      title: "Debug · A catch cannot run",
      mode: "choice",
      fixture: "catchOrder",
      prompt: "Which edit makes the specific handler reachable while retaining a fallback?",
      options: ["Put IOException before Exception", "Put IOException after finally", "Use a second Exception catch"],
      expected: "Put IOException before Exception",
      explanation: "The broad handler already catches all IOException instances.",
      recallPrompt: "Which handler runs when several catches could match?",
      recallAnswer: "The first compatible one. More specific handlers must precede catches that already cover them.",
    }] },
    { id: "owned-leak", variants: [{
      title: "Debug · A failure bypasses close",
      mode: "output",
      fixture: "leak",
      prompt: "Does the fake exporter report closed=true or closed=false?",
      explanation: "The failing write exits the try before the explicit close call.",
      recallPrompt: "How can a caller guarantee cleanup after a throwing write in this example?",
      recallAnswer: "Use the owned exporter as a resource in try-with-resources.",
    }] },
    { id: "finally-mask", variants: [{
      title: "Debug · A return hides a failure",
      mode: "output",
      fixture: "finallyReturn",
      prompt: "Which message reaches stdout from status?",
      explanation: "An abrupt return from finally replaces the exception that was propagating.",
      recallPrompt: "Why avoid control transfers from finally?",
      recallAnswer: "They can discard the earlier result or failure.",
    }] },
    { id: "cause-chain", variants: [{
      title: "Predict · Preserve the translation cause",
      mode: "output",
      fixture: "cause",
      prompt: "Predict the outer failure message and the cause message.",
      explanation: "The custom checked exception adds domain context and links the original IOException.",
      recallPrompt: "How is a cause different from a suppressed close failure?",
      recallAnswer: "The cause motivated the translation. The suppressed exception happened alongside a primary failure.",
    }] },
    { id: "failure-interview", variants: [{
      title: "Interview · Export safely through two handles",
      mode: "response",
      prompt: "Design an export that borrows a stream but acquires its own database cursor.",
      followUps: ["Who closes each handle?", "What happens if acquiring the cursor fails?", "What context do you preserve if writing and closing both fail?"],
      recallPrompt: "Who owns cleanup for a borrowed handle?",
      recallAnswer: "The party that retains ownership, unless the contract explicitly transfers it.",
    }] },
    { id: "failure-rubric", variants: [{
      title: "Self-assess · Explain propagation and closure",
      mode: "rubric",
      prompt: "Rate the clarity of your exception and cleanup design.",
      options: ["Defended ownership and two competing failures", "Covered one failure path", "Need another attempt"],
      followUps: ["Named the closing order.", "Preserved the primary failure.", "Explained when to catch or propagate."],
      recallPrompt: "When should a layer translate an exception?",
      recallAnswer: "When it exposes a different abstraction and can preserve the underlying diagnosis.",
    }] },
  ],
} satisfies StandardLesson;
