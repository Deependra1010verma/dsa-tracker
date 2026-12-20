import { javaTracks } from "./manifest";
import { coreLessonCatalog } from "../../api/learning/coreCatalog";
import {
  javaCollectionsRef,
  javaEqualityRef,
  javaGenericsRef,
  javaOrderingRef,
  javaViewsRef,
  javaIterationRef,
  javaStreamsRef,
  javaCollectorsRef,
} from "../../api/learning/identity";
import type { Diagram } from "../film/StoryDiagram";

const source = {
  arrays: ["Arrays", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-10.html"],
  files: ["Files", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html"],
  decoder: ["Decoder", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/charset/CharsetDecoder.html"],
  buffer: ["Buffer", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/Buffer.html"],
  junit: ["Junit", "https://junit.org/junit5/docs/5.11.4/user-guide/"],
  mockito: ["Mockito", "https://javadoc.io/doc/org.mockito/mockito-core/5.14.2/org/mockito/Mockito.html"],
  jcmd: ["Jcmd", "https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html"],
  pinning: ["Pinning", "https://openjdk.org/jeps/491"],
  structured: ["Structured", "https://openjdk.org/jeps/453"],
  jls4: [
    "JLS 21 · Types, values and variables",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html",
  ],
  jls6: [
    "JLS 21 · Scope and access",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html",
  ],
  jls8: [
    "JLS 21 · Classes and records",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
  ],
  jls9: [
    "JLS 21 · Interfaces",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html",
  ],
  jls11: [
    "JLS 21 · Exceptions",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html",
  ],
  jls14: [
    "JLS 21 · Statements",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html",
  ],
  jls15: [
    "JLS 21 · Expressions and invocation",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html",
  ],
  jls17: [
    "JLS 21 · Threads and locks",
    "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html",
  ],
  jvm: [
    "JVMS 21 · JVM structure and runtime areas",
    "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html",
  ],
  runtime: [
    "JVMS 21 · Loading, linking and initialization",
    "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html",
  ],
  string: [
    "Java 21 · String",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html",
  ],
  builder: [
    "Java 21 · StringBuilder",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html",
  ],
  collections: [
    "Java 21 · Collections framework",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/package-summary.html",
  ],
  object: [
    "Java 21 · Object equality and hashing",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
  ],
  map: [
    "Java 21 · HashMap contract",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html",
  ],
  bucket: [
    "OpenJDK 21 · HashMap implementation",
    "https://github.com/openjdk/jdk/blob/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java",
  ],
  array: [
    "Java 21 · ArrayList",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html",
  ],
  comparator: [
    "Java 21 · Comparator",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html",
  ],
  list: [
    "Java 21 · List and subList",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html",
  ],
  iterator: [
    "Java 21 · Iterator",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Iterator.html",
  ],
  optional: [
    "Java 21 · Optional",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html",
  ],
  stream: [
    "Java 21 · Stream pipeline contracts",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html",
  ],
  collector: [
    "Java 21 · Collectors",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html",
  ],
  gc: [
    "Java 21 · Reachability",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html",
  ],
  atomic: [
    "Java 21 · AtomicInteger",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
  ],
  executor: [
    "Java 21 · ExecutorService",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html",
  ],
  future: [
    "Java 21 · Future",
    "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html",
  ],
  virtual: [
    "OpenJDK · JEP 444 Virtual Threads",
    "https://openjdk.org/jeps/444",
  ],
} as const;

const {
  values,
  records,
  strings,
  exceptions,
  interfaces,
  enums,
  lambdas,
  jvm,
  visibility,
  executors,
} = coreLessonCatalog;
const references = {
  values: values.ref,
  records: records.ref,
  strings: strings.ref,
  exceptions: exceptions.ref,
  interfaces: interfaces.ref,
  enums: enums.ref,
  lambdas: lambdas.ref,
  jvm: jvm.ref,
  visibility: visibility.ref,
  executors: executors.ref,
  collections: javaCollectionsRef,
  equality: javaEqualityRef,
  generics: javaGenericsRef,
  comparators: javaOrderingRef,
  views: javaViewsRef,
  iteration: javaIterationRef,
  streams: javaStreamsRef,
  collectors: javaCollectorsRef,
} as const;
export type FocusLab = "hash" | "dispatch" | "threads" | "composition";
export type StudyConcept = {
  id: string;
  title: string;
  visual: Diagram;
  principle: string;
  misconception: string;
  prompt: string;
  reference: (typeof references)[keyof typeof references];
  sources: readonly (readonly [string, string])[];
  focus?: FocusLab;
};

const groups = [
  [
    "Values and object state",
    `
java:types|Primitive values and references|Copied values|int units>7;List stages>Order list|A primitive variable holds a value such as 7. A reference variable holds a reference to an object or null. Assignment copies the value on either side of this distinction.|Copying a reference does not copy the object it identifies.|Explain what is copied by assigning an int and by assigning an ArrayList.|values|jls4
java:scope|Variables and scope|One name ends at the block|Method block>orderId;if block>retryCount|The declaration of retryCount inside the if limits where that name can be used. An object can remain reachable after the block if another live reference reaches it.|Scope governs the name. It does not set the object's reclamation time.|Why can a local name disappear while its object remains reachable?|values|jls6,gc
java:reference-copy|Aliasing and pass by value|Shared object, separate parameters|order>List A;copy>List A|Call adjust(order) and Java copies the reference value into copy. An add through copy mutates the shared list. Setting copy to a new list changes only that local variable.|Passing a reference value does not let the method rebind the caller's variable.|Predict what the caller observes after the callee appends and then reassigns its parameter.|values|jls15
java:method-calls|Calls and return values|Assignment happens in the caller|caller order>adjust(order);return new list>caller assignment|The call initializes parameters using argument values. To replace an order list, return the replacement and assign it in the caller. The conceptual method frame models active invocation state.|A return value does not change a variable that ignores the result.|Show how a method can offer a replacement without mutating the caller's original list.|values|jls15,jvm
java:null|Null and boxing|Unboxing needs an object|Integer quantity>null;int n = quantity>NullPointerException|Boxing converts a primitive to a wrapper reference. Unboxing an Integer null fails. A nullable Integer can express absence while int cannot.|Using == on wrapper references can report identity. Do not rely on boxing caches to compare values.|Where can a null from Map.get fail even when you never write a dot call?|values|jls4,jls15
oop:classes|Classes and instances|Shared policy, separate state|Shipment A>status: READY;Shipment B>status: SENT|Each Shipment has its own instance status. A static member belongs to the loaded class, such as a shared default policy, while instance methods can access their receiver's state.|Static fields are not a per-object store or a deployment-wide distributed store.|Which members should be static when two shipments move independently?|records|jls8
oop:constructors|Construction and invariants|Reject bad state at the boundary|cents + currency>Receipt check;valid inputs>Valid receipt|Validate the entire relationship during construction. A receipt requires positive cents and a currency, so reject the combination before exposing an instance.|Checking each field in separate public setters can leave a temporarily invalid object.|Where should a receipt reject an invalid amount and how would you test the rejection?|records|jls8
oop:encapsulation|Encapsulation and access|One route to valid change|Callers>markSent();Receipt>private status|Expose markSent as a domain operation. Keep state private and enforce transitions together. Package access can intentionally expose collaboration within a package.|Private fields are weak protection if an accessor returns mutable internals that bypass the invariant.|Which operations should be public, and which objects should never escape via getters?|records|jls6,jls8
oop:records|Records and defensive copies|Shallow can be enough|LiveOrder>Caller list;Snapshot>List.copyOf|A final record component fixes the reference. For a receipt that must retain its original stages, copy the list structure in the compact constructor. String elements are immutable.|Copying a list does not copy mutable element objects. An unmodifiable wrapper can still reflect changes to its backing list.|How would you adapt the snapshot if each list element were a mutable object?|records|jls8,list
`,
  ],
  [
    "Strings and contracts",
    `
java:strings|String identity and equality|Equal text can have two identities|literal>Pool reference;new String>Distinct reference|Use equals for content. Literals and string-valued constant expressions are interned, while new String constructs a distinct object. Operations such as replace return a result and leave the input unchanged.|The existence of a pool does not make == a text comparison.|Why might == pass in a literal-only test yet fail when the value came from a request?|strings|string,jls15
java:string-building|Building strings|Accumulate, then publish|Repeated append>StringBuilder;toString()>Published text|Use readable concatenation for a short expression. For repeated incremental appends, a local builder makes mutation explicit and produces an immutable String on toString.|Compiler strategies for concatenation vary. Avoid universal timing claims based on syntax alone.|Choose a strategy for a single log message versus building a report in a loop.|strings|builder,jls15
oop:object-contracts|Object equality contracts|Logical identity survives copying|Key A equals B>Same hash code;Same hash code>Compare equality|An order ID key can define logical equality through its identifier. Equal objects must have equal hash codes, and equality must be reflexive, symmetric, transitive and consistent under unchanged state.|A hash collision does not prove equality. Changing key fields used for equality can invalidate lookups.|Pick an identity for a shipment whose mutable delivery status can change.|equality|object,map
`,
  ],
  [
    "Collections and functional data flow",
    `
java:generics|Generics and wildcards|Producer and consumer roles|extends Number>Read Number;super Integer>Write Integer|List<Integer> is not a subtype of List<Number>. An extends Number input can produce Numbers. A super Integer destination accepts Integers, while reads are only safely Object without more type information.|Raw types discard checks and may defer failure to a cast. The bound is a compile-time contract.|Why should a copy helper accept extends T at its source and super T at its destination?|generics|jls4,collections
java:collections|Collection selection and ArrayList|Choose by contract and workload|List>Position + order;Set>Membership|List, Set and Queue are Collection interfaces. Map is separate: it maps keys to values. ArrayList uses a resizable array, allowing constant-time indexed access and amortized constant-time append; insertion in the middle can shift a suffix.|ArrayList capacity is not size. Use a Set for uniqueness and a Map for key-to-value lookup when the contract calls for them.|Which structure would you use for ordered events, unique IDs and keyed lookup?|collections|collections,array
java:equality|HashMap lookup and collisions|One bucket can hold several keys|hashCode()>Bucket;Bucket candidates>equals check|OpenJDK 21 spreads the hash and masks an index for the current power-of-two capacity. Matching hash and key equality distinguish candidates; some heavily collided bins can become trees. The Map contract does not promise bucket shape or traversal order.|A mutable equality or hash field can make the same object unreachable by lookup even while the entry remains stored.|Follow a fresh equal key through hashing and comparison, then explain what can go wrong after a stored key changes.|equality|object,map,bucket|hash
java:comparators|Comparator contracts|Compare primary key, then tie-break|Deadline>Integer.compare;Tied deadline>Compare order ID|Build order with comparingInt and thenComparing. A suitable tie-break preserves distinct tickets in a TreeSet even when their deadlines match.|Subtraction can overflow. TreeSet treats compare == 0 as equivalent for membership even if equals differs.|How can a deadline-only comparator silently lose an otherwise distinct task?|comparators|comparator,collections
java:views|Views and copies|Same elements, different structure|subList>Backing list;List.copyOf>Snapshot structure|A subList shares its backing list. List.copyOf creates an unmodifiable snapshot of the element references and rejects null elements. A Collections.unmodifiableList wrapper still sees backing changes.|An unmodifiable structure does not make mutable elements immutable.|Which combination prevents outside structural changes from modifying a receipt snapshot?|views|list,collections
java:iteration|Iteration and mutation|Mutate through the current iterator|Iterator.next()>Iterator.remove();External mutation>Contract risk|Use Iterator.remove after next where supported, or an appropriate removeIf operation. The API of a particular collection determines what structural changes are valid during iteration.|Fail-fast detection is best effort. Never use ConcurrentModificationException as a concurrency guarantee.|How would you remove expired jobs in one traversal while respecting the iterator contract?|iteration|iterator,array
java:lambdas|Lambdas and method references|Behavior needs a target type|Predicate<Order>>hasStock check;Function<Order, ID>>Extract ID|A lambda implements the target functional interface's function type. A captured local must be final or effectively final; the referenced object can still be mutable.|The lambda does not gain a free-standing function type independent of its context.|How does the target interface change what a method reference must accept and return?|lambdas|jls15
java:optional|Optional and fallback work|Eager argument, lazy supplier|orElse(load())>Call load first;orElseGet(this::load)>Call if empty|An Optional models present or absent results. Ordinary argument evaluation calls load before orElse. orElseGet invokes its supplier only when the Optional is empty.|Wrapping a value does not make orElse's argument lazy. Prefer an explicit fallback policy to calling get blindly.|Which fallback would you choose if a cache miss triggers an expensive lookup?|lambdas|optional,jls15
java:streams|Lazy stream pipelines|Nothing flows until consumption|filter + map>Pipeline plan;findFirst()>Pull until match|Intermediate operations describe transformations; a terminal operation consumes the pipeline. A short-circuiting terminal can finish without visiting the entire input. Use stateless, non-interfering behavior for pipeline operations.|Streams are single-use. Do not rely on a side effect in an intermediate operation always running.|Why may a map callback never run when the terminal can obtain its answer without evaluating it?|streams|stream
java:collectors|Collectors and duplicate keys|Group or resolve collisions explicitly|groupingBy>One group per key;toMap>Choose key merger|Use groupingBy when a customer needs multiple orders. Use toMap with an explicit merge rule only when duplicates have a defined meaning, such as retaining the most recent event.|The two-argument toMap rejects duplicate keys. Ordinary groupingBy does not promise concurrent updates or a specific map type.|When should duplicate delivery IDs be grouped, merged or rejected?|collectors|collector,stream
`,
  ],
  [
    "Runtime, failure and concurrency",
    `
java:exceptions|Exception contracts|Handle where recovery is possible|IOException>Catch or declare;IllegalArgumentException>Unchecked|A checked exception generally must be caught or declared. An unchecked exception can propagate without appearing in throws. Preserve the cause when translating a storage error at the service boundary.|Catching every exception close to the throw site can discard meaning or pretend an operation succeeded.|Where should a service translate IOException and what should it keep from the original failure?|exceptions|jls11
java:resources|Resource ownership|Close in reverse order|Open input, then output>Use both;Use both>Finish or throw;Finish or throw>Close output, input|Try-with-resources closes successfully initialized resources in reverse order. If the body throws and closing also throws, the close failure is suppressed on the primary failure.|Garbage collection is not a deterministic file, socket or executor cleanup strategy.|When both body and close fail, which exception is primary and where is the other failure?|exceptions|jls14
java:class-loading|From JDK to JVM execution|Build and run are distinct|javac in JDK>Class bytecode;Runtime and JVM>Load, link, initialize|The JDK supplies tools such as javac and a runtime. A JRE describes the runtime environment conceptually, with the JVM and supporting libraries. The VM loads and links classes; initialization follows the specified triggers. A VM can interpret or compile code to execute it.|Avoid promising a separate JRE download or a specific JIT decision for Java 21. A frame diagram explains semantics without claiming physical placement.|Trace a Java source file to execution and classify a class initialization error versus a compile error.|jvm|jvm,runtime
java:reachability|Garbage collection and reachability|The owner outlives the call|Registry.latest>Export job;Export job>Buffer|Method frames conceptually hold locals and execution state. A live registry can still reach an export job and buffer after the method returns. When every strong root path is gone the object can become eligible for collection, even in a cycle.|Eligibility does not promise when collection runs. This diagram is a reachability graph, not a physical heap layout.|Why can clearing one local fail to reclaim a large buffer after the request ends?|jvm|jvm,gc
java:memory-model|Visibility and happens-before|Publish across an agreed edge|Write shared data>Release monitor;Release monitor>Acquire same monitor;Acquire same monitor>Read shared data|A monitor release happens-before a subsequent acquisition of that monitor. A volatile write happens-before subsequent reads of that field. A plain shared variable with conflicting unsynchronized access offers no matching ordering guarantee.|Visibility, ordering and atomicity are distinct. volatile count++ still comprises a read, addition and write.|Describe one happens-before edge that safely publishes data to another worker.|visibility|jls17
java:atomicity|Two threads, one counter|Concurrent updates need one operation|A reads 0>B reads 0;B reads 0>A writes 1;A writes 1>B writes 1|With both reads before both writes, plain count++ loses an increment. Use one monitor around the entire compound action, or use AtomicInteger.incrementAndGet for an independent counter.|The illustrated interleaving is possible, not inevitable. Atomic operations on one counter cannot protect an unrelated multi-field invariant.|Explain why volatile does not fix this schedule. When would one lock be preferable to an atomic counter?|visibility|jls17,atomic|threads
java:executors|Executors and futures|Submission is not completion|submit(task)>Future handle;Future.get()>Result or failure|Executors separate task submission from scheduling. Treat get as a potentially blocking boundary and handle task failure and interruption. The owner decides when to shut down an executor; Java 21 supports try-with-resources for an owned ExecutorService.|Calling submit does not mean the task already ran. Shut down an executor only when you own its lifecycle.|Who owns a shared pool, and where should a service turn task failure into an API outcome?|executors|executor,future
java:cancellation|Cancellation and virtual threads|A request needs cooperation|cancel(true)>Interrupt attempt;Task observes signal>Exit + cleanup|A Future may request interruption when cancelling. Task code and blocking libraries must cooperate; a cancelled Future does not prove all task side effects stopped. Virtual threads make many blocking tasks practical but do not remove resource limits.|Avoid using a virtual thread pool to cap scarce resources. Bound the resource itself, for example with a semaphore.|How would you cancel a blocking shipment task without promising that a third-party side effect was undone?|executors|future,virtual
`,
  ],
  [
    "Production Java",
    `
java:stores|Array stores and API boundaries|Predict failure at compile time or at the actual store|Number[] view>Integer[] object;Integer[] object>Double rejected|Reference arrays are covariant. Number[] may point at Integer[]. Assignment through the view compiles for any Number, but the object retains its component class and checks every non-null store. A primitive int[] is an Object, never an Object[]. List<Integer> is invariant and generic arguments are normally erased. Use List<? extends Number> for reading and List<? super Integer> for writing integers.|A cast to Object[] cannot change the object. new List<String>[3] is illegal because the JVM could only check List at the store.|How would you design a numeric export API that must append a decimal to integer input?|generics|arrays,jls4
java:framing|Bounded log and CSV decoding|Recover at a record boundary even after invalid UTF-8|Buffered bytes>LF frame;LF frame>Strict UTF-8;Strict UTF-8>Validate fields|InputStream reads bytes. InputStreamReader decodes them and BufferedReader batches character reads. For trusted short lines, Files.newBufferedReader(path, UTF_8) in try-with-resources is sufficient. For untrusted LF-delimited UTF-8, cap the bytes before decoding. Drain oversized rows to LF and reset a reporting decoder per frame. Reject malformed text separately from field errors. Quoted multiline CSV needs a stateful parser and its own limits.|Buffering reduces calls. readLine can still allocate an entire unbroken line, and readAllLines keeps the file.|How would you retain row numbers and resume after a broken byte without accumulating rejects in memory?|exceptions|files,decoder
java:filecommit|Channels and safe file publication|Handle short writes and failed replacement|Path to temp>Flip buffer;Flip buffer>Drain channel;Drain channel>Atomic move|Path names a location. Files opens the resource. A buffered Writer batches characters and an OutputStreamWriter encodes them. Close the outer writer and handle close failure before publishing. For bytes, put advances position, flip sets limit to position and rewinds, and a channel write advances only by bytes accepted. Use a sibling temp file, drain, force file data, close and request ATOMIC_MOVE. Require a provider supporting atomic replacement or fail closed.|An atomic move can refuse an existing target even with REPLACE_EXISTING. Atomic visibility alone cannot guarantee directory durability after power loss.|When would a versioned output and committed manifest be safer than overwriting a live report?|exceptions|files,buffer
java:jupiter|JUnit lifecycle and boundary tests|Expose inclusive limit and invalid input bugs with Jupiter|Fresh instance>BeforeEach;BeforeEach>Test invocation;Test invocation>AfterEach|JUnit Jupiter discovers @Test methods. The default creates a new instance per invocation. @BeforeEach prepares fixtures and @AfterEach releases them, including for each @ParameterizedTest row. Use @CsvSource for input and expected values. Compare expected then actual with assertEquals. Scope assertThrows narrowly and inspect its returned exception. Keep shared @BeforeAll setup static under the default lifecycle.|Passing only ordinary values leaves off-by-one defects alive. A static mutable fake survives fresh test objects.|What minimal examples distinguish a negative amount, a valid zero and a cap breach, and which mutant does each kill?|exceptions|junit
java:doubles|Test doubles and flaky failures|Separate deterministic unit tests from adapter integration tests|Fixed clock>Policy;Policy>Recording fake;Recording fake>Assert effects|Inject Clock and a small delivery port. A stub supplies a response, a fake can model state and a mock checks interactions. With Mockito, mock(Sender.class), stub with when(sender.send(id)).thenThrow(failure), then verify(sender, times(1)).send(id) when calls matter. Test the real adapter separately against a disposable dependency to check serialization and rollback. For races, gate progress with latches and bound the wait.|Sleeping longer hides scheduler sensitivity. Shared data, time zones, random order and background tasks can also leak across tests.|How would you prove no retry occurred before a deadline and still detect a broken database mapping?|interfaces|junit,mockito
java:incident|Stack traces and blocked requests|Localize a failure with a minimal input and thread evidence|Failed request>Cause chain;Cause chain>First app frame;First app frame>Reproduce|Read each Caused by and suppressed exception. Break on the throw, inspect the local row, index and caller before changing code. Shrink to one failing input. For a hang, capture repeated jcmd PID Thread.print -l snapshots on a synthetic platform pool. Match the waiter to its owner, queue depth and lack of completions. For virtual threads use Thread.dump_to_file -format=json with a new file name.|A WAITING worker may just be idle. A blocked pool with queued children can starve without a monitor deadlock.|How would you distinguish a slow dependency from a worker awaiting its own queued child?|executors|jcmd
java:heaplab|Heap growth and retention paths|Separate allocation pressure from a growing retained set|Static registry>Listener;Listener>Captured request;Captured request>Payload|Compare equal workloads and live baselines after comparable collections. JFR allocation samples identify hot producers. Compare jcmd PID GC.class_histogram snapshots and, on a small disposable JVM, GC.heap_dump /tmp/lab.hprof. In a heap analyzer follow paths to GC roots and inspect dominators. A live class can keep a static listener list, its closures and their request payloads reachable.|A histogram shows counts and shallow bytes, not ownership. Dumps may pause execution, contain private data and fill disk. Use bounded synthetic data only.|What evidence distinguishes a cache warming up from an unbounded listener leak?|jvm|jcmd
java:capacity|Virtual threads and downstream limits|Measure and release scarce permits during cancellation|Request thread>Timed permit;Timed permit>DB call;DB call>Finally release|A platform thread typically occupies an OS thread. Java 21 virtual threads run on carriers and can unmount during supported blocking I/O. They improve waiting capacity, not CPU throughput. Limit admission and guard a smaller connection pool with timed permits. Set a query deadline too. Future.get timeout only stops waiting. Request cancellation, propagate interruption and release only acquired permits in finally. Close the executor after workers exit.|Virtual threads are final in 21. Structured concurrency is preview in 21. Blocking while holding a synchronized monitor can pin a carrier in 21. JDK 24 removes this monitor-related limitation. Native calls can still pin.|How many concurrent queries can a service sustain with eight connections at 40 ms per query, and what makes that estimate optimistic?|executors|virtual,pinning,structured
java:receiptbatch|Capstone · Receipt batch recovery|Validate a batch and reconcile bounded deliveries after failure|Validate rows>Claim IDs;Claim IDs>Bound sends;Bound sends>Reconcile failures|Extend the Core Java receipt service with a batch boundary. First frame and validate a restricted CSV, then claim the first valid ID in encounter order. Dispatch only unique receipts through a bounded window. Reconcile results by source line. Separate invalid input, duplicate identity, failed delivery and unknown remote outcomes. Test with a deterministic fake before connecting any live service.|A process-local set cannot deduplicate a restart. A durable outbox plus provider idempotency keys can make replay safe under the provider contract.|If the provider accepted a receipt just before a timeout, how would you reconcile without delivering twice?|executors|files,virtual
`,
  ],
  [
    "Object design and interviews",
    `
oop:interfaces|Interface contracts|The caller owns an expectation|Receipt service>Sender contract;Email sender>Implements send|An interface exposes the operations and behavior callers can depend on. Document outcomes, error semantics and ownership. A fake can implement the same contract to test the orchestration.|Adding implements checks method shape, not every semantic promise about outcomes and failures.|What behavior must a fake sender preserve so a passing test is meaningful?|interfaces|jls9
oop:composition|Composition versus inheritance|Swap behavior at a narrow boundary|Delivery service>Sender;TracingSender>Delegate|Inject Sender and compose a tracing wrapper around it. That keeps formatting, routing and timing separate. A stable base class is useful when related subclasses deliberately share lifecycle rules and honor a common contract.|Association means objects know each other. Shared aggregation allows a part to outlive the whole. Composition is a stronger ownership relation in a domain model; Java references alone enforce none of these lifetimes.|Explain why tracing combines cleanly with both email and SMS when it is a wrapper.|interfaces|jls8,jls9|composition
oop:inheritance|Inheritance and substitutability|A subtype keeps the caller contract|send(receipt)>Retryable outcome;Child refuses input>Contract broken|A base sender that accepts all validated receipts cannot safely be replaced by a subtype that rejects valid receipts solely because they are large. Tightening acceptance breaks the caller guarantee described by the Liskov substitution principle, even when the override compiles.|Inheritance shares a type relationship and sometimes code. It does not automatically preserve behavioral preconditions and postconditions.|Give a subtype that compiles but breaks an existing caller's assumptions, then repair the design.|interfaces|jls8,jls15
oop:dispatch|Overloading and overriding|Signature first, receiver second|Declared types>Pick overload;Runtime receiver>Run override|At compile time, the declared receiver and argument types constrain overload resolution. At run time, an ordinary virtual invocation dispatches the selected signature to an overriding instance method on the actual receiver. Static methods and fields do not use that instance dispatch rule.|A subtype overload is not selected solely because the argument's runtime object is more specific.|Predict which send method runs for a Sender reference holding Email with an Object argument holding a String.|interfaces|jls8,jls15|dispatch
oop:abstract-types|Interfaces versus abstract classes|Choose contract or lifecycle base|Sender interface>Independent implementations;Abstract base>Shared instance state|Use an interface for independent implementations of a narrow capability. Use an abstract base when related implementations should share instance state, a constructor, and a lifecycle template. Implementations can implement multiple interfaces but extend one class.|Java interfaces can define default methods, but they cannot own per-instance fields. A base class adds coupling to its state and lifecycle. A base can still implement the interface so other implementations can stand alone.|Where should a retry clock live if several unrelated senders need the same policy?|interfaces|jls8,jls9
oop:enum-models|Enums and domain states|Allow only explicit alternatives|READY>send();SENT>No second send|An enum defines a closed set of instances of one type. Put behavior or a stable external code with the constant when that clarifies a transition. Keep invalid operations guarded by the owning object.|Ordinal can change when the source order changes. Persist explicit codes when external meaning must remain stable.|Model a delivery state and explain how an older system should interpret a new stored code.|enums|jls8
oop:sealed-models|Sealed result hierarchies|Known result shapes|SendResult>Delivered ID;SendResult>Retry delay|A sealed interface restricts direct implementations. Java 21 can pattern-match a sealed hierarchy in an exhaustive switch under the language rules. A non-sealed branch permits extension beneath that branch.|Sealing does not guarantee immutability. Validate each result's payload and plan a compatibility policy for stored results.|When would you choose an enum over a sealed interface with payload records?|enums|jls8,jls9,jls14
oop:dependency-direction|Dependency direction and SOLID|Policy depends on its own port|Delivery policy>Sender port;SMTP adapter>Sender port|Keep scheduling and retry policy independent of the vendor adapter. Dependency inversion guides dependency direction; interface segregation keeps the port focused, and composition supplies an implementation. Extend by adding an implementation when the contract really stays stable.|Interfaces everywhere can add indirection without reducing meaningful coupling. Avoid adding methods to a contract some implementations cannot honor.|If transport changes from SMTP to HTTP, which files should change and which tests should stay valid?|interfaces|jls9
oop:behavior-refactor|Cohesion and behavior-preserving refactoring|Split reasons to change|Delivery action>Retry policy;Transport adapter>External protocol|Extract cohesive rules that change for different reasons. First characterize visible behavior, including failure translation. Move timing into a wrapper and let the same sender tests run before and after. The single responsibility principle asks which reason changes each module. It gives no fixed class-size rule.|Splitting a class while leaving callers dependent on its internals does not reduce coupling. Refactoring should preserve behavior, including ordering and failure causes.|What tests would show that adding tracing no longer changes how many deliveries were attempted?|interfaces|jls8,jls9
oop:model-interview|Review a shipment delivery model|Assign ownership before choosing types|Receipt>Owns invariants;Delivery service>Owns workflow|Review a service that constructs valid receipts, submits delivery and retries failures. Keep validity in the receipt, policy in the service, and protocol behind a sender port. Decide whether the receiver owns or borrows its collaborators.|A good answer explains alternatives against constraints. Adding classes and naming patterns does not prove the design is testable.|Start with retryable versus permanent outcomes. Follow up with duplicate delivery, test doubles and the evolution of the sender contract.|interfaces|jls8,jls9
`,
  ],
] as const;

const groupsByTheme = groups.map(([title, rows]) => ({
  title,
  concepts: rows
    .trim()
    .split("\n")
    .map((row): StudyConcept => {
      const [
        id,
        title,
        result,
        flow,
        principle,
        misconception,
        prompt,
        ref,
        urls,
        focus,
      ] = row.split("|");
      // Use > as a separator. A second > after a generic type's closing bracket is the link.
      const labels: string[] = [];
      const links = flow.split(";").map((edge): readonly [number, number] => {
        const separator = edge.lastIndexOf(">");
        const from = edge.slice(0, separator);
        const to = edge.slice(separator + 1);
        function index(label: string) {
          if (!labels.includes(label)) labels.push(label);
          return labels.indexOf(label);
        }
        return [index(from), index(to)];
      });
      return {
        id,
        title,
        principle,
        misconception,
        prompt,
        visual: {
          labels: labels.map((label) => {
            const breakAt = label.lastIndexOf(" ", 18);
            return label.length > 18 && breakAt >= 7
              ? label.slice(0, breakAt) + "\n" + label.slice(breakAt + 1)
              : label;
          }),
          links,
          result,
        },
        reference: references[ref as keyof typeof references],
        sources: urls
          .split(",")
          .map((key) => source[key as keyof typeof source]),
        focus: focus as FocusLab | undefined,
      };
    }),
}));

// The shared player keeps both subjects, with one continuous sequence per subject.
export const javaPath = ["java", "oop"].flatMap(area =>
  groupsByTheme.map(group => ({
    title: area === "oop" ? "OOP · " + group.title : group.title,
    concepts: group.concepts.filter(item => item.id.startsWith(area + ":")),
  })).filter(group => group.concepts.length),
);

export const javaPrerequisites = new Map(
  javaTracks.flatMap(([area, , , rows]) =>
    rows
      .trim()
      .split("\n")
      .map((row) => {
        const [name, , , , , requires] = row.split("|");
        return [
          area + ":" + name,
          requires
            ? requires
                .split(",")
                .map((ref) => (ref.includes(":") ? ref : area + ":" + ref))
            : [],
        ] as const;
      }),
  ),
);

export const javaConcepts = javaPath.flatMap(({ concepts }) => concepts);
