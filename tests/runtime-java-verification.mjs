import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { gradingEdition } from "../dist/api/execution/contract.js";
import { spec } from "../dist/api/execution/java.js";

const runner = new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
await runner.probe();
const mutations = {
  "java-inventory-race":[
    ["if (before == 0) return false;",""],
    ["boolean reserve() {","synchronized boolean reserve() {"],
  ],
  "java-inbox":[
    ["ArrayBlockingQueue<>(capacity)","ArrayBlockingQueue<>(capacity+1)"],
    ["return messages.poll();","return messages.isEmpty() ? null : messages.poll();"],
  ],
  "java-saturation":[
    ["ArrayBlockingQueue<>(1)","ArrayBlockingQueue<>(2)"],
    ["new ArrayBlockingQueue<>(1)","new LinkedBlockingQueue<>(1)"],
  ],
  "java-aggregate":[
    ["if(!a.isDone()) a.cancel(true);",""],
    ["return leftValue+rightValue;","return Integer.sum(leftValue,rightValue);"],
  ],
  "java-concurrent-cache":[
    ["before.version() >= after.version()","before.version() <= after.version()"],
    ["rows.merge(key,value,(before,after)->before.version() >= after.version() ? before : after);",
      "rows.compute(key,(ignored,before)->before==null || before.version()<value.version() ? value : before);"],
  ],
  publish:[
    ["current=Map.copyOf(next);","current=new HashMap<>(Map.copyOf(next));"],
    ["private volatile Map<String,String> current=Map.of();",
      "private Map<String,String> current=Map.of();"],
    ["void replace(Map<String,String> next)","synchronized void replace(Map<String,String> next)"],
    ["Map<String,String> read(){","synchronized Map<String,String> read(){"],
  ],
  capacity:[
    ["finally { slots.release(); }","finally {}"],
    ["return db.call();","int result=db.call(); return result;"],
  ],
  plugin:[
    ["Class.forName(binaryName, false, loader)","Class.forName(binaryName, true, loader)"],
    ["Class.forName(binaryName, false, loader)","loader.loadClass(binaryName)"],
  ],
  abort:[
    ["Thread.currentThread().interrupt();",""],
    ["catch (InterruptedException stop)","catch (InterruptedException interrupted)"],
  ],
  incident:[
    ["static int child(int n) { return n+1; }","static int child(int n) { return n; }"],
    ["return n+1;","return 1+n;"],
  ],
  heaplab:[
    ["finally { bus.remove(hook); }","finally {}"],
    ["Runnable hook = () -> Arrays.hashCode(body);","Runnable hook = () -> { int length = body.length; };"],
  ],
  claims:[
    ['return old.intValue()==cents ? "REPLAY" : "CONFLICT";','return "REPLAY";'],
    ["String claim(String tenant, String id, int cents)","synchronized String claim(String tenant, String id, int cents)"],
  ],
};
const cases=Object.entries(mutations);
const results=await Promise.allSettled(Array.from({length:3},async()=>{
  while (cases.length) {
    const [id,[defect,...alternatives]]=cases.shift();
    const contract=spec(id);
    const reference=contract.reference["Main.java"];
    const apply=(code,[from,to])=>{
      assert.ok(code.includes(from),id+" mutation anchor "+from);
      return code.replace(from,to);
    };
    for (const [source,verdict] of [[reference,"accepted"],[apply(reference,defect),"wrong"],[alternatives.reduce(apply,reference),"accepted"]]) {
      const result=await runner.execute({id,runtime:"java21",mode:"submit",edition:gradingEdition(id),op:randomUUID(),
        source:{files:{...contract.reference,"Main.java":source},input:contract.sample[0]}},new AbortController().signal);
      assert.equal(result.status,verdict,id+" "+JSON.stringify(result));
    }
    console.log(id+" reference, alternative and defect verified");
  }
}));
for (const result of results) if (result.status==="rejected") throw result.reason;
