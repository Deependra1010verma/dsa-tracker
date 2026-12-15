import type { JavaTypeFixture } from "../../api/learning/javaGenerics";
import type { TraceExperiment } from "../../api/learning/standardLesson";
import type { IllustratedChapter } from "../film/episodeFilms";
import type { FocusLab } from "./pathContent";

function example(
  className: string,
  source: string,
  output: string,
): JavaTypeFixture {
  return {
    className,
    source,
    expected: { compile: "success", warnings: [], output },
  };
}

const keyClass = `static final class Key {
    final int id;
    int hash;
    Key(int id, int hash) { this.id = id; this.hash = hash; }
    public int hashCode() { return hash; }
    public boolean equals(Object other) {
        return other instanceof Key key && key.id == id && key.hash == hash;
    }
}`;

const senderClasses = `static class Sender {
    String send(Object input) { return "Base:Object"; }
}
static class Email extends Sender {
    @Override String send(Object input) { return "Email:Object"; }
    String send(String input) { return "Email:String"; }
}`;

function counterProgram(
  className: string,
  field: string,
  body: string,
  result: string,
) {
  return `import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.atomic.AtomicInteger;
class ${className} {
    ${field}
    public static void main(String[] args) throws Exception {
        Runnable increment = () -> {
            ${body}
        };
        Thread a = new Thread(increment), b = new Thread(increment);
        a.start(); b.start();
        a.join(); b.join();
        System.out.println(${result});
    }
}`;
}
const fixtures = {
  sameHash: example(
    "SameHash",
    `import java.util.*;
class SameHash {
    ${keyClass}
    public static void main(String[] args) {
        var map = new HashMap<Key, String>();
        map.put(new Key(81, 3), "queued");
        map.put(new Key(82, 3), "sent");
        System.out.println(map.get(new Key(82, 3)));
    }
}`,
    "sent",
  ),
  differentHash: example(
    "DifferentHash",
    `import java.util.*;
class DifferentHash {
    ${keyClass}
    public static void main(String[] args) {
        var map = new HashMap<Key, String>(16);
        map.put(new Key(81, 3), "queued");
        map.put(new Key(82, 19), "sent");
        System.out.println(map.get(new Key(82, 19)));
    }
}`,
    "sent",
  ),
  mutableKey: example(
    "MovedKey",
    `import java.util.*;
class MovedKey {
    ${keyClass}
    public static void main(String[] args) {
        var map = new HashMap<Key, String>();
        var key = new Key(82, 3);
        map.put(key, "sent");
        key.hash = 4;
        System.out.println(map.get(key));
    }
}`,
    "null",
  ),
  virtualDispatch: example(
    "VirtualDispatch",
    `class VirtualDispatch {
    ${senderClasses}
    public static void main(String[] args) {
        Sender receiver = new Email();
        Object payload = "ready";
        System.out.println(receiver.send(payload));
    }
}`,
    "Email:Object",
  ),
  explicitOverload: example(
    "ExplicitOverload",
    `class ExplicitOverload {
    ${senderClasses}
    public static void main(String[] args) {
        Email receiver = new Email();
        String payload = "ready";
        System.out.println(receiver.send(payload));
    }
}`,
    "Email:String",
  ),
  argumentType: example(
    "ArgumentType",
    `class ArgumentType {
    ${senderClasses}
    public static void main(String[] args) {
        Email receiver = new Email();
        Object payload = "ready";
        System.out.println(receiver.send(payload));
    }
}`,
    "Email:Object",
  ),
  wrongOverride: {
    className: "WrongOverride",
    source: `class WrongOverride {
    interface Sender { void send(Object payload); }
    abstract static class Email implements Sender {
        @Override public void send(String payload) {}
    }
}`,
    expected: {
      compile: "error",
      diagnostic: "compiler.err.method.does.not.override.superclass",
    },
  } as const,
  lostUpdate: example(
    "LostUpdate",
    counterProgram(
      "LostUpdate",
      "static volatile int counter; static final CyclicBarrier reads = new CyclicBarrier(2);",
      `int observed = counter;
            try { reads.await(); }
            catch (Exception failure) { throw new AssertionError(failure); }
            counter = observed + 1;`,
      "counter",
    ),
    "1",
  ),
  atomicUpdate: example(
    "AtomicUpdate",
    counterProgram(
      "AtomicUpdate",
      "static final AtomicInteger counter = new AtomicInteger();",
      "counter.incrementAndGet();",
      "counter.get()",
    ),
    "2",
  ),
  lockedUpdate: example(
    "LockedUpdate",
    counterProgram(
      "LockedUpdate",
      "static int counter; static final Object lock = new Object();",
      "synchronized (lock) { counter++; }",
      "counter",
    ),
    "2",
  ),
  composed: example(
    "ComposedDelivery",
    `class ComposedDelivery {
    interface Sender { String send(String id); }
    record Traced(Sender delegate) implements Sender {
        public String send(String id) {
            System.out.println("trace:" + id);
            return delegate.send(id);
        }
    }
    public static void main(String[] args) {
        Sender email = new Traced(id -> "email:" + id);
        Sender sms = new Traced(id -> "sms:" + id);
        System.out.println(email.send("82"));
        System.out.println(sms.send("82"));
    }
}`,
    "trace:82\nemail:82\ntrace:82\nsms:82",
  ),
  inherited: example(
    "TemplateDelivery",
    `class TemplateDelivery {
    abstract static class Sender {
        final String send(String id) {
            if (id.isBlank()) throw new IllegalArgumentException();
            return deliver(id);
        }
        abstract String deliver(String id);
    }
    static final class Email extends Sender {
        String deliver(String id) { return "email:" + id; }
    }
    public static void main(String[] args) {
        System.out.println(new Email().send("82"));
    }
}`,
    "email:82",
  ),
  strings: example(
    "StringIdentity",
    `class StringIdentity {
    public static void main(String[] args) {
        String a = "ready", b = new String("ready");
        System.out.println(a == b);
        System.out.println(a.equals(b));
        System.out.println(a.replace('r', 'R') + "/" + a);
    }
}`,
    "false\ntrue\nReady/ready",
  ),
  wrongGeneric: {
    className: "WrongGeneric",
    source: `import java.util.*;
class WrongGeneric {
    void test(List<? extends Number> inputs) { inputs.add(42); }
}`,
    expected: {
      compile: "error",
      diagnostic: "compiler.err.cant.apply.symbol",
    },
  } as const,
} satisfies Record<string, JavaTypeFixture>;

type Case = [
  label: string,
  fixture: keyof typeof fixtures,
  answer: string,
  steps: readonly (readonly [string, string])[],
];
function experiment(
  title: string,
  prompt: string,
  assumptions: string,
  options: readonly string[],
  scenarios: readonly Case[],
): TraceExperiment {
  return {
    title,
    prompt,
    assumptions,
    cases: scenarios.map(([label, fixture, answer, steps]) => ({
      label,
      fixture,
      answer,
      choices: options,
      steps,
    })),
  };
}

function cue(
  name: string,
  en: string,
  hinglish: string,
  code: string,
  labels: string[],
  links: [number, number][],
  result: string,
  active: number,
): IllustratedChapter {
  return {
    name,
    title: name,
    seconds: Math.max(9,Math.ceil(Math.max(en.split(" ").length,hinglish.split(" ").length)/2)+1),
    en,
    hinglish,
    code,
    diagram: { labels, links, result, active },
  };
}

type Lesson = {
  title: string;
  cue: string;
  chapters: readonly IllustratedChapter[];
  experiment: TraceExperiment;
};
export const focusLessons = {
  hash: {
    title: "HashMap — Where Did My Key Go?",
    cue: "Two deliveries have the same hash. Follow the lookup and see which one is returned.",
    chapters: [
      cue(
        "Spread the hash",
        "Both keys return three. In this OpenJDK 21 example, shifting three by sixteen gives zero. The spread hash stays three.",
        "Dono keys teen return karti hain. Is OpenJDK 21 example mein teen ko sixteen bits shift karne par zero milta hai. Spread hash teen hi hai.",
        "int spread = h ^ (h >>> 16);",
        ["lookup key 82", "hashCode() = 3", "spread = 3"],
        [
          [0, 1],
          [1, 2],
        ],
        "Same hash, two different keys",
        2,
      ),
      cue(
        "Choose a bucket",
        "At capacity sixteen, mask the spread hash with fifteen. Both entries land in bucket three. The bucket narrows the search.",
        "Capacity sixteen hai. Spread hash ko fifteen se mask karo. Dono entries bucket teen mein hain. Search yahin se shuru hoti hai.",
        "int bucket = (16 - 1) & spread;",
        ["spread = 3", "mask = 15", "bucket[3]", "keys 81 and 82"],
        [
          [0, 2],
          [1, 2],
          [2, 3],
        ],
        "One bucket, two candidates",
        2,
      ),
      cue(
        "Compare keys",
        "The stored key for delivery eighty-one is unequal. Delivery eighty-two matches, so the map returns sent. Separate unequal keys can share a hash.",
        "Delivery eighty-one ki stored key alag hai. Eighty-two match karti hai, isliye map sent return karta hai. Alag keys ka hash same ho sakta hai.",
        "map.get(new Key(82, 3)); // sent",
        ["lookup key 82", "81: unequal", "82: equal", "value: sent"],
        [
          [0, 1],
          [0, 2],
          [2, 3],
        ],
        "Equality resolves the collision",
        3,
      ),
    ],
    experiment: experiment(
      "Hash collisions and mutation",
      "Predict the value returned by get.",
      "The bucket visuals model the initial OpenJDK 21 table. The Java example checks the lookup result. The Map contract does not prescribe a bucket layout.",
      ["queued", "sent", "null"],
      [
        [
          "Equal hash, unequal keys",
          "sameHash",
          "sent",
          [
            ["Spread and index", "3 → bucket 3"],
            ["Candidates", "81 is unequal; 82 is equal"],
            ["Result", "sent"],
          ],
        ],
        [
          "Different hashes, same bucket",
          "differentHash",
          "sent",
          [
            ["Spread and index", "19 & 15 → bucket 3"],
            ["Candidate check", "Stored hash 3 differs from 19"],
            ["Result", "Key 82 matches"],
          ],
        ],
        [
          "Key changes after insertion",
          "mutableKey",
          "null",
          [
            ["Insert", "hash 3 → bucket 3"],
            ["Mutate then look up", "hash 4 → bucket 4"],
            ["Result on this JDK", "No matching entry in bucket 4"],
          ],
        ],
      ],
    ),
  },
  dispatch: {
    title: "Dynamic Dispatch — Which Method Actually Runs?",
    cue: "The variable says Sender, the object is an Email, and the Object contains a String.",
    chapters: [
      cue(
        "Read the declared types",
        "At the call site, the receiver is declared Sender and the argument is declared Object. The compiler resolves send with the Object parameter.",
        "Call site par receiver Sender aur argument Object declare hain. Compiler Object parameter wala send select karta hai.",
        'Sender receiver = new Email();\nObject payload = "ready";',
        ["declared Sender", "declared Object", "send(Object)"],
        [
          [0, 2],
          [1, 2],
        ],
        "Compile time selects a signature",
        2,
      ),
      cue(
        "Find the implementation",
        "The selected signature stays send with Object. The receiver at runtime is an Email, so Java runs Email's override of that signature.",
        "Signature send Object hi rehta hai. Runtime receiver Email hai, toh Java usi signature ka Email override chalata hai.",
        "receiver.send(payload); // Email:Object",
        ["send(Object)", "runtime Email", "Email override"],
        [
          [0, 2],
          [1, 2],
        ],
        "Runtime selects the overriding body",
        2,
      ),
      cue(
        "Change the call-site types",
        "An Email reference and a String variable make the String overload applicable. The different output comes from a different compile-time signature.",
        "Email reference aur String variable se String overload applicable banta hai. Output badla kyunki compile-time signature badla.",
        'Email receiver = new Email();\nString payload = "ready";',
        ["declared Email", "declared String", "send(String)", "Email:String"],
        [
          [0, 2],
          [1, 2],
          [2, 3],
        ],
        "Changing a type can change the overload",
        3,
      ),
    ],
    experiment: experiment(
      "Dispatch call site",
      "Predict the exact printed output.",
      "All cases use the same two classes, and only the declared call-site types change.",
      ["Base:Object", "Email:Object", "Email:String"],
      [
        [
          "Sender receiver and Object argument",
          "virtualDispatch",
          "Email:Object",
          [
            ["Compile", "Sender.send(Object)"],
            ["Run", "Email.send(Object)"],
          ],
        ],
        [
          "Email receiver and String argument",
          "explicitOverload",
          "Email:String",
          [
            ["Compile", "Email.send(String)"],
            ["Run", "Email.send(String)"],
          ],
        ],
        [
          "Email receiver and Object argument",
          "argumentType",
          "Email:Object",
          [
            ["Compile", "String overload is inapplicable"],
            ["Run", "Email.send(Object)"],
          ],
        ],
      ],
    ),
  },
  threads: {
    title: "Java Concurrency — Two Threads, One Counter",
    cue: "Both threads finish their increment. Why does the counter sometimes say one?",
    chapters: [
      cue(
        "Force both reads",
        "Start with zero. The controlled schedule lets both threads read zero and waits for both reads before either writes.",
        "Counter zero se shuru hota hai. Is controlled schedule mein dono threads pehle zero padhti hain. Dono reads ke baad hi write hoti hai.",
        "int observed = counter;\nreads.await();",
        ["counter = 0", "barrier", "A reads 0", "B reads 0"],
        [
          [0, 2],
          [0, 3],
          [2, 1],
          [3, 1],
        ],
        "Both reads see zero",
        1,
      ),
      cue(
        "Lose one increment",
        "Both threads calculate one and write it back. Volatile makes the individual accesses visible, but it does not combine a read and write into one atomic action.",
        "Dono threads one calculate karke write karti hain. Volatile individual access visible banata hai, par read aur write ek atomic action nahi bante.",
        "counter = observed + 1;",
        ["A has 1", "B has 1", "counter = 1"],
        [
          [0, 2],
          [1, 2],
        ],
        "The forced schedule loses one update",
        2,
      ),
      cue(
        "Use one atomic operation",
        "Atomic increment keeps both updates. A single monitor around the full increment also works. Use a lock when a larger invariant spans more than one value.",
        "Atomic increment dono updates rakhta hai. Poore increment ko ek monitor mein lock karna bhi kaam karta hai. Bada invariant ho toh lock ka scope socho.",
        "counter.incrementAndGet();",
        ["A increments", "B increments", "atomic counter", "final value: 2"],
        [
          [0, 2],
          [1, 2],
          [2, 3],
        ],
        "Both increments survive in either order",
        3,
      ),
    ],
    experiment: experiment(
      "Counter update strategy",
      "Predict the result after both threads join.",
      "The volatile read/write case uses a barrier. Atomic and monitor cases allow either thread to finish first.",
      ["0", "1", "2"],
      [
        [
          "Volatile with both reads first",
          "lostUpdate",
          "1",
          [
            ["Read", "A sees 0; B sees 0"],
            ["Barrier", "Both have read before either writes"],
            ["Write", "A and B each store 1"],
          ],
        ],
        [
          "Atomic increment",
          "atomicUpdate",
          "2",
          [
            ["First atomic action", "0 → 1"],
            ["Second atomic action", "1 → 2"],
          ],
        ],
        [
          "Lock the whole increment",
          "lockedUpdate",
          "2",
          [
            ["First holder", "Read and write under the same monitor"],
            ["Second holder", "Reads 1 and writes 2"],
          ],
        ],
      ],
    ),
  },
  composition: {
    title: "Composition vs Inheritance — Trace a Delivery",
    cue: "Add tracing to two senders without turning the service into the owner of both protocols.",
    chapters: [
      cue(
        "One sender boundary",
        "The delivery service depends on a Sender contract. An email sender and an SMS sender implement it independently.",
        "Delivery service Sender contract use karti hai. Email aur SMS senders us contract ko alag implement karte hain.",
        "interface Sender { String send(String id); }",
        ["Delivery service", "Sender contract", "Email sender", "SMS sender"],
        [
          [0, 1],
          [1, 2],
          [1, 3],
        ],
        "The service delegates delivery",
        1,
      ),
      cue(
        "Wrap an implementation",
        "A tracing wrapper accepts either sender. It adds the trace and delegates the actual transport. Both protocol implementations stay independent.",
        "Tracing wrapper email ya SMS sender le sakta hai. Wrapper trace add karta hai aur transport delegate ko deta hai.",
        "Sender email = new Traced(emailAdapter);",
        ["Delivery service", "Tracing wrapper", "Email delegate"],
        [
          [0, 1],
          [1, 2],
        ],
        "Tracing composes with either transport",
        1,
      ),
      cue(
        "Compare a shared lifecycle",
        "An abstract base can enforce a shared lifecycle through a final send template. This fits when every subtype should run the same checks, at the cost of coupling to the base class.",
        "Abstract base final send template se same checks enforce kar sakta hai. Yeh tab sahi hai jab har subtype ko wahi lifecycle chahiye aur base class coupling acceptable ho.",
        "final String send(String id) { validate(id); return deliver(id); }",
        ["final send()", "Validate ID", "Email.deliver()"],
        [
          [0, 1],
          [1, 2],
        ],
        "A base deliberately fixes part of the lifecycle",
        1,
      ),
    ],
    experiment: experiment(
      "Choose how the feature varies",
      "Predict what each arrangement prints.",
      "The wrapper logs an attempt and returns its delegate's original result. The base class enforces an ID check before calling its hook.",
      ["trace:82\nemail:82\ntrace:82\nsms:82", "email:82", "trace:82\nemail:82"],
      [
        [
          "Decorate email and SMS senders",
          "composed",
          "trace:82\nemail:82\ntrace:82\nsms:82",
          [
            ["Wrapper", "Trace each call once"],
            ["Delegates", "Email then SMS produce transport-specific results"],
          ],
        ],
        [
          "Share validation in a base class",
          "inherited",
          "email:82",
          [
            ["Template", "Final send validates the ID"],
            ["Hook", "Email delivers without a tracing wrapper"],
          ],
        ],
      ],
    ),
  },
} satisfies Record<FocusLab, Lesson>;

export const focusFixtures = fixtures;

export const conceptExamples: Partial<
  Record<
    string,
    { fixture: JavaTypeFixture; question: string; reasoning: string }
  >
> = {
  "java:strings": {
    fixture: fixtures.strings,
    question:
      "Which line checks identity, which checks content, and what happens to a after replace?",
    reasoning:
      "A fresh String object has a distinct identity. Its characters compare equal, and replace returns an updated value without modifying a.",
  },
  "java:generics": {
    fixture: fixtures.wrongGeneric,
    question:
      "Can you add 42 when the caller may have supplied a List<Double>?",
    reasoning:
      "The unknown subtype can be Double. The extends wildcard makes it safe to read a Number but rejects adding an Integer.",
  },
};
