import type {Case} from "./javaWork.js";

export const productionWork:Case[]=[
{
 id:"stores",topic:"java:stores",ref:"java-generics@1",title:"Append a decimal safely",
 bridge:"Input Integer[] ho sakta hai. Number[] naam dekar Double store karoge toh runtime par fail hoga. Naya Number[] banao.",
 brief:"Implement static Number[] append(Number[] input, double fee). Keep input intact. Accept Integer[] including empty arrays. Reproduce the failure of Object[] a = new String[1] followed by a[0] = 4. Explain why List<Number> n = new ArrayList<Integer>() fails earlier.",
 source:"Object[] a = new String[1];\na[0] = 4; // predict before running\n// Separately compile: List<Number> n = new ArrayList<Integer>();",
 hints:["What class does a two-argument copyOf preserve?","Pass Number[].class as the third argument."],
 solution:`static Number[] append(Number[] input, double fee) {
  Number[] out = Arrays.copyOf(input, input.length + 1, Number[].class);
  out[input.length] = fee;
  return out;
}`,
 why:"The two-argument copy preserves the original array class. Request a Number[] explicitly so it can store a Double. For a growing series, copy a List<? extends Number> into an ArrayList<Number>.",
 change:"The exporter only consumes the input and must accept List<Integer> and List<Double>. Which signature works without a cast?",
 choices:["List<Number>","List<? extends Number>","List<Object>"],answer:1,feedback:"A bounded producer allows Number reads without promising writes of arbitrary numbers."
},
{
 id:"framing",topic:"java:framing",ref:"java-exceptions-and-resources@1",title:"Stream a damaged access log",
 bridge:"LF tak bytes gino. Limit toot gayi toh baaki row chhod do, agla record phir bhi sahi padho.",
 brief:"Implement scan(InputStream owned, java.util.function.Consumer<String> emit). Close the source. Emit each LF-framed UTF-8 row without LF, or #LONG above 64 bytes, #BAD for malformed bytes. Include a final unterminated row. Bound memory even for a huge line. Propagate transport errors.",
 hints:["Counting characters after readLine is too late.","Drain excess bytes without retaining them. Decode only a complete accepted frame."],
 solution:`static void scan(InputStream owned, java.util.function.Consumer<String> emit) throws IOException {
  try (var in = new BufferedInputStream(owned)) {
    var decoder = java.nio.charset.StandardCharsets.UTF_8.newDecoder();
    byte[] line = new byte[64];
    int n = 0;
    boolean overflow = false;
    for (;;) {
      int b = in.read();
      if (b < 0 && n == 0) break;
      if (b < 0 || b == 10) {
        String text;
        try {
          text = overflow ? "#LONG" :
              decoder.decode(java.nio.ByteBuffer.wrap(line, 0, n)).toString();
        } catch (java.nio.charset.CharacterCodingException bad) {
          text = "#BAD";
        }
        emit.accept(text);
        if (b < 0) break;
        n = 0;
        overflow = false;
      } else if (n < line.length) line[n++] = (byte)b;
      else overflow = true;
    }
  }
}`,
 why:"The decoder reports malformed input. Each bounded frame is independent, so a bad line cannot poison the next one. Production code should distinguish errors with tagged results to avoid collisions with legal text.",
 change:"Quoted CSV now allows line breaks within fields. What must change?",
 choices:["Increase the buffer","Split on commas after each LF","Use a streaming CSV parser with quote state and a record limit"],answer:2,feedback:"LF inside quotes is data. Bound the logical record and define recovery for an unmatched quote."
},
{
 id:"filecommit",topic:"java:filecommit",ref:"java-exceptions-and-resources@1",title:"Publish the reconciliation report",
 bridge:"Live report ko truncate karne se pehle crash aa gaya toh purana data bhi gaya. Sibling temp mein likho aur success par move karo.",
 brief:"Implement publish(java.nio.file.Path target, byte[] bytes). Write a bounded report to a sibling temporary file, drain short writes with a helper, force, close and request atomic replacement. Fail on no progress or unsupported moves. Clean up a failed staging file without losing the primary exception.",
 hints:["Do not touch the previous file before the commit point.","Wrap starts ready for reading. Loop while the buffer has remaining bytes."],
 solution:`static void drain(java.nio.channels.WritableByteChannel out, java.nio.ByteBuffer b) throws IOException {
  while (b.hasRemaining()) if (out.write(b)==0) throw new IOException("stalled");
}
static void publish(java.nio.file.Path target, byte[] bytes) throws IOException {
  var tmp = java.nio.file.Files.createTempFile(target.toAbsolutePath().getParent(), "report", ".tmp");
  try {
    try (var out = java.nio.channels.FileChannel.open(tmp, java.nio.file.StandardOpenOption.WRITE)) {
      drain(out, java.nio.ByteBuffer.wrap(bytes));
      out.force(true);
    }
    java.nio.file.Files.move(tmp, target, java.nio.file.StandardCopyOption.ATOMIC_MOVE,
        java.nio.file.StandardCopyOption.REPLACE_EXISTING);
  } catch (IOException | RuntimeException failure) {
    try { java.nio.file.Files.deleteIfExists(tmp); }
    catch (IOException | RuntimeException cleanup) { failure.addSuppressed(cleanup); }
    throw failure;
  }
}`,
 why:"Only a completed file becomes visible on providers supporting this replacement. For large output stream bounded chunks through drain. A failed close aborts publication. A service should reconcile orphan temp files after crashes.",
 change:"Two publishers race and the newer version must never be overwritten. What else is needed?",
 choices:["Serialize the version check and commit across writers","Increase the channel buffer","Call force twice"],answer:0,feedback:"Atomic replacement alone does not order versions. Coordinate all writers or use a conditional versioned commit."
},
{
 id:"jupiter",topic:"java:jupiter",ref:"java-exceptions-and-resources@1",title:"Kill a boundary mutant",
 bridge:"Negative input par exception chahiye. Zero valid hai. Har test mein naya budget banao aur reject hone par balance bhi check karo.",
 brief:"Use JUnit Jupiter 5 with BeforeEach, Test, ParameterizedTest, CsvSource and static Assertions imports. Repair spend and write tests for a fresh balance of 10. Negative amounts throw IllegalArgumentException. Overspend returns false. Zero and exact balance are accepted. Check remaining balance in every case. Include parameterized cases and isolate the failing call.",
 source:"int left = 10;\nboolean spend(int n) {\n  if (n >= left) return false;\n  left -= n; return true;\n}",
 hints:["Try -1 and exactly 10 before testing normal use.","Use @BeforeEach and @CsvSource. Check both the result and the state."],
 solution:`static class Budget {
  int left = 10;
  boolean spend(int n) {
    if (n < 0) throw new IllegalArgumentException();
    if (n > left) return false;
    left -= n;
    return true;
  }
}`,
 junit:`Budget budget;
@BeforeEach void reset() { budget = new Budget(); }

@ParameterizedTest
@CsvSource({"0,true,10","9,true,1","10,true,0","11,false,10"})
void boundary(int amount, boolean ok, int left) {
  assertEquals(ok, budget.spend(amount));
  assertEquals(left, budget.left);
}

@Test void negative() {
  assertThrows(IllegalArgumentException.class, () -> budget.spend(-1));
  assertEquals(10, budget.left);
}`,
 why:"The equality case catches >= and the negative case prevents credit through subtraction. A return-only test misses debits on rejected requests. Each row gets fresh setup even when several rows share one method.",
 change:"The business now permits one overdraft of 2 per account. Which test catches a reset between operations?",
 choices:["Only spend 12 on a fresh account","Spend 12 twice on one account and check both outcomes and final debt","Run the original suite twice"],answer:1,feedback:"A sequence on one fixture exposes hidden reset and cumulative state defects."
},
{
 id:"doubles",topic:"java:doubles",ref:"java-interfaces-and-composition@1",title:"Prove the retry boundary",
 bridge:"Fake sender mein har call record karo. Sirf error dekhne se duplicate call ka pata nahi chalega.",
 brief:"Implement dispatch(Clock clock, Instant due, Runnable send). Before due return false without calling send. At or after due call once and propagate errors. Write static void verify() using a fixed clock and a recording double. No sleeping. Check before, equality and failure.",
 hints:["Model the clock as an input to the policy.","Assert call count and exact exception identity."],
 solution:`static boolean dispatch(java.time.Clock clock, java.time.Instant due, Runnable send) {
  if (clock.instant().isBefore(due)) return false;
  send.run();
  return true;
}
static void verify() {
  var now = java.time.Instant.EPOCH;
  var clock = java.time.Clock.fixed(now, java.time.ZoneOffset.UTC);
  var calls = new java.util.concurrent.atomic.AtomicInteger();
  if (dispatch(clock, now.plusNanos(1), calls::incrementAndGet) || calls.get()!=0) throw new AssertionError();
  if (!dispatch(clock, now, calls::incrementAndGet) || calls.get()!=1) throw new AssertionError();
  var failure = new IllegalStateException();
  try {
    dispatch(clock, now, () -> { calls.incrementAndGet(); throw failure; });
    throw new AssertionError();
  } catch (IllegalStateException e) {
    if (e!=failure || calls.get()!=2) throw new AssertionError();
  }
}`,
 why:"An injected clock controls eligibility. A recording fake observes exactly what happened at the boundary. A separate integration test should send a synthetic message through the real serializer and verify the persisted ID.",
 change:"The unit test passes, but the adapter truncates timestamps to seconds. Which test catches it?",
 choices:["Add more mocks","Repeat the unit test in parallel","Round-trip subsecond timestamps through the real disposable store"],answer:2,feedback:"Exercise the actual conversion boundary with a timestamp that loses precision."
},
{
 id:"incident",topic:"java:incident",ref:"java-executors-and-cancellation@1",title:"Investigate the stuck importer",
 bridge:"Exception mein pehle row ka value dekho. Pool hang ho toh parent kis child ka wait kar raha hai aur free worker kitne hain?",
 brief:"Diagnose both captures. Supply evidence, a minimal reproducer, repair and regression checks as comments and code. Implement static int parse(String row) for exactly ID,integer. Reject empty fields with IllegalArgumentException. Implement static int child(int n) returning n+1 without waiting for a second worker. Verify it on a one-worker pool.",
 source:"// Input A, (empty second field)\n// ArrayIndexOutOfBoundsException: Index 1\n//   at Import.parse(Import.java:8)\nString[] f = row.split(\",\");\nreturn Integer.parseInt(f[1]);\n// Separate hang, snapshots at 0 and 1 s\n// pool size 1, active 1, queue 1, completed 0\n// worker WAITING FutureTask.get at Parent.call\n// parent runs pool.submit(() -> n+1).get()",
 hints:["Inspect f.length at line 8 for A, and compare split with a negative limit.","Explain who can start the child while the parent holds the only worker."],
 solution:`static int parse(String row) {
  String[] f = row.split(",", -1);
  if (f.length!=2 || f[0].isBlank() || f[1].isBlank())
    throw new IllegalArgumentException("invalid fields");
  return Integer.parseInt(f[1]);
}
static int child(int n) { return n+1; }
static void regression() throws Exception {
  try { parse("A,"); throw new AssertionError(); }
  catch (IllegalArgumentException expected) { }
  try (var pool = Executors.newSingleThreadExecutor()) {
    if (pool.submit(() -> child(parse("A,4"))).get(2,TimeUnit.SECONDS)!=5)
      throw new AssertionError();
  }
}`,
 why:"Default split drops the trailing empty field, explaining index 1 on length 1. Two unchanged snapshots plus a queued dependency show starvation. Inline arithmetic removes that dependency. A larger pool only moves the saturation point.",
 change:"The child now waits for remote I/O. Which design avoids parent workers waiting for queued children?",
 choices:["Compose a bounded asynchronous stage and return its future","Increase parent priority","Use a synchronized submit wrapper"],answer:0,feedback:"Release the parent worker before the dependency runs. Bound admission and propagate failure through the returned stage."
},
{
 id:"heaplab",topic:"java:heaplab",ref:"java-jvm-execution-and-reachability@1",title:"Find the listener retaining requests",
 bridge:"Callback byte array ko capture karta hai. Static list se listener hataoge toh request ke baad payload ka raasta tootega.",
 brief:"Reproduce 64 registrations with 4096-byte payloads in one thread. Record retained bytes excluding headers, identify the root path and propose a fix. Implement static void handle(List<Runnable> bus, byte[] body, Runnable send). Keep a callback using body during send and remove only that registration on success or exception. Include diagnosis and regression checks.",
 source:"static final List<Runnable> listeners = new ArrayList<>();\n// repeated with fresh byte[4096]\nlisteners.add(() -> Arrays.hashCode(body));\nsend.run();\n// completed requests   0   32   64\n// registered hooks     0   32   64\n// root: live class -> listeners -> lambda -> body",
 hints:["Count retained arrays separately from allocations.","Hold the exact callback and unregister in finally. Do not clear other subscribers."],
 solution:`static void handle(List<Runnable> bus, byte[] body, Runnable send) {
  Runnable hook = () -> Arrays.hashCode(body);
  bus.add(hook);
  try { send.run(); }
  finally { bus.remove(hook); }
}
static void experiment() {
  var old = new ArrayList<Runnable>();
  var fixed = new ArrayList<Runnable>();
  for (int i=0;i<64;i++) {
    byte[] data = new byte[4096];
    old.add(() -> Arrays.hashCode(data));
    handle(fixed, data, () -> {});
  }
  if (old.size()!=64 || !fixed.isEmpty()) throw new AssertionError();
}`,
 why:"The live registry reaches 262144 payload bytes through closures after 64 completions. After cleanup the registry adds zero retained entries. This tests ownership deterministically without relying on GC timing or a particular heap layout.",
 change:"A callback must remain until asynchronous completion. When should it be removed?",
 choices:["As soon as scheduling returns","At terminal completion including cancellation, or immediately if scheduling fails","After the next GC"],answer:1,feedback:"Tie cleanup to the actual lifetime and make it safe if completion races cancellation."
},
{
 id:"capacity",topic:"java:capacity",ref:"java-executors-and-cancellation@1",title:"Cancel a waiting database request",
 bridge:"Timeout par worker khud nahi rukta. Permit milne se pehle cancel hua toh release mat karo. Query ke beech cancel ho toh finally mein connection chhodo.",
 brief:"Implement static int query(Semaphore slots, Callable<Integer> db) throws Exception. Wait up to 100 ms for a connection then throw TimeoutException. Limit two virtual callers to one query. Gate the first inside db, reject the second, interrupt the first and verify actual exit and full permit recovery. Propagate failures.",
 hints:["A failed acquisition must never reach release.","Observe a latch after cleanup. Future cancellation alone is insufficient."],
 solution:`static int query(Semaphore slots, Callable<Integer> db) throws Exception {
  if (!slots.tryAcquire(100, TimeUnit.MILLISECONDS)) throw new TimeoutException();
  try { return db.call(); }
  finally { slots.release(); }
}
static void exercise() throws Exception {
  var slots = new Semaphore(1);
  var entered = new CountDownLatch(1);
  var exit = new CountDownLatch(1);
  try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    var first = pool.submit(() -> {
      try { return query(slots, () -> {
        entered.countDown();
        new CountDownLatch(1).await(5, TimeUnit.SECONDS);
        return 1;
      }); } finally { exit.countDown(); }
    });
    try {
      if (!entered.await(2, TimeUnit.SECONDS)) throw new AssertionError();
      var next = pool.submit(() -> query(slots, () -> 2));
      try { next.get(2, TimeUnit.SECONDS); throw new AssertionError(); }
      catch (ExecutionException e) {
        if (!(e.getCause() instanceof TimeoutException)) throw e;
      }
    } finally { first.cancel(true); }
    if (!exit.await(2,TimeUnit.SECONDS) || slots.availablePermits()!=1 ||
        first.state()!=Future.State.CANCELLED) throw new AssertionError();
  }
}`,
 why:"The latch proves the first query holds the only permit. A bounded wait rejects another caller. The worker exits through finally on interruption. A real JDBC driver also needs a query timeout and cancellation support.",
 change:"Database latency rises tenfold but the connection limit stays fixed. What protects the service?",
 choices:["Start more virtual threads","Retry every timeout immediately","Cap queued requests, propagate deadlines and shed excess load"],answer:2,feedback:"More waiters increase memory and latency. Budget retries and monitor actual connection hold time."
},
{
 id:"receiptbatch",topic:"java:receiptbatch",ref:"java-executors-and-cancellation@1",title:"Reconcile a receipt batch",
 bridge:"Same ID ki do valid rows mein pehli jeetegi. Pehle order fix karo, phir parallel send karo. Provider timeout par bina status dekhe retry mat karo.",
 brief:"Extend receipt delivery. Implement batch(List<String> rows, Sender port) returning one status per line. Limit to 64 decoded lines of 64 characters. Accept unquoted ASCII ID,positive cents (letters or digits for ID, 1–9 digits for cents). First valid ID wins even if send fails. Use at most two concurrent sends. Write a fake and tests. Diagnose why claiming before validation drops valid retries.",
 source:"interface Sender { boolean send(String id, int cents) throws IOException; }\n// false = confirmed refusal, IOException = unknown outcome\n// A,0 | A,7 | A,8 | bad | B,4 | C,5\n// B refuses, C throws. Expect INVALID SENT DUPLICATE INVALID FAILED UNKNOWN.\n// Defect: if (!seen.add(id)) continue; validate(row);",
 milestones:["Reuse the bounded UTF-8 scanner. Reject decoding errors and oversized rows as INVALID. Work on one bounded batch at a time.","Validate before claiming. Preserve source order even when two calls finish in reverse. Explain memory and failure bounds.","Write the sender fake and assert all six statuses, one call per accepted ID and at most two simultaneous calls. Test an all-invalid input.","Investigate the early-claim defect with A,0 then A,7. Defend retry and durability choices. Take the unseen check without help."],
 hints:["Use a sequential claim phase. Store a result handle at each source position.","Completed futures can stand in for local rejections. Keep the executor and its queue bounded."],
 solution:`interface Sender { boolean send(String id, int cents) throws IOException; }
static List<String> batch(List<String> rows, Sender port) throws Exception {
  if (rows.size()>64) throw new IllegalArgumentException();
  var seen = new HashSet<String>();
  var results = new ArrayList<Future<String>>();
  try (var pool = Executors.newFixedThreadPool(2)) {
    for (String row : rows) {
      if (row.length()>64 || !row.matches("[A-Za-z0-9]+,[0-9]{1,9}") ||
          row.matches(".*,0+")) {
        results.add(CompletableFuture.completedFuture("INVALID"));
        continue;
      }
      String[] f = row.split(",");
      if (!seen.add(f[0])) {
        results.add(CompletableFuture.completedFuture("DUPLICATE"));
        continue;
      }
      results.add(pool.submit(() -> {
        try { return port.send(f[0],Integer.parseInt(f[1])) ? "SENT" : "FAILED"; }
        catch (IOException e) { return "UNKNOWN"; }
      }));
    }
    var report = new ArrayList<String>();
    for (var result : results) report.add(result.get());
    return report;
  }
}
static void verifyBatch() throws Exception {
  var calls = ConcurrentHashMap.<String>newKeySet();
  var result = batch(List.of("A,0","A,7","A,8","bad","B,4","C,5"), (id,n) -> {
    if (!calls.add(id)) throw new AssertionError("duplicate");
    if (id.equals("C")) throw new IOException();
    if (id.equals("A") && n!=7) throw new AssertionError("wrong amount");
    return !id.equals("B");
  });
  if (!result.equals(List.of("INVALID","SENT","DUPLICATE","INVALID","FAILED","UNKNOWN")))
    throw new AssertionError(result);
}`,
 why:"Validation keeps a malformed first occurrence from consuming the ID. The batch cap bounds the queue and map. Ordered joins preserve reporting order but can delay the report behind a slow send. Require a deadline-aware adapter. Persist claims and outcomes for cross-batch deduplication.",
 change:"A second tenant may use the same ID, and retries cross batches. What identity must the durable claim and provider share?",
 choices:["Tenant plus stable receipt ID","Source line number","Worker ID plus timestamp"],answer:0,feedback:"Use the same immutable scoped identity at both boundaries. Record payload conflicts and reconcile unknown outcomes before retry."
},{
 id:"claims",topic:"java:receiptbatch",ref:"java-executors-and-cancellation@1",title:"Independent extension · Conflicting receipt replays",
 bridge:"Ek hi receipt ID do tenants mein valid ho sakti hai. Retry mein amount badle toh purana claim overwrite mat karo.",
 brief:"The importer now receives overlapping batches on concurrent workers. Write a thread-safe in-process Claims class with String claim(String tenant, String id, int cents). Validated non-null fields and positive amounts arrive from the parser. Elect one NEW per tenant and ID. Return REPLAY for equal cents or CONFLICT for different cents, preserving the original. Test two racing workers and explain the restart boundary. Attempt without hints.",
 hints:["A separate contains and put can both observe absence.","Use an immutable scoped key and one atomic insertion. Never replace a prior amount."],
 solution:`record Key(String tenant, String id) {}
static class Claims {
  private final ConcurrentMap<Key,Integer> amounts = new ConcurrentHashMap<>();
  String claim(String tenant, String id, int cents) {
    Integer old = amounts.putIfAbsent(new Key(tenant,id),cents);
    if (old==null) return "NEW";
    return old.intValue()==cents ? "REPLAY" : "CONFLICT";
  }
}
static void race() throws Exception {
  var claims = new Claims();
  var gate = new CyclicBarrier(2);
  Callable<String> attempt = () -> {
    gate.await(2,TimeUnit.SECONDS);
    return claims.claim("north","X",900);
  };
  try (var pool = Executors.newFixedThreadPool(2)) {
    var a = pool.submit(attempt);
    var b = pool.submit(attempt);
    if (!Set.of(a.get(3,TimeUnit.SECONDS), b.get(3,TimeUnit.SECONDS))
        .equals(Set.of("NEW","REPLAY"))) throw new AssertionError();
  }
}`,
 why:"Record equality includes both identity fields. The first successful insertion decides the amount. A later mismatch cannot mutate it. This map is process-local and grows with unique keys. Use durable claims and pending delivery state for long-lived imports.",
 change:"A partner can replay an event for 30 days. A service deletes its sole claim after 24 hours. What makes retry safe across that contract?",
 choices:["Increase the worker count","Retain durable claims throughout the replay window and reconcile pending work","Keep only a JVM cache"],answer:1,feedback:"Retention must cover all allowed retries and unresolved work. Plan storage and expiry together."
}

];

export const productionFaults:Record<string,[string,string,string[],number,string]>={
 stores:["Misleading clone","An Object[] alias points at a String[]. Its clone rejects an Integer. Why?",["Clone only accepts null","The clone keeps String[] as its class","The clone is frozen"],1,"Allocate an Object[] when the new container must accept mixed types."],
 framing:["Descriptor growth","A method returns Files.lines(path).limit(10).toList() repeatedly and runs out of descriptors. Which repair closes on every exit?",["Call parallel","Read to the last line","Own the stream in try-with-resources"],2,"Terminal operations do not close the file stream automatically."],
 filecommit:["Empty output","After put fills a fresh buffer exactly, a write loop using hasRemaining writes zero bytes. Why?",["Position equals limit until flip","The channel is full","The path is relative"],0,"Flip before draining data you just produced."],
 jupiter:["False positive","assertThrows(Exception.class, () -> service.buy(loadBadFixture())) passes when loadBadFixture fails. What proves rejection by buy?",["Catch Throwable","Prepare a valid fixture outside the lambda and assert the specific policy exception","Invoke buy twice"],1,"Restrict both the throwing operation and expected type."],
 doubles:["Test order leak","A test passes alone but sees two calls after another test. Both share a static recording sender. What isolates them?",["Fresh double per test","Rename methods alphabetically","Increase timeout"],0,"Reset the state boundary instead of depending on execution order."],
 incident:["Apparent deadlock","Both snapshots show workers parked in queue.take with empty queues and no requests. What do you know?",["Cyclic lock ownership","Thread leak","Idle workers are consistent with this evidence"],2,"Find a pending request and its dependency chain before diagnosing starvation."],
 heaplab:["Weak keys still live","A WeakHashMap value contains a strong reference back to its own key. Why can entries survive?",["GC ignores maps","The map reaches its key through the value","Weak references are always strong"],1,"Inspect the path through the value and remove that edge."],
 capacity:["Inflated permits","After ten failed acquisitions the permit count grows by ten. Which defect fits?",["Unconditional release in finally surrounding acquisition","Fair ordering","Thread pinning"],0,"Enter the release scope only after successful acquisition."],
 claims:["Colliding tenant keys","A key concatenates tenant and receipt without a separator. AB with C collides with A and BC. What fixes the ambiguity?",["A record with separate fields","A longer hash of the same concatenation","A synchronized map"],0,"Keep identity fields structurally distinct. The same input string always loses the boundary."],
 receiptbatch:["Missing status","A report collects futures in completion order then zips them with original lines. Row two finishes first. What preserves attribution?",["Larger pool","Sort the status strings","Carry the source index through each result"],2,"Match outcomes by stable input position while keeping receipt identity separate."]
};
