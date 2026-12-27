// Generated from reviewed curriculum sources. Server interview view controls disclosure.
export default [
 {
  "id": "java:types",
  "prompt": "Explain what is copied by assigning an int and by assigning an array reference.",
  "referenceText": "A primitive variable holds a value such as 7. A reference variable holds a reference to an object or null. Assignment copies the value on either side of this distinction.",
  "level": "foundation",
  "route": "#theory/java/java:types",
  "prereqs": []
 },
 {
  "id": "java:scope",
  "prompt": "Why can a local name disappear while its object remains reachable?",
  "referenceText": "The declaration of retryCount inside the if limits where that name can be used. An object can remain reachable after the block if another live reference reaches it.",
  "level": "foundation",
  "route": "#theory/java/java:scope",
  "prereqs": [
   "java:types"
  ]
 },
 {
  "id": "java:method-calls",
  "prompt": "Explain how a fee calculation can return a new amount while leaving its input variable unchanged.",
  "referenceText": "A call initializes parameters from argument values. A conceptual frame holds the current invocation state. Return the new amount and assign it explicitly in the caller.",
  "level": "foundation",
  "route": "#theory/java/java:method-calls",
  "prereqs": [
   "java:scope"
  ]
 },
 {
  "id": "java:reference-copy",
  "prompt": "Predict what the caller observes after the callee updates slot zero and then reassigns its parameter.",
  "referenceText": "Call edit(counts) and Java copies the reference value into copy. Writing copy[0] mutates the shared array. Setting copy to a new array changes only that local variable.",
  "level": "practical",
  "route": "#theory/java/java:reference-copy",
  "prereqs": [
   "java:method-calls"
  ]
 },
 {
  "id": "java:strings",
  "prompt": "Why might == pass in a literal-only test yet fail when the value came from a request?",
  "referenceText": "Use equals for content. Literals and string-valued constant expressions are interned, while new String constructs a distinct object. Operations such as replace return a result and leave the input unchanged.",
  "level": "practical",
  "route": "#theory/java/java:strings",
  "prereqs": [
   "java:reference-copy"
  ]
 },
 {
  "id": "java:string-building",
  "prompt": "Choose a strategy for a single log message versus building a report in a loop.",
  "referenceText": "Use readable concatenation for a short expression. For repeated incremental appends, a local builder makes mutation explicit and produces an immutable String on toString.",
  "level": "practical",
  "route": "#theory/java/java:string-building",
  "prereqs": [
   "java:strings"
  ]
 },
 {
  "id": "java:null",
  "prompt": "Why can converting a nullable Integer to int fail before a method starts?",
  "referenceText": "Boxing converts a primitive to a wrapper reference. Unboxing an Integer null fails. A nullable Integer can express absence while int cannot.",
  "level": "practical",
  "route": "#theory/java/java:null",
  "prereqs": [
   "java:string-building"
  ]
 },
 {
  "id": "java:exceptions",
  "prompt": "Where should a service translate IOException and what should it keep from the original failure?",
  "referenceText": "A checked exception generally must be caught or declared. An unchecked exception can propagate without appearing in throws. Preserve the cause when translating a storage error at the service boundary.",
  "level": "practical",
  "route": "#theory/java/java:exceptions",
  "prereqs": [
   "java:method-calls"
  ]
 },
 {
  "id": "java:resources",
  "prompt": "When both body and close fail, which exception is primary and where is the other failure?",
  "referenceText": "Try-with-resources closes successfully initialized resources in reverse order. If the body throws and closing also throws, the close failure is suppressed on the primary failure.",
  "level": "practical",
  "route": "#theory/java/java:resources",
  "prereqs": [
   "java:exceptions"
  ]
 },
 {
  "id": "java:generics",
  "prompt": "Why should a copy helper accept extends T at its source and super T at its destination?",
  "referenceText": "List<Integer> is not a subtype of List<Number>. An extends Number input can produce Numbers. A super Integer destination accepts Integers, while reads are only safely Object without more type information.",
  "level": "practical",
  "route": "#theory/java/java:generics",
  "prereqs": [
   "java:null",
   "oop:records",
   "oop:interfaces",
   "java:exceptions"
  ]
 },
 {
  "id": "java:collections",
  "prompt": "Which structure would you use for ordered events, unique IDs and keyed lookup?",
  "referenceText": "List, Set and Queue are Collection interfaces. Map is separate: it maps keys to values. ArrayList uses a resizable array, allowing constant-time indexed access and amortized constant-time append; insertion in the middle can shift a suffix.",
  "level": "practical",
  "route": "#theory/java/java:collections",
  "prereqs": [
   "java:generics"
  ]
 },
 {
  "id": "java:equality",
  "prompt": "Follow a fresh equal key through hashing and comparison, then explain what can go wrong after a stored key changes.",
  "referenceText": "OpenJDK 21 spreads the hash and masks an index for the current power-of-two capacity. Matching hash and key equality distinguish candidates; some heavily collided bins can become trees. The Map contract does not promise bucket shape or traversal order.",
  "level": "practical",
  "route": "#theory/java/java:equality",
  "prereqs": [
   "java:collections",
   "oop:object-contracts"
  ]
 },
 {
  "id": "java:comparators",
  "prompt": "How can a deadline-only comparator silently lose an otherwise distinct task?",
  "referenceText": "Build order with comparingInt and thenComparing. A suitable tie-break preserves distinct tickets in a TreeSet even when their deadlines match.",
  "level": "practical",
  "route": "#theory/java/java:comparators",
  "prereqs": [
   "java:collections"
  ]
 },
 {
  "id": "java:views",
  "prompt": "Which combination prevents outside structural changes from modifying a receipt snapshot?",
  "referenceText": "A subList shares its backing list. List.copyOf creates an unmodifiable snapshot of the element references and rejects null elements. A Collections.unmodifiableList wrapper still sees backing changes.",
  "level": "practical",
  "route": "#theory/java/java:views",
  "prereqs": [
   "java:collections"
  ]
 },
 {
  "id": "java:iteration",
  "prompt": "How would you remove expired jobs in one traversal while respecting the iterator contract?",
  "referenceText": "Use Iterator.remove after next where supported, or an appropriate removeIf operation. The API of a particular collection determines what structural changes are valid during iteration.",
  "level": "practical",
  "route": "#theory/java/java:iteration",
  "prereqs": [
   "java:collections"
  ]
 },
 {
  "id": "java:lambdas",
  "prompt": "How does the target interface change what a method reference must accept and return?",
  "referenceText": "A lambda implements the target functional interface's function type. A captured local must be final or effectively final; the referenced object can still be mutable.",
  "level": "practical",
  "route": "#theory/java/java:lambdas",
  "prereqs": [
   "java:method-calls"
  ]
 },
 {
  "id": "java:optional",
  "prompt": "Which fallback would you choose if a cache miss triggers an expensive lookup?",
  "referenceText": "An Optional models present or absent results. Ordinary argument evaluation calls load before orElse. orElseGet invokes its supplier only when the Optional is empty.",
  "level": "practical",
  "route": "#theory/java/java:optional",
  "prereqs": [
   "java:lambdas"
  ]
 },
 {
  "id": "java:streams",
  "prompt": "Why may a map callback never run when the terminal can obtain its answer without evaluating it?",
  "referenceText": "Intermediate operations describe transformations; a terminal operation consumes the pipeline. A short-circuiting terminal can finish without visiting the entire input. Use stateless, non-interfering behavior for pipeline operations.",
  "level": "practical",
  "route": "#theory/java/java:streams",
  "prereqs": [
   "java:lambdas",
   "java:collections"
  ]
 },
 {
  "id": "java:collectors",
  "prompt": "When should duplicate delivery IDs be grouped, merged or rejected?",
  "referenceText": "Use groupingBy when a customer needs multiple orders. Use toMap with an explicit merge rule only when duplicates have a defined meaning, such as retaining the most recent event.",
  "level": "practical",
  "route": "#theory/java/java:collectors",
  "prereqs": [
   "java:streams"
  ]
 },
 {
  "id": "java:class-loading",
  "prompt": "Trace a Java source file to execution and classify a class initialization error versus a compile error.",
  "referenceText": "The JDK supplies tools such as javac and a runtime. A JRE describes the runtime environment conceptually, with the JVM and supporting libraries. The VM loads and links classes; initialization follows the specified triggers. A VM can interpret or compile code to execute it.",
  "level": "advanced",
  "route": "#theory/java/java:class-loading",
  "prereqs": [
   "java:method-calls"
  ]
 },
 {
  "id": "java:reachability",
  "prompt": "Why can clearing one local fail to reclaim a large buffer after the request ends?",
  "referenceText": "Method frames conceptually hold locals and execution state. A live registry can still reach an export job and buffer after the method returns. When every strong root path is gone the object can become eligible for collection, even in a cycle.",
  "level": "advanced",
  "route": "#theory/java/java:reachability",
  "prereqs": [
   "java:reference-copy",
   "java:class-loading"
  ]
 },
 {
  "id": "java:memory-model",
  "prompt": "Describe one happens-before edge that safely publishes data to another worker.",
  "referenceText": "A monitor release happens-before a subsequent acquisition of that monitor. A volatile write happens-before subsequent reads of that field. A plain shared variable with conflicting unsynchronized access offers no matching ordering guarantee.",
  "level": "advanced",
  "route": "#theory/java/java:memory-model",
  "prereqs": [
   "java:reference-copy",
   "java:class-loading"
  ]
 },
 {
  "id": "java:atomicity",
  "prompt": "Explain why volatile does not fix this schedule. When would one lock be preferable to an atomic counter?",
  "referenceText": "With both reads before both writes, plain count++ loses an increment. Use one monitor around the entire compound action, or use AtomicInteger.incrementAndGet for an independent counter.",
  "level": "advanced",
  "route": "#theory/java/java:atomicity",
  "prereqs": [
   "java:memory-model"
  ]
 },
 {
  "id": "java:executors",
  "prompt": "Who owns a shared pool, and where should a service turn task failure into an API outcome?",
  "referenceText": "Executors separate task submission from scheduling. Treat get as a potentially blocking boundary and handle task failure and interruption. The owner decides when to shut down an executor; Java 21 supports try-with-resources for an owned ExecutorService.",
  "level": "practical",
  "route": "#theory/java/java:executors",
  "prereqs": [
   "java:resources",
   "java:atomicity"
  ]
 },
 {
  "id": "java:cancellation",
  "prompt": "How would you cancel a blocking shipment task without promising that a third-party side effect was undone?",
  "referenceText": "A Future may request interruption when cancelling. Task code and blocking libraries must cooperate; a cancelled Future does not prove all task side effects stopped. Virtual threads make many blocking tasks practical but do not remove resource limits.",
  "level": "advanced",
  "route": "#theory/java/java:cancellation",
  "prereqs": [
   "java:executors"
  ]
 },
 {
  "id": "java:stores",
  "prompt": "How would you design a numeric export API that must append a decimal to integer input?",
  "referenceText": "Reference arrays are covariant. Number[] may point at Integer[]. Assignment through the view compiles for any Number, but the object retains its component class and checks every non-null store. A primitive int[] is an Object, never an Object[]. List<Integer> is invariant and generic arguments are normally erased. Use List<? extends Number> for reading and List<? super Integer> for writing integers.",
  "level": "advanced",
  "route": "#theory/java/java:stores",
  "prereqs": [
   "java:generics",
   "java:reference-copy"
  ]
 },
 {
  "id": "java:framing",
  "prompt": "How would you retain row numbers and resume after a broken byte without accumulating rejects in memory?",
  "referenceText": "InputStream reads bytes. InputStreamReader decodes them and BufferedReader batches character reads. For trusted short lines, Files.newBufferedReader(path, UTF_8) in try-with-resources is sufficient. For untrusted LF-delimited UTF-8, cap the bytes before decoding. Drain oversized rows to LF and reset a reporting decoder per frame. Reject malformed text separately from field errors. Quoted multiline CSV needs a stateful parser and its own limits.",
  "level": "advanced",
  "route": "#theory/java/java:framing",
  "prereqs": [
   "java:resources",
   "java:strings"
  ]
 },
 {
  "id": "java:filecommit",
  "prompt": "When would a versioned output and committed manifest be safer than overwriting a live report?",
  "referenceText": "Path names a location. Files opens the resource. A buffered Writer batches characters and an OutputStreamWriter encodes them. Close the outer writer and handle close failure before publishing. For bytes, put advances position, flip sets limit to position and rewinds, and a channel write advances only by bytes accepted. Use a sibling temp file, drain, force file data, close and request ATOMIC_MOVE. Require a provider supporting atomic replacement or fail closed.",
  "level": "advanced",
  "route": "#theory/java/java:filecommit",
  "prereqs": [
   "java:framing"
  ]
 },
 {
  "id": "java:jupiter",
  "prompt": "What minimal examples distinguish a negative amount, a valid zero and a cap breach, and which mutant does each kill?",
  "referenceText": "Test negative input for the specified exception and unchanged balance; test zero for success and unchanged balance; test above-cap input for refusal and unchanged balance. These cases catch missing negative validation, a mistaken zero rejection and a refusal that still charges. Add the exact positive cap to catch an exclusive comparison. Start each case with fresh state.",
  "level": "advanced",
  "route": "#theory/java/java:jupiter",
  "prereqs": [
   "java:exceptions",
   "java:method-calls"
  ]
 },
 {
  "id": "java:doubles",
  "prompt": "How would you prove no retry occurred before a deadline and still detect a broken database mapping?",
  "referenceText": "Inject Clock and a small delivery port. A stub supplies a response, a fake can model state and a mock checks interactions. With Mockito, mock(Sender.class), stub with when(sender.send(id)).thenThrow(failure), then verify(sender, times(1)).send(id) when calls matter. Test the real adapter separately against a disposable dependency to check serialization and rollback. For races, gate progress with latches and bound the wait.",
  "level": "advanced",
  "route": "#theory/java/java:doubles",
  "prereqs": [
   "java:jupiter",
   "java:executors"
  ]
 },
 {
  "id": "java:incident",
  "prompt": "How would you distinguish a slow dependency from a worker awaiting its own queued child?",
  "referenceText": "Compare thread snapshots with queue and downstream evidence. A worker waiting for its own submitted child holds the only worker slot while the child remains queued on that executor. A slow dependency has an active I/O or driver wait and should correlate with downstream timing. Reproduce the stuck path using a bounded fixture and record how the correction changes queue completion.",
  "level": "advanced",
  "route": "#theory/java/java:incident",
  "prereqs": [
   "java:executors",
   "java:exceptions"
  ]
 },
 {
  "id": "java:heaplab",
  "prompt": "What evidence distinguishes a cache warming up from an unbounded listener leak?",
  "referenceText": "Compare equal workloads and live baselines after comparable collections. JFR allocation samples identify hot producers. Compare jcmd PID GC.class_histogram snapshots and, on a small disposable JVM, GC.heap_dump /tmp/lab.hprof. In a heap analyzer follow paths to GC roots and inspect dominators. A live class can keep a static listener list, its closures and their request payloads reachable.",
  "level": "advanced",
  "route": "#theory/java/java:heaplab",
  "prereqs": [
   "java:reachability",
   "java:incident"
  ]
 },
 {
  "id": "java:capacity",
  "prompt": "With eight dedicated connections and 40 ms of connection occupancy per query, what are the ideal concurrency cap and throughput ceiling? Why will measured throughput differ?",
  "referenceText": "Eight dedicated connections cap active queries at eight. At 40 ms occupancy, ideal steady-state throughput is 8 / 0.040 = 200 queries per second if all slots stay busy and no other bottleneck intervenes. Variance, acquisition delay, database contention and application overhead lower sustainable capacity. Bound admission and query deadlines independently.",
  "level": "advanced",
  "route": "#theory/java/java:capacity",
  "prereqs": [
   "java:cancellation",
   "java:atomicity"
  ]
 },
 {
  "id": "java:receiptbatch",
  "prompt": "If the provider accepted a receipt just before a timeout, how would you reconcile without delivering twice?",
  "referenceText": "Keep the original tenant, receipt ID and payload fingerprint. Persist an UNKNOWN outcome, query provider status when available or retry with the same idempotency key under the provider contract, and record the reconciled result. A timeout confirms the local wait ended. It does not prove remote rollback. Preserve pending work across restarts.",
  "level": "advanced",
  "route": "#theory/java/java:receiptbatch",
  "prereqs": [
   "java:filecommit",
   "java:doubles",
   "java:heaplab",
   "java:capacity",
   "java:equality",
   "java:stores"
  ]
 },
 {
  "id": "oop:classes",
  "prompt": "Which members should be static when two shipments move independently?",
  "referenceText": "Each Shipment has its own instance status. A static member belongs to the loaded class, such as a shared default policy, while instance methods can access their receiver's state.",
  "level": "foundation",
  "route": "#theory/java/oop:classes",
  "prereqs": [
   "java:types"
  ]
 },
 {
  "id": "oop:constructors",
  "prompt": "Where should a receipt reject an invalid amount and how would you test the rejection?",
  "referenceText": "Validate the entire relationship during construction. A receipt requires positive cents and a currency, so reject the combination before exposing an instance.",
  "level": "practical",
  "route": "#theory/java/oop:constructors",
  "prereqs": [
   "oop:classes"
  ]
 },
 {
  "id": "oop:encapsulation",
  "prompt": "Which operations should be public, and which objects should never escape via getters?",
  "referenceText": "Expose markSent as a domain operation. Keep state private and enforce transitions together. Package access can intentionally expose collaboration within a package.",
  "level": "practical",
  "route": "#theory/java/oop:encapsulation",
  "prereqs": [
   "oop:classes"
  ]
 },
 {
  "id": "oop:interfaces",
  "prompt": "What behavior must a fake sender preserve so a passing test is meaningful?",
  "referenceText": "An interface exposes the operations and behavior callers can depend on. Document outcomes, error semantics and ownership. A fake can implement the same contract to test the orchestration.",
  "level": "practical",
  "route": "#theory/java/oop:interfaces",
  "prereqs": [
   "oop:classes"
  ]
 },
 {
  "id": "oop:composition",
  "prompt": "Explain why tracing combines cleanly with both email and SMS when it is a wrapper.",
  "referenceText": "Inject Sender and compose a tracing wrapper around it. That keeps formatting, routing and timing separate. A stable base class is useful when related subclasses deliberately share lifecycle rules and honor a common contract.",
  "level": "practical",
  "route": "#theory/java/oop:composition",
  "prereqs": [
   "oop:interfaces",
   "oop:records"
  ]
 },
 {
  "id": "oop:inheritance",
  "prompt": "Give a subtype that compiles but breaks an existing caller's assumptions, then repair the design.",
  "referenceText": "A base sender that accepts all validated receipts cannot safely be replaced by a subtype that rejects valid receipts solely because they are large. Tightening acceptance breaks the caller guarantee described by the Liskov substitution principle, even when the override compiles.",
  "level": "practical",
  "route": "#theory/java/oop:inheritance",
  "prereqs": [
   "oop:interfaces"
  ]
 },
 {
  "id": "oop:dispatch",
  "prompt": "Predict which send method runs for a Sender reference holding Email with an Object argument holding a String.",
  "referenceText": "At compile time, the declared receiver and argument types constrain overload resolution. At run time, an ordinary virtual invocation dispatches the selected signature to an overriding instance method on the actual receiver. Static methods and fields do not use that instance dispatch rule.",
  "level": "advanced",
  "route": "#theory/java/oop:dispatch",
  "prereqs": [
   "oop:inheritance"
  ]
 },
 {
  "id": "oop:abstract-types",
  "prompt": "Where should a retry clock live if several unrelated senders need the same policy?",
  "referenceText": "Use an interface for independent implementations of a narrow capability. Use an abstract base when related implementations should share instance state, a constructor, and a lifecycle template. Implementations can implement multiple interfaces but extend one class.",
  "level": "practical",
  "route": "#theory/java/oop:abstract-types",
  "prereqs": [
   "oop:interfaces",
   "oop:inheritance"
  ]
 },
 {
  "id": "oop:enum-models",
  "prompt": "Model a delivery state and explain how an older system should interpret a new stored code.",
  "referenceText": "An enum defines a closed set of instances of one type. Put behavior or a stable external code with the constant when that clarifies a transition. Keep invalid operations guarded by the owning object.",
  "level": "practical",
  "route": "#theory/java/oop:enum-models",
  "prereqs": [
   "oop:constructors"
  ]
 },
 {
  "id": "oop:sealed-models",
  "prompt": "When would you choose an enum over a sealed interface with payload records?",
  "referenceText": "A sealed interface restricts direct implementations. Java 21 can pattern-match a sealed hierarchy in an exhaustive switch under the language rules. A non-sealed branch permits extension beneath that branch.",
  "level": "advanced",
  "route": "#theory/java/oop:sealed-models",
  "prereqs": [
   "oop:interfaces",
   "oop:records"
  ]
 },
 {
  "id": "oop:object-contracts",
  "prompt": "Pick an identity for a shipment whose mutable delivery status can change.",
  "referenceText": "An order ID key can define logical equality through its identifier. Equal objects must have equal hash codes, and equality must be reflexive, symmetric, transitive and consistent under unchanged state.",
  "level": "practical",
  "route": "#theory/java/oop:object-contracts",
  "prereqs": [
   "oop:classes"
  ]
 },
 {
  "id": "oop:records",
  "prompt": "How would you adapt the snapshot if each list element were a mutable object?",
  "referenceText": "A final record component fixes the reference. For a receipt that must retain its original stages, copy the list structure in the compact constructor. String elements are immutable.",
  "level": "practical",
  "route": "#theory/java/oop:records",
  "prereqs": [
   "oop:constructors",
   "oop:object-contracts"
  ]
 },
 {
  "id": "oop:dependency-direction",
  "prompt": "If transport changes from SMTP to HTTP, which files should change and which tests should stay valid?",
  "referenceText": "Keep scheduling and retry policy independent of the vendor adapter. Dependency inversion guides dependency direction; interface segregation keeps the port focused, and composition supplies an implementation. Extend by adding an implementation when the contract really stays stable.",
  "level": "advanced",
  "route": "#theory/java/oop:dependency-direction",
  "prereqs": [
   "oop:composition"
  ]
 },
 {
  "id": "oop:behavior-refactor",
  "prompt": "What tests would show that adding tracing no longer changes how many deliveries were attempted?",
  "referenceText": "Extract cohesive rules that change for different reasons. First characterize visible behavior, including failure translation. Move timing into a wrapper and let the same sender tests run before and after. The single responsibility principle asks which reason changes each module. It gives no fixed class-size rule.",
  "level": "practical",
  "route": "#theory/java/oop:behavior-refactor",
  "prereqs": [
   "oop:encapsulation",
   "oop:composition"
  ]
 },
 {
  "id": "oop:model-interview",
  "prompt": "Start with retryable versus permanent outcomes. Follow up with duplicate delivery, test doubles and the evolution of the sender contract.",
  "referenceText": "Review a service that constructs valid receipts, submits delivery and retries failures. Keep validity in the receipt, policy in the service, and protocol behind a sender port. Decide whether the receiver owns or borrows its collaborators.",
  "level": "advanced",
  "route": "#theory/java/oop:model-interview",
  "prereqs": [
   "oop:constructors",
   "oop:abstract-types"
  ]
 },
 {
  "id": "db:relational",
  "prompt": "Model employee assignments where a person can belong to multiple teams over time.",
  "referenceText": "A relation describes rows over named attributes. Candidate keys identify rows uniquely and minimally. Choose one primary key. A composite key may need both order ID and line number. A nullable foreign key can represent an optional staff team.",
  "level": "foundation",
  "route": "#theory/db/db:relational",
  "prereqs": []
 },
 {
  "id": "db:filtering",
  "prompt": "Why can a filter using NOT omit rows whose quantity is unknown?",
  "referenceText": "SQL comparisons involving NULL normally produce UNKNOWN. Use IS NULL to detect absence, and PostgreSQL IS NOT DISTINCT FROM for null-safe equality. End ordered reports with a tie-breaker such as id and specify NULL placement where it matters.",
  "level": "foundation",
  "route": "#theory/db/db:filtering",
  "prereqs": [
   "db:relational"
  ]
 },
 {
  "id": "db:constraints",
  "prompt": "Where should you reject a missing SKU, a duplicate SKU and a negative quantity?",
  "referenceText": "Use primary and unique constraints for identity, foreign keys for references, and CHECK plus NOT NULL where a value is required. Keep important invariants in the database even when an API validates inputs too.",
  "level": "practical",
  "route": "#theory/db/db:constraints",
  "prereqs": [
   "db:filtering"
  ]
 },
 {
  "id": "db:joins",
  "prompt": "Predict the rows when a finance team has no staff and one staff member has no team.",
  "referenceText": "INNER returns matched pairs. LEFT keeps unmatched rows from the left, RIGHT keeps those on the right, and FULL keeps unmatched rows from both. The ON condition determines matches before NULL extension.",
  "level": "practical",
  "route": "#theory/db/db:joins",
  "prereqs": [
   "db:filtering",
   "db:constraints"
  ]
 },
 {
  "id": "db:aggregation",
  "prompt": "How would you show all teams with their staff counts, then keep only teams with two or more staff?",
  "referenceText": "Group staff by team to count assignments. In a left join use COUNT(staff.id) to count matched staff, since COUNT(*) also counts an unmatched team's placeholder row. HAVING restricts completed groups.",
  "level": "practical",
  "route": "#theory/db/db:aggregation",
  "prereqs": [
   "db:joins"
  ]
 },
 {
  "id": "db:subqueries",
  "prompt": "How would you find teams with no staff without being tripped up by unassigned employees?",
  "referenceText": "A correlated subquery refers to values from the outer row. Find empty teams with NOT EXISTS over staff keyed by each team. Avoid assuming the optimizer physically runs a full inner search per outer row.",
  "level": "practical",
  "route": "#theory/db/db:subqueries",
  "prereqs": [
   "db:aggregation"
  ]
 },
 {
  "id": "db:cte",
  "prompt": "Would you use a CTE, view or materialized view for a report shared by several teams? Why?",
  "referenceText": "A CTE names a relation within a statement. A recursive CTE starts with a base row and repeatedly extends it according to the recursive query. An ordinary view names a reusable query definition across statements.",
  "level": "advanced",
  "route": "#theory/db/db:cte",
  "prereqs": [
   "db:subqueries"
  ]
 },
 {
  "id": "db:windows",
  "prompt": "How would you rank employees per team and still return each employee?",
  "referenceText": "ROW_NUMBER labels rows within a partition and leaves each original row in the result. Add a stable tie-breaker when ranking. For running totals, be explicit about ROWS versus a frame that groups peers.",
  "level": "practical",
  "route": "#theory/db/db:windows",
  "prereqs": [
   "db:aggregation"
  ]
 },
 {
  "id": "db:normalization",
  "prompt": "Identify the update anomaly after a team rename and propose a decomposition.",
  "referenceText": "If team ID determines team name, storing it on every staff row repeats one fact. Moving team name to Teams avoids inconsistent renames. A deliberately denormalized read model may duplicate facts when a refresh or synchronization rule is explicit.",
  "level": "practical",
  "route": "#theory/db/db:normalization",
  "prereqs": [
   "db:relational"
  ]
 },
 {
  "id": "db:transactions",
  "prompt": "Can a transaction roll back a payment provider call? Where would you put the integration boundary?",
  "referenceText": "An order insert and a stock change belong in one transaction when both must succeed together. Atomicity is all-or-nothing. Consistency refers to preserving declared and application invariants. Isolation governs interactions. Durability concerns committed data under configured guarantees.",
  "level": "practical",
  "route": "#theory/db/db:transactions",
  "prereqs": [
   "db:constraints"
  ]
 },
 {
  "id": "db:conditional-update",
  "prompt": "How would you prevent two callers from confirming one seat without holding a lock across a network request?",
  "referenceText": "Place the owner predicate in the UPDATE itself and confirm only after a successful commit. This turns a racing read-before-write decision into a conditional state transition. Use returning row data or the update count to distinguish outcomes.",
  "level": "practical",
  "route": "#theory/db/db:conditional-update",
  "prereqs": [
   "db:transactions"
  ]
 },
 {
  "id": "db:isolation",
  "prompt": "Why do two identical inventory reads disagree in one PostgreSQL transaction?",
  "referenceText": "For the ordinary SELECTs in this PostgreSQL 17 trace, Read Committed takes a fresh snapshot for each command. Repeatable Read holds the snapshot acquired by the first non-transaction-control statement. Both levels exclude a concurrent uncommitted change.",
  "level": "advanced",
  "route": "#theory/db/db:isolation",
  "prereqs": [
   "db:transactions"
  ]
 },
 {
  "id": "db:locks",
  "prompt": "Two workers claim the same two items in reverse order. How would you reduce deadlocks?",
  "referenceText": "A locking read such as SELECT FOR UPDATE can make conflicting updates wait. A consistent acquisition order across workflows helps avoid cycles. If PostgreSQL detects a deadlock, it aborts one transaction. Retry the whole appropriate unit after rollback.",
  "level": "advanced",
  "route": "#theory/db/db:locks",
  "prereqs": [
   "db:transactions"
  ]
 },
 {
  "id": "db:mvcc",
  "prompt": "Why can a long-running read affect the lifetime of old versions?",
  "referenceText": "PostgreSQL stores row versions and uses snapshots to decide which are visible. A long-lived snapshot can keep older versions relevant to a reader and delay reclamation. Ordinary snapshot SELECTs differ from locking reads and writes.",
  "level": "advanced",
  "route": "#theory/db/db:mvcc",
  "prereqs": [
   "db:isolation"
  ]
 },
 {
  "id": "db:wal",
  "prompt": "Which records let a database recover a committed change whose data page was not written yet?",
  "referenceText": "Write-ahead logging allows recovery to reconstruct committed changes without forcing every changed data page to disk on commit. This assumes durability settings that make the relevant commit log durable.",
  "level": "advanced",
  "route": "#theory/db/db:wal",
  "prereqs": [
   "db:transactions"
  ]
 },
 {
  "id": "db:pages",
  "prompt": "Why can a filter require scanning the whole table even if a matching order appears on the first page?",
  "referenceText": "A sequential scan visits table data and checks row predicates. Page counts in the indexing episode are logical work in a small fixture. Cache state and storage determine physical I/O.",
  "level": "foundation",
  "route": "#theory/db/db:pages",
  "prereqs": [
   "db:filtering"
  ]
 },
 {
  "id": "db:b-tree",
  "prompt": "What does the database still need to check after landing at the leaf?",
  "referenceText": "Use separators in internal pages to route toward the key interval. Verify the actual key in the leaf. A matching index entry can identify a heap tuple. An index-only scan can still require heap checks for visibility.",
  "level": "practical",
  "route": "#theory/db/db:b-tree",
  "prereqs": [
   "db:pages"
  ]
 },
 {
  "id": "db:index-range",
  "prompt": "Trace the rows for a half-open order ID range crossing two leaves.",
  "referenceText": "Find the lower bound once, then walk forward through ordered entries. A half-open range includes the lower bound and excludes the upper bound. The SQL result still needs ORDER BY when presentation order matters.",
  "level": "practical",
  "route": "#theory/db/db:index-range",
  "prereqs": [
   "db:b-tree"
  ]
 },
 {
  "id": "db:composite-index",
  "prompt": "Would (customer_id, created_at) help fetch one customer's latest orders? What about all orders today?",
  "referenceText": "With a PostgreSQL 17 B-tree on customer_id then created_at, equality on customer and a range on time bound a contiguous scan. A predicate on time alone lacks the leading customer constraint and often benefits less.",
  "level": "advanced",
  "route": "#theory/db/db:composite-index",
  "prereqs": [
   "db:b-tree"
  ]
 },
 {
  "id": "db:query-plan",
  "prompt": "When the planner estimates ten rows but reads many more, what should you inspect before adding another index?",
  "referenceText": "Read operators and their estimated row counts first. With EXPLAIN ANALYZE, interpret observed rows and loops together. Planner cost is a relative unit. Buffer statistics add evidence about cache hits and reads.",
  "level": "advanced",
  "route": "#theory/db/db:query-plan",
  "prereqs": [
   "db:pages"
  ]
 },
 {
  "id": "db:index-cost",
  "prompt": "Why can an index pass a point-lookup benchmark yet hurt an import-heavy workload?",
  "referenceText": "An index can reduce read work for selective queries. Broad queries may favor a scan when many heap lookups would cost more. Inserts and indexed updates add maintenance and storage.",
  "level": "advanced",
  "route": "#theory/db/db:index-cost",
  "prereqs": [
   "db:query-plan"
  ]
 },
 {
  "id": "db:pagination",
  "prompt": "Design the cursor for an order feed with ties and explain what happens when rows are inserted.",
  "referenceText": "Order by a stable, unique key combination such as created_at and id. Use that same pair as the keyset boundary. Offset pages can drift when earlier rows change and large offsets can cost more work.",
  "level": "practical",
  "route": "#theory/db/db:pagination",
  "prereqs": [
   "db:filtering"
  ]
 },
 {
  "id": "db:backup",
  "prompt": "How would you recover to just before a mistaken update while keeping the current database intact?",
  "referenceText": "Combine a valid base backup and required WAL to recover to a target before a mistake. Measure recoverable data and restore time with a rehearsal performed in isolation.",
  "level": "practical",
  "route": "#theory/db/db:backup",
  "prereqs": [
   "db:wal"
  ]
 },
 {
  "id": "db:replication",
  "prompt": "Where should a checkout read its order immediately after commit when a replica is behind?",
  "referenceText": "An asynchronous standby can lag the primary and may lose recent primary commits after failover. If an order confirmation must be read immediately, choose a read-your-writes policy and account for promotion and fencing.",
  "level": "advanced",
  "route": "#theory/db/db:replication",
  "prereqs": [
   "db:transactions"
  ]
 },
 {
  "id": "db:db-interview",
  "prompt": "Design a seat hold with expiry, two simultaneous claims and a lost response after commit.",
  "referenceText": "Use a unique reservation key and a conditional transition in one transaction. Index the lookup key. Treat an interrupted response as ambiguous until a retry resolves the original request by its idempotency key. Consider expiry and cleanup separately.",
  "level": "advanced",
  "route": "#theory/db/db:db-interview",
  "prereqs": [
   "db:conditional-update",
   "db:index-range"
  ]
 },
 {
  "id": "os:processes",
  "prompt": "Why can two workers run the same executable while maintaining different user state?",
  "referenceText": "A process owns an address space and references to resources. The kernel tracks IDs, scheduling state, mappings and open resources in process bookkeeping, often called a PCB in teaching models. A process can become runnable, run, block, become runnable again and exit.",
  "level": "foundation",
  "route": "#theory/os/os:processes",
  "prereqs": []
 },
 {
  "id": "os:syscalls",
  "prompt": "Trace read on an empty pipe and explain when the caller can sleep.",
  "referenceText": "A system call is a controlled entry to kernel services. For a read, the kernel checks the descriptor and caller's access, then may return bytes, block, or report an error. Libraries can wrap calls or implement work entirely in user space. The kernel manages CPU time, memory protection and devices. A syscall requests a synchronous service. A device interrupt can arrive asynchronously while unrelated code is running.",
  "level": "foundation",
  "route": "#theory/os/os:syscalls",
  "prereqs": [
   "os:processes"
  ]
 },
 {
  "id": "os:threads",
  "prompt": "Which states does a second thread share when it handles the next request?",
  "referenceText": "Threads in a process normally share code, heap and open descriptors. They carry their own registers, instruction pointer and stack. Concurrent read-modify-write sequences can race even if each individual read or write is safe.",
  "level": "foundation",
  "route": "#theory/os/os:threads",
  "prereqs": [
   "os:processes"
  ]
 },
 {
  "id": "os:scheduling",
  "prompt": "Why can Round Robin improve first response while increasing overhead on real machines?",
  "referenceText": "FCFS serves ready work in arrival order. Non-preemptive SJF picks the shortest available burst. Round Robin rotates available tasks at quantum boundaries. A priority scheduler may prefer urgent work, with aging to reduce indefinite delay. Preemptive SJF, also called shortest remaining time first (SRTF), revisits the choice when a new job arrives. Turnaround is completion minus arrival. Subtract CPU burst from turnaround for waiting time in a CPU-only trace.",
  "level": "practical",
  "route": "#theory/os/os:scheduling",
  "prereqs": [
   "os:threads",
   "os:syscalls"
  ]
 },
 {
  "id": "os:context",
  "prompt": "Which state must survive a timer preemption, and what may differ when switching address spaces?",
  "referenceText": "A context switch preserves execution state such as registers and the program counter, and restores another thread's state. A process change may also change active address-translation context. Hardware and kernel policy determine which cached entries can be reused.",
  "level": "practical",
  "route": "#theory/os/os:context",
  "prereqs": [
   "os:scheduling"
  ]
 },
 {
  "id": "os:vm",
  "prompt": "Why can two processes use the same virtual address and reach different frames?",
  "referenceText": "Virtual memory gives a process a view independent of physical placement. Paging uses fixed-size chunks. Segmentation is a different model that can use variable-size regions with bounds and protection. Real address-space layouts depend on the ISA and OS. A fixed-size allocation can waste space inside its final page. With variable-sized contiguous segments, scattered free holes can prevent allocation even when their total is large enough.",
  "level": "foundation",
  "route": "#theory/os/os:vm",
  "prereqs": [
   "os:processes"
  ]
 },
 {
  "id": "os:paging",
  "prompt": "What changes when a TLB entry expires while the page is still resident?",
  "referenceText": "In this 4 KiB teaching model divide the virtual address by 4096 to split page and offset. A TLB entry can supply a cached translation. On a miss, a present page-table entry can still provide the frame; exact walk and refill mechanisms vary.",
  "level": "advanced",
  "route": "#theory/os/os:paging",
  "prereqs": [
   "os:vm"
  ]
 },
 {
  "id": "os:faults",
  "prompt": "Compare a first anonymous allocation, a read from an evicted mapped file and an invalid pointer.",
  "referenceText": "A valid nonresident mapping may be loaded or allocated on demand. Invalid or forbidden access is handled differently. When memory is scarce, a replacement policy can reclaim a frame. Dirty victims may need writeback; Clock is one way to approximate recency.",
  "level": "advanced",
  "route": "#theory/os/os:faults",
  "prereqs": [
   "os:paging"
  ]
 },
 {
  "id": "os:memory-mapping",
  "prompt": "Choose between reading a file into a buffer and mapping it when the program needs random access.",
  "referenceText": "File-backed mappings make file ranges accessible through virtual pages. A shared mapping can propagate modifications according to mapping and synchronization rules. A private mapping can use copy-on-write. File caching and writeback are separate from virtual address translation.",
  "level": "advanced",
  "route": "#theory/os/os:memory-mapping",
  "prereqs": [
   "os:paging",
   "os:files"
  ]
 },
 {
  "id": "os:files",
  "prompt": "Why can two duplicated descriptors observe a shared read position?",
  "referenceText": "A file descriptor is a process-local handle. Duplicated descriptors can refer to the same open file description and share its offset. Close releases one descriptor reference. A socket and pipe can have descriptors too.",
  "level": "foundation",
  "route": "#theory/os/os:files",
  "prereqs": [
   "os:syscalls"
  ]
 },
 {
  "id": "os:filesystem",
  "prompt": "Use rename, an open descriptor and a hard link to explain which parts of a file's identity can change.",
  "referenceText": "A directory associates names with file identities. Unix-like systems use inode metadata and filesystem-specific structures to locate data. A hard link can add another name for the same file identity. A symbolic link stores a path to resolve. Linux checks search permission on parent directories and the requested access on the final object. For example 0640 allows the owner read and write, the group read, and others neither under basic mode bits.",
  "level": "practical",
  "route": "#theory/os/os:filesystem",
  "prereqs": [
   "os:files"
  ]
 },
 {
  "id": "os:sync",
  "prompt": "Which primitive protects a balance and which limits calls to a worker pool?",
  "referenceText": "Protect a read-modify-write invariant with a mutex around the whole sequence. A counting semaphore can admit a bounded number of workers to a scarce resource. Define who releases access and when it happens on errors.",
  "level": "practical",
  "route": "#theory/os/os:sync",
  "prereqs": [
   "os:threads"
  ]
 },
 {
  "id": "os:conditions",
  "prompt": "Explain the lock and loop around waiting for a work item.",
  "referenceText": "Wait on a condition variable while the predicate is false, under its mutex. Waiting releases the mutex and re-acquires it before returning. Wakeups and competing consumers mean one notification is not proof that the predicate still holds. For a bounded producer-consumer queue, protect count and contents under one lock. Producers wait while full and consumers while empty. Readers-writers policies instead allow concurrent readers while excluding writers.",
  "level": "advanced",
  "route": "#theory/os/os:conditions",
  "prereqs": [
   "os:sync"
  ]
 },
 {
  "id": "os:deadlock",
  "prompt": "Show the cycle for two transactions acquiring the same two locks in reverse order.",
  "referenceText": "Deadlock needs mutual exclusion, hold-and-wait, no forced resource preemption and circular wait. A global acquisition order removes circular wait for covered locks. Avoidance instead evaluates whether a grant could leave an unsafe state when resource claims are known. Starvation leaves a participant waiting while others progress. In livelock the participants keep reacting to each other without completing work.",
  "level": "advanced",
  "route": "#theory/os/os:deadlock",
  "prereqs": [
   "os:sync"
  ]
 },
 {
  "id": "os:io",
  "prompt": "How would a server handle a nonblocking socket that becomes unreadable after an event?",
  "referenceText": "A blocking descriptor can park a caller until data or an error. Nonblocking reads can report that no data is ready. A readiness mechanism such as epoll lets one thread monitor multiple Linux descriptors. Events can become stale, so handle EAGAIN.",
  "level": "practical",
  "route": "#theory/os/os:io",
  "prereqs": [
   "os:files"
  ]
 },
 {
  "id": "os:ipc",
  "prompt": "What makes shared memory a poor default for two independent services?",
  "referenceText": "A pipe connects endpoints for bytes. Sockets can communicate locally or across a network. Shared memory avoids copying between address spaces for the shared region, but participants need a synchronization and ownership protocol.",
  "level": "practical",
  "route": "#theory/os/os:ipc",
  "prereqs": [
   "os:processes",
   "os:files"
  ]
 },
 {
  "id": "os:signals",
  "prompt": "Design a shutdown sequence for a parent managing worker processes.",
  "referenceText": "On Unix-like systems a process can normally handle SIGTERM for orderly shutdown, while SIGKILL cannot be caught. A parent collects a child's exit status with wait. Keep signal-handler work compatible with platform safety rules, then coordinate cleanup in normal code.",
  "level": "practical",
  "route": "#theory/os/os:signals",
  "prereqs": [
   "os:syscalls"
  ]
 },
 {
  "id": "os:containers",
  "prompt": "Which mechanism explains why a worker sees few processes but still competes for CPU?",
  "referenceText": "Linux namespaces isolate views such as process IDs, network devices or mount points. Cgroups organize processes and apply configured accounting and resource controls. A container typically uses both plus separate security controls.",
  "level": "practical",
  "route": "#theory/os/os:containers",
  "prereqs": [
   "os:processes",
   "os:vm"
  ]
 },
 {
  "id": "os:observability",
  "prompt": "What measurements separate CPU, locked resources and slow disk during a latency spike?",
  "referenceText": "Start with latency distributions and a reproducible request. Check CPU utilization plus run queue, memory pressure plus reclaim and faults, and I/O or lock wait. Linux PSI measures time tasks stall on resources and can corroborate contention.",
  "level": "practical",
  "route": "#theory/os/os:observability",
  "prereqs": [
   "os:scheduling",
   "os:vm",
   "os:io"
  ]
 },
 {
  "id": "os:os-interview",
  "prompt": "A service slows after parallelism doubles. Which two competing explanations would you test first?",
  "referenceText": "Start with arrivals, service time and capacity. Identify whether workers queue for CPUs, block on shared locks or wait on I/O. Pair a thread snapshot with resource and request measurements, then change one variable and compare outcomes.",
  "level": "advanced",
  "route": "#theory/os/os:os-interview",
  "prereqs": [
   "os:deadlock",
   "os:observability"
  ]
 },
 {
  "id": "net:layers",
  "prompt": "Which addresses and headers can change at a router while the application request stays the same?",
  "referenceText": "The Internet model groups application, transport, Internet and link concerns. The OSI seven-layer model is a teaching vocabulary with presentation and session layers described separately. Encapsulation adds layer-specific headers. A next-hop frame is distinct from an end-to-end application message.",
  "level": "foundation",
  "route": "#theory/net/net:layers",
  "prereqs": []
 },
 {
  "id": "net:url",
  "prompt": "Why can two hostnames sharing an address still be different origins?",
  "referenceText": "A URL provides scheme, hostname, effective port and resource components. For a conventional HTTPS origin, scheme, host and port define origin identity. The fragment stays client-side. The existing Journey follows one fresh navigation using TCP and TLS.",
  "level": "foundation",
  "route": "#theory/net/net:url",
  "prereqs": []
 },
 {
  "id": "net:ip",
  "prompt": "Given a default route, a /16 and a matching /24, which route is preferred and why?",
  "referenceText": "A router matches a destination against its routing information and forwards via a next hop. Longer matching prefixes are more specific, while routing protocols or configuration populate candidates. Link addressing changes as packets cross different links. IPv4 has 32 address bits and IPv6 has 128. An IPv6 /64 leaves 64 bits outside the prefix. On Ethernet IPv6 uses Neighbor Discovery instead of IPv4 ARP.",
  "level": "foundation",
  "route": "#theory/net/net:ip",
  "prereqs": [
   "net:layers"
  ]
 },
 {
  "id": "net:cidr",
  "prompt": "Are 192.0.2.70 and 192.0.2.127 in the same /26? What about 192.0.2.128?",
  "referenceText": "IPv4 has 32 bits. A /26 fixes 26 leading bits, leaving 64 addresses. Both endpoints belong to the CIDR interval. For example 192.0.2.70/26 spans .64 through .127.",
  "level": "practical",
  "route": "#theory/net/net:cidr",
  "prereqs": [
   "net:ip"
  ]
 },
 {
  "id": "net:lan",
  "prompt": "What MAC address should a client use for a frame carrying a packet addressed to a remote service?",
  "referenceText": "A host uses ARP to resolve an IPv4 next-hop address on its local link. For a remote IP, that next hop is usually a gateway. An Ethernet switch normally learns source MACs and forwards known unicast frames by destination. IPv6 uses Neighbor Discovery rather than ARP.",
  "level": "practical",
  "route": "#theory/net/net:lan",
  "prereqs": [
   "net:ip"
  ]
 },
 {
  "id": "net:nat",
  "prompt": "Trace an outbound request from a newly leased laptop through its gateway and back.",
  "referenceText": "DHCP can lease an address and supply options such as router and DNS server information. Traditional port-address translation tracks flows by translated address and port so replies can be mapped back. These solve different deployment needs.",
  "level": "practical",
  "route": "#theory/net/net:nat",
  "prereqs": [
   "net:ip",
   "net:lan"
  ]
 },
 {
  "id": "net:dns",
  "prompt": "Who follows the referrals in a cold case and when can that work be avoided?",
  "referenceText": "The Journey's cold case walks delegations through root and top-level domain servers to the authority. The recursive resolver returns an answer to the stub. A real browser may use a different resolver arrangement or cached records.",
  "level": "practical",
  "route": "#theory/net/net:dns",
  "prereqs": [
   "net:url",
   "net:ip"
  ]
 },
 {
  "id": "net:dns-cache",
  "prompt": "An old hostname continues returning NXDOMAIN after deployment. What records and TTLs would you check?",
  "referenceText": "Positive answers have TTLs. Authoritative negative answers can be cached under negative caching rules. An existing name with no record of the requested type is distinct from a name that does not exist and a temporary failure.",
  "level": "practical",
  "route": "#theory/net/net:dns-cache",
  "prereqs": [
   "net:dns"
  ]
 },
 {
  "id": "net:transport",
  "prompt": "Why might a realtime media path choose datagrams while a file transfer needs reliable delivery?",
  "referenceText": "TCP establishes a connection and exposes an ordered byte stream with loss recovery and flow control. UDP preserves datagram boundaries but leaves delivery, duplicate handling and ordering to a higher layer if needed.",
  "level": "practical",
  "route": "#theory/net/net:transport",
  "prereqs": [
   "net:ip"
  ]
 },
 {
  "id": "net:tcp",
  "prompt": "Explain how a peer can stop sending while still receiving on the same connection.",
  "referenceText": "The normal TCP handshake synchronizes sequence spaces. A FIN closes its sender's byte stream after prior data. The other direction can remain open. A reset aborts rather than providing ordinary end-of-stream semantics.",
  "level": "practical",
  "route": "#theory/net/net:tcp",
  "prereqs": [
   "net:transport"
  ]
 },
 {
  "id": "net:tcp-loss",
  "prompt": "What does ACK 1301 mean and what might prevent the sender from transmitting more?",
  "referenceText": "A TCP ACK identifies the next byte expected in order. After SYN at sequence 1000, expect ACK 1001; 300 in-order bytes from 1001 yield ACK 1301. Retransmit missing bytes as TCP's detection rules require. Flow control protects receiver capacity; congestion control adapts offered load to the path.",
  "level": "advanced",
  "route": "#theory/net/net:tcp-loss",
  "prereqs": [
   "net:tcp"
  ]
 },
 {
  "id": "net:http",
  "prompt": "What happens to login state when an HTTP connection is replaced but a valid session cookie is still sent?",
  "referenceText": "HTTP methods, status codes, headers and representations describe an exchange independently of transport. A server can issue Set-Cookie and a client can send a scoped Cookie on later requests. An application may use a cookie as a session identifier to look up server-side state. CORS controls browser response sharing across origins. Some requests first need a successful OPTIONS preflight. Server authorization still applies to every request.",
  "level": "foundation",
  "route": "#theory/net/net:http",
  "prereqs": [
   "net:url"
  ]
 },
 {
  "id": "net:tls",
  "prompt": "A TCP handshake completed but TLS rejected the name. What does that tell you about each layer?",
  "referenceText": "TLS 1.3 negotiates keys and authenticates its peer according to the handshake and validation policy. In ordinary HTTPS, check certificate trust and the requested service identity. Established keys protect later application traffic; successful TCP alone provides neither property.",
  "level": "practical",
  "route": "#theory/net/net:tls",
  "prereqs": [
   "net:tcp",
   "net:http"
  ]
 },
 {
  "id": "net:http-cache",
  "prompt": "Why can a service be up and still show yesterday's report? What cache evidence would you inspect?",
  "referenceText": "HTTP caching controls response reuse. Freshness rules can let a cache reuse a stored response. A stale response can often be revalidated with If-None-Match, and 304 lets a cache update metadata and reuse the stored representation.",
  "level": "practical",
  "route": "#theory/net/net:http-cache",
  "prereqs": [
   "net:http"
  ]
 },
 {
  "id": "net:http-versions",
  "prompt": "Compare what a packet loss can block when multiple requests share HTTP/2 or HTTP/3.",
  "referenceText": "HTTP/1.1 uses text start lines and can reuse a connection. HTTP/2 frames and multiplexes streams, usually over TLS and TCP on the web. HTTP/3 maps HTTP to QUIC streams over UDP. QUIC avoids TCP's cross-stream delivery blocking from loss in one stream, though the connection still shares congestion control.",
  "level": "advanced",
  "route": "#theory/net/net:http-versions",
  "prereqs": [
   "net:tcp",
   "net:http"
  ]
 },
 {
  "id": "net:proxies",
  "prompt": "Where should you look for a 503 if a reverse proxy and origin log requests separately?",
  "referenceText": "A forward proxy represents clients to destinations, often enforcing client egress policy. A reverse proxy fronts origin services, routing requests and optionally terminating TLS. With termination the hop to the origin can use a separate upstream connection and identity policy.",
  "level": "practical",
  "route": "#theory/net/net:proxies",
  "prereqs": [
   "net:http"
  ]
 },
 {
  "id": "net:load-balancing",
  "prompt": "How can evenly distributed connections produce uneven HTTP/2 request load?",
  "referenceText": "A load balancer chooses among backends using a policy such as round robin, least connections or affinity. Health probes and outlier data inform eligibility. Request-aware balancing and connection-aware balancing distribute different units.",
  "level": "advanced",
  "route": "#theory/net/net:load-balancing",
  "prereqs": [
   "net:proxies"
  ]
 },
 {
  "id": "net:websocket",
  "prompt": "Choose WebSocket or SSE for a live status dashboard and explain the trade-off.",
  "referenceText": "A WebSocket establishes a bidirectional message channel. The common HTTP/1.1 setup upgrades the connection. SSE sends server events over a streaming HTTP response and can reconnect with an event ID. Plan timeouts, reconnect and replay behavior. Polling is simpler for infrequent updates but pays per request and can delay visibility until the next poll.",
  "level": "practical",
  "route": "#theory/net/net:websocket",
  "prereqs": [
   "net:http"
  ]
 },
 {
  "id": "net:timeouts",
  "prompt": "How would you distinguish a connection deadline from an upstream HTTP timeout and choose a safe retry?",
  "referenceText": "Name resolution, connection setup, TLS and service work can each consume time. Use a request-wide deadline with stage limits where appropriate. Retry only when semantics and budgets permit; use backoff and jitter to avoid adding pressure during outages. Measure pool checkout separately from connection establishment. A reusable socket avoids setup only while healthy. Bound pool waits and clean up on timeout so stalled calls cannot occupy every lease.",
  "level": "practical",
  "route": "#theory/net/net:timeouts",
  "prereqs": [
   "net:http",
   "net:tcp"
  ]
 },
 {
  "id": "net:net-interview",
  "prompt": "A page loads stale data with HTTP 200. Which layer is working in the trace and what would you inspect next?",
  "referenceText": "Reconstruct which stage succeeded before a failure. An explicit name error, reset, identity failure, service response or malformed business result narrows the search differently. Check logs at the boundary before concluding root cause.",
  "level": "advanced",
  "route": "#theory/net/net:net-interview",
  "prereqs": [
   "net:dns",
   "net:tls",
   "net:http",
   "net:timeouts",
   "net:load-balancing"
  ]
 },
 {
  "id": "hibernate:entities",
  "prompt": "Which identifier would you choose for a purchase and what does the generator mean for insertion timing?",
  "referenceText": "Map a Purchase entity to a table with a stable identifier. Assigned, sequence-based and identity-generated values have different application and database timing. Let a schema and provider-specific mapping decide the strategy. A row can outlive any particular Java object.",
  "level": "foundation",
  "route": "#theory/hibernate/hibernate:entities",
  "prereqs": [
   "db:relational",
   "db:transactions"
  ]
 },
 {
  "id": "hibernate:context",
  "prompt": "Why are two find calls in one context different from finding the same row in two contexts?",
  "referenceText": "The Jakarta Persistence context tracks a unique managed instance for an entity identity. It detects managed state changes and may satisfy repeated identity lookups. Closing or clearing the context ends that management relationship.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:context",
  "prereqs": [
   "hibernate:entities"
  ]
 },
 {
  "id": "hibernate:states",
  "prompt": "What happens when you change the state of an object after it is detached?",
  "referenceText": "New objects are outside the context. Persist makes an entity managed. Detach stops management while keeping its Java state. Remove marks a managed entity for deletion. Merge returns a managed instance representing copied state.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:states",
  "prereqs": [
   "hibernate:context"
  ]
 },
 {
  "id": "hibernate:flush",
  "prompt": "Which parts of the system can see a flushed update before the writer commits?",
  "referenceText": "Dirty checking detects changes to managed state. Flush synchronizes those changes to SQL. Query and flush mode can affect when flushing occurs. The lab uses explicit flush points to make the sequence clear.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:flush",
  "prereqs": [
   "hibernate:states"
  ]
 },
 {
  "id": "hibernate:transactions",
  "prompt": "If order flush succeeds and later work fails, which records must be reloaded or discarded?",
  "referenceText": "A transaction gives the ORM a boundary for synchronizing and committing a coherent change. A separate connection cannot read an uncommitted change in this PostgreSQL fixture. After rollback, discard or reload the affected context rather than relying on in-memory fields.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:transactions",
  "prereqs": [
   "hibernate:flush",
   "db:transactions"
  ]
 },
 {
  "id": "hibernate:associations",
  "prompt": "Which side should change when transferring a Line to a different Purchase?",
  "referenceText": "With a bidirectional one-to-many, the many-to-one side owning the join column writes the FK. Keep both Java sides consistent in helper methods. A one-to-one often has a unique FK, and a many-to-many commonly uses a join table owned by one side.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:associations",
  "prereqs": [
   "hibernate:entities"
  ]
 },
 {
  "id": "hibernate:cascade",
  "prompt": "Which should you use for a purchase line, and which should you avoid for a shared product?",
  "referenceText": "Cascades propagate configured operations to associated entities. Orphan removal fits privately owned children that should disappear when removed from their parent relationship. Removing a many-to-many link should not ordinarily delete the target shared by others.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:cascade",
  "prereqs": [
   "hibernate:associations"
  ]
 },
 {
  "id": "hibernate:fetch",
  "prompt": "How would you supply data for an API response without relying on a still-open session during serialization?",
  "referenceText": "Jakarta Persistence treats LAZY as a hint and EAGER as a requirement of availability. Hibernate may fetch via joins or additional selects. Accessing an uninitialized association after closing the required context can fail.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:fetch",
  "prereqs": [
   "hibernate:context",
   "hibernate:associations"
  ]
 },
 {
  "id": "hibernate:queries",
  "prompt": "Choose a query style for rendering a report versus editing purchase state.",
  "referenceText": "JPQL names entity types and mapped attributes. Select managed entities for a transactional edit. Select scalar or DTO projections when a read report only needs certain fields. A fetch join initializes an association on the selected entity.",
  "level": "practical",
  "route": "#theory/hibernate/hibernate:queries",
  "prereqs": [
   "hibernate:context",
   "db:filtering"
  ]
 },
 {
  "id": "hibernate:n-plus-one",
  "prompt": "Show how you would measure an N+1 issue and choose between fetch join, batching and projection.",
  "referenceText": "In Hibernate 6.6.15.Final with batching and shared caches disabled, the verified fixture loads 100 parents and touches each lazy collection. It emits 101 SELECTs. A bounded collection fetch join emits 1. A query projection also emits 1 for this summary.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:n-plus-one",
  "prereqs": [
   "hibernate:fetch"
  ]
 },
 {
  "id": "hibernate:fetch-pagination",
  "prompt": "How would you return fifty purchases with their lines without losing parents or loading every row?",
  "referenceText": "A collection join can duplicate parent rows in SQL. Combining collection fetch joins and limits can force Hibernate to limit in memory or reject the query when configured. Page stable parent IDs first, then fetch the associations for that bounded set.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:fetch-pagination",
  "prereqs": [
   "hibernate:n-plus-one",
   "hibernate:queries",
   "db:pagination"
  ]
 },
 {
  "id": "hibernate:locking",
  "prompt": "Two operators edit one purchase. When would you surface an optimistic conflict instead of serializing edits?",
  "referenceText": "With optimistic locking, a versioned update checks the prior version and reports a conflict for a stale row. With pessimistic locking the provider acquires the underlying database lock within a transaction. Choose based on contention, conflict semantics and wait budgets.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:locking",
  "prereqs": [
   "hibernate:transactions"
  ]
 },
 {
  "id": "hibernate:batching",
  "prompt": "How would you limit memory during an import while protecting its required commit semantics?",
  "referenceText": "Use bounded flush and clear intervals in a long import. JDBC batching groups compatible statements when configured and supported. The ID strategy, statement order and driver can affect batching.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:batching",
  "prereqs": [
   "hibernate:flush"
  ]
 },
 {
  "id": "hibernate:cache",
  "prompt": "Which cache would explain repeated find calls returning the same managed instance, and which might reduce later requests?",
  "referenceText": "The first-level persistence context is intrinsic to managing identity. Hibernate's second-level cache is optional, provider-configured and region-scoped. Query caching is a separate choice. Cache policy and invalidation determine freshness trade-offs.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:cache",
  "prereqs": [
   "hibernate:context"
  ]
 },
 {
  "id": "hibernate:pool",
  "prompt": "How would you separate connection starvation from a row lock during a slow import?",
  "referenceText": "A pool limits concurrent physical connections. A caller can wait before SQL even starts. Check active leases, waiters and hold time. Close application-owned JDBC resources on every exit. For a managed transaction let the transaction manager release its connection.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:pool",
  "prereqs": [
   "hibernate:transactions",
   "db:locks"
  ]
 },
 {
  "id": "hibernate:orm-interview",
  "prompt": "Diagnose a slow paged endpoint that loads purchase lines and occasionally loses a status update.",
  "referenceText": "Start with executed SQL, row counts and a cold context. Inspect association access during serialization. Compare bounded fetching and a projection. Preserve the read shape and the version conflict contract while changing query strategy.",
  "level": "advanced",
  "route": "#theory/hibernate/hibernate:orm-interview",
  "prereqs": [
   "hibernate:n-plus-one",
   "hibernate:locking"
  ]
 },
 {
  "id": "spring:boot",
  "prompt": "Which pieces belong to Spring Framework, and what does Boot add?",
  "referenceText": "Spring Framework supplies the IoC container, MVC and transaction abstractions. Boot adds dependency conventions, starters, auto-configuration and executable packaging. SpringApplication starts an ApplicationContext and ordinarily a web server for a servlet app.",
  "level": "foundation",
  "route": "#theory/spring/spring:boot",
  "prereqs": [
   "oop:classes"
  ]
 },
 {
  "id": "spring:di",
  "prompt": "Why prefer constructor injection for mandatory collaborators?",
  "referenceText": "Inversion of control means the container constructs and wires registered objects. A constructor makes required dependencies explicit and permits plain unit tests. With one constructor Spring can inject it without Autowired.",
  "level": "foundation",
  "route": "#theory/spring/spring:di",
  "prereqs": [
   "spring:boot",
   "oop:composition"
  ]
 },
 {
  "id": "spring:beans",
  "prompt": "How do you choose a scope and ensure the resource owner closes it?",
  "referenceText": "Spring singleton is normally one bean per container and bean definition. A prototype is created when requested, and Spring does not automatically manage its full destruction lifecycle. Request scope is tied to a web request. Initialization callbacks run after applicable dependencies have been supplied.",
  "level": "practical",
  "route": "#theory/spring/spring:beans",
  "prereqs": [
   "spring:di"
  ]
 },
 {
  "id": "spring:autoconfig",
  "prompt": "How would you explain an unexpected bean or a configuration that did not activate?",
  "referenceText": "SpringBootApplication combines configuration, auto-configuration and component scanning. Boot conditions can depend on classes, settings or existing beans. Explicit application beans can replace defaults when configured conditions provide that behavior.",
  "level": "practical",
  "route": "#theory/spring/spring:autoconfig",
  "prereqs": [
   "spring:boot",
   "spring:beans"
  ]
 },
 {
  "id": "spring:configuration",
  "prompt": "How would you diagnose which property source won without printing any secret value?",
  "referenceText": "Boot resolves property sources with documented precedence. Bind related values to ConfigurationProperties and validate required inputs. Keep credentials in protected external configuration with deliberate scope, rotation and redaction.",
  "level": "practical",
  "route": "#theory/spring/spring:configuration",
  "prereqs": [
   "spring:boot"
  ]
 },
 {
  "id": "spring:profiles",
  "prompt": "When should you choose a profile rather than a property flag or a test override?",
  "referenceText": "Profiles activate selected beans and profile-specific configuration documents. They are useful for runtime wiring, with environment-specific values supplied independently. Keep ordinary order rules and transaction semantics consistent across environments.",
  "level": "practical",
  "route": "#theory/spring/spring:profiles",
  "prereqs": [
   "spring:configuration"
  ]
 },
 {
  "id": "spring:mvc",
  "prompt": "Locate mapping, deserialization, validation, service work and response serialization in one request.",
  "referenceText": "A servlet container calls filters before dispatch. Spring MVC resolves a handler and arguments. A message converter reads JSON into a DTO and validation can reject it before the controller body runs. The controller delegates to a service. For a JSON response body, Spring MVC uses a message converter to serialize the returned value.",
  "level": "practical",
  "route": "#theory/spring/spring:mvc",
  "prereqs": [
   "spring:boot",
   "spring:autoconfig",
   "net:http"
  ]
 },
 {
  "id": "spring:validation",
  "prompt": "How do you separate syntax, input shape, authorization and business-rule failures?",
  "referenceText": "A request converter can reject unreadable JSON. After binding, Jakarta Validation checks declared constraints. The service checks business invariants using current state, with durable constraints or conditional writes where concurrency matters.",
  "level": "practical",
  "route": "#theory/spring/spring:validation",
  "prereqs": [
   "spring:mvc"
  ]
 },
 {
  "id": "spring:errors",
  "prompt": "How would you return consistent errors from both MVC and the security chain?",
  "referenceText": "Use controller advice to translate application exceptions to stable HTTP responses, without returning internal stack traces. Errors raised earlier by security filters use the security entry point or access-denied handler. HTTP status and body code serve different audiences.",
  "level": "practical",
  "route": "#theory/spring/spring:errors",
  "prereqs": [
   "spring:validation"
  ]
 },
 {
  "id": "spring:service",
  "prompt": "Where would you enforce stock, serialize JSON and filter a lookup by owner?",
  "referenceText": "A controller owns transport concerns and a service applies workflow rules. A repository expresses persistence access. Separate DTOs protect the HTTP contract from accidental entity field exposure and persistence lifecycle details.",
  "level": "practical",
  "route": "#theory/spring/spring:service",
  "prereqs": [
   "spring:mvc",
   "spring:di",
   "spring:errors"
  ]
 },
 {
  "id": "spring:transactions",
  "prompt": "Why can the same annotated method behave differently when invoked externally or via this?",
  "referenceText": "By default in this configuration, Spring rolls back on unhandled unchecked exceptions and Error. Checked exceptions normally commit unless configured otherwise. Proxy-based interception applies to eligible calls through the proxy; an internal this call does not apply that method's annotation.",
  "level": "advanced",
  "route": "#theory/spring/spring:transactions",
  "prereqs": [
   "spring:service",
   "db:transactions",
   "hibernate:transactions"
  ]
 },
 {
  "id": "spring:propagation",
  "prompt": "When should an audit survive a business transaction failure, and what resources does that require?",
  "referenceText": "REQUIRED normally joins an existing transaction or opens one. REQUIRES_NEW suspends the outer transaction and runs with separate physical resources. An inner joined scope can mark the shared transaction rollback-only.",
  "level": "advanced",
  "route": "#theory/spring/spring:propagation",
  "prereqs": [
   "spring:transactions"
  ]
 },
 {
  "id": "spring:repositories",
  "prompt": "How do a JPA repository, Hibernate and a migration tool each contribute to a durable order write?",
  "referenceText": "Spring Data generates repository behavior from declared interfaces and supports derived queries such as findByIdAndOwner. JPA maps entities and manages their lifecycle. Use versioned migrations for controlled schema evolution and validate the mappings against it.",
  "level": "practical",
  "route": "#theory/spring/spring:repositories",
  "prereqs": [
   "spring:transactions",
   "hibernate:queries"
  ]
 },
 {
  "id": "spring:pagination",
  "prompt": "How would you design stable pagination for a continuously updated order feed?",
  "referenceText": "Spring Data supports paging and sorting. Bound page size and restrict externally supplied sort fields. Add a unique tie-breaker such as ID. Page commonly carries total-count metadata, while a Slice can answer whether another slice exists without a total count.",
  "level": "practical",
  "route": "#theory/spring/spring:pagination",
  "prereqs": [
   "spring:repositories",
   "db:pagination"
  ]
 },
 {
  "id": "spring:security-boundary",
  "prompt": "Distinguish a missing credential, a forbidden action and an order owned by another buyer.",
  "referenceText": "Authentication establishes an identity. Authorization checks whether that identity can perform this action on this resource. Sessions normally maintain server-side state with a cookie identifier. Bearer credentials require validation and careful storage and expiry decisions.",
  "level": "practical",
  "route": "#theory/spring/spring:security-boundary",
  "prereqs": [
   "spring:mvc"
  ]
 },
 {
  "id": "spring:security-filters",
  "prompt": "Where should the application map unauthenticated versus forbidden requests?",
  "referenceText": "Spring Security's servlet filter proxy chooses the first matching SecurityFilterChain. Authentication and access decisions run before MVC in the normal chain. Review matchers and filter order. Narrow what a custom filter inspects or changes.",
  "level": "advanced",
  "route": "#theory/spring/spring:security-filters",
  "prereqs": [
   "spring:security-boundary"
  ]
 },
 {
  "id": "spring:cors",
  "prompt": "Why might curl work while the browser cannot read the response?",
  "referenceText": "CORS is browser enforcement of cross-origin access to responses and may include a preflight. Handle CORS before an authentication filter that would otherwise reject a credential-free preflight. Configure precise origins, methods and credential behavior for the browser app.",
  "level": "practical",
  "route": "#theory/spring/spring:cors",
  "prereqs": [
   "spring:security-boundary",
   "net:url"
  ]
 },
 {
  "id": "spring:csrf",
  "prompt": "When does a backend with no server-side session still need CSRF analysis?",
  "referenceText": "Browsers can attach session cookies to some cross-site requests. A server can require a CSRF token for state-changing browser requests, with same-site cookie choices and origin checks as additional layers. Evaluate how authentication is actually attached.",
  "level": "practical",
  "route": "#theory/spring/spring:csrf",
  "prereqs": [
   "spring:security-boundary"
  ]
 },
 {
  "id": "spring:testing",
  "prompt": "Which regression suite should prove the 409 response, and which should prove stored stock did not change?",
  "referenceText": "Use units for business rules, MVC slices for mapping, validation and error views, and full integration tests for wiring, transactions, security and storage. Test the important guarantee at the layer that provides it.",
  "level": "practical",
  "route": "#theory/spring/spring:testing",
  "prereqs": [
   "spring:service"
  ]
 },
 {
  "id": "spring:integration-tests",
  "prompt": "How will you prove the retry waited on the unique key rather than running later?",
  "referenceText": "A Boot test can load the real application context and security chain while MockMvc drives servlet requests. Use isolated seed data, bounded coordination and separate transactions for conflicting writes. Inspect database state after responses.",
  "level": "practical",
  "route": "#theory/spring/spring:integration-tests",
  "prereqs": [
   "spring:testing"
  ]
 },
 {
  "id": "spring:actuator",
  "prompt": "What should happen when the database is unavailable and restarting every application instance would make things worse?",
  "referenceText": "Actuator provides management endpoints with configurable access and exposure. Keep liveness independent of fragile downstream services when restarting cannot repair them. Readiness can represent whether this instance should receive new work.",
  "level": "practical",
  "route": "#theory/spring/spring:actuator",
  "prereqs": [
   "spring:boot"
  ]
 },
 {
  "id": "spring:metrics",
  "prompt": "Which signals distinguish an inventory conflict spike from a database outage?",
  "referenceText": "Record rates, errors and latency with bounded labels. Use trace or correlation IDs in structured logs and retain useful error categories. Treat payloads, credentials and key material as sensitive and avoid logging them by default.",
  "level": "practical",
  "route": "#theory/spring/spring:metrics",
  "prereqs": [
   "spring:actuator"
  ]
 },
 {
  "id": "spring:async",
  "prompt": "Where would you place transaction and cancellation boundaries for an order export?",
  "referenceText": "Async execution moves work to an executor when applied through the configured interception boundary. Thread-local transaction and security context do not automatically follow arbitrary thread changes. Control capacity, lifetime and how failures return.",
  "level": "advanced",
  "route": "#theory/spring/spring:async",
  "prereqs": [
   "spring:service",
   "java:executors"
  ]
 },
 {
  "id": "spring:events",
  "prompt": "What survives a crash immediately after the order commits?",
  "referenceText": "An in-process event is useful for decoupling local listeners. A transaction-bound listener can defer action to a phase such as AFTER_COMMIT. For reliable external publication, persist a durable outbox entry with the business write and handle delivery retries.",
  "level": "advanced",
  "route": "#theory/spring/spring:events",
  "prereqs": [
   "spring:transactions"
  ]
 },
 {
  "id": "spring:cache",
  "prompt": "How would you avoid serving the previous buyer's result or stale summary after a commit?",
  "referenceText": "Cache only a well-defined read shape. Choose keys that capture identity, ownership and other dimensions that change the result. Decide when invalidation runs relative to committed writes, and define expiry and failure behavior.",
  "level": "practical",
  "route": "#theory/spring/spring:cache",
  "prereqs": [
   "spring:service"
  ]
 },
 {
  "id": "spring:resilience",
  "prompt": "How would you decide whether a 503 or timeout should trigger a retry?",
  "referenceText": "Assign deadline and cancellation behavior across network and database work. Retry transient failures only within a budget and when the operation is safe or replayable. Limit concurrent work and consider a circuit breaker for repeated dependency failures.",
  "level": "advanced",
  "route": "#theory/spring/spring:resilience",
  "prereqs": [
   "net:timeouts",
   "spring:service"
  ]
 },
 {
  "id": "spring:idempotency",
  "prompt": "How do you avoid recording a receipt if the order transaction rolls back?",
  "referenceText": "This fixture claims an owner-scoped PostgreSQL primary key inside the order transaction. A concurrent duplicate waits, then reads the committed receipt at Read Committed. Matching commands replay the original result; a different command with the same key is rejected.",
  "level": "advanced",
  "route": "#theory/spring/spring:idempotency",
  "prereqs": [
   "spring:transactions"
  ]
 },
 {
  "id": "spring:deployment",
  "prompt": "What happens when a process exits just after committing an order but before sending its response?",
  "referenceText": "Boot can package an executable application with managed dependencies and an embedded web server. Configure readiness, drainage and a bounded shutdown phase. Closing the context also closes owned resources through managed lifecycle callbacks.",
  "level": "practical",
  "route": "#theory/spring/spring:deployment",
  "prereqs": [
   "spring:boot",
   "spring:actuator"
  ]
 },
 {
  "id": "spring:security-testing",
  "prompt": "Which user combinations prove creation and retrieval are both safe?",
  "referenceText": "Test absent and valid credentials, baseline roles, wrong roles and resource ownership separately. Ensure denied writes leave state unchanged. If using browser sessions, test CSRF and configured CORS expectations in the actual security chain.",
  "level": "advanced",
  "route": "#theory/spring/spring:security-testing",
  "prereqs": [
   "spring:integration-tests",
   "spring:security-filters"
  ]
 },
 {
  "id": "spring:spring-interview",
  "prompt": "Design a buyer-scoped order API and explain rollback, replay and how you diagnose intermittent duplicates.",
  "referenceText": "Map transport, service rules, ownership, transaction and response separately. Require stable request identity for retryable mutation, add an observable failure category and state what happens when the client loses the response.",
  "level": "advanced",
  "route": "#theory/spring/spring:spring-interview",
  "prereqs": [
   "spring:idempotency",
   "spring:metrics",
   "spring:validation",
   "spring:pagination",
   "spring:integration-tests",
   "hibernate:orm-interview"
  ]
 },
 {
  "id": "lld:requirements",
  "prompt": "What should happen at full capacity and after a retry of an entry command?",
  "referenceText": "Describe actors, success, refusal and observable state first. An invariant must hold before and after every completed operation, including failed operations.",
  "level": "foundation",
  "route": "#theory/lld/lld:requirements",
  "prereqs": [
   "oop:constructors"
  ]
 },
 {
  "id": "lld:responsibilities",
  "prompt": "Draw the dependencies for entry and place the capacity rule where every entry path must obey it.",
  "referenceText": "A use case coordinates work. The owner of an invariant decides whether its state can change. Cohesion keeps related decisions together, and coupling describes the dependencies needed to make a change. Single responsibility asks which changes should affect each class or module.",
  "level": "practical",
  "route": "#theory/lld/lld:responsibilities",
  "prereqs": [
   "lld:requirements"
  ]
 },
 {
  "id": "lld:value-objects",
  "prompt": "Which properties belong in a ticket's identity and which belong in a pricing value?",
  "referenceText": "Entities stay identifiable as details change. Value objects compare by their meaningful components. Use immutable components or copy mutable inputs when equality must stay stable.",
  "level": "practical",
  "route": "#theory/lld/lld:value-objects",
  "prereqs": [
   "lld:responsibilities",
   "oop:object-contracts"
  ]
 },
 {
  "id": "lld:boundaries",
  "prompt": "Which port would you create first if inventory moves from SQL to a service?",
  "referenceText": "The inner use case defines the interface it needs. Infrastructure implements it, and the composition root wires the adapter. Dependency inversion and interface segregation keep policies independent of broad vendor clients.",
  "level": "practical",
  "route": "#theory/lld/lld:boundaries",
  "prereqs": [
   "lld:responsibilities",
   "oop:dependency-direction"
  ]
 },
 {
  "id": "lld:uml",
  "prompt": "Sketch ticket creation and label when the lot publishes the confirmed state.",
  "referenceText": "Show associations and multiplicities in a class view. A sequence view orders messages along lifelines. Use composition in a UML sketch only when ownership and lifetime justify it.",
  "level": "foundation",
  "route": "#theory/lld/lld:uml",
  "prereqs": [
   "lld:responsibilities"
  ]
 },
 {
  "id": "lld:strategy",
  "prompt": "Add vouchers. Which changes belong at composition, and what should remain stable in checkout?",
  "referenceText": "Strategy moves interchangeable behavior behind an interface. A registry selects the strategy. Constructor injection lets checkout depend on the interface it owns and lets tests substitute providers. This is a practical open–closed design when adding a method leaves checkout unchanged.",
  "level": "practical",
  "route": "#theory/lld/lld:strategy",
  "prereqs": [
   "lld:responsibilities"
  ]
 },
 {
  "id": "lld:factory",
  "prompt": "When would a region-specific factory be useful, and when would a constructor suffice?",
  "referenceText": "Factory Method delegates a single creation step to a subtype. An Abstract Factory creates a compatible family. A Builder assembles optional inputs and validates at build time. A singleton controls instance count within a defined scope.",
  "level": "practical",
  "route": "#theory/lld/lld:factory",
  "prereqs": [
   "lld:value-objects"
  ]
 },
 {
  "id": "lld:adapter",
  "prompt": "Where would you translate a new provider response without altering the public HTTP contract?",
  "referenceText": "An adapter translates an interface or data shape to match the caller. A facade presents a smaller interface over several collaborators. Adding a facade does not automatically remove vendor coupling inside it.",
  "level": "practical",
  "route": "#theory/lld/lld:adapter",
  "prereqs": [
   "lld:boundaries"
  ]
 },
 {
  "id": "lld:decorator",
  "prompt": "Which order would you pick for timing, retry and authorization, and why?",
  "referenceText": "A Decorator implements the same interface and wraps a delegate. Chain of Responsibility moves a request through handlers that can stop or delegate. Template Method fixes an algorithm skeleton and lets subclasses override protected steps.",
  "level": "practical",
  "route": "#theory/lld/lld:decorator",
  "prereqs": [
   "lld:strategy"
  ]
 },
 {
  "id": "lld:observer",
  "prompt": "What happens if listener B throws or unsubscribes while A is running?",
  "referenceText": "Observer fans out notifications to interested subscribers. Define subscription lifetime, ordering and failure handling. An in-process callback alone cannot survive a process crash or record an event committed to another system.",
  "level": "advanced",
  "route": "#theory/lld/lld:observer",
  "prereqs": [
   "lld:responsibilities"
  ]
 },
 {
  "id": "lld:state",
  "prompt": "Which transitions can race and how do you ensure they update a single invariant?",
  "referenceText": "List legal actions and the conditions for each state. The State pattern delegates mode-specific behavior to state objects. A small enum with clear guards often expresses the same state machine with fewer moving parts.",
  "level": "practical",
  "route": "#theory/lld/lld:state",
  "prereqs": [
   "lld:requirements"
  ]
 },
 {
  "id": "lld:commands",
  "prompt": "How would you report an in-flight duplicate and distinguish a completed matching replay?",
  "referenceText": "A command captures an intention with the inputs necessary to execute it. A naturally idempotent operation can be repeated without an additional effect. For a charge or another non-idempotent effect, bind a scoped request key to the normalized command and persist its outcome with the effect at the boundary that owns it.",
  "level": "advanced",
  "route": "#theory/lld/lld:commands",
  "prereqs": [
   "lld:state"
  ]
 },
 {
  "id": "lld:repository",
  "prompt": "Which query belongs on an inventory read view rather than the order aggregate repository?",
  "referenceText": "A repository gives domain code the operations it needs to retrieve or persist entities. Make conditional updates or version checks explicit when callers rely on them.",
  "level": "practical",
  "route": "#theory/lld/lld:repository",
  "prereqs": [
   "lld:boundaries",
   "lld:value-objects"
  ]
 },
 {
  "id": "lld:errors",
  "prompt": "Which errors would a retry help, and how would an API customer distinguish them?",
  "referenceText": "Use a stable typed outcome for a predictable refusal when callers can act on it. Exceptions suit faults or boundaries that already use exception-based rollback. Translate once at the external boundary.",
  "level": "practical",
  "route": "#theory/lld/lld:errors",
  "prereqs": [
   "lld:requirements"
  ]
 },
 {
  "id": "lld:concurrency",
  "prompt": "Would splitting by floor preserve the invariant if a car can choose any floor?",
  "referenceText": "Separate thread-safe methods do not automatically protect a multi-step decision. Hold the same lock across check, allocation and publication or use a matching storage constraint and transaction across processes.",
  "level": "advanced",
  "route": "#theory/lld/lld:concurrency",
  "prereqs": [
   "lld:state",
   "java:atomicity"
  ]
 },
 {
  "id": "lld:testing",
  "prompt": "What would a unit test prove about a payment retry, and what must an integration test still show?",
  "referenceText": "Use explicit seams for time, identity and external calls. Verify invalid transitions near boundaries and coordinate concurrency with latches or barriers.",
  "level": "practical",
  "route": "#theory/lld/lld:testing",
  "prereqs": [
   "lld:boundaries"
  ]
 },
 {
  "id": "lld:reservation",
  "prompt": "How would you add reserved bays for electric vehicles and keep duplicate exits safe?",
  "referenceText": "An allocation policy selects a compatible free space. One state owner atomically pairs that space with an active ticket. A pricing strategy calculates a charge after a valid close request.",
  "level": "advanced",
  "route": "#theory/lld/lld:reservation",
  "prereqs": [
   "lld:state",
   "lld:concurrency"
  ]
 },
 {
  "id": "lld:scheduler",
  "prompt": "Which transitions and worker outcomes should a test observe if cancellation arrives after task start?",
  "referenceText": "Define queued, running and terminal states with one owner. Use priority and a stable sequence tie-breaker. Bound admission and define cancellation independently of task execution.",
  "level": "advanced",
  "route": "#theory/lld/lld:scheduler",
  "prereqs": [
   "lld:state",
   "java:executors"
  ]
 },
 {
  "id": "lld:refactoring",
  "prompt": "Show how a test fails if a substitute allocation strategy chooses an incompatible bay.",
  "referenceText": "Capture observable behavior, separate transport and infrastructure from state decisions, then remove duplicate policies. SOLID describes pressures across collaborators. Substitutability means an implementation keeps the guarantees promised by its interface even when the caller swaps it in.",
  "level": "advanced",
  "route": "#theory/lld/lld:refactoring",
  "prereqs": [
   "lld:testing",
   "lld:responsibilities"
  ]
 },
 {
  "id": "lld:lld-interview",
  "prompt": "Design a lending desk, then adapt it to reservations that expire while a customer waits.",
  "referenceText": "Clarify requirements, assign entities and responsibilities, define interfaces and relationships, model state and invariants, implement one critical path, discuss trade-offs, then test edge cases.",
  "level": "advanced",
  "route": "#theory/lld/lld:lld-interview",
  "prereqs": [
   "lld:reservation",
   "lld:scheduler"
  ]
 },
 {
  "id": "hld:requirements",
  "prompt": "Which users and paths are in scope and what would count as a good redirect under load?",
  "referenceText": "Separate what the service does from how reliably and quickly it does it. State traffic, failure tolerance, privacy boundaries and which measurements count.",
  "level": "foundation",
  "route": "#theory/hld/hld:requirements",
  "prereqs": []
 },
 {
  "id": "hld:estimation",
  "prompt": "Show your units and identify which input most changes the design.",
  "referenceText": "Divide daily work by 86,400 for an average per second. Apply a stated peak factor. Multiply writes by record bytes and retention. Add separate assumptions for replicas, indexes and headroom.",
  "level": "practical",
  "route": "#theory/hld/hld:estimation",
  "prereqs": [
   "hld:requirements"
  ]
 },
 {
  "id": "hld:apis",
  "prompt": "How would you add optional link expiry without breaking older create clients?",
  "referenceText": "Choose resources and methods with clear semantics. Add fields that old clients can ignore, enforce ownership, and use stable pagination, status and error contracts.",
  "level": "practical",
  "route": "#theory/hld/hld:apis",
  "prereqs": [
   "hld:requirements"
  ]
 },
 {
  "id": "hld:ownership",
  "prompt": "What requirement would justify splitting inventory out of a modular monolith?",
  "referenceText": "Define one owner for each mutable invariant. A modular monolith may share a transaction while keeping module APIs. Separate deployments change cross-boundary latency, failures and consistency.",
  "level": "practical",
  "route": "#theory/hld/hld:ownership",
  "prereqs": [
   "hld:requirements"
  ]
 },
 {
  "id": "hld:balancing",
  "prompt": "When would you balance connections versus HTTP requests, and how would a lost instance affect sessions?",
  "referenceText": "A load balancer chooses a healthy upstream. A reverse proxy handles requests on behalf of servers. A gateway can add API-oriented authentication, limits or routing. Products often combine these roles.",
  "level": "practical",
  "route": "#theory/hld/hld:balancing",
  "prereqs": [
   "hld:estimation",
   "net:load-balancing"
  ]
 },
 {
  "id": "hld:scaling",
  "prompt": "When would adding instances increase load without increasing completed requests?",
  "referenceText": "Vertical scaling increases a node's capacity. Horizontal scaling adds nodes and requires suitable state placement and routing. Check the dependency path before adding more replicas.",
  "level": "practical",
  "route": "#theory/hld/hld:scaling",
  "prereqs": [
   "hld:estimation"
  ]
 },
 {
  "id": "hld:cache",
  "prompt": "What belongs in the cache key when output varies by region or authenticated owner?",
  "referenceText": "Cache-aside checks the cache, queries the source on a miss and fills a new entry. Key by the representation and authorization boundary. Bound lifetime and define failure behavior.",
  "level": "practical",
  "route": "#theory/hld/hld:cache",
  "prereqs": [
   "hld:ownership"
  ]
 },
 {
  "id": "hld:invalidation",
  "prompt": "What would change for a stock number used to approve a reservation?",
  "referenceText": "Cache-aside may return stale data until expiry, update or invalidation. Commit the source update before invalidating in the simple single-writer case. A delayed read can repopulate old data, so stronger requirements need a versioned protocol or an authoritative read.",
  "level": "advanced",
  "route": "#theory/hld/hld:invalidation",
  "prereqs": [
   "hld:cache"
  ]
 },
 {
  "id": "hld:cdn",
  "prompt": "How would you move a public asset to a new version without a coordinated cache purge?",
  "referenceText": "An edge cache can serve eligible responses nearer clients. Cache directives and keys determine reuse. Authorization, variations and invalidation still belong to the content contract.",
  "level": "practical",
  "route": "#theory/hld/hld:cdn",
  "prereqs": [
   "hld:cache",
   "net:http-cache"
  ]
 },
 {
  "id": "hld:partitioning",
  "prompt": "How would you adapt a design if one tenant generates most writes?",
  "referenceText": "Sharding splits data and writes across partition owners. Hashing generally spreads many different keys. Range partitioning supports locality but may concentrate sequential inserts.",
  "level": "advanced",
  "route": "#theory/hld/hld:partitioning",
  "prereqs": [
   "hld:ownership"
  ]
 },
 {
  "id": "hld:replication",
  "prompt": "What response is acceptable if an isolated replica cannot verify a new code?",
  "referenceText": "Replication copies changes. An asynchronous replica can lag. During a partition, CAP rules out combining atomic consistency and terminating responses at every nonfailing replica in the studied model. Ask which operations can safely serve older data.",
  "level": "advanced",
  "route": "#theory/hld/hld:replication",
  "prereqs": [
   "db:replication"
  ]
 },
 {
  "id": "hld:multi-region",
  "prompt": "How would you prevent split-brain writes during an ambiguous region failure?",
  "referenceText": "Place reads and writes based on latency, ownership and failure requirements. Assign explicit failover, fencing and recovery rules to prevent concurrent writers outside the chosen contract.",
  "level": "advanced",
  "route": "#theory/hld/hld:multi-region",
  "prereqs": [
   "hld:replication"
  ]
 },
 {
  "id": "hld:queues",
  "prompt": "Where would you acknowledge an event, and what happens if the worker dies first?",
  "referenceText": "Queues buffer work. A successful commit followed by a lost acknowledgement can cause redelivery. Scope deduplication to the consumer and stable event identity, and atomically record it with the business effect when possible.",
  "level": "practical",
  "route": "#theory/hld/hld:queues",
  "prereqs": [
   "hld:ownership"
  ]
 },
 {
  "id": "hld:streaming",
  "prompt": "When might parallel consumers preserve receipt order but reorder effect completion?",
  "referenceText": "A retained log supports replay. Publish–subscribe can deliver the same event to multiple independent subscribers. In event-driven systems, handlers react to those events and need explicit delivery and failure rules. Consumer offsets mark progress or the next position under a chosen convention. Order is ordinarily guaranteed within a partition in the Kafka model, subject to producer and consumer configuration.",
  "level": "advanced",
  "route": "#theory/hld/hld:streaming",
  "prereqs": [
   "hld:queues",
   "hld:partitioning"
  ]
 },
 {
  "id": "hld:outbox",
  "prompt": "Which failure can still generate duplicates, and where should you handle them?",
  "referenceText": "Commit the outbox work item with the order. A relay reads committed work and publishes it. If the relay crashes before marking success, publication can be repeated.",
  "level": "advanced",
  "route": "#theory/hld/hld:outbox",
  "prereqs": [
   "hld:queues",
   "db:transactions"
  ]
 },
 {
  "id": "hld:sagas",
  "prompt": "What would you show an operator if a compensation keeps failing?",
  "referenceText": "Break work into local commits and explicit compensations. Track which steps ran and make recovery retryable. A compensation can fail or be inapplicable after a later action.",
  "level": "advanced",
  "route": "#theory/hld/hld:sagas",
  "prereqs": [
   "hld:outbox"
  ]
 },
 {
  "id": "hld:rate-limit",
  "prompt": "Choose a key and an explicit behavior when the central limiter is unreachable.",
  "referenceText": "A token bucket refills at a fixed rate up to a cap. Each admitted request spends a token. Return a clear 429 and Retry-After when the contract supports it.",
  "level": "practical",
  "route": "#theory/hld/hld:rate-limit",
  "prereqs": [
   "hld:estimation"
  ]
 },
 {
  "id": "hld:overload",
  "prompt": "What would cause you to shed load instead of accepting another request into the queue?",
  "referenceText": "Apply backpressure or reject admission when queue capacity or deadlines are exhausted. Budget timed retries with exponential backoff and jitter. A circuit breaker can temporarily avoid known failing dependency calls.",
  "level": "advanced",
  "route": "#theory/hld/hld:overload",
  "prereqs": [
   "hld:queues",
   "hld:rate-limit"
  ]
 },
 {
  "id": "hld:reliability",
  "prompt": "How would you define the denominator and account for valid requests during failover?",
  "referenceText": "An SLI is a measured indicator. An SLO is a target for that indicator over a window. The error budget is the allowed shortfall under the definition.",
  "level": "practical",
  "route": "#theory/hld/hld:reliability",
  "prereqs": [
   "hld:requirements"
  ]
 },
 {
  "id": "hld:observability",
  "prompt": "Which signals distinguish a cache miss surge from a capacity issue at the database?",
  "referenceText": "Metrics show service-level trends, traces show causal request paths, and logs preserve specific events. Propagate a trace identifier across trusted boundaries and validate or regenerate it as needed.",
  "level": "practical",
  "route": "#theory/hld/hld:observability",
  "prereqs": [
   "hld:ownership",
   "hld:reliability"
  ]
 },
 {
  "id": "hld:disaster-recovery",
  "prompt": "How do you show a 15-minute RPO and a two-hour RTO in a measured drill?",
  "referenceText": "Set recovery point and recovery time objectives from business impact. Combine replication with independent retained backups and rehearse a restore and cutover.",
  "level": "advanced",
  "route": "#theory/hld/hld:disaster-recovery",
  "prereqs": [
   "hld:reliability",
   "hld:replication"
  ]
 },
 {
  "id": "hld:feed",
  "prompt": "How would you handle following changes and item deletion for precomputed feeds?",
  "referenceText": "Fan-out on write materializes per-user items early. Fan-out on read merges data during requests. A hybrid can reserve one strategy for high-degree publishers.",
  "level": "advanced",
  "route": "#theory/hld/hld:feed",
  "prereqs": [
   "hld:partitioning",
   "hld:queues"
  ]
 },
 {
  "id": "hld:storage",
  "prompt": "Where would you enforce expiry and ownership when serving a private file through a cache?",
  "referenceText": "Store file bytes separately from database metadata when suitable. Authorize upload and read, constrain size, and treat completion events as repeatable until verified.",
  "level": "advanced",
  "route": "#theory/hld/hld:storage",
  "prereqs": [
   "hld:cdn",
   "hld:apis"
  ]
 },
 {
  "id": "hld:notifications",
  "prompt": "If one channel times out after accepting a request, what can you safely retry?",
  "referenceText": "Persist intended channel and destination reference. Give each delivery a stable identity and reserve a bounded retry policy. Record provider acceptance separately from final receipt when different.",
  "level": "advanced",
  "route": "#theory/hld/hld:notifications",
  "prereqs": [
   "hld:queues",
   "hld:rate-limit"
  ]
 },
 {
  "id": "hld:hld-interview",
  "prompt": "Handle a viral code, a stale deletion and a cache outage. What changes first and what promise stays intact?",
  "referenceText": "Clarify requirements, estimate traffic and storage, define APIs and the data model, draw a first design, find its bottleneck, then discuss scaling, failures and trade-offs.",
  "level": "advanced",
  "route": "#theory/hld/hld:hld-interview",
  "prereqs": [
   "hld:feed",
   "hld:storage",
   "hld:notifications"
  ]
 },
 {
  "id": "devops:git",
  "prompt": "Walk through a conflict between two validation rules and show the evidence you need before merging.",
  "referenceText": "DevOps connects development and operations through small changes, feedback and shared service ownership. Use git status to inspect work and git switch -c to create a topic branch. Short-lived branches reduce integration delay. When branches edit the same region, inspect the conflict markers, agree on the intended behaviour, then stage the reviewed resolution and rerun tests.",
  "level": "foundation",
  "route": "#theory/devops/devops:git",
  "prereqs": []
 },
 {
  "id": "devops:build",
  "prompt": "What inputs would you investigate if two builds of the same commit produce different digests?",
  "referenceText": "Build tools such as Maven compile, test and package, and resolve dependencies. Pin input versions, the JDK and build environment. Record source revision and artifact digest. Reproducibility means matching bytes under matched inputs and specified conditions.",
  "level": "foundation",
  "route": "#theory/devops/devops:build",
  "prereqs": [
   "devops:git"
  ]
 },
 {
  "id": "devops:ci",
  "prompt": "Which check would you put before packaging, and which test needs a real database?",
  "referenceText": "Continuous integration brings small changes together and verifies them frequently. Continuous delivery keeps a passing change releasable with a possible approval step. Continuous deployment automatically releases passing changes. Make fast checks fail early, then test boundaries with disposable dependencies.",
  "level": "practical",
  "route": "#theory/devops/devops:ci",
  "prereqs": [
   "devops:build"
  ]
 },
 {
  "id": "devops:deployment",
  "prompt": "Explain how to promote one build while keeping staging and production isolated.",
  "referenceText": "Use development for quick feedback, disposable testing for controlled checks, staging for representative verification and production for real workloads. Promote the same image digest with environment-specific configuration and explicit access rules.",
  "level": "practical",
  "route": "#theory/devops/devops:deployment",
  "prereqs": [
   "devops:ci"
  ]
 },
 {
  "id": "devops:containers",
  "prompt": "Which files survive a container stop versus removal and replacement, and why?",
  "referenceText": "An image stores layers and metadata. A container runs isolated processes with an image plus writable state. Docker can mount a volume outside the container lifecycle. Linux containers use kernel isolation and limits and share a kernel with their host environment. Docker Desktop can run that kernel in a VM.",
  "level": "foundation",
  "route": "#theory/devops/devops:containers",
  "prereqs": [
   "os:containers"
  ]
 },
 {
  "id": "devops:image-security",
  "prompt": "Show how you identify which releases contain a flagged dependency and establish which fixed artifact ran.",
  "referenceText": "Keep dependencies pinned and update them deliberately. Scan and test the resulting image. Provenance records inputs and how output was built. A Software Bill of Materials inventories included components.",
  "level": "practical",
  "route": "#theory/devops/devops:image-security",
  "prereqs": [
   "devops:build",
   "devops:containers"
  ]
 },
 {
  "id": "devops:networking",
  "prompt": "Trace the path from a client to the DB and explain where each allow rule belongs.",
  "referenceText": "Map virtual networks, subnets, routes and security boundaries first. Allow the public flow only where the API needs entry. Give the application a private path to data and explicitly design required outbound reachability.",
  "level": "practical",
  "route": "#theory/devops/devops:networking",
  "prereqs": [
   "net:ip"
  ]
 },
 {
  "id": "devops:config",
  "prompt": "How would you find an incorrect configuration source without revealing any value?",
  "referenceText": "Separate nonsecret settings from credentials. Read settings using the application's established precedence and validate names, values and ranges at startup. Grant narrowly scoped secret access, plan rotation and keep values out of logs and image layers.",
  "level": "practical",
  "route": "#theory/devops/devops:config",
  "prereqs": [
   "devops:deployment"
  ]
 },
 {
  "id": "devops:iam",
  "prompt": "Define the minimum permissions for a batch export job and explain what should remain unavailable.",
  "referenceText": "Authenticate the workload and scope access to needed operations and resources. Short-lived workload identity can avoid long-lived application keys. Review identity and network controls independently.",
  "level": "practical",
  "route": "#theory/devops/devops:iam",
  "prereqs": [
   "devops:networking"
  ]
 },
 {
  "id": "devops:storage",
  "prompt": "Where would you store receipt bytes, their metadata and the canonical order state?",
  "referenceText": "Block devices expose addressable blocks, filesystems present paths and shared filesystem protocols, and object interfaces expose named objects and metadata. Managed databases provide engine operations under a service contract. Check durability and access semantics separately.",
  "level": "practical",
  "route": "#theory/devops/devops:storage",
  "prereqs": [
   "devops:networking"
  ]
 },
 {
  "id": "devops:compute",
  "prompt": "Which execution model would you use for steady API traffic and which for infrequent jobs?",
  "referenceText": "A virtual machine runs a guest OS. A container packages processes and dependencies around host kernel facilities. NIST distinguishes IaaS infrastructure, PaaS application platforms and SaaS consuming a provider application. Serverless offerings usually further manage lifecycle under provider limits.",
  "level": "practical",
  "route": "#theory/devops/devops:compute",
  "prereqs": [
   "devops:containers"
  ]
 },
 {
  "id": "devops:orchestration",
  "prompt": "Which object changes when a new binary is rolled out, and how does the Service find running copies?",
  "referenceText": "A Kubernetes Deployment manages rollouts and a desired replica count using ReplicaSets. Pods are scheduling units with one or more containers. A Service makes a changing group reachable. A configured autoscaler can change the desired count under measured signals.",
  "level": "practical",
  "route": "#theory/devops/devops:orchestration",
  "prereqs": [
   "devops:compute",
   "devops:networking",
   "devops:config"
  ]
 },
 {
  "id": "devops:probes",
  "prompt": "In which case should you restart a container versus temporarily stop routing to it?",
  "referenceText": "Startup gates other probes until it succeeds. Repeated readiness failure makes a selected Pod unready for ordinary Service traffic. Repeated liveness failure can restart its container. A replacement Pod has a new identity, while the container can restart inside the same Pod.",
  "level": "advanced",
  "route": "#theory/devops/devops:probes",
  "prereqs": [
   "devops:orchestration"
  ]
 },
 {
  "id": "devops:release",
  "prompt": "Compare the strategies for a release with a database migration and missing client compatibility data.",
  "referenceText": "Rolling updates replace old replicas in steps. Blue-green maintains two environments and can switch traffic. Canary exposes a small share first. Compare matching request windows and decide whether to halt, route back or roll forward. Keep old code compatible with new schema during the transition.",
  "level": "advanced",
  "route": "#theory/devops/devops:release",
  "prereqs": [
   "devops:deployment",
   "devops:probes"
  ]
 },
 {
  "id": "devops:iac",
  "prompt": "How would you identify drift and check whether a plan changes or replaces a live resource?",
  "referenceText": "Infrastructure as Code describes desired resources and their relationships. Use reviewed plans, controlled apply permissions and remote state protections when appropriate. Detect drift and reconcile changes deliberately.",
  "level": "practical",
  "route": "#theory/devops/devops:iac",
  "prereqs": [
   "devops:config"
  ]
 },
 {
  "id": "devops:observability",
  "prompt": "Which observations would separate a release regression from a backing database outage?",
  "referenceText": "Metrics summarize rates, errors and latency. Logs preserve selected events. Traces relate a request's work across services. Make attribution, sampling, retention and data handling explicit.",
  "level": "practical",
  "route": "#theory/devops/devops:observability",
  "prereqs": [
   "devops:orchestration",
   "hld:reliability"
  ]
 },
 {
  "id": "devops:incident",
  "prompt": "What evidence would justify pausing the rollout, and when would you avoid an immediate rollback?",
  "referenceText": "Declare ownership, understand current impact, record change timing and select a reversible mitigation when available. Verify recovery against user-facing signals and record follow-up actions.",
  "level": "advanced",
  "route": "#theory/devops/devops:incident",
  "prereqs": [
   "devops:observability",
   "devops:release"
  ]
 },
 {
  "id": "devops:backup",
  "prompt": "How would you prove the restore meets both objectives and safely redirect traffic?",
  "referenceText": "RPO expresses tolerated data loss. RTO expresses tolerated recovery time. Measure the newest intact restorable data against the incident and observe recovery time including verification before cutover.",
  "level": "practical",
  "route": "#theory/devops/devops:backup",
  "prereqs": [
   "devops:storage",
   "hld:disaster-recovery"
  ]
 },
 {
  "id": "devops:cost",
  "prompt": "Which metrics would you compare before changing replica minimums or moving storage tiers?",
  "referenceText": "Separate compute time, storage GB-month, requests and egress volume. Multiply each by its contracted rate and add fixed costs. Divide by a relevant successful outcome for a unit-cost view.",
  "level": "practical",
  "route": "#theory/devops/devops:cost",
  "prereqs": [
   "devops:compute",
   "devops:storage"
  ]
 },
 {
  "id": "devops:devops-interview",
  "prompt": "Design a release for a schema change, then handle increased errors and an unhealthy instance without losing orders.",
  "referenceText": "Walk through branch review, tests, promotion, runtime checks, exposure, rollback and verification. Name the data owner, identity scopes and the places where a change becomes irreversible.",
  "level": "advanced",
  "route": "#theory/devops/devops:devops-interview",
  "prereqs": [
   "devops:incident",
   "devops:iam"
  ]
 },
 {
  "id": "frontend:forms",
  "prompt": "Which path submits the loan when the borrower never uses a pointer?",
  "referenceText": "A native form owns submission for its submit button and eligible implicit Enter presses.",
  "level": "practical",
  "route": "#theory/frontend/frontend:forms",
  "prereqs": []
 },
 {
  "id": "frontend:responsive",
  "prompt": "Why does a form overflow even after both columns use fractions?",
  "referenceText": "Grid tracks can keep an automatic minimum large enough for the content.",
  "level": "practical",
  "route": "#theory/frontend/frontend:responsive",
  "prereqs": [
   "frontend:forms"
  ]
 },
 {
  "id": "frontend:focus",
  "prompt": "Where does focus go when the dialog opens and closes?",
  "referenceText": "A dialog opening changes the user's working context and requires a meaningful focus destination.",
  "level": "practical",
  "route": "#theory/frontend/frontend:focus",
  "prereqs": [
   "frontend:forms"
  ]
 },
 {
  "id": "frontend:closures",
  "prompt": "Which value does a callback see when it finally runs?",
  "referenceText": "A closure reads bindings from its lexical environment when its body runs.",
  "level": "practical",
  "route": "#theory/frontend/frontend:closures",
  "prereqs": []
 },
 {
  "id": "frontend:event-loop",
  "prompt": "Why can a zero-delay timer run after a long chain of callbacks?",
  "referenceText": "A browser drains microtasks at checkpoints after the current stack unwinds.",
  "level": "practical",
  "route": "#theory/frontend/frontend:event-loop",
  "prereqs": [
   "frontend:closures"
  ]
 },
 {
  "id": "frontend:promises",
  "prompt": "Can a rejected combined request prove that its sibling stopped?",
  "referenceText": "Promise.all rejects when an input rejects. It does not cancel its sibling operations.",
  "level": "practical",
  "route": "#theory/frontend/frontend:promises",
  "prereqs": [
   "frontend:event-loop"
  ]
 },
 {
  "id": "frontend:narrowing",
  "prompt": "Where does TypeScript learn that a network value is a number?",
  "referenceText": "A static assertion changes the compiler's view. A runtime guard establishes a property of the incoming value.",
  "level": "practical",
  "route": "#theory/frontend/frontend:narrowing",
  "prereqs": [
   "frontend:closures"
  ]
 },
 {
  "id": "frontend:unions",
  "prompt": "How do result types prevent a receipt from appearing on a failed save?",
  "referenceText": "A discriminant ties each state to the fields it guarantees.",
  "level": "practical",
  "route": "#theory/frontend/frontend:unions",
  "prereqs": [
   "frontend:narrowing"
  ]
 },
 {
  "id": "frontend:rendering",
  "prompt": "Why does a geometry read make an innocent update expensive?",
  "referenceText": "A dirty document can require synchronous layout when code reads current geometry.",
  "level": "practical",
  "route": "#theory/frontend/frontend:rendering",
  "prereqs": [
   "frontend:event-loop"
  ]
 },
 {
  "id": "frontend:http-cache",
  "prompt": "Why can an HTTP response reuse bytes after making a request?",
  "referenceText": "A fresh cached body can satisfy a request without contacting the origin. A stale one can be validated using its ETag.",
  "level": "practical",
  "route": "#theory/frontend/frontend:http-cache",
  "prereqs": [
   "net:http-cache"
  ]
 },
 {
  "id": "frontend:storage",
  "prompt": "Which draft survives a reload, and which may appear in another tab?",
  "referenceText": "Web Storage has origin boundaries. sessionStorage additionally belongs to a top-level browsing context.",
  "level": "practical",
  "route": "#theory/frontend/frontend:storage",
  "prereqs": [
   "frontend:forms"
  ]
 },
 {
  "id": "frontend:state",
  "prompt": "Why does clicking Add Two count only once?",
  "referenceText": "A render's handlers close over its state snapshot. Functional updates receive the next queued base.",
  "level": "practical",
  "route": "#theory/frontend/frontend:state",
  "prereqs": [
   "frontend:closures"
  ]
 },
 {
  "id": "frontend:effects",
  "prompt": "When does a room subscription stop listening to the old room?",
  "referenceText": "Effects synchronize a committed UI with external resources. Dependency changes run cleanup for the previous setup before the new setup.",
  "level": "practical",
  "route": "#theory/frontend/frontend:effects",
  "prereqs": [
   "frontend:state"
  ]
 },
 {
  "id": "frontend:keys",
  "prompt": "Why does a note move to another item when a row is inserted?",
  "referenceText": "Keys let React match sibling elements over time when the component type is stable.",
  "level": "practical",
  "route": "#theory/frontend/frontend:keys",
  "prereqs": [
   "frontend:state"
  ]
 },
 {
  "id": "frontend:architecture",
  "prompt": "Which source owns the filter after Back navigation?",
  "referenceText": "A shareable filter can live in the URL, while local input state can represent a draft before applying it.",
  "level": "practical",
  "route": "#theory/frontend/frontend:architecture",
  "prereqs": [
   "frontend:state",
   "frontend:keys"
  ]
 },
 {
  "id": "frontend:races",
  "prompt": "Which response may update the screen after a newer query starts?",
  "referenceText": "The latest active request owns results for the current query. Cancellation and a sequence guard protect different boundaries.",
  "level": "practical",
  "route": "#theory/frontend/frontend:races",
  "prereqs": [
   "frontend:effects",
   "frontend:promises"
  ]
 },
 {
  "id": "frontend:next-rendering",
  "prompt": "When is rendered HTML visible before an interactive control works?",
  "referenceText": "App Router pages and layouts are Server Components by default. A Client Component can still produce initial HTML before hydration.",
  "level": "practical",
  "route": "#theory/frontend/frontend:next-rendering",
  "prereqs": [
   "frontend:state",
   "frontend:rendering"
  ]
 },
 {
  "id": "frontend:next-cache",
  "prompt": "Why does a rerender still show the old catalog?",
  "referenceText": "In the Next.js 16 App Router previous caching model, explicit fetch cache options control server-side reuse. Route output and browser-held segments have separate lifetimes.",
  "level": "practical",
  "route": "#theory/frontend/frontend:next-cache",
  "prereqs": [
   "frontend:next-rendering",
   "frontend:http-cache"
  ]
 },
 {
  "id": "frontend:next-routing",
  "prompt": "Which parts of the app can survive a link transition?",
  "referenceText": "An App Router Link can navigate by changing the route segments below a shared layout. A full document reload creates a new tree.",
  "level": "practical",
  "route": "#theory/frontend/frontend:next-routing",
  "prereqs": [
   "frontend:next-rendering"
  ]
 },
 {
  "id": "frontend:performance",
  "prompt": "Why can a search feel frozen when its HTTP response is fast?",
  "referenceText": "A long task can delay input handling and the next paint even with no network wait.",
  "level": "practical",
  "route": "#theory/frontend/frontend:performance",
  "prereqs": [
   "frontend:rendering"
  ]
 },
 {
  "id": "frontend:security",
  "prompt": "How can a client display user text safely without trusting it?",
  "referenceText": "Text rendering preserves a string as data. Inserting HTML hands content to the browser parser and requires a different trust contract.",
  "level": "practical",
  "route": "#theory/frontend/frontend:security",
  "prereqs": [
   "frontend:narrowing",
   "spring:security-boundary"
  ]
 },
 {
  "id": "frontend:testing",
  "prompt": "Which test would catch success shown before the server confirms a save?",
  "referenceText": "Each test boundary observes different effects. A good delayed API fixture separates optimistic presentation from confirmed persistence.",
  "level": "practical",
  "route": "#theory/frontend/frontend:testing",
  "prereqs": [
   "frontend:forms",
   "frontend:focus",
   "frontend:races"
  ]
 },
 {
  "id": "frontend:api-recovery",
  "prompt": "What should the retry preserve after an uncertain save?",
  "referenceText": "A lost response leaves durability unknown. A stable operation ID, payload and expected revision support reconciliation.",
  "level": "practical",
  "route": "#theory/frontend/frontend:api-recovery",
  "prereqs": [
   "frontend:races",
   "frontend:http-cache",
   "spring:idempotency"
  ]
 },
 {
  "id": "frontend:debugging",
  "prompt": "What observation distinguishes a stale reply from a lost update?",
  "referenceText": "A symptom can fit several histories. Compare request identities, completion order and durable state before naming the failing layer.",
  "level": "practical",
  "route": "#theory/frontend/frontend:debugging",
  "prereqs": [
   "frontend:api-recovery",
   "frontend:performance"
  ]
 }
];
