package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.lang.management.ManagementFactory;
import java.util.Arrays;
import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantLock;
import org.junit.jupiter.api.*;

@Timeout(15)
class ProductionInvestigationTest {
    @Test void sharedLimit() throws Exception {
        var gate = new CyclicBarrier(2);
        var available = new java.util.concurrent.atomic.AtomicInteger(1);
        try(var pool = Executors.newFixedThreadPool(2)) {
            Callable<Boolean> reserve = () -> {
                boolean yes = available.get() > 0;
                gate.await(3, TimeUnit.SECONDS);
                if (yes) available.decrementAndGet();
                return yes;
            };
            var one = pool.submit(reserve);
            var two = pool.submit(reserve);
            assertTrue(one.get() && two.get());
            assertEquals(-1, available.get());
            available.set(1);
            assertTrue(available.compareAndSet(1, 0));
            assertFalse(available.compareAndSet(1, 0));
        }
    }

    @Test void cycleCanBeObservedAndReleased() throws Exception {
        var locks = new ReentrantLock[]{new ReentrantLock(),new ReentrantLock()};
        var gate = new CyclicBarrier(2);
        var bean = ManagementFactory.getThreadMXBean();
        var workers = new Thread[2];
        for (int n=0;n<2;n++) {
            final int i=n;
            workers[i]=new Thread(()->{
                locks[i].lock();
                try {
                    gate.await(3,TimeUnit.SECONDS);
                    locks[1-i].lockInterruptibly();
                    locks[1-i].unlock();
                } catch (InterruptedException expected) {
                    Thread.currentThread().interrupt();
                } catch(Exception ex){throw new AssertionError(ex);}
                finally {locks[i].unlock();}
            });
            workers[i].start();
        }
        try {
            long limit=System.nanoTime()+TimeUnit.SECONDS.toNanos(4);
            long[] cycle;
            do {
                Thread.sleep(10);
                cycle=bean.findDeadlockedThreads();
            } while(cycle==null && System.nanoTime()<limit);
            assertNotNull(cycle);
            for(int i=0;i<2;i++){
                long id=workers[i].threadId();
                assertTrue(Arrays.stream(cycle).anyMatch(t->t==id));
                assertEquals(workers[1-i].threadId(),bean.getThreadInfo(id).getLockOwnerId());
            }
        } finally {
            for(var t:workers)t.interrupt();
            for(var t:workers)t.join(1000);
        }
    }

    @Test void queuedChildren() throws Exception {
        var pool = (ThreadPoolExecutor) Executors.newFixedThreadPool(2);
        var start = new CountDownLatch(2);
        var queued = new CountDownLatch(2);
        try {
            for(int i=0;i<2;i++)pool.submit(()->{
                start.countDown();
                assertTrue(start.await(3,TimeUnit.SECONDS));
                var child=pool.submit(()->1);
                queued.countDown();
                return child.get();
            });
            assertTrue(queued.await(4,TimeUnit.SECONDS));
            assertEquals(2,pool.getQueue().size());
            assertEquals(2,pool.getActiveCount());
        } finally {
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(3,TimeUnit.SECONDS));
        }
    }

    @Test void retainedPayloads() {
        var completed=new java.util.HashMap<Integer,byte[]>();
        for(int i=0;i<48;i++)completed.put(i,new byte[1024]);
        assertEquals(49152,completed.values().stream().mapToInt(a->a.length).sum());
        completed.clear();
        assertTrue(completed.isEmpty());
    }
}
