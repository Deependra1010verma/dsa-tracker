import type { Code } from "./contract.js";
type Pair = [string, string];
export function registerExtensions(
  add: (
    id: Code,
    format: string,
    body: string,
    driver: string,
    sample: Pair,
    checks: Pair[],
    extra: Record<string, string>,
    custom: { brief: string; solution: string; hints: string[] },
  ) => void,
) {
  add(
    "calendar",
    "Tokens day:receipt:cents, integer days, globally unique receipt IDs. Return totals in ascending day order.",
    `static Map<Integer,Long> daily(List<String> rows){
  return Map.of();
}`,
    `System.out.print(Main.daily(s.tokens().toList()).entrySet());`,
    ["3:b:6 1:a:1 3:b:6", "[1=1, 3=6]"],
    [
      ["", "[]"],
      ["10:x:2147483647 2:x:4 10:y:1 2:z:-2", "[2=-2, 10=2147483648]"],
      ["1:Aa:3 1:BB:4 2:aa:0", "[1=7, 2=0]"],
    ],
    {},
    {
      brief:
        "A receipt can arrive again on another day with a corrected amount. First occurrence wins globally. IDs are case-sensitive. Keep zero totals. Inputs are valid with signed int amounts. Explain how ordering and expected constant-time membership affect cost.",
      hints: [
        "Separate recognition of a retry from reporting order.",
        "Try HashSet for IDs and TreeMap for daily totals.",
      ],
      solution: `static Map<Integer,Long> daily(List<String> rows){
  var seen = new HashSet<String>();
  var days = new TreeMap<Integer,Long>();
  for(String row:rows){
    var p=row.split(":");
    if(seen.add(p[1]))days.merge(Integer.valueOf(p[0]),Long.valueOf(p[2]),Long::sum);
  }
  return days;
}`,
    },
  );
  add(
    "dispatch",
    "Events are name:priority or ! to serve. Higher signed int priority first. Observe served names only.",
    `static List<String> serve(List<String> events){
  return List.of();
}`,
    `System.out.print(Main.serve(s.tokens().toList()));`,
    ["a:1 b:3 ! c:4 ! !", "[b, c, a]"],
    [
      ["! a:2 b:2 ! c:2 ! ! !", "[idle, a, b, c, idle]"],
      ["z:-2147483648 a:2147483647 !", "[a]"],
      ["z:1 a:1 ! !", "[z, a]"],
    ],
    {},
    {
      brief:
        "Priorities now arrive online. Serve only currently queued requests, FIFO for ties. Emit idle on an empty poll. No drain at the end. Compare a heap with ordered priority buckets holding FIFO deques.",
      hints: [
        "Sorting the entire stream includes future arrivals.",
        "Store arrival sequence as a secondary key.",
      ],
      solution: `static List<String> serve(List<String> events){
  record Job(String name,int priority,int arrival){}
  var queue=new PriorityQueue<>(Comparator.comparingInt(Job::priority).reversed().thenComparingInt(Job::arrival));
  var out=new ArrayList<String>();
  int seq=0;
  for(var event:events){
    if(event.equals("!"))out.add(queue.isEmpty()?"idle":queue.remove().name());
    else{
      var p=event.split(":");
      queue.add(new Job(p[0],Integer.parseInt(p[1]),seq++));
    }
  }
  return out;
}`,
    },
  );
  add(
    "rollup",
    "Whitespace-separated signed int charges and [ or ] tokens. Each bracketed group is capped at 100 cents after summing its children. Root is uncapped.",
    `static long total(Iterator<String> tokens){
  return 0;
}`,
    `try{System.out.print(Main.total(s.tokens().iterator()));}catch(IllegalArgumentException e){System.out.print("invalid");}`,
    ["3 [ 70 80 ] 4", "107"],
    [
      ["[ 90 [ 80 60 ] -100 ]", "90"],
      ["[ ] 2147483647 1", "2147483648"],
      ["[ 10", "invalid"],
      ["2 ]", "invalid"],
    ],
    {},
    {
      brief:
        "Consume a nested invoice once. Adjustments can be negative. Reject unmatched brackets with IllegalArgumentException. Maximum depth 32. Try recursion, then compare an explicit stack and explain space usage.",
      hints: [
        "Each nested call owns its subtotal.",
        "Only a matching closing token can return a capped amount.",
      ],
      solution: `static long total(Iterator<String> tokens){
  return group(tokens,false);
}
static long group(Iterator<String> tokens,boolean nested){
  long sum=0;
  while(tokens.hasNext()){
    var t=tokens.next();
    if(t.equals("]")){
      if(!nested)throw new IllegalArgumentException();
      return Math.min(100,sum);
    }
    sum+=t.equals("[")?group(tokens,true):Integer.parseInt(t);
  }
  if(nested)throw new IllegalArgumentException();
  return sum;
}`,
    },
  );
}
