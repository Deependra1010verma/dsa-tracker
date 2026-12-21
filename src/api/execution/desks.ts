import type { Code } from "./contract.js";
import type { Spec } from "./java.js";
import { machineBriefs, machineFiles } from "../career/machineCases.js";

type Scenario = [string, string];
type Extra = { brief: string; change: string; solution: string; hint: string; why: string };
const race = `static String race(Callable<Boolean> left,Callable<Boolean> right)throws Exception {
 var gate=new CyclicBarrier(2);
 try(var pool=Executors.newFixedThreadPool(2)){
  var a=pool.submit(()->{gate.await(1,TimeUnit.SECONDS);return left.call();});
  var b=pool.submit(()->{gate.await(1,TimeUnit.SECONDS);return right.call();});
  return ""+((a.get(2,TimeUnit.SECONDS)?1:0)+(b.get(2,TimeUnit.SECONDS)?1:0));
 }
}`;
const imports =
  "import java.util.*;\nimport java.util.function.*;\nimport java.util.concurrent.*;\n";
const defaults: Record<string, string> = {
  boolean: "return false;",
  int: "return -1;",
  long: "return 0;",
  String: 'return "-";',
  "int[]": "return new int[0];",
  "List<String>": "return List.of();",
  void: "",
};
export function registerDesks(map: Map<Code, Spec>) {
  function desk(
    key: string,
    base: string,
    more: string,
    commands: string,
    observe: string,
    tests: Scenario[],
    evolve: Scenario[],
    extra?: Extra,
  ) {
    const topic = "lld:" + key,
      id = ("desk-" + key) as Code;
    const task = machineBriefs[topic];
    const body =
      extra?.solution ??
      machineFiles(topic)["Solution.java"].split("class Solution {\n")[1].trim().slice(0, -1);
    const explanation = extra?.why ?? task.comparison;
    const signatures = (base + (more ? "; " + more : "")).split(/; */);
    const makeStub = (sig: string) => {
      const type = sig.split(" ")[0];
      if (!Object.hasOwn(defaults, type)) throw Error(sig);
      return "  public " + sig + " { " + defaults[type] + " }";
    };
    const solution =
      "package project;\n" +
      imports +
      "public class Solution {\n" +
      body
        .replace(
          "private boolean cash(int amount){",
          "boolean cash(int amount){ if(amount<=0||amount>110)return false;",
        )
        .replace(
          /^(\s*)(synchronized )?(boolean|int|long|String|void|List<String>|int\[\]) (\w+)\(/gm,
          (all, ws, sync, t, n) =>
            signatures.some((x) => x.startsWith(t + " " + n + "("))
              ? ws + "public " + (sync ?? "") + t + " " + n + "("
              : all,
        ) +
      "\n}\n";
    const files = (text: string) => ({
      "Main.java": `import project.Solution;
class Main {
  static Solution open(){ return new Solution(); }
}`,
      "project/Solution.java": text,
      "project/Checks.java":
        "package project;\n// Optional local assertions. Called before each fresh scenario.\npublic class Checks {\n  public static void verify() throws Exception {}\n}\n",
    });
    const changed = extra?.change ?? task.change;
    const aliases = commands.split(" + ");
    for (const step of [false, true]) {
      const which = step ? (("change-" + id) as Code) : id;
      const [sample, ...checks] = step
        ? [
            evolve[0],
            ...tests.map(([input, expected]): Scenario => [
              input,
              key === "testing" && input.endsWith("G 2") ? "ok | ok | a | ok | b" : expected,
            ]),
            ...evolve.slice(1),
          ]
        : tests;
      const stem = extra?.brief ?? [task.stem, task.acceptance[0], task.acceptance[1]].join(" ");
      const methods = step ? signatures : base.split(/; */);
      const start =
        "package project;\n" +
        imports +
        "public class Solution {\n" +
        methods.map(makeStub).join("\n") +
        "\n}\n";
      const driver = `${imports}
class Judge {
 ${race}
 public static void main(String[] args)throws Exception{
  project.Checks.verify();
  var x=Main.open();
  var in=new Scanner(System.in).useDelimiter(";");
  var calls=new ArrayList<String>();
  var out=new ArrayList<String>();
  while(in.hasNext()){
   var s=new Scanner(in.next().trim());
   if(!s.hasNext())continue;
   String op=s.next();
   try{
    Object v=switch(op){
     ${observe.split("//changed")[0]}
     ${step ? (observe.split("//changed")[1] ?? "") : ""}
     default->throw new IllegalArgumentException();
    };
    out.add(String.valueOf(v));
   }catch(IllegalArgumentException e){out.add("invalid");}
  }
  System.out.print(String.join(" | ",out));
 }
}`;
      map.set(which, {
        brief:
          stem +
          (step ? " Change request · " + changed : "") +
          " In-memory Java only. Keep Main.open() and the public Solution interface. Choose your own internal design.",
        format:
          "Edit project/Solution.java. " +
          methods.join(" · ") +
          ". Separate commands with ; and arguments with spaces. " +
          aliases.slice(0, step ? 2 : 1).join(" ") +
          ". Invalid arguments thrown as IllegalArgumentException display invalid. Run your own checks in project/Checks.java.",
        starter: { files: files(start), input: sample[0] },
        reference: files(
          key === "testing" && !step
            ? solution.replace("if(v==null&&(v=l2.get(k))!=null)cache(k,v);", "")
            : solution,
        ),
        sample,
        checks,
        driver,
        hints: [
          step
            ? "Write a new failing test before editing. List the original operations that must still work."
            : "Draw the owner of each mutable field. Try the same operation twice before coding the happy path.",
          extra?.hint ?? (step ? task.changeHint : task.runHint),
        ],
        review: {
          why: explanation,
          change:
            "Explain your atomicity boundary and the cost of the busiest operation. What does a customer see after a timeout? Defend a simpler alternative.",
        },
      });
    }
  }
  desk(
    "responsibilities",
    "int borrow(int copy,int member,int day); boolean giveBack(int copy,int member)",
    "int extend(int copy,int member,int day)",
    "B copy member day, R copy member + E copy member day. Invalid extension returns -1",
    `case "B"->x.borrow(s.nextInt(),s.nextInt(),s.nextInt());case "R"->x.giveBack(s.nextInt(),s.nextInt());//changed
case "E"->x.extend(s.nextInt(),s.nextInt(),s.nextInt());`,
    [
      ["B 1 2 4;R 1 2", "18 | true"],
      ["B 1 1 0;B 2 1 1;B 3 1 2;R 1 2;B 1 2 3", "14 | 15 | -1 | false | -1"],
      ["B 0 1 1;B 4 1 366;B 4 1 365", "-1 | -1 | 379"],
    ],
    [
      ["B 2 3 1;E 2 3 15", "15 | 22"],
      ["B 1 1 0;E 1 2 1;E 1 1 1;E 1 1 2", "14 | -1 | 21 | -1"],
      ["B 1 1 0;E 1 1 15", "14 | -1"],
    ],
  );
  desk(
    "decorator",
    "boolean log(int level,String message,Consumer<String> sink)",
    "",
    "L level token. Output decision immediately followed by emitted lines + F level token makes the sink throw. Replace SECRET by ***",
    `case "L","F"->{calls.clear();boolean ok=x.log(s.nextInt(),s.next(),t->{if(op.equals("F"))throw new IllegalStateException();calls.add(t);});yield ok+calls.toString();}`,
    [
      ["L 1 low;L 2 ok", "false[] | true[1:ok]"],
      ["L 5 X;L 4 hi;L 2 next", "false[] | true[1:hi] | true[2:next]"],
      ["L 0 a", "false[]"],
    ],
    [
      ["L 3 SECRET", "true[1:***]"],
      ["F 2 fail;L 2 ok", "false[] | true[2:ok]"],
      ["L 3 SECRETSECRET", "true[1:******]"],
    ],
  );
  desk(
    "value-objects",
    "boolean add(int sku,int price,int qty); long total()",
    "long total(LongUnaryOperator discount)",
    "A sku price qty, T + D cents",
    `case "A"->x.add(s.nextInt(),s.nextInt(),s.nextInt());case "T"->x.total();//changed
case "D"->{long d=s.nextLong();yield x.total(n->d);}`,
    [
      ["A 7 125 2;T", "true | 250"],
      ["A 1 1 20;A 1 1 1;A 1 2 1;T", "true | false | false | 20"],
      ["A 0 3 4;A 1 100001 1;T", "false | false | 0"],
    ],
    [
      ["A 1 30 2;D 10;T", "true | 50 | 60"],
      ["D 1;D -1", "invalid | invalid"],
      ["A 1 4 1;D 4;T", "true | 0 | 4"],
    ],
  );
  desk(
    "state",
    "boolean start(int id); boolean finish(int id)",
    "boolean reopen(int id); int revision()",
    "S id, F id + R id, V",
    `case "S"->x.start(s.nextInt());case "F"->x.finish(s.nextInt());//changed
case "R"->x.reopen(s.nextInt());case "V"->x.revision();`,
    [
      ["S 1;F 1", "true | true"],
      ["F 1;S 0;S 2;S 1;F 1", "false | false | true | false | false"],
      ["S 7;F 7;F 7", "true | true | false"],
    ],
    [
      ["S 1;F 1;R 1;V", "true | true | true | 1"],
      ["R 0;V", "false | 0"],
      ["S 2;F 2;R 1;R 2;R 2;S 3;V", "true | true | false | true | false | true | 1"],
    ],
  );
  desk(
    "uml",
    "String enter(int id,boolean permit); boolean exit(int id)",
    "void closeA(boolean closed)",
    "E id true/false, X id + C boolean returns ok",
    `case "E"->x.enter(s.nextInt(),s.nextBoolean());case "X"->x.exit(s.nextInt());//changed
case "C"->{x.closeA(s.nextBoolean());yield "ok";}`,
    [
      ["E 1 true;E 2 false", "A | B"],
      ["E 1 false;E 2 false;E 1 true;X 1;E 2 false", "B | FULL | B | true | B"],
      ["E 0 true;E 1 true;E 2 true;E 3 true", "FULL | A | B | FULL"],
    ],
    [
      ["C true;E 1 true", "ok | B"],
      ["E 1 true;C true;E 1 true;X 1;E 2 true", "A | ok | A | true | B"],
      ["C true;C false;E 1 true", "ok | ok | A"],
    ],
  );
  desk(
    "errors",
    "boolean insert(int cents); int refund(); int buy()",
    "int buy(boolean jam)",
    "I cents, R, B + J simulates a jam",
    `case "I"->x.insert(s.nextInt());case "R"->x.refund();case "B"->x.buy();//changed
case "J"->x.buy(true);`,
    [
      ["I 50;I 25;B", "true | true | 0"],
      ["I 20;I 25;B;R;R", "false | true | -1 | 25 | 0"],
      [
        "I 50;I 50;B;I 50;I 50;B;I 50;I 50;B",
        "true | true | 25 | true | true | 25 | true | true | -1",
      ],
    ],
    [
      ["I 50;J;R", "true | -1 | 50"],
      ["I 50;I 50;J;B", "true | true | -1 | 25"],
      ["J;R", "-1 | 0"],
    ],
  );
  desk(
    "commands",
    "boolean cash(int amount)",
    "boolean cash(int id,int amount)",
    "C amount + R id amount. Retain C for legacy callers",
    `case "C"->x.cash(s.nextInt());//changed
case "R"->x.cash(s.nextInt(),s.nextInt());`,
    [
      ["C 60;C 50", "true | true"],
      ["C 30;C 110;C 20", "false | true | false"],
      ["C 0;C 40;C 40;C 70", "false | true | false | true"],
    ],
    [
      ["R 1 50;R 1 50", "true | true"],
      ["R 1 50;R 1 20;C 60", "true | false | true"],
      ["R 2 30;R 2 20;C 110", "false | false | true"],
    ],
  );
  desk(
    "strategy",
    "int[] equal(int cents,int n)",
    "int[] split(int cents,int... weights)",
    "E cents count. Throw on invalid inputs + W cents followed by weights",
    `case "E"->Arrays.toString(x.equal(s.nextInt(),s.nextInt()));//changed
case "W"->Arrays.toString(x.split(s.nextInt(),s.tokens().mapToInt(Integer::parseInt).toArray()));`,
    [
      ["E 10 3", "[4, 3, 3]"],
      ["E 1 3", "[1, 0, 0]"],
      ["E 5 0;E 0 2", "invalid | invalid"],
    ],
    [
      ["W 10 1 2", "[4, 6]"],
      ["W 4 0 1", "invalid"],
      ["W 1000000 100 100", "[500000, 500000]"],
    ],
  );

  desk(
    "observer",
    "boolean add(String name,IntConsumer handler); List<String> send(int id)",
    "",
    "A name ok/fail, S id shows failed names followed by callback order. Retry failures only + Register new channels between sends",
    `case "A"->{var name=s.next();var fail=s.next().equals("fail");yield x.add(name,n->{calls.add(name+n);if(fail)throw new IllegalStateException();});}case "S"->{calls.clear();yield x.send(s.nextInt())+calls.toString();}`,
    [
      ["A sms fail;A mail ok;S 1", "true | true | [sms][sms1, mail1]"],
      ["A a ok;A a fail;S 1;S 1", "true | false | [][a1] | [][]"],
      ["S 0", "invalid"],
    ],
    [
      ["A m ok;S 1;A p ok;S 1", "true | [][m1] | true | [][p1]"],
      ["A z fail;S 3;A a ok;S 3;S 3", "true | [z][z3] | true | [z][z3, a3] | [z][z3]"],
      ["A b ok;S 1;A c ok;S 2", "true | [][b1] | true | [][b2, c2]"],
    ],
  );
  desk(
    "repository",
    "boolean create(String path,boolean directory); List<String> list(String path)",
    "boolean delete(String path)",
    "D path directory, F path file, L path list + X path",
    `case "D","F"->x.create(s.next(),op.equals("D"));case "L"->x.list(s.next());//changed
case "X"->x.delete(s.next());`,
    [
      ["D /a;F /a/b;L /a", "true | true | [b]"],
      ["F /b;D /a;D /b/c;L /;L /b", "true | true | false | [a, b] | invalid"],
      ["F /a/;D //b;D /.;F /a/b", "false | false | false | false"],
    ],
    [
      ["F /x;X /x;D /x", "true | true | true"],
      ["D /a;F /a/b;X /a;X /a/b;X /a", "true | true | false | true | true"],
      ["X /;X /b", "false | false"],
    ],
  );
  desk(
    "testing",
    "void put(int key,String value); String get(int key)",
    "boolean hot(int key); void remove(int key)",
    "P key value returns ok, G key + H key, R key returns ok. L2 deliberately changes eviction misses to promotions",
    `case "P"->{x.put(s.nextInt(),s.next());yield "ok";}case "G"->x.get(s.nextInt());//changed
case "H"->x.hot(s.nextInt());case "R"->{x.remove(s.nextInt());yield "ok";}`,
    [
      ["P 1 a;G 1", "ok | a"],
      ["G 3;P 1 x;P 1 y;G 1", "null | ok | ok | y"],
      ["P 1 a;P 2 b;G 1;P 3 c;G 2", "ok | ok | a | ok | null"],
    ],
    [
      ["P 1 a;P 2 b;P 3 c;H 1;G 1;H 1", "ok | ok | ok | false | a | true"],
      ["P 1 a;R 1;G 1;H 1", "ok | ok | null | false"],
      ["P 1 a;P 2 b;H 1;P 3 c;H 1", "ok | ok | true | ok | false"],
    ],
  );
  desk(
    "scheduler",
    "boolean request(int floor); int step()",
    "boolean cancel(int floor)",
    "R floor, S + C floor",
    `case "R"->x.request(s.nextInt());case "S"->x.step();//changed
case "C"->x.cancel(s.nextInt());`,
    [
      ["R 5;R 2;S;S", "true | true | 2 | 5"],
      ["S;R 10;R 0;R 0;S", "-1 | false | true | false | 0"],
      ["R 5;S;R 2;R 8;S;S", "true | 5 | true | true | 8 | 2"],
    ],
    [
      ["R 2;C 2;S", "true | true | -1"],
      ["R 4;S;R 2;R 9;C 9;S", "true | 4 | true | true | true | 2"],
      ["C 3;R 3;C 3;C 3", "false | true | true | false"],
    ],
  );
  desk(
    "concurrency",
    "boolean book(int id,List<Integer> seats)",
    "boolean cancel(int id)",
    "B id followed by seats. Race runs two claims for seat 8 and prints the winner count + C id",
    `case "B"->x.book(s.nextInt(),s.tokens().map(Integer::valueOf).toList());case "Race"->race(()->x.book(21,List.of(8)),()->x.book(22,List.of(8)));//changed
case "C"->x.cancel(s.nextInt());`,
    [
      ["B 1 2 3;B 2 3 4;B 3 4", "true | false | true"],
      ["B 1 1 1;B 1 0;B 1 1 2;B 1 2 1;B 1 2", "false | false | true | true | false"],
      ["Race", "1"],
    ],
    [
      ["B 1 2;C 1;B 2 2", "true | true | true"],
      ["B 1 1 2;C 1;C 1;B 1 1;B 2 2 1", "true | true | false | false | true"],
      ["C 9", "false"],
    ],
  );
  desk(
    "boundaries",
    "int ride(int id,int position)",
    "boolean finish(int id,int position)",
    "R id position. Return -1 when invalid or unavailable + F id position",
    `case "R"->x.ride(s.nextInt(),s.nextInt());//changed
case "F"->x.finish(s.nextInt(),s.nextInt());`,
    [
      ["R 1 5;R 2 3", "1 | 2"],
      ["R 1 9;R 1 9;R 3 9;R 4 5", "2 | 2 | 1 | -1"],
      ["R 0 5;R 1 101", "-1 | -1"],
    ],
    [
      ["R 1 1;F 1 9;R 2 9", "1 | true | 1"],
      ["R 1 0;F 1 0;R 2 0;F 1 5;R 1 0;R 3 0", "1 | true | 1 | false | 1 | 2"],
      ["F 1 4", "false"],
    ],
  );
  desk(
    "refactoring",
    "boolean pay(int cents,IntPredicate payment); boolean cook(); boolean ship()",
    "boolean cancel(IntPredicate refund)",
    "P cents true/false, C, S. Show callback amounts after pay + X true/false shows refund amounts",
    `case "P"->{calls.clear();int amount=s.nextInt();boolean ok=s.nextBoolean();yield x.pay(amount,n->{calls.add(""+n);return ok;})+calls.toString();}case "C"->x.cook();case "S"->x.ship();//changed
case "X"->{calls.clear();boolean ok=s.nextBoolean();yield x.cancel(n->{calls.add(""+n);return ok;})+calls.toString();}`,
    [
      ["P 20 true;C;S", "true[20] | true | true"],
      [
        "C;S;P 0 true;P 5 false;P 5 true;P 5 true",
        "false | false | false[] | false[5] | true[5] | false[]",
      ],
      ["P 1 true;S;C;C;S;S", "true[1] | false | true | false | true | false"],
    ],
    [
      ["P 50 true;X true;C", "true[50] | true[50] | false"],
      ["P 5 true;X false;C;X true", "true[5] | false[5] | true | false[]"],
      ["X true;P 1 true", "true[] | false[]"],
    ],
  );
  desk(
    "lld-interview",
    "boolean admit(int id,long now)",
    "void limit(int id,int cap)",
    "A id ms. Race runs two calls for client 1 at time 0 and prints winner count + L id cap returns ok",
    `case "A"->x.admit(s.nextInt(),s.nextLong());case "Race"->race(()->x.admit(1,0),()->x.admit(1,0));//changed
case "L"->{x.limit(s.nextInt(),s.nextInt());yield "ok";}`,
    [
      ["A 1 0;A 1 1;A 1 999;A 1 1000", "true | true | false | true"],
      ["A 1 0;Race", "true | 1"],
      ["A 0 0;A 1 0;A 1 0;A 2 0", "false | true | true | true"],
    ],
    [
      ["L 1 1;A 1 0;A 1 1", "ok | true | false"],
      ["A 1 0;L 1 1;A 1 900;A 1 1000", "true | ok | false | true"],
      ["L 1 0;L 0 1", "invalid | invalid"],
    ],
  );

  desk(
    "kit",
    "int reserve(String depot,String key,int units); String status(String depot,String key); int cables(); int sensors()",
    "int cancel(String depot,String key)",
    "R depot key units, G depot key, S stock as cables/sensors. Race sends two identical E A 1 requests and counts creations + X depot key",
    `case "R"->x.reserve(s.next(),s.next(),s.nextInt());case "G"->x.status(s.next(),s.next());case "S"->x.cables()+"/"+x.sensors();case "Race"->race(()->x.reserve("E","A",1)==201,()->x.reserve("E","A",1)==201);//changed
case "X"->x.cancel(s.next(),s.next());`,
    [
      ["R E A 1;R E A 1;S", "201 | 200 | 4/1"],
      ["R E A 3;R E A 1;R E A 2;G W A;R W A 1;S", "409 | 201 | 409 | 404 | 201 | 2/0"],
      ["R E bad 1;R W B 0;Race;S", "400 | 400 | 1 | 4/1"],
    ],
    [
      ["R E A 1;X E A;G E A;S", "201 | 200 | CANCELLED | 6/2"],
      ["R E X 2;X W X;X E X;X E X;R E X 2;S", "201 | 404 | 200 | 200 | 200 | 6/2"],
      ["X E Z", "404"],
    ],
    {
      brief:
        "Field kit in-memory slice. Trusted depots E/W share 6 cables and 2 sensors. Each unit takes 2 cables and 1 sensor. Atomically reserve 1–10 units per depot key of 1–16 uppercase ASCII letters or digits. Invalid input returns 400. New success 201 HELD, identical retry 200, conflicting quantity or shortage 409 without a new claim. Status returns HELD or 404. Preserve the separate database interview for 49L.",
      change:
        "Owner cancellation returns 200 once or repeatedly and restores stock once. Keep CANCELLED for future retries. Unknown keys return 404.",
      hint: "Validate before creating the depot-scoped idempotency record.",
      why: "Stock aur claim ek hi transaction mein badlo. A JVM lock protects this instance. Explain how a durable unique key and row locks would protect two replicas.",
      solution: `record Key(String depot,String key){}
final Map<Key,Integer> orders=new HashMap<>();
final Set<Key> cancelled=new HashSet<>();
int stock=2;
public synchronized int reserve(String depot,String key,int n){
 if(n<1||n>10||!key.matches("[A-Z0-9]{1,16}"))return 400;
 var k=new Key(depot,key);
 if(orders.containsKey(k))return orders.get(k)==n?200:409;
 if(n>stock)return 409;
 stock-=n;orders.put(k,n);return 201;
}
public synchronized String status(String d,String k){var id=new Key(d,k);return cancelled.contains(id)?"CANCELLED":orders.containsKey(id)?"HELD":"404";}
public synchronized int sensors(){return stock;}
public synchronized int cables(){return 2+stock*2;}
public synchronized int cancel(String d,String k){
 var id=new Key(d,k);if(!orders.containsKey(id))return 404;
 if(cancelled.add(id))stock+=orders.get(id);return 200;
}`,
    },
  );
  desk(
    "hold",
    "String hold(String item,String user,long now,Supplier<String> token); String confirm(String token,long now)",
    "String cancel(String token,long now)",
    "H item user second token, B token second. Race tries two holds on X at time zero + C token second",
    `case "H"->x.hold(s.next(),s.next(),s.nextLong(),s::next);case "B"->x.confirm(s.next(),s.nextLong());case "Race"->race(()->x.hold("X","u",0,()->"a").equals("a"),()->x.hold("X","v",0,()->"b").equals("b"));//changed
case "C"->x.cancel(s.next(),s.nextLong());`,
    [
      ["H X u 10 a;H X v 39 b;B a 39", "a | Busy | Booked"],
      ["H X u 10 a;H X v 40 b;B a 41;B b 42;B b 50", "a | b | Invalid | Booked | Booked"],
      ["Race", "1"],
    ],
    [
      ["H X u 1 a;C a 2;B a 2", "a | Released | Invalid"],
      ["H X u 1 a;B a 2;C a 2", "a | Booked | Invalid"],
      ["H X u 0 a;C a 30;H X v 30 b;C a 30;B b 31", "a | Invalid | b | Invalid | Booked"],
    ],
    {
      brief:
        "Equipment holds. Nonempty IDs, injected unique tokens, nondecreasing seconds per item. A free item is held for 30 seconds, then reusable. Return Busy when held or booked. Confirm a live token permanently with Booked, idempotently. Expired, replaced or missing tokens return Invalid. Two simultaneous holds must produce one winner.",
      change:
        "Cancel a live hold once for Released. Otherwise return Invalid. Serialize with confirmation.",
      hint: "Keep the current token per item and recheck it on each transition.",
      why: "Purana token naya hold release nahin kar sakta. A scan simplifies this small desk. Index by token for faster lookup with coordinated writes.",
      solution: `record Hold(String token,long at,boolean booked){}
final Map<String,Hold> holds=new HashMap<>();
public synchronized String hold(String item,String user,long now,Supplier<String> token){
 var h=holds.get(item);if(h!=null&&(h.booked||now-h.at<30))return "Busy";
 var t=token.get();holds.put(item,new Hold(t,now,false));return t;
}
public synchronized String confirm(String token,long now){return move(token,now,true);}
public synchronized String cancel(String token,long now){return move(token,now,false);}
private String move(String token,long now,boolean confirm){
 for(var e:holds.entrySet()){
 var h=e.getValue();if(!h.token.equals(token))continue;
 if(h.booked)return confirm?"Booked":"Invalid";
 if(now-h.at>=30)break;
 if(!confirm){holds.remove(e.getKey());return "Released";}
 e.setValue(new Hold(token,h.at,true));return "Booked";
 }
 return "Invalid";
}`,
    },
  );
  desk(
    "pay",
    "boolean pay(String id,int cents); int balance(String id)",
    "boolean refund(String id,String key,int cents)",
    "P id cents, B id + R id request cents",
    `case "P"->x.pay(s.next(),s.nextInt());case "B"->x.balance(s.next());//changed
case "R"->x.refund(s.next(),s.next(),s.nextInt());`,
    [
      ["P x 20;B x", "true | 20"],
      ["P x 0;P x 1;P x 2;P x 1", "false | true | false | true"],
      ["B x;P x -1", "0 | false"],
    ],
    [
      ["P x 20;R x k 5;B x", "true | true | 15"],
      ["P x 8;R x k 5;R x k 5;R x k 4;R x j 4;B x", "true | true | true | false | false | 3"],
      ["R x k 1;P x 3;R x k 3;P x 3;B x", "false | true | true | true | 0"],
    ],
    {
      brief:
        "Receipt ledger. Register a positive int payment once per ID. Same amount retries succeed, conflicts fail. Return outstanding cents or zero if absent.",
      change:
        "Refund positive cents up to outstanding balance, once per payment and request key. Identical replay succeeds. Reject conflicting retries. Declines do not consume a key.",
      hint: "Keep original payment amount separate from outstanding balance.",
      why: "Retry ka matlab dobara debit nahin. Explain the repository transaction that must cover both the refund key and balance.",
      solution: `final Map<String,Integer> paid=new HashMap<>(),due=new HashMap<>();
record Key(String id,String request){}
final Map<Key,Integer> credits=new HashMap<>();
public synchronized boolean pay(String id,int n){if(n<=0)return false;if(paid.containsKey(id))return paid.get(id)==n;paid.put(id,n);due.put(id,n);return true;}
public synchronized int balance(String id){return due.getOrDefault(id,0);}
public synchronized boolean refund(String id,String request,int n){
 var k=new Key(id,request);if(credits.containsKey(k))return credits.get(k)==n;
 if(n<=0||n>balance(id))return false;
 credits.put(k,n);due.put(id,balance(id)-n);return true;
}`,
    },
  );
  desk(
    "meeting",
    "boolean add(int id,int start,int end)",
    "boolean move(int id,int start,int end)",
    "A id start end + M id start end",
    `case "A"->x.add(s.nextInt(),s.nextInt(),s.nextInt());//changed
case "M"->x.move(s.nextInt(),s.nextInt(),s.nextInt());`,
    [
      ["A 1 0 5;A 2 5 9", "true | true"],
      ["A 1 5 6;A 2 4 7;A 1 7 8", "true | false | false"],
      ["A 1 4 4;A 2 0 1441", "false | false"],
    ],
    [
      ["A 1 0 5;M 1 3 7;A 2 0 3", "true | true | true"],
      ["A 1 0 2;A 2 2 5;M 1 3 4;A 3 0 1", "true | true | false | false"],
      ["M 1 2 4", "false"],
    ],
    {
      brief:
        "One room. Accept unique positive booking IDs and non-overlapping half-open intervals of minutes within 0–1440. Reject zero length or reversed ranges.",
      change: "Move an existing meeting atomically. On conflict preserve its old interval.",
      hint: "Overlap requires two strict inequalities.",
      why: "End minute free hai. Scan for small rooms, compare a sorted interval index for heavier traffic.",
      solution: `record Slot(int start,int end){}
Map<Integer,Slot> slots=new HashMap<>();
public boolean add(int id,int a,int b){return !slots.containsKey(id)&&place(id,a,b);}
public boolean move(int id,int a,int b){return slots.containsKey(id)&&place(id,a,b);}
private boolean place(int id,int a,int b){
 if(id<1||a<0||b>1440||a>=b)return false;
 for(var e:slots.entrySet())if(e.getKey()!=id&&a<e.getValue().end&&b>e.getValue().start)return false;
 slots.put(id,new Slot(a,b));return true;
}`,
    },
  );
  desk(
    "game",
    "String play(int player,int cell)",
    "boolean undo()",
    "P player cell + U undo",
    `case "P"->x.play(s.nextInt(),s.nextInt());//changed
case "U"->x.undo();`,
    [
      ["P 1 0;P 2 1;P 1 0", "OK | OK | NO"],
      ["P 1 0;P 2 3;P 1 1;P 2 4;P 1 2;P 2 5", "OK | OK | OK | OK | WIN | NO"],
      ["P 2 0;P 1 9;P 1 8", "NO | NO | OK"],
    ],
    [
      ["P 1 0;U;P 1 0", "OK | true | OK"],
      ["U;P 1 3;P 2 3;U;U", "false | OK | NO | true | false"],
      ["P 1 0;P 2 1;P 1 4;P 2 2;P 1 8;U;P 1 3", "OK | OK | OK | OK | WIN | true | OK"],
    ],
    {
      brief:
        "Three in a row. Players 1 and 2 alternate from 1. Board cells 0–8 row-major. Return OK on valid moves, WIN on a full row, column or diagonal, NO for invalid or post-win moves. A draw ends with OK.",
      change:
        "Undo the last successful move, including a win. Restore the turn. Return false for empty history.",
      hint: "Store the accepted cells in move order.",
      why: "Invalid move par turn mat badlo. Compare a command log and full board snapshots.",
      solution: `int[] board=new int[9];Deque<Integer> moves=new ArrayDeque<>();boolean done;
public String play(int p,int c){
 if(done||p!=1+moves.size()%2||c<0||c>8||board[c]!=0)return "NO";
 board[c]=p;moves.push(c);
 for(int[] line:new int[][]{{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}})
 if(Arrays.stream(line).allMatch(i->board[i]==p)){done=true;return "WIN";}
 return "OK";
}
public boolean undo(){if(moves.isEmpty())return false;board[moves.pop()]=0;done=false;return true;}`,
    },
  );
  desk(
    "jobs",
    "boolean enqueue(int id,int parent); int next()",
    "boolean cancel(int id)",
    "E id parent, N executes a task + C id",
    `case "E"->x.enqueue(s.nextInt(),s.nextInt());case "N"->x.next();//changed
case "C"->x.cancel(s.nextInt());`,
    [
      ["E 2 0;E 1 2;N;N", "true | true | 2 | 1"],
      ["E 1 9;E 3 0;E 2 0;N;N;N", "false | true | true | 2 | 3 | -1"],
      ["E 1 0;N;E 1 0;E 2 1;N", "true | 1 | false | true | 2"],
    ],
    [
      ["E 1 0;E 2 1;C 1;N", "true | true | true | -1"],
      ["E 3 0;N;C 3", "true | 3 | false"],
      ["E 1 0;E 2 1;E 3 2;C 2;N;N;E 4 3", "true | true | true | true | 1 | -1 | false"],
    ],
    {
      brief:
        "Unique positive task IDs. Parent 0 means no dependency, otherwise require an already known task. Run the smallest ready ID whose parent completed, returning -1 when none remain.",
      change:
        "Cancel pending tasks including descendants. Reject cancelled parents, repeated cancellation and ID reuse.",
      hint: "A parent must already exist, so insertion order is topological.",
      why: "Pehle parent ka result check karo. Compare scanning a small queue with maintaining a priority queue of eligible IDs.",
      solution: `Map<Integer,Integer> parents=new LinkedHashMap<>();Set<Integer> done=new HashSet<>(Set.of(0)),removed=new HashSet<>();
public boolean enqueue(int id,int p){return id>0&&(p==0||parents.containsKey(p))&&!removed.contains(p)&&parents.putIfAbsent(id,p)==null;}
public int next(){
 int id=parents.keySet().stream().filter(i->!done.contains(i)&&!removed.contains(i)&&done.contains(parents.get(i))).min(Integer::compare).orElse(-1);
 if(id>0)done.add(id);return id;
}
public boolean cancel(int id){
 if(!parents.containsKey(id)||done.contains(id)||!removed.add(id))return false;
 parents.forEach((k,v)->{if(removed.contains(v))removed.add(k);});return true;
}`,
    },
  );
}
