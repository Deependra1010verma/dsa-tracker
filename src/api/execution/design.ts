import type { Code } from "./contract.js";
import type { Spec } from "./java.js";
import { registerPatterns } from "./patternLab.js";
import { registerDesks } from "./desks.js";
export const designSpecs = new Map<Code, Spec>();
registerPatterns(designSpecs);
registerDesks(designSpecs);
function delayed(
  id: Code,
  brief: string,
  format: string,
  body: string,
  driver: string,
  tests: [string, string][],
  hint: string,
) {
  const wrap = (impl: string) =>
    "import java.util.*;\nclass Main {\n  static String process(String commands){\n    " +
    impl +
    "\n  }\n}\n";
  designSpecs.set(id, {
    brief,
    format,
    starter: { files: { "Main.java": wrap('return "";') }, input: tests[0][0] },
    reference: { "Main.java": wrap(body) },
    sample: tests[0],
    checks: tests.slice(1),
    driver,
    hints: ["Define a state transition per event. Trace the smallest invalid sequence.", hint],
  });
}
const driver =
  "class Judge {public static void main(String[] args)throws Exception{System.out.print(Main.process(new String(System.in.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8)));}}";
delayed(
  "review-library",
  "Archive desk. One reading seat with a FIFO wait list. Ignore duplicate arrivals. A departure removes the named person even if waiting. Return the current occupant after every operation or - for empty.",
  "Tokens +name and -name. Join results with a space.",
  `var line=new LinkedHashSet<String>();
    var out=new StringJoiner(" ");
    for(String token:commands.split(" ")){
      String who=token.substring(1);
      if(token.startsWith("+"))line.add(who);else line.remove(who);
      out.add(line.isEmpty()?"-":line.getFirst());
    }
    return out.toString();`,
  driver,
  [
    ["+A +B -A", "A A B"],
    ["+A +B -B -A", "A A A -"],
    ["-X +B +B +C -B -C", "- B B B C -"],
  ],
  "Maintain uniqueness and insertion order together.",
);
delayed(
  "review-stock",
  "Returns ledger. Start with no returns. Each event carries a unique return ID and a positive quantity. First observation wins. Equal duplicates do nothing. A conflicting duplicate quarantines the entire ID permanently, removing its earlier contribution.",
  "Tokens id:quantity (positive int). Output cumulative long totals after each event separated by spaces.",
  `var seen=new HashMap<String,Integer>();
    long sum=0;var out=new StringJoiner(" ");
    for(String event:commands.split(" ")){
      var p=event.split(":");int n=Integer.parseInt(p[1]);var old=seen.putIfAbsent(p[0],n);
      if(old==null)sum+=n;else if(old!=n){sum-=old;seen.put(p[0],0);}
      out.add(""+sum);
    }
    return out.toString();`,
  driver,
  [
    ["a:2 a:2 a:1", "2 2 0"],
    ["x:3 y:4 x:5 x:3", "3 7 4 4"],
    ["x:2147483647 y:1", "2147483647 2147483648"],
  ],
  "Remember the difference between unseen and quarantined IDs.",
);
