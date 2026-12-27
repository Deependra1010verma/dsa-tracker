import { task as javaTask } from "./advancedJava.js";
import type { advancedJavaPilots } from "../learning/advancedJavaPractice.js";
import type { Spec } from "./java.js";

type RuntimeId = Extract<(typeof advancedJavaPilots)[number], readonly [string,string,`java-runtime@1/${string}`,string]>[0];

type TaskArgs = Required<Parameters<typeof javaTask>> extends [...infer Args,boolean] ? Args : never;
const task = (...args:TaskArgs) => javaTask(...args,true);

// Gate each worker before attempting the operation. Output describes invariants,
// never which thread wins. The outer worker also imposes a whole-process deadline.
const rendezvous = `var gate = new CyclicBarrier(2);
try (var pool = Executors.newFixedThreadPool(2)) {
  var first = pool.submit(() -> { gate.await(1,TimeUnit.SECONDS); return work.call(); });
  var second = pool.submit(() -> { gate.await(1,TimeUnit.SECONDS); return work.call(); });
  int count = first.get(1,TimeUnit.SECONDS) + second.get(1,TimeUnit.SECONDS);
  System.out.print(count + " " + OBSERVATION);
}`;

export const runtimeJavaSpecs = {
  "java-stock-bundle":task(
    "Implement all-or-nothing reserve(int x,int y) on the same inventory. Each amount must be positive. Two callers can race; each success deducts both amounts once. snapshot() returns a coherent immutable Counts value.",
    "Two initial counts and two requested amounts. Two workers start together and attempt the same bundle; prints successes and both final counts.",
    "  record Counts(int x,int y) {}",
    `  static class Stock {
    Stock(int x,int y) {}
    boolean reserve(int x,int y) { return false; }
    Counts snapshot() { return new Counts(0,0); }
  }`,
    `  static class Stock {
    private int left,right;
    Stock(int x,int y) { left=x;right=y; }
    synchronized boolean reserve(int x,int y) {
      if (x<=0 || y<=0 || x>left || y>right) return false;
      left-=x; right-=y; return true;
    }
    synchronized Counts snapshot() { return new Counts(left,right); }
  }`,
    `var stock=new Main.Stock(input.nextInt(),input.nextInt());
int x=input.nextInt(),y=input.nextInt();
Callable<Integer> work=()->stock.reserve(x,y)?1:0;
${rendezvous.replace("OBSERVATION",'stock.snapshot().x() + " " + stock.snapshot().y()')}`,
    ["5 3 2 2","1 3 1"],[["9 7 2 1","2 5 5"],["1 9 2 1","0 1 9"],["9 1 1 2","0 9 1"],["9 9 -1 1","0 9 9"]],
    ["Treat the pair as one state transition.","Coordinate snapshots with the same boundary as writes."],
  ),
  "java-stock-adjust":task(
    "Move a positive number of units between two bins. A transfer exceeding the source or overflowing the destination is refused without changes. Method move(boolean toRight,int units) and snapshot() must be thread-safe. Counts are nonnegative signed ints.",
    "Two initial counts, two directions (true means right) and one amount for each. Independent workers attempt one transfer each. Outputs success count and final counts. Fixture totals make the admitted outcomes unambiguous.",
    "  record Counts(int left,int right) {}",
    `  static class Stock {
    Stock(int left,int right) {}
    boolean move(boolean toRight,int units) { return false; }
    Counts snapshot() { return new Counts(0,0); }
  }`,
    `  static class Stock {
    private int left,right;
    Stock(int left,int right) { this.left=left;this.right=right; }
    synchronized boolean move(boolean toRight,int units) {
      int from=toRight?left:right, to=toRight?right:left;
      if (units<=0 || units>from || units>Integer.MAX_VALUE-to) return false;
      if(toRight){left-=units;right+=units;}
      else{right-=units;left+=units;}
      return true;
    }
    synchronized Counts snapshot() { return new Counts(left,right); }
  }`,
    `var stock=new Main.Stock(input.nextInt(),input.nextInt());
boolean first=input.nextBoolean();int a=input.nextInt();
boolean second=input.nextBoolean();int b=input.nextInt();
var gate=new CyclicBarrier(2);
try(var pool=Executors.newFixedThreadPool(2)) {
  var l=pool.submit(()->{gate.await(1,TimeUnit.SECONDS);return stock.move(first,a)?1:0;});
  var r=pool.submit(()->{gate.await(1,TimeUnit.SECONDS);return stock.move(second,b)?1:0;});
  int moved=l.get(1,TimeUnit.SECONDS)+r.get(1,TimeUnit.SECONDS);
  var result=stock.snapshot();
  System.out.print(moved+" "+result.left()+" "+result.right());
}`,
    ["3 3 true 2 false 2","2 3 3"],[["3 0 true 2 true 2","1 1 2"],["4 2147483647 true 1 true 1","0 4 2147483647"],["2 2 false 0 true -1","0 2 2"]],
    ["Validate both source and destination before changing either.","Test the conserved total using long arithmetic."],
  ),
  "java-import-owned":task(
    "Consume and close the owned BufferedReader. Return a long sum of nonnegative int lines, ignoring blank lines. If parsing or validation fails, throw IOException with the NumberFormatException as cause. Preserve thrown read and close errors under Java suppression rules.",
    "OK followed by lines; READ simulates a read failure; BOTH simulates both read and close failure. Outputs sum or primary failure details and close count.",
    "",
    `  static long sum(java.io.BufferedReader owned) throws java.io.IOException { return 0; }`,
    `  static long sum(java.io.BufferedReader owned) throws java.io.IOException {
    try(owned) {
      long sum=0;
      String line;
      while((line=owned.readLine())!=null) {
        if(line.isBlank()) continue;
        try {
          int n=Integer.parseInt(line);
          if(n<0) throw new NumberFormatException("negative");
          sum+=n;
        } catch(NumberFormatException failure) {
          throw new java.io.IOException("invalid",failure);
        }
      }
      return sum;
    }
  }`,
    `String mode=input.nextLine();
String data=input.useDelimiter("\\\\A").hasNext()?input.next():"";
var read=new java.io.IOException("read");
var close=new java.io.IOException("close");
class Source extends java.io.BufferedReader {
  int closed;
  Source(){super(new java.io.StringReader(data));}
  public String readLine() throws java.io.IOException {if(!mode.equals("OK"))throw read;return super.readLine();}
  public void close() throws java.io.IOException {closed++;super.close();if(mode.equals("BOTH"))throw close;}
}
var source=new Source();
try {System.out.print(Main.sum(source)+" "+source.closed);}
catch(java.io.IOException e){System.out.print(e.getMessage()+" "+(e.getCause() instanceof NumberFormatException)+" "+(e==read)+" "+Arrays.asList(e.getSuppressed()).contains(close)+" "+source.closed);}`,
    ["OK\n4\n\n6","10 1"],
    [["OK\n2147483647\n1","2147483648 1"],["OK","0 1"],["OK\n4\n-1","invalid true false false 1"],["READ","read false true false 1"],["BOTH","read false true true 1"]],
    ["Translate only numeric validation errors.","Use try-with-resources for close and suppression."],
  ),
  "java-import-failure":task(
    "Inspect an owned BufferedReader without publishing partial work. Return the number of valid decimal int lines only if every nonblank line is valid and the reader closes. On invalid data report IOException with message line N, where N includes blank lines, and preserve its numeric cause. Keep read and close exceptions as their original instances.",
    "OK or CLOSE followed by input lines; CLOSE throws during close. Prints count or error evidence and the number of closes.",
    "",
    `  static int inspect(java.io.BufferedReader owned) throws java.io.IOException {return 0;}`,
    `  static int inspect(java.io.BufferedReader owned) throws java.io.IOException {
    try(owned) {
      int lineNo=0, usable=0;
      for(String value; (value=owned.readLine())!=null;) {
        lineNo++;
        if(value.isBlank()) continue;
        try { Integer.parseInt(value); }
        catch(NumberFormatException invalid) { throw new java.io.IOException("line "+lineNo,invalid); }
        usable++;
      }
      return usable;
    }
  }`,
    `String mode=input.nextLine();
String data=input.useDelimiter("\\\\A").hasNext()?input.next():"";
var close=new java.io.IOException("close");
class Source extends java.io.BufferedReader {
  int closed;
  Source(){super(new java.io.StringReader(data));}
  public void close() throws java.io.IOException {closed++;super.close();if(mode.equals("CLOSE"))throw close;}
}
var source=new Source();
try{System.out.print(Main.inspect(source)+" "+source.closed);}
catch(java.io.IOException e){System.out.print(e.getMessage()+" "+(e.getCause() instanceof NumberFormatException)+" "+(e==close)+" "+Arrays.asList(e.getSuppressed()).contains(close)+" "+source.closed);}`,
    ["OK\n1\n\n-2","2 1"],
    [["OK","0 1"],["OK\n\nX","line 2 true false false 1"],["CLOSE\n1","close false true false 1"],["CLOSE\n9\n2147483648","line 2 true false true 1"]],
    ["Count physical lines before ignoring blank records.","Closing can fail even when every line passed validation."],
  ),
  "java-inventory-race":task(
    "Implement a single-process inventory counter. reserve() succeeds only if there is a unit to claim and decrements exactly once. A failed claim preserves stock. remaining() always returns the current nonnegative count. Calls may occur concurrently.",
    "One initial count (0–3). Two platform threads start together and each calls reserve once. Reports successful claims and final stock. A protected workload repeats the run on independent inventories.",
    "",
    `  static class Inventory {
    private final AtomicInteger stock;
    Inventory(int starting) { stock = new AtomicInteger(starting); }
    boolean reserve() {
      if (stock.get() == 0) return false;
      stock.decrementAndGet();
      return true;
    }
    int remaining() { return stock.get(); }
  }`,
    `  static class Inventory {
    private final AtomicInteger stock;
    Inventory(int starting) { stock = new AtomicInteger(starting); }
    boolean reserve() {
      int before;
      do {
        before = stock.get();
        if (before == 0) return false;
      } while (!stock.compareAndSet(before,before-1));
      return true;
    }
    int remaining() { return stock.get(); }
  }`,
    `int starting = input.nextInt();
int repetitions = input.hasNextInt() ? input.nextInt() : 1;
var observations = new ArrayList<String>();
try (var workers = Executors.newFixedThreadPool(2)) {
  for (int i=0;i<repetitions;i++) {
    var inventory = new Main.Inventory(starting);
    var release = new CyclicBarrier(2);
    Callable<Boolean> reserve = () -> { release.await(1,TimeUnit.SECONDS);return inventory.reserve(); };
    var first = workers.submit(reserve);
    var second = workers.submit(reserve);
    int granted = (first.get(1,TimeUnit.SECONDS) ? 1 : 0) + (second.get(1,TimeUnit.SECONDS) ? 1 : 0);
    observations.add(granted + " " + inventory.remaining());
  }
}
System.out.print(observations.stream().distinct().sorted().reduce((a,b)->a+"; "+b).orElse(""));`,
    ["1","1 0"], [["0","0 0"],["1 48","1 0"],["2 8","2 0"],["3","2 1"]],
    ["A check followed by a separate atomic write is still a race.","Use one lock for the entire transaction or retry a CAS after reading new stock."],
  ),
  "java-inbox":task(
    "Implement a fixed-capacity FIFO inbox. offer adds a nonempty message or returns false without adding it if full. poll returns the oldest message or null if empty. Both operations must be safe when producers compete. Methods are non-blocking with respect to empty or full state.",
    "Capacity 1–6, then P message or R operations. START submits two independent producer offers on a fresh queue and reports their admissions and number drained.",
    "",
    `  static class Inbox {
    Inbox(int capacity) {}
    boolean offer(String message) { return true; }
    String poll() { return null; }
  }`,
    `  static class Inbox {
    private final ArrayBlockingQueue<String> messages;
    Inbox(int capacity) { messages = new ArrayBlockingQueue<>(capacity); }
    boolean offer(String message) { return messages.offer(message); }
    String poll() { return messages.poll(); }
  }`,
    `int capacity = input.nextInt();
var inbox = new Main.Inbox(capacity);
var results = new ArrayList<String>();
while (input.hasNext()) {
  String action = input.next();
  if (action.equals("START")) {
    var next = new AtomicInteger();
    Callable<Integer> work = () -> inbox.offer("producer-" + next.getAndIncrement()) ? 1 : 0;
    ${rendezvous.replace("OBSERVATION", "(inbox.poll()==null ? 0 : 1+(inbox.poll()==null ? 0 : 1))")}
    return;
  }
  if (action.equals("P")) results.add(Boolean.toString(inbox.offer(input.next())));
  else results.add(Objects.toString(inbox.poll(),"EMPTY"));
}
System.out.print(String.join(" ",results));`,
    ["2 P a P b P c R R R","true true false a b EMPTY"],
    [["1 START","1 1"],["2 START","2 2"],["1 R P a R P b R","EMPTY true a true b"],["3 P a P b R P c R R","true true a true b c"]],
    ["An ArrayBlockingQueue already implements both required contracts.","If you choose a deque, protect admission and insertion together."],
  ),
  "java-saturation":task(
    "Return an owned ThreadPoolExecutor with at most one running job and room for at most one waiting job. A submission beyond both limits must throw RejectedExecutionException to the caller. Leave admitted work intact. The caller shuts the pool down.",
    "Enter STEADY or BURST. The first task is held on an explicit latch. BURST attempts a third submission while the second is queued. Reports admission, both results, and worker termination.",
    "",
    `  static ThreadPoolExecutor executor() {
    return new ThreadPoolExecutor(1,1,0,TimeUnit.MILLISECONDS,new LinkedBlockingQueue<>());
  }`,
    `  static ThreadPoolExecutor executor() {
    return new ThreadPoolExecutor(1,1,0,TimeUnit.MILLISECONDS,
      new ArrayBlockingQueue<>(1),new ThreadPoolExecutor.AbortPolicy());
  }`,
    `String mode = input.next();
var executor = Main.executor();
var entered = new CountDownLatch(1);
var release = new CountDownLatch(1);
String decision = "admitted";
try {
  var first = executor.submit(() -> {
    entered.countDown();
    if (!release.await(2,TimeUnit.SECONDS)) throw new TimeoutException();
    return "first";
  });
  if (!entered.await(1,TimeUnit.SECONDS)) throw new TimeoutException();
  var second = executor.submit(() -> "second");
  if (mode.equals("BURST")) {
    try { executor.submit(() -> "third"); decision = "extra"; }
    catch (RejectedExecutionException expected) { decision = "rejected"; }
  }
  release.countDown();
  System.out.print(decision + " " + first.get(1,TimeUnit.SECONDS) + " " + second.get(1,TimeUnit.SECONDS));
} finally {
  release.countDown();
  executor.shutdownNow();
  System.out.print(" " + executor.awaitTermination(1,TimeUnit.SECONDS));
}`,
    ["BURST","rejected first second true"],
    [["STEADY","admitted first second true"],["BURST","rejected first second true"]],
    ["Thread count and queue capacity are separate limits.","Caller-runs and discard policies have different overload behavior from throwing rejection."],
  ),
  "java-aggregate":task(
    "Submit both calls to the borrowed executor before waiting. Return their int sum if both succeed. Use one nonnegative millisecond wait budget for both results. Propagate ExecutionException, TimeoutException or InterruptedException and cancel unfinished calls on every exit. Keep the borrowed executor open. Scores are small and their sum fits int.",
    "SUM x y, TIMEOUT or FAIL. The driver uses gated services and checks submission, result or cause, cooperative cancellation, and whether the borrowed executor remains usable.",
    "",
    `  static int total(ExecutorService pool, Callable<Integer> left, Callable<Integer> right,long millis) throws Exception {
    return left.call()+right.call();
  }`,
    `  static int total(ExecutorService pool, Callable<Integer> left, Callable<Integer> right,long millis) throws Exception {
    long deadline=System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(millis);
    Future<Integer> a=pool.submit(left);
    Future<Integer> b=null;
    try {
      b=pool.submit(right);
      int leftValue=a.get(Math.max(0,deadline-System.nanoTime()),TimeUnit.NANOSECONDS);
      int rightValue=b.get(Math.max(0,deadline-System.nanoTime()),TimeUnit.NANOSECONDS);
      return leftValue+rightValue;
    } finally {
      if(!a.isDone()) a.cancel(true);
      if(b!=null && !b.isDone()) b.cancel(true);
    }
  }`,
    `String mode=input.next();
var entered=new CountDownLatch(1);
var stopped=new CountDownLatch(1);
var release=new CountDownLatch(1);
var both=new CyclicBarrier(2);
var problem=new IllegalStateException("downstream");
var pool=Executors.newFixedThreadPool(2);
try {
  Callable<Integer> parked=()->{
    entered.countDown();
    try { release.await(); return 3; }
    finally { stopped.countDown(); }
  };
  if(mode.equals("SUM")){
    int x=input.nextInt(),y=input.nextInt();
    System.out.print(Main.total(pool,
      ()->{both.await(500,TimeUnit.MILLISECONDS);return x;},
      ()->{both.await(500,TimeUnit.MILLISECONDS);return y;},1200));
  } else if(mode.equals("TIMEOUT")) {
    try { Main.total(pool,parked,()->4,250);System.out.print("completed"); }
    catch(TimeoutException e) { System.out.print(entered.getCount()==0 && stopped.await(500,TimeUnit.MILLISECONDS) ? "timeout cleaned" : "timeout leaked"); }
  } else {
    try {
      Main.total(pool,()->{if(!entered.await(500,TimeUnit.MILLISECONDS)) throw new TimeoutException();throw problem;},parked,1200);
      System.out.print("completed");
    } catch(ExecutionException e) {
      System.out.print(e.getCause()==problem && stopped.await(500,TimeUnit.MILLISECONDS) ? "failure cleaned" : "failure leaked");
    }
  }
  System.out.print(" " + pool.submit(()->"open").get(500,TimeUnit.MILLISECONDS));
} finally {
  release.countDown();
  pool.shutdownNow();
}`,
    ["SUM 3 4","7 open"],[["SUM -3 3","0 open"],["TIMEOUT","timeout cleaned open"],["FAIL","failure cleaned open"]],
    ["Compute remaining time from a monotonic deadline before each wait.","Cancel unfinished futures in finally. The calling component owns the pool."],
  ),
  "java-concurrent-cache":task(
    "Implement a thread-safe local reading cache. update accepts an immutable reading with a positive version. The highest version for a key wins, even if smaller versions arrive later or concurrently. Equal versions always carry identical payloads. get returns null for a missing key.",
    "EXAM reads triples key, version, value then prints a, b and absent. RACE submits two synchronized workers with alternating updates to one key.",
    "  record Reading(int version,String value) {}",
    `  static class Cache {
    private final Map<String,Reading> rows = new ConcurrentHashMap<>();
    void update(String key, Reading value) { rows.put(key,value); }
    Reading get(String key) { return rows.get(key); }
  }`,
    `  static class Cache {
    private final Map<String,Reading> rows = new ConcurrentHashMap<>();
    void update(String key, Reading value) {
      rows.merge(key,value,(before,after)->before.version() >= after.version() ? before : after);
    }
    Reading get(String key) { return rows.get(key); }
  }`,
    `String mode = input.next();
var cache = new Main.Cache();
if (mode.equals("RACE")) {
  int top = input.nextInt();
  var gate = new CyclicBarrier(2);
  try (var workers = Executors.newFixedThreadPool(2)) {
    for (int round=0;round<8;round++) {
      String key = "round-" + round;
      var higher = workers.submit(() -> { gate.await(1,TimeUnit.SECONDS); cache.update(key,new Main.Reading(top,"latest")); return true; });
      var lower = workers.submit(() -> { gate.await(1,TimeUnit.SECONDS); cache.update(key,new Main.Reading(top-1,"older")); return true; });
      higher.get(1,TimeUnit.SECONDS);
      lower.get(1,TimeUnit.SECONDS);
      if (!new Main.Reading(top,"latest").equals(cache.get(key))) {
        System.out.print("lost");return;
      }
    }
  }
  System.out.print(cache.get("round-7"));
} else {
  while(input.hasNext()) cache.update(input.next(),new Main.Reading(input.nextInt(),input.next()));
  System.out.print(cache.get("a") + " " + cache.get("b") + " " + cache.get("absent"));
}`,
    ["EXAM a 2 new a 1 old b 1 other","Reading[version=2, value=new] Reading[version=1, value=other] null"],
    [["EXAM","null null null"],["EXAM a 1 first a 8 last a 8 last","Reading[version=8, value=last] null null"],
      ["RACE 5","Reading[version=5, value=latest]"],["RACE 2147483647","Reading[version=2147483647, value=latest]"]],
    ["The check and replace must be atomic for the same key.","An immutable Reading prevents later mutation through another alias."],
  ),
} satisfies Record<RuntimeId,Spec>;
