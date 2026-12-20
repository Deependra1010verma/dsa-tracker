import type { Exercise } from "./javaCollections.js";

export const javaEquality = {
  id: "java-equality",
  version: 1,
  title: "Equality and hash keys",
  javaRelease: 21,
  license: "MIT",
  prerequisites: "Read a Java class or record and know what Map.get, Map.put and Set.add do. The Java Collections lesson covers these operations.",
  objectives: [
    "Predict reference and logical equality and explain the hash-code contract.",
    "Trace a collision and diagnose a key that becomes unreachable after an update.",
    "Choose immutable identity fields and check a proposed key design with small tests.",
  ],
  sources: [
    ["Java Language Specification 21 §15.21.3 · Reference equality", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.21.3"],
    ["Java SE 21 Object · equals and hashCode", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"],
    ["Java SE 21 Map · Key equality and mutation", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html"],
    ["Java SE 21 Set · Membership and mutation", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Set.html"],
    ["Java SE 21 HashMap · Lookup and complexity", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],
    ["Java SE 21 HashSet · Membership", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html"],
    ["Java SE 21 Record · Component equality and shallow immutability", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html"],
    ["Java SE 21 LinkedHashMap · Access order", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html"],
    ["Java SE 21 TreeMap · Sorted keys", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html"],
    ["Java SE 21 ConcurrentHashMap · Atomic claims", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html"],
    ["Java SE 21 List · Snapshot semantics", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html"],
    ["OpenJDK 21 · HashMap implementation", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java"],
  ],
  stages: [
    {
      title: "Same object or same value?",
      intro: "For object references, == checks whether both references point to the same object, or are both null. Object.equals uses that identity rule by default. A class can override equals(Object) to say that distinct objects represent the same value.",
      example: "Two HTTP requests can carry separately created keys for the same tenant and request ID. For deduplication, those values should compare equal even though the objects were created separately.",
      tradeoff: "Choose the fields that define identity. Display labels and timestamps usually belong in the value. Use @Override so the compiler catches an accidental equals(MyKey) overload, which would leave equals(Object) inherited.",
    },
    {
      title: "Why collisions still need equality",
      intro: "The equals contract requires self-equality, symmetry, transitivity, consistency while relevant state stays the same, and false against null. Equal objects must return equal hash codes. During one run, the hash must stay consistent while equality-relevant state stays the same. Unequal objects may share a hash code. A hash narrows where to look, and equality identifies the key.",
      example: "Two unequal invoice keys can land in the same part of a HashMap and keep separate values. In a HashSet both can remain present, but adding a logically equal key leaves the size unchanged.",
      tradeoff: "A constant hash can obey the contract and still make lookups expensive. HashMap documents constant-time get and put under good distribution. OpenJDK 21 can turn crowded buckets into trees under certain conditions. The Map contract does not promise a bucket layout, tree threshold, or universal logarithmic lookup.",
    },
    {
      title: "Keep key identity stable",
      intro: "Changing a field used by equals while a key is stored makes Map behavior unspecified. OpenJDK 21 HashMap stores a hash with each entry and computes another hash for a lookup. Even the same reference can miss when the new hash sends the lookup elsewhere.",
      example: "A cache keyed by a customer name breaks when a customer renames their account. Use a record with immutable tenant and customer IDs as the key and keep the name in the cached value.",
      tradeoff: "A record is shallowly immutable. A final component can still point to a mutable list. Use immutable components or defensively copy mutable state, including mutable elements where relevant. Avoid assuming that two array components with equal contents compare equal by default.",
    },
  ],
  summary: [
    "Decide which domain values identify the key, then test two independently created equal instances.",
    "Equal keys need equal hashes. A collision still needs an equality check.",
    "Keep equality and hashing state stable while a key is stored. Test lookup and set membership before and after a proposed update.",
    "Treat observed OpenJDK behavior after key mutation as a diagnostic example. The API leaves the behavior unspecified.",
  ],
} as const;

const identitySource = `class CompareIdentity {
    static final class DefaultId {}
    record JobId(String tenant, int number) {}

    public static void main(String[] args) {
        var first = new DefaultId();
        var second = new DefaultId();
        var left = new JobId("ops", 7);
        var right = new JobId("ops", 7);
        System.out.println(first.equals(second));
        System.out.println(left == right);
        System.out.println(left.equals(right));
        System.out.println(left.hashCode() == right.hashCode());
    }
}
`;
const identityOutput = "false\nfalse\ntrue\ntrue";

const collisionSource = (className: string, first: number, second: number, probe: number) => `import java.util.HashMap;
import java.util.HashSet;

class ${className} {
    record Invoice(int number) {
        @Override public int hashCode() { return 7; }
    }

    public static void main(String[] args) {
        var map = new HashMap<Invoice, String>();
        var set = new HashSet<Invoice>();
        map.put(new Invoice(${first}), "first");
        map.put(new Invoice(${second}), "second");
        set.add(new Invoice(${first}));
        set.add(new Invoice(${second}));
        System.out.println(map.get(new Invoice(${probe})));
        System.out.println(set.size());
    }
}
`;
const variants = [
  { first: 11, second: 42, probe: 11, output: "first\n2" },
  { first: 12, second: 24, probe: 24, output: "second\n2" },
  { first: 19, second: 19, probe: 31, output: "null\n1" },
] as const;
const collisionExamples = variants.map(({ first, second, probe, output }, seed) => ({
  className: "InvoiceCollision" + seed,
  source: collisionSource("InvoiceCollision" + seed, first, second, probe),
  output,
}));

const mutableSource = `import java.util.HashMap;

class MutableCustomerKey {
    static final class Key {
        int number;
        Key(int number) { this.number = number; }
        @Override public int hashCode() { return number; }
        @Override public boolean equals(Object other) {
            return other instanceof Key key && number == key.number;
        }
    }

    public static void main(String[] args) {
        var cache = new HashMap<Key, String>();
        var key = new Key(1);
        cache.put(key, "profile");
        System.out.println(cache.get(key));
        key.number = 2;
        System.out.println(cache.get(key));
        System.out.println(cache.size());
    }
}
`;
const fixedSource = `import java.util.HashMap;

class StableCustomerKey {
    record CustomerId(String tenant, int number) {}
    static final class Profile {
        String displayName = "Riya";
    }

    public static void main(String[] args) {
        var cache = new HashMap<CustomerId, Profile>();
        var profile = new Profile();
        cache.put(new CustomerId("support", 1), profile);
        System.out.println(cache.get(new CustomerId("support", 1)).displayName);
        profile.displayName = "Riya S.";
        System.out.println(cache.get(new CustomerId("support", 1)).displayName);
        System.out.println(cache.size());
    }
}
`;

export const hashExperimentModes = ["mutable", "stable"] as const;
export type HashExperimentMode = typeof hashExperimentModes[number];
type HashSnapshot = { key: string; value: string; routing: { hash: number; bucket: number } | null };
function hashSnapshot(mode: HashExperimentMode, changed: boolean): HashSnapshot {
  if (mode === "mutable") {
    const number = changed ? 2 : 1;
    const spread = number ^ (number >>> 16);
    const bucket = spread & (16 - 1);
    return { key: "Customer number " + number, value: "profile", routing: { hash: spread, bucket } };
  }
  return { key: "CustomerId(support, 1)", value: changed ? "Riya S." : "Riya", routing: null };
}

export function hashExperiment(mode: HashExperimentMode) {
  const stored = hashSnapshot(mode, false);
  const probe = hashSnapshot(mode, true);
  const found = stored.key === probe.key && stored.routing?.hash === probe.routing?.hash;
  return { stored, probe, found, output: [stored.value, found ? probe.value : "null", "1"].join("\n") };
}

export const hashExperimentExamples = {
  mutable: { className: "MutableCustomerKey", source: mutableSource, output: "profile\nnull\n1" },
  stable: { className: "StableCustomerKey", source: fixedSource, output: "Riya\nRiya S.\n1" },
} as const;

export const equalityExamples = [
  { className: "CompareIdentity", source: identitySource, output: identityOutput },
  ...collisionExamples,
  ...Object.values(hashExperimentExamples),
] as const;

export const equalityExerciseIds = ["compare-identity", "hash-contract", "collision-invoices", "debug-customer", "record-scenario", "key-interview", "key-rubric"] as const;
export function equalityExercise(id: typeof equalityExerciseIds[number], seed: number): Exercise {
  switch (id) {
    case "compare-identity": return {
      title: "Predict · Two objects, one job ID", mode: "output",
      prompt: "Write the four booleans in order. The first pair uses inherited equality, and the job IDs are records.",
      source: identitySource, expected: identityOutput,
      explanation: "Default equality uses identity. The two record objects have different references, equal components and equal hashes.",
      recallPrompt: "Two independently constructed records have equal String and int components. Predict ==, equals, and whether their hashes must match.",
      recallAnswer: "The references differ, equals is true, and their hashes must match.",
    };
    case "hash-contract": return {
      title: "Concept · Equal keys, different hashes", mode: "choice",
      prompt: "A class compares two keys by account ID in equals, but hashes each key's display label. Equal keys can now have different hashes. Which repair keeps the intended account identity?",
      options: ["Hash the account ID used by equals", "Always compare hash codes instead of IDs", "Keep the label hash and switch to HashSet"],
      expected: "Hash the account ID used by equals",
      explanation: "Hashing account ID alone ensures all keys equal by account ID share the same hash. Moving the class to a HashSet preserves the same contract problem.",
      recallPrompt: "Can equal keys have different hashes? Can unequal keys have the same hash?",
      recallAnswer: "Equal keys need equal hashes. Unequal keys can collide, and equality still distinguishes them.",
    };
    case "collision-invoices": return {
      title: "Seeded prediction · Invoice collisions", mode: "output",
      prompt: "Predict the lookup result and the set size on two lines. Each Invoice has hash code 7.",
      source: collisionExamples[seed].source, expected: collisionExamples[seed].output,
      explanation: seed === 2 ? "The second invoice is equal to the first, so it replaces the mapping and leaves one set member. The probe has a different invoice number, so get returns null."
        : "The invoice numbers differ, so both remain in the set despite identical hashes. A freshly created equal invoice finds the matching map value.",
      recallPrompt: "What happens when two unequal invoice keys share a hash, and what does adding an equal invoice do to a set?",
      recallAnswer: "The unequal keys remain distinct. Adding an equal invoice leaves the set size unchanged.",
    };
    case "debug-customer": return {
      title: "Debug · The disappearing customer", mode: "choice",
      prompt: "The example updates a key in place after insertion. Which change lets the application edit a profile and still find it by customer identity?",
      source: mutableSource, solutionSource: fixedSource,
      options: ["Use immutable customer identity as the key and put editable fields in the value", "Keep mutating keys and increase the map capacity", "Switch to HashSet and keep the mutable key"],
      expected: "Use immutable customer identity as the key and put editable fields in the value",
      explanation: "Keep identity stable throughout the life of the entry. On this OpenJDK 21 example the old mapping remains counted, but lookup after changing the hash misses. Java's Map API leaves the mutated-key case unspecified.",
      recallPrompt: "A cache entry still contributes to size after a key field changes, but get misses. What should you inspect and change?",
      recallAnswer: "Inspect the fields used by equals and hashCode. Key the cache by stable identity and edit fields in the value.",
    };
    case "record-scenario": return {
      title: "Choose a key · Multi-tenant requests", mode: "choice",
      prompt: "A request ID is unique within a tenant only. The display name can change. Which default record key avoids accidental deduplication across tenants?",
      options: ["record Key(String requestId) {}", "record Key(String tenantId, String requestId) {}", "record Key(String requestId, String displayName) {}"],
      expected: "record Key(String tenantId, String requestId) {}",
      explanation: "Both immutable identifiers matter for identity. The default record equality includes both, and the editable name can stay in the value.",
      recallPrompt: "A record contains a List of mutable elements. Is its default equality necessarily stable after insertion in a HashMap?",
      recallAnswer: "No. A record holds a final reference, but the list or its elements can still change. Use stable components or defensively copy the full equality-relevant state.",
    };
    case "key-interview": return {
      title: "Interview · Design a deduplication key", mode: "response",
      prompt: "Two tenants can submit the same external request ID. An upstream service retries requests, and the user's display name can change. Design the key and describe tests that would catch subtle equality bugs.",
      followUps: [
        "One input source says IDs are case-insensitive. Where should normalization occur, and what happens to keys already stored under the previous rule?",
        "A teammate adds a List<String> component to the record, then changes the list after insertion. Explain shallow immutability and a safe alternative.",
        "A load test shows heavy collisions. How would you separate poor hash distribution from a shared-cache race, and which OpenJDK behaviors would you avoid assuming?",
      ],
    };
    case "key-rubric": return {
      title: "Self-assess · Key design and testing", mode: "rubric",
      prompt: "Compare your design with the rubric and choose the best description of your answer.",
      followUps: [
        "Identity includes both tenant and request ID and excludes editable fields.",
        "Normalization is consistent before insertion and lookup. An equality change requires a migration strategy for existing keys.",
        "Tests cover separately constructed equal keys, unequal keys that collide, cross-tenant keys, and mutable input. Concurrency is a separate concern.",
      ],
      options: ["Explained identity, edge cases and verification", "Explained the basic key design", "Need another attempt"],
      recallPrompt: "Name three tests that would catch bugs in a composite deduplication key.",
      recallAnswer: "Try equal keys created separately, reused request IDs across tenants, and unequal keys with matching hashes. If inputs can mutate, also test that lookup is stable after the input changes.",
    };
  }
}
