import type { Spec } from "./java.js";
import type { advancedJavaPilots } from "../learning/advancedJavaPractice.js";
type Id = Extract<(typeof advancedJavaPilots)[number], readonly [string,string,`java-advanced@1/${string}`,string]>[0];
type Pair = [input:string, output:string];

export function task(brief:string, format:string, declarations:string, starter:string, reference:string, driver:string,
  sample:Pair, checks:Pair[], hints:string[], concurrent = false):Spec {
  const imports = "import java.util.*;\n" + (concurrent ? "import java.util.concurrent.*;\nimport java.util.concurrent.atomic.*;\n" : "");
  const source = (body:string) => imports + "\nclass Main {\n" + declarations + "\n" + body + "\n}\n";
  return {
    brief,format,starter:{files:{"Main.java":source(starter)},input:sample[0]},reference:{"Main.java":source(reference)},
    driver:imports+"class Judge { public static void main(String[] args)" + (concurrent ? " throws Exception" : "") + " { Scanner input = new Scanner(System.in);\n"+driver+"\n} }",
    sample,checks,hints,
  };
}

export const advancedJavaSpecs = {
  "java-top-k": task(
    "Return the first k rows ordered by score descending, then ID ascending. Ignore extra places when k exceeds size. Return an empty list for k = 0. Leave the input list unchanged. Any correct approach is accepted. Compare sorting all rows with a bounded heap after submission.",
    "k 0–200, n 0–200, then n pairs of a unique ASCII ID and a signed int score. Prints IDs in required order.",
    "  record Customer(String id, int score) {}",
    "  static List<Customer> top(List<Customer> rows, int k) { return List.of(); }",
    `  static List<Customer> top(List<Customer> rows, int k) {
    if (k == 0) return List.of();
    Comparator<Customer> bestFirst = Comparator.comparingInt(Customer::score).reversed().thenComparing(Customer::id);
    PriorityQueue<Customer> retained = new PriorityQueue<>(bestFirst.reversed());
    for (Customer row : rows) {
      retained.add(row);
      if (retained.size() > k) retained.poll();
    }
    List<Customer> result = new ArrayList<>(retained);
    result.sort(bestFirst);
    return result;
  }`,
    `int k = input.nextInt();
int size = input.nextInt();
List<Main.Customer> rows = new ArrayList<>();
for (int i = 0; i < size; i++) rows.add(new Main.Customer(input.next(),input.nextInt()));
List<Main.Customer> before = List.copyOf(rows);
List<Main.Customer> top = Main.top(rows,k);
System.out.print(rows.equals(before) ? String.join(" ",top.stream().map(Main.Customer::id).toList()) : "modified");`,
    ["2 3 cc 4 ab 4 xx 7","xx ab"],
    [["0 2 a 100 b 200",""],["5 2 z 2147483647 a -2147483648","z a"],["5 0",""],
      ["3 4 c 2 b 2 a 2 zz 3","zz a b"],["2 4 a 1 b 2 c 3 d 4","d c"]],
    ["Tie-break on ID after reversing just the score comparator.","A bounded heap should expose its worst retained row. Sort the retained results before returning."],
  ),
  "java-top-k-latest": task(
    "Return up to k customers by latest score, descending. Keep only each ID's last observation, including decreases. Break final score ties by that customer's first encounter in the input. Leave the input list unchanged.",
    "k and n in 0–200, followed by n ASCII ID and signed int score pairs. Repeated IDs are allowed. Print the selected IDs.",
    "  record Customer(String id,int score) {}",
    "  static List<Customer> top(List<Customer> updates, int k) { return List.of(); }",
    `  static List<Customer> top(List<Customer> updates, int k) {
    Map<String,Customer> latest = new LinkedHashMap<>();
    for (Customer update : updates) latest.put(update.id(),update);
    List<Customer> ranked = new ArrayList<>(latest.values());
    ranked.sort(Comparator.comparingInt(Customer::score).reversed());
    return new ArrayList<>(ranked.subList(0,Math.min(k,ranked.size())));
  }`,
    `int k = input.nextInt();
int n = input.nextInt();
List<Main.Customer> updates = new ArrayList<>();
for (int i=0;i<n;i++) updates.add(new Main.Customer(input.next(),input.nextInt()));
var saved = List.copyOf(updates);
var top = Main.top(updates,k);
System.out.print(updates.equals(saved) ? String.join(" ",top.stream().map(Main.Customer::id).toList()) : "modified");`,
    ["2 4 c 20 a 8 c 5 b 7","a b"],
    [["3 5 z 3 a 5 z 5 a 5 b 9","b z a"],["2 4 x -2147483648 z 2147483647 z -2147483648 a -2147483648","x z"],
      ["0 2 a 4 b 2",""],["5 0",""]],
    ["Replacing an entry in an insertion-ordered map retains the original key position.","Use a stable sort by score after consolidating updates."],
  ),
  "java-top-k-cutoff": task(
    "Produce a shortlist ordered by score descending, then ID ascending. Select at least k rows when available and include every customer with the same score as the k-th row. k = 0 returns no rows. Preserve the input list.",
    "k and n in 0–200, then n pairs of unique ASCII ID and signed int score. Print the shortlisted IDs.",
    "  record Customer(String id,int score) {}",
    "  static List<Customer> shortlist(List<Customer> rows, int k) { return List.of(); }",
    `  static List<Customer> shortlist(List<Customer> rows, int k) {
    if (k == 0) return List.of();
    List<Customer> ranked = new ArrayList<>(rows);
    ranked.sort(Comparator.comparingInt(Customer::score).reversed().thenComparing(Customer::id));
    int end = Math.min(k,ranked.size());
    while (end < ranked.size() && ranked.get(end).score() == ranked.get(end-1).score()) end++;
    return new ArrayList<>(ranked.subList(0,end));
  }`,
    `int k = input.nextInt();
int n = input.nextInt();
List<Main.Customer> rows = new ArrayList<>();
for (int i=0;i<n;i++) rows.add(new Main.Customer(input.next(),input.nextInt()));
var saved = List.copyOf(rows);
var result = Main.shortlist(rows,k);
System.out.print(rows.equals(saved) ? String.join(" ",result.stream().map(Main.Customer::id).toList()) : "modified");`,
    ["2 5 z 5 u 8 a 5 v 1 c 5","u a c z"],
    [["0 2 a 10 b 10",""],["7 0",""],["8 2 y -1 x -1","x y"],["1 3 b 2147483647 a -2147483648 c 2147483647","b c"]],
    ["Determine the cutoff score using the k-th ranked row.","Tie inclusion depends on score, while output still uses ID as the tie-breaker."],
  ),
  "java-eviction": task(
    "Implement an access-order cache. GET returns the value or MISS. A successful read or replacement makes the key most recent. PUT at capacity evicts only the least recently used key. Capacity zero retains nothing.",
    "First token is capacity 0–20. Then up to 60 operations, GET key or PUT key value. Keys and values are nonempty ASCII tokens. MISS is reserved. Prints GET results in request order.",
    "",
    `  static class Cache {
    Cache(int capacity) {}
    void put(String key,String value) {}
    String get(String key) { return "MISS"; }
  }`,
    `  static class Cache {
    private final int capacity;
    private final LinkedHashMap<String,String> rows = new LinkedHashMap<>(16,.75f,true);
    Cache(int capacity) { this.capacity = capacity; }
    void put(String key,String value) {
      rows.put(key,value);
      if (rows.size() > capacity) rows.pollFirstEntry();
    }
    String get(String key) { return rows.getOrDefault(key,"MISS"); }
  }`,
    `var cache = new Main.Cache(input.nextInt());
List<String> results = new ArrayList<>();
while (input.hasNext()) {
  String command = input.next();
  String key = input.next();
  if (command.equals("GET")) results.add(cache.get(key));
  else cache.put(key,input.next());
}
System.out.print(String.join(" ",results));`,
    ["2 PUT a A PUT b B GET a PUT c C GET b GET c","A MISS C"],
    [["0 PUT k A GET k","MISS"],["2 PUT a A PUT b B PUT a X PUT c C GET b GET a","MISS X"],
      ["2 PUT a A PUT b B GET missing PUT c C GET a GET b","MISS MISS B"],["1 PUT a A PUT b B GET b GET a","B MISS"]],
    ["Use encounter order to track the eviction candidate.","Replacing an existing key refreshes its position without increasing the cache size."],
  ),
  "java-order-state": task(
    "Start an order in NEW. PAY moves NEW to PAID, SHIP moves PAID to SHIPPED, CANCEL moves NEW or PAID to CANCELLED. Repeating a successful event ID with its original command returns its original result. A different command with that ID returns CONFLICT. Invalid transitions return REJECTED and may be retried with that ID. Expose the current state with state().",
    "Zero to 60 pairs, each with an ASCII event ID and a command PAY, SHIP or CANCEL. Prints decisions then the current state. Accepted decisions are the new state name.",
    "",
    `  static class Order {
    String apply(String id,String command) { return "REJECTED"; }
    String state() { return "NEW"; }
  }`,
    `  static class Order {
    enum State { NEW, PAID, SHIPPED, CANCELLED }
    record Event(String command,String result) {}
    private State state = State.NEW;
    private final Map<String,Event> seen = new HashMap<>();
    String state() { return state.name(); }
    String apply(String id,String command) {
      Event existing = seen.get(id);
      if (existing != null) return existing.command().equals(command) ? existing.result() : "CONFLICT";
      State next = switch(command) {
        case "PAY" -> state == State.NEW ? State.PAID : null;
        case "SHIP" -> state == State.PAID ? State.SHIPPED : null;
        case "CANCEL" -> state == State.NEW || state == State.PAID ? State.CANCELLED : null;
        default -> null;
      };
      if (next == null) return "REJECTED";
      state = next;
      seen.put(id,new Event(command,state()));
      return state();
    }
  }`,
    `var order = new Main.Order();
List<String> output = new ArrayList<>();
while (input.hasNext()) output.add(order.apply(input.next(),input.next()));
output.add(order.state());
System.out.print(String.join(" ",output));`,
    ["p PAY s SHIP p PAY p CANCEL","PAID SHIPPED PAID CONFLICT SHIPPED"],
    [["","NEW"],["s SHIP p PAY s SHIP","REJECTED PAID SHIPPED SHIPPED"],["c CANCEL p PAY c CANCEL","CANCELLED REJECTED CANCELLED CANCELLED"],
      ["p PAY c CANCEL s SHIP p PAY","PAID CANCELLED REJECTED PAID CANCELLED"]],
    ["Separate the current state from completed event results.","Consult completed IDs before deciding whether the transition is valid against today's state."],
  ),
} satisfies Record<Id, Spec>;
