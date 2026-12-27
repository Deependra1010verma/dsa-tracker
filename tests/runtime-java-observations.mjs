import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {JavaContainer} from "../dist/api/execution/sandbox.js";

const sandbox=new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
const source=`import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.ReentrantLock;

public class Main {
  static final class Counter { int value; }
  public static void main(String[] args) {
    try { verify(); } catch (Exception e) { throw new IllegalStateException(e); }
  }
  static void verify() throws Exception {
    var plain = new Counter();
    var reads = new CyclicBarrier(2);
    var atomic = new AtomicInteger();
    try (var pool = Executors.newFixedThreadPool(2)) {
      Callable<Boolean> split = () -> {
        int old = plain.value;
        reads.await(1,TimeUnit.SECONDS);
        plain.value = old + 1;
        return true;
      };
      var a = pool.submit(split);
      var b = pool.submit(split);
      a.get(1,TimeUnit.SECONDS);
      b.get(1,TimeUnit.SECONDS);
      var first = pool.submit(atomic::incrementAndGet);
      var second = pool.submit(atomic::incrementAndGet);
      first.get(1,TimeUnit.SECONDS);
      second.get(1,TimeUnit.SECONDS);
    }
    System.out.println("forced split " + plain.value + "; atomic " + atomic.get());

    var left = new ReentrantLock();
    var right = new ReentrantLock();
    var owners = new CyclicBarrier(2);
    var bothRequested = new CountDownLatch(2);
    var pool = Executors.newFixedThreadPool(2);
    try {
      var a = pool.submit(() -> acquire(left,right,owners,bothRequested));
      var b = pool.submit(() -> acquire(right,left,owners,bothRequested));
      if (!bothRequested.await(1,TimeUnit.SECONDS)) throw new AssertionError("second acquisitions not attempted");
      // Each worker owns the first lock until it obtains the other or is interrupted.
      // Observable ownership/queue state is polled with an explicit bound.
      long limit = System.nanoTime() + TimeUnit.SECONDS.toNanos(1);
      while (!(left.hasQueuedThreads() && right.hasQueuedThreads()) && System.nanoTime() < limit)
        Thread.yield();
      boolean cycle = left.hasQueuedThreads() && right.hasQueuedThreads();
      a.cancel(true);
      b.cancel(true);
      pool.shutdownNow();
      System.out.println("cycle " + cycle + "; cleaned " +
        (pool.awaitTermination(1,TimeUnit.SECONDS) && !left.isLocked() && !right.isLocked()));
    } finally {
      pool.shutdownNow();
    }
  }

  static boolean acquire(ReentrantLock first, ReentrantLock second, CyclicBarrier owners,
      CountDownLatch requested) throws Exception {
    first.lockInterruptibly();
    try {
      owners.await(1,TimeUnit.SECONDS);
      requested.countDown();
      second.lockInterruptibly();
      try { return true; }
      finally { second.unlock(); }
    } finally { first.unlock(); }
  }
}`;
const result=await sandbox.execute({
  id:"foundation-start",runtime:"java21",mode:"custom",edition:1,op:randomUUID(),
  source:{files:{"Main.java":source},input:""},
},new AbortController().signal);
assert.equal(result.status,"ran",JSON.stringify(result));
assert.equal(result.stdout.trimEnd(),"forced split 1; atomic 2\ncycle true; cleaned true");
console.log(result.stdout.trimEnd());
