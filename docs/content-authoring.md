# CareerOS content authoring

## Java Collections pilot

The pilot teaches collection contracts, then explains ordering and access costs, then applies those ideas to equality, overloads and interview trade-offs. Learners need to read a Java loop, method and generic type. The lesson uses two original worked traces and a short recap. It teaches membership, frequency counting, FIFO retries, key range lookups and removal edge cases.

| Content | Source and verification |
| --- | --- |
| `java-collections@1` | Original explanations, traces, questions and examples under the repository's MIT license. The pack stores reference URLs and the JDK release. Its terms and trade-offs were checked against the Java SE 21 API and the pinned OpenJDK source. [License](../LICENSE) · [Versioned pack](../src/api/learning/javaCollections.ts) |
| Java examples | Seven programs or variants compiled with `javac --release 21` and executed on Amazon Corretto 21.0.13.1. All outputs matched exactly after the test trims trailing whitespace from process output. CI runs the same check on Temurin 21. [Executable verifier](../scripts/verify-java-collections.ts) |
| Assessment | Concept and collection-selection questions use exact choices. Output exercises check order and content after normalizing newlines and trailing whitespace. The bug exercise checks which fix preserves the second duplicate. The interview response is ungraded and the rubric is explicitly self-assessed. [Scoring and validation](../src/api/learning/record.ts) |

Collection interface guarantees and implementation costs should be sourced separately. Cite the interfaces for indexing, duplicate handling, identity and overloads. Cite the implementation for complexity, null behavior and ordering. Keep source excerpts out of authored lessons. [List](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html) · [Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) · [OpenJDK 21 LinkedHashMap](https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/LinkedHashMap.java)

## Java equality and hash-key lab

`java-equality@1` contains original MIT-licensed explanations, scenarios, diagrams and code. It covers inherited and logical equality, collision handling, hash distribution, mutable keys, and record components. The three invoice seeds cover two distinct colliding keys with a hit on each, and an equal duplicate followed by a miss on a different key. The repair prompt shows the broken cache before feedback and reveals the verified fix after submission. [Versioned lab pack](../src/api/learning/javaEquality.ts)

The key-mutation trace distinguishes the portable contract from a pinned implementation. For the single-entry OpenJDK 21 fixture, the default table has 16 buckets and custom hashes 1 and 2 stay unchanged by hash spreading. The trace models those routes and compares both runs with the corresponding Java outputs. It makes no prediction about other implementations or mutation cases. The immutable fixture uses equal record keys and never asserts the numerical record hash. [Java 21 Object](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html) · [Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) · [Record](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html) · [Pinned OpenJDK 21 HashMap](https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java)

The existing verifier compiled and executed six lab fixtures on Corretto 21.0.13.1 and still verifies the seven original Collections fixtures. New assessment rules and example outputs stay pinned to the lab reference. [JDK verifier](../scripts/verify-java-collections.ts) · [Trace and data tests](../tests/java-equality.test.ts)

## Authoring a new version

1. Define what a learner should be able to explain or do. Start with a realistic engineering problem and cover the relevant operations, trade-offs, failure cases and prerequisites.
2. Give the lesson a stable ID and each exercise a stable ID within its content version. Keep released prompts, seed mappings, scored answers and rules available. If an edit changes what an attempt means, assign a new version and keep the old renderer and scorer readable.
3. Record the content license and primary sources. Write fresh explanations and examples. Mark verification with the exact runtime, command and result. Cite an API contract for a guarantee and identify implementation-specific assumptions explicitly.
4. Compile and run every runnable Java sample and deterministic output variant with `npm run verify:java` on JDK 21. Record expected output separately from the learner's response. Keep examples small enough to trace without an execution service.
5. Use native controls and text descriptions for visual state. Verify keyboard navigation, accessible names and status announcement, mobile reflow and contrast. Record which physical devices or assistive technologies were exercised.
6. Label objective evidence, self-assessment and ungraded reflection separately. Create revision suggestions only from explicit learner actions. Never infer mastery from lesson visits.
7. Verify same-version replay, invalid payload rejection, normal and failed persistence, backup compatibility and exact restore before shipping another durable record shape.
