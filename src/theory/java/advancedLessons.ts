import {runtimeLessons} from "./runtimeLessons";

export type Lesson = {
  title:string;
  use:string;
  example:string;
  output:string;
  reason:string;
  trap:string;
  hinge:string;
  interview:string;
  follow:string;
  next?:{label:string;href:string};
  trace?:{label:string;inputs:readonly string[];frames:(option:number)=>string[]};
};

export const advancedLessons: Readonly<Partial<Record<string,Lesson>>> = {
  ...runtimeLessons,
  "oop:constructors":{
    title:"Constructor chaining and initialization",
    use:"Trace construction before introducing inheritance into an order model. Understand class initialization, then per-instance initialization and constructor chaining.",
    example:`class Base {
    static { System.out.print("class "); }
    int count = mark("base-field");
    Base(int seed) { count = seed; mark("base-body"); }
    static int mark(String s) { System.out.print(s + " "); return 0; }
}
class Child extends Base {
    int limit = mark("child-field");
    Child() { this(2); mark("child-default"); }
    Child(int n) { super(n); limit = n; mark("child-body"); }
}
// Inside main
new Child();`,
    output:"class base-field base-body child-field child-body child-default",
    reason:"On first active use, classes initialize superclass-first. With Java 21, an explicit this(...) or super(...) call starts the constructor body. Instance fields begin with default values. Base field initializers run before its body and Child initializers run after the Base constructor returns. this(...) delegates and does not rerun the field initializers.",
    trap:"Calling an override from Base's constructor can observe Child's default field values. Avoid exposing this or invoking overridable behavior before initialization finishes.",
    hinge:"Pehle parent ka hissa initialize hota hai. Child ke fields ready hone se pehle override call karoge toh default values dikh sakti hain.",
    interview:"Constructor chaining centralizes invariants. Initialization follows superclass-first order, and runtime dispatch remains active during construction.",
    follow:"What changes on the second allocation, and how do you test it?",
    trace:{label:"Construction path",inputs:["First new Child()","Second new Child(5)"],frames:i=>[
      i ? "Base is already initialized. Allocate a fresh Child with count and limit initially zero." : "Initialize Base once, then allocate a Child with count and limit initially zero.",
      i ? "Child(5) calls super(5)." : "Child() delegates to Child(2), which calls super(2).",
      "Base's field initializer runs just before the Base constructor body.",
      `Base sets count to ${i?5:2} and returns.`,
      `Child's field initializer runs, then its constructor sets limit to ${i?5:2}.`,
      i ? "Construction finishes." : "The delegating constructor resumes and finishes.",
    ]},
  },
  "oop:encapsulation":{
    title:"Access and package boundaries",
    use:"Choose who can construct, inspect and change a domain object.",
    example:`package inventory;
public class Stock {
    private int units;
    int internalCount() { return units; }  // package access
    public boolean reserve(int n) {
        if (n <= 0 || n > units) return false;
        units -= n;
        return true;
    }
}`,
    output:"A new Stock rejects reserve(1). A caller in a different package cannot call internalCount().",
    reason:"private keeps fields behind class operations. Package access has no keyword and allows collaborating classes in the same package. protected adds subclass access with receiver restrictions outside the declaring package. public is subject to enclosing type and module accessibility.",
    trap:"A public getter that returns a mutable internal collection still permits outside mutation. Use a copy or a domain operation depending on the ownership promise.",
    hinge:"Field private karna start hai. Agar getter wahi mutable object de de, caller phir bhi andar ka data badal sakta hai.",
    interview:"Encapsulation protects invariants through operations and ownership. Visibility modifiers define access boundaries.",
    follow:"How would you provide a reporting snapshot while inventory stays editable?",
  },
  "oop:dispatch":{
    title:"Overloads, overrides and interface defaults",
    use:"Trace call selection before designing a pluggable notification route.",
    example:`interface Route { default String send() { return "default"; } }
class Mail implements Route {
    @Override public String send() { return "mail"; }
}
static String choose(Route r) { return "route"; }
static String choose(Mail m) { return "specific"; }
// Inside main
Route route = new Mail();
System.out.println(choose(route) + " " + route.send());`,
    output:"route mail",
    reason:"The compiler selects the overload from the declared argument type Route. Runtime dispatch chooses Mail.send() for the selected instance signature. Static methods are hidden, and fields are resolved by declared type. An inherited concrete class method takes precedence over a matching default.",
    trap:"Two unrelated interfaces can contribute conflicting defaults. Resolve them with an override, optionally calling InterfaceName.super.method().",
    hinge:"Kaunsa signature choose hua aur kaunsa method body chala, dono alag sawaal hain.",
    interview:"Overloading is compile-time signature selection. Overriding dispatches a selected instance method on the runtime receiver.",
    follow:"Would changing only the variable declaration change the output? Which half?",
  },
  "oop:composition":{
    title:"Model independent behavior with composition",
    use:"Vary notification delivery and auditing independently. A subtype should preserve callers' expectations for its parent.",
    example:`interface Send { void deliver(String text); }
final class AuditSend implements Send {
    private final Send target;
    AuditSend(Send target) { this.target = target; }
    public void deliver(String text) {
        target.deliver(text);
        System.out.println("audit " + text);
    }
}
// Inside main
new AuditSend(System.out::println).deliver("receipt");`,
    output:"receipt, then audit receipt on the next line",
    reason:"The wrapper implements the same narrow interface while delegating the actual transport. The application depends on the interface it needs. This makes test substitution and separation of audit from sending practical.",
    trap:"Changing a delegate to retry may repeat observable downstream effects. Document idempotency and preserve exception and timing expectations when refactoring.",
    hinge:"Transport aur audit alag zimmedari hain. Wrapper caller ka contract rakhte hue behavior jodta hai.",
    interview:"Use composition to combine behavior with independent change. Use inheritance when the subtype preserves the parent's contract.",
    follow:"Which tests detect a refactor that now sends twice or swallows a failure?",
  },
  "oop:records":{
    title:"Value identity and record-key ownership",
    use:"Establish the immutable key before using it in HashMap and grouped stream examples.",
    example:`record InvoiceKey(String tenant, int number) {}
var receipts = new java.util.HashMap<InvoiceKey,String>();
receipts.put(new InvoiceKey("east",42),"received");
System.out.println(receipts.get(new InvoiceKey("east",42)));`,
    output:"received",
    reason:"The record declares a fixed set of final components with generated accessors, equality and hashing. Here the components have stable value semantics. With mutable components, use immutable projections or copy at construction and when exposing the value.",
    trap:"Arrays have identity-based equals by default. A record containing byte[] needs defensive copies and explicit Arrays.equals and Arrays.hashCode if content identity is required.",
    hinge:"Record ke components ka reference final hota hai. Andar ka array phir bhi change ho sakta hai.",
    interview:"Use immutable components for a stable composite key. Define matching equality and hashing when the component's own semantics differ from your domain.",
    follow:"What should happen when two tenants issue the same external receipt number?",
  },
  "oop:abstract-types":{
    title:"Abstract bases and narrow interfaces",
    use:"Select a mechanism for enforcing a cleanup lifecycle or allowing unrelated implementations of the same behavior.",
    example:`interface Sender { void send(String message); }
abstract class CheckedSender implements Sender {
    public final void send(String message) {
        if (message.isBlank()) throw new IllegalArgumentException();
        deliver(message);
    }
    protected abstract void deliver(String message);
}`,
    output:"An empty message throws before deliver runs. A nonblank message delegates to the subclass implementation.",
    reason:"An abstract base can hold state and force a procedure around a subclass hook. An interface describes behavior across otherwise unrelated types and can supply default methods.",
    trap:"Making a broad base type mandatory to obtain logging couples clients to a lifecycle they may not need. A wrapper around a narrow interface can be easier to substitute.",
    hinge:"Abstract base se ek fixed algorithm enforce kar sakte ho. Interface se sirf behavior ka contract share karte ho.",
    interview:"I choose an abstract base for shared state or an enforced template and a narrow interface for substitution across types.",
    follow:"How would you add audit logging without changing third-party subclasses?",
  },
  "oop:sealed-models":{
    title:"Enums, records and sealed outcomes",
    use:"Model a stable set of response shapes and give each branch explicit data.",
    example:`sealed interface Result permits Sent, Retry {}
record Sent(String receiptId) implements Result {}
record Retry(int seconds) implements Result {}
static String message(Result r) {
    return switch (r) {
        case Sent s -> s.receiptId();
        case Retry t -> "retry in " + t.seconds();
    };
}`,
    output:"message(new Retry(3)) returns retry in 3.",
    reason:"An enum offers a fixed set of instances, while a sealed hierarchy controls permitted subclasses, which can carry different data. The compiler can check this Java 21 switch for exhaustiveness over the known alternatives.",
    trap:"Persist neither positional enum ordinals nor implicit ordering of permitted types. Define stable external codes and a policy for unknown versions.",
    hinge:"Sent aur Retry ki fields alag hain. Sealed type compiler ko batata hai ki kaunse cases handle karne hain.",
    interview:"Use a sealed result when a closed set of outcomes has different payload shapes. Use stable codes at system boundaries.",
    follow:"What must change if a new PermanentFailure alternative is introduced?",
  },
  "java:generics":{
    title:"Invariance, PECS and what erasure changes",
    use:"Design a generic copy operation and guard typed boundaries where Java interacts with legacy collections.",
    example:`static <T extends Number> void copy(
        List<? extends T> source, List<? super T> target) {
    for (T value : source) target.add(value);
}
// Inside main
List<Number> target = new ArrayList<>();
copy(List.of(3, 7), target);
System.out.println(target);`,
    output:"[3, 7]",
    reason:"T links both sides. Read values from the extends producer, and write T into the super consumer. List<Integer> is not a List<Number>. Generic implementation is translated through erasure and compiler casts or bridge methods where needed.",
    trap:"A raw List can admit a wrong element with an unchecked warning. A later typed read can fail with ClassCastException. Arrays instead retain their actual component type and can reject a bad store.",
    hinge:"Producer se value padho, consumer ko value do. Raw type use karne par compiler ki type guarantee kho sakti hai.",
    interview:"Use bounded wildcards at producer and consumer boundaries. Erasure does not make unchecked casts safe.",
    follow:"Why does accepting List<?> and validating each element avoid the raw-list trap?",
  },
  "java:collections":{
    title:"Capacity, encounter order and collection choice",
    use:"Select for membership, encounter order, repeated head removal or key ranges. Queue and Deque belong to Collection. Map is a separate key/value hierarchy.",
    example:`var ordered = new LinkedHashSet<String>();
ordered.add("west");
ordered.add("east");
ordered.add("west");
var pending = new ArrayDeque<>(ordered);
System.out.println(pending.removeFirst() + " " + pending.getFirst());`,
    output:"west east",
    reason:"ArrayList offers fast indexing and amortized append, with shifts for middle modifications. LinkedList traversal to an index is linear; a positioned iterator can relink neighbors. Use HashSet for equality membership, LinkedHashSet for encounter order, TreeSet for comparator order, ArrayDeque for both ends and PriorityQueue for repeatedly removing an extreme.",
    trap:"The ArrayList API does not prescribe a growth multiplier. A null HashMap get can mean either absence or a stored null value. HashMap makes no iteration-order promise.",
    hinge:"Pehle access pattern dekho. Sirf naam mein Linked hone se indexed access tez nahi ho jaata.",
    interview:"Pick a collection by required operations, ordering guarantee and mutation pattern. Separate API guarantees from JDK implementation choices.",
    follow:"Why might an LRU cache use access-order LinkedHashMap while a report uses TreeMap?",
    trace:{label:"Current backing storage in a teaching model",inputs:["Space remains","At capacity"],frames:i=>[
      i ? "Size and capacity are both four." : "Size is three and capacity is four.",
      i ? "The fifth append needs new backing storage. Illustratively allocate six slots." : "The fourth append fits the available slot.",
      i ? "Copy the existing four references into the larger storage." : "No existing reference needs to move.",
      i ? "Append the new value. Size is five. The exact growth rule is an implementation detail." : "Append the new value. Size is four.",
    ]},
  },
  "java:comparators":{
    title:"Comparator order and bounded priority queues",
    use:"Select the highest scores without sorting the entire input when k is small.",
    example:`var pending = new PriorityQueue<Integer>();
pending.offer(8);
pending.offer(3);
pending.offer(5);
System.out.println(pending.peek());
System.out.println(pending.poll());
System.out.println(pending.peek());`,
    output:"3, 3 and 5 on separate lines",
    reason:"The priority queue head is the least element under the comparator. A bounded top-k heap retains the worst selected item at its head, so it can discard that item when a better one arrives. Output sorting still needs an explicit pass.",
    trap:"The iterator does not promise priority order. Comparing by subtraction can overflow. Reverse only the comparator part whose order should change and handle ties intentionally.",
    hinge:"Heap ka head comparator ke hisaab se sabse pehle aata hai. Puri iteration sorted milne ki guarantee nahi hai.",
    interview:"A comparator defines the order, including ties. A bounded heap gives a streaming top-k candidate set in O(n log k) for k at least two.",
    follow:"How would you preserve arrival order when scores tie?",
    trace:{label:"Comparator",inputs:["Natural order","Reverse order"],frames:i=>[
      "Offer 8. It becomes the head.",
      i ? "Offer 3. The head remains 8 under reversed order." : "Offer 3. It now precedes 8 and becomes the head.",
      i ? "Offer 5. Head remains 8. Only the head has a priority guarantee." : "Offer 5. Head remains 3. Only the head has a priority guarantee.",
      i ? "Poll returns 8. Head becomes 5." : "Poll returns 3. Head becomes 5.",
    ]},
  },
  "java:views":{
    title:"Views, snapshots and concurrent readers",
    use:"Decide what an API returns when the producer can still mutate its data.",
    example:`var source = new ArrayList<>(List.of("A"));
var view = Collections.unmodifiableList(source);
var snapshot = List.copyOf(source);
source.add("B");
System.out.println(view + " " + snapshot);`,
    output:"[A, B] [A]",
    reason:"A read-only wrapper forwards reads to the backing collection. List.copyOf captures membership and order and rejects null elements. Both preserve reference values for their elements. ConcurrentHashMap iterators are weakly consistent. CopyOnWriteArrayList iterators traverse a snapshot.",
    trap:"Snapshot iterators do not make contained mutable objects immutable. Wrapping a non-thread-safe list with an unmodifiable view adds no synchronization.",
    hinge:"View backing collection ke saath rehta hai. Snapshot list ki membership pakadta hai, mutable elements ko freeze nahi karta.",
    interview:"Explain both structural ownership and element ownership, then choose a concurrency policy that meets the consistency requirement.",
    follow:"Would a write-heavy workload justify copying the full backing array on every write?",
  },
  "java:streams":{
    title:"Lazy pipelines, flattening and parallel trade-offs",
    use:"Explain when transformations run and when loops offer cleaner control.",
    example:`long total = List.of(List.of(2,3),List.of(4)).stream()
    .flatMap(List::stream)
    .filter(n -> n % 2 == 0)
    .mapToLong(Integer::longValue)
    .sum();
System.out.println(total);`,
    output:"6",
    reason:"flatMap turns each inner list into a stream and flattens the items. filter keeps even values and the terminal sum requests traversal. A stream is single-use. Use a functional interface to pass one behavior, with lambdas or method references as suitable.",
    trap:"Do not require side effects from peek. Parallel regrouping needs associative functions and an identity where required. Splitting, merging, encounter order and shared-resource pressure can outweigh useful parallelism.",
    hinge:"Pipeline banane se traversal shuru nahi hota. Terminal operation ka result decide karta hai kitna kaam chalega.",
    interview:"A stream describes lazy processing. I choose a loop for explicit state or effects, and measure parallel performance under realistic loads.",
    follow:"What changes when you only want the first even element?",
  },
  "java:collectors":{
    title:"Grouping, partitioning and duplicate policy",
    use:"Distinguish grouping all invoice rows from resolving conflicting invoice keys.",
    example:`record Payment(String account, int cents) {}
var rows = List.of(new Payment("a",4),new Payment("a",3),new Payment("b",7));
var totals = rows.stream().collect(java.util.stream.Collectors.groupingBy(
    Payment::account, java.util.stream.Collectors.summingInt(Payment::cents)));
System.out.println(totals.get("a") + " " + totals.get("b"));`,
    output:"7 7",
    reason:"Grouping partitions by many key values and passes each group to a downstream collector. partitioningBy is the boolean case. toMap requires unique keys unless a merge rule is supplied. reduce fits a single associative accumulation; collect supports independent mutable containers and valid combination.",
    trap:"Do not rely on a default grouping container's iteration order. Use a supplier when ordering is part of the report contract. For larger money sums choose a suitable numeric range and overflow policy.",
    hinge:"Duplicate key ka matlab pehle decide karo. Saari rows chahiye, total chahiye, ya versions mein se ek chahiye?",
    interview:"I make duplicate resolution and output order explicit, then test empty inputs, ties and parallel combination when needed.",
    follow:"How would you return valid and invalid transactions as two lists rather than sum their amounts?",
  },
  "java:exceptions":{
    title:"Propagation and exception boundaries",
    use:"Report a failed import in domain terms without losing the original diagnostic evidence.",
    example:`class ImportFailure extends Exception {
    ImportFailure(String message, Throwable cause) { super(message,cause); }
}
static int count(String token) throws ImportFailure {
    try { return Integer.parseInt(token); }
    catch (NumberFormatException e) { throw new ImportFailure("Invalid count",e); }
}`,
    output:"count(\"3\") returns 3. count(\"x\") throws ImportFailure with a NumberFormatException cause.",
    reason:"Checked exceptions must be handled or declared. A runtime exception may cross the same call stack with no throws declaration. Translate at a boundary that can add domain context, and preserve the cause.",
    trap:"Catching every Exception can hide programming defects and interruption. A catch block should own a concrete policy or propagate the failure.",
    hinge:"Caller ko domain error do, lekin original cause rakho taaki failure ka reason trace kar sake.",
    interview:"I separate invalid input, transient failure and programming error, and translate only where the caller can act on the distinction.",
    follow:"Which catch can retry safely if submitting the same data might already have succeeded?",
  },
  "java:resources":{
    title:"Cleanup order and suppressed failures",
    use:"Handle file or connection failure without discarding earlier errors.",
    example:`class Connection implements AutoCloseable {
    public void close() { throw new IllegalStateException("close"); }
}
try (Connection c = new Connection()) {
    throw new IllegalArgumentException("row");
} catch (Exception e) {
    System.out.println(e.getMessage() + " " + e.getSuppressed()[0].getMessage());
}`,
    output:"row close",
    reason:"Resources close in reverse initialization order. If the body fails, cleanup failures are suppressed on it. If resource initialization fails, previously initialized resources still close. A suppressed exception is separate from a chained cause.",
    trap:"Returning a lazy stream from inside its own try-with-resources closes it before the caller can consume it.",
    hinge:"Original failure primary rehna chahiye. Close ka error suppressed list mein diagnostic evidence deta hai.",
    interview:"Try-with-resources gives deterministic ownership cleanup and keeps the primary and suppressed failures distinguishable.",
    follow:"If both resource closures fail after a successful body, which failure is primary?",
  },
  "java:framing":{
    title:"Files, encoding and bounded imports",
    use:"Choose a decoding policy and close the owned resource while validating an import.",
    example:`try (var rows = java.nio.file.Files.lines(path,java.nio.charset.StandardCharsets.UTF_8)) {
    long nonblank = rows.filter(line -> !line.isBlank()).count();
    System.out.println(nonblank);
}`,
    output:"For a file containing one blank line and two nonblank lines, prints 2.",
    reason:"Specify an encoding at the boundary. Files.lines produces a lazy stream that owns a file resource. For a large import, bound line size and validate the actual format. Handle malformed input according to the decoder and distinguish I/O from invalid data.",
    trap:"Splitting a general CSV row on commas fails when quoted fields include commas or line breaks. The example counts lines and makes no CSV claim.",
    hinge:"File bytes aur decoded text alag layers hain. Format validate karo aur bad record ka reason record karo.",
    interview:"I state encoding, framing, size limits and failure policy before choosing a streaming or buffered API.",
    follow:"What should happen if a row exceeds the agreed limit halfway through an import?",
  },
};
