const examples:Record<string,{task:string;fault:string;repair:string;body:string;test:string}>={
  "pattern-singleton@1": {
    "task": "Expose next and prove two references share a counter.",
    "fault": "Two service replicas both issue number 1. Does synchronizing next fix it?",
    "repair": "Use a database sequence or composite replica key. Synchronization is local.",
    "body": "enum Sequence { INSTANCE; private int n; synchronized int next(){return ++n;} }",
    "test": "assert Sequence.INSTANCE.next()==1 && Sequence.INSTANCE.next()==2;"
  },
  "pattern-factory-method@1": {
    "task": "Implement a trimming importer with a parser hook.",
    "fault": "A base constructor calls the hook before subclass fields exist. How would you fix it?",
    "repair": "Call the hook during import or pass a ready parser. Test initialization with a configured parser.",
    "body": "abstract static class Importer { abstract UnaryOperator<String> parser(); String read(String s){return parser().apply(s);} } static class Clean extends Importer { UnaryOperator<String> parser(){return String::trim;} }",
    "test": "assert new Clean().read(\" x \").equals(\"x\");"
  },
  "pattern-abstract-factory@1": {
    "task": "Create a family rendering both fields in brackets.",
    "fault": "An export mixes bracketed names with plain numbers. Where should consistency live?",
    "repair": "Inject a single family into the client and contract-test both outputs together.",
    "body": "interface Family { UnaryOperator<String> text(); IntFunction<String> number(); } static class Bracket implements Family {public UnaryOperator<String> text(){return s->\"[\"+s+\"]\";} public IntFunction<String> number(){return n->text().apply(\"\"+n);} }",
    "test": "Family f=new Bracket();assert f.text().apply(\"x\").equals(\"[x]\")&&f.number().apply(2).equals(\"[2]\");"
  },
  "pattern-builder@1": {
    "task": "Build an inclusive range with optional start and required end.",
    "fault": "Direct record construction bypasses validation in build. Where does the invariant belong?",
    "repair": "Validate in the canonical constructor as well as checking missing builder fields.",
    "body": "record Range(int start,int end){Range{if(end<start)throw new IllegalArgumentException();}} static class Builder {int a; Integer b; Builder from(int n){a=n;return this;} Builder to(int n){b=n;return this;} Range build(){return new Range(a,Objects.requireNonNull(b));}}",
    "test": "assert new Builder().to(5).build().start()==0;try{new Range(3,2);throw new AssertionError();}catch(IllegalArgumentException ok){}"
  },
  "pattern-prototype@1": {
    "task": "Duplicate a template and edit only the copy.",
    "fault": "Editing a copied list also changes source discounts stored in mutable elements. Why?",
    "repair": "Copy mutable children too or use immutable elements. A new list alone isolates only structure.",
    "body": "record Template(List<String> tags){Template copy(){return new Template(new ArrayList<>(tags));}}",
    "test": "var a=new Template(List.of(\"base\"));var b=a.copy();b.tags().add(\"extra\");assert a.tags().size()==1;"
  },
  "pattern-adapter@1": {
    "task": "Translate whole units to cents with overflow detection.",
    "fault": "A large bill wraps into a negative amount. What check belongs at the boundary?",
    "repair": "Use checked arithmetic and verify the vendor saw no call on overflow.",
    "body": "interface Bill{void charge(int units);} record VendorAdapter(IntConsumer vendor) implements Bill{public void charge(int n){if(n<0)throw new IllegalArgumentException();vendor.accept(Math.multiplyExact(100,n));}}",
    "test": "var calls=new ArrayList<Integer>();var adapter=new VendorAdapter(calls::add);adapter.charge(3);try{adapter.charge(Integer.MAX_VALUE);throw new AssertionError();}catch(ArithmeticException ok){}assert calls.equals(List.of(300));"
  },
  "pattern-bridge@1": {
    "task": "Compose urgent and normal alerts with a sink.",
    "fault": "Adding push requires a new class for each urgency. What should move?",
    "repair": "Extract the channel contract. Verify both alert types with a recording channel.",
    "body": "interface Channel{void send(String text);} record Alert(Channel channel,boolean urgent){void publish(String text){channel.send((urgent?\"!\":\"\")+text);}}",
    "test": "var out=new ArrayList<String>();new Alert(out::add,true).publish(\"A\");new Alert(out::add,false).publish(\"B\");assert out.equals(List.of(\"!A\",\"B\"));"
  },
  "pattern-composite@1": {
    "task": "Sum nested immutable product groups.",
    "fault": "A shared leaf appears twice. Should its price count twice?",
    "repair": "This tree prices occurrences. For unique assets define identity and track visits instead.",
    "body": "interface Part{long price();} record Leaf(long price) implements Part{} record Bundle(List<Part> items) implements Part{Bundle{items=List.copyOf(items);}public long price(){return items.stream().mapToLong(Part::price).reduce(0,Math::addExact);}}",
    "test": "Part p=new Leaf(4);assert new Bundle(List.of(p,new Bundle(List.of(p)))).price()==8;"
  },
  "pattern-decorator@1": {
    "task": "Add brackets around an existing renderer.",
    "fault": "A sanitizer runs after a logging wrapper leaks input. How do you order them?",
    "repair": "Sanitize before logging and test the recorded value, including failures.",
    "body": "record Wrap(UnaryOperator<String> inner) implements UnaryOperator<String>{public String apply(String s){return \"[\"+inner.apply(s)+\"]\";}}",
    "test": "assert new Wrap(new Wrap(String::trim)).apply(\" x \").equals(\"[[x]]\");"
  },
  "pattern-facade@1": {
    "task": "Send a receipt only after approval.",
    "fault": "A sender throws after payment. Is retrying the whole facade safe?",
    "repair": "Separate durable approval from delivery and deduplicate retries. A facade alone provides no atomicity.",
    "body": "record Desk(BooleanSupplier approve,Runnable send){boolean checkout(){if(!approve.getAsBoolean())return false;send.run();return true;}}",
    "test": "assert !new Desk(()->false,()->{throw new AssertionError();}).checkout();"
  },
  "pattern-flyweight@1": {
    "task": "Reuse two immutable style values across rows.",
    "fault": "One edit changes every row using a shared style. What went wrong?",
    "repair": "Mutable intrinsic state leaked. Replace the style reference on one cell rather than mutating the shared instance.",
    "body": "enum Style{BOLD,PLAIN} record Cell(int row,Style style){}",
    "test": "var a=new Cell(1,Style.BOLD);var b=new Cell(2,Style.BOLD);assert a.style()==b.style()&&a.row()!=b.row();"
  },
  "pattern-proxy@1": {
    "task": "Wrap a Supplier with a permission check.",
    "fault": "Access is revoked after proxy construction but a cached boolean still grants reads. Fix it.",
    "repair": "Evaluate current policy per request and test denial after a previous success.",
    "body": "record Guard(BooleanSupplier allowed,Supplier<String> source) implements Supplier<String>{public String get(){if(!allowed.getAsBoolean())throw new SecurityException();return source.get();}}",
    "test": "boolean[] allowed={true};var guard=new Guard(()->allowed[0],()->\"private\");assert guard.get().equals(\"private\");allowed[0]=false;try{guard.get();throw new AssertionError();}catch(SecurityException ok){}"
  },
  "pattern-strategy@1": {
    "task": "Inject a percentage fee in cents.",
    "fault": "Two fee rules disagree on rounding. What must the contract define?",
    "repair": "Specify currency, rounding, valid ranges and refund handling. Run the same boundary suite on each strategy.",
    "body": "record Fees(LongUnaryOperator rule){long due(long base){return Math.addExact(base,rule.applyAsLong(base));}}",
    "test": "assert new Fees(n->n/10).due(19)==20;"
  },
  "pattern-observer@1": {
    "task": "Publish in insertion order and support removal between events.",
    "fault": "A listener unsubscribes itself during iteration. What happens to the rest?",
    "repair": "Iterate a snapshot. Choose fail-fast or isolated failures explicitly. This example stops on an exception.",
    "body": "static class Bus{final List<Runnable> listeners=new ArrayList<>();void fire(){List.copyOf(listeners).forEach(Runnable::run);}}",
    "test": "var b=new Bus();b.listeners.add(b.listeners::clear);b.listeners.add(()->b.listeners.add(()->{}));b.fire();assert b.listeners.size()==1;"
  },
  "pattern-state@1": {
    "task": "Seal once and reject repeated sealing.",
    "fault": "A client can reset a shipped order by assigning its state. Which boundary broke?",
    "repair": "Encapsulate current state and expose only legal operations. Reject repeated transitions explicitly.",
    "body": "interface Phase{Phase seal();} record Open() implements Phase{public Phase seal(){return new Sealed();}} record Sealed() implements Phase{public Phase seal(){throw new IllegalStateException();}}",
    "test": "try{new Open().seal().seal();throw new AssertionError();}catch(IllegalStateException ok){}"
  },
  "pattern-command@1": {
    "task": "Queue a print command with an immutable message.",
    "fault": "A retry executes the command twice. Can an immutable object prevent it?",
    "repair": "No. Persist the command identity and outcome with the effect or require an idempotent receiver.",
    "body": "record Print(String text,Consumer<String> sink) implements Runnable{public void run(){sink.accept(text);}}",
    "test": "var out=new ArrayList<String>();Runnable cmd=new Print(\"a\",out::add);cmd.run();assert out.equals(List.of(\"a\"));"
  },
  "pattern-template-method@1": {
    "task": "Reject blank rows before invoking a parser hook.",
    "fault": "A subclass bypasses a mandatory check by overriding the entry point. What changes?",
    "repair": "Make the template final and override only the conversion hook. Verify the hook is never called for invalid input.",
    "body": "abstract static class Load{final int parse(String s){if(s.isBlank())throw new IllegalArgumentException();return convert(s.trim());}abstract int convert(String s);}",
    "test": "int[] calls={0};var loader=new Load(){int convert(String s){calls[0]++;return Integer.parseInt(s);}};assert loader.parse(\" 4 \")==4;try{loader.parse(\" \");throw new AssertionError();}catch(IllegalArgumentException ok){}assert calls[0]==1;"
  },
  "pattern-chain-of-responsibility@1": {
    "task": "Return the index of the first failing predicate.",
    "fault": "A check runs after rejection and writes a record. How do you isolate it?",
    "repair": "Short-circuit pure validation before the effect. Use a throwing later check to prove it is skipped.",
    "body": "static int reject(int n,List<IntPredicate> gates){for(int i=0;i<gates.size();i++)if(!gates.get(i).test(n))return i;return -1;}",
    "test": "assert reject(-1,List.of(n->n>0,n->{throw new AssertionError();}))==0;"
  },
  "pattern-iterator@1": {
    "task": "Expose a stable read-only traversal for a report.",
    "fault": "A client mutates a returned record. Is an unmodifiable list enough?",
    "repair": "Only structural edits are blocked. Return immutable values or defensive copies as well.",
    "body": "record Report(List<String> rows) implements Iterable<String>{Report{rows=List.copyOf(rows);}public Iterator<String> iterator(){return rows.iterator();}}",
    "test": "var a=new ArrayList<>(List.of(\"a\"));var it=new Report(a).iterator();a.clear();assert it.next().equals(\"a\")&&!it.hasNext();"
  },
  "pattern-mediator@1": {
    "task": "Enable submit only after name and terms are valid.",
    "fault": "A mediator now calculates prices as well. Where does pricing go?",
    "repair": "Keep interaction coordination here and inject a separate pricing policy for domain decisions.",
    "body": "static class Form{String name=\"\";boolean terms;final Consumer<Boolean> submit;Form(Consumer<Boolean> s){submit=s;}void refresh(){submit.accept(terms&&!name.isBlank());}}",
    "test": "var values=new ArrayList<Boolean>();var f=new Form(values::add);f.refresh();f.name=\"A\";f.terms=true;f.refresh();assert values.equals(List.of(false,true));"
  },
  "pattern-memento@1": {
    "task": "Capture text and restore it after an edit.",
    "fault": "A restored document still sends an already queued email. Why?",
    "repair": "The memento only covers captured state. Separate local undo from compensation of external effects.",
    "body": "static class Editor{private String text=\"\";record Snapshot(String text){}Snapshot save(){return new Snapshot(text);}void restore(Snapshot m){text=m.text();}}",
    "test": "var e=new Editor();var s=e.save();e.text=\"changed\";e.restore(s);assert e.text.isEmpty();"
  },
  "pattern-visitor@1": {
    "task": "Implement a size visitor for text and break nodes.",
    "fault": "An overload receives the generic node type every time. What was lost?",
    "repair": "Each concrete element must pass its own typed this to select the correct overload.",
    "body": "interface Node{int accept(Size s);}record Text(String value) implements Node{public int accept(Size s){return s.visit(this);}}record Break() implements Node{public int accept(Size s){return s.visit(this);}}static class Size{int visit(Text t){return t.value.length();}int visit(Break b){return 1;}}",
    "test": "Node n=new Text(\"abc\");assert n.accept(new Size())==3&&new Break().accept(new Size())==1;"
  },
  "pattern-interpreter@1": {
    "task": "Evaluate nested integer sums and detect overflow.",
    "fault": "An unbounded nested expression overflows the call stack. How do you defend the boundary?",
    "repair": "Cap depth and node count before evaluation or evaluate iteratively. Arithmetic checks do not bound recursion.",
    "body": "interface Expr{int eval();}record Num(int n) implements Expr{public int eval(){return n;}}record Plus(Expr a,Expr b) implements Expr{public int eval(){return Math.addExact(a.eval(),b.eval());}}",
    "test": "assert new Plus(new Num(1),new Plus(new Num(2),new Num(3))).eval()==6;"
  }
};
export function patternExample(key:string){
 const row=examples[key];
 const source="import java.util.*;\nimport java.util.function.*;\nclass Demo {\n"+row.body+"\npublic static void main(String[] args){\n"+row.test+"\n}\n}";
 // Only format the fixed author snippets. The verifier compiles this exact text.
 let depth=0;
 const java=source.replaceAll(";",";\n").replaceAll("{"," {\n").replaceAll("}","\n}\n")
  .split("\n").map(line=>line.trim()).filter(Boolean).map(line=>{
    if(line==="}")depth--;
    const result="  ".repeat(depth)+line;
    if(line.endsWith("{"))depth++;
    return result;
  }).join("\n")+"\n";
 return {...row,java};
}
