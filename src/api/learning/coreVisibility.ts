import { coreLessonCatalog } from "./coreCatalog.js";
import { javaConcurrentCollectionsRef } from "./identity.js";
import { runExample, type StandardLesson } from "./standardLesson.js";

function counter(name: string, mode: string, total: number) {
  return runExample(name, `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.ReentrantLock;
class ${name} {
    enum Mode { SPLIT, MONITOR, ATOMIC, LOCK }
    private volatile int count;
    private final Object monitor = new Object();
    private final AtomicInteger atomic = new AtomicInteger();
    private final ReentrantLock lock = new ReentrantLock();
    void increment(Mode mode, CountDownLatch reads) throws InterruptedException {
        switch (mode) {
            case SPLIT -> {
                int before = count;
                reads.countDown();
                if (!reads.await(5, TimeUnit.SECONDS)) throw new AssertionError("missing read");
                count = before + 1;
            }
            case MONITOR -> { synchronized (monitor) { count++; } }
            case ATOMIC -> atomic.incrementAndGet();
            case LOCK -> {
                lock.lock();
                try { count++; } finally { lock.unlock(); }
            }
        }
    }
    public static void main(String[] args) throws Exception {
        var tally = new ${name}();
        Mode mode = Mode.${mode};
        var reads = new CountDownLatch(2);
        Callable<Void> work = () -> { tally.increment(mode, reads); return null; };
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(work);
            var second = pool.submit(work);
            first.get(5, TimeUnit.SECONDS);
            second.get(5, TimeUnit.SECONDS);
        }
        System.out.println(mode == Mode.ATOMIC ? tally.atomic.get() : tally.count);
    }
}`, String(total));
}

const fixtures = {
  split: counter("VolatileSplitIncrement", "SPLIT", 1),
  monitor: counter("MonitorIncrement", "MONITOR", 2),
  atomic: counter("AtomicIncrement", "ATOMIC", 2),
  lock: counter("ExplicitLockIncrement", "LOCK", 2),
  volatilePublication: runExample("ReadPublishedValue", `import java.util.concurrent.*;
class ReadPublishedValue {
    private int payload;
    private volatile boolean ready;
    public static void main(String[] args) throws Exception {
        var shared = new ReadPublishedValue();
        var readerEntered = new CountDownLatch(1);
        try (var executor = Executors.newSingleThreadExecutor()) {
            var read = executor.submit(() -> {
                long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
                readerEntered.countDown();
                while (!shared.ready) {
                    if (System.nanoTime() - deadline >= 0) throw new AssertionError("not published");
                    Thread.onSpinWait();
                }
                return shared.payload;
            });
            if (!readerEntered.await(5, TimeUnit.SECONDS)) throw new AssertionError("reader unavailable");
            shared.payload = 42;
            shared.ready = true;
            System.out.println(read.get(5, TimeUnit.SECONDS));
        }
    }
}`, "42"),
  monitorPublication: runExample("ReadUnderMonitor", `import java.util.concurrent.*;
class ReadUnderMonitor {
    private final Object monitor = new Object();
    private int payload;
    private boolean ready;
    int read() throws InterruptedException {
        synchronized (monitor) {
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
            while (!ready) {
                long remaining = deadline - System.nanoTime();
                if (remaining <= 0) throw new AssertionError("not published");
                TimeUnit.NANOSECONDS.timedWait(monitor, remaining);
            }
            return payload;
        }
    }
    void publish() {
        synchronized (monitor) {
            payload = 42;
            ready = true;
            monitor.notifyAll();
        }
    }
    public static void main(String[] args) throws Exception {
        var shared = new ReadUnderMonitor();
        try (var pool = Executors.newSingleThreadExecutor()) {
            var reader = pool.submit(shared::read);
            shared.publish();
            System.out.println(reader.get(5, TimeUnit.SECONDS));
        }
    }
}`, "42"),
};

export const coreVisibility = {
  ref: coreLessonCatalog.visibility.ref,
  heading: "Separate seeing a value from updating it safely.",
  description: "Reproduce a volatile lost update and trace the ordering provided by a monitor, atomic operation or lock.",
  prerequisiteRefs: [coreLessonCatalog.jvm.ref],
  relatedRefs: [javaConcurrentCollectionsRef],
  content: {
    id: "java-thread-visibility-and-synchronization", version: 1, title: coreLessonCatalog.visibility.title, javaRelease: 21, license: "MIT",
    prerequisites: "Know mutable object fields and the JVM frame and shared-memory model. The related collections lesson reviews races and handoffs.",
    objectives: ["Distinguish atomicity, visibility and ordering.", "Explain publication through a matching happens-before edge.", "Choose consistent locks, atomic operations or ownership based on the invariant."],
    sources: [
      ["JLS 21 §17.4 · Memory model and happens-before", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4"],
      ["JLS 21 §17.1 · Monitor ownership", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.1"],
      ["Java 21 AtomicInteger", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html"],
      ["Java 21 ReentrantLock", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html"],
      ["Java 21 Lock · Memory semantics", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html"],
      ["Java 21 CountDownLatch", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html"],
    ],
    stages: [
      {
        title: "Name the shared state and its invariant",
        intro: "A process normally has its own address space. Threads within one JVM can share object state while executing independently. An increment reads, computes and writes. Atomicity is about treating a change as one indivisible operation. Visibility is about which writes a reader is allowed to see.",
        example: "Two requests updating one counter can both read zero before either writes. Both then store one. Ordering matters even if each access itself is visible and valid.",
        tradeoff: "A race condition is a broader problem where correctness depends on timing. The Java Memory Model uses data race for conflicting accesses that lack happens-before ordering. Lost updates can occur even with volatile reads and writes.",
        diagram: [["Thread A", "read 0 → compute 1 → write 1"], ["Thread B", "read 0 → compute 1 → write 1"], ["Invariant", "Two completed increments should report 2"]],
      },
      {
        title: "Follow a happens-before edge",
        intro: "The Java Memory Model specifies which outcomes are allowed. Happens-before combines program order with synchronization edges. An unlock orders a later lock of the same monitor. A write to a volatile field orders a subsequent read of that field. Starting and successfully joining a thread also provide ordering at their boundaries.",
        example: "The writer stores payload before setting volatile ready. A reader that observes ready as true can read the published payload. A guarded read and write under the same monitor also protect that state.",
        tradeoff: "Different monitors do not supply this monitor edge. Future completion, latches and joins can publish state independently. The examples test guaranteed outcomes and do not assign an expected stale value to an unsynchronized read.",
        experiment: {
          title: "Publication and visibility trace", prompt: "Predict the value read after the program observes readiness and completes.",
          assumptions: "The writer publishes 42 once. Timeouts detect harness failure. The ordering illustrated is the field or monitor contract.",
          cases: [
            { label: "Publish through a volatile flag", fixture: "volatilePublication", choices: ["42", "0"], answer: "42", steps: [["Write", "Set payload before writing ready"], ["Read flag", "Observe the publication write"], ["Read payload", "Program order and volatile synchronization connect both accesses"]] },
            { label: "Wait under the shared monitor", fixture: "monitorPublication", choices: ["42", "0"], answer: "42", steps: [["Guard", "Check ready under the same monitor"], ["Publish", "Set both values before releasing the monitor"], ["Read payload", "Read only after the condition holds under that monitor"]] },
          ],
        },
      },
      {
        title: "Protect the whole increment",
        intro: "Volatile orders accesses to a field. It does not make an entire read-modify-write atomic. synchronized acquires a monitor and releases it when leaving the block, including after an exception. Threads must use the same monitor for the protected state.",
        example: "Use AtomicInteger.incrementAndGet for one atomic counter. Use a private monitor or Lock when several fields must change together. ReentrantLock is owned by a thread and can be reacquired by that owner, which must release each successful acquisition.",
        tradeoff: "Atomic operations on two variables do not make the combined invariant atomic. Use try/finally to unlock after successful acquisition. Keep protected sections small and avoid unbounded waits while holding unrelated locks.",
        experiment: {
          title: "Controlled increment interleaving", prompt: "Predict the final tally after both workers complete.",
          assumptions: "In split mode, a latch forces both workers to read before either can write. The other modes protect the whole operation.",
          cases: [
            { label: "Split a volatile increment", fixture: "split", choices: ["1", "2"], answer: "1", steps: [["Read", "Both workers read 0 before the latch opens"], ["Write", "Both write 1"], ["Result", "One update is lost"]] },
            { label: "Use the same monitor", fixture: "monitor", choices: ["1", "2"], answer: "2", steps: [["Lock", "A worker owns the private monitor for its whole increment"], ["Unlock", "The next owner sees the protected state"], ["Result", "Both increments count"]] },
            { label: "Use an atomic increment", fixture: "atomic", choices: ["1", "2"], answer: "2", steps: [["Update", "Each worker calls incrementAndGet"], ["Join results", "Both calls complete"], ["Result", "Both increments count regardless of worker order"]] },
          ],
        },
      },
      {
        title: "Choose a safe synchronization design",
        intro: "Prefer ownership or immutable messages when that fits. For shared mutable state, name the lock and document which state it protects. Consistent acquisition order prevents cycles among participating locks. Avoid calling unknown or blocking code while holding a shared lock.",
        example: "A transfer across two accounts can acquire account locks by stable unique key, independent of transfer direction. If a lock must be acquired with a deadline or cancellation policy, ReentrantLock provides explicit options.",
        tradeoff: "Timeouts make recovery possible but do not repair an inconsistent lock protocol. Verify release on exceptions and cancellation. Measure a design before making general claims about fairness or throughput.",
      },
    ],
    summary: ["Document the invariant and the exact synchronization edge.", "Use one protected operation for each logical change.", "Use the same private lock for all accesses it guards.", "Prevent lock cycles and test exception-safe release."],
  },
  fixtures,
  exercises: [
    { id: "increment-variant", variants: [
      { title: "Seeded prediction · Split volatile update", mode: "output", fixture: "split", prompt: "Predict the tally after both workers have read before writing.", recallPrompt: "Why do both volatile writes store the same value?", recallAnswer: "The latch forces both reads to return zero before either write executes." },
      { title: "Seeded prediction · Monitor-protected update", mode: "output", fixture: "monitor", prompt: "Predict the tally after synchronized increments.", recallPrompt: "What must match for two code paths to coordinate?", recallAnswer: "They must acquire the same monitor and use it across the protected state change." },
      { title: "Seeded prediction · Atomic update", mode: "output", fixture: "atomic", prompt: "Predict the tally after both calls to incrementAndGet.", recallPrompt: "What becomes atomic when the counter uses incrementAndGet?", recallAnswer: "The single read-modify-write on that AtomicInteger." },
    ] },
    { id: "visible-payload", variants: [{
      title: "Predict · Publish through a flag", mode: "output", fixture: "volatilePublication", prompt: "What value is read after the volatile flag becomes true?",
      explanation: "The writer stores the payload before it publishes the volatile flag. The latch only coordinates entry from reader to writer.", recallPrompt: "Which action publishes the earlier payload write?", recallAnswer: "Writing ready=true, paired with the reader observing that volatile write.",
    }] },
    { id: "explicit-lock", variants: [{
      title: "Predict · Own and release the lock", mode: "output", fixture: "lock", prompt: "Predict the final tally with the explicit lock and finally block.",
      explanation: "One owner can increment at a time and each owner releases the lock in finally.", recallPrompt: "Where should unlock run?", recallAnswer: "In finally after successful acquisition, on the thread that owns the lock.",
    }] },
    { id: "unrelated-guard", variants: [{
      title: "Debug · Two unrelated monitors", mode: "choice", prompt: "A writer updates a field while holding lock A and a reader reads while holding lock B. No other ordering exists. How should the protocol change?",
      options: ["Use one shared guard for both accesses", "Keep the locks and assume any unlock publishes to any lock", "Add a fixed pause before reading"],
      expected: "Use one shared guard for both accesses", explanation: "Unlocking orders a later lock of the same monitor.", recallPrompt: "Why is a pause not a visibility guarantee?", recallAnswer: "It introduces no happens-before relationship for the shared field.",
    }] },
    { id: "lock-cycle", variants: [{
      title: "Debug · Transfers acquire locks in opposite orders", mode: "choice", prompt: "How can both transfer directions avoid a lock cycle across account guards?",
      options: ["Acquire both guards in one stable global order", "Always acquire the sender before the receiver", "Extend the waiting period"],
      expected: "Acquire both guards in one stable global order", explanation: "A consistent order prevents a cycle among operations following it.", recallPrompt: "What does consistent lock ordering prevent?", recallAnswer: "Cycles in which operations wait for locks held by each other.",
    }] },
    { id: "concurrency-interview", variants: [{
      title: "Interview · Publish a multi-field update", mode: "response", prompt: "A worker updates a state and a version. Design a protocol so readers see a coherent pair.",
      followUps: ["Which writes must appear together?", "How would you force a lost update in a test?", "What changes when two such records must update together?"],
      recallPrompt: "Why are two atomic variables insufficient for a two-field invariant?", recallAnswer: "Each operation is atomic on its own. Readers can observe intermediate pairs without one shared protocol.",
    }] },
    { id: "synchronization-rubric", variants: [{
      title: "Self-assess · Review a synchronization protocol", mode: "rubric", prompt: "Rate whether your solution justified the invariant, ordering and test.",
      options: ["Explained the invariant and tested coordination", "Explained only the common case", "Need another attempt"],
      followUps: ["Named the lock or publication edge.", "Explained atomicity separately.", "Accounted for deadlock and exceptions."],
      recallPrompt: "How do you test a race without guessing the schedule?", recallAnswer: "Arrange the relevant actions with latches or another explicit protocol, then assert only the controlled outcome.",
    }] },
  ],
} satisfies StandardLesson;
