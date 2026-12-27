import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { gradingEdition } from "../dist/api/execution/contract.js";
import { spec } from "../dist/api/execution/java.js";

const runner = new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
await runner.probe();
const cases = {
  meter: {
    broken: code => code.replace("Math.addExact(total, n)","total + n"),
    alternative: code => code.replace("return total = Math.addExact(total, n);",
      "if (Long.MAX_VALUE - total < n) throw new ArithmeticException(); total += n; return total;"),
  },
  recall: {
    broken: code => code.replace("return -low;","if (entries.length > 0) entries[0] = ~entries[0]; return -low;"),
    alternative: code => code.replace("long cash=0,low=0;\n  for(int delta:entries)low=Math.min(low,cash+=delta);\n  return -low;",
      "long needed = 0; for (int i = entries.length - 1; i >= 0; i--) needed = Math.max(0L, needed - entries[i]); return needed;"),
  },
  "java-top-k": {
    broken: code => code.replace(".thenComparing(Customer::id)",".thenComparing(Customer::id,Comparator.reverseOrder())"),
    alternative: code => code.replace(/PriorityQueue<Customer> retained[\s\S]*?return result;/,
      "var sorted = new ArrayList<>(rows); sorted.sort(bestFirst); return sorted.subList(0, Math.min(k,sorted.size()));"),
  },
  "java-top-k-latest": {
    broken: code => code.replace("latest.put(update.id(),update)","latest.putIfAbsent(update.id(),update)"),
    alternative: code => code.replace("for (Customer update : updates) latest.put(update.id(),update);",
      "for (int i=0;i<updates.size();i++) { Customer update=updates.get(i); latest.put(update.id(),update); }"),
  },
  "java-top-k-cutoff": {
    broken: code => code.replace("while (end < ranked.size() && ranked.get(end).score() == ranked.get(end-1).score()) end++;",""),
    alternative: code => code.replace("while (end < ranked.size() && ranked.get(end).score() == ranked.get(end-1).score()) end++;",
      "if (end < ranked.size()) { int cutoff = ranked.get(end-1).score(); while (end < ranked.size() && ranked.get(end).score() >= cutoff) end++; }"),
  },
  "java-eviction": {
    broken: code => code.replace(".75f,true",".75f,false"),
    alternative: code => code.replace("rows.pollFirstEntry();","rows.remove(rows.keySet().iterator().next());"),
  },
  "java-order-state": {
    broken: code => code.replace("? existing.result()", "? state()"),
    alternative: code => code.replace("case \"SHIP\" -> state == State.PAID ? State.SHIPPED : null;",
      "case \"SHIP\" -> { if (state == State.PAID) yield State.SHIPPED; yield null; }"),
  },
  digest: {
    broken: code => code.replace("public byte[] bytes() { return bytes.clone(); }","public byte[] bytes() { return bytes; }"),
    alternative: code => code.replace("bytes = bytes.clone();","bytes = Arrays.copyOf(bytes,bytes.length);"),
  },
  budget: {
    broken: code => code.replace("long subtotal=0","int subtotal=0"),
    alternative: code => code.replace("for(int n:batches[i]) subtotal+=n;","for(int column=0;column<batches[i].length;column++) subtotal+=batches[i][column];"),
  },
  grid: {
    broken: code => code.replace("grid[i].clone()","grid[i]"),
    alternative: code => code.replace("grid[i].clone()","Arrays.copyOf(grid[i],grid[i].length)"),
  },
  once: {
    broken: code => code.replace("if(cap<0) throw new IllegalArgumentException();\n  return Math.min(source.getAsInt(),cap);",
      "int quote=source.getAsInt(); if(cap<0) throw new IllegalArgumentException(); return Math.min(quote,cap);"),
    alternative: code => code.replace("return Math.min(source.getAsInt(),cap);","int quote=source.getAsInt(); return quote < cap ? quote : cap;"),
  },
  revenue: {
    broken: code => code.replace("Math::addExact","Long::sum"),
    alternative: code => code.replace("return rows.stream().collect(Collectors.toMap(\n      Order::customer, Order::cents, Math::addExact));",
      "Map<String,Long> totals = new HashMap<>(); for (Order row : rows) totals.merge(row.customer(),row.cents(),Math::addExact); return totals;"),
  },
  wallet: {
    broken: code => code.replace("n<=0 || n>balance","n<=0 || n>=balance"),
    alternative: code => code.replace("balance-=n; return true;","balance=balance-n; return true;"),
  },
  bounds: {
    broken: code => code.replace("high<low","high<=low"),
    alternative: code => code.replace("if(low<0 || high<low)","if(!(low>=0 && high>=low))"),
  },
};
const queue=Object.entries(cases);
const outcomes = await Promise.allSettled(Array.from({length:3},async ()=>{
  while (queue.length) {
    const [id,variants]=queue.shift();
    const s=spec(id);
    const reference=s.reference["Main.java"];
    for (const [code, expected] of [[reference,"accepted"],[variants.broken(reference),"wrong"],[variants.alternative(reference),"accepted"]]) {
      if (expected === "wrong") assert.notEqual(code,reference,id);
      const result=await runner.execute({id,runtime:"java21",mode:"submit",edition:gradingEdition(id),op:randomUUID(),
        source:{files:{...s.reference,"Main.java":code},input:s.sample[0]}},new AbortController().signal);
      assert.equal(result.status,expected,id+" "+JSON.stringify(result));
    }
    console.log(id+" reference, defective and alternative verified");
  }
}));
for(const outcome of outcomes) if(outcome.status==="rejected") throw outcome.reason;
