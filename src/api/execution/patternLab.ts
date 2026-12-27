import { patternExample } from "../theory/patternFeedback.js";
import { designPilots, type Code } from "./contract.js";
import type { Spec } from "./java.js";
type Pair = [string, string];
// Faults alter the starter only. Acceptance depends on the observable trace.
export function registerPatterns(map: Map<Code, Spec>) {
  function pattern(
    id: Code,
    from: string,
    to: string,
    format: string,
    java: string,
    sample: Pair,
    ...checks: Pair[]
  ) {
    const item = designPilots.find((p) => p[0] === id)!;
    const p = patternExample(item[2].split("/")[0]);
    const broken = p.body.replace(from, to);
    if (broken === p.body) throw Error("Missing fault " + id);
    const wrap = (body: string) =>
      "import java.util.*;\nimport java.util.function.*;\nclass Main {\n  " +
      body.replaceAll(";", ";\n  ").replaceAll("}", "}\n  ") +
      "\n}\n";
    map.set(id, {
      brief:
        p.task +
        " Implement the shown API or repair its faulty starter. Compare with a direct solution before adding more types.",
      format,
      example: p.test,
      review: {
        why: p.repair,
        change: p.fault + " Which role would you remove for a single use case?",
      },
      starter: { files: { "Main.java": wrap(broken) }, input: sample[0] },
      reference: { "Main.java": wrap(p.body) },
      sample,
      checks,
      hints: [
        p.fault,
        "Trace a second call and a boundary input. Which object owns the decision? " + p.repair,
      ],
      driver:
        `import java.util.*;
import java.util.function.*;
class Judge extends Main {
 public static void main(String[] args)throws Exception{
  var s=new Scanner(System.in);String text=new String(System.in.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8);
  s=new Scanner(text);
  try{` +
        java +
        `}
  catch(ArithmeticException ex){System.out.print("overflow");}
  catch(IllegalArgumentException|NullPointerException ex){System.out.print("invalid");}
  catch(IllegalStateException ex){System.out.print("closed");}
  catch(SecurityException ex){System.out.print("denied");}
 }
}`,
    });
  }
  pattern(
    "singleton",
    "++n",
    "n++",
    "Number of calls. Return the shared sequence starting at 1.",
    `int n=s.nextInt();var out=new ArrayList<Integer>();while(n-->0)out.add(Sequence.INSTANCE.next());System.out.print(out);`,
    ["2", "[1, 2]"],
    ["0", "[]"],
    ["4", "[1, 2, 3, 4]"],
  );
  pattern(
    "factory-method",
    "String::trim",
    "x->x",
    "Raw line. Clean trims both ends. A second importer adds a marker without trimming.",
    `var alt=new Importer(){UnaryOperator<String> parser(){return v->"!"+v;}};System.out.print(new Clean().read(text)+"|"+alt.read(text));`,
    [" a ", "a|! a "],
    ["", "|!"],
    [" a b", "a b|! a b"],
  );
  pattern(
    "abstract-factory",
    'text().apply(""+n)',
    '""+n',
    "Word and integer. Render both using one bracket family.",
    `Family f=new Bracket();System.out.print(f.text().apply(s.next())+f.number().apply(s.nextInt()));`,
    ["id 5", "[id][5]"],
    ["y -1", "[y][-1]"],
    ["é 0", "[é][0]"],
  );
  pattern(
    "builder",
    "end<start",
    "end<=start",
    "start end, direct start end or missing. Invalid ranges and missing end are rejected.",
    `Range r;if(s.hasNext("direct")){s.next();r=new Range(s.nextInt(),s.nextInt());}else if(s.hasNext("missing"))r=new Builder().build();else r=new Builder().from(s.nextInt()).to(s.nextInt()).build();System.out.print(r.start()+":"+r.end());`,
    ["2 2", "2:2"],
    ["direct 5 3", "invalid"],
    ["missing", "invalid"],
    ["-3 1", "-3:1"],
  );
  pattern(
    "prototype",
    "new ArrayList<>(tags)",
    "tags",
    "Space-separated tags. Caller clears the original. Observe the copied tags.",
    `var a=new ArrayList<>(s.tokens().toList());var b=new Template(a).copy();a.clear();System.out.print(b.tags());`,
    ["a b", "[a, b]"],
    ["", "[]"],
    ["x x", "[x, x]"],
  );
  pattern(
    "adapter",
    "Math.multiplyExact(100,n)",
    "n",
    "Whole nonnegative units to cents. Reject overflow and negatives.",
    `new VendorAdapter(n->System.out.print(n)).charge(s.nextInt());`,
    ["7", "700"],
    ["0", "0"],
    ["-1", "invalid"],
    ["21474837", "overflow"],
  );
  pattern(
    "bridge",
    'urgent?"!":""',
    '""',
    "Urgency true or false and a message token. Prefix urgent deliveries with !.",
    `new Alert(v->System.out.print(v),s.nextBoolean()).publish(s.next());`,
    ["true now", "!now"],
    ["false slow", "slow"],
    ["true !", "!!"],
  );
  pattern(
    "composite",
    "Math::addExact",
    "Long::sum",
    "Leaf prices. Sum one nested bundle without overflow. The input list is cleared after construction.",
    `var items=new ArrayList<Part>();while(s.hasNext())items.add(new Leaf(s.nextLong()));var b=new Bundle(items);items.clear();System.out.print(new Bundle(List.of(b)).price());`,
    ["4 5", "9"],
    ["", "0"],
    ["9223372036854775807 1", "overflow"],
  );
  pattern(
    "decorator",
    "inner.apply(s)",
    "s",
    "Wrapper count and token. The base function appends !. Nest one bracket pair per layer.",
    `int n=s.nextInt();UnaryOperator<String> fn=x->x+"!";while(n-->0)fn=new Wrap(fn);System.out.print(fn.apply(s.next()));`,
    ["1 a", "[a!]"],
    ["2 b", "[[b!]]"],
    ["0 c", "c!"],
  );
  pattern(
    "facade",
    "!approve",
    "approve",
    "Approval boolean. Observe checkout result and send count.",
    `int[] calls={0};boolean ok=new Desk(s::nextBoolean,()->calls[0]++).checkout();System.out.print(ok+" "+calls[0]);`,
    ["true", "true 1"],
    ["false", "false 0"],
    ["true false", "true 1"],
  );
  pattern(
    "flyweight",
    "Style style){}",
    "Style style){public int row(){return 0;}}",
    "Row and BOLD or PLAIN. Observe row, style and shared identity across cells.",
    `int n=s.nextInt();var a=new Cell(n,Style.valueOf(s.next()));var b=new Cell(n+1,Style.valueOf(a.style().name()));System.out.print(a.row()+" "+b.row()+" "+a.style()+" "+(a.style()==b.style()));`,
    ["5 BOLD", "5 6 BOLD true"],
    ["0 PLAIN", "0 1 PLAIN true"],
    ["-1 BOLD", "-1 0 BOLD true"],
  );
  pattern(
    "proxy",
    "!allowed",
    "allowed",
    "Each token is an authorization decision. A protected source issues a unique value only when allowed.",
    `int[] reads={0};var proxy=new Guard(s::nextBoolean,()->"#"+(++reads[0]));while(s.hasNext())try{System.out.print(proxy.get());}catch(SecurityException e){System.out.print("-");}`,
    ["true false", "#1-"],
    ["false true false true", "-#1-#2"],
    ["false", "-"],
  );
  pattern(
    "strategy",
    "Math.addExact(base,rule.applyAsLong(base))",
    "base",
    "Base amount and fee divisor. Add the integer quotient as a fee. Reject overflow.",
    `long n=s.nextLong(),d=s.nextLong();System.out.print(new Fees(v->v/d).due(n));`,
    ["100 5", "120"],
    ["3 10", "3"],
    ["9223372036854775807 1", "overflow"],
  );
  pattern(
    "observer",
    "List.copyOf(listeners)",
    "listeners",
    "Fire count. Listener A removes itself. Listener B must still run during that dispatch.",
    `var b=new Bus();b.listeners.add(()->{System.out.print("A");b.listeners.remove(0);});b.listeners.add(()->System.out.print("B"));int n=s.nextInt();while(n-->0)b.fire();`,
    ["1", "AB"],
    ["2", "ABB"],
    ["0", ""],
  );
  pattern(
    "state",
    "return new Sealed();",
    "return this;",
    "Seal count. A second seal fails with closed.",
    `Phase p=new Open();int n=s.nextInt();while(n-->0)p=p.seal();System.out.print(p instanceof Sealed?"sealed":"open");`,
    ["1", "sealed"],
    ["2", "closed"],
    ["0", "open"],
  );
  pattern(
    "command",
    "sink.accept(text);",
    "sink.accept(text.trim());",
    "Capture raw text. Run the command twice, observing each exact delivery in brackets.",
    `var cmd=new Print(text,x->System.out.print("["+x+"]"));cmd.run();cmd.run();`,
    [" a ", "[ a ][ a ]"],
    ["", "[][]"],
    ["b c ", "[b c ][b c ]"],
  );
  pattern(
    "template-method",
    "s.trim()",
    "s",
    "Trim then convert. The converter returns length. Reject blank input before invoking the converter.",
    `int[] calls={0};var loader=new Load(){int convert(String t){calls[0]++;return t.length();}};try{System.out.print(loader.parse(text));}catch(IllegalArgumentException ex){System.out.print(calls[0]==0?"invalid":"converted before rejection");}`,
    [" ab ", "2"],
    [" ", "invalid"],
    ["x y", "3"],
  );
  pattern(
    "chain-of-responsibility",
    "return i;",
    "return -1;",
    "For an integer check positive, then even, then at most 10. Return first failing index or -1.",
    `System.out.print(reject(s.nextInt(),List.of(n->n>0,n->n%2==0,n->n<=10)));`,
    ["3", "1"],
    ["0", "0"],
    ["22", "2"],
    ["6", "-1"],
  );
  pattern(
    "iterator",
    "List.copyOf(rows)",
    "rows",
    "Read immutable snapshot tokens twice after clearing the caller list.",
    `var rows=new ArrayList<>(s.tokens().toList());var report=new Report(rows);rows.clear();for(int i=0;i<2;i++)report.forEach(x->System.out.print(x+"."));`,
    ["a b", "a.b.a.b."],
    ["", ""],
    ["z z", "z.z.z.z."],
  );
  pattern(
    "mediator",
    "terms&&!",
    "terms||!",
    "Terms boolean and optional name. Print eligibility for submission.",
    `var form=new Form(x->System.out.print(x));form.terms=s.nextBoolean();form.name=s.hasNext()?s.next():"";form.refresh();`,
    ["false Ana", "false"],
    ["true", "false"],
    ["true Raj", "true"],
  );
  pattern(
    "memento",
    "text=m.text();",
    'text="";',
    "Restore raw text, save, reset and restore the saved state. Observe final text.",
    `Editor e=new Editor();e.restore(new Editor.Snapshot(text));var snapshot=e.save();e.restore(new Editor.Snapshot("other"));e.restore(snapshot);System.out.print(e.save().text());`,
    ["a", "a"],
    ["", ""],
    [" raw ", " raw "],
  );
  pattern(
    "visitor",
    "return 1;",
    "return 0;",
    "Measure UTF-16 text units followed by a single break.",
    `var size=new Size();System.out.print(new Text(text).accept(size)+new Break().accept(size));`,
    ["ab", "3"],
    ["", "1"],
    ["🌱", "3"],
  );
  pattern(
    "interpreter",
    "Math.addExact(a.eval(),b.eval())",
    "a.eval()+b.eval()",
    "Fold signed int tokens into a left-nested sum from zero. Detect intermediate overflow.",
    `Expr e=new Num(0);while(s.hasNext())e=new Plus(e,new Num(s.nextInt()));System.out.print(e.eval());`,
    ["1 2 3", "6"],
    ["", "0"],
    ["2147483647 1 -1", "overflow"],
  );
}
