import type { Code } from "./contract.js";
type Pair = [string, string];
type Register = (
  id: Code,
  format: string,
  body: string,
  driver: string,
  sample: Pair,
  checks: Pair[],
) => void;

// Drivers serialize observations. Expected results remain in the worker.
export function registerPractice(add: Register) {
  function exercise(
    id: Code,
    format: string,
    starter: string,
    observe: string,
    sample: Pair,
    ...checks: Pair[]
  ) {
    add(
      id,
      format,
      starter,
      `String input=s.useDelimiter("\\\\A").hasNext()?s.next():"";
try {
` +
        observe +
        `
} catch(ArithmeticException e){System.out.print("overflow");}
catch(IllegalArgumentException e){System.out.print("invalid");}
catch(NullPointerException e){System.out.print("null");}`,
      sample,
      checks,
    );
  }
  exercise(
    "revenue",
    "customer:cents tokens. Print sorted totals or overflow.",
    `record Order(String customer,long cents) {}
static Map<String,Long> totals(List<Order> rows) {
  return Map.of();
}`,
    `var rows=new ArrayList<Main.Order>();
for(var x:new Scanner(input).tokens().toList()){var a=x.split(":");rows.add(new Main.Order(a[0],Long.parseLong(a[1])));}
System.out.print(new TreeMap<>(Main.totals(rows)));`,
    ["b:4 a:2 b:-1", "{a=2, b=3}"],
    ["", "{}"],
    ["a:9223372036854775807 a:1 a:-1", "overflow"],
    ["x:10 x:10 y:0", "{x=20, y=0}"],
  );
  exercise(
    "notify",
    "Tag then message, separated by one space. Tags compose left to right with +. A message of FAIL makes the destination throw.",
    `interface Channel { void send(String message); }
static Channel prefix(Channel next,String tag) {
  return next;
}`,
    `var a=input.split(" ",2);var out=new ArrayList<String>();var fail=new IllegalStateException();
Main.Channel c=m->{out.add(m);if(a[1].equals("FAIL"))throw fail;};
for(var tag:a[0].split("\\\\+"))c=Main.prefix(c,tag);
try{c.send(a[1]);System.out.print(out);}catch(Exception e){System.out.print((e==fail)+" "+out);}`,
    ["A hi", "[Ahi]"],
    ["A+B 7", "[AB7]"],
    ["X FAIL", "true [XFAIL]"],
  );
  exercise(
    "reader",
    "Text, FAIL (read and close fail), or CLOSE (only close fails). The driver observes failure identity, suppression and exactly one close.",
    `static String header(BufferedReader owned) throws IOException {
  return owned.readLine();
}`,
    `var readError=new IOException("read"); var closeError=new IOException("close");
class ReaderProbe extends BufferedReader {
  int closures;
  ReaderProbe(){super(new StringReader(input));}
  public String readLine()throws IOException{if(input.equals("FAIL"))throw readError;return super.readLine();}
  public void close()throws IOException{closures++;super.close();if(input.equals("FAIL")||input.equals("CLOSE"))throw closeError;}
}
var r=new ReaderProbe();
try { System.out.print(Main.header(r)+" "+r.closures); }
catch(IOException e){System.out.print(e.getMessage()+" "+(e==readError||e==closeError)+" "+Arrays.asList(e.getSuppressed()).contains(closeError)+" "+r.closures);}`,
    ["ID\nnext", "ID 1"],
    ["", "null 1"],
    ["FAIL", "read true true 1"],
    ["CLOSE", "close true false 1"],
  );
  exercise(
    "evict",
    "Capacity then keys. Prefix a key with ? to read it. Observe sorted remaining keys.",
    `static Map<String,byte[]> cache(int limit) {
  return new LinkedHashMap<>();
}`,
    `var q=new Scanner(input);var map=Main.cache(q.nextInt());while(q.hasNext()){var k=q.next();if(k.startsWith("?"))map.get(k.substring(1));else map.put(k,new byte[1]);}System.out.print(new TreeSet<>(map.keySet()));`,
    ["2 A B ?A C", "[A, C]"],
    ["0 X", "[]"],
    ["-1", "invalid"],
    ["2 A B A C D", "[C, D]"],
  );
  exercise(
    "tenant",
    "Tenant and role tokens. NULL denotes null. Observe equality after caller and accessor mutation, hash lookup and order sensitivity.",
    `record Key(String tenant,List<String> roles) {}`,
    `var q=new Scanner(input);String t=q.next();var roles=new ArrayList<>(q.tokens().map(x->x.equals("NULL")?null:x).toList());
var a=new Main.Key(t.equals("NULL")?null:t,roles);var b=new Main.Key(t,new ArrayList<>(roles));var rev=new Main.Key(t,new ArrayList<>(roles.reversed()));var index=Map.of(a,1);
roles.add("admin");try{a.roles().clear();}catch(UnsupportedOperationException e){}
System.out.print(a.equals(b)+" "+index.get(b)+" "+a.equals(rev));`,
    ["t x y", "true 1 false"],
    ["t", "true 1 true"],
    ["t NULL", "null"],
    ["NULL a", "null"],
  );
  exercise(
    "worker",
    "Integer or FAIL. A gate blocks the borrowed task until submit returns. Observe value or cause identity, calls and pool ownership.",
    `static Future<Integer> submit(ExecutorService pool,Callable<Integer> task) {
  return CompletableFuture.completedFuture(0);
}`,
    `try(var pool=Executors.newSingleThreadExecutor()){
var gate=new CountDownLatch(1);var count=new java.util.concurrent.atomic.AtomicInteger();var failure=new IOException();
try{var f=Main.submit(pool,()->{count.incrementAndGet();if(!gate.await(1,TimeUnit.SECONDS))throw new TimeoutException();if(input.equals("FAIL"))throw failure;return Integer.valueOf(input);});
gate.countDown();try{System.out.print(f.get(2,TimeUnit.SECONDS));}catch(ExecutionException e){System.out.print(e.getCause()==failure);}
System.out.print(" "+count+" "+pool.isShutdown());}finally{gate.countDown();}}`,
    ["12", "12 1 false"],
    ["FAIL", "true 1 false"],
    ["-8", "-8 1 false"],
  );
  exercise(
    "template",
    "Raw text. The parser adds brackets. Observe result, call count and final method contract.",
    `static abstract class Importer {
  public final String load(String line) { return line; }
  protected abstract String parse(String line);
}`,
    `int[] calls={0};var i=new Main.Importer(){protected String parse(String x){calls[0]++;return "["+x+"]";}};
try{System.out.print(i.load(input));}catch(IllegalArgumentException e){System.out.print("invalid");}
System.out.print(" "+calls[0]+" "+java.lang.reflect.Modifier.isFinal(Main.Importer.class.getMethod("load",String.class).getModifiers()));`,
    [" a ", "[ a ] 1 true"],
    ["  ", "invalid 0 true"],
    ["🌍", "[🌍] 1 true"],
  );
  exercise(
    "port",
    "Amount then true or false. Observe decision and charges sent to the port.",
    `interface Payment { boolean approve(long cents); }
static boolean checkout(long cents,Payment port) {
  return false;
}`,
    `var q=new Scanner(input);var calls=new ArrayList<Long>();System.out.print(Main.checkout(q.nextLong(),x->{calls.add(x);return q.nextBoolean();})+" "+calls);`,
    ["10 true", "true [10]"],
    ["0 true", "false []"],
    ["-1 true", "false []"],
    ["3 false", "false [3]"],
  );
  exercise(
    "discount",
    "Cents followed by membership true or false. Return discount cents.",
    `static long discount(long cents,boolean member) {
  return member ? cents * 10 / 100 : 0;
}`,
    `var q=new Scanner(input);System.out.print(Main.discount(q.nextLong(),q.nextBoolean()));`,
    ["999 true", "0"],
    ["1000 true", "100"],
    ["9999 false", "0"],
    ["9223372036854775807 true", "922337203685477580"],
  );
  exercise(
    "shipment",
    "Sequence of D (dispatch) or C (cancel). Observe each action in order.",
    `static class Shipment {
  boolean dispatch(){return true;}
  boolean cancel(){return true;}
}`,
    `var a=new Main.Shipment();var r=new ArrayList<Boolean>();for(char c:input.toCharArray())r.add(c=='D'?a.dispatch():a.cancel());System.out.print(r);`,
    ["DC", "[true, false]"],
    ["CCD", "[true, false, false]"],
    ["DD", "[true, false]"],
  );
  exercise(
    "labels",
    "One segment per line. Observe the joined path.",
    `static String path(List<String> parts) {
  return String.join("/",parts);
}`,
    `System.out.print(Main.path(input.lines().toList()));`,
    ["a\n \nb", "a/b"],
    ["  \n", ""],
    [" 🌍 \nx", " 🌍 /x"],
  );
  exercise(
    "fallback",
    "First line cache, second line fallback. Use - for absent and FAIL for a throwing fallback. Observe value and calls.",
    `static Optional<String> resolve(Optional<String> cached,Supplier<Optional<String>> fetch) {
  return fetch.get();
}`,
    `var a=input.split("\\\\n",-1);int[] n={0};try{System.out.print(Main.resolve(Optional.of(a[0]).filter(x->!x.equals("-")),()->{n[0]++;if(a[1].equals("FAIL"))throw new IllegalStateException();return Optional.of(a[1]).filter(x->!x.equals("-"));}).orElse("-"));}catch(IllegalStateException e){System.out.print("failed");}System.out.print(" "+n[0]);`,
    ["A\nB", "A 0"],
    [" \nB", "B 1"],
    ["-\n-", "- 1"],
    ["-\nFAIL", "failed 1"],
  );
  exercise(
    "plugin",
    "Use local, missing or a binary name. Observe type and initializer flag.",
    `static Class<?> discover(String binaryName,ClassLoader loader) throws ClassNotFoundException {
  return Class.forName(binaryName);
}`,
    `class Plugin {static {System.setProperty("initialized","yes");}}
try{var c=Main.discover(input.equals("local")?Plugin.class.getName():input,Judge.class.getClassLoader());System.out.print(c.getSimpleName()+" "+System.getProperty("initialized","no"));}catch(ClassNotFoundException e){System.out.print("missing");}`,
    ["local", "Plugin no"],
    ["missing", "missing"],
    ["java.lang.String", "String no"],
  );
  exercise(
    "abort",
    "open or interrupt, optionally followed by a count. Observe success and interrupt status.",
    `static boolean await(CountDownLatch gate) {
  return true;
}`,
    `var q=new Scanner(input);boolean stop=q.next().equals("interrupt");var latch=new CountDownLatch(q.hasNextInt()?q.nextInt():0);if(stop)Thread.currentThread().interrupt();boolean ok=Main.await(latch);boolean interrupt=Thread.interrupted();System.out.print(ok+" "+interrupt);`,
    ["interrupt 1", "false true"],
    ["open", "true false"],
    ["interrupt 0", "false true"],
  );
  exercise(
    "meter",
    "Signed int increments, or AT followed by a nonnegative long opening total and signed int increments. Observe outcomes, final count and a fresh zero meter.",
    `static class Meter {
  private long total;
  Meter() { this(0); }
  Meter(long opening) { total = opening; }
  long record(int n) { return total += n; }
  long count() { return total; }
}`,
    `var q = new Scanner(input);
Main.Meter meter;
if (q.hasNext("AT")) {
  q.next();
  meter = new Main.Meter(q.nextLong());
} else {
  meter = new Main.Meter();
}
var results = new ArrayList<Object>();
while (q.hasNextInt()) {
  int change = q.nextInt();
  try {
    results.add(meter.record(change));
  } catch (ArithmeticException e) {
    results.add("overflow");
  } catch (IllegalArgumentException e) {
    results.add("invalid");
  }
}
System.out.print(results + " " + meter.count() + " " + new Main.Meter().count());`,
    ["3 -1", "[3, invalid] 3 0"],
    ["", "[] 0 0"],
    ["2147483647 2", "[2147483647, 2147483649] 2147483649 0"],
    ["AT -1", "invalid"],
    ["AT 9223372036854775806 1 1 0 -1", "[9223372036854775807, overflow, 9223372036854775807, invalid] 9223372036854775807 0"],
  );

  exercise(
    "digest",
    "UTF-8 text or NULL. Observe map lookup after mutating the original bytes and accessor result, then equality with a different value.",
    `record Digest(byte[] bytes) {}`,
    `byte[] b=input.equals("NULL")?null:input.getBytes();
var k=new Main.Digest(b);if(b==null){System.out.print("accepted null");return;}
var copy=new Main.Digest(b.clone());var map=Map.of(k,"hit");if(b.length>0){b[0]++;k.bytes()[0]++;}
System.out.print(map.get(copy)+" "+k.equals(new Main.Digest((input+"!").getBytes())));`,
    ["A", "hit false"],
    ["NULL", "null"],
    ["🌱", "hit false"],
    ["", "hit false"],
  );
  exercise(
    "archive",
    "Tokens, with NULL for null elements. Caller clears its input and tries to append to the snapshot.",
    `static abstract class Export { abstract List<String> rows(List<String> input); }
static class Snapshot extends Export {
  List<String> rows(List<String> input){return input;}
}`,
    `Main.Export e=new Main.Snapshot();var list=new ArrayList<>(new Scanner(input).tokens().map(x->x.equals("NULL")?null:x).toList());var r=e.rows(list);list.clear();try{r.add("edit");}catch(UnsupportedOperationException ignored){}System.out.print(r);`,
    ["a b", "[a, b]"],
    ["NULL a NULL", "[null, a, null]"],
    ["", "[]"],
  );
  exercise(
    "lifecycle",
    "Current state then candidates including null. Output accepted transitions in order.",
    `enum State {
  NEW, PAID, SENT, VOID;
  boolean accepts(State next){return next!=null;}
}`,
    `var q=new Scanner(input);var state=Main.State.valueOf(q.next());System.out.print(q.tokens().filter(x->state.accepts(x.equals("null")?null:Main.State.valueOf(x))).toList());`,
    ["NEW SENT VOID PAID", "[VOID, PAID]"],
    ["PAID NEW SENT VOID PAID null", "[SENT]"],
    ["VOID PAID NEW SENT VOID", "[]"],
    ["SENT PAID NEW SENT VOID", "[]"],
  );
  exercise(
    "variance",
    "Use same or wide followed by integers. Wide appends into a Number list starting with 0.5.",
    `static <T> void copy(List<? extends T> from,List<? super T> to) {
  // Append without changing the source during traversal.
}`,
    `var q=new Scanner(input);var mode=q.next();var values=new ArrayList<Integer>(q.tokens().map(Integer::valueOf).toList());
if(mode.equals("same")){Main.copy(values,values);System.out.print(values);}else{var dest=new ArrayList<Number>(List.of(0.5));Main.copy(values,dest);System.out.print(dest);}`,
    ["wide 1 2", "[0.5, 1, 2]"],
    ["same 2 2 3", "[2, 2, 3, 2, 2, 3]"],
    ["wide", "[0.5]"],
  );
  exercise(
    "imports",
    "Tokens id:amount. Output retained id:amount pairs or invalid.",
    `record Row(String id,long amount) {}
static List<Row> clean(List<Row> rows) {
  return rows;
}`,
    `var rows=new Scanner(input).tokens().map(x->x.split(":")).map(a->new Main.Row(a[0],Long.parseLong(a[1]))).toList();
System.out.print(Main.clean(rows).stream().map(r->r.id()+":"+r.amount()).toList());`,
    ["b:1 a:2 b:1", "[b:1, a:2]"],
    ["x:1 y:2 x:2", "invalid"],
    ["", "[]"],
    ["B:3 b:3", "[B:3, b:3]"],
  );
  exercise(
    "rank",
    "Tokens priority:created:id. A TreeSet consumes the comparator. Observe IDs after sorting and deduplication.",
    `record Ticket(int priority,long created,String id) {}
static Comparator<Ticket> rank() {
  return Comparator.comparingInt(Ticket::priority);
}`,
    `var set=new TreeSet<>(Main.rank());for(var x:new Scanner(input).tokens().toList()){var a=x.split(":");set.add(new Main.Ticket(Integer.parseInt(a[0]),Long.parseLong(a[1]),a[2]));}System.out.print(set.stream().map(Main.Ticket::id).toList());`,
    ["1:0:A 2:1:B", "[B, A]"],
    ["0:2:b 0:2:a 0:1:z 0:2:a", "[z, a, b]"],
    ["-2147483648:0:x 2147483647:1:y", "[y, x]"],
    ["1:9223372036854775807:A 1:-1:Z", "[Z, A]"],
    ["2:0:X 1:0:X 1:0:A", "[X, A, X]"],
  );
  exercise(
    "freeze",
    "Tokens for one list under key a. NULL inserts a null element; NULL_KEY and NULL_LIST test invalid map entries. The caller edits the input and attempts writes through the result.",
    `static Map<String,List<String>> freeze(Map<String,List<String>> input) {
  return Map.copyOf(input);
}`,
    `var values=new ArrayList<>(new Scanner(input).tokens().map(x->x.equals("NULL")?null:x).toList());
var src=new HashMap<String,List<String>>();
src.put(input.equals("NULL_KEY")?null:"a",input.equals("NULL_LIST")?null:values);
var before=new ArrayList<>(values);
var frozen=Main.freeze(src);
if(src.size()!=1||!before.equals(src.get("a"))||!before.equals(values)){System.out.print("modified input");return;}
values.clear(); src.clear();
try{frozen.put("b",List.of());System.out.print("mutable map");return;}catch(UnsupportedOperationException expected){}
try{frozen.get("a").add("edit");System.out.print("mutable list");return;}catch(UnsupportedOperationException expected){}
System.out.print(new TreeMap<>(frozen));`,
    ["b a", "{a=[b, a]}"],
    ["NULL", "null"],
    ["NULL_KEY", "null"],
    ["NULL_LIST", "null"],
    ["", "{a=[]}"],
  );
  exercise(
    "purge",
    "Current tick followed by expiry ticks. Observe removed count and remaining list.",
    `static int purge(LinkedList<Long> expiry,long now) {
  return 0;
}`,
    `var q=new Scanner(input);long now=q.nextLong();var expiry=new LinkedList<>(q.tokens().map(Long::valueOf).toList());System.out.print(Main.purge(expiry,now)+" "+expiry);`,
    ["5 5 10 1 6", "2 [10, 6]"],
    ["0 -1 -1 0", "3 []"],
    ["7", "0 []"],
    ["-2 5 3 9", "0 [5, 3, 9]"],
  );
  exercise(
    "policy",
    "Text, NULL or FAIL. Remote permits IDs beginning with A and throws on FAIL. Observe decision and call count.",
    `static Predicate<String> policy(Predicate<String> remote) {
  return remote;
}`,
    `int[] n={0};var p=Main.policy(x->{n[0]++;if("FAIL".equals(x))throw new IllegalStateException();return x!=null&&x.startsWith("A");});try{System.out.print(p.test(input.equals("NULL")?null:input));}catch(IllegalStateException e){System.out.print("failed");}System.out.print(" "+n[0]);`,
    [" ", "false 0"],
    ["NULL", "false 0"],
    ["A1", "true 1"],
    ["b", "false 1"],
    ["FAIL", "failed 1"],
  );
  exercise(
    "budget",
    "Integer rows separated by |. Empty rows count as zero. Empty input means no rows.",
    `static long[] sums(int[][] batches) {
  return new long[batches.length];
}`,
    `int[][] rows=input.isEmpty()?new int[0][]:Arrays.stream(input.split("[|]",-1)).map(x->new Scanner(x).tokens().mapToInt(Integer::parseInt).toArray()).toArray(int[][]::new);var before=Arrays.deepToString(rows);var r=Main.sums(rows);System.out.print(before.equals(Arrays.deepToString(rows))?Arrays.toString(r):"modified");`,
    ["3 4|2", "[7, 2]"],
    ["|2147483647 2|-5|", "[0, 2147483649, -5, 0]"],
    ["", "[]"],
  );
  exercise(
    "grid",
    "Two rows share the given integer sequence, followed by an empty row. Caller edits source then copy. Observe both arrays.",
    `static int[][] snapshot(int[][] grid) {
  return grid.clone();
}`,
    `var a=new Scanner(input).tokens().mapToInt(Integer::parseInt).toArray();int[][] grid={a,a,{}};var out=Main.snapshot(grid);if(a.length>0){a[0]=9;out[0][0]=7;}System.out.print(Arrays.deepToString(out)+" "+Arrays.toString(a));`,
    ["2", "[[7], [2], []] [9]"],
    ["", "[[], [], []] []"],
    ["-1 0", "[[7, 0], [-1, 0], []] [9, 0]"],
  );
  exercise(
    "once",
    "Cap then quote or FAIL. Observe result and provider calls.",
    `static int quote(IntSupplier source,int cap) {
  return source.getAsInt();
}`,
    `var q=new Scanner(input);int cap=q.nextInt();var x=q.next();int[] n={0};try{System.out.print(Main.quote(()->{n[0]++;if(x.equals("FAIL"))throw new IllegalStateException();return Integer.parseInt(x);},cap));}catch(IllegalStateException e){System.out.print("failed");}catch(IllegalArgumentException e){System.out.print("invalid");}System.out.print(" "+n[0]);`,
    ["3 9", "3 1"],
    ["-1 8", "invalid 0"],
    ["10 7", "7 1"],
    ["10 FAIL", "failed 1"],
  );
  exercise(
    "tier",
    "absent, null or a signed integer for the requested tenant. An unrelated entry is always present.",
    `static int limit(Map<String,Integer> config,String id) {
  return 10;
}`,
    `var config=new HashMap<String,Integer>();config.put("other",4);if(!input.equals("absent"))config.put("org",input.equals("null")?null:Integer.valueOf(input));System.out.print(Main.limit(config,"org"));`,
    ["null", "0"],
    ["absent", "10"],
    ["-3", "-3"],
    ["0", "0"],
  );
  exercise(
    "publish",
    "Route string or NULL. A second thread reads after replacement. Observe the initial snapshot and published value after mutation.",
    `static class Routes {
  Map<String,String> current=Map.of();
  void replace(Map<String,String> next){current=next;}
  Map<String,String> read(){return current;}
}`,
    `var routes=new Main.Routes();var before=routes.read();var next=new HashMap<String,String>();next.put("a",input.equals("NULL")?null:input);routes.replace(next);next.clear();
try(var pool=Executors.newVirtualThreadPerTaskExecutor()){var result=pool.submit(routes::read).get(2,TimeUnit.SECONDS);
boolean immutable=false;
try { result.put("edit","1"); } catch(UnsupportedOperationException expected) { immutable=true; }
if (!immutable) { System.out.print("mutable"); return; }
var replacement=new HashMap<String,String>(); replacement.put("b","second"); routes.replace(replacement);
System.out.print(before+" "+new TreeMap<>(result)+" "+new TreeMap<>(routes.read()));}`,
    ["north", "{} {a=north} {b=second}"],
    ["NULL", "null"],
    ["south", "{} {a=south} {b=second}"],
  );
  exercise(
    "bounds",
    "Supply high or low high. Observe width or invalid.",
    `static class Window {
  int width;
  Window(int high){width=high;}
  Window(int low,int high){width=high;}
  int width(){return width;}
}`,
    `var q=new Scanner(input);var n=q.nextInt();System.out.print((q.hasNext()?new Main.Window(n,q.nextInt()):new Main.Window(n)).width());`,
    ["3 9", "6"],
    ["9 3", "invalid"],
    ["-1", "invalid"],
    ["7", "7"],
    ["0 0", "0"],
  );
  exercise(
    "wallet",
    "Initial cents then debit requests. Observe decisions and final balance.",
    `static class Wallet {
  long funds;
  Wallet(long initial){funds=initial;}
  boolean debit(long n){funds-=n;return true;}
  long balance(){return funds;}
}`,
    `var q=new Scanner(input);var wallet=new Main.Wallet(q.nextLong());var r=new ArrayList<Boolean>();while(q.hasNext())r.add(wallet.debit(q.nextLong()));System.out.print(r+" "+wallet.balance());`,
    ["5 6 2", "[false, true] 3"],
    ["-1", "invalid"],
    ["10 -1 0 10 1", "[false, false, true, false] 0"],
    ["0 1", "[false] 0"],
  );
  exercise(
    "route",
    "Integer ID followed by T, H or X formats. X is provided by an external caller.",
    `interface Format {String render(int id);}
static class Text implements Format {public String render(int id){return "";}}
static class Html implements Format {public String render(int id){return "";}}
static List<String> renderAll(List<Format> formats,int id){return List.of();}`,
    `var q=new Scanner(input);int id=q.nextInt();var formats=new ArrayList<Main.Format>();while(q.hasNext())switch(q.next()){case "T"->formats.add(new Main.Text());case "H"->formats.add(new Main.Html());default->formats.add(x->"X"+x);}System.out.print(Main.renderAll(formats,id));`,
    ["2 H T", "[H2, T2]"],
    ["-1 X T X", "[X-1, T-1, X-1]"],
    ["0", "[]"],
  );
  exercise(
    "result",
    "A numeric saved ID, invalid or null. Observe HTTP status.",
    `sealed interface Result permits Saved,Invalid {}
record Saved(int id) implements Result {}
record Invalid(String reason) implements Result {}
static int status(Result r){return 200;}`,
    `Main.Result r=switch(input){case "invalid"->new Main.Invalid("bad");case "null"->null;default->new Main.Saved(Integer.parseInt(input));};System.out.print(Main.status(r));`,
    ["1", "201"],
    ["invalid", "422"],
    ["null", "400"],
  );
  exercise(
    "stores",
    "Decimal fee followed by integer entries. Observe appended numbers and initial array.",
    `static Number[] append(Number[] input,double fee) {
  return input;
}`,
    `var q=new Scanner(input);var fee=q.nextDouble();var numbers=q.tokens().map(Integer::valueOf).toArray(Integer[]::new);System.out.print(Arrays.toString(Main.append(numbers,fee))+" "+Arrays.toString(numbers));`,
    ["0.5 1 2", "[1, 2, 0.5] [1, 2]"],
    ["3", "[3.0] []"],
    ["-0.5 -2", "[-2, -0.5] [-2]"],
  );

  exercise(
    "framing",
    "Text, BAD for a malformed byte followed by a valid row, or FAIL for a transport error. Observe emitted rows and closure.",
    `static void scan(InputStream owned,Consumer<String> emit) throws IOException {
  emit.accept(new String(owned.readAllBytes()));
}`,
    `class Probe extends InputStream {
boolean closed;ByteArrayInputStream stream=new ByteArrayInputStream(input.equals("BAD")?new byte[]{-1,10,65}:input.getBytes());
public int read()throws IOException{if(input.equals("FAIL"))throw new IOException();return stream.read();}
public void close(){closed=true;}}
var p=new Probe();var r=new ArrayList<String>();try{Main.scan(p,r::add);System.out.print(r);}catch(IOException e){System.out.print("failed");}System.out.print(" "+p.closed);`,
    ["a\nb", "[a, b] true"],
    ["BAD", "[#BAD, A] true"],
    ["é".repeat(33) + "\nx", "[#LONG, x] true"],
    ["FAIL", "failed true"],
    ["a".repeat(64), "[" + "a".repeat(64) + "] true"],
  );
  exercise(
    "filecommit",
    "Text to replace an existing file, SHORT for one-byte writes, STALL for no progress or BLOCK for a directory target. Observe contents or failure and temporary file cleanup.",
    `static void drain(java.nio.channels.WritableByteChannel out,java.nio.ByteBuffer b) throws IOException {
  out.write(b);
}
static void publish(java.nio.file.Path target,byte[] bytes) throws IOException {
  // Stage and atomically publish the report.
}`,
    `if(input.equals("SHORT")||input.equals("STALL")){
var bytes=new ByteArrayOutputStream();
var channel=new java.nio.channels.WritableByteChannel(){
public boolean isOpen(){return true;}public void close(){}
public int write(java.nio.ByteBuffer b){if(input.equals("STALL"))return 0;bytes.write(b.get());return 1;}};
try{Main.drain(channel,java.nio.ByteBuffer.wrap("abc".getBytes()));System.out.print(bytes);}catch(IOException e){System.out.print("failed");}
}else{var dir=Files.createDirectory(Path.of("reports"));var file=dir.resolve("out");
if(input.equals("BLOCK"))Files.createDirectory(file);else Files.writeString(file,"old");
try{Main.publish(file,input.getBytes());System.out.print(Files.readString(file));}catch(IOException e){System.out.print("failed");}
try(var files=Files.list(dir)){System.out.print(" "+files.count());}}`,
    ["paid", "paid 1"],
    ["SHORT", "abc"],
    ["STALL", "failed"],
    ["BLOCK", "failed 1"],
    ["₹", "₹ 1"],
  );
  exercise(
    "doubles",
    "Nanoseconds relative to the due time, optionally followed by FAIL. Observe send count and exception identity.",
    `static boolean dispatch(java.time.Clock clock,java.time.Instant due,Runnable send){
  return false;
}
static void verify(){ /* Supply your own tests. */ }`,
    `var q=new Scanner(input);var due=java.time.Instant.EPOCH;var clock=java.time.Clock.fixed(due.plusNanos(q.nextLong()),java.time.ZoneOffset.UTC);int[] n={0};var fail=new IllegalStateException();try{System.out.print(Main.dispatch(clock,due,()->{n[0]++;if(q.hasNext())throw fail;}));}catch(IllegalStateException e){System.out.print(e==fail?"same":"different");}System.out.print(" "+n[0]);`,
    ["0", "true 1"],
    ["-1 FAIL", "false 0"],
    ["1 FAIL", "same 1"],
    ["10", "true 1"],
  );
  exercise(
    "incident",
    "Feed a CSV row to parse and then child on a single worker. Output parsed and child values or invalid. Reproducer and rationale require review.",
    `static int parse(String row){return Integer.parseInt(row.split(",")[1]);}
static int child(int n){return n;}`,
    `int n=Main.parse(input);try(var pool=Executors.newSingleThreadExecutor()){System.out.print(n+" "+pool.submit(()->Main.child(n)).get(2,TimeUnit.SECONDS));}`,
    ["X,8", "8 9"],
    ["a,", "invalid"],
    [",3", "invalid"],
    ["a,1,2", "invalid"],
    ["x,-3", "-3 -2"],
  );
  exercise(
    "heaplab",
    "Number of deliveries followed optionally by FAIL. Observe successful calls with two registered hooks, original failures and final bus size.",
    `static void handle(List<Runnable> bus,byte[] body,Runnable send){
  bus.add(()->Arrays.hashCode(body));
  send.run();
}`,
    `var bus=new ArrayList<Runnable>();Runnable prior=()->{};bus.add(prior);var q=new Scanner(input);int n=q.nextInt();var error=new IllegalStateException();int[] count={0,0};
for(int i=0;i<n;i++)try{Main.handle(bus,new byte[4096],()->{if(bus.size()==2&&bus.contains(prior))count[0]++;if(q.hasNext())throw error;});}catch(Exception e){if(e==error)count[1]++;}
System.out.print(Arrays.toString(count)+" "+bus.size()+" "+bus.contains(prior));`,
    ["2", "[2, 0] 1 true"],
    ["64 FAIL", "[64, 64] 1 true"],
    ["0", "[0, 0] 1 true"],
  );
  exercise(
    "capacity",
    "One permit. Enter a value, FAIL or RACE. Observe the available permit during the query and after completion. RACE checks rejection, cancellation and cleanup.",
    `static int query(Semaphore slots,Callable<Integer> db) throws Exception {
  return db.call();
}`,
    `var slots=new Semaphore(1);
if(input.equals("RACE")){
var entered=new CountDownLatch(1);var exited=new CountDownLatch(1);var block=new CountDownLatch(1);
try(var pool=Executors.newVirtualThreadPerTaskExecutor()){
var a=pool.submit(()->{try{return Main.query(slots,()->{entered.countDown();block.await();return 1;});}finally{exited.countDown();}});
try{if(!entered.await(1,TimeUnit.SECONDS))throw new TimeoutException();
var b=pool.submit(()->Main.query(slots,()->2));
try{System.out.print(b.get(1,TimeUnit.SECONDS));}catch(ExecutionException e){System.out.print(e.getCause() instanceof TimeoutException);}
}finally{
  a.cancel(true);
  try { if(!exited.await(1,TimeUnit.SECONDS)) throw new TimeoutException(); }
  finally { block.countDown(); }
}
System.out.print(" "+a.isCancelled());}
}else{try{System.out.print(Main.query(slots,()->{System.out.print(slots.availablePermits()+" ");if(input.equals("FAIL"))throw new IOException();return Integer.valueOf(input);}));}catch(IOException e){System.out.print("failed");}}
System.out.print(" "+slots.availablePermits());`,
    ["3", "0 3 1"],
    ["FAIL", "0 failed 1"],
    ["RACE", "true true 1"],
  );
  exercise(
    "receiptbatch",
    "One row per line. Sender rejects B, throws IOException for C and succeeds otherwise. Observe ordered INVALID, DUPLICATE, SENT, FAILED or UNKNOWN statuses and sorted calls. Reject more than 64 lines.",
    `interface Sender {boolean send(String id,int cents)throws IOException;}
static List<String> batch(List<String> rows,Sender port)throws Exception {
  return List.of();
}`,
    `var calls=new java.util.concurrent.ConcurrentLinkedQueue<String>();var r=Main.batch(input.lines().toList(),(id,n)->{calls.add(id+":"+n);if(id.equals("C"))throw new IOException();return !id.equals("B");});System.out.print(r+" "+calls.stream().sorted().toList());`,
    ["A,3\nA,4", "[SENT, DUPLICATE] [A:3]"],
    ["A,0\nA,7\nB,1\nC,2\nC,5", "[INVALID, SENT, FAILED, UNKNOWN, DUPLICATE] [A:7, B:1, C:2]"],
    ["x,1\n".repeat(65), "invalid"],
    ["é,1\nA,1000000000\nbad", "[INVALID, INVALID, INVALID] []"],
    ["", "[] []"],
  );
  exercise(
    "claims",
    "Rows of tenant ID cents. RACE runs two synchronized identical requests on each fresh store and checks both decisions.",
    `static class Claims {
  String claim(String tenant,String id,int cents){return "NEW";}
}`,
    `var results=new ArrayList<String>();if(input.equals("RACE")){
try(var pool=Executors.newFixedThreadPool(2)){
for(int i=0;i<32;i++){var c=new Main.Claims();var barrier=new CyclicBarrier(2);Callable<String> f=()->{barrier.await(1,TimeUnit.SECONDS);return c.claim("A","x",100);};
var a=pool.submit(f);var b=pool.submit(f);var pair=new ArrayList<>(List.of(a.get(1,TimeUnit.SECONDS),b.get(1,TimeUnit.SECONDS)));Collections.sort(pair);results.addAll(pair);}}}
else{var c=new Main.Claims();var q=new Scanner(input);while(q.hasNext())results.add(c.claim(q.next(),q.next(),q.nextInt()));}
System.out.print(results);`,
    ["A x 2\nA x 2", "[NEW, REPLAY]"],
    ["A x 1\nB x 1\nA x 2\nA x 1", "[NEW, NEW, CONFLICT, REPLAY]"],
    ["RACE", "[" + Array(32).fill("NEW, REPLAY").join(", ") + "]"],
  );
}
