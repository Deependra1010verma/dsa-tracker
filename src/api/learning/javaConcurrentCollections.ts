import type { Exercise } from "./javaCollections.js";

export const javaConcurrentCollections = {
  id: "java-concurrent-collections", version: 1, title: "Concurrent Collections and Work Handoffs", javaRelease: 21, license: "MIT",
  prerequisites: "Know map lookup, list iteration and queue order. The Parallel Execution lab introduces race conditions. Here a latch is a named point where a thread waits for another thread to finish a specific step.",
  objectives: [
    "Replace an unsafe check-then-act or read-modify-write with the right atomic operation.",
    "Distinguish synchronized traversal, snapshot iteration and weak consistency.",
    "Design bounded producer-consumer handoffs, including admission and overload policy.",
  ],
  sources: [
    ["Java SE 21 ConcurrentHashMap", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html"],
    ["Java SE 21 synchronized collection wrappers", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html#synchronizedMap(java.util.Map)"],
    ["Java SE 21 CopyOnWriteArrayList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html"],
    ["Java SE 21 concurrent package · Weak consistency and memory", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html"],
    ["Java SE 21 BlockingQueue", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/BlockingQueue.html"],
    ["Java SE 21 ArrayBlockingQueue", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ArrayBlockingQueue.html"],
    ["Java SE 21 CountDownLatch", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html"],
    ["OpenJDK 21 ConcurrentHashMap", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java"],
    ["OpenJDK 21 ArrayBlockingQueue", "https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java"],
  ],
  stages: [
    {
      title: "Make the whole update atomic",
      intro: "A thread-safe map protects individual operations. Two calls with a decision between them can still interleave. Two workers can both see a missing key, then both act. They can also both read the same counter before either writes back, losing one increment.",
      example: "Use putIfAbsent to claim one key and start the work only if your claim won. Use merge or compute to read and change one mapping atomically. Keep mapping functions short, avoid updating other mappings inside them, and handle the meaning of a null result. ConcurrentHashMap rejects null keys and values.",
      tradeoff: "An atomic per-key call cannot enforce a multi-key or cross-system invariant. An in-memory claim does not provide crash recovery or exactly-once side effects. Decide how to release failed claims and where durable deduplication belongs.",
    },
    {
      title: "Choose the right iteration contract",
      intro: "A Collections.synchronizedList or synchronizedMap wraps a backing collection. All access goes through the wrapper. For compound steps and traversal with an iterator, spliterator or stream, hold the documented lock for the whole operation. For a map's views lock the map wrapper itself.",
      example: "A listener registry that changes rarely can use CopyOnWriteArrayList. Its iterator sees the references present when it was created. It cannot remove through that iterator. A ConcurrentHashMap iterator tolerates concurrent updates but is weakly consistent. It is neither a frozen snapshot nor a live report of every update.",
      tradeoff: "Copy-on-write pays for writes and retains old arrays while snapshots are referenced. It does not freeze mutable element objects. For a consistent report, take a copy under a shared locking protocol or use a data structure with a snapshot guarantee. Concurrent aggregate size is unsuitable as a correctness gate.",
    },
    {
      title: "Hand work across a bounded queue",
      intro: "BlockingQueue offers immediate, blocking and timed operations. offer reports failure when there is no space. put waits for space and take waits for an item. Timed variants can respect a request deadline. A successfully handed-off item makes the producer's earlier actions visible to the consumer that receives it.",
      example: "A bounded ArrayBlockingQueue is FIFO for elements. Fill it with admitted jobs and choose what happens on overload. Wait with a deadline, reject with a retry policy or defer elsewhere. Work already being processed can sit outside the queue, so budget total in-flight work too.",
      tradeoff: "A bounded queue applies backpressure only if the producer reacts when it is full. Avoid size-then-offer and remainingCapacity-then-put checks as guarantees. Plan interruption and shutdown explicitly. BlockingQueue has no general close operation and adding a poison message needs a policy for all consumers.",
    },
    {
      title: "Choose boundaries for a real service",
      intro: "Use ConcurrentHashMap for independent keyed updates, a synchronized wrapper for simple shared-lock ownership, copy-on-write for read-heavy listener registries and a bounded blocking queue for a thread handoff that needs a capacity policy.",
      example: "A report service can claim a request ID atomically, admit only as many pending jobs as its workers can drain, then process asynchronously. If admission fails after the claim, define how to undo or retry it. Use durable coordination when the guarantee must survive process failure or span service instances.",
      tradeoff: "Weakly consistent scans suit estimates, snapshots suit stable traversals, and neither provides a cross-record transaction. Test invariants under a forced interleaving. Measure contention and overload separately from correctness.",
    },
  ],
  summary: [
    "Put the full invariant inside the right atomic operation or synchronization protocol.",
    "Choose iteration by consistency requirements and write frequency.",
    "Bound pending work and handle rejected admissions, deadlines and shutdown.",
    "Use explicit coordination for race tests and assert the contract rather than thread timing.",
  ],
} as const;

export const counterInputs = {
  same: { label: "Two single increments", values: [1, 1] },
  weighted: { label: "Add two and five", values: [2, 5] },
  refund: { label: "Debit three and credit four", values: [-3, 4] },
} as const;
export const counterModes = { separate: "Read, then put", atomic: "Atomic merge" } as const;
type CounterInput = keyof typeof counterInputs;
type CounterMode = keyof typeof counterModes;
export const counterChoices = ["Both updates are represented", "One contribution is lost"] as const;

export function counterExperiment(input: CounterInput, mode: CounterMode) {
  const [first, second] = counterInputs[input].values;
  const final = mode === "atomic" ? first + second : second;
  return {
    steps: mode === "atomic" ? ["Start at zero. Each worker calls merge once.", "Wait for both workers to finish. The order of the two merge calls is unspecified."]
      : ["Both workers read zero before either writes.", "A puts " + first + ". A latch releases B only after that write.", "B puts " + second + " using its stale read."],
    output: "total=" + final,
    answer: counterChoices[mode === "atomic" ? 0 : 1],
  };
}

export const queueCapacities = [1, 2] as const;
export const queueSchedules = { late: "Take A after both offers", early: "Take A between offers" } as const;
type QueueSchedule = keyof typeof queueSchedules;
export const queueChoices = ["Second job is admitted", "Second offer fails"] as const;

export function queueExperiment(capacity: number, schedule: QueueSchedule) {
  const jobs = ["A"];
  const steps = ["Producer offers A. The queue now holds A."];
  if (schedule === "early") {
    jobs.shift();
    steps.push("Consumer takes A before the producer’s second offer.");
  }
  const admitted = jobs.length < capacity;
  if (admitted) jobs.push("B");
  steps.push(admitted ? "Producer offers B. There is room, so B is admitted."
    : "Producer offers B. The queue is full and offer returns false.");
  if (schedule === "late") {
    jobs.shift();
    steps.push("Consumer now takes A.");
  }
  return {
    steps, answer: queueChoices[admitted ? 0 : 1],
    output: "offer B=" + admitted + "\ntake=A\npending=" + (jobs[0] ?? "empty"),
  };
}

function counterProgram(className: string, calls: string[]) {
  return `import java.util.concurrent.*;
class ${className} {
    static void waitFor(CountDownLatch latch) throws InterruptedException {
        if (!latch.await(5, TimeUnit.SECONDS)) throw new AssertionError("Missing coordination signal");
    }
    static void run(int first, int second, boolean atomic) throws Exception {
        var totals = new ConcurrentHashMap<String, Integer>();
        totals.put("batch", 0);
        var bothReady = new CountDownLatch(2);
        var firstWrote = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> {
                int before = totals.get("batch");
                bothReady.countDown();
                waitFor(bothReady);
                if (atomic) totals.merge("batch", first, Integer::sum);
                else totals.put("batch", before + first);
                firstWrote.countDown();
                return null;
            });
            var b = pool.submit(() -> {
                int before = totals.get("batch");
                bothReady.countDown();
                waitFor(bothReady);
                if (atomic) totals.merge("batch", second, Integer::sum);
                else {
                    waitFor(firstWrote);
                    totals.put("batch", before + second);
                }
                return null;
            });
            a.get(5, TimeUnit.SECONDS);
            b.get(5, TimeUnit.SECONDS);
        }
        System.out.println("total=" + totals.get("batch"));
    }
    public static void main(String[] args) throws Exception {
        ${calls.join("\n        ")}
    }
}
`;
}

function queueProgram(className: string, calls: string[]) {
  return `import java.util.concurrent.*;
class ${className} {
    static void waitFor(CountDownLatch latch) throws InterruptedException {
        if (!latch.await(5, TimeUnit.SECONDS)) throw new AssertionError("Missing coordination signal");
    }
    static void run(int capacity, boolean early) throws Exception {
        var jobs = new ArrayBlockingQueue<String>(capacity);
        var aOffered = new CountDownLatch(1);
        var bOffered = new CountDownLatch(1);
        var aTaken = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var producer = pool.submit(() -> {
                if (!jobs.offer("A")) throw new AssertionError();
                aOffered.countDown();
                if (early) waitFor(aTaken);
                boolean accepted = jobs.offer("B");
                bOffered.countDown();
                return accepted;
            });
            var consumer = pool.submit(() -> {
                waitFor(early ? aOffered : bOffered);
                String taken = jobs.take();
                aTaken.countDown();
                return taken;
            });
            System.out.println("offer B=" + producer.get(5, TimeUnit.SECONDS));
            System.out.println("take=" + consumer.get(5, TimeUnit.SECONDS));
            System.out.println("pending=" + (jobs.isEmpty() ? "empty" : jobs.peek()));
        }
    }
    public static void main(String[] args) throws Exception {
        ${calls.join("\n        ")}
    }
}
`;
}

function counterCase(input: CounterInput, mode: CounterMode) {
  const args = [...counterInputs[input].values, mode === "atomic"].join(", ");
  return { call: "run(" + args + ");", output: counterExperiment(input, mode).output };
}
function queueCase(capacity: number, schedule: QueueSchedule) {
  return { call: "run(" + capacity + ", " + (schedule === "early") + ");", output: queueExperiment(capacity, schedule).output };
}
const counterCases = (Object.keys(counterInputs) as CounterInput[]).flatMap((input) =>
  (Object.keys(counterModes) as CounterMode[]).map((mode) => counterCase(input, mode)));
const queueCases = queueCapacities.flatMap((capacity) =>
  (Object.keys(queueSchedules) as QueueSchedule[]).map((schedule) => queueCase(capacity, schedule)));
export const handoffConfigurationCount = counterCases.length + queueCases.length;
export const handoffMatrixExamples = [
  { className: "VerifyCounterSchedules", source: counterProgram("VerifyCounterSchedules", counterCases.map(({ call }) => call)),
    output: counterCases.map(({ output }) => output).join("\n") },
  { className: "VerifyQueueSchedules", source: queueProgram("VerifyQueueSchedules", queueCases.map(({ call }) => call)),
    output: queueCases.map(({ output }) => output).join("\n") },
];
const variants = [queueCase(1, "late"), queueCase(1, "early"), queueCase(2, "late")].map(({ call, output }, seed) => {
  const className = "HandoffVariant" + seed;
  return { className, source: queueProgram(className, [call]), output };
});

const snapshotSource = `import java.util.*;
import java.util.concurrent.*;
class IterationContracts {
    public static void main(String[] args) {
        var listeners = new CopyOnWriteArrayList<>(List.of("audit", "metrics"));
        var snapshot = listeners.iterator();
        listeners.add("alerts");
        var copied = new ArrayList<String>();
        snapshot.forEachRemaining(copied::add);
        System.out.println(copied);

        var wrapped = Collections.synchronizedMap(new TreeMap<>(Map.of("audit", 1)));
        synchronized (wrapped) {
            System.out.println(List.copyOf(wrapped.keySet()));
        }

        var live = new ConcurrentHashMap<>(Map.of("stable", 1));
        var weak = live.keySet().iterator();
        live.put("late", 2);
        var observed = new ArrayList<String>();
        weak.forEachRemaining(observed::add);
        if (!observed.contains("stable")) throw new AssertionError("Stable entry missing");
        System.out.println("stable entry observed");
    }
}
`;
const blockingSource = `import java.util.concurrent.*;
class BlockingHandoff {
    static final class Job { String value; }
    public static void main(String[] args) throws Exception {
        var queue = new ArrayBlockingQueue<Job>(1);
        var initial = new Job();
        initial.value = "first";
        queue.put(initial);
        try (var pool = Executors.newFixedThreadPool(1)) {
            var started = new CountDownLatch(1);
            var result = pool.submit(() -> {
                var next = new Job();
                next.value = "published";
                started.countDown();
                queue.put(next);
                return null;
            });
            if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("Producer did not start");
            System.out.println(queue.take().value);
            var next = queue.poll(5, TimeUnit.SECONDS);
            if (next == null) throw new AssertionError("Handoff did not finish");
            System.out.println(next.value);
            result.get(5, TimeUnit.SECONDS);
        }
    }
}
`;
const claimsSource = `import java.util.concurrent.*;
class AtomicClaims {
    public static void main(String[] args) throws Exception {
        var claims = new ConcurrentHashMap<String, String>();
        var gate = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            Callable<Boolean> claim = () -> {
                gate.await(5, TimeUnit.SECONDS);
                return claims.putIfAbsent("job", "working") == null;
            };
            var one = pool.submit(claim);
            var two = pool.submit(claim);
            int winners = (one.get(5, TimeUnit.SECONDS) ? 1 : 0) + (two.get(5, TimeUnit.SECONDS) ? 1 : 0);
            System.out.println(winners + "/" + claims.get("job"));
        }
    }
}
`;
const snapshotOutput = "[audit, metrics]\n[audit]\nstable entry observed";
export const concurrentExamples = [...variants,
  { className: "IterationContracts", source: snapshotSource, output: snapshotOutput },
  { className: "BlockingHandoff", source: blockingSource, output: "first\npublished" },
  { className: "AtomicClaims", source: claimsSource, output: "1/working" },
];

export const concurrentExerciseIds = ["atomic-claim", "handoff-variant", "wrapper-lock", "snapshot-output", "overload-scenario", "weak-scan", "handoff-interview", "handoff-rubric"] as const;
export function concurrentExercise(id: typeof concurrentExerciseIds[number], seed: number): Exercise | undefined {
  if (!Number.isInteger(seed) || seed < 0 || seed > (id === "handoff-variant" ? 2 : 0)) return;
  switch (id) {
    case "atomic-claim": return {
      title: "Debug · Stop duplicate claims", mode: "choice",
      prompt: "Two workers run containsKey followed by put and then both dispatch the same job. How can they claim one ID atomically in this process?",
      options: ["Run the same calls in reverse order", "Dispatch only after a successful putIfAbsent claim", "Use size to check whether there is space"],
      expected: "Dispatch only after a successful putIfAbsent claim", explanation: "Only one worker can install the absent mapping. Failure handling and durable deduplication remain separate.",
      recallPrompt: "Why is containsKey followed by put unsafe?", recallAnswer: "Another worker can act between the calls. Use one atomic per-key operation for the claim.",
    };
    case "handoff-variant": return {
      title: "Seeded prediction · Bounded handoff", mode: "output",
      prompt: "Trace the latch ordering. Predict the three printed lines for the second offer, the item taken and the remaining job.",
      source: variants[seed].source, expected: variants[seed].output, explanation: "Capacity and the forced order of the offers and take determine admission. The test does not rely on which worker starts first.",
      recallPrompt: "What must a producer do when offer on a bounded queue returns false?", recallAnswer: "Handle overload explicitly, for example reject, retry within a deadline, or defer under a defined policy.",
    };
    case "wrapper-lock": return {
      title: "Debug · Lock the wrapper's traversal", mode: "choice",
      prompt: "A synchronizedMap has another writer. A reader traverses keySet. Where must the reader hold the lock?",
      options: ["On the returned synchronized map for the entire traversal", "On the keySet object for next() only", "Only on the original unwrapped map"],
      expected: "On the returned synchronized map for the entire traversal", explanation: "The wrapper lock coordinates the view traversal with wrapper operations.",
      recallPrompt: "What lock protects iteration over a synchronizedMap view?", recallAnswer: "Hold the map wrapper's lock for the whole traversal and use that wrapper for all map access.",
    };
    case "snapshot-output": return {
      title: "Predict · Stable snapshot and weak traversal", mode: "output",
      prompt: "Predict what the program prints. Inspect the assertion for the stable map key. The program makes no assertion about the late key.",
      source: snapshotSource, expected: snapshotOutput, explanation: "The first iterator sees its original snapshot. The synchronized wrapper is traversed under its lock. The concurrent map keeps the stable key throughout.",
      recallPrompt: "How does weak consistency differ from a snapshot?", recallAnswer: "The traversal can observe some concurrent changes. A snapshot iterator preserves the sequence of references from its creation.",
    };
    case "overload-scenario": return {
      title: "Scenario · A bounded queue fills up", mode: "choice",
      prompt: "An HTTP request must respond by its deadline. The queue regularly fills. What admission policy can honor that deadline?",
      options: ["Use a short timed offer and return a defined overload response on failure", "Always block indefinitely in put", "Check remainingCapacity then assume put cannot block"],
      expected: "Use a short timed offer and return a defined overload response on failure", explanation: "The queue reports the real admission decision. A capacity check is only an observation.",
      recallPrompt: "A bounded queue is full. How do offer and put differ?", recallAnswer: "An immediate offer returns false. put waits for space and is interruptible. Timed offer gives a deadline-aware option.",
    };
    case "weak-scan": return {
      title: "Concept · What may you assert?", mode: "choice",
      prompt: "A ConcurrentHashMap is updated after you create an iterator. Which statement follows the contract?",
      options: ["The iterator always includes every new key", "Traversal tolerates updates but may or may not reflect them", "Traversal returns a fixed snapshot of all values"],
      expected: "Traversal tolerates updates but may or may not reflect them", explanation: "Weak consistency allows traversal with updates without promising one fixed view.",
      recallPrompt: "Why is a concurrent map size check a poor admission rule?", recallAnswer: "Writers can change the aggregate before you act on it. Use an atomic claim or a bounded queue's actual admission result.",
    };
    case "handoff-interview": return {
      title: "Interview · Admit and hand off jobs", mode: "response",
      prompt: "Design a bursty job endpoint with per-ID deduplication and four workers. Follow-up 1. What happens when the buffer fills? Follow-up 2. Which invariant crosses the map and queue boundary? Follow-up 3. How would you preserve it if a worker crashes or a second process starts?",
      explanation: "Separate admission, claim ownership, interruption and durable recovery. Explain how a controlled interleaving tests one failure path.",
      recallPrompt: "What happens if a claim succeeds but enqueue fails?", recallAnswer: "Define a recoverable claim state or a safe release after failure. Independent thread-safe calls do not make this protocol atomic.",
    };
    case "handoff-rubric": return {
      title: "Self-assess · Review a handoff design", mode: "rubric", prompt: "Check what your handoff explanation established.",
      followUps: ["Named the atomic scope and cross-record invariant.", "Specified capacity, overload, interruption and shutdown.", "Used explicit coordination and avoided assertions about scheduling."],
      options: ["Explained the full handoff", "Explained the main mechanisms", "Need another attempt"],
      explanation: "Record your own assessment. Correctness evidence should name the invariant and how the test can falsify it.",
      recallPrompt: "How do you test a lost update without sleeps?", recallAnswer: "Coordinate both reads before writes and force the write order with synchronization. Compare the result with an atomic implementation.",
    };
  }
}
