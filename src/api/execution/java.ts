import { runtimeJavaSpecs } from "./runtimeJava.js";
import { advancedJavaSpecs } from "./advancedJava.js";
import {foundationSpecs} from "./foundation.js";
import { work } from "../learning/javaWork.js";
import { programs } from "../learning/keyBuild.js";
import type { Code, Source } from "./contract.js";
type Pair = [string, string];
export type Spec = {
  example?:string;
  review?:{why:string;change:string};
  requestLabels?: string[];
  requests?:import("../boot/catalog.js").RequestSpec[];
  persistence?:{schema:string;diagram:string;rule:string};
  brief: string;
  format: string;
  starter: Source;
  reference: Source["files"];
  hints: string[];
  sample: Pair;
  checks: Pair[];
  driver: string;
};
const specs = new Map<Code, Spec>();
const imports =
  "import java.util.stream.*;\nimport java.util.function.*;\nimport java.util.*;\nimport java.util.concurrent.*;\nimport java.io.*;\n";
const wrap = (body: string) => imports + "\nclass Main {\n" + body + "\n}\n";
function add(
  id: Code,
  format: string,
  body: string,
  main: string,
  sample: Pair,
  checks: Pair[],
  extra: Record<string, string> = {},
  custom?: { brief: string; solution: string; hints: string[] },
) {
  const example = custom ?? work.find((x) => x.id === id)!;
  const driver =
    `import java.util.*;
import java.io.*;
import java.nio.file.*;
import java.util.concurrent.*;
class Judge {
 public static void main(String[] args) throws Exception {
   var s=new Scanner(System.in);
   ` +
    main +
    `
 }
}`;
  specs.set(id, {
    brief: example.brief,
    hints: example.hints,
    format,
    starter: { files: { "Main.java": wrap(body), ...extra }, input: sample[0] },
    reference: { "Main.java": wrap(example.solution), ...extra },
    sample,
    checks,
    driver,
  });
}
add(
  "window",
  "Space-separated signed int values, or an empty line.",
  "static long total(int[] cents) {\n  return 0;\n}",
  "System.out.println(Main.total(s.tokens().mapToInt(Integer::parseInt).toArray()));",
  ["4 0 6 -1 9", "10"],
  [
    ["", "0"],
    ["2147483647 1", "2147483648"],
    ["-2 4", "0"],
  ],
);
add(
  "unicode",
  "Maximum on line one, string on line two. Reject negatives with IllegalArgumentException.",
  "static String prefix(String text,int max) {\n  return text;\n}",
  `int n=Integer.parseInt(s.nextLine());String text=s.hasNextLine()?s.nextLine():"";
try{System.out.println(Main.prefix(text,n));}catch(IllegalArgumentException e){System.out.println("invalid");}`,
  ["2\nA🌱B", "A🌱"],
  [
    ["0\nabc", ""],
    ["-1\nx", "invalid"],
    ["3\nab", "ab"],
    ["1\n🌍A", "🌍"],
  ],
);
add(
  "payroll",
  "Enter id:active pairs separated by spaces. Use true or false.",
  "record Employee(int id, boolean active) {}\nstatic List<Integer> invite(List<Employee> rows) {\n  return List.of();\n}",
  `System.out.println(Main.invite(s.tokens().map(x->x.split(":")).map(a->new Main.Employee(Integer.parseInt(a[0]),Boolean.parseBoolean(a[1]))).toList()));`,
  ["7:true 7:true 4:false 3:true", "[7, 3]"],
  [
    ["", "[]"],
    ["8:false 1:true 8:true 2:true", "[1, 8]"],
    ["9:false", "[]"],
  ],
);
add(
  "stock",
  "One non-negative initial quantity. Two callers start together. Output successful reservations and remaining quantity.",
  "static boolean reserve(ConcurrentHashMap<String,Integer> stock,String sku) {\n  return false;\n}",
  `int n=s.nextInt();
for(int i=0;i<64;i++){
 var m=new ConcurrentHashMap<String,Integer>();m.put("item",n);
 var go=new CyclicBarrier(2);
 Callable<Boolean> job=()->{go.await();return Main.reserve(m,"item");};
 try(var pool=Executors.newFixedThreadPool(2)){
 var a=pool.submit(job);var b=pool.submit(job);int count=(a.get()?1:0)+(b.get()?1:0);
 if(i==63||count!=Math.min(n,2)||m.get("item")!=n-count){System.out.println(count+" "+m.get("item"));break;}
 }
}`,
  ["1", "1 0"],
  [
    ["0", "0 0"],
    ["2", "2 0"],
    ["17", "2 15"],
  ],
);
add(
  "load",
  "The input becomes a UTF-8 file. MISSING simulates an absent file; MALFORMED writes invalid UTF-8 after a valid row.",
  "static long count(java.nio.file.Path file) {\n  return -1;\n}",
  `String data=s.useDelimiter("\\\\A").hasNext()?s.next():"";Path path=Path.of("invoices.txt");
if(data.equals("MALFORMED")) Files.write(path,new byte[]{'A',10,(byte)0xc3,0x28});
else if(!data.equals("MISSING")) Files.writeString(path,data);
try { System.out.println(Main.count(path)); }
catch(UncheckedIOException e){
  boolean pathIncluded=e.getMessage()!=null && e.getMessage().contains(path.toString());
  boolean original=e.getCause() instanceof java.nio.charset.CharacterCodingException && data.equals("MALFORMED")
    || (e.getCause() instanceof java.nio.file.NoSuchFileException || e.getCause() instanceof FileNotFoundException)
      && data.equals("MISSING");
  System.out.println(pathIncluded && original ? "wrapped" : "lost diagnostic");
}`,
  ["a\n\nb","2"],
  [["","0"],["MISSING","wrapped"],["MALFORMED","wrapped"],["अ\n  \n3\nc","3"]],
);
for (const id of ["build", "solo"] as const) {
  const p = programs[id],
    regional = id === "solo";
  add(
    id,
    regional
      ? "Rows of tenant region id payload. Return the first payload per identity."
      : "Rows of tenant id display receipt. Return the first receipt per identity. Use - for an empty field.",
    regional
      ? "String ingest(String tenant,String region,String id,String payload) {\n  return payload;\n}"
      : programs.build.broken,
    `var store=new Main();while(s.hasNext()){String[] a=s.nextLine().split(" ");for(int i=0;i<4;i++)if(a[i].equals("-"))a[i]="";
 try{System.out.println(store.` +
      (regional ? "ingest" : "accept") +
      `(a[0],a[1],a[2],a[3]));}catch(IllegalArgumentException e){System.out.println("invalid");}}`,
    regional ? ["t east q A\nt east Q B", "A\nA"] : ["t 1 Sam A\nt 1 Dev B", "A\nA"],
    regional
      ? [
          ["t e a01 1\nt w A01 2\nT e A01 3\nt e A1 4\nt e A01 5", "1\n2\n3\n4\n1"],
          ["t e é 1\nt - 3 2", "invalid\ninvalid"],
        ]
      : [
          ["t Aa K K1\nt BB K K2\nu Aa K K3\nt Aa K K4", "K1\nK2\nK3\nK1"],
          ["t - K K1\n- a K K2", "invalid\ninvalid"],
        ],
    {},
    {
      brief: p.prompt,
      solution: p.solution.split("class Main {\n")[1].split("  static void check")[0],
      hints: p.hints,
    },
  );
}
const fake = work.find((x) => x.id === "fake")!;
add(
  "fake",
  "Use the provided interfaces in package delivery. Input is propagate, swallow, replace or repeat.",
  "static void verify(delivery.Delivery d) {\n  // Throw AssertionError for a contract violation.\n}",
  `String mode=s.next();try{Main.verify(sender->{try{sender.send();}catch(IllegalStateException ex){switch(mode){case "propagate"->throw ex;case "replace"->throw new IllegalStateException();case "repeat"->sender.send();}}});System.out.println("valid");}catch(AssertionError ex){System.out.println("invalid");}`,
  ["propagate", "valid"],
  [
    ["swallow", "invalid"],
    ["repeat", "invalid"],
    ["replace", "invalid"],
  ],
  {
    "delivery/Delivery.java":
      "package delivery;\npublic interface Delivery { void deliver(Sender s); }\n",
    "delivery/Sender.java": "package delivery;\npublic interface Sender { void send(); }\n",
  },
  {
    ...fake,
    solution: fake.solution
      .slice(fake.solution.indexOf("static void verify"))
      .replace("Delivery d", "delivery.Delivery d"),
  },
);
add(
  "jupiter",
  "Amounts in sequence. Run executes BudgetTest.java with Jupiter before exercising the budget. Hidden grading checks behavior only.",
  "static class Budget {\n  int left=10;\n  boolean spend(int n) {\n    left -= n;\n    return true;\n  }\n}",
  `var b=new Main.Budget();while(s.hasNextInt()){int n=s.nextInt();try{System.out.println(b.spend(n)+" "+b.left);}catch(IllegalArgumentException ex){System.out.println("invalid "+b.left);}}`,
  ["4 9", "true 6\nfalse 6"],
  [
    ["-2 10", "invalid 10\ntrue 0"],
    ["0 11 1", "true 10\nfalse 10\ntrue 9"],
  ],
  {
    "BudgetTest.java": `import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import static org.junit.jupiter.api.Assertions.*;
class BudgetTest {
  Main.Budget b;
  @BeforeEach void reset(){ b = new Main.Budget(); }
  @ParameterizedTest @CsvSource({"10,true,0","11,false,10"})
  void boundary(int n,boolean ok,int left){
    assertEquals(ok,b.spend(n));
    assertEquals(left,b.left);
  }
  // Add a negative input test here.
}
`,
  },
);
add(
  "seats",
  "Each line is HOLD or FREE followed by seat and customer. Print OK or NO per operation.",
  'static class Desk {\n  String apply(String op,String seat,String owner) { return "NO"; }\n}',
  "var d=new Main.Desk();while(s.hasNext())System.out.println(d.apply(s.next(),s.next(),s.next()));",
  ["HOLD A sam\nHOLD A lee", "OK\nNO"],
  [
    ["HOLD A x\nHOLD A x\nFREE A y\nHOLD A y", "OK\nOK\nNO\nNO"],
    ["FREE B x\nHOLD B a\nFREE B a\nHOLD B b\nHOLD A a", "NO\nOK\nOK\nOK\nOK"],
  ],
  {},
  {
    brief:
      "Implement a single-process seat desk. A repeated hold by the same customer succeeds. Only the owner can release a held seat. Keep seats independent. Explain where you would enforce atomicity across replicas. Design rationale is ungraded.",
    hints: [
      "Which field uniquely identifies a seat?",
      "Use conditional insertion and conditional removal.",
    ],
    solution: `static class Desk {
 final Map<String,String> owners=new HashMap<>();
 String apply(String op,String seat,String owner){
   if(op.equals("FREE"))return owners.remove(seat,owner)?"OK":"NO";
   return Objects.requireNonNullElse(owners.putIfAbsent(seat,owner),owner).equals(owner)?"OK":"NO";
 }
}`,
  },
);
add(
  "sum",
  "Target then array values, space separated. Print two ascending zero-based indices, or -1 if absent.",
  "public static void main(String[] args) {\n  Scanner input = new Scanner(System.in);\n  System.out.println(-1);\n}",
  "Main.main(args);",
  ["9 2 7 11 15", "0 1"],
  [
    ["6 3 3", "0 1"],
    ["7 -1 2 8", "0 2"],
    ["4 2", "-1"],
    ["0 7 0 4 0", "1 3"],
    ["-2147483648 2147483647 1", "-1"],
    ["2147483647 -2147483648 -1 0 2147483647", "2 3"],
    ["5", "-1"],
  ],
  {},
  {
    brief:
      "Two Sum extension. Find two distinct positions whose values sum to the target. Each input has at most one pair. Target and values fit signed int. Compare mathematical sums without overflow. The array can be empty. This does not change DSA review history.",
    hints: [
      "Check each complement before indexing the current element.",
      "Store the first index for each value. Use long arithmetic.",
    ],
    solution: `public static void main(String[] args){
 Scanner in=new Scanner(System.in); long target=in.nextLong();
 Map<Long,Integer> seen=new HashMap<>();
 for(int i=0;in.hasNextLong();i++){
 long x=in.nextLong();if(seen.containsKey(target-x)){System.out.println(seen.get(target-x)+" "+i);return;}
 seen.putIfAbsent(x,i);
 }
 System.out.println(-1);
}`,
  },
);
import { registerPractice } from "./practice.js";
import { registerExtensions } from "./extensions.js";
registerExtensions(add);
registerPractice(add);
add(
  "transfer",
  "Signed int entries separated by spaces. Print settled cents or invalid.",
  "static long settle(int[] entries){return 0;}",
  'try{System.out.print(Main.settle(s.tokens().mapToInt(Integer::parseInt).toArray()));}catch(IllegalArgumentException e){System.out.print("invalid");}',
  ["7 -2 4", "9"],
  [
    ["", "0"],
    ["4 -5 9", "invalid"],
    ["2147483647 5 -2", "2147483650"],
    ["0 3 -3", "0"],
  ],
  {},
  {
    brief:
      "Refunds now reduce the current balance. Start at zero. Process every entry in order and throw IllegalArgumentException immediately on overdraft. A later credit cannot repair an earlier violation.",
    hints: [
      "Track a running balance instead of stopping at the first debit.",
      "Check each prefix before consuming the next value.",
    ],
    solution: `static long settle(int[] entries){
  long balance=0;
  for(int n:entries){
    balance+=n;
    if(balance<0)throw new IllegalArgumentException();
  }
  return balance;
}`,
  },
);
add(
  "recall",
  "Space-separated signed int till movements. Output required starting cents.",
  "static long reserve(int[] entries){return 0;}",
  `int[] entries = s.tokens().mapToInt(Integer::parseInt).toArray();
int[] original = entries.clone();
long amount = Main.reserve(entries);
System.out.print(Arrays.equals(entries, original) ? Long.toString(amount) : "modified");`,
  ["3 -7 5 -6", "5"],
  [
    ["", "0"],
    ["-2147483648 -1", "2147483649"],
    ["4 -2 3", "0"],
    ["-7 10 -1", "7"],
    ["5 -3 -7 9", "5"],
  ],
  {},
  {
    brief:
      "Find the smallest nonnegative opening cash balance that would keep every intermediate balance nonnegative. Preserve entry order. Do not change the input.",
    hints: ["Which moment needs the most cash?", "Remember the most negative prefix sum."],
    solution: `static long reserve(int[] entries){
  long cash=0,low=0;
  for(int delta:entries)low=Math.min(low,cash+=delta);
  return -low;
}`,
  },
);
const testBody = `@org.junit.jupiter.api.Test void exact(){
  var b=new BudgetCheck();
  org.junit.jupiter.api.Assertions.assertTrue(b.spend(10));
  org.junit.jupiter.api.Assertions.assertEquals(0,b.left);
}`;
add(
  "testkit",
  "Input is ignored. Run executes your JUnit tests against a correct budget. Submit also requires your tests to fail against defective versions. The result is the suite verdict.",
  testBody,
  "",
  ["baseline", "pass"],
  [
    ["over", "fail"],
    ["negative", "fail"],
    ["exact", "fail"],
  ],
  {},
  {
    brief:
      "Write JUnit Jupiter tests inside Main for new BudgetCheck(), with int left initially 10 and boolean spend(int n). Reject negative amounts with IllegalArgumentException. Overspending returns false. Both failures preserve the balance. Exact spend succeeds.",
    hints: ["Use a fresh budget per test.", "Assert both the outcome and remaining amount."],
    solution:
      testBody +
      `
@org.junit.jupiter.api.Test void rejected(){
  var b=new BudgetCheck();
  org.junit.jupiter.api.Assertions.assertFalse(b.spend(11));
  org.junit.jupiter.api.Assertions.assertEquals(10,b.left);
  org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,()->b.spend(-1));
  org.junit.jupiter.api.Assertions.assertEquals(10,b.left);
}`,
  },
);
export function budgetFixture(kind: string) {
  return `class BudgetCheck {
 int left=10;
 boolean spend(int n){
  if(n<0){${kind === "negative" ? "return false;" : "throw new IllegalArgumentException();"}}
  if(n${kind === "exact" ? ">=" : ">"}left){${kind === "over" ? "left-=n;" : ""}return false;}
  left-=n; return true;
 }
}`;
}
import {designSpecs} from "./design.js";
for(const [id,item] of designSpecs)specs.set(id,item);
for (const [id, item] of Object.entries({...foundationSpecs,...advancedJavaSpecs,...runtimeJavaSpecs})) specs.set(id as Code, item);
export function spec(id: Code) {
  return specs.get(id)!;
}
export const junitDriver = `class CheckSuite {
 public static void main(String[] args){
 var listener=new org.junit.platform.launcher.listeners.SummaryGeneratingListener();
 var launcher=org.junit.platform.launcher.core.LauncherFactory.create();
 launcher.execute(org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder.request()
 .selectors(org.junit.platform.engine.discovery.DiscoverySelectors.selectClass(BudgetTest.class)).build(),listener);
 var result=listener.getSummary();
 result.printFailuresTo(new java.io.PrintWriter(System.err,true));
 if(result.getTestsSucceededCount()==0||result.getTotalFailureCount()>0)System.exit(7);
 }
}`;
