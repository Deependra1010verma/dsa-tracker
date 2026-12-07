import { coreLessonCatalog } from "./coreCatalog.js";
import { javaConcurrentCollectionsRef } from "./identity.js";
import { runExample, type StandardLesson } from "./standardLesson.js";

function runningCancellation(className: string, interrupt: boolean) {
  return runExample(className, `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
class ${className} {
    public static void main(String[] args) throws Exception {
        var entered = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var exited = new CountDownLatch(1);
        var interrupted = new AtomicBoolean();
        var work = new FutureTask<Integer>(() -> {
            entered.countDown();
            try {
                release.await();
                return 7;
            } catch (InterruptedException stop) {
                interrupted.set(true);
                throw stop;
            } finally {
                exited.countDown();
            }
        });
        try (var executor = Executors.newSingleThreadExecutor()) {
            executor.execute(work);
            try {
                if (!entered.await(5, TimeUnit.SECONDS)) throw new AssertionError("worker did not enter");
                if (!work.cancel(${interrupt})) throw new AssertionError("cancel failed");
                if (${interrupt}) {
                    if (!exited.await(5, TimeUnit.SECONDS) || !interrupted.get())
                        throw new AssertionError("worker did not acknowledge interrupt");
                    System.out.println("interrupted and exited");
                } else if (exited.getCount() == 1) {
                    System.out.println("worker still waiting");
                } else {
                    throw new AssertionError("worker left before release");
                }
                try {
                    work.get();
                    throw new AssertionError("cancelled future returned");
                } catch (CancellationException expected) {
                    System.out.println("future cancelled");
                }
            } finally {
                release.countDown();
            }
        }
    }
}`, interrupt ? "interrupted and exited\nfuture cancelled" : "worker still waiting\nfuture cancelled");
}

const fixtures = {
  lifecycle: runExample("SubmitAndClose", `import java.util.concurrent.*;
class SubmitAndClose {
    public static void main(String[] args) throws Exception {
        try (var executor = Executors.newSingleThreadExecutor()) {
            var report = new StringBuilder();
            Runnable addLabel = () -> report.append("rows=");
            executor.submit(addLabel).get(5, TimeUnit.SECONDS);
            Callable<Integer> count = () -> 4;
            var pending = executor.submit(count);
            executor.shutdown();
            report.append(pending.get(5, TimeUnit.SECONDS));
            System.out.println(report);
            try {
                executor.execute(() -> {});
                throw new AssertionError("accepted after shutdown");
            } catch (RejectedExecutionException expected) {
                System.out.println("closed to submissions");
            }
        }
    }
}`, "rows=4\nclosed to submissions"),
  finished: runExample("CancelAfterResult", `import java.util.concurrent.*;
class CancelAfterResult {
    public static void main(String[] args) throws Exception {
        var task = new FutureTask<>(() -> 7);
        try (var executor = Executors.newSingleThreadExecutor()) {
            executor.execute(task);
            System.out.println(task.get(5, TimeUnit.SECONDS));
            System.out.println(task.cancel(true));
        }
    }
}`, "7\nfalse"),
  timeout: runExample("TimedGet", `import java.util.concurrent.*;
class TimedGet {
    public static void main(String[] args) throws Exception {
        var release = new CountDownLatch(1);
        try (var executor = Executors.newSingleThreadExecutor()) {
            var task = executor.submit(() -> {
                release.await();
                return 7;
            });
            try {
                task.get(0, TimeUnit.NANOSECONDS);
                throw new AssertionError("finished before release");
            } catch (TimeoutException expected) {
                System.out.println("timed out");
            } finally {
                release.countDown();
            }
            System.out.println(task.get(5, TimeUnit.SECONDS));
        }
    }
}`, "timed out\n7"),
  noInterrupt: runningCancellation("CancelWithoutInterrupt", false),
  interrupt: runningCancellation("CancelWithInterrupt", true),
  composition: runExample("ComposeReport", `import java.util.concurrent.*;
class ComposeReport {
    public static void main(String[] args) throws Exception {
        try (var io = Executors.newSingleThreadExecutor()) {
            var report = CompletableFuture.completedFuture(" orders ")
                .thenApply(String::strip)
                .thenCompose(key -> CompletableFuture.supplyAsync(() -> key + "=4", io));
            System.out.println(report.get(5, TimeUnit.SECONDS));

            var failed = CompletableFuture.<String>failedFuture(
                new IllegalArgumentException("missing account"));
            try {
                failed.join();
                throw new AssertionError("expected a failure");
            } catch (CompletionException wrapped) {
                System.out.println(wrapped.getCause().getMessage());
            }
            var recovered = failed.exceptionally(error -> "unavailable");
            System.out.println(recovered.join());
        }
    }
}`, "orders=4\nmissing account\nunavailable"),
  virtual: runExample("VirtualTask", `import java.util.concurrent.*;
class VirtualTask {
    public static void main(String[] args) throws Exception {
        try (var tasks = Executors.newVirtualThreadPerTaskExecutor()) {
            System.out.println(tasks.submit(() -> Thread.currentThread().isVirtual())
                .get(5, TimeUnit.SECONDS));
        }
    }
}`, "true"),
};

export const coreExecutors = {
  ref: coreLessonCatalog.executors.ref,
  heading: "Follow a task from submission to cleanup.",
  description: "Predict executor lifecycle, cooperatively cancel running work and compose asynchronous results.",
  prerequisiteRefs: [coreLessonCatalog.visibility.ref, coreLessonCatalog.exceptions.ref, coreLessonCatalog.lambdas.ref],
  relatedRefs: [javaConcurrentCollectionsRef],
  content: {
    id: "java-executors-and-cancellation", version: 1, title: coreLessonCatalog.executors.title, javaRelease: 21, license: "MIT",
    prerequisites: "Know lambdas, exception propagation, resource ownership and basic synchronization.",
    objectives: ["Separate task submission, outcome and executor termination.", "Explain cooperative cancellation and timeouts.", "Compose asynchronous work and choose execution policy by workload."],
    sources: [
      ["Java 21 Executor", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executor.html"],
      ["Java 21 ExecutorService", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html"],
      ["Java 21 Future", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html"],
      ["Java 21 FutureTask", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/FutureTask.html"],
      ["Java 21 CompletableFuture", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html"],
      ["Java 21 virtual threads", "https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html"],
      ["OpenJDK 21 FutureTask implementation", "https://github.com/openjdk/jdk/blob/jdk-21-ga/src/java.base/share/classes/java/util/concurrent/FutureTask.java"],
    ],
    stages: [
      {
        title: "Submit work and observe an outcome",
        intro: "An Executor decides how to run a Runnable. The interface also allows execution on the calling thread. ExecutorService adds lifecycle control and submit, which returns a Future. Runnable has no return value. Callable can return a value or throw a checked exception.",
        example: "A report worker can return a row count. Reading its Future with get waits if needed, returns the result on success and reports task failure through ExecutionException. Check the cause to diagnose the original failure.",
        tradeoff: "A thread pool can reuse workers and bound simultaneous work. Queue capacity and admission are separate decisions. A task that waits for a second task in the same saturated pool can block progress.",
        diagram: [["Submitter", "Runnable or Callable → executor"], ["Executor", "Accept or reject → schedule work"], ["Observer", "Future → value, exception or cancellation"]],
        experiment: {
          title: "Task lifecycle trace", prompt: "Predict what happens after the caller changes how it waits or closes submissions.",
          assumptions: "The timeout case holds the task behind a latch while get waits for zero time. The shutdown case uses a Java 21 single-thread executor.",
          cases: [
            { label: "Wait with an expired budget", fixture: "timeout", choices: ["timed out\n7", "The first get cancels the task"], answer: "timed out\n7", steps: [["First get", "No result is possible while the gate is closed"], ["Release", "The task can return 7"], ["Second get", "The same Future supplies the value"]] },
            { label: "Shut down with accepted work", fixture: "lifecycle", choices: ["rows=4\nclosed to submissions", "Accepted work is discarded"], answer: "rows=4\nclosed to submissions", steps: [["Submit", "The Callable is accepted"], ["Shutdown", "Stop taking submissions"], ["Observe", "Read the result and see the next task rejected"]] },
          ],
        },
      },
      {
        title: "Separate cancellation from worker termination",
        intro: "Future.cancel attempts to cancel work. An argument of true permits an interrupt attempt when running, if the implementation knows the worker. The future may become cancelled before the worker exits. Interruption is a cooperative signal.",
        example: "A blocked operation that throws InterruptedException can release resources in finally and propagate the signal. When propagation is unavailable and the caller needs to observe interruption, restore the interrupt flag. CPU loops can check interruption at meaningful boundaries.",
        tradeoff: "Cancellation does not undo writes the task already made. For external work, use ownership, deadlines and idempotent operations. These traces hold a particular FutureTask behind a latch and assert only the stated observations.",
        experiment: {
          title: "Cancellation trace", prompt: "Predict the observed state of the FutureTask and worker.",
          assumptions: "For the running cases the worker has entered, and a separate gate keeps it waiting. The interrupt case observes exit through a latch.",
          cases: [
            { label: "Cancel without interruption", fixture: "noInterrupt", choices: ["worker still waiting\nfuture cancelled", "Worker exits as soon as the future is cancelled"], answer: "worker still waiting\nfuture cancelled", steps: [["Worker", "The release gate stays closed"], ["Future", "Cancellation succeeds and get throws"], ["Cleanup", "Release the gate so the worker can finish"]] },
            { label: "Request interruption", fixture: "interrupt", choices: ["interrupted and exited\nfuture cancelled", "Future cancelled and the interruptible wait ignores it"], answer: "interrupted and exited\nfuture cancelled", steps: [["Request", "Call cancel(true) on the running FutureTask"], ["Worker", "The latch wait throws InterruptedException"], ["Observe", "The exit latch confirms cleanup separately"]] },
            { label: "Cancel after delivery", fixture: "finished", choices: ["7\nfalse", "Cancellation retracts the result"], answer: "7\nfalse", steps: [["Delivery", "get returns 7"], ["Attempt", "cancel(true) runs after completion"], ["Result", "The existing result remains available"]] },
          ],
        },
      },
      {
        title: "Compose results and carry failures",
        intro: "Use thenApply for a synchronous transformation and thenCompose when the next function returns another stage. Use thenCombine to combine two stage results. A failed prerequisite usually prevents a success-only continuation from running.",
        example: "Normalize an account key, then fetch its record using an explicitly chosen executor. Use a recovery stage when an alternate value is meaningful. join throws CompletionException for a typical failed computation and exposes the underlying cause.",
        tradeoff: "Non-async stages can run on a thread involved in completion. Async stages without an explicit executor normally use the common pool. CompletableFuture cancellation changes completion state and does not use interrupts to control processing. Design a separate cancellation path if the underlying operation needs one.",
      },
      {
        title: "Own the executor and choose the workload",
        intro: "The owner decides when to stop accepting work. shutdown lets accepted work run. shutdownNow attempts to stop running work and returns queued work that did not start. ExecutorService.close in Java 21 waits for termination. A component borrowing an executor should leave that lifecycle to its owner.",
        example: "A Java 21 virtual-thread-per-task executor starts a virtual thread for each task. It can suit many independently waiting requests. Keep a separate limit around scarce dependencies such as database connections.",
        tradeoff: "Virtual threads do not make CPU-bound work execute faster. CPU work still competes for available processors. Choose queue and concurrency limits using workload measurements and check shutdown handling for work that cannot be cancelled promptly.",
      },
    ],
    summary: ["Submission, future completion and worker termination are distinct.", "Use an explicit cancellation and cleanup protocol.", "Flatten asynchronous dependencies with thenCompose.", "Choose executor ownership and resource limits according to the workload."],
  },
  fixtures,
  exercises: [
    { id: "cancellation-variant", variants: [
      { title: "Seeded prediction · Cancel without interruption", mode: "output", fixture: "noInterrupt", prompt: "Predict both lines before the worker is released.", recallPrompt: "Can the future be cancelled while its worker is still running?", recallAnswer: "Yes. A cancelled future and the exit of an executing task are distinct." },
      { title: "Seeded prediction · Cancel with interruption", mode: "output", fixture: "interrupt", prompt: "Predict both lines after the interruptible wait and cleanup.", recallPrompt: "What confirms that the worker reached cleanup?", recallAnswer: "The worker counts down the exit latch in finally." },
      { title: "Seeded prediction · Cancel after completion", mode: "output", fixture: "finished", prompt: "Predict the result and the return value of cancel.", recallPrompt: "What does cancel return after successful completion?", recallAnswer: "False, because the completed task can no longer be cancelled." },
    ] },
    { id: "timeout-is-observation", variants: [{
      title: "Predict · Time out without cancelling", mode: "output", fixture: "timeout", prompt: "Predict what the two observers see.",
      recallPrompt: "Does a timed get cancel its Future?", recallAnswer: "No. It ends that wait with TimeoutException and leaves cancellation to the caller.",
    }] },
    { id: "composed-report", variants: [{
      title: "Predict · Compose and recover", mode: "output", fixture: "composition", prompt: "Predict the composed report, failure message and recovered value in order.",
      recallPrompt: "Why use thenCompose for a fetch that returns a stage?", recallAnswer: "It keeps the result as one completion stage rather than nesting the stage returned by the fetch.",
    }] },
    { id: "virtual-task", variants: [{
      title: "Predict · Inspect a virtual thread", mode: "output", fixture: "virtual", prompt: "What does isVirtual return from inside this executor task?",
      recallPrompt: "What scarce resource can still need a limit?", recallAnswer: "An external resource such as connections, even when the executor can start many waiting virtual threads.",
    }] },
    { id: "borrowed-pool", variants: [{
      title: "Debug · One request closes a shared pool", mode: "choice", prompt: "A request handler borrows an executor used by other requests. Which component should shut it down?",
      options: ["The service that owns the shared executor", "The first request handler that finishes", "Every worker after returning its result"],
      expected: "The service that owns the shared executor", explanation: "A request owns its own work and deadline. The service owns the executor lifecycle.",
      recallPrompt: "How does orderly shutdown differ from immediate shutdown?", recallAnswer: "Orderly shutdown lets already accepted work execute. Immediate shutdown attempts to stop active work and drains waiting work.",
    }] },
    { id: "cancellation-interview", variants: [{
      title: "Interview · Design a report timeout", mode: "response", prompt: "A report composes a blocking fetch and CPU-heavy formatting. Design the timeout, execution policy and cleanup.",
      followUps: ["How will the caller distinguish timeout and failure?", "How can the fetch acknowledge cancellation?", "How will you bound load and prevent repeat side effects?"],
      recallPrompt: "What should a cancellation protocol confirm separately?", recallAnswer: "Future state, actual worker exit, and the handling of any side effects already performed.",
    }] },
    { id: "executor-rubric", variants: [{
      title: "Self-assess · Review your execution policy", mode: "rubric", prompt: "Rate whether your solution explained ownership, exceptions and limits.",
      options: ["Explained policies and cleanup", "Explained only successful execution", "Need another attempt"],
      followUps: ["Named the executor owner.", "Explained interruption and cleanup.", "Justified the execution policy and bounded a scarce resource."],
      recallPrompt: "Why choose virtual threads for waiting tasks rather than promising faster computation?", recallAnswer: "They help support concurrent waiting, but CPU capacity still limits computational throughput.",
    }] },
  ],
} satisfies StandardLesson;
