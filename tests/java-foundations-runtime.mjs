import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { foundationSpecs } from "../dist/api/execution/foundation.js";

const sandbox = new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
await sandbox.probe();
const alternatives = {
  start: ['System.out.println("Hello, Java!");', 'System.out.print("Hello, Java!\\n");'],
  minutes: ["minutes % 60", "(minutes - (minutes / 60) * 60)"],
  marks: ["mark < 0 || mark > 100", "!(mark >= 0 && mark <= 100)"],
  digits: ["while (number > 0)", "for (; number != 0;)"],
  prime: ["divisor * divisor <= number", "divisor <= number / divisor"],
  pattern: ['for (int column = 1; column <= row; column++) {\n        System.out.print("*");\n      }\n      System.out.println();', 'System.out.println("*".repeat(row));'],
  gcd: ["while (b != 0) {\n      int remainder = a % b;\n      a = b;\n      b = remainder;\n    }\n    return a;", "return b == 0 ? a : gcd(b, a % b);"],
  factorial: ["if (n == 0) return 1;\n    return n * factorial(n - 1);", "return n <= 1 ? 1 : factorial(n - 1) * n;"],
  fibonacci: ["    int previous = 0;", "    if (n == 0) { System.out.println(0); return; }\n    int previous = 0;"],
  stock: ["if (value < min) min = value;", "min = Math.min(min, value);"],
  rotate: ["int source = (i - shift + n) % n;", "int source = i >= shift ? i - shift : i - shift + n;"],
  find: ["if (values[i] == target)", "if (Integer.compare(values[i], target) == 0)"],
  matrix: ["for (int column = 0; column < columns; column++)", "for (int column = columns; column > 0; column--)"],
  text: ["letter != label.charAt(label.length() - 1 - i)", "label.charAt(label.length() - 1 - i) != letter"],
  reverse: ["for (int i = label.length() - 1; i >= 0; i--) {\n      result.append(label.charAt(i));\n    }", "result.append(label).reverse();"],
  account: ["amount > 0 && amount <= cents", "amount >= 1 && cents - amount >= 0"],
};
const entries = Object.entries(foundationSpecs);
const queue = process.argv.includes("--examples") ? [] : entries.slice();
const workers = await Promise.allSettled(Array.from({length:3}, async () => {
  while (queue.length) {
    const [id, task] = queue.shift();
    const code = task.reference["Main.java"];
    const [original, replacement] = alternatives[id.slice("foundation-".length)];
    assert.ok(code.includes(original), id + " alternate source");
    const print = JSON.stringify(task.sample[1]);
    const defective = `public class Main {
      public static void main(String[] args) {
        System.out.print(${id === "foundation-start" ? '"Hello, world!"' : print});
      }
    }`;
    async function grade(source, status) {
      const run = await sandbox.execute({
        id, runtime:"java21", mode:"submit", edition:1, op:randomUUID(),
        source:{files:{"Main.java":source},input:task.sample[0]},
      }, new AbortController().signal);
      assert.equal(run.status,status,id + " " + JSON.stringify(run));
    }
    await grade(code,"accepted");
    await grade(defective,"wrong");
    await grade(code.replace(original,replacement),"accepted");
    console.log(id, "reference, defective, alternative verified");
  }
}));
for (const worker of workers) if (worker.status === "rejected") throw worker.reason;
if (!process.argv.includes("--examples")) console.log("Verified " + entries.length + " Java 21 contracts in isolated containers");

const { completeFoundationSource, foundationLessons } = await import("../src/theory/java/foundationLessons.ts");
for (const [id,lesson] of Object.entries(foundationLessons)) {
  const run = await sandbox.execute({
    id:"foundation-start", runtime:"java21", mode:"custom", edition:1, op:randomUUID(),
    source:{files:{"Main.java":completeFoundationSource(id)},input:id==="values"?"150":""},
  }, new AbortController().signal);
  assert.equal(run.status,"ran",id+" shown lesson output");
  assert.equal(run.stdout.trimEnd(),lesson.output.replace(" (with input 150)",""),id+" shown lesson output");
}
console.log("Verified " + Object.keys(foundationLessons).length + " complete lesson programs");
