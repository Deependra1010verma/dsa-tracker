// Author-only interleaving fixture. Run locally with Java 21 source-file mode.
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.IntSupplier;

class DecisionCheck {
    static volatile int count = 7;
    static final AtomicInteger value = new AtomicInteger(7);
    static final CyclicBarrier read = new CyclicBarrier(2);
    static void pause() {
        try { read.await(5, TimeUnit.SECONDS); }
        catch (Exception e) { throw new AssertionError(e); }
    }
    static synchronized int next() { return ++count; }

    static void check(IntSupplier increment, int expectedHigh) throws Exception {
        count = 7;
        value.set(7);
        try (var pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> a = pool.submit(increment::getAsInt);
            Future<Integer> b = pool.submit(increment::getAsInt);
            int x = a.get(), y = b.get();
            if (Math.min(x,y) != 8 || Math.max(x,y) != expectedHigh)
                throw new AssertionError(x + " " + y);
            System.out.println(x + " " + y);
        }
    }
    public static void main(String[] args) throws Exception {
        // Expand the volatile increment to force the intervening read.
        check(() -> { int n = count; pause(); count = n+1; return n+1; }, 8);
        check(() -> { int n = value.get(); pause(); value.set(n+1); return n+1; }, 8);
        check(value::incrementAndGet, 9);
        check(DecisionCheck::next, 9);
    }
}
