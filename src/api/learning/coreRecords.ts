import { coreLessonCatalog } from "./coreCatalog.js";
import { rejectExample, runExample, type StandardLesson } from "./standardLesson.js";

function policyFixture(name: string, body: string, output: string) {
  return runExample(name, `import java.util.*;
class ${name} {
    record Policy(List<String> tags) {
        Policy { ${body} }
    }
    public static void main(String[] args) {
        var input = new ArrayList<>(List.of("read"));
        var policy = new Policy(input);
        input.add("write");
        try {
            policy.tags().add("admin");
            System.out.println("add worked");
        } catch (UnsupportedOperationException ex) {
            System.out.println("add rejected");
        }
        System.out.println(policy.tags());
    }
}
`, output);
}

const fixtures = {
  shared: policyFixture("SharedPolicy", "", "add worked\n[read, write, admin]"),
  wrapped: policyFixture("WrappedPolicy", "tags = Collections.unmodifiableList(tags);", "add rejected\n[read, write]"),
  copied: policyFixture("SnapshotPolicy", "tags = List.copyOf(tags);", "add rejected\n[read]"),
  accepted: runExample("AcceptedQuota", `class AcceptedQuota {
    static final class Quota {
        private int remaining;
        Quota(int units) {
            if (units < 0) throw new IllegalArgumentException("negative quota");
            this.remaining = units;
        }
        boolean reserve(int units) {
            if (units <= 0 || units > remaining) return false;
            remaining -= units;
            return true;
        }
    }
    public static void main(String[] args) {
        var quota = new Quota(3);
        System.out.println(quota.reserve(2));
        System.out.println(quota.reserve(2));
        System.out.println(quota.remaining);
    }
}
`, "true\nfalse\n1"),
  rejected: runExample("RejectedQuota", `class RejectedQuota {
    record Quota(int units) {
        Quota { if (units < 0) throw new IllegalArgumentException("negative quota"); }
    }
    public static void main(String[] args) {
        try {
            System.out.println(new Quota(-1).units());
        } catch (IllegalArgumentException ex) {
            System.out.println("invalid quota");
        }
        System.out.println(new Quota(0).units());
    }
}
`, "invalid quota\n0"),
  shadow: runExample("ShadowedField", `class ShadowedField {
    private int limit;
    ShadowedField(int limit) { limit = limit; }
    public static void main(String[] args) {
        System.out.println(new ShadowedField(5).limit);
    }
}
`, "0"),
  staticMember: runExample("InstanceAndClassFields", `class InstanceAndClassFields {
    private static int created;
    private final int label;
    InstanceAndClassFields() { label = ++created; }
    public static void main(String[] args) {
        var a = new InstanceAndClassFields();
        var b = new InstanceAndClassFields();
        System.out.println(a.label + "/" + b.label + "/" + InstanceAndClassFields.created);
    }
}
`, "1/2/2"),
  compact: rejectExample("CompactFieldAssignment", `record CompactFieldAssignment(String id) {
    CompactFieldAssignment { this.id = id.trim(); }
}
`, "compiler.err.cant.assign.val.to.var"),
  privateField: rejectExample("PrivateFieldAccess", `class AccessGuard {
    private int credits = 4;
}
class PrivateFieldAccess {
    static int read(AccessGuard guard) { return guard.credits; }
}
`, "compiler.err.report.access"),
  nested: runExample("SharedPolicyElement", `import java.util.*;
class SharedPolicyElement {
    static class Tag {
        String label = "read";
    }
    record Policy(List<Tag> tags) {
        Policy { tags = List.copyOf(tags); }
    }
    public static void main(String[] args) {
        var tag = new Tag();
        var input = new ArrayList<>(List.of(tag));
        var saved = new Policy(input);
        input.clear();
        tag.label = "write";
        System.out.println(saved.tags().size() + "/" + saved.tags().getFirst().label);
    }
}
`, "1/write"),
  componentEquality: runExample("NormalizedRecord", `class NormalizedRecord {
    record Request(String id, int priority) {
        Request {
            id = id.strip();
            if (id.isEmpty()) throw new IllegalArgumentException("missing ID");
        }
    }
    public static void main(String[] args) {
        Request incoming = new Request(" job-9 ", 3);
        Request retry = new Request("job-9", 3);
        Request changed = new Request("job-9", 4);
        System.out.println(incoming.id());
        System.out.println(incoming.equals(retry));
        System.out.println(retry.equals(changed));
    }
}
`, "job-9\ntrue\nfalse"),
};

const seedVariants = (["shared", "wrapped", "copied"] as const).map((fixture) => ({
  title: "Seeded prediction · Protect a policy record", mode: "output" as const, fixture,
  prompt: "Predict the two lines after both callers try to add a tag.",
  explanation: {
    shared: "The record references the caller's mutable list. Both additions affect one list.",
    wrapped: "The accessor cannot add through the unmodifiable wrapper. The original caller keeps a mutable reference to the backing list.",
    copied: "The record owns an unmodifiable snapshot of references to immutable strings. Later edits to the source list do not change it.",
  }[fixture],
  recallPrompt: "When does an unmodifiable collection still show outside changes?",
  recallAnswer: "An unmodifiable view can share backing storage with a mutable collection. A shallow copy stops structural aliasing but can still share mutable elements.",
}));

export const coreRecords = {
  ref: coreLessonCatalog.records.ref,
  heading: "Keep object state valid.",
  description: "Build constructors that enforce rules and API boundaries that keep callers from changing accepted state.",
  prerequisiteRefs: [coreLessonCatalog.values.ref],
  content: {
    id: "java-classes-and-records", version: 1, title: coreLessonCatalog.records.title, javaRelease: 21, license: "MIT",
    prerequisites: "Complete Values, References and Method Calls or explain assignments, aliasing and method calls. Familiarity with List helps when comparing policy snapshots.",
    objectives: [
      "Explain classes, instances, constructors and static versus instance members.",
      "Choose access boundaries and preserve an invariant through every state change.",
      "Use a record for value-oriented data and defensively handle mutable components.",
      "Predict constructor errors, validate boundaries and explain shallow versus deep immutability.",
    ],
    sources: [
      ["Java SE 21 JLS `6.6 · Access control", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html#jls-6.6"],
      ["Java SE 21 JLS `8 · Classes and record classes", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html"],
      ["Java SE 21 JLS `12.5 · Instance creation", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.5"],
      ["Java SE 21 Record", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html"],
      ["Java SE 21 List.copyOf", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)"],
      ["Java SE 21 Collections.unmodifiableList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html#unmodifiableList(java.util.List)"],
      ["OpenJDK 21 Record source", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/lang/Record.java"],
    ],
    stages: [
      {
        title: "Separate class rules and instance state",
        intro: "A class declares fields, methods and how instances start. An object is one instance. An instance field belongs to its object. A static field belongs to the loaded class. An instance method has a receiver and can use this. A static method has no implicit receiver.",
        example: "Every reservation can have its own label while a static demonstration counter tracks instances created in one loaded class. A constructor initializes a new instance. Its name matches the class and it has no return type. A compiler-supplied no-argument constructor exists for an ordinary class only when the class declares no constructors.",
        tradeoff: "Shared static state can couple unrelated calls and tests. A static counter alone provides neither thread safety nor uniqueness across processes. Use class-level functions for behavior that needs no instance state.",
        diagram: [["Class", "Reservation · one static counter per loaded class"], ["Object A", "Instance label 1"], ["Object B", "Instance label 2"]],
      },
      {
        title: "Guard the invariant at every boundary",
        intro: "An invariant is a rule that valid object state must satisfy. A quota must stay non-negative. Validate constructor inputs before exposing the object, and preserve the rule after each public operation. Encapsulation directs changes through behavior with checks.",
        example: "Keep remaining quota private. Reject negative initial units. reserve rejects invalid requests and leaves state unchanged when there is insufficient quota. A constructor that writes limit = limit changes no field when the parameter shadows it. Use this.limit when assigning the field.",
        tradeoff: "Use private for internal members, no modifier for package access, and public for the intended API. Protected also supports access by subclasses outside the package under additional rules. A public setter can bypass the invariant unless it validates the change. Private fields alone do not stop callers editing a referenced object that escapes.",
        experiment: {
          title: "Quota object-state trace",
          prompt: "Predict the behavior at construction and after each operation.",
          assumptions: "The runs are single-threaded. State labels show logical values. They give no guarantee about safe concurrent updates.",
          cases: [
            { label: "Reserve from three units", fixture: "accepted", choices: ["true\nfalse\n1", "true\ntrue\n-1", "false\nfalse\n3"], answer: "true\nfalse\n1",
              steps: [["Construct", "remaining = 3"], ["Reserve 2", "Accepted · remaining = 1"], ["Reserve 2 again", "Rejected · remaining stays 1"]] },
            { label: "Reject invalid construction", fixture: "rejected", choices: ["invalid quota\n0", "-1\n0", "invalid quota\ninvalid quota"], answer: "invalid quota\n0",
              steps: [["Request −1", "Constructor throws before returning a Quota"], ["Request 0", "Zero is valid · new state holds 0"]] },
            { label: "Shadow a field accidentally", fixture: "shadow", choices: ["0", "5"], answer: "0",
              steps: [["Before the constructor body", "field limit = 0 · parameter limit = 5"], ["After limit = limit", "parameter limit = 5 · the field stays 0"]] },
          ],
        },
      },
      {
        title: "Design for ownership and immutability",
        intro: "An immutable object's observable state cannot change after construction. A final reference cannot be rebound, but the object it refers to can still be mutable. Defend mutable inputs and accessors at the boundaries you own.",
        example: "Copy a mutable list when storing it. If it contains mutable elements, copy the relevant values into immutable elements as well. For an array, consider copying on input and output. An unmodifiable view blocks edits through that view while the backing list stays shared.",
        tradeoff: "Copying costs work and memory, and it changes ownership expectations. Document whether an API returns a live view, a shallow snapshot or immutable values. Validate the captured data used by the object so later changes to a caller's source cannot invalidate it.",
        diagram: [["Shared list", "Caller and object → same list"], ["Shallow snapshot", "Separate lists → shared mutable elements"], ["Immutable values", "Stable structure → stable values"]],
      },
      {
        title: "Build value records with honest guarantees",
        intro: "A record declares components in its header and has a private final field for each one. Java supplies component accessors, a canonical constructor, equals, hashCode and toString when the corresponding members are not explicitly declared. A compact constructor can validate or normalize its implicit parameters before the compiler assigns the fields.",
        example: "Policy can store List.copyOf(tags) in a compact constructor. Since the elements are immutable strings, this prevents outside mutations of the tags. A record of List<MutableTag> still shares each element after a shallow list copy.",
        tradeoff: "Records suit transparent data carriers. A class can be a better choice when the public interface should hide or diverge from the representation, or when the object owns a mutable lifecycle. Records do not freeze component contents or make deep copies.",
        experiment: {
          title: "Policy record ownership trace",
          prompt: "The caller adds write to the original list, then tries to add admin through the record accessor. Predict the printed lines.",
          assumptions: "Tags are immutable strings and are never null in this experiment. Each run starts with an independent input list.",
          cases: [
            { label: "Store the input reference", fixture: "shared", choices: ["add worked\n[read, write, admin]", "add rejected\n[read, write]", "add rejected\n[read]"], answer: "add worked\n[read, write, admin]",
              steps: [["Construct", "policy.tags and input refer to one mutable list"], ["Change the input", "Both see read and write"], ["Use the accessor", "admin is added to the shared list"]] },
            { label: "Wrap the input", fixture: "wrapped", choices: ["add worked\n[read, write, admin]", "add rejected\n[read, write]", "add rejected\n[read]"], answer: "add rejected\n[read, write]",
              steps: [["Construct", "policy holds an unmodifiable view backed by input"], ["Change the input", "The view still sees write"], ["Use the accessor", "The view rejects add"]] },
            { label: "Copy the input", fixture: "copied", choices: ["add worked\n[read, write, admin]", "add rejected\n[read, write]", "add rejected\n[read]"], answer: "add rejected\n[read]",
              steps: [["Construct", "policy captures an unmodifiable snapshot"], ["Change the input", "Only the original list sees write"], ["Use the accessor", "The snapshot rejects add"]] },
          ],
        },
      },
    ],
    summary: [
      "Use a constructor to establish rules and methods to maintain them.",
      "Separate class-wide state from individual object state.",
      "For mutable inputs, make ownership and copying deliberate.",
      "Record component fields are final. A reference component can still share mutable data.",
    ],
  },
  fixtures,
  exercises: [
    { id: "class-fields", variants: [{
      title: "Predict · Instance and class fields", mode: "output", fixture: "staticMember",
      prompt: "Predict the two labels and the class counter, separated by slashes.", explanation: "The static field is shared by instances of this loaded class. Each label is set once on that instance.",
      recallPrompt: "What is shared when two objects have a static and an instance field?", recallAnswer: "The static field is class-wide. Each object has its own instance field.",
    }] },
    { id: "policy-variant", variants: [seedVariants[0], seedVariants[1], seedVariants[2]] },
    { id: "constructor-shadow", variants: [{
      title: "Debug · The constructor forgets its input", mode: "output", fixture: "shadow",
      prompt: "Predict the printed limit. Explain which binding is assigned.", explanation: "Both names refer to the parameter. The int field keeps its default zero value. Assign this.limit = limit to initialize the field.",
      recallPrompt: "How do you write the assignment when a parameter shadows an instance field?", recallAnswer: "Qualify the field with this, such as this.limit = limit.",
    }] },
    { id: "compact-constructor", variants: [{
      title: "Debug · Normalize a record component", mode: "choice", fixture: "compact",
      prompt: "What change makes this compact canonical constructor legal?", options: ["Assign id = id.trim() and let Java initialize the field", "Remove the final modifier from the generated component field", "Declare the constructor static"],
      expected: "Assign id = id.trim() and let Java initialize the field", explanation: "A compact constructor may assign an implicit parameter. It cannot assign the record component field directly.",
      recallPrompt: "When are record component fields assigned in a compact constructor?", recallAnswer: "After the body completes normally, the compiler initializes them from their possibly normalized parameters.",
    }] },
    { id: "private-access", variants: [{
      title: "Predict · Access a private credit balance", mode: "choice", fixture: "privateField",
      prompt: "Will read() in the separate top-level class compile?", options: ["No, the field is private to its enclosing top-level class", "Yes, the classes share a source file", "Yes, every int is public"],
      expected: "No, the field is private to its enclosing top-level class", explanation: "A shared file or package does not grant private access to a different top-level class.",
      recallPrompt: "How can a type expose a credit balance without exposing its fields?", recallAnswer: "Keep the state private and publish a read method or a snapshot with a defined contract.",
    }] },
    { id: "shared-record-element", variants: [{
      title: "Debug · A copied list still shares an element", mode: "output", fixture: "nested",
      prompt: "Predict the snapshot's size and first label separated by a slash.", explanation: "The list structure is independent, but both callers hold the original mutable Tag.",
      recallPrompt: "What would make the example deeply immutable?", recallAnswer: "Capture immutable tag values before storing them, along with a stable container.",
    }] },
    { id: "record-equality", variants: [{
      title: "Predict · Normalize an ID before comparing records", mode: "output", fixture: "componentEquality",
      prompt: "Predict the ID accessor and both equality results.", explanation: "The compact constructor normalizes the parameter before the field is initialized. Generated equals considers both components, including priority.",
      recallPrompt: "Does generated record equality ignore a component a domain wants to treat as metadata?", recallAnswer: "No. Default equality considers every component. Use a dedicated identity type when the domain's idea of equality depends on fewer fields.",
    }] },
    { id: "invariant-interview", variants: [{
      title: "Interview · Design a safe quota API", mode: "response",
      prompt: "Design a quota for a job submission service. A quota never goes below zero and malformed input must leave existing state intact.",
      followUps: ["Where does the constructor establish the rule?", "How will you prove a rejected reserve keeps state unchanged?", "If clients need snapshots, what belongs in a record and what must it copy?"],
      explanation: "Separate the mutable domain object from a snapshot value, and specify how each boundary protects the invariant.",
      recallPrompt: "Which operations must preserve remaining >= 0?", recallAnswer: "All constructors and public operations that can alter or expose state.",
    }] },
    { id: "invariant-rubric", variants: [{
      title: "Self-assess · Review your object boundary", mode: "rubric",
      prompt: "Rate your own explanation of the quota and snapshot design.",
      options: ["Defended construction, updates and ownership", "Defended some of the boundaries", "Need another attempt"],
      followUps: ["Named a testable invariant.", "Checked invalid construction and rejected updates.", "Explained structural and element ownership."],
      recallPrompt: "Why doesn't marking a field final guarantee an immutable object?", recallAnswer: "Final forbids rebinding that field. It does not prevent mutations through a reference the field holds.",
    }] },
  ],
} satisfies StandardLesson;
