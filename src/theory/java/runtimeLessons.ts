import type {Lesson} from "./advancedLessons";

export const runtimeLessons: Readonly<Record<string,Lesson>> = {
  "java:class-loading": {
    title:"Follow a class from source to first active use",
    use:"Learn to separate what javac emits, what the JVM must do, and what a specific VM optimizes.",
    example:`javac --release 21 Boot.java
javap -c -v Boot
java -Xlog:class+load=info,class+init=info Boot

// In Java, with a suitable loader:
Class.forName("demo.Plugin", false, loader); // load without initialization
Class.forName("demo.Plugin", true, loader);  // initialize if needed`,
    output:"The first reflective call does not run the plug-in's initializer. The second triggers initialization if the class has not already been initialized.",
    reason:"A JDK supplies development tools and a runtime. Compilation emits class files containing JVM instructions and symbolic references. Loading creates the JVM class representation. Linking verifies code and prepares storage with default values. Resolution may be lazy. Initialization executes class initialization logic when a qualifying active use occurs. HotSpot can interpret code and compile hot methods with a JIT. Tiering and warm-up are implementation behavior, not Java language promises. A runtime constant pool describes per-class constants and symbolic references. String.intern establishes canonical String identities and is a separate concept.",
    trap:"A compile-time static final constant can be inlined into a caller, so reading it may not initialize the declaring class. Java 21 HotSpot logging flags are diagnostics, outside the language contract. Use matched warm-up and measurement phases before interpreting performance.",
    hinge:"Class mil jaana aur class ka static code chalna alag stages hain. Warm-up ke numbers ko seedha steady-state performance mat samjho.",
    interview:"I distinguish loading, linking, and initialization. Bytecode and linking have specified behavior. A VM may choose when to optimize hot code within those rules.",
    follow:"Why might a client still read an older constant after replacing only the library JAR?",
    trace:{label:"First access",inputs:["Load without init","Create first instance"],frames:i=>[
      "The launcher starts the runtime. The class loader finds class file bytes.",
      "The JVM verifies the class and prepares static storage. Resolution may be deferred.",
      i ? "Active use triggers initialization of the required superclass and then the class." : "Loading completes without requesting initialization.",
      i ? "After class initialization, initialization of an individual object can proceed." : "Static initializer logging has not been requested by this operation.",
    ]},
  },
  "java:reachability": {
    title:"Frames, object reachability and garbage collection",
    use:"Understand why objects may outlive a method and why allocation, liveness and retention are different measurements.",
    example:`// One request stores a buffer from the application heap.
registry.put("receipt", payload);
queue.add(() -> parse(payload));
registry.remove("receipt");
// While queued, the task still strongly reaches payload.`,
    output:"Removing the registry entry leaves an independent retaining path through the queued task.",
    reason:"The JVMS describes per-thread stacks and method frames with local variables and operand stacks. It describes a shared heap for class instances and arrays and a method area for per-class structures. HotSpot uses native metaspace for class metadata. These are logical areas and implementation choices. A JVM may optimize representations or eliminate allocations while preserving observable semantics. A tracing collector reasons from live roots. Young-generation strategies can exploit short lifetimes. G1 balances concurrent and pause work across regions. ZGC targets low pauses using concurrent work. Serial and throughput-oriented collectors suit different workloads. Measure with the actual VM, heap and latency target.",
    trap:"A local name going out of scope does not imply immediate GC. String literals and constant-expression strings are interned, which does not mean all equal strings share one identity. Do not demonstrate GC by exhausting memory.",
    hinge:"Object tab collect ho sakta hai jab koi live strong raasta na bache. Method return se har reference apne aap nahi mitta.",
    interview:"I distinguish an allocation site from a retaining path and distinguish specified runtime areas from HotSpot storage choices.",
    follow:"What trace would disprove your claim that a cleared cache no longer retains the payload?",
    trace:{label:"Remaining owner",inputs:["Queue still live","Task consumed, no other owner"],frames:i=>[
      "A live registry and queue each lead to the same payload.",
      "Remove the registry entry.",
      i ? "The queue's task has completed. Assume it kept no copy and no other strong path remains." : "The queue still owns the capturing task, which owns a strong path to payload.",
      i ? "Payload may be eligible. Collection timing remains unspecified." : "Payload remains strongly reachable.",
    ]},
  },
  "java:memory-model": {
    title:"Reason about threads and publication edges",
    use:"Connect shared data, ordinary scheduling and the Java Memory Model before choosing an atomic or locking API.",
    example:`final class Handoff {
    int port;
    volatile boolean ready;
    void publish(int next) { port = next; ready = true; }
    int readOrZero() { return ready ? port : 0; }
}
// Single publication, reader never writes port.`,
    output:"After observing the true flag, a reader sees the port written before that publication. A reader may also see false before publication.",
    reason:"A process has its own address space and resources. Threads in a Java process share its heap and have their own execution state. Platform threads are scheduled by the OS. Java 21 virtual threads are scheduled by the JDK over carriers. Scheduling and context switches do not by themselves supply publication. Program order plus start, join, monitor, volatile, or concurrent API edges can establish happens-before. Runnable expresses work without a return value, Callable has a result and can throw checked exceptions, and Future represents completion. Future.get provides a documented hand-off edge.",
    trap:"volatile is useful for visibility and ordering. It cannot make count++ a combined atomic operation. Publishing a mutable object does not protect later mutations.",
    hinge:"Thread kab chalega woh scheduler decide karta hai. Data kab safely dikhega, uske liye happens-before ka edge dhoondo.",
    interview:"Visibility comes from an ordering edge. I prefer immutable snapshots and documented hand-offs instead of assuming elapsed time publishes data.",
    follow:"Why is writing ready before port incorrect even though ready is volatile?",
    trace:{label:"Publication",inputs:["Write data, then flag","Write flag, then data"],frames:i=>[
      i ? "Writer publishes ready=true first." : "Writer stores port=8080 first.",
      i ? "Reader can see the true flag before port changes." : "Writer publishes ready=true after the data write.",
      i ? "No happens-before edge publishes the later port write to this earlier read." : "Reader sees ready=true, then reads the previously published port.",
    ]},
  },
  "java:atomicity": {
    title:"Trace a lost update before choosing a lock",
    use:"Protect business invariants, including reserve-if-available, as a single operation.",
    example:`// Two workers both increment from zero.
// A reads 0. B reads 0. A writes 1. B writes 1.
AtomicInteger counter = new AtomicInteger();
int count = counter.incrementAndGet(); // one atomic read-modify-write

// For several fields, choose one shared lock around the invariant.
synchronized (inventoryLock) {
    if (available > 0) { available--; reserved++; }
}`,
    output:"The illustrated interleaving loses one increment. Two independently invoked atomic increments from zero finish at two.",
    reason:"Separate atomicity from visibility and ordering. CAS attempts to replace one expected value and retries after interference. ReentrantLock supports explicit ownership, interruptible or timed acquisition and multiple conditions. Release in finally only after acquiring. ReadWriteLock can help a demonstrated read-heavy workload with a coherent read policy. A plain synchronized section is often simpler. Immutable aggregate replacement can preserve a multi-field invariant when published atomically.",
    trap:"Check-then-decrement with two AtomicInteger calls can oversell. Retriable atomic update functions should avoid side effects. Guard invariants within one boundary rather than protecting each field individually.",
    hinge:"Dono threads purani value padh lein toh dono ek hi nayi value likh sakte hain. Sirf visible banana kaafi nahi, poora update ek saath chahiye.",
    interview:"I choose the smallest synchronization boundary that protects the whole invariant. CAS is appropriate for one state value; a lock often reads more clearly for several.",
    follow:"If readers must see available plus reserved unchanged, what must they synchronize on?",
    trace:{label:"Two increments",inputs:["Separated read and write","Atomic increment"],frames:i=>i ? [
      "Begin with count = 0.","A performs one atomic increment. Count is 1.","B performs one atomic increment. Final count is 2.",
    ] : ["Begin with count = 0.","A and B both read zero.","A stores one.","B stores one from its earlier read. Final count is 1."]},
  },
  "java:executors": {
    title:"Coordinate tasks and expose overload",
    use:"Bound queues, choose predictable rejection, and coordinate progress without sleeping in tests.",
    example:`ExecutorService workers = new ThreadPoolExecutor(
  1, 1, 0L, TimeUnit.MILLISECONDS,
  new ArrayBlockingQueue<>(1), new ThreadPoolExecutor.AbortPolicy());
try {
    Future<Integer> future = workers.submit(() -> 42);
    System.out.println(future.get(1, TimeUnit.SECONDS));
} finally {
    workers.shutdownNow();
}`,
    output:"One admitted task prints 42. With a running task and a queued task, another submission throws RejectedExecutionException.",
    reason:"Separate worker count, queue capacity, and queue wait. Prefer a BlockingQueue for producer-consumer hand-off rather than writing monitor coordination by hand. With wait and notify, hold the correct monitor, check the predicate in a while loop, and remember that wait releases that monitor. CountDownLatch is a one-shot gate, CyclicBarrier coordinates repeated rendezvous, and Semaphore bounds access to a resource. CompletableFuture uses dependency stages; compose futures with thenCompose, decide how failures are translated or recovered, and select explicit executors where sharing the common pool is unsuitable.",
    trap:"Unlimited queues can delay rejection until latency or memory suffers. Caller-runs shifts work to the submitter, which can be undesirable on an event loop. Context switching and task count are not throughput guarantees.",
    hinge:"Pool size, waiting queue aur rejection teen alag decisions hain. Test mein latch ka wait karo, andaaze se sleep mat lagao.",
    interview:"I bound admission and resource use, choose an explicit overload policy, and give the application component that owns the pool responsibility for shutdown.",
    follow:"How would you test saturation without relying on task timing?",
    trace:{label:"Queue policy",inputs:["Reject when full","Run overflow on submitter"],frames:i=>[
      "Task A has entered a gated worker and cannot finish yet.",
      "Task B occupies the only queue slot.",
      i ? "Task C runs on the submitting thread under caller-runs. A and B still occupy their places." : "Task C is rejected under abort policy. A and B remain admitted.",
      "Release A's gate, observe admitted results and clean up the executor.",
    ]},
  },
  "java:cancellation": {
    title:"Cancel work and bound downstream resources",
    use:"Decide how task interruption, result timeouts and scarce downstream resources interact.",
    example:`if (!slots.tryAcquire(remainingNanos, TimeUnit.NANOSECONDS)) {
    throw new TimeoutException("No database permit");
}
try {
    return fetchWithDriverDeadline();
} finally {
    slots.release();
}`,
    output:"A failed acquisition raises the timeout without releasing. An admitted call releases its owned permit on all exits.",
    reason:"Timeout on Future.get only stops waiting. FutureTask cancellation can attempt interruption; a worker and its blocking operations must cooperate. CompletableFuture.cancel does not use interruption to control processing. Virtual threads (Java 21) are suited to large numbers of blocking tasks, while CPU throughput still depends on cores. Some blocking inside synchronized or native code can pin the carrier on Java 21. Bound database, network and rate-limit capacity separately. If wrapping InterruptedException rather than propagating it, preserve cancellation as required by the surrounding contract.",
    trap:"Broadly catch-and-continue can eat interruption. Never release a permit that was not acquired. A cancelled local wait does not prove an external call rolled back.",
    hinge:"Caller ka wait khatam hua toh task zaroor band nahi hua. Driver ka deadline aur permit ka cleanup alag check karo.",
    interview:"I use one deadline, propagate cancellation, and verify cleanup and remote outcome separately when a request might already have committed.",
    follow:"Where would you record an uncertain outcome if a provider commits but the reply is lost?",
  },
  "java:jupiter": {
    title:"Build a repeatable Java 21 project and test its boundaries",
    use:"Connect project structure, Maven dependency scope and the JUnit test lifecycle before adding databases or frameworks.",
    example:`src/main/java/demo/Stock.java
src/test/java/demo/StockTest.java
pom.xml

# From the project directory
mvn test
mvn verify
mvn dependency:tree

// In a Jupiter test:
assertFalse(stock.reserve(11));
assertEquals(10, stock.available());`,
    output:"The refusal test fails if reserve returns false but changes stock. Maven verify runs earlier phases in the default lifecycle and checks bound to verify.",
    reason:"The POM defines the project, dependencies and plugins. Pin versions and compile to Java 21 with the Maven Compiler Plugin release setting. Test-scoped libraries stay out of the main runtime dependency set. Maven compiles main and test source separately, then the configured Surefire plugin runs unit tests in test. Integration test lifecycle phases require appropriate plugin bindings, often Failsafe. Parameterized Jupiter rows exercise boundaries. Use the default per-method fixture lifecycle unless shared state is intentional.",
    trap:"verify does not discover arbitrary integration tests without configuration. A dependency tree shows resolved libraries but does not prove their behavior. Checking only result strings can miss mutation and side effects.",
    hinge:"POM build aur dependencies define karta hai. Test expected result ke saath state bhi check karo, warna galat update chhup sakta hai.",
    interview:"I pin build inputs, separate test dependencies, and write focused boundary tests that fail on an observable broken behavior.",
    follow:"Which tests should run in a later integration phase when a database is eventually introduced?",
  },
  "java:doubles": {
    title:"Separate test doubles from real adapters",
    use:"Practice replacing boundaries without losing confidence in wire serialization or failure behavior.",
    example:`// Application policy with a fake order port:
assertEquals(REFUSED, service.handle(invalidOrder));
assertEquals(0, fakePort.calls());

// In a Mockito interaction test:
verify(gateway, times(1)).send(request);
// In a separate adapter test, assert the actual request
// received by a local recording endpoint.`,
    output:"A duplicate call fails the interaction check. A missing wire header requires the recording endpoint test.",
    reason:"A stub supplies responses, a fake has working simplified behavior, and a mock verifies selected interactions. Inject a Clock or primitive policy instead of global mutable time. Use gates or Future.get for completion rather than sleeps. Project configuration should be injected at startup and tested with synthetic values. Logging should carry stable correlation IDs, preserve exceptions and avoid exposing customer data or credentials.",
    trap:"Mocks bypass bodies they replace. Excessively strict interaction tests make harmless refactors look like regressions. Assert effects when those effects are part of business behavior.",
    hinge:"Mock se policy check karo. Real adapter ke request bytes aur headers alag boundary test mein dekho.",
    interview:"I isolate business policy with a small faithful double, and verify the actual adapter against a controlled local boundary.",
    follow:"A timeout is supposed to cause one retry. Which assertion checks the extra call and which exercise verifies the simulated timeout?",
  },
  "java:incident": {
    title:"Read diagnostic evidence before changing code",
    use:"Separate CPU saturation, lock contention, deadlock and input failures using the evidence each diagnosis needs.",
    example:`Snapshot A: worker-1 owns L1 and waits for L2.
Snapshot A: worker-2 owns L2 and waits for L1.
Snapshot B: the ownership cycle remains.

# For a local HotSpot process you own:
jcmd <pid> Thread.print -l
jcmd <pid> Thread.dump_to_file -format=json threads.json`,
    output:"The sample snapshots describe a deadlock cycle. Commands are diagnostic references; the sample itself is illustrative.",
    reason:"Thread state gives a clue; owner-to-waiter relationships show a cycle. Starvation lets others progress while a waiter repeatedly loses admission. Livelock can involve activity without meaningful completion. Inspect cause and suppressed exceptions on relevant stack traces. StackOverflowError can indicate excessive call depth. OutOfMemoryError has several causes, including heap or native limits. Identify the diagnostic message before deciding whether retained heap, metaspace, or thread creation is implicated. A thread dump is a snapshot, and HotSpot's traditional views and virtual-thread-oriented dumps differ.",
    trap:"BLOCKED alone is not proof of deadlock. A single stack snapshot cannot establish sustained starvation. Protect dumps as potentially sensitive and use bounded controlled tests rather than exhausting resources.",
    hinge:"BLOCKED dekh kar deadlock declare mat karo. Kaun lock hold kar raha hai aur kaun kis lock ka wait kar raha hai, cycle draw karo.",
    interview:"I form a hypothesis from the failure, gather matching evidence and confirm the fix with a bounded regression that reproduces the mechanism.",
    follow:"If no cycle exists but one request never gets a permit while others finish, what evidence distinguishes starvation from a slow provider?",
    trace:{label:"Declared lock order",inputs:["Opposite order","Same order"],frames:i=>[
      "Worker A acquires L1.",
      i ? "Worker B requests L1 and waits without owning L2." : "Worker B acquires L2.",
      i ? "A acquires L2 and completes, then releases both locks." : "A waits for L2 and B requests L1. Each waits for the other's lock.",
      i ? "B can now acquire L1 and L2. No ownership cycle forms." : "The wait-for cycle is diagnostic evidence. This model creates no blocked JVM threads.",
    ]},
  },
  "java:heaplab": {
    title:"Separate allocation pressure from retained heap",
    use:"Compare equal workload cycles and use a root-path explanation before changing memory or GC settings.",
    example:`Illustrative post-collection live heap after three equal batches:
  48 MiB, 49 MiB, 48 MiB  -> no growth shown
  48 MiB, 67 MiB, 86 MiB  -> investigate retaining paths

# On a disposable or approved local JVM:
jcmd <pid> JFR.start name=batch settings=profile duration=30s filename=batch.jfr
jcmd <pid> GC.class_histogram`,
    output:"The example contrasts a bounded baseline with apparent retained growth. The numbers are illustrative, not benchmark results.",
    reason:"JFR records events and samples that help find allocation and timing pressure. A histogram counts live data at a point in time; a heap dump can support object graph and dominator analysis. An object dominates another when every root path to the other passes through it. GC behavior, measurement overhead and workload phase affect interpretation. Remove task ThreadLocal values on the same thread in a finally block.",
    trap:"Heap dumps and some diagnostic commands affect the target and can contain sensitive data. Use test workloads first. A single allocation sample cannot demonstrate a memory leak.",
    hinge:"Allocation zyada hona aur retained heap ka badhte jaana alag signals hain. Root path se pata karo data ko kaun pakad raha hai.",
    interview:"I compare matched post-cycle baselines, inspect retainers, and repeat the measurement after removing the suspected owner.",
    follow:"What would happen if the original listener is removed but a second registry still holds its captured graph?",
  },
  "java:capacity": {
    title:"Choose virtual threads for waiting and measure the actual limit",
    use:"Move appropriate I/O waits to virtual threads without overloading a scarce dependency.",
    example:`try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    var left = pool.submit(() -> queryWithPermit("east"));
    var right = pool.submit(() -> queryWithPermit("west"));
    // Pass remaining time from one monotonic deadline to both waits.
    System.out.println(left.get() + right.get());
}`,
    output:"The caller can aggregate both results. The example illustrates structure; put the shared deadline and cancellation policy around waits in production.",
    reason:"Concurrency can overlap independent I/O waits. It cannot increase downstream capacity or CPU cores. Virtual threads are cheap to create but still retain task state, and Java 21 blocking under certain monitors can pin a carrier. A timeout limits one wait unless bound to a real deadline and cancellation policy. Track admitted, queued, rejected, in-flight and completed work separately to identify the bottleneck.",
    trap:"An executor's close can wait for its tasks. Ensure work cooperates with cancellation and bound downstream I/O so a failed aggregation does not stall cleanup. A semaphore models a limit; it does not solve rate limiting or durable retries.",
    hinge:"Virtual thread wait ko sasta banata hai. Database connections aur CPU ka budget phir bhi apna hi hai.",
    interview:"I use virtual threads for waiting-heavy tasks, bound downstream operations, measure queue and permit wait, and test cancellation cleanup with controlled gates.",
    follow:"What evidence would distinguish CPU saturation from exhausted database permits?",
  },
  "java:receiptbatch": {
    title:"Prepare a Java service for persistence",
    use:"Combine IO, stable identifiers, bounded dispatch, testable adapters and honest failure outcomes.",
    example:`Read with an explicit charset and bounded record size.
Validate each row and choose one canonical ID before dispatch.
Persist intent by tenant + receipt ID and payload fingerprint.
Bound external calls and record SENT, REFUSED, or UNKNOWN.
Reconcile UNKNOWN using the same provider identity.`,
    output:"A duplicate replay shares the original outcome. A conflicting payload is detected. An unknown response remains recoverable.",
    reason:"Keep the parser, business invariants and outbound gateway separate. Close files and channels at the owning boundary. Collect correlation and failure evidence without logging sensitive payloads. Supply configuration per environment and validate it when building the application. A concurrent map or in-process lock can coordinate one process. JDBC introduces a connection and transaction boundary where a database can enforce durable constraints. SQL then makes decisions about rows, filters, joins and transactions explicit. Spring can wire and expose those same boundaries later.",
    trap:"A local in-memory success is not a crash-recovery guarantee. Protect committed state across retry with persisted intent and an idempotency contract rather than assuming a network timeout rolled work back.",
    hinge:"Pehle validation aur identity clear karo. Timeout ke baad missing reply ko failure maan kar nayi ID se resend mat karo.",
    interview:"I define failure outcomes, preserve idempotency keys, and verify restart and conflict paths at their durable boundary.",
    follow:"A crash happens after intent is committed but before dispatch. Which durable state lets a restart resume safely?",
    next:{label:"Continue to relational SQL foundations",href:"#learn/topic/db:relational/overview/reference"},
  },
};
