import { coreLessonCatalog } from "./coreCatalog.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function dispatch(name: string, receiver: string, output: string) {
  return runExample(name, `class ${name} {
    interface Channel {
        default String send() { return "default"; }
    }
    static final class Email implements Channel {
        @Override public String send() { return "email"; }
    }
    static final class Wrapper implements Channel {
        private final Channel delegate;
        Wrapper(Channel delegate) { this.delegate = delegate; }
        @Override public String send() { return "audit:" + delegate.send(); }
    }
    static final class Fallback implements Channel {}
    public static void main(String[] args) {
        Channel channel = ${receiver};
        System.out.println(channel.send());
    }
}`, output);
}

const fixtures = {
  defaultChannel: dispatch("ChannelDefault", "new Fallback()", "default"),
  overrideChannel: dispatch("ChannelOverride", "new Email()", "email"),
  delegateChannel: dispatch("ChannelDelegation", "new Wrapper(new Email())", "audit:email"),
  earlyDispatch: {
    className: "DispatchDuringConstruction",
    source: `class DispatchDuringConstruction {
    abstract static class Base {
        Base() {
            System.out.println("base constructor");
            prepare();
        }
        abstract void prepare();
    }
    static final class Mailer extends Base {
        private final String sender = "reports".strip();
        @Override void prepare() { System.out.println(sender.length()); }
    }
    public static void main(String[] args) { new Mailer(); }
}`,
    expected: { compile: "success", warnings: [], output: "base constructor", exception: "java.lang.NullPointerException" },
  },
  conflict: rejectExample("CompetingDefaults", `interface Csv { default String format() { return "csv"; } }
interface Json { default String format() { return "json"; } }
class CompetingDefaults implements Csv, Json {}`, "compiler.err.types.incompatible"),
  precedence: runExample("ClassMethodWins", `class ClassMethodWins {
    interface Format { default String name() { return "interface"; } }
    abstract static class Job {
        protected final String id;
        Job(String id) { this.id = id; }
        public String name() { return "class:" + id; }
    }
    static final class Export extends Job implements Format {
        Export(String id) { super(id); }
    }
    public static void main(String[] args) {
        Format format = new Export("R1");
        System.out.println(format.name());
    }
}`, "class:R1"),
} satisfies StandardLesson["fixtures"];

export const coreInterfaces = {
  ref: coreLessonCatalog.interfaces.ref,
  heading: "Choose which behavior can vary.",
  description: "Trace overridden and default methods, then design an API that delegates to interchangeable implementations.",
  prerequisiteRefs: [coreLessonCatalog.values.ref, coreLessonCatalog.records.ref],
  content: {
    id: "java-interfaces-and-composition", version: 1, title: coreLessonCatalog.interfaces.title, javaRelease: 21, license: "MIT",
    prerequisites: "Read a constructor, a method call and a reference assignment. The two Foundations lessons cover these skills.",
    objectives: ["Separate the declared type from the run-time receiver.", "Explain overriding, default methods and initialization order.", "Choose an abstraction and preserve the caller's contract when adding behavior."],
    sources: [
      ["JLS 21 `8.4.8 · Inheritance and overriding", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.8"],
      ["JLS 21 `9.4.1 · Inherited interface methods", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.4.1"],
      ["JLS 21 `12.5 · Object construction", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.5"],
      ["JLS 21 `15.12 · Invocation and run-time dispatch", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12"],
    ],
    stages: [
      {
        title: "Separate the contract from the receiver",
        intro: "An interface describes operations that a client can call. Abstraction lets a client work with those operations without depending on how each implementation works. A variable declared as Channel can refer to an Email instance. The declared type participates in selecting a method signature. An overridden instance method is selected using the run-time receiver.",
        example: "A notification service can send through Email or a fake Channel in tests. The caller's reference type stays Channel while the implementation changes. Use @Override to catch misspelled signatures. Static methods can be hidden and overload selection uses compile-time types.",
        tradeoff: "Polymorphism helps when multiple implementations honor the same meaning of send. A new implementation that silently drops messages can break callers despite matching the signature.",
        diagram: [["Caller", "Channel reference"], ["Receiver", "Email object"], ["Dispatch", "Email.send implementation"]],
      },
      {
        title: "Predict overrides and defaults",
        intro: "An abstract class cannot be instantiated directly. It can hold instance state, initialize it in a constructor and share partial behavior. A class has one direct superclass and may implement several interfaces. Interface defaults provide shared method bodies without adding per-instance state.",
        example: "If a class inherits a suitable concrete implementation from its superclass, it takes precedence over an interface default. If two unrelated defaults conflict, the class must resolve the conflict, for example by overriding and explicitly selecting a direct superinterface implementation.",
        tradeoff: "Use an abstract class when a common implementation and invariant belong together. Use an interface when callers need a capability shared by otherwise unrelated classes. Defaults must remain valid for existing implementations.",
        experiment: {
          title: "Dispatch and delegation trace", prompt: "Predict the output for each Channel implementation.", assumptions: "Every scenario calls the same instance method through the Channel type.",
          cases: [
            { label: "Default channel", fixture: "defaultChannel", choices: ["default", "email", "audit:email"], answer: "default", steps: [["Method", "No override is present"], ["Output", "Use the inherited interface default"]] },
            { label: "Email override", fixture: "overrideChannel", choices: ["default", "email", "audit:email"], answer: "email", steps: [["Receiver", "Email implements Channel"], ["Output", "Dispatch to Email.send"]] },
            { label: "Audited delegate", fixture: "delegateChannel", choices: ["default", "email", "audit:email"], answer: "audit:email", steps: [["Receiver", "Wrapper.send runs"], ["Delegate", "Email.send returns email"], ["Output", "Wrapper prefixes the delegate result"]] },
          ],
        },
      },
      {
        title: "Keep construction safe",
        intro: "A superclass constructor runs before the subclass's instance field initializers. An overridable call from that constructor still uses dynamic dispatch. The override can observe subclass fields before they have their initialized values.",
        example: "If a base constructor calls prepare() and Mailer.prepare reads sender.length(), sender can still be null. Validate base state directly and perform subclass-dependent setup after construction.",
        tradeoff: "Inheritance promises a subtype relationship and makes base-class changes matter to subclasses. Avoid making overridable hooks essential to construction. Verify initialization order with a test that creates the actual subtype.",
      },
      {
        title: "Design for change with composition",
        intro: "Composition gives an object a collaborator. Delegation forwards some work to it. A wrapper can add logging, retries or metrics while the underlying sender handles delivery. Depending on the Channel interface lets the caller choose or replace that sender.",
        example: "Start with a sender interface that exposes delivery only. Put metrics in a wrapper and inject the sender. Add a new channel without editing the workflow that calls send, provided it preserves documented error and delivery semantics.",
        tradeoff: "These choices illustrate single responsibility, open for extension, substitutability, interface segregation and dependency inversion. Use them to discuss concrete reasons to change and client needs. A tiny stable implementation may need no extra interface.",
      },
    ],
    summary: ["An instance receiver chooses an override of the selected method.", "Resolve competing defaults explicitly.", "Keep overridable methods out of initialization-sensitive constructors.", "Use delegation for independent behavior and test the contract of every implementation."],
  },
  fixtures,
  exercises: [
    { id: "channel-variant", variants: [
      {
        title: "Seeded prediction · A default channel",
        mode: "output",
        fixture: "defaultChannel",
        prompt: "Which line does a channel without an override print?",
        explanation: "Fallback inherits the interface method.",
        recallPrompt: "When is an interface default inherited?",
        recallAnswer: "When there is no applicable class method or more specific override and defaults do not conflict.",
      },
      {
        title: "Seeded prediction · An overridden channel",
        mode: "output",
        fixture: "overrideChannel",
        prompt: "Which line does a Channel pointing to an Email print?",
        explanation: "The receiver is an Email.",
        recallPrompt: "Does the declared interface force its default at run time?",
        recallAnswer: "No. Instance dispatch uses the receiver's override of the selected signature.",
      },
      {
        title: "Seeded prediction · A delegated channel",
        mode: "output",
        fixture: "delegateChannel",
        prompt: "Which line prints after the wrapper delegates?",
        explanation: "The wrapper invokes the email implementation and prefixes its result.",
        recallPrompt: "What changes independently when behavior is delegated?",
        recallAnswer: "A caller can supply a new collaborator that satisfies the same contract.",
      },
    ] },
    { id: "constructor-dispatch", variants: [{
      title: "Debug · An override runs too early",
      mode: "choice",
      fixture: "earlyDispatch",
      prompt: "What happens when main creates Mailer?",
      options: ["Prints base constructor, then throws NullPointerException", "Prints base constructor and 7", "Compilation rejects calling an abstract method from a constructor"],
      expected: "Prints base constructor, then throws NullPointerException",
      explanation: "Dynamic dispatch reaches the override before sender's initializer runs.",
      recallPrompt: "Why is calling an overridable method from a constructor risky?",
      recallAnswer: "An override can run while subclass state still holds default values.",
    }] },
    { id: "default-conflict", variants: [{
      title: "Debug · Two inherited defaults",
      mode: "choice",
      fixture: "conflict",
      prompt: "How can CompetingDefaults compile with both interfaces?",
      options: ["Override format and resolve the competing defaults", "Switch the order of the implements list", "Add a static format method"],
      expected: "Override format and resolve the competing defaults",
      explanation: "Unrelated defaults with the same signature are ambiguous.",
      recallPrompt: "What can resolve two unrelated defaults?",
      recallAnswer: "Provide a compatible overriding instance method and explicitly choose or combine behavior.",
    }] },
    { id: "class-precedence", variants: [{
      title: "Predict · Choose between class and interface",
      mode: "output",
      fixture: "precedence",
      prompt: "Which name is printed by the exporter?",
      explanation: "Export inherits a public class implementation that takes priority over the default.",
      recallPrompt: "What takes precedence over an interface default here?",
      recallAnswer: "The inherited concrete superclass implementation.",
    }] },
    { id: "extension-choice", variants: [{
      title: "Design · Add retries to a sender",
      mode: "choice",
      prompt: "Every sender should support the same retry policy while retaining its own delivery implementation. Which design keeps retry rules in one place?",
      options: ["Wrap and delegate to the sender interface", "Repeat the retry implementation in each concrete sender", "Require callers to branch on each sender class"],
      expected: "Wrap and delegate to the sender interface",
      explanation: "A shared wrapper can implement one policy without binding the client to concrete senders.",
      recallPrompt: "What must a retry wrapper preserve?",
      recallAnswer: "Documented delivery and failure semantics, including when retries are safe.",
    }] },
    { id: "design-interview", variants: [{
      title: "Interview · Extend notification delivery",
      mode: "response",
      prompt: "Design delivery for email and SMS with observability and a fake sender for tests.",
      followUps: ["Which abstraction does the workflow depend on?", "Where do you implement retries?", "What must a new sender guarantee so existing callers continue to work?"],
      recallPrompt: "Name one change a wrapper should absorb.",
      recallAnswer: "Delivery metrics can change without altering the workflow or sender implementation.",
    }] },
    { id: "design-rubric", variants: [{
      title: "Self-assess · Review an extension",
      mode: "rubric",
      prompt: "Rate how explicitly your design communicates ownership of delivery and policy.",
      options: ["Defined both contracts and their failure semantics", "Defined the main contract", "Need another attempt"],
      followUps: ["Separated delivery and cross-cutting policy.", "Named a substitution invariant.", "Explained construction and testing."],
      recallPrompt: "How does interface segregation help callers?",
      recallAnswer: "Each caller depends on the smallest role it needs rather than unrelated operations.",
    }] },
  ],
} satisfies StandardLesson;
