import { coreLessonCatalog } from "./coreCatalog.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function report(name: string, payment: string, output: string) {
  return runExample(name, `class ${name} {
    sealed interface Payment permits Approved, Declined, Pending {}
    record Approved(int cents) implements Payment {}
    record Declined(String reason) implements Payment {}
    record Pending(String token) implements Payment {}
    static String report(Payment payment) {
        return switch (payment) {
            case Approved(int cents) when cents >= 10_000 -> "review:" + cents;
            case Approved(int cents) -> "ship:" + cents;
            case Declined(String reason) -> "deny:" + reason;
            case Pending(String token) -> "wait:" + token;
        };
    }
    public static void main(String[] args) {
        System.out.println(report(${payment}));
    }
}`, output);
}

const fixtures = {
  approval: report("PaymentApproval", "new Approved(9999)", "ship:9999"),
  limit: report("PaymentLimit", "new Approved(10_000)", "review:10000"),
  delay: report("PaymentDelay", 'new Pending("P9")', "wait:P9"),
  transitions: runExample("OrderTransitions", `class OrderTransitions {
    enum State {
        CREATED("new"), PAID("paid"), SHIPPED("sent"), CANCELLED("void");
        private final String code;
        State(String code) { this.code = code; }
        String code() { return code; }
        boolean canMoveTo(State next) {
            return switch (this) {
                case CREATED -> next == PAID || next == CANCELLED;
                case PAID -> next == SHIPPED;
                case SHIPPED, CANCELLED -> false;
            };
        }
    }
    public static void main(String[] args) {
        System.out.println(State.PAID.code());
        System.out.println(State.PAID.canMoveTo(State.SHIPPED));
        System.out.println(State.CANCELLED.canMoveTo(State.PAID));
    }
}`, "paid\ntrue\nfalse"),
  missingCase: rejectExample("ForgetWorkflowBranch", `class ForgetWorkflowBranch {
    sealed interface Result permits Ready, Blocked {}
    record Ready(String id) implements Result {}
    record Blocked(String reason) implements Result {}
    static String describe(Result result) {
        return switch (result) {
            case Ready(String id) -> id;
        };
    }
}`, "compiler.err.not.exhaustive"),
  nullSelector: runExample("UnknownOrderState", `class UnknownOrderState {
    enum State { CREATED, PAID }
    static String describe(State state) {
        return switch (state) {
            case CREATED -> "new";
            case PAID -> "paid";
        };
    }
    public static void main(String[] args) {
        try { System.out.println(describe(null)); }
        catch (NullPointerException ex) { System.out.println("missing state"); }
    }
}`, "missing state"),
  extension: runExample("WorkflowExtension", `class WorkflowExtension {
    abstract static sealed class Task permits Batch, Plugin {
        private final String id;
        Task(String id) {
            if (id.isBlank()) throw new IllegalArgumentException("blank ID");
            this.id = id;
        }
        final String label() { return kind() + ":" + id; }
        abstract String kind();
    }
    static final class Batch extends Task {
        Batch(String id) { super(id); }
        @Override String kind() { return "batch"; }
    }
    abstract static non-sealed class Plugin extends Task {
        Plugin(String id) { super(id); }
    }
    static final class Retry extends Plugin {
        Retry(String id) { super(id); }
        @Override String kind() { return "retry"; }
    }
    public static void main(String[] args) {
        System.out.println(new Batch("R9").label());
        System.out.println(new Retry("R9").label());
    }
}`, "batch:R9\nretry:R9"),
};

export const coreEnums = {
  ref: coreLessonCatalog.enums.ref,
  heading: "Put the valid alternatives in the type.",
  description: "Model order transitions and payment results, then let an exhaustive Java 21 switch expose missing branches.",
  prerequisiteRefs: [coreLessonCatalog.records.ref, coreLessonCatalog.interfaces.ref],
  content: {
    id: "java-enums-and-sealed-models", version: 1, title: coreLessonCatalog.enums.title, javaRelease: 21, license: "MIT",
    prerequisites: "Read a class, an interface, a constructor and a small record. You will meet the switch pattern syntax in the examples.",
    objectives: ["Model a finite set of states with an enum and explicit transitions.", "Use sealed hierarchies for variants that carry different data.", "Predict exhaustive matching, guards and null behavior in Java 21."],
    sources: [
      ["JLS 21 `8.9 · Enum classes", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.9"],
      ["JLS 21 `9.1.4 · Permitted direct subtypes", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.1.4"],
      ["JLS 21 `14.11 · Switch blocks and exhaustiveness", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.11"],
      ["JLS 21 `14.30 · Patterns", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.30"],
      ["Java 21 Enum API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Enum.html"],
    ],
    stages: [
      {
        title: "Give each order state a type",
        intro: "An enum declares a fixed set of named instances. Each constant can carry constructor data and share methods. A variable of the enum type accepts those values or null. It cannot accept an arbitrary status string.",
        example: "Order state constants can carry explicit wire codes. A transition method can admit CREATED to PAID and PAID to SHIPPED while rejecting a move from CANCELLED to PAID.",
        tradeoff: "The enum makes invalid names unrepresentable inside the service. Transition rules still need to be written and tested. Use explicit persisted codes where compatibility matters. ordinal() is declaration position and can change when constants move.",
        diagram: [["CREATED", "→ PAID or CANCELLED"], ["PAID", "→ SHIPPED"], ["Terminal states", "SHIPPED and CANCELLED have no outgoing moves"]],
      },
      {
        title: "Use sealed types for different payloads",
        intro: "Use an enum for a fixed set of constants. Use a sealed interface or class when each kind can have its own instances and data. A permits clause identifies direct subtypes. They must continue or end the restriction using final, sealed or non-sealed as appropriate. Records are implicitly final.",
        example: "Use a sealed interface with a record per payment variant when approved, declined and pending each carry different data. Use a sealed abstract class when the variants also share state and construction rules, such as a workflow task with a required ID.",
        tradeoff: "The restriction helps when one module owns a closed domain. Permitted types are in the same named module, or in the same package in an unnamed module. A non-sealed branch permits wider extension, and an ordinary interface fits an open provider ecosystem.",
      },
      {
        title: "Handle each variant in an exhaustive switch",
        intro: "The compiler checks that a switch expression covers the selector's non-null alternatives. Type and record patterns match and bind data. A when guard adds a condition. Place the guarded approval before its broader unguarded pattern so smaller approvals still have a branch.",
        example: "At or above 10,000 cents, an approval goes to review. Other approvals can ship. Pending payments carry their token into a wait response. No preview flag is needed for these Java 21 patterns.",
        tradeoff: "For a closed domain, explicit cases let javac expose gaps when a consumer is recompiled after a variant is added. A general default may hide the new case. Handle or validate null deliberately, since exhaustiveness alone does not make null valid.",
        experiment: {
          title: "Payment workflow trace", prompt: "Predict which branch handles the payment at the boundary.", assumptions: "Amounts are integer cents. The selector is one of three non-null permitted variants.",
          cases: [
            { label: "Below the review limit", fixture: "approval", choices: ["ship:9999", "review:9999", "wait:P9"], answer: "ship:9999", steps: [["Type", "Approved binds cents"], ["Guard", "9999 < 10000"], ["Next case", "The unguarded Approved case ships"]] },
            { label: "Exactly at the limit", fixture: "limit", choices: ["ship:10000", "review:10000", "wait:P9"], answer: "review:10000", steps: [["Type", "Approved binds cents"], ["Guard", "10000 >= 10000"], ["Branch", "The guarded case takes priority"]] },
            { label: "Pending settlement", fixture: "delay", choices: ["ship:9999", "review:10000", "wait:P9"], answer: "wait:P9", steps: [["Type", "Pending bypasses approval patterns"], ["Binding", "Bind token P9"], ["Branch", "Wait for settlement"]] },
          ],
        },
      },
      {
        title: "Keep input validation at the boundary",
        intro: "External callers send strings and may send null or unknown values. Map them to a domain type with one explicit policy. After parsing, use the state or variant to decide what operations are allowed.",
        example: "A workflow command can reject unknown status codes before reading the current order. A Declined record can validate a non-blank reason, while the state model still rejects illegal transitions.",
        tradeoff: "Sealing governs which kinds exist. It does not validate record fields, order of events or version compatibility for independently deployed consumers. Test those rules separately.",
      },
    ],
    summary: ["Use explicit codes and transition rules for enums.", "Use sealed variants for alternative payloads.", "Cover each exhaustive switch case and handle null intentionally.", "Validate external codes and payloads before changing state."],
  },
  fixtures,
  exercises: [
    { id: "payment-variant", variants: [
      {
        title: "Seeded prediction · Small approval",
        mode: "output",
        fixture: "approval",
        prompt: "Predict the workflow line for an approval below the review threshold.",
        explanation: "The guard fails, so the next Approved branch runs.",
        recallPrompt: "Does a failed guard reject the selector?",
        recallAnswer: "No. Matching continues with later applicable cases.",
      },
      {
        title: "Seeded prediction · Boundary approval",
        mode: "output",
        fixture: "limit",
        prompt: "Predict the workflow line exactly at the threshold.",
        explanation: "The threshold check is inclusive.",
        recallPrompt: "Which branch handles 10,000 cents?",
        recallAnswer: "The guarded approval branch.",
      },
      {
        title: "Seeded prediction · Pending payment",
        mode: "output",
        fixture: "delay",
        prompt: "Predict the workflow line with a pending token.",
        explanation: "The Pending pattern binds the tracking token.",
        recallPrompt: "What does a record pattern extract?",
        recallAnswer: "The component values matched by its nested patterns.",
      },
    ] },
    { id: "state-edges", variants: [{
      title: "Predict · Check terminal order states",
      mode: "output",
      fixture: "transitions",
      prompt: "Predict the wire code and both transition decisions.",
      explanation: "A paid order may ship. A cancelled order cannot return to paid.",
      recallPrompt: "Why keep transition logic beside an order state?",
      recallAnswer: "It makes allowed edges explicit and testable while leaving storage and authorization separate.",
    }] },
    { id: "missing-branch", variants: [{
      title: "Debug · A new result has no handler",
      mode: "choice",
      fixture: "missingCase",
      prompt: "Which edit covers the missing sealed result while retaining separate outcomes?",
      options: ["Add a Blocked record pattern with its own result", "Reorder the permits clause", "Remove Blocked's record components"],
      expected: "Add a Blocked record pattern with its own result",
      explanation: "Ready alone does not make a switch over Result exhaustive.",
      recallPrompt: "What should you review after adding a permitted variant?",
      recallAnswer: "Recompile consumers and update exhaustive matches, tests and persisted wire compatibility.",
    }] },
    { id: "null-selector", variants: [{
      title: "Debug · Exhaustive does not include null",
      mode: "output",
      fixture: "nullSelector",
      prompt: "What line does the fallback catch print, if any?",
      explanation: "The exhaustive enum switch has no case null, so selecting null throws.",
      recallPrompt: "What if the incoming selector can be null?",
      recallAnswer: "Validate or map null before the switch, or use case null where it is legal and intentional.",
    }] },
    { id: "sealed-extension", variants: [{
      title: "Predict · Extend a permitted workflow branch",
      mode: "output",
      fixture: "extension",
      prompt: "Predict both labels for the sealed class and its plugin branch.",
      explanation: "Batch and Plugin are direct permitted subclasses. Retry extends Plugin, which explicitly reopens its branch, and both paths validate ID in Task.",
      recallPrompt: "Why is Retry absent from Task's permits clause?",
      recallAnswer: "Only direct subclasses appear there. A non-sealed branch permits further subclasses subject to normal access rules.",
    }] },
    { id: "wire-code", variants: [{
      title: "Design · Persist a stable spelling",
      mode: "choice",
      prompt: "A billing store must continue reading states if enum declarations are reordered. Which value should you write?",
      options: ["An explicit, documented wire code", "The ordinal()", "The JVM identity hash code"],
      expected: "An explicit, documented wire code",
      explanation: "A dedicated code survives reordering and gives an explicit rename policy.",
      recallPrompt: "What does ordinal measure?",
      recallAnswer: "A constant's zero-based position in its declaration.",
    }] },
    { id: "workflow-interview", variants: [{
      title: "Interview · Evolve a payment workflow",
      mode: "response",
      prompt: "Model approved, pending and declined payments for checkout.",
      followUps: ["Which data belongs in each case?", "How does the switch change after adding a refunded result?", "How does an older service handle a code it does not recognize?"],
      recallPrompt: "When is a sealed hierarchy a useful boundary?",
      recallAnswer: "When a team owns the alternatives and each may carry different payloads.",
    }] },
    { id: "workflow-rubric", variants: [{
      title: "Self-assess · Review your state model",
      mode: "rubric",
      prompt: "Rate how fully your design covered domain alternatives and external data.",
      options: ["Covered variants, transitions and compatibility", "Covered core states only", "Need another attempt"],
      followUps: ["Named stable wire codes.", "Tested a missing transition and a boundary guard.", "Explained null and future variants."],
      recallPrompt: "Which guarantees come from the type and which are business policy?",
      recallAnswer: "Types constrain alternatives. Validation, transition rules and compatibility remain explicit business policy.",
    }] },
  ],
} satisfies StandardLesson;
