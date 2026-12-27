// Private. Each file rendered in the debrief is compiled by verify-lld.
import {codingContracts} from "./machineContract.js";
import {machineIndex} from "./machineIndex.js";
const implementations:Record<string,{stem:string;scope:string;check:string;change:string;diagram:string;hint:string;comparison:string;hi:string;body:string;test:string}>={
  "lld:responsibilities": {
    "stem": "Model lending by physical copy, with a two-copy limit per member and a 14-day loan. Return the due day or −1 for refusal.",
    "scope": "Can titles repeat? Yes. Use distinct copy IDs, positive member IDs and integer days 0–365. A return requires the current borrower.",
    "check": "A borrows copies 1 and 2 on day 4, due 18. Reject copy 3 and a second claim on 1. Reject another member’s return.",
    "change": "Add one seven-day extension per loan, only through the due day. Replay must never add a second week.",
    "diagram": "Desk 1 ◆→ 0..* Loan(copy, member, due) → renewal flag",
    "hint": "Count active loans by borrower, then check the copy under the same lock.",
    "comparison": "An immutable loan snapshot simplifies reads. Scanning is fine at desk scale. When would a member index justify maintaining two structures?",
    "hi": "Copy aur title alag hain. Wapas aane par usi copy ka loan hatao.",
    "body": "record Loan(int member,int due,boolean extended){}\nprivate final Map<Integer,Loan> loans=new HashMap<>();\nsynchronized int borrow(int copy,int member,int day){\n if(copy<1||member<1||day<0||day>365||loans.containsKey(copy))return -1;\n if(loans.values().stream().filter(l->l.member==member).count()>=2)return -1;\n loans.put(copy,new Loan(member,day+14,false));return day+14;\n}\nsynchronized boolean giveBack(int c,int m){\n var l=loans.get(c);return l!=null&&l.member==m&&loans.remove(c,l);\n}\nsynchronized int extend(int c,int m,int day){\n var l=loans.get(c);\n if(l==null||l.member!=m||l.extended||day<l.due-14||day>l.due)return -1;\n loans.put(c,new Loan(m,l.due+7,true));return l.due+7;\n}",
    "test": "assert x.borrow(1,1,4)==18 && x.borrow(2,1,4)==18 && x.borrow(3,1,4)==-1;\nassert x.borrow(1,2,4)==-1 && !x.giveBack(1,2);\nassert x.extend(1,1,18)==25 && x.extend(1,1,18)==-1 && x.extend(2,1,19)==-1;\nassert x.giveBack(1,1)&&x.borrow(1,2,20)==34;"
  },
  "lld:decorator": {
    "stem": "Build a level-filtered logger with an injected output. Prefix each accepted line with a monotonic sequence starting at 1.",
    "scope": "Which levels pass? Integers 2–4. Ignore null, blank and multi-line input. One synchronous writer, at most 1000 calls.",
    "check": "Drop level 1, then accept level 2 and emit 1:ready. A rejected line consumes no number.",
    "change": "Mask the exact token SECRET before every output. A failing sink reports failure without reusing the attempted sequence. No retries.",
    "diagram": "Logger → filter → redactor → Sink.accept(line)",
    "hint": "Test with a recording list and a sink that throws. Decide when a number is consumed.",
    "comparison": "An injected function fits one output. Decorators let you vary masking order. Could an outer metrics wrapper leak original text?",
    "hi": "Filter pehle lagao, private text sink tak pahunchne se pehle hatao.",
    "body": "private int seq;\nboolean log(int level,String msg,Consumer<String> sink){\n if(level<2||level>4||msg==null||msg.isBlank()||msg.contains(\"\\n\")||msg.contains(\"\\r\"))return false;\n String line=++seq+\":\"+msg.replace(\"SECRET\",\"***\");\n try{sink.accept(line);return true;}catch(RuntimeException failure){return false;}\n}",
    "test": "var lines=new ArrayList<String>();\nassert !x.log(1,\"skip\",lines::add)&&!x.log(4,\"a\\nb\",lines::add);\nassert x.log(2,\"ready\",lines::add);\nassert !x.log(3,\"failed\",s->{throw new IllegalStateException();});\nassert x.log(4,\"SECRET\",lines::add)&&lines.equals(List.of(\"1:ready\",\"3:***\"));"
  },
  "lld:value-objects": {
    "stem": "Merge lines by SKU at a fixed unit price in cents. Reject a conflicting price or a resulting quantity above 20.",
    "scope": "Are fractional quantities allowed? No. Use positive integer SKU, quantity and unit cents up to 100000. At most 100 distinct lines.",
    "check": "Two units of SKU 7 at 125 plus one at 125 give 375. Reject a new price and leave the total unchanged.",
    "change": "Support a pluggable discount in cents on the whole subtotal. Reject negative or excessive discounts. Repricing never mutates lines.",
    "diagram": "Cart ◆→ Line(price, quantity) and Cart → Discount",
    "hint": "Keep the stored price with the quantity. Validate a new line before replacing the old one.",
    "comparison": "An immutable line prevents partial edits. A cached subtotal adds invalidation work. Where do you specify rounding?",
    "hi": "Pehle quantity aur price check karo, phir nayi line rakho.",
    "body": "record Line(int price,int qty){}\nprivate final Map<Integer,Line> lines=new HashMap<>();\nboolean add(int sku,int price,int qty){\n if(sku<=0||price<1||price>100000||qty<=0||qty>20)return false;\n var old=lines.get(sku);\n if(old==null&&lines.size()==100)return false;\n if(old!=null){if(old.price!=price)return false;qty+=old.qty;}\n if(qty>20)return false;\n lines.put(sku,new Line(price,qty));return true;\n}\nlong total(){return total(n->0);}\nlong total(LongUnaryOperator discount){\n long sum=lines.values().stream().mapToLong(l->(long)l.price*l.qty).sum();\n long d=discount.applyAsLong(sum);\n if(d<0||d>sum)throw new IllegalArgumentException();\n return sum-d;\n}",
    "test": "assert x.add(7,125,2)&&x.add(7,125,1)&&!x.add(7,124,1)&&!x.add(7,125,18);\nassert x.total()==375&&x.total(n->n/10)==338;\ntry{x.total(n->n+1);throw new AssertionError();}catch(IllegalArgumentException ok){}"
  },
  "lld:state": {
    "stem": "Track one work item from OPEN to ACTIVE to DONE. Only its assignee may finish it. Reject duplicate starts.",
    "scope": "Can tasks skip states? No. IDs are positive integers. Serialize all operations in one JVM.",
    "check": "Finish before start fails. Start with 8, reject 7 finishing, accept 8, reject repeat.",
    "change": "Allow reopen only by the previous assignee. Clear ownership when reopening and increment a revision once.",
    "diagram": "Board ◆→ Task · OPEN → ACTIVE → DONE → OPEN",
    "hint": "Write a table of actor, current state and event before picking classes.",
    "comparison": "An enum and guarded methods suffice until states grow independent behavior. How would conditional updates prevent stale commands?",
    "hi": "Har transition mein actor aur purani state dono dekho.",
    "body": "enum State{OPEN,ACTIVE,DONE}\nprivate State state=State.OPEN;\nprivate int owner,revision;\nsynchronized boolean start(int id){\n if(state!=State.OPEN||id<=0)return false;\n owner=id;state=State.ACTIVE;return true;\n}\nsynchronized boolean finish(int id){\n if(state!=State.ACTIVE||id!=owner)return false;\n state=State.DONE;return true;\n}\nsynchronized boolean reopen(int id){\n if(state!=State.DONE||id!=owner)return false;\n state=State.OPEN;owner=0;revision++;return true;\n}\nsynchronized int revision(){return revision;}",
    "test": "assert !x.finish(8)&&x.start(8)&&!x.start(8)&&!x.finish(7)&&x.finish(8)&&!x.finish(8);\nassert !x.reopen(7)&&x.reopen(8)&&!x.reopen(8)&&x.revision()==1&&x.start(9);"
  },
  "lld:uml": {
    "stem": "Extend the existing lot model with two spaces, one accessible and one ordinary. Allocate ordinary vehicles to ordinary space only. Permit holders prefer accessible space.",
    "scope": "Can a permit holder overflow? Yes. Require positive vehicle IDs, one ticket each. Return the assigned bay or FULL for refusal.",
    "check": "Permit 1 gets A, ordinary 2 gets B, 3 is refused. Duplicate 1 must not allocate again. Exiting frees the bay.",
    "change": "Take A out of service. An existing ticket survives until exit. New assignments skip A until explicitly restored.",
    "diagram": "Lot ◆→ Bay A or B ← active Ticket(vehicle) · enter → assign → exit",
    "hint": "Separate serviceability from occupancy. Test a closure while occupied.",
    "comparison": "Two flags and a ticket map suffice here. At 10000 bays consider a sorted free index. How do you keep it consistent?",
    "hi": "Bay band hone se purana ticket cancel nahi hota.",
    "body": "private final Map<Integer,String> tickets=new HashMap<>();\nprivate boolean closed;\nsynchronized String enter(int id,boolean permit){\n if(id<1)return \"FULL\";\n if(tickets.containsKey(id))return tickets.get(id);\n String bay=permit&&!closed&&!tickets.containsValue(\"A\")?\"A\":!tickets.containsValue(\"B\")?\"B\":\"FULL\";\n if(!bay.equals(\"FULL\"))tickets.put(id,bay);\n return bay;\n}\nsynchronized boolean exit(int id){return tickets.remove(id)!=null;}\nsynchronized void closeA(boolean value){closed=value;}",
    "test": "assert x.enter(1,true).equals(\"A\")&&x.enter(1,false).equals(\"A\")&&x.enter(2,false).equals(\"B\");\nassert x.enter(3,true).equals(\"FULL\");\nx.closeA(true);assert x.exit(1)&&!x.exit(1)&&x.enter(3,true).equals(\"FULL\");\nx.closeA(false);assert x.enter(3,true).equals(\"A\");"
  },
  "lld:errors": {
    "stem": "Build one vending session for a 75-cent item with two units in stock. Allow 25 and 50 cent coins. Return change on success or −1 on failure.",
    "scope": "Can customers cancel? Yes, refund all credit once. Limit credit to 200 cents. A refused vend preserves credit.",
    "check": "Insert 25, fail purchase, insert 50 and vend with zero change. A 100-cent payment returns 25. Refuse a third vend.",
    "change": "Inject a jam signal. When jammed, preserve stock and credit and allow a full refund.",
    "diagram": "Machine ◆→ Credit and Stock · collect → dispense or refund",
    "hint": "Write the before and after balances for a rejected action.",
    "comparison": "A small state machine localizes validation. A hardware adapter needs reconciliation on uncertain dispense. What if a sensor times out?",
    "hi": "Jam par paisa aur stock dono bachne chahiye.",
    "body": "private int stock=2,credit;\nboolean insert(int c){\n if((c!=25&&c!=50)||credit+c>200)return false;\n credit+=c;return true;\n}\nint refund(){int old=credit;credit=0;return old;}\nint buy(){return buy(false);}\nint buy(boolean jam){\n if(jam||stock==0||credit<75)return -1;\n stock--;return refund()-75;\n}",
    "test": "assert !x.insert(10)&&x.insert(25)&&x.buy()==-1&&x.insert(50);\nassert x.buy(true)==-1&&x.refund()==75&&x.refund()==0;\nassert x.insert(25)&&x.insert(50)&&x.buy()==0;\nassert x.insert(50)&&x.insert(50)&&x.buy()==25;\nassert x.insert(50)&&x.insert(50)&&x.buy()==-1&&x.refund()==100;"
  },
  "lld:commands": {
    "stem": "Dispense exact cash from one 50 note and three 20 notes. Reject impossible amounts without consuming notes.",
    "scope": "Is balance checked here? No, only physical notes. Accept positive amounts through 110. Prefer larger denominations when feasible.",
    "check": "60 uses three 20s. Then 40 fails and 50 still succeeds. 30 must fail on a fresh drawer.",
    "change": "Add a positive request ID. Replay identical amounts with the original outcome, including failure. Reject ID reuse for another amount.",
    "diagram": "Drawer ◆→ Notes and Receipt(id, amount, outcome) · plan → debit → record",
    "hint": "Compute a feasible bundle before mutating counts. Try 60 with greedy first.",
    "comparison": "Bounded search handles noncanonical denominations. A durable journal would be needed across restarts. How do you handle a crash after dispense?",
    "hi": "Pehle poora combination banao, phir notes ghatao.",
    "body": "record Receipt(int amount,boolean paid){}\nprivate int fifty=1,twenty=3;\nprivate final Map<Integer,Receipt> seen=new HashMap<>();\nsynchronized boolean cash(int id,int amount){\n if(id<1||amount<=0||amount>110)return false;\n var r=seen.get(id);if(r!=null)return r.amount==amount&&r.paid;\n boolean ok=cash(amount);\n seen.put(id,new Receipt(amount,ok));return ok;\n}\nsynchronized boolean cash(int amount){\n if(amount<=0||amount>110)return false;\n boolean ok=false;\n for(int f=Math.min(fifty,amount/50);f>=0;f--){\n  int rest=amount-50*f;\n  if(rest%20==0&&rest/20<=twenty){fifty-=f;twenty-=rest/20;ok=true;break;}\n }\n return ok;\n}",
    "test": "assert !x.cash(1,30)&&!x.cash(1,60)&&x.cash(2,60)&&x.cash(2,60);\nassert !x.cash(2,50)&&!x.cash(3,40)&&x.cash(4,50)&&!x.cash(5,50);"
  },
  "lld:strategy": {
    "stem": "Split a positive integral cent amount evenly across a stable list of 1–100 members. Allocate spare cents in list order.",
    "scope": "Can amounts be smaller than the group? Yes, allow zero shares. Use amounts up to one million cents.",
    "check": "10 among 3 gives 4,3,3. 1 among 3 gives 1,0,0. Reject an empty group.",
    "change": "Add weighted splitting with positive weights up to 100. Floor each proportional share then distribute remaining cents in input order. Preserve equal split.",
    "diagram": "Splitter → Weight policy → ordered shares",
    "hint": "Prove that floors cannot exceed the original sum. Widen products before division.",
    "comparison": "One general method can serve both policies. Largest remainder gives different fairness. Which rule would finance prefer?",
    "hi": "Har paisa kisi share mein jaana chahiye. Rounding ke baad sum dobara dekho.",
    "body": "int[] equal(int cents,int n){\n if(n<1||n>100)throw new IllegalArgumentException();\n int[] w=new int[n];Arrays.fill(w,1);return split(cents,w);\n}\nint[] split(int cents,int... w){\n if(cents<1||cents>1000000||w.length<1||w.length>100)throw new IllegalArgumentException();\n int sum=0;\n for(int v:w){if(v<1||v>100)throw new IllegalArgumentException();sum+=v;}\n int[] result=new int[w.length];int left=cents;\n for(int i=0;i<w.length;i++){result[i]=(int)((long)cents*w[i]/sum);left-=result[i];}\n for(int i=0;i<left;i++)result[i]++;\n return result;\n}",
    "test": "assert Arrays.equals(x.equal(10,3),new int[]{4,3,3});\nassert Arrays.equals(x.equal(1,3),new int[]{1,0,0});\nassert Arrays.equals(x.split(10,1,2),new int[]{4,6});\ntry{x.equal(2,0);throw new AssertionError();}catch(IllegalArgumentException ok){}\ntry{x.split(2,0);throw new AssertionError();}catch(IllegalArgumentException ok){}"
  },
  "lld:observer": {
    "stem": "Deliver an event to named email and SMS channels. Return failed names in registration order and keep processing after an exception.",
    "scope": "What is success? A synchronous callback returns normally. Single dispatcher, no reentrancy, positive event ID and up to eight unique names.",
    "check": "Email succeeds, SMS throws, report only SMS. A retry must skip email and retry SMS.",
    "change": "Register a push channel after the first send. It receives a replay once. Previously successful channels remain suppressed.",
    "diagram": "Dispatcher → 1..8 Channel callbacks · ledger(event, channel)",
    "hint": "Track success separately per destination. Test a throwing fake between two successful callbacks.",
    "comparison": "An ordered registry avoids a type switch. A crash between a remote effect and the local ledger needs provider idempotency. Where should retries live?",
    "hi": "Ek channel ki failure se doosre successful channel ko repeat mat karo.",
    "body": "record Key(int id,String channel){}\nprivate final Map<String,IntConsumer> channels=new LinkedHashMap<>();\nprivate final Set<Key> sent=new HashSet<>();\nboolean add(String name,IntConsumer callback){\n return name!=null&&!name.isBlank()&&callback!=null&&channels.size()<8&&channels.putIfAbsent(name,callback)==null;\n}\nList<String> send(int id){\n if(id<1)throw new IllegalArgumentException();\n var failed=new ArrayList<String>();\n channels.forEach((name,fn)->{\n  var k=new Key(id,name);\n  if(!sent.contains(k))try{fn.accept(id);sent.add(k);}catch(RuntimeException error){failed.add(name);}\n });\n return List.copyOf(failed);\n}",
    "test": "var calls=new ArrayList<String>();\nassert x.add(\"email\",i->calls.add(\"email\"));\nassert x.add(\"sms\",i->{if(!calls.contains(\"sms\")){calls.add(\"sms\");throw new IllegalStateException();}calls.add(\"retry\");});\nassert x.send(1).equals(List.of(\"sms\"));\nassert x.add(\"push\",i->calls.add(\"push\"))&&x.send(1).isEmpty()&&x.send(1).isEmpty();\nassert calls.equals(List.of(\"email\",\"sms\",\"retry\",\"push\"));"
  },
  "lld:repository": {
    "stem": "Maintain absolute paths below root. Create a directory or file only under an existing directory. Return sorted immediate names.",
    "scope": "Allowed names? ASCII lower-case letters only. Reject trailing separators, repeated separators, duplicate paths and dot segments. No real files.",
    "check": "Create /a then /a/b as a file. Refuse /a/b/c. Root lists only a. Missing directory listing throws.",
    "change": "Support deletion of a file or empty directory. Reject root and nonempty directory deletion. A freed name is reusable.",
    "diagram": "Tree ◆→ Entry(path, directory) → parent path",
    "hint": "Check the immediate parent and segment boundary. Try /a beside /ab.",
    "comparison": "A flat index gives simple lookup with linear listing. A composite tree gives direct children but needs careful ownership. How would rename work?",
    "hi": "Prefix akela kaafi nahi. /ab ko /a ka child mat maano.",
    "body": "private final Map<String,Boolean> paths=new TreeMap<>(Map.of(\"/\",true));\nboolean create(String p,boolean dir){\n if(p==null||!p.matches(\"(/[a-z]+)+\"))return false;\n String parent=p.substring(0,Math.max(1,p.lastIndexOf('/')));\n return Boolean.TRUE.equals(paths.get(parent))&&paths.putIfAbsent(p,dir)==null;\n}\nList<String> list(String p){\n if(!Boolean.TRUE.equals(paths.get(p)))throw new IllegalArgumentException();\n String prefix=p.equals(\"/\")?p:p+\"/\";\n return paths.keySet().stream().filter(k->k.startsWith(prefix)&&k.length()>prefix.length())\n  .map(k->k.substring(prefix.length())).filter(n->!n.contains(\"/\")).toList();\n}\nboolean delete(String p){\n if(\"/\".equals(p)||!paths.containsKey(p)||paths.get(p)&&!list(p).isEmpty())return false;\n paths.remove(p);return true;\n}",
    "test": "assert x.create(\"/a\",true)&&x.create(\"/a/b\",false)&&!x.create(\"/a/b/c\",false);\nassert x.list(\"/\").equals(List.of(\"a\"))&&!x.delete(\"/a\")&&!x.create(\"/a/../b\",false);\nassert x.create(\"/ab\",false)&&x.delete(\"/a/b\")&&x.delete(\"/a\")&&!x.delete(\"/\");\nassert x.create(\"/a\",false)&&x.list(\"/\").equals(List.of(\"a\",\"ab\"));"
  },
  "lld:testing": {
    "stem": "Build a two-entry access-order cache for integer keys and non-null values. Reads refresh recency. A missing key returns null.",
    "scope": "What counts as access? Reads and overwrites. Single writer, no expiry. Require average constant-time lookup.",
    "check": "Put 1 and 2, read 1 and put 3. Evict 2. Overwriting 1 must return the latest value.",
    "change": "Add an inclusive backing map as L2. Promote L2 hits to L1. Write through and invalidate both tiers. Expose L1 membership without touching recency.",
    "diagram": "Store ◆→ L1 access order and L2 map · miss → promote",
    "hint": "Separate peek from get. Trace order after an overwrite and a lower-level hit.",
    "comparison": "LinkedHashMap provides access order. A map and explicit list allow custom policy but require coordinated updates. What changes under concurrent loads?",
    "hi": "Peek se order nahi badalna chahiye. Promotion par purani entry nikal sakti hai.",
    "body": "private final Map<Integer,String> l2=new HashMap<>();\nprivate final LinkedHashMap<Integer,String> l1=new LinkedHashMap<>(4,.75f,true);\nprivate void cache(int k,String v){l1.put(k,v);if(l1.size()>2)l1.pollFirstEntry();}\nvoid put(int k,String v){l2.put(k,Objects.requireNonNull(v));cache(k,v);}\nString get(int k){\n var v=l1.get(k);\n if(v==null&&(v=l2.get(k))!=null)cache(k,v);\n return v;\n}\nboolean hot(int k){return l1.containsKey(k);}\nvoid remove(int k){l1.remove(k);l2.remove(k);}",
    "test": "x.put(1,\"a\");x.put(2,\"b\");assert x.get(1).equals(\"a\");x.put(3,\"c\");\nassert !x.hot(2)&&x.get(2).equals(\"b\")&&x.hot(2)&&!x.hot(1);\nx.put(1,\"d\");assert x.get(1).equals(\"d\");x.remove(1);assert x.get(1)==null;"
  },
  "lld:scheduler": {
    "stem": "One car starts on floor 0 going up. Queue distinct stops on floors 0–9. Each step visits the nearest stop ahead or reverses if none.",
    "scope": "Does a step move one floor? It moves to a requested stop. Serve the current floor first. Return −1 when idle.",
    "check": "Request 5,2,5. Stop at 2, add 1, then visit 5 and 1. Ignore invalid floors.",
    "change": "Allow cancellation of pending stops. Cancelling the last forward stop must trigger reversal on the next step.",
    "diagram": "Car → sorted stops · request → choose direction → serve",
    "hint": "Use ceiling and floor relative to current position. Recheck direction only when needed.",
    "comparison": "A sorted set simplifies directional lookup. FIFO improves arrival fairness. Can a stream of nearby stops delay distant riders?",
    "hi": "Pehle current direction mein dekho. Aage stop nahi hai tabhi palto.",
    "body": "private int floor;\nprivate boolean up=true;\nprivate final NavigableSet<Integer> stops=new TreeSet<>();\nboolean request(int n){return n>=0&&n<=9&&stops.add(n);}\nboolean cancel(int n){return stops.remove(n);}\nprivate Integer candidate(){return up?stops.ceiling(floor):stops.floor(floor);}\nint step(){\n if(stops.isEmpty())return -1;\n if(candidate()==null)up=!up;\n floor=candidate();stops.remove(floor);return floor;\n}",
    "test": "assert x.request(5)&&x.request(2)&&!x.request(5)&&!x.request(10);\nassert x.step()==2&&x.request(1)&&x.step()==5&&x.step()==1&&x.step()==-1;\nassert x.request(0)&&x.request(7)&&x.cancel(0)&&x.step()==7;"
  },
  "lld:concurrency": {
    "stem": "Reserve an entire group of distinct seat numbers 1–8 atomically. A positive booking ID can claim one set. Replaying the same set succeeds.",
    "scope": "Does order matter? No. Reject changed or empty sets and overlapping seats. Two threads may call concurrently.",
    "check": "Book 1 and 2 under A. Refuse B for 2 and 3. C can still claim 3. Race two groups for seat 8 and require exactly one winner.",
    "change": "Add owner-keyed cancellation. Release exactly the original set once. Keep cancelled IDs unusable even after another booking claims a released seat.",
    "diagram": "BoxOffice ◆→ Booking(id, seats) · validate → claim all → release once",
    "hint": "Snapshot the submitted set and cover conflict detection plus publication with one synchronization boundary.",
    "comparison": "A coarse lock fits eight seats. Independent locks need a stable order. How would you preserve all-or-none behavior across JVMs?",
    "hi": "Pehle poori group availability dekho. Ek seat fail ho toh aadhi booking mat rakho.",
    "body": "private final Map<Integer,Set<Integer>> ids=new HashMap<>();\nprivate final Set<Integer> taken=new HashSet<>();\nsynchronized boolean book(int id,List<Integer> request){\n if(id<1||request.isEmpty()||request.size()>8)return false;\n var group=Set.copyOf(request);\n if(group.size()!=request.size()||group.stream().anyMatch(n->n<1||n>8))return false;\n if(ids.containsKey(id))return ids.get(id).equals(group);\n if(!Collections.disjoint(group,taken))return false;\n taken.addAll(group);ids.put(id,group);return true;\n}\nsynchronized boolean cancel(int id){\n var old=ids.get(id);if(old==null||old.isEmpty())return false;\n taken.removeAll(old);ids.put(id,Set.of());return true;\n}",
    "test": "assert x.book(1,List.of(1,2))&&x.book(1,List.of(2,1))&&!x.book(1,List.of(2));\nassert !x.book(2,List.of(2,3))&&x.book(3,List.of(3))&&!x.book(4,List.of(4,4));\nassert x.cancel(1)&&x.book(2,List.of(2,1))&&!x.cancel(1)&&!x.book(1,List.of(1,2));\nrace(()->x.book(7,List.of(8)),()->x.book(8,List.of(8)));"
  },
  "lld:boundaries": {
    "stem": "Allocate one idle driver per request. Drivers 1 and 2 start at positions 0 and 10. Minimize absolute distance, breaking ties by lower driver ID.",
    "scope": "Can two riders request at once? Yes. Coordinates are integers 0–100. Riders use positive request IDs and retry with identical input.",
    "check": "A ride at 5 receives driver 1. A retry returns 1. Another request gets 2. Return −1 when none are free.",
    "change": "Finish by request ID at a new position. Duplicate finishes must never release a driver assigned to a later ride. Completed request retries keep their original result.",
    "diagram": "Dispatch → driver positions and assignment history · allocate → finish",
    "hint": "Keep current assignments separate from earlier decisions. Check the ID on release.",
    "comparison": "A synchronized scan suffices for two drivers. A spatial index speeds selection but still needs a conditional claim. How do you prevent stale releases?",
    "hi": "Driver number dobara use hota hai. Purani ride ka finish nayi ride ko free na kare.",
    "body": "private final int[] pos={0,10};\nprivate final int[] busy=new int[2];\nprivate final Map<Integer,Integer> history=new HashMap<>();\nsynchronized int ride(int id,int at){\n if(id<=0||at<0||at>100)return -1;\n if(history.containsKey(id))return history.get(id);\n int pick=-1;\n for(int i=0;i<2;i++)if(busy[i]==0&&(pick<0||Math.abs(pos[i]-at)<Math.abs(pos[pick]-at)))pick=i;\n if(pick<0)return -1;\n busy[pick]=id;history.put(id,pick+1);return pick+1;\n}\nsynchronized boolean finish(int id,int at){\n int i=history.getOrDefault(id,0)-1;\n if(i<0||busy[i]!=id||at<0||at>100)return false;\n pos[i]=at;busy[i]=0;return true;\n}",
    "test": "assert x.ride(1,5)==1&&x.ride(1,5)==1&&x.ride(2,0)==2&&x.ride(3,8)==-1;\nassert x.finish(1,3)&&x.ride(3,8)==1&&!x.finish(1,2)&&x.ride(4,0)==-1;\nassert x.finish(3,4);race(()->x.ride(5,0)==1,()->x.ride(6,1)==1);"
  },
  "lld:refactoring": {
    "stem": "Refactor a checkout conditional into a single-order workflow. A payment callback receives positive cents. Only approved orders may enter preparation and then ship.",
    "scope": "Does a decline close an order? No. A declined payment can retry. Serialize commands and use a synchronous fake with definite outcomes.",
    "check": "Reject shipment before preparation. Decline once then pay 250. A duplicate payment must not invoke the callback again.",
    "change": "Add a second payment strategy and allow cancellation only before preparation. A paid cancellation needs a successful refund for the exact amount. A failed refund preserves paid state.",
    "diagram": "Order → Payment function · NEW → PAID → COOKING → SENT",
    "hint": "Represent refusal as an outcome. Keep a recording fake for every side effect.",
    "comparison": "A small enum plus injected functions serves four events. State objects fit independently growing states. What if refund outcome is uncertain?",
    "hi": "Refund fail ho toh order paid hi rehna chahiye. Dobara payment mat lo.",
    "body": "enum Phase{NEW,PAID,COOKING,SENT,CANCELLED}\nprivate Phase phase=Phase.NEW;\nprivate int amount;\nboolean pay(int cents,IntPredicate method){\n if(phase!=Phase.NEW||cents<=0||!method.test(cents))return false;\n amount=cents;phase=Phase.PAID;return true;\n}\nboolean cook(){if(phase!=Phase.PAID)return false;phase=Phase.COOKING;return true;}\nboolean ship(){if(phase!=Phase.COOKING)return false;phase=Phase.SENT;return true;}\nboolean cancel(IntPredicate refund){\n if(phase!=Phase.NEW&&(phase!=Phase.PAID||!refund.test(amount)))return false;\n phase=Phase.CANCELLED;return true;\n}",
    "test": "assert !x.ship()&&!x.pay(250,c->false)&&x.pay(250,c->c==250);\nassert !x.pay(250,c->{throw new AssertionError();});\nassert !x.cancel(c->false)&&x.cancel(c->c==250)&&!x.cook();\nvar y=new Solution();assert y.pay(100,c->true)&&y.cook()&&!y.cancel(c->true)&&y.ship();"
  },
  "lld:lld-interview": {
    "stem": "Allow two requests per client in any rolling 1000 ms interval. Use nondecreasing synthetic milliseconds starting at zero, with independent positive client IDs.",
    "scope": "Which boundary expires? Drop timestamps at or before now minus 1000. Rejections consume no capacity. Support concurrent calls at equal times.",
    "check": "For client A accept 0 and 1, deny 999 and accept 1000. Another client at 1000 succeeds. Race two requests for one remaining permit.",
    "change": "Make the positive cap configurable per client. A lower cap must respect earlier accepted calls until they expire. Reject invalid configuration.",
    "diagram": "Limiter ◆→ per-client timestamp queue and cap · expire → compare → admit",
    "hint": "Keep accepted timestamps in order. Make expiration and admission one critical section.",
    "comparison": "A rolling deque gives exact limits at memory cost proportional to traffic. A token bucket has different burst semantics. How will you reclaim inactive clients?",
    "hi": "Sirf accepted calls gino. Window se bahar jaate hi purana timestamp hatao.",
    "body": "private final Map<Integer,Deque<Long>> visits=new HashMap<>();\nprivate final Map<Integer,Integer> limits=new HashMap<>();\nsynchronized void limit(int id,int cap){\n if(id<=0||cap<=0)throw new IllegalArgumentException();\n limits.put(id,cap);\n}\nsynchronized boolean admit(int id,long now){\n if(id<=0||now<0)return false;\n var q=visits.computeIfAbsent(id,k->new ArrayDeque<>());\n while(!q.isEmpty()&&q.peekFirst()<=now-1000)q.removeFirst();\n if(q.size()>=limits.getOrDefault(id,2))return false;\n q.addLast(now);return true;\n}",
    "test": "assert x.admit(1,0)&&x.admit(1,1)&&!x.admit(1,999)&&x.admit(1,1000)&&x.admit(2,1000);\nx.limit(1,1);assert !x.admit(1,1001)&&x.admit(1,2000);\nassert x.admit(3,2000);race(()->x.admit(3,2000),()->x.admit(3,2000));\ntry{x.limit(3,0);throw new AssertionError();}catch(IllegalArgumentException ok){}"
  }
};
const raceHelper=`
 static void race(Callable<Boolean> a,Callable<Boolean> b)throws Exception{
  var gate=new CyclicBarrier(2);
  try(var pool=Executors.newFixedThreadPool(2)){
   var one=pool.submit(()->{gate.await(2,TimeUnit.SECONDS);return a.call();});
   var two=pool.submit(()->{gate.await(2,TimeUnit.SECONDS);return b.call();});
   assert one.get(3,TimeUnit.SECONDS)^two.get(3,TimeUnit.SECONDS);
  }
 }
`;
export function machineFiles(key:string){
 const r=implementations[key];
 return {
 "Solution.java":"import java.util.*;\nimport java.util.function.*;\nfinal class Solution {\n"+r.body+"\n}\n",
 "Checks.java":"import java.util.*;\nimport java.util.concurrent.*;\nclass Checks {\n"+(r.test.includes("race(")?raceHelper:"")+" public static void main(String[] args)throws Exception{\nvar x=new Solution();\n"+r.test+"\n}\n}\n"
 };
}
export const machineBriefs=Object.fromEntries(machineIndex.filter(m=>implementations[m.key]).map(({key,title},i)=>{
 const r=implementations[key];
 const files=machineFiles(key);
 const {choices,contract}=codingContracts[key];
 const options:[string,string][]=[
   [choices[0],"Keep the invariant visible at one decision point. "+r.hint],
   [choices[1],"Name the extra state or collaborator and prove it stays consistent. "+r.comparison],
   [choices[2],"Trace this approach against the rejection or boundary example. "+r.hint]
 ];
 const shift=i%3;
 return [key,{
  mode:"Machine coding" as const, area:"Machine coding · "+title,stem:r.stem,
  acceptance:[r.scope,r.check,"Java 21 · Solution with a no-argument constructor and instance methods. "+contract[0],"Use one JVM with synthetic inputs. Assume non-null parameters unless specified. Submit your requirements, class relationships, invariant, complexity target and implementation plan first. Then write Solution.java and Checks.java externally. Report observed results and one failing test."],
  options:options.slice(shift).concat(options.slice(0,shift)),miss:2-shift,discussion:true,
  hint:"Write a state table for the first example and a rejected operation. What must stay unchanged?",
  runHint:r.hint,change:r.change+" "+contract[1]+". Refactor one decision, rerun the original checks and defend one alternative. Report any uncertainty.",
  changeHint:"Write the new failure test first. Preserve the previous public behavior where the customer has not changed it.",
  comparison:r.comparison+" "+r.hi,repair:"Sketch a smaller design. Explain what would force you to split it and write a counterexample.",
  reference:r.diagram+"\n\nJava 21 · javac Solution.java Checks.java && java -ea Checks\n\n"+Object.entries(files).map(([name,code])=>"// "+name+"\n"+code).join("\n")
 }];
}));
