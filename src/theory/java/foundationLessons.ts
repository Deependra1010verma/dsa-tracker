import type { FoundationStep } from "../../api/learning/javaFoundations";

type Lesson = {
  prior: string;
  outcome: string;
  why: string;
  example: string;
  output: string;
  explain: string[];
  mistake: string;
  interview: string;
  apply: string;
};

export const foundationLessons: Record<FoundationStep, Lesson> = {
  program: {
    prior: "You can start here. No programming experience is required.",
    outcome: "Compile and run a Java program that prints a greeting.",
    why: "Program instructions ka ordered set hai. Pehle ek line print karo, taaki compile aur run ka difference clear ho.",
    example: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}`,
    output: "Hello, world!",
    explain: [
      "Save the text as Main.java. A class groups code and data. This class supplies the program entry point.",
      "main is the entry point. public makes it accessible, static lets the launcher call it without creating an object, and void says it returns no value. String[] args holds command-line text. You can leave it unused here.",
      "System.out is the standard output stream. println prints the quoted text and ends the line. The semicolon ends the instruction. The two pairs of braces close the method and the class.",
      "The JDK is the development kit. Its javac Main.java command checks the source and produces Main.class containing JVM instructions called bytecode. The java Main command starts a runtime with a Java Virtual Machine and standard libraries. The JVM loads the class and runs main. The editor runs these stages for you.",
    ],
    mistake: "Remove the semicolon and compilation fails. Restore it, then try changing only the greeting. A successful compile can still print the wrong text. Compare the run output with the expected line.",
    interview: "The compiler translates Java source to class files. The JVM loads and executes the bytecode within a Java runtime.",
    apply: "Use a tiny program with known output to check your setup before writing business logic.",
  },
  values: {
    prior: "Run the first program and recognize a line of code inside main.",
    outcome: "Read whole minutes and calculate hours with a remainder.",
    why: "Input se value aati hai. Usko naam do, phir calculation ko chhote results mein tod do.",
    example: `import java.util.Scanner;

// Inside main
Scanner input = new Scanner(System.in);
int minutes = input.nextInt();
int hours = minutes / 60;
int remainder = minutes % 60;
double fractional = (double) minutes / 60;
System.out.println(hours + " " + remainder);
System.out.println(fractional);`,
    output: "2 30\n2.5 (with input 150)",
    explain: [
      "Put import above the class. Scanner reads the input stream. nextInt reads the next token as an int. Enter 150 as input. new creates a reader object and input stores a reference to it.",
      "int is a whole-number type. minutes is the variable name, = assigns its value, and 60 is a literal. Other primitives are byte, short, long, char, float, double, and boolean. Use double for a fractional value here.",
      "In Java, multiplication, division and remainder bind more tightly than addition. Use parentheses to group calculations. int division truncates toward zero. % gives the remainder. Cast with (double) before dividing to request floating-point arithmetic.",
      "Assignment copies a primitive value. In int saved = minutes; changing minutes afterward leaves saved unchanged. To preview references, int[] bins = {2}; creates an array with one slot at index 0. int[] view = bins; copies the reference to that same array, so view[0] = 3 changes what bins[0] reads.",
    ],
    mistake: "(double) (minutes / 60) produces 2.0. The integer division has already discarded the fraction. Cast minutes before the division.",
    interview: "The operand types determine integer versus floating-point division. A cast placed after the operation cannot recover the discarded fraction.",
    apply: "Convert an elapsed duration to display hours and minutes. Test zero, 59, and exactly 60.",
  },
  branches: {
    prior: "Assign an int and read input with Scanner.",
    outcome: "Classify a mark and explain which branch ran at a boundary.",
    why: "Har input ke liye same rule nahi hota. Pehle range check karo, phir priority ke hisaab se label do.",
    example: `int mark = 75;
if (mark < 0 || mark > 100) {
    System.out.println("INVALID");
} else if (mark >= 75) {
    System.out.println("DISTINCTION");
} else {
    System.out.println("KEEP LEARNING");
}`,
    output: "DISTINCTION",
    explain: [
      "A comparison produces a boolean, true or false. || means either comparison may be true. With && both conditions must hold. ! negates a condition. && and || can skip the right-hand check when the left-hand check decides the result.",
      "if checks its condition. When it is false, control advances to else if. else supplies the remaining case. Only the first matching branch runs.",
      "A block is the code inside braces. A variable declared inside a branch is local to that block from its declaration onward. Declare shared results outside and assign them on all paths before reading.",
      'Use switch for exact alternatives. For an int day, switch (day) { case 1 -> System.out.println("Monday"); default -> System.out.println("Other"); } runs the matching arrow arm or default. Use if for ranges.',
    ],
    mistake: "Checking mark >= 40 before mark >= 75 labels 75 PASS and skips the distinction branch. Put the higher threshold first.",
    interview: "An if chain selects the first true condition. An arrow-style switch selects an exact case or the default arm.",
    apply: "Classify form input and cover the smallest invalid value, both endpoints, and thresholds.",
  },
  loops: {
    prior: "Read a boolean comparison and follow the order of branch checks.",
    outcome: "Track a counter, an accumulator, and a loop's exit condition.",
    why: "Har item par wahi kaam dobara likhne ki zaroorat nahi. Counter batata hai kahan ho, total batata hai ab tak kya joda.",
    example: `int total = 0;
for (int n = 1; n <= 4; n++) {
    if (n == 2) continue;
    total += n;
}
System.out.println(total);`,
    output: "8",
    explain: [
      "The for header initializes n once, checks n <= 4 before each iteration, and updates n with n++ after the body. total += n adds n to the current total.",
      "continue skips the rest of this iteration. A for loop still performs its update. break exits the nearest loop immediately.",
      "while checks its condition before the body. To process decimal digits, while (number > 0) can read number % 10 and update number /= 10 on each pass.",
      "do { ... } while (condition); runs the body once before checking the condition. Use it when a first action is required even if repetition is unnecessary.",
    ],
    mistake: "In a while loop, continue before updating the counter can keep it on the same value forever. Make progress on every path or use a for update.",
    interview: "The loop condition decides whether execution repeats. I verify that each continuing path advances toward termination.",
    apply: "Count eligible items or compute invoice totals. Prime checking combines repetition, divisibility, and an early exit.",
  },
  patterns: {
    prior: "Trace a for loop, including its initialization, update, and exit.",
    outcome: "Use an outer loop for rows and an inner loop for columns.",
    why: "Ek loop row choose karta hai. Doosra us row ke characters banata hai. Har nayi row mein column phir se start hota hai.",
    example: `for (int row = 1; row <= 3; row++) {
    for (int column = 1; column <= row; column++) {
        System.out.print("*");
    }
    System.out.println();
}`,
    output: "*\n**\n***",
    explain: [
      "row starts at one. column is declared inside the outer body so it starts again at one for every row.",
      "The inner boundary column <= row creates exactly row stars. print leaves the cursor on the current line.",
      "println with no arguments ends that row after the inner loop exits. Only then does row increase.",
    ],
    mistake: "Using column <= 3 produces three stars on every row. Using println inside the inner loop puts each star on a separate line.",
    interview: "The outer loop picks the row. The inner loop produces the required columns for that row.",
    apply: "Use the same row-and-column idea to export rectangular tables and inspect matrix cells.",
  },
  methods: {
    prior: "Declare variables and trace a loop.",
    outcome: "Bind arguments to parameters and use a method's returned value.",
    why: "Calculation ko naam do. Call karte waqt jo input bhejte ho woh argument hai. Method mein uska local naam parameter hai.",
    example: `// Inside Main, beside main
static int addFee(int amount, int fee) {
    return amount + fee;
}

// Inside main
int amount = 100;
int billed = addFee(amount, 5);
System.out.println(billed);`,
    output: "105",
    explain: [
      "static lets main call this helper without an object. int before addFee declares the return type. The two declarations inside parentheses are parameters.",
      "Java evaluates arguments from left to right. The call initializes a fresh invocation with amount = 100 and fee = 5. Think of its frame as a record containing local values and where execution should return.",
      "return computes and sends back a value, then exits the call. main resumes and assigns the value to billed. Calling addFee(amount, 5) alone leaves amount equal to 100.",
      "To decompose a numeric utility, write gcd first. Replace (a, b) with (b, a % b) until b is zero. Then use the result in the LCM calculation and handle zero before dividing.",
    ],
    mistake: "int billed = addFee; lacks a call and argument list. Supply both arguments in parentheses. If the result should update amount, explicitly assign amount = addFee(amount, 5).",
    interview: "Java passes argument values to fresh parameters. The caller chooses whether to store the return value.",
    apply: "Reuse one pricing calculation across different callers and test it independently.",
  },
  recursion: {
    prior: "Explain parameter binding and where a return value goes.",
    outcome: "Recognize a base case and trace the return path of a recursive method.",
    why: "Badi problem ka chhota version solve karo. Sabse chhota case aate hi seedha answer do, phir calls wapas khulengi.",
    example: `static int sumTo(int n) {
    if (n == 0) return 0;
    return n + sumTo(n - 1);
}

// Inside main
System.out.println(sumTo(3));`,
    output: "6",
    explain: [
      "The precondition is n >= 0 and small enough for this exercise. The base case returns 0 directly for n = 0.",
      "Otherwise the call waits for sumTo(n - 1). Each call has its own n and a pending addition. The argument gets smaller until it reaches zero.",
      "Returns unwind in reverse order. For input 3 the returned values are 0, 1, 3, and 6. The call stack diagram models pending calls. It does not describe their physical placement.",
      "Factorial follows the same shape with multiplication and an identity value of one. For Fibonacci, retaining the previous two values in a loop avoids repeated recursive calls.",
    ],
    mistake: "sumTo(n) keeps calling with the same input. A base case alone cannot help if the recursive step never approaches it.",
    interview: "A recursive call has a fresh frame. A reachable base case stops new calls, then pending operations complete as calls return.",
    apply: "Trace recursive behavior on small inputs. Use an iterative strategy for large linear-depth calculations.",
  },
  arrays: {
    prior: "Use a counter and update a running total.",
    outcome: "Read each array element safely and traverse rectangular or uneven rows.",
    why: "Ek naam ke under bahut values rakh sakte ho. Har position ka index zero se shuru hota hai.",
    example: `int[] counts = {4, 7, 2};
int total = 0;
for (int i = 0; i < counts.length; i++) {
    total += counts[i];
}
System.out.println(total);`,
    output: "13",
    explain: [
      "int[] declares a reference to an array of ints. Braces here provide its starting values. new int[3] instead creates three zero-valued slots.",
      "length is the number of slots. counts[i] reads slot i. A for-each loop, for (int count : counts), is convenient when you need values without their indices.",
      "For a matrix int[][] bins = {{1, 2}, {3}}, the outer array stores row references. For a chosen row r, use bins[r].length for the inner boundary. Rows can have different lengths.",
      "Track min and max starting from an actual element when nonempty. For rotation use an index plus a wraparound remainder. To search after sorting, start at index zero and stop at the first match. In insertion sort, move larger values right until the next value has a place.",
    ],
    mistake: "i <= counts.length reaches an invalid index. Use i < counts.length, and handle an empty array separately before reading counts[0].",
    interview: "Java arrays have fixed length and zero-based indexing. A multidimensional array is an array of arrays.",
    apply: "Summarize warehouse stock, identify duplicate maxima, and calculate independent row totals.",
  },
  aliases: {
    prior: "Read and write an indexed array element and trace a method call.",
    outcome: "Distinguish changing the shared object from changing a local reference.",
    why: "Do variables ek hi array tak pahunch sakte hain. Slot badloge toh dono ko dikhega. Ek variable ko naya array doge toh doosra wahi rahega.",
    example: `static void edit(int[] copy) {
    copy[0] = 8;
    copy = new int[] {9};
}

// Inside main
int[] original = {1};
edit(original);
System.out.println(original[0]);`,
    output: "8",
    explain: [
      "original holds a reference value. Calling edit copies that value into the local parameter copy. Both initially reach one array. Two names reaching one object are aliases.",
      "copy[0] changes the first slot of that same array. Later assignment changes copy to reach a new array.",
      "After edit returns, original still reaches the first array with slot 0 equal to 8. The two-box drawing represents references and objects conceptually. JVM implementation details can differ.",
    ],
    mistake: "Assigning copy = original does not take a snapshot. To copy a one-dimensional primitive array use original.clone(). Cloning only the outer array of a matrix leaves rows shared.",
    interview: "Passing a reference by value preserves aliasing. The callee can mutate a reachable object without rebinding the caller's variable.",
    apply: "Decide whether an inventory helper should mutate live stock or return an independent snapshot.",
  },
  strings: {
    prior: "Use zero-based indexing and distinguish a reference from the object it reaches.",
    outcome: "Compare text by content and keep the result of a transformation.",
    why: "String ka text badalta nahi. replace se result milta hai. Agar woh result store nahi karoge, purana naam purani value tak jaayega.",
    example: `String label = "ada";
label.replace('a', 'o');
String changed = label.replace('a', 'o');
System.out.println(label);
System.out.println(changed);
System.out.println(label.equals(new String("ada")));`,
    output: "ada\nodo\ntrue",
    explain: [
      'Double quotes delimit a String. Single quotes delimit a char, one UTF-16 code unit. For ASCII labels a char corresponds to one character.',
      "String objects are immutable. replace returns a result. The first call discards it. The second stores it in changed.",
      "equals tests String content. new String constructs a distinct String object. == compares references, and some equal strings can share an interned reference.",
      "length() gives the number of UTF-16 code units and charAt(i) returns the unit at i. On ASCII inputs, test palindromes by comparing i and length() - 1 - i. User-perceived Unicode characters can require more than one code unit.",
    ],
    mistake: 'label == new String("ada") evaluates to false. Use equals for content. Keep null handling separate from the equality question.',
    interview: "String is immutable. Use equals for contents and keep the result returned by any transformation you need.",
    apply: "Normalize an incoming label or count a specific character in a text-analysis utility.",
  },
  builders: {
    prior: "Traverse a String with charAt and explain immutability.",
    outcome: "Accumulate output with a StringBuilder and publish a String.",
    why: "Line ko tukdon mein banana ho toh builder draft jaisa hai. toString se us waqt ka text milta hai.",
    example: `StringBuilder draft = new StringBuilder();
draft.append("A");
String saved = draft.toString();
draft.append("B");
System.out.println(saved);
System.out.println(draft.toString());`,
    output: "A\nAB",
    explain: [
      "new creates an empty mutable builder. append changes the same builder. Use length or charAt on the original String when deciding what to append.",
      "toString returns a String representing the current contents. Later appends leave saved unchanged.",
      "To reverse an ASCII label, start at length() - 1, move backward to zero, and append each char. Empty input starts at -1 so the loop body is skipped.",
    ],
    mistake: "If you save another variable pointing to the builder, both names still observe future appends. Save a String with toString when you need a stable text value.",
    interview: "StringBuilder accumulates mutable text. I convert it to String at the boundary where I need a stable result.",
    apply: "Build a report line from several inventory values. Plain concatenation remains readable for a single short expression.",
  },
  nulls: {
    prior: "Use primitive variables and distinguish a reference from the object it reaches.",
    outcome: "Check for a missing Integer before converting it to int.",
    why: "Agar value abhi available nahi hai, pehle absence check karo. Number waali calculation tabhi karo jab value mil jaaye.",
    example: `Integer reported = null;
int count = 0;
if (reported != null) {
    count = reported;
}
System.out.println(count);`,
    output: "0",
    explain: [
      "Integer is a wrapper class for int values. Integer reported = 7 would box the int so reported could refer to an Integer object.",
      "null is a special reference value meaning no object. An int variable always holds a primitive number.",
      "Assigning reported to an int unboxes it. The null guard stops that conversion on the missing path and leaves the documented default at zero.",
    ],
    mistake: "int count = reported would throw NullPointerException on this input. Check for null before arithmetic, numeric comparison, or assignment to int.",
    interview: "Boxing wraps a primitive value. Unboxing extracts it and throws if the wrapper reference is null.",
    apply: "Keep a missing stock count distinct from an explicitly supplied zero when they have different business meanings.",
  },
  objects: {
    prior: "Trace methods and recognize separate objects behind references.",
    outcome: "Create two objects from one class and track their independent state.",
    why: "Class blueprint jaisi hai. Do accounts ek hi blueprint use kar sakte hain, aur dono ke balances alag rahenge.",
    example: `class Counter {
    int count;
    void addOne() { count++; }
}

// Inside main
Counter left = new Counter();
Counter right = new Counter();
left.addOne();
System.out.println(left.count + " " + right.count);`,
    output: "1 0",
    explain: [
      "A class groups fields (stored data) and methods (behavior). count is an instance field. Each object gets its own field, initialized here to the default int value, zero.",
      "Each new Counter() creates one object. left and right name references to separate objects. The object before the dot is the receiver of the method call.",
      "addOne is an instance method and changes the receiver's count. A static field belongs to the class and would be shared in this example.",
    ],
    mistake: "If count is static, both reads see one shared field. Use an instance field for per-object balance or count.",
    interview: "A class describes state and behavior. An instance holds its own fields, and the receiver determines which instance method state is used.",
    apply: "Represent independently changing items before learning standard library collections.",
  },
  constructors: {
    prior: "Create two instances and distinguish separate fields.",
    outcome: "Use a constructor to enforce a valid opening value.",
    why: "Object create hote hi uska state valid hona chahiye. Galat opening value par constructor boundary pe rok deta hai.",
    example: `class Account {
    private int cents;
    Account(int opening) {
        if (opening < 0) throw new IllegalArgumentException("Negative opening");
        cents = opening;
    }
    int balance() { return cents; }
}

// Inside main
Account first = new Account(10);
System.out.println(first.balance());`,
    output: "10",
    explain: [
      "A constructor has the same name as its class and declares no return type. new Account(10) calls it with opening = 10.",
      "private restricts direct access to the class implementation in this example. balance returns the current value.",
      "throw signals an error and exits normal execution, so a negative opening does not produce an Account for the caller. This named exception describes a disallowed argument.",
    ],
    mistake: "Writing void Account(int opening) creates a method. Remove void to declare the constructor.",
    interview: "A constructor establishes the starting invariant. I validate inputs before returning a usable instance.",
    apply: "Create a balance or stock counter with a rule preventing negative starting state.",
  },
  encapsulation: {
    prior: "Create a valid Account and call a method on it.",
    outcome: "Allow balance changes only through methods that enforce business rules.",
    why: "Balance ki zimmedari Account ke paas rakho. Caller amount maange, object khud check kare ki change allowed hai.",
    example: `// Inside Account, beside balance()
boolean withdraw(int amount) {
    if (amount <= 0 || amount > cents) return false;
    cents -= amount;
    return true;
}

// Inside main
Account account = new Account(10);
System.out.println(account.withdraw(11));
System.out.println(account.balance());`,
    output: "false\n10",
    explain: [
      "An invariant is a condition intended to remain true. For this Account, cents must stay at or above zero.",
      "withdraw accepts a request, rejects invalid or unaffordable amounts, and changes the field only after validation.",
      "Test zero, negative amounts, an exact-balance withdrawal, and one more than the balance. When extending to deposits, keep validation inside the operation.",
    ],
    mistake: "A public setBalance(int) can bypass the withdrawal rule. Keep cents private and expose operations named after the domain action.",
    interview: "Encapsulation makes the object responsible for its valid state. I expose operations that preserve its invariants.",
    apply: "Build the account checkpoint and explain how the rules would change if overdrafts were introduced.",
  },
};

/** Turn the short displayed fragments into a file the learner can paste into the Java editor. */
export function completeFoundationSource(id: FoundationStep) {
  const source = foundationLessons[id].example;
  if (id === "program") return source;
  let imports = "";
  let declarations = "";
  let body = source;
  const marker = "\n// Inside main\n";
  if (source.includes(marker)) {
    [declarations, body] = source.split(marker);
    declarations = declarations.trimEnd();
  }
  if (id === "values") {
    imports = declarations + "\n\n";
    declarations = "";
  }
  if (id === "encapsulation") {
    const account = foundationLessons.constructors.example.split(marker)[0];
    const method = declarations.replace("// Inside Account, beside balance()\n","");
    declarations = account.slice(0,account.lastIndexOf("}")) + method + "\n}";
  }
  declarations = declarations.replace("// Inside Main, beside main\n","");
  const indent = (lines: string, spaces:number) =>
    lines.split("\n").map(line=>line && " ".repeat(spaces)+line).join("\n");
  const usesSeparateClass = ["objects","constructors","encapsulation"].includes(id);
  return imports + (usesSeparateClass ? declarations + "\n\n" : "") + "public class Main {\n"
    + (!usesSeparateClass && declarations ? indent(declarations,4)+"\n\n" : "")
    + "    public static void main(String[] args) {\n" + indent(body,8) + "\n    }\n}";
}
