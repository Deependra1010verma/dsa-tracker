import {productionWork,productionFaults} from "./productionWork.js";
import type {LearningReference} from "./identity.js";
import type {Exercise} from "./javaCollections.js";

// Public practice only. Keep transfer keys and capstone material in their protected engines.
export type Case = {
  source?:string; junit?:string; milestones?:string[];
  id:string; topic:string; ref:LearningReference; title:string; bridge:string;
  brief:string; hints:[string,string]; solution:string;
  why:string; change:string; choices:string[]; answer:number; feedback:string;
};
export const work:Case[]=[
{
 id:"stock",topic:"java:atomicity",ref:"java-concurrent-collections@1",title:"Reserve the final unit",
 bridge:"Do requests ek hi stock dekh sakti hain. Check aur update ko ek hi atomic step mein rakho.",
 brief:"Implement static boolean reserve(ConcurrentHashMap<String,Integer> stock, String sku). Decrement only a positive count. Two callers race for one unit. Exactly one must succeed.",
 hints:["Can a get and a put interleave?","Decide inside compute. Keep the success flag local to this invocation."],
 solution:`static boolean reserve(ConcurrentHashMap<String,Integer> stock, String sku) {
  boolean[] ok = {false};
  stock.compute(sku, (k,n) -> {
    if (n == null || n <= 0) return n;
    ok[0] = true;
    return n - 1;
  });
  return ok[0];
}`,
 why:"ConcurrentHashMap.compute makes the decision atomic for this key. A separate get can go stale. Keep the callback short. A lock shared by all writers is another option, with less concurrency.",
 change:"A bundle needs two different SKUs or neither. Which change also protects readers from seeing a half reservation?",
 choices:["Two successive compute calls","One shared lock around the entire operation and all relevant reads","A concurrent key set"],answer:1,
 feedback:"Per-key atomicity cannot span both entries. Use a common lock in one process or a transaction across service instances."
},
{
 id:"revenue",topic:"java:collectors",ref:"java-collectors@1",title:"Reconcile order totals",
 bridge:"Ek customer ke kai orders hain. Pehle decide karo ki repeated key ka matlab duplicate hai ya naya amount.",
 brief:"Given record Order(String customer, long cents), implement static Map<String,Long> totals(List<Order> rows). Customer IDs are non-null. Process signed amounts in input order, sum by customer and reject overflow on any intermediate sum.",
 hints:["Two-argument toMap rejects duplicate keys.","Use a sequential stream and supply an exact merge operation."],
 solution:`record Order(String customer, long cents) {}
static Map<String,Long> totals(List<Order> rows) {
  return rows.stream().collect(Collectors.toMap(
      Order::customer, Order::cents, Math::addExact));
}`,
 why:"The merge function combines every amount. A loop with Map.merge works too. With a well-distributed hash table expect linear work and one entry per customer. Parallel regrouping could change which intermediate sum overflows.",
 change:"A retry now repeats an order ID. Equal amounts can also belong to distinct orders. How do you prevent double billing?",
 choices:["Use distinct on cents","Keep only the latest amount per customer","Deduplicate by stable order ID and reject conflicting payloads before summing"],answer:2,
 feedback:"Amount and customer cannot identify an order. An ID index costs space proportional to distinct orders. Durable ingestion also needs an atomic uniqueness check."
},
{
 id:"notify",topic:"oop:composition",ref:"java-interfaces-and-composition@1",title:"Compose notification channels",
 bridge:"Sender ko delivery ka tareeka jaanne ki zaroorat nahi. Channel badlo, caller ka contract wahi rahe.",
 brief:"Implement interface Channel with void send(String message), and static Channel prefix(Channel next, String tag). Add the tag exactly once per call. Preserve failure identity and allow composition.",
 hints:["Wrap the supplied object instead of extending a concrete email client.","A single abstract method can be implemented with a lambda."],
 solution:`interface Channel { void send(String message); }
static Channel prefix(Channel next, String tag) {
  return message -> next.send(tag + message);
}`,
 why:"The decorator delegates once and lets the exception propagate. A named class is preferable when the wrapper also owns state. Repeated string copying can get expensive in long chains.",
 change:"Two unrelated interfaces now supply default send(String) with the same signature. A concrete class implements both and inherits no class method. What happens?",
 choices:["The class must override send to resolve the conflict","The first listed interface wins","The JVM chooses by runtime argument"],answer:0,
 feedback:"This is a compile-time conflict. Override the method and explicitly delegate to a chosen direct interface with InterfaceName.super.send(message), or inject a Channel."
},
{
 id:"reader",topic:"java:resources",ref:"java-exceptions-and-resources@1",title:"Read a shipment header",
 bridge:"Reader ka owner kaun hai? Jis method ko ownership mili hai, wahi failure par bhi close karega.",
 brief:"Implement static String header(BufferedReader owned) throws IOException. Return the first line or null on EOF. Always close the reader. If reading and closing both fail, preserve both errors.",
 hints:["An explicit finally that throws can mask the read error.","A Java 21 try-with-resources statement can use an effectively final parameter."],
 solution:`static String header(BufferedReader owned) throws IOException {
  try (owned) { return owned.readLine(); }
}`,
 why:"The read exception remains primary and the close exception is suppressed. Reading a line takes space proportional to its length, so cap untrusted input upstream.",
 change:"A parser borrows a reader. The caller must continue reading the body. Who closes the reader?",
 choices:["The parser always closes it","The caller closes it after the body","Garbage collection closes it at EOF"],answer:1,
 feedback:"Use a non-owning readLine helper and put try-with-resources around the whole operation at the caller. EOF alone does not release the resource."
},
{
 id:"evict",topic:"java:reachability",ref:"java-jvm-execution-and-reachability@1",title:"Bound a retained payload cache",
 bridge:"Request khatam hua, par cache se buffer tak abhi bhi strong path hai. Entry hatao, sirf local variable nahi.",
 brief:"For a single-threaded worker implement static Map<String,byte[]> cache(int limit). Evict the least recently accessed entry on overflow. Zero disables caching. Reject negative limits.",
 hints:["Insertion order will evict a recently read entry.","Use access order and removeEldestEntry after insertion."],
 solution:`static Map<String,byte[]> cache(int limit) {
  if (limit < 0) throw new IllegalArgumentException();
  return new LinkedHashMap<String,byte[]>(16, .75f, true) {
    protected boolean removeEldestEntry(Map.Entry<String,byte[]> e) {
      return size() > limit;
    }
  };
}`,
 why:"An access changes order. Eviction drops this map’s reference, but another owner can still retain the array. Expected constant time per access with well-distributed hashes. A production cache can also enforce expiry.",
 change:"The entry count is stable but heap usage rises as uploads grow. Which investigation tests the most relevant hypothesis?",
 choices:["Increase the initial map capacity","Force GC after every upload","Inspect retained byte sizes and root paths, then enforce a weight limit"],answer:2,
 feedback:"Entry count does not bound payload bytes. Measure retained size and other owners. A byte budget should reject single oversized values and evict until the budget holds."
},
{
 id:"payroll",topic:"java:streams",ref:"java-streams@1",title:"Find eligible employees",
 bridge:"Filter ke baad pehle do alag IDs chahiye. Limit jaldi laga di toh duplicate dono slots le sakta hai.",
 brief:"Given record Employee(int id, boolean active), implement static List<Integer> invite(List<Employee> rows). Return the first two distinct active IDs in encounter order.",
 hints:["Try the sequence active 4, active 4, active 9.","Project the ID before distinct and cap the output last."],
 solution:`record Employee(int id, boolean active) {}
static List<Integer> invite(List<Employee> rows) {
  return rows.stream().filter(Employee::active).map(Employee::id)
      .distinct().limit(2).toList();
}`,
 why:"The sequential pipeline can stop after two different matches. Worst case it reads all rows. A loop with a LinkedHashSet and an early break is equivalent for the selected IDs.",
 change:"A caller appends a standby ID directly to the Stream.toList() result. What does Java 21 guarantee?",
 choices:["UnsupportedOperationException","The list expands","Only parallel streams reject add"],answer:0,
 feedback:"Stream.toList returns an unmodifiable list. Use new ArrayList<>(result) for mutable ownership. Collectors.toList does not promise a specific mutability contract."
},
{
 id:"tenant",topic:"oop:object-contracts",ref:"java-classes-and-records@1",title:"Snapshot a composite permissions key",
 bridge:"Record ka field final hai, par list ke elements badal sakte hain. Key banate waqt input ka snapshot lo.",
 brief:"Implement record Key(String tenant, List<String> roles) for a map. Order matters. Reject nulls. Mutating the caller’s list or using the accessor must never change key equality.",
 hints:["Generated record equality compares component values.","Snapshot the list in the compact constructor. Strings are immutable."],
 solution:`record Key(String tenant, List<String> roles) {
  Key {
    Objects.requireNonNull(tenant);
    roles = List.copyOf(roles);
  }
}`,
 why:"A final reference alone still aliases the original list. List.copyOf creates an unmodifiable snapshot of references. Copying a mutable list costs linear work. Hashing the list also visits its elements.",
 change:"Roles now arrive as mutable objects. What keeps equality stable when their names change?",
 choices:["Wrap the original list with unmodifiableList","Project immutable role IDs into a snapshot","Cache only the original hash code"],answer:1,
 feedback:"A shallow snapshot shares each object. Use stable IDs so equality and hashing describe the same unchanging identity. If order no longer matters, define set semantics explicitly."
},
{
 id:"worker",topic:"java:executors",ref:"java-executors-and-cancellation@1",title:"Submit an export to a borrowed pool",
 bridge:"Task tumhara hai, pool doosri service ka hai. Result ka handle wapas do aur pool ko chalne do.",
 brief:"Implement static Future<Integer> submit(ExecutorService pool, Callable<Integer> export). Return the task handle without waiting or closing the borrowed pool. Preserve task failures for the caller.",
 hints:["execute returns no result handle.","Submit the callable itself. Calling call() first would run the export on the caller."],
 solution:`static Future<Integer> submit(ExecutorService pool, Callable<Integer> export) {
  return pool.submit(export);
}`,
 why:"Future.get observes success or wraps failure in ExecutionException. Submission can itself fail on rejection. The owner controls pool shutdown. An owned executor can use try-with-resources on Java 21.",
 change:"get with a timeout throws TimeoutException while the write is running. What can the service safely assume?",
 choices:["The write rolled back","The executor stopped","Only the wait ended. Check status before retrying"],answer:2,
 feedback:"A timeout does not cancel work. Even cancel(true) only requests interruption for running work. Use an idempotency key and reconcile external effects before retrying."
},{
 id:"template",topic:"oop:abstract-types",ref:"java-interfaces-and-composition@1",title:"Protect the import lifecycle",
 bridge:"Har importer ka parser alag ho sakta hai. Validation ka order base class mein fix rakho.",
 brief:"Write abstract class Importer with a final public String load(String line). Reject blank lines with IllegalArgumentException before calling protected abstract String parse(String line) exactly once. Preserve whitespace.",
 hints:["Which operation must every implementation run?","Mark the template method final and leave only parsing abstract."],
 solution:`static abstract class Importer {
  public final String load(String line) {
    if (line.isBlank()) throw new IllegalArgumentException();
    return parse(line);
  }
  protected abstract String parse(String line);
}`,
 why:"The final method prevents subclasses from replacing this entry point. A blank line costs linear scanning. A final service with an injected parser can preserve the same boundary.",
 change:"An existing CSV client must extend a vendor base class. How can it reuse the same validation pipeline?",
 choices:["Extend both classes","Inject its parse function into a validator","Declare the vendor base class as an interface at the call site"],answer:1,
 feedback:"Java classes have a single direct superclass. Composition lets an adapter supply parsing while the service owns the invariant."
},{
 id:"port",topic:"oop:dependency-direction",ref:"java-interfaces-and-composition@1",title:"Decouple checkout from the bank",
 bridge:"Checkout ko sirf approval ka decision chahiye. Bank SDK ke types ko adapter ke andar rakho.",
 brief:"Define a payment port with boolean approve(long cents). Implement static boolean checkout(long cents, Payment port). Reject non-positive amounts without calling the port. Pass the decision through once, with no retries.",
 hints:["Who owns the abstraction when the bank changes?","Keep the policy signature independent of SDK result classes. Use short-circuit evaluation."],
 solution:`interface Payment { boolean approve(long cents); }
static boolean checkout(long cents, Payment port) {
  return cents > 0 && port.approve(cents);
}`,
 why:"The policy owns its contract and performs at most one external call. A fake tests the decision without a network. A separate adapter translates SDK responses.",
 change:"The bank can now return pending. Rejecting pending would trigger a second charge. How should the boundary change?",
 choices:["Treat pending as false","Keep retrying until true","Return an explicit status and track pending by request ID"],answer:2,
 feedback:"A boolean collapses uncertainty into a terminal answer. Model the states and reconcile the original request before issuing a new charge."
},{
 id:"discount",topic:"oop:behavior-refactor",ref:"java-interfaces-and-composition@1",title:"Refactor an invoice discount",
 bridge:"Refactor se pehle boundary values likho. Rounding ka order badla toh bill bhi badal sakta hai.",
 brief:"Extract a static long discount(long cents, boolean member) from a checkout. For non-negative inputs return a 10% discount rounded down only for members at or above 1000 cents. Avoid overflow.",
 hints:["Test 999, 1000 and a non-member before changing the branch.","Integer division by ten avoids multiplying a large value first."],
 solution:`static long discount(long cents, boolean member) {
  if (!member || cents < 1000) return 0;
  return cents / 10;
}`,
 why:"The pure function isolates policy from billing I/O. Division truncates toward zero, which is floor here. Constant time and space. A decimal policy with explicit rounding is suitable for variable rates.",
 change:"A reviewer replaces cents / 10 with (cents / 100) * 10. Which eligible input exposes a change?",
 choices:["1010","1000","1100"],answer:0,
 feedback:"1010 yields 101 originally and 100 after truncating whole currency units first. Run both implementations over boundary and remainder classes."
},{
 id:"shipment",topic:"oop:model-interview",ref:"java-interfaces-and-composition@1",title:"Own shipment transitions",
 bridge:"Status ko bahar se set karne doge toh invalid transition ho sakta hai. Rule shipment ke andar rakho.",
 brief:"Design class Shipment for one worker. A shipment starts ready. boolean dispatch() succeeds once unless cancelled. boolean cancel() succeeds once unless dispatched. Return false on repeated or conflicting actions.",
 hints:["Two independent flags can represent an impossible state.","Give the aggregate one private enum field and guard transitions."],
 solution:`static final class Shipment {
  private enum State { READY, SENT, CANCELLED }
  private State state = State.READY;
  private boolean move(State next) {
    if (state != State.READY) return false;
    state = next;
    return true;
  }
  boolean dispatch() { return move(State.SENT); }
  boolean cancel() { return move(State.CANCELLED); }
}`,
 why:"One state excludes simultaneous cancellation and dispatch. Transitions use constant space and time. Immutable transitions returning a new shipment also work if the caller persists the replacement.",
 change:"Two service replicas load the same ready shipment. How should the database pick one winning transition?",
 choices:["Use volatile on each replica","Update only where state is READY and check the affected row count","Use a separate mutex per request"],answer:1,
 feedback:"A conditional update checks the persisted state and changes it atomically. A local lock cannot coordinate separate processes. Publish the resulting event transactionally."
},{
 id:"window",topic:"java:types",ref:"java-values-and-methods@1",title:"Scan a batch without overrunning it",
 bridge:"Index zero se shuru hota hai. Pehle boundary check karo, phir array ka element padho.",
 brief:"Implement static long total(int[] cents). Stop at the first negative sentinel, skip zeroes and sum positive values without int overflow. Empty input is valid.",
 hints:["Check the length before reading an element.","Use a long accumulator and short-circuit && in the loop condition."],
 solution:`static long total(int[] cents) {
  long sum = 0;
  for (int i = 0; i < cents.length && cents[i] >= 0; i++) {
    if (cents[i] == 0) continue;
    sum += cents[i];
  }
  return sum;
}`,
 why:"The left operand protects the indexed read. Each positive int is widened for addition. The scan takes linear time in the examined prefix and constant extra space. An enhanced for loop with break also works.",
 change:"Replace && with & in the condition. What happens for an empty array?",
 choices:["It returns zero","Compilation fails","ArrayIndexOutOfBoundsException"],answer:2,
 feedback:"Both boolean operands of & are evaluated. The access at index zero fails even though the length test returned false."
},{
 id:"labels",topic:"java:string-building",ref:"java-strings@1",title:"Build an audit path",
 bridge:"Loop mein har baar purana text copy karna mehenga hai. Ek local buffer banao aur boundary par immutable String bhejo.",
 brief:"Implement static String path(List<String> parts). Ignore blank segments, preserve the other values exactly and join with /. Empty input yields empty text. No leading or trailing separator.",
 hints:["A skipped first segment breaks an index-based separator check.","Check whether the output buffer already holds text before appending a separator."],
 solution:`static String path(List<String> parts) {
  var out = new StringBuilder();
  for (String part : parts) {
    if (part.isBlank()) continue;
    if (!out.isEmpty()) out.append('/');
    out.append(part);
  }
  return out.toString();
}`,
 why:"The buffer belongs to one call. Its length tells us whether we emitted a segment. Processing takes linear work in the input characters. A filtered stream with joining also works.",
 change:"A worker reuses a builder for batches. One giant batch causes long-lived memory growth. What should change?",
 choices:["Call setLength(0) more often","Discard oversized buffers after publishing a snapshot","Intern every result"],answer:1,
 feedback:"Clearing length can retain capacity. Bound buffer reuse and inspect retained arrays before tuning."
},{
 id:"fallback",topic:"java:optional",ref:"java-lambdas-and-optional@1",title:"Call the directory only on a miss",
 bridge:"Fallback ka result pehle se bana diya toh cache hit par bhi remote call hogi. Supplier ko sirf zaroorat par chalao.",
 brief:"Implement static Optional<String> resolve(Optional<String> cached, Supplier<Optional<String>> fetch). Treat blank cached IDs as absent. Invoke fetch at most once and preserve its optional result. Propagate failures.",
 hints:["Filter the cached value before choosing the fallback.","Optional.or accepts a supplier returning another Optional."],
 solution:`static Optional<String> resolve(Optional<String> cached,
    java.util.function.Supplier<Optional<String>> fetch) {
  return cached.filter(s -> !s.isBlank()).or(fetch);
}`,
 why:"or preserves absence and runs the supplier lazily. An explicit branch is equally valid. A failed directory lookup must remain distinguishable from an absent ID.",
 change:"A legacy fetcher returns a nullable String. How do you preserve the absence contract without eagerly invoking it?",
 choices:["or(() -> Optional.ofNullable(legacy.get()))","or(() -> null)","orElse(legacy.get())"],answer:0,
 feedback:"The supplier passed to or must return a non-null Optional. Wrapping inside the lambda also preserves lazy evaluation."
},{
 id:"plugin",topic:"java:class-loading",ref:"java-jvm-execution-and-reachability@1",title:"Discover plugins without initialization",
 bridge:"Class ka naam milna aur uska static setup chalna alag events hain. Discovery mein side effects ko delay karo.",
 brief:"Implement static Class<?> discover(String binaryName, ClassLoader loader) throws ClassNotFoundException. Load the requested class without triggering its static initializer. Propagate missing-class failures.",
 hints:["Avoid the single-argument Class.forName overload.","Choose the overload with an explicit initialization flag and loader."],
 solution:`static Class<?> discover(String binaryName, ClassLoader loader)
    throws ClassNotFoundException {
  return Class.forName(binaryName, false, loader);
}`,
 why:"Discovery requests loading without initialization. This does not sandbox a custom loader or undo previous initialization. A registry of trusted factories can avoid arbitrary class names.",
 change:"A second plugin loader defines a class with the same binary name. Is an instance necessarily assignable to the first loader’s class?",
 choices:["Yes, when the bytecode matches","Yes, if both are final","No, defining loader identity also matters"],answer:2,
 feedback:"Share the API types through a common parent loader. Separate definitions of one binary name are distinct runtime types."
},{
 id:"abort",topic:"java:cancellation",ref:"java-executors-and-cancellation@1",title:"Stop a blocked export worker",
 bridge:"Interrupt ek signal hai. Blocking call se exception aayi toh flag restore karo agar caller ko exception nahi de rahe.",
 brief:"Implement static boolean await(CountDownLatch gate). Return true when released. On InterruptedException return false with the interrupt status restored. Use no polling.",
 hints:["Catching an interruption without a policy can lose cancellation.","Restore the current thread’s flag before returning false."],
 solution:`static boolean await(CountDownLatch gate) {
  try { gate.await(); return true; }
  catch (InterruptedException stop) {
    Thread.currentThread().interrupt();
    return false;
  }
}`,
 why:"The interruptible wait clears the flag when throwing. Restoring it lets an outer loop observe cancellation. If the signature allows, propagate InterruptedException directly.",
 change:"A million virtual tasks call a database limited to 40 active requests. What bounds pressure even with cheap waiting?",
 choices:["Use more carrier threads","Guard the database call with a semaphore of 40 and release acquired permits in finally","Catch and ignore interrupt requests"],answer:1,
 feedback:"Virtual threads reduce the cost of blocking. They cannot create more database capacity. Bound the resource and separately control admission."
},{
 id:"meter",topic:"oop:classes",ref:"java-classes-and-records@1",title:"Isolate per-tenant counters",
 bridge:"Har tenant ka counter alag object mein rakho. Static field banaoge toh tenants ek doosre ka count badalenge.",
 brief:"Create class Meter with long record(int n) and long count(). Use Meter() for a fresh zero total and Meter(long opening) to restore a nonnegative checkpoint. Reject negative opening values and increments with IllegalArgumentException. Throw ArithmeticException on overflow before changing the total. One thread owns each meter.",
 hints:["Write a test with two Meter instances.","Compute the next total with Math.addExact before storing it."],
 solution:`static final class Meter {
  private long total;
  Meter() { this(0); }
  Meter(long opening) {
    if (opening < 0) throw new IllegalArgumentException();
    total = opening;
  }
  long record(int n) {
    if (n < 0) throw new IllegalArgumentException();
    return total = Math.addExact(total, n);
  }
  long count() { return total; }
}`,
 why:"The object owns the invariant. Each update takes constant time. A pure function returning an updated immutable total also works if the caller owns replacement.",
 change:"Several threads now share a Meter. How do you keep exact overflow detection and consistent reads?",
 choices:["Synchronize record and count on the same meter","Make total volatile only","Synchronize only count"],answer:0,
 feedback:"The read, checked addition and write belong in one critical section. Readers need the same visibility protocol."
},{
 id:"digest",topic:"oop:records",ref:"java-classes-and-records@1",title:"Protect a receipt digest",
 bridge:"Array ka reference final hone se bytes freeze nahi hote. Entry aur exit dono par ownership check karo.",
 brief:"Define record Digest(byte[] bytes) with defensive copies on entry and read. Implement content equality and consistent hashing. Reject null. Two equal byte sequences must work as one map key.",
 hints:["Record-generated equality does not compare array contents.","Use Arrays.equals and Arrays.hashCode on private arrays and clone at both boundaries."],
 solution:`record Digest(byte[] bytes) {
  Digest { bytes = bytes.clone(); }
  public byte[] bytes() { return bytes.clone(); }
  public boolean equals(Object other) {
    return other instanceof Digest d && Arrays.equals(bytes, d.bytes);
  }
  public int hashCode() { return Arrays.hashCode(bytes); }
}`,
 why:"Both alias paths are closed. Hashing and copying cost linear time in the byte count. For small values an immutable encoding can simplify equality.",
 change:"A Java 21 record pattern case Digest(byte[] data) matches this record. What if the branch mutates data?",
 choices:["It writes directly to the field","Pattern matching fails to compile","The accessor supplies a copy, so the stored bytes stay unchanged"],answer:2,
 feedback:"Record patterns deconstruct through component accessors. The accessor’s copy still costs time and memory."
},{
 id:"archive",topic:"oop:inheritance",ref:"java-interfaces-and-composition@1",title:"Preserve the export contract",
 bridge:"Subtype ko base class ke valid inputs samajhne chahiye. Empty export ko reject karna purane callers ko tod sakta hai.",
 brief:"Create abstract class Export with abstract List<String> rows(List<String> input). Implement Snapshot as a subtype that accepts every non-null list including null entries, preserves order and returns an unmodifiable snapshot.",
 hints:["Test empty input and null entries through an Export variable.","Use an independent ArrayList before wrapping it."],
 solution:`static abstract class Export {
  abstract List<String> rows(List<String> input);
}
static final class Snapshot extends Export {
  List<String> rows(List<String> input) {
    return Collections.unmodifiableList(new ArrayList<>(input));
  }
}`,
 why:"The copy preserves nulls and costs linear space. A read-only wrapper alone would expose later source mutations. List.copyOf is suitable when the base contract excludes nulls.",
 change:"A subtype wants to accept only pre-sorted input. How can it support callers of Export?",
 choices:["Throw on unsorted input","Keep the original operation and offer a separate sorted-only API","Silently sort all input"],answer:1,
 feedback:"Rejecting an allowed input strengthens the precondition. Sorting changes the promised order. Use a distinct capability for the narrower operation."
},{
 id:"lifecycle",topic:"oop:enum-models",ref:"java-enums-and-sealed-models@1",title:"Guard order transitions",
 bridge:"State ka ordinal business rule nahi hai. Allowed transitions ko explicitly likho, warna naya enum constant rule badal dega.",
 brief:"Implement enum State with NEW, PAID, SENT, VOID and boolean accepts(State next). Allow NEW to PAID or VOID, and PAID to SENT. Reject all other transitions including null.",
 hints:["Write the transition table before choosing syntax.","Use a switch expression on this with no default so a new state demands review."],
 solution:`enum State {
  NEW, PAID, SENT, VOID;
  boolean accepts(State next) {
    return switch (this) {
      case NEW -> next == PAID || next == VOID;
      case PAID -> next == SENT;
      case SENT, VOID -> false;
    };
  }
}`,
 why:"Explicit edges are constant-time checks. A table of EnumSets can help when rules grow. An exhaustive switch forces a source-level decision when the enum changes.",
 change:"Two consumers independently validate NEW then race to persist PAID and VOID. What else must the repository enforce?",
 choices:["A conditional update against the expected state","Only a synchronized enum method","Persist whichever writes last"],answer:0,
 feedback:"A transition check on a stale copy cannot protect persisted state. Compare and update in one database operation and inspect the affected row count."
}
,
{
  "id": "variance",
  "topic": "java:generics",
  "ref": "java-generics@1",
  "title": "Move typed events",
  "bridge": "Source se T milta hai. Destination ko T accept karna hai. Dono ka exact type same hona zaroori nahi.",
  "brief": "Implement static <T> void copy(List<? extends T> from, List<? super T> to). Append every element in order, even if both arguments refer to the same mutable list.",
  "hints": [
    "An enhanced for loop can be invalidated by appending.",
    "Snapshot the source before the first write."
  ],
  "solution": "static <T> void copy(List<? extends T> from, List<? super T> to) {\n  to.addAll(new ArrayList<>(from));\n}",
  "why": "The source produces T and the destination consumes T. The snapshot adds linear space to support overlapping views. With proven disjoint ownership a loop can avoid it.",
  "change": "You must return the last pre-existing destination item as T. Is that safe?",
  "choices": [
    "Always",
    "Only with a List<T> or an equivalent stronger read contract",
    "Yes after erasure"
  ],
  "answer": 1,
  "feedback": "A List<Object> accepting strings may already hold integers. Reading from a lower-bounded wildcard guarantees only Object."
},
{
  "id": "imports",
  "topic": "java:collections",
  "ref": "java-collections@1",
  "title": "Validate duplicate imports",
  "bridge": "Pehli row ka order preserve karo. Same ID pe alag amount aaye toh silently replace mat karo.",
  "brief": "Given record Row(String id, long amount), implement static List<Row> clean(List<Row> rows). Keep first encounter order. Collapse identical IDs with equal amounts. Reject conflicting amounts.",
  "hints": [
    "A set of whole rows misses conflicting IDs.",
    "Index by ID in encounter order and inspect the previous value."
  ],
  "solution": "record Row(String id,long amount) {}\nstatic List<Row> clean(List<Row> rows) {\n  var seen=new LinkedHashMap<String,Row>();\n  for(var row:rows){\n    var old=seen.putIfAbsent(row.id(),row);\n    if(old!=null && old.amount()!=row.amount()) throw new IllegalArgumentException();\n  }\n  return List.copyOf(seen.values());\n}",
  "why": "Expected linear work with well-distributed hashes and space per distinct ID. A sorted map trades encounter order for key order. Stage results before committing to avoid partial imports.",
  "change": "Input now exceeds memory. Which strategy still detects duplicates across chunks?",
  "choices": [
    "Clear the set per batch",
    "Use a Bloom filter alone",
    "Stage in a keyed store with first sequence number and compare payloads"
  ],
  "answer": 2,
  "feedback": "Use a uniqueness constraint and stable sequence number to reconstruct order. A probabilistic filter alone can drop valid rows."
},
{
  "id": "rank",
  "topic": "java:comparators",
  "ref": "java-ordering@1",
  "title": "Order pending tickets",
  "bridge": "Priority descending hai lekin tie mein purana ticket pehle aana chahiye. Har field ka order alag define karo.",
  "brief": "Define record Ticket(int priority,long created,String id). Implement static Comparator<Ticket> rank() by descending priority, ascending created then ascending non-null ID. Handle extreme values.",
  "hints": [
    "Compare fields without subtraction.",
    "Reverse only the first comparator before chaining."
  ],
  "solution": "record Ticket(int priority,long created,String id) {}\nstatic Comparator<Ticket> rank(){\n  return Comparator.comparingInt(Ticket::priority).reversed()\n    .thenComparingLong(Ticket::created).thenComparing(Ticket::id);\n}",
  "why": "A total tie-breaker keeps distinct ticket IDs in sorted sets. A priority queue costs logarithmic insertion and removal, while sorting a batch generally costs O(n log n) comparisons.",
  "change": "IDs can now be null and should sort last within ties. What changes?",
  "choices": [
    "Use nullsLast on the ID comparator",
    "Wrap only the ticket comparator in nullsLast",
    "Reverse the whole chain"
  ],
  "answer": 0,
  "feedback": "Handle null where it occurs. A non-null ticket can contain a null ID."
},
{
  "id": "freeze",
  "topic": "java:views",
  "ref": "java-views@1",
  "title": "Publish a role directory",
  "bridge": "Outer map freeze karne se andar ki lists abhi bhi change ho sakti hain. Har mutable layer copy karo.",
  "brief": "Implement static Map<String,List<String>> freeze(Map<String,List<String>> input). Reject nulls and publish an unmodifiable snapshot isolated from later edits.",
  "hints": [
    "Which objects does a shallow map copy still share?",
    "Snapshot each value list, then freeze the new map."
  ],
  "solution": "static Map<String,List<String>> freeze(Map<String,List<String>> input){\n  var result=new HashMap<String,List<String>>();\n  input.forEach((k,v)->result.put(k,List.copyOf(v)));\n  return Map.copyOf(result);\n}",
  "why": "Immutable strings can be shared safely. Work and space scale with groups plus roles. For frequent updates consider versioned immutable snapshots.",
  "change": "Readers need encounter order of groups. What can preserve it?",
  "choices": [
    "Assume Map.copyOf preserves order",
    "Wrap a private populated LinkedHashMap in an unmodifiable view",
    "Use a HashSet of names"
  ],
  "answer": 1,
  "feedback": "Keep the ordered backing map private and never mutate it after publication. Map.copyOf promises no particular iteration order."
},
{
  "id": "purge",
  "topic": "java:iteration",
  "ref": "java-iteration@1",
  "title": "Drain expired sessions",
  "bridge": "Iterator ka cursor aur collection ek hi modification protocol follow karein. Remove ke baad next entry skip mat karo.",
  "brief": "Implement static int purge(LinkedList<Long> expiry,long now). Remove every value at or before now in place. Return the removal count. Preserve survivor order.",
  "hints": [
    "Adjacent expired entries expose index skipping.",
    "Call iterator.remove after a matching next."
  ],
  "solution": "static int purge(LinkedList<Long> expiry,long now){\n  int removed=0;\n  for(var it=expiry.iterator();it.hasNext();){\n    if(it.next()<=now){it.remove();removed++;}\n  }\n  return removed;\n}",
  "why": "Linked list iterator removal unlinks the current node without a fresh search. This pass is linear with constant extra space. removeIf plus a size difference is another option.",
  "change": "The collection changes to ArrayList with many early removals. What avoids repeated tail shifts on OpenJDK 21?",
  "choices": [
    "Remove by value in a loop",
    "Restart the iterator after each deletion",
    "Use the bulk removeIf implementation"
  ],
  "answer": 2,
  "feedback": "ArrayList can mark matches and compact survivors in bulk. This optimization is implementation-specific."
},
{
  "id": "policy",
  "topic": "java:lambdas",
  "ref": "java-lambdas-and-optional@1",
  "title": "Compose validation rules",
  "bridge": "Pehle cheap validation karo. Failed input ke liye expensive remote check chalna hi nahi chahiye.",
  "brief": "Implement static Predicate<String> policy(Predicate<String> remote). Reject null and blank input. Run remote once only for valid input and propagate its exceptions.",
  "hints": [
    "The remote call must be deferred until test.",
    "Use Predicate.and after a local nonblank check."
  ],
  "solution": "static java.util.function.Predicate<String> policy(java.util.function.Predicate<String> remote){\n  java.util.function.Predicate<String> valid=s->s!=null && !s.isBlank();\n  return valid.and(remote);\n}",
  "why": "and is short-circuiting. The predicate captures the remote reference. A named validator is easier to test when multiple failure explanations are required.",
  "change": "Remote authorization now changes during the request. Should you cache a successful result indefinitely?",
  "choices": [
    "No, define a bounded validity and revocation policy",
    "Yes, lambdas are always pure",
    "Yes, captured references freeze state"
  ],
  "answer": 0,
  "feedback": "The function can observe external state. An effectively final reference does not make its target immutable."
},
{
  "id": "budget",
  "topic": "java:scope",
  "ref": "java-values-and-methods@1",
  "title": "Reset the batch accumulator",
  "bridge": "Har batch ka subtotal loop ke andar declare karo. Pichle batch ki value next batch mein nahi jaani chahiye.",
  "brief": "Write static long[] sums(int[][] batches). Return a subtotal per row, zero for empty rows. Accept negative adjustments. Preserve input.",
  "hints": [
    "Trace two consecutive nonempty batches.",
    "Declare the accumulator at the narrowest lifetime that covers one inner loop."
  ],
  "solution": "static long[] sums(int[][] batches){\n  long[] result=new long[batches.length];\n  for(int i=0;i<batches.length;i++){\n    long subtotal=0;\n    for(int n:batches[i]) subtotal+=n;\n    result[i]=subtotal;\n  }\n  return result;\n}",
  "why": "Each outer iteration starts a fresh subtotal. Time scales with rows plus entries. Directly accumulating into result[i] also works.",
  "change": "A request total must survive the outer loop. Where should it live?",
  "choices": [
    "In each inner loop",
    "As a static field",
    "In a method local outside both loops"
  ],
  "answer": 2,
  "feedback": "The method invocation owns a request total. Static storage couples requests."
},
{
  "id": "grid",
  "topic": "java:reference-copy",
  "ref": "java-values-and-methods@1",
  "title": "Snapshot warehouse counts",
  "bridge": "Outer array clone karne se rows share hoti hain. Har row ka alag copy chahiye.",
  "brief": "Implement static int[][] snapshot(int[][] grid) for ragged non-null rows. Isolate each returned row from the source and from other rows, even when input aliases a row.",
  "hints": [
    "Check object identity at both levels.",
    "Allocate an outer array and clone each occurrence separately."
  ],
  "solution": "static int[][] snapshot(int[][] grid){\n  int[][] result=new int[grid.length][];\n  for(int i=0;i<grid.length;i++) result[i]=grid[i].clone();\n  return result;\n}",
  "why": "The outer array holds references. Each inner clone copies primitive values. This takes space and time proportional to rows plus cells. An immutable representation can share unchanged rows.",
  "change": "Cells now contain mutable Item objects. Does cloning every row isolate item edits?",
  "choices": [
    "No, copy each mutable cell or project immutable data",
    "Yes, clone is recursive",
    "Only when rows are square"
  ],
  "answer": 0,
  "feedback": "Cloning an object array copies references. Choose whether a snapshot must preserve shared identity."
},
{
  "id": "once",
  "topic": "java:method-calls",
  "ref": "java-values-and-methods@1",
  "title": "Evaluate a quote exactly once",
  "bridge": "Method ko do baar call karne se price badal sakta hai. Result ko local mein capture karo.",
  "brief": "Write static int quote(IntSupplier source, int cap). Reject negative cap before consulting source. Fetch once and return the lower of quote and cap. Propagate supplier failures.",
  "hints": [
    "The supplier may return a different price each call.",
    "Validate first and use Math.min with one getAsInt call."
  ],
  "solution": "static int quote(java.util.function.IntSupplier source,int cap){\n  if(cap<0) throw new IllegalArgumentException();\n  return Math.min(source.getAsInt(),cap);\n}",
  "why": "The argument is evaluated before Math.min executes. One supplier call bounds the effect. A temporary local makes auditing easy.",
  "change": "Should quote(load(),cap) with an int overload validate cap before load runs?",
  "choices": [
    "Yes",
    "No, arguments evaluate before entering the overload",
    "Only if load is static"
  ],
  "answer": 1,
  "feedback": "Use a deferred supplier or validate in the caller before performing expensive work."
},
{
  "id": "tier",
  "topic": "java:null",
  "ref": "java-values-and-methods@1",
  "title": "Distinguish disabled and missing limits",
  "bridge": "Map mein key missing hai ya explicitly null hai? Dono ka business meaning pehle decide karo.",
  "brief": "Implement static int limit(Map<String,Integer> config,String id). Missing key means 10, present null disables access with 0. Keep explicit numbers. Input is stable during the call.",
  "hints": [
    "get alone cannot distinguish these two states.",
    "Use getOrDefault and keep its result boxed until after a null check."
  ],
  "solution": "static int limit(Map<String,Integer> config,String id){\n  Integer n=config.getOrDefault(id,10);\n  return n==null?0:n;\n}",
  "why": "getOrDefault preserves a present null. With a hash map the expected lookup cost is constant. An explicit configuration type can encode all states without null.",
  "change": "You migrate to ConcurrentHashMap. How should disabled accounts be stored?",
  "choices": [
    "A null value",
    "A null key",
    "An explicit value such as zero or a separate status"
  ],
  "answer": 2,
  "feedback": "ConcurrentHashMap rejects null keys and values. Use a documented sentinel or a value object."
},
{
  "id": "unicode",
  "topic": "java:strings",
  "ref": "java-strings@1",
  "title": "Truncate a user label safely",
  "bridge": "Emoji kabhi do char units leta hai. Cut ka index code points se nikalo warna aadha pair bach sakta hai.",
  "brief": "Implement static String prefix(String text,int max) for well-formed Unicode input. Retain at most max code points. Reject negative max. Never split a surrogate pair.",
  "hints": [
    "length counts UTF-16 units.",
    "Advance by Character.charCount of the code point at the current offset."
  ],
  "solution": "static String prefix(String text,int max){\n  if(max<0) throw new IllegalArgumentException();\n  int end=0;\n  for(int i=0;i<max && end<text.length();i++)\n    end+=Character.charCount(text.codePointAt(end));\n  return text.substring(0,end);\n}",
  "why": "Work is proportional to the retained prefix. Another approach is to bound the count then call offsetByCodePoints. Neither guarantees whole user-perceived characters.",
  "change": "A family emoji must remain one visible unit. What do you need?",
  "choices": [
    "Grapheme cluster boundaries",
    "UTF-8 byte indices",
    "String.intern"
  ],
  "answer": 0,
  "feedback": "A grapheme can span several code points. Choose a Unicode segmentation policy and test combining sequences."
},
{
  "id": "load",
  "topic": "java:exceptions",
  "ref": "java-exceptions-and-resources@1",
  "title": "Diagnose a malformed file import",
  "bridge": "Input ki encoding galat hai toh partial count publish mat karo. Original exception ko cause mein preserve karo.",
  "brief": "Implement static long count(java.nio.file.Path file). Read UTF-8 lines incrementally, count nonblank rows and close the reader on every path. Wrap any IOException in UncheckedIOException including the path. No partial result.",
  "hints": [
    "Avoid reading the whole file. Malformed bytes may fail during reading.",
    "Use Files.newBufferedReader and readLine inside try-with-resources."
  ],
  "solution": "static long count(java.nio.file.Path file){\n  try(var in=java.nio.file.Files.newBufferedReader(file,java.nio.charset.StandardCharsets.UTF_8)){\n    long n=0;\n    for(String line;(line=in.readLine())!=null;) if(!line.isBlank()) n++;\n    return n;\n  } catch(IOException ex) { throw new UncheckedIOException(file.toString(),ex); }\n}",
  "why": "The reader decodes incrementally. Memory still depends on the longest line. Preserve the cause for diagnostics. Files.lines also needs closure and may wrap traversal failures.",
  "change": "One hostile line can exceed memory. What enforces a real limit?",
  "choices": [
    "Use a larger heap only",
    "Count decoded characters in bounded chunks before constructing full lines",
    "Check readLine().length after allocation"
  ],
  "answer": 1,
  "feedback": "Limit record size while consuming chunks. Preserve decoder state across byte boundaries."
},
{
  "id": "publish",
  "topic": "java:memory-model",
  "ref": "java-thread-visibility-and-synchronization@1",
  "title": "Publish a routing snapshot",
  "bridge": "Pehle poori routing table ready karo. Phir ek volatile reference se publish karo taaki reader ko half update na mile.",
  "brief": "Write class Routes with void replace(Map<String,String> next) and Map<String,String> read(). Readers see an immutable whole snapshot, initially empty. Reject null entries. Caller does not mutate input during copying.",
  "hints": [
    "Avoid clear then putAll on the live table.",
    "Build an immutable copy before one volatile write."
  ],
  "solution": "static final class Routes {\n  private volatile Map<String,String> current=Map.of();\n  void replace(Map<String,String> next){ current=Map.copyOf(next); }\n  Map<String,String> read(){ return current; }\n}",
  "why": "A volatile write publishes earlier copy construction to a subsequent read. Immutable strings prevent later element races. Replacement costs linear work for a mutable map. Readers capture once per operation.",
  "change": "Two writers must each add one independent entry without losing the other. Is volatile replacement enough?",
  "choices": [
    "Yes",
    "No, serialize updates or use a CAS retry around immutable copies",
    "Only if keys differ"
  ],
  "answer": 1,
  "feedback": "Both writers could derive from the same old snapshot. Coordinate the whole read-modify-write."
},
{
  "id": "bounds",
  "topic": "oop:constructors",
  "ref": "java-classes-and-records@1",
  "title": "Validate a retry window",
  "bridge": "Object bante hi valid hona chahiye. Sab constructors ko ek validation path par lao.",
  "brief": "Implement final class Window with Window(int low,int high), Window(int high) defaulting low to zero, and int width() returning high minus low. Require 0 <= low <= high.",
  "hints": [
    "Validation must run for both entry points.",
    "Delegate the short constructor with this(0, high)."
  ],
  "solution": "static final class Window {\n  private final int low,high;\n  Window(int high){ this(0,high); }\n  Window(int low,int high){\n    if(low<0 || high<low) throw new IllegalArgumentException();\n    this.low=low; this.high=high;\n  }\n  int width(){return high-low;}\n}",
  "why": "One validated constructor centralizes invariants. Equal endpoints represent an empty window. A record with a compact constructor can also model this value.",
  "change": "Construction now needs a remote policy lookup. How avoid exposing a partially initialized object?",
  "choices": [
    "Register this before the call",
    "Call an override from the constructor",
    "Fetch policy in a factory, then construct a validated value"
  ],
  "answer": 2,
  "feedback": "Keep effects outside construction and publish only after validation succeeds."
},
{
  "id": "wallet",
  "topic": "oop:encapsulation",
  "ref": "java-classes-and-records@1",
  "title": "Protect a debit invariant",
  "bridge": "Balance ka setter dene se validation har caller par chali jaati hai. Debit ka rule wallet ke andar rakho.",
  "brief": "Create single-owner Wallet(long initial) with boolean debit(long n) and long balance(). Reject negative initial balance by exception. Refuse nonpositive or excessive debits with false and leave state unchanged.",
  "hints": [
    "Do not subtract before validating.",
    "Compare against the available amount before changing the private field."
  ],
  "solution": "static final class Wallet {\n  private long balance;\n  Wallet(long initial){ if(initial<0) throw new IllegalArgumentException(); balance=initial; }\n  boolean debit(long n){\n    if(n<=0 || n>balance) return false;\n    balance-=n; return true;\n  }\n  long balance(){return balance;}\n}",
  "why": "One operation owns validation and mutation in constant time. A value-object approach can return a replacement balance. This single-thread contract supplies no distributed locking.",
  "change": "A client retries the same successful debit after a lost response. What prevents another deduction?",
  "choices": [
    "An idempotency record committed with the debit",
    "A private balance field alone",
    "Making debit final"
  ],
  "answer": 0,
  "feedback": "Use a stable request identity and compare the repeated payload. Encapsulation cannot detect retries without such a key."
},
{
  "id": "fake",
  "topic": "oop:interfaces",
  "ref": "java-interfaces-and-composition@1",
  "title": "Test the notification boundary",
  "bridge": "Fake sender call count record karega. Failure ko swallow karne wala implementation test mein pakda jaana chahiye.",
  "brief": "Write static void verify(Delivery d) as a contract test. Delivery.deliver(Sender s) must call s.send() once and propagate the same IllegalStateException. Both methods return void. Define both interfaces. Throw AssertionError for a swallowed, replaced or repeated failure.",
  "hints": [
    "Use a fake throwing one prebuilt exception. Count calls independently.",
    "Catch RuntimeException and compare object identity. Check after the catch even when nothing was thrown."
  ],
  "solution": "interface Sender { void send(); }\ninterface Delivery { void deliver(Sender s); }\nstatic void verify(Delivery d){\n  var failure=new IllegalStateException();\n  int[] calls={0}; RuntimeException seen=null;\n  try{ d.deliver(()->{calls[0]++;throw failure;}); }\n  catch(RuntimeException ex){seen=ex;}\n  if(seen!=failure || calls[0]!=1) throw new AssertionError();\n}",
  "why": "A fake makes failure deterministic. Checking identity detects a wrapper that obscures the promised exception. A unit-test framework could use assertThrows, assertSame and a separate call-count assertion.",
  "change": "A retrying implementation is introduced. Can it satisfy this same one-call contract on a failure?",
  "choices": [
    "Always",
    "No, expose a separate retry contract",
    "Only with a subclass"
  ],
  "answer": 1,
  "feedback": "A retry changes observable side effects. Specify which failures are retryable and how duplicates are controlled."
},
{
  "id": "route",
  "topic": "oop:dispatch",
  "ref": "java-interfaces-and-composition@1",
  "title": "Dispatch a format without type checks",
  "bridge": "Reference ka type interface hai. Actual formatter runtime par apna override chalayega.",
  "brief": "Define interface Format with String render(int id), Text producing T plus the ID and Html producing H plus the ID. Implement static List<String> renderAll(List<Format> formats,int id) preserving order, with no type tests.",
  "hints": [
    "Keep render on the shared contract.",
    "Invoke the same instance method for each element."
  ],
  "solution": "interface Format { String render(int id); }\nstatic class Text implements Format {public String render(int id){return \"T\"+id;}}\nstatic class Html implements Format {public String render(int id){return \"H\"+id;}}\nstatic List<String> renderAll(List<Format> formats,int id){\n  return formats.stream().map(f->f.render(id)).toList();\n}",
  "why": "The declared interface selects the signature and runtime dispatch selects the implementation. One pass is sufficient. A loop avoids stream machinery.",
  "change": "A subclass of Text adds render(Integer) without overriding render(int). Which runs through Format with an int?",
  "choices": [
    "The Integer overload",
    "Neither",
    "Inherited render(int)"
  ],
  "answer": 2,
  "feedback": "Overload resolution uses the declared types before runtime dispatch. Use @Override on intended overrides."
},
{
  "id": "result",
  "topic": "oop:sealed-models",
  "ref": "java-enums-and-sealed-models@1",
  "title": "Handle every import result",
  "bridge": "Result ke har possible type ka decision likho. Naya subtype aaye toh compiler missing branch dikhayega.",
  "brief": "Define sealed Result with records Saved(int id) and Invalid(String reason). Implement static int status(Result r) using Java 21 record patterns. Return 201 for Saved, 422 for Invalid and 400 for null. Avoid default.",
  "hints": [
    "Handle a missing result explicitly.",
    "Use an exhaustive switch expression on the sealed interface."
  ],
  "solution": "sealed interface Result permits Saved,Invalid {}\nrecord Saved(int id) implements Result {}\nrecord Invalid(String reason) implements Result {}\nstatic int status(Result r){\n  return switch(r){\n    case null -> 400;\n    case Saved(int id) -> 201;\n    case Invalid(String reason) -> 422;\n  };\n}",
  "why": "Closed alternatives make missing cases visible at recompilation. Dispatch has no application-level scan. An open extension ecosystem might instead own behavior inside implementations.",
  "change": "A new Pending subtype is permitted and the entire source is rebuilt. What happens to this switch?",
  "choices": [
    "It stops compiling until Pending is covered",
    "It returns 400",
    "The null arm covers Pending"
  ],
  "answer": 0,
  "feedback": "Null handling and exhaustiveness are independent. Include a pending policy and an acceptance test."
},
...productionWork,
];
// Each fault probes a different failure mode from the design follow-up.
const faults:Record<string,[string,string,string[],number,string]>={
 ...productionFaults,
 labels:["Lost delimiter","A joiner deletes its last separator with deleteCharAt(length()-1). What happens when all records are skipped?",["Empty text","Index failure","One separator"],1,"The index is -1. Emit separators only between accepted records."],
 fallback:["Nested absence","lookup returns Optional<User>. What type does Optional<String>.map(this::lookup) produce for a compatible instance method?",["Optional<User>","User","Optional<Optional<User>>"],2,"map wraps the result. Use flatMap to propagate absence from either stage."],
 plugin:["Poisoned startup","A class initializer throws RuntimeException. A later active use of that same failed class in the same loader does what?",["Throws NoClassDefFoundError","Retries initialization","Returns default fields"],0,"The runtime marks the class erroneous. Trace the original initialization failure rather than assuming a missing file."],
 abort:["Vanishing cancellation","A worker calls Thread.interrupted() twice in succession after one interrupt. No other signals occur. Results?",["true then true","true then false","false then true"],1,"The static method tests and clears the flag. Use isInterrupted to observe without clearing."],
 meter:["Duplicate meters","A map lookup uses getOrDefault(key,new Meter()).record(1) on an absent key. The next lookup still misses. Why?",["The default value is never inserted","Private fields prevent insertion","record returns a primitive"],0,"getOrDefault returns the fallback without modifying the map. Use computeIfAbsent with an appropriate concurrency policy."],
 digest:["Leaking a digest","A developer removes the accessor clone while keeping the constructor clone. A caller mutates the returned array after insertion into HashMap. What may fail?",["Compilation","Array indexing","Lookup because the key hash changed"],2,"A record reference is final but array elements can change. Prevent callers from acquiring the internal array."],
 archive:["Accidental overload","A concrete parent defines rows(List<String>); a subclass defines rows(ArrayList<String>). A parent-typed reference invokes rows with an ArrayList. Which implementation runs?",["Child","Parent","A cast error"],1,"The different parameter type creates an overload. Use @Override to catch a signature mismatch."],
 lifecycle:["Unknown status","A partner sends lower-case paid. What does State.valueOf with that exact input do for constant PAID?",["Throws IllegalArgumentException","Returns PAID","Returns null"],0,"valueOf requires an exact name. Define an explicit wire mapping and an unknown-value policy."],
 variance:["A broken sink", "A helper writes 1 to List<? extends Number>. What fails?", ["Compilation", "Only execution", "Nothing"], 0, "The list could hold only Double. Use a consumer bound for writes."],
 imports:["Batch overwrite", "A plain put replaces the amount before comparing. Which amount survives a conflict?", ["First", "Last", "Both"], 1, "Inspect the prior mapping or use putIfAbsent before accepting a new value."],
 rank:["Missing tickets", "A TreeSet compares priority only. After two different same-priority tickets, what size?", ["2", "0", "1"], 2, "Comparator zero defines equivalence for a sorted set. Include the identity tie-breaker."],
 freeze:["Nested alias", "A caller uses Map.copyOf alone then clears an original roles list. What does the copied map show?", ["An empty list", "Old values", "A missing key"], 0, "The copied map still holds the same list. Structural immutability does not recursively freeze values."],
 purge:["Double delete", "Calling remove twice after one successful next on a LinkedList iterator produces what?", ["No effect", "IllegalStateException", "An extra deletion"], 1, "A second remove requires a new successful next call."],
 policy:["Eager check", "Replacing && with & when the first predicate is false has what effect?", ["No change", "The second predicate is skipped", "The remote check still runs"], 2, "Both operands of & are evaluated. Verify the negative path with a counting fake."],
 budget:["Branch assignment", "A local long x is assigned only inside if(flag) then returned on both paths. What happens?", ["Compilation fails", "Defaults to zero", "Throws on false"], 0, "A local must be definitely assigned on every path before reading it."],
 grid:["Caller still sees old grid", "A helper assigns grid=snapshot(grid) to its parameter and returns void. Which variable changes?", ["Caller variable", "Parameter only", "Both"], 1, "Java copies the reference into a parameter. Return the replacement and assign it at the caller."],
 once:["Price drift", "A conditional calls getAsInt to compare and again on the accepted branch. The source returns 4 then 11, cap 5. What escapes?", ["4", "5", "11"], 2, "The first result is discarded. Use the same sample for validation and return."],
 tier:["Default bypassed", "What does Optional.ofNullable(config.get(id)).orElse(10) yield for an explicitly disabled account?", ["10", "0", "null"], 0, "The Optional loses the distinction between absence and an explicit null."],
 unicode:["Wrong transport limit", "Can a ten-code-point label exceed ten UTF-8 bytes?", ["Never", "Yes", "Only with malformed input"], 1, "UTF-8 uses variable-width encoding. Enforce a byte budget using the actual encoder."],
 load:["Missing diagnostics", "A wrapper uses new RuntimeException(ex.getMessage()). What is lost?", ["Nothing", "Only the file name", "The original exception chain"], 2, "Use a constructor with the cause. Separate sanitized user messages from diagnostic logs."],
 publish:["Mixed versions", "A reader calls read() twice around a replacement. Can it combine old and new routes?", ["Yes", "No", "Only with nulls"], 0, "Capture one reference before related lookups. Each individual read can be correct yet observe a different version."],
 bounds:["Silent default", "A constructor has a non-final field high and writes high=high with a same-named parameter. The parameter is 8. What is the field?", ["0", "8", "Compilation always fails"], 0, "Both names resolve to the parameter. Qualify the field with this or use a final field."],
 wallet:["Negative debit", "A guard checks only n>balance. With balance 5 and n=-2 what does subtraction do?", ["Rejects", "Raises balance to 7", "Sets balance to 3"], 1, "Reject nonpositive debits before subtraction. Check that every refusal leaves the state unchanged."],
 fake:["Disabled checks", "A developer replaces the explicit AssertionError with a Java assert statement. What happens in a JVM with assertions disabled?", ["It still checks", "Compilation fails", "The assert condition is skipped"], 2, "Tests must fail reliably without relying on optional JVM assertion flags."],
 route:["Reduced access", "A concrete class implements render with package-private visibility. What happens?", ["Compile error", "Hidden dispatch", "Runtime access error"], 0, "An implementation cannot reduce the visibility of the public interface method."],
 result:["Invalid direct subtype", "A new class implements Result without appearing in the explicit permits list. When does it fail in a source rebuild?", ["Only on the first switch", "At compile time", "Never"], 1, "A sealed type controls direct implementors. Each permitted direct subtype must also follow the sealing rules."],
 stock:["Missing stock vanishes","A compute callback returns null for a present SKU at zero. The inventory report now omits that SKU. What preserves a known zero while leaving an absent SKU absent?",["Return the old value when absent or exhausted","Return null only for zero","Return 0 for every absent key"],0,"A null result removes a mapping. Returning the original value preserves zero and leaves a missing key unmapped."],
 revenue:["Merge overflow","A sequential import uses Long::sum. A customer has Long.MAX_VALUE cents and receives one more cent. What happens and how should the import reject it?",["It throws automatically","It wraps to Long.MIN_VALUE. Use Math.addExact","It saturates at Long.MAX_VALUE"],1,"Integer overflow wraps without an exception for ordinary addition. Checked addition signals the first unrepresentable running total."],
 notify:["Lost failure","An audit wrapper calls next.send inside try and returns from finally. The provider throws but checkout marks delivery successful. What must change?",["Catch and discard the error","Return earlier from finally","Remove the return and keep cleanup from masking the original failure"],2,"A finally block that completes abruptly can replace the pending exception. Cleanup must preserve the original delivery outcome."],
 reader:["Closing in the wrong order","Resources A then B are opened in a single try header. The body succeeds and both close methods throw distinct IOExceptions. Which failure is primary?",["A, with B suppressed","B, with A suppressed","Only the body can fail"],1,"Resources close in reverse declaration order. B fails first and A is still closed. Inspect B.getSuppressed() for A."],
 evict:["Eviction off by one","A cache should retain two entries. Its removeEldestEntry returns size() >= 2. After inserting A then B, which entries remain?",["Only B","Only A","Both"],0,"The callback runs after insertion. Size two already triggers removal of A. Test size() > limit to allow the full capacity."],
 payroll:["Stream already consumed","An export calls count() and then filter(...) on the same stream. What repair also works for a one-shot source?",["Call parallel() after count","Call sequential() after count","Collect the needed summary in one traversal"],2,"A terminal operation consumes the pipeline. Request a fresh stream only when the source supports replay. Otherwise aggregate in one pass."],
 tenant:["Array identity","A record Key(byte[] id) uses generated equality. Two keys contain separate arrays with identical bytes. Why does lookup miss?",["Record components are ignored","Arrays use identity equality. Use immutable content with matching equals and hashCode","Map keys must be interned"],1,"Record equality uses the component equality contract. Snapshot and compare bytes by content and compute a consistent hash, or store an immutable encoding."],
 worker:["Pool starvation","The only worker submits a child to the same single-thread executor and waits on child.get(). No timeout or cancellation is configured. Why is there no progress?",["The child is queued behind the blocked parent","Submission always runs the child inline","Future.get cancels queued work"],0,"The waiting task holds the only worker. Run the dependency inline or use nonblocking composition that releases the worker."],
 template:["Constructor callback","Importer calls parse from its constructor. An override accesses a field initialized to a new list in the subclass declaration. Why can this throw?",["Protected methods cannot be overridden","The compiler skips the override","Dynamic dispatch reaches the subclass before its field initializer runs"],2,"During superclass construction a subclass reference field can still be null. Avoid overridable callbacks until construction finishes."],
 port:["Double authorization","A service logs port.approve(n) and returns port.approve(n). A payment is authorized twice. What preserves the decision while fixing the call count?",["Synchronize checkout","Store the first result and log and return that value","Catch the second exception"],1,"Two evaluations invoke the side effect twice even on one thread. Assert exactly one port call with a counting fake."],
 discount:["Overflow before widening","An int cents holds 1,500,000,000. Why can long d = cents * 10 / 100 produce the wrong discount?",["The multiplication uses int before assignment. Start with a long operand","Division always rounds up","Assignment truncates long to int"],0,"Promote before multiplication for this int input, or divide by ten here. Widening after overflow cannot recover lost bits."],
 shipment:["Shared state","Tests create shipments A and B. After cancelling A, B also refuses dispatch. The implementation declares private static State state. Which change isolates them?",["Add volatile","Synchronize cancel","Make the state an instance field"],2,"A static field belongs to the class, so both objects see the same value. Test two instances and both action orders."],
 window:["Skipped values","A for loop increments i in its update and also increments i in the body on zero. What total does it compute for [0, 7, 3]?",["10","3","0"],1,"The extra increment skips index one. Keep exactly one increment per element, including the zero and continue paths."],
};

export const workIds=(w:Case)=>["implement-"+w.id,"change-"+w.id,"repair-"+w.id];
export function workFor(ref:string,id:string) {
  return work.find(w=>w.ref===ref && workIds(w).includes(id));
}
export function task(w:Case,id:string):Exercise {
  if(id.startsWith("repair-")) {
    const [title,prompt,options,key,explanation]=faults[w.id];
    return {title,prompt,options,mode:"choice",expected:options[key],explanation,recallPrompt:prompt,recallAnswer:explanation};
  }
  return id.startsWith("change-") ? {
    title:w.title+" · Changed constraint",mode:"choice",prompt:w.change,options:w.choices,
    expected:w.choices[w.answer],explanation:w.feedback,recallPrompt:w.change,recallAnswer:w.feedback,
  } : {
    title:w.title,mode:"response",prompt:w.brief,explanation:w.why,source:w.source,solutionSource:w.solution+(w.junit?"\n\n"+w.junit:"")
  };
}

