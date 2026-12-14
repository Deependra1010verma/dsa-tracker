import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

// Fixed Java 21 checks only. Never accept learner source or depend on racing for a particular outcome.
class JavaPilot {
  static void check(boolean condition) {
    if (!condition) throw new AssertionError();
  }
  static void edit(List<String> p) {
    p.add("lime");
    p = new ArrayList<>();
    p.add("ice");
  }
  static class Item { int qty = 1; }
  record Line(int qty) {}
  record Receipt(List<Line> lines) {}
  record Bill(List<Item> items) {
    Bill { items = List.copyOf(items); }
  }
  static void snapshots() {
    var cart = new ArrayList<>(List.of("tea"));
    edit(cart);
    check(cart.equals(List.of("tea","lime")));
    var next = new ArrayList<>(cart);
    next.clear();
    check(cart.size()==2);
    var basket = new ArrayList<>(List.of(new Item()));
    var view = Collections.unmodifiableList(basket);
    var bill = new Bill(basket);
    var frozen = new Receipt(basket.stream().map(i -> new Line(i.qty)).toList());
    basket.get(0).qty=2;
    basket.clear();
    check(view.isEmpty() && bill.items().get(0).qty==2 && frozen.lines().get(0).qty()==1);
    try { bill.items().clear(); throw new AssertionError(); }
    catch (UnsupportedOperationException expected) {}
  }
  static int data;
  static volatile boolean ready;
  static volatile int count;
  static final Object gate = new Object();
  static void await(CountDownLatch latch) {
    try { check(latch.await(5,TimeUnit.SECONDS)); }
    catch(InterruptedException e) { throw new AssertionError(e); }
  }
  static void run(Runnable a, Runnable b) throws Exception {
    try (var pool = Executors.newFixedThreadPool(2)) {
      var left = pool.submit(a);
      var right = pool.submit(b);
      left.get(8,TimeUnit.SECONDS);
      right.get(8,TimeUnit.SECONDS);
    }
  }
  static void publish() throws Exception {
    run(() -> {data=42; ready=true;}, () -> {
      long start = System.nanoTime();
      while (!ready) {
        if (System.nanoTime()-start>5_000_000_000L) throw new AssertionError("fixture timeout");
        Thread.onSpinWait();
      }
      check(data==42);
    });
    data=0;
    boolean[] sent = {false};
    run(() -> { synchronized(gate) {data=42;sent[0]=true;gate.notifyAll();} },
        () -> { synchronized(gate) {
          long start=System.nanoTime();
          while(!sent[0]) {
            if(System.nanoTime()-start>5_000_000_000L) throw new AssertionError("fixture timeout");
            try {gate.wait(100);} catch (InterruptedException e) {throw new AssertionError(e);}
          }
          check(data==42);
        } });
  }
  static void updates() throws Exception {
    var bothRead = new CountDownLatch(2);
    var written = new CountDownLatch(1);
    run(() -> {int a=count; bothRead.countDown();await(bothRead);count=a+1;written.countDown();},
        () -> {int b=count; bothRead.countDown();await(written);count=b+1;});
    check(count==1);
    var n = new AtomicInteger();
    run(n::incrementAndGet,n::incrementAndGet);
    check(n.get()==2);
    count=0;
    Runnable increment = () -> {synchronized(gate){count++;}};
    run(increment,increment);
    check(count==2);
    var stock=new AtomicInteger(2);
    var reserved=new AtomicInteger();
    var gap=new CountDownLatch(1);
    var seen=new CountDownLatch(1);
    run(() -> {stock.decrementAndGet();gap.countDown();await(seen);reserved.incrementAndGet();},
        () -> {await(gap);check(stock.get()+reserved.get()==1);seen.countDown();});
    var entered=new CountDownLatch(1);
    run(() -> {synchronized(gate){stock.decrementAndGet();entered.countDown();reserved.incrementAndGet();}},
        () -> {await(entered);synchronized(gate){check(stock.get()+reserved.get()==2);}});
  }
  public static void main(String[] args) throws Exception {
    snapshots();publish();updates();
    System.out.println("Passed alias, shallow and value snapshots, volatile and monitor publication, forced lost update, atomic and synchronized increments, split and protected audit.");
  }
}
