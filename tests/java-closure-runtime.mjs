import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {JavaContainer} from "../dist/api/execution/sandbox.js";
import {gradingEdition} from "../dist/api/execution/contract.js";
import {spec} from "../dist/api/execution/java.js";

const inventory=JSON.parse(readFileSync("docs/question-quality-audit.json","utf8"));
const pending=inventory.runtimeReview.outstandingJavaContracts;
const swaps={
  load:[["new UncheckedIOException(file.toString(),ex)","new UncheckedIOException(file.toString(),new IOException())"],
    ["if(!line.isBlank()) n++;","if(!line.isBlank()) n+=1;"]],
  discount:[["cents < 1000","cents <= 1000"],["return cents / 10;","return (cents / 100)*10 + cents%100/10;"]],
  dispatch:[[".thenComparingInt(Job::arrival)",".thenComparing(Comparator.comparingInt(Job::arrival).reversed())"],['queue.isEmpty()?"idle":queue.remove().name()','queue.peek()==null?"idle":queue.poll().name()']],
  fallback:[["cached.filter(s -> !s.isBlank()).or(fetch)","cached.or(fetch)"],["return cached.filter(s -> !s.isBlank()).or(fetch);","return cached.isPresent() && !cached.get().isBlank() ? cached : fetch.get();"]],
  policy:[["return valid.and(remote);","return remote.and(valid);"],["return valid.and(remote);","return s -> valid.test(s) && remote.test(s);"]],
  port:[["cents > 0 && port.approve(cents)","port.approve(cents) && cents > 0"],["return cents > 0 && port.approve(cents);","if(cents<=0)return false; return port.approve(cents);"]],
  purge:[["it.next()<=now","it.next()<now"],["int removed=0;\n  for(var it=expiry.iterator();it.hasNext();){\n    if(it.next()<=now){it.remove();removed++;}\n  }\n  return removed;","int size=expiry.size(); expiry.removeIf(t -> t<=now); return size-expiry.size();"]],
  notify:[["tag + message","message + tag"],["next.send(tag + message)","next.send(tag.concat(message))"]],
  variance:[["to.addAll(new ArrayList<>(from))","from.forEach(to::add)"],["to.addAll(new ArrayList<>(from))","for(T value:new ArrayList<>(from)) to.add(value)"]],
  lifecycle:[["next == PAID || next == VOID","next == PAID"],["next == PAID || next == VOID","EnumSet.of(PAID,VOID).contains(next)"]],
  evict:[[".75f, true",".75f, false"],["return size() > limit;","return size() >= (long)limit + 1;"]],
  stores:[["input.length + 1, Number[].class","input.length + 1"],["Number[] out = Arrays.copyOf(input, input.length + 1, Number[].class);","Number[] out=new Number[input.length+1]; System.arraycopy(input,0,out,0,input.length);"]],
  archive:[["Collections.unmodifiableList(new ArrayList<>(input))","Collections.unmodifiableList(input)"],["Collections.unmodifiableList(new ArrayList<>(input))","input.stream().toList()"]],
  result:[["case null -> 400;","case null -> 422;"],["case Saved(int id) -> 201;","case Saved(var id) -> 201;"]],
  tenant:[["roles = List.copyOf(roles);","roles = Collections.unmodifiableList(roles);"],["roles = List.copyOf(roles);","roles = List.copyOf(new ArrayList<>(roles));"]],
  imports:[["if(old!=null && old.amount()!=row.amount()) throw new IllegalArgumentException();",""],["return List.copyOf(seen.values());","return new ArrayList<>(seen.values());"]],
};
const examples={
  ...Object.fromEntries(Object.entries(swaps).map(([id,[[badFrom,badTo],[altFrom,altTo]]])=>[id,{
    defective:code=>code.replace(badFrom,badTo),
    alternative:code=>code.replace(altFrom,altTo),
  }])),
  reader:{
    defective:code=>code.replace("try (owned) { return owned.readLine(); }",
      'try (owned) { return owned.readLine(); } catch (java.io.IOException first) { throw new java.io.IOException(first.getMessage()); }'),
    alternative:code=>code.replace("try (owned) { return owned.readLine(); }",
      "try (var reader = owned) { return reader.readLine(); }"),
  },
  freeze:{
    defective:code=>code.replace('input.forEach((k,v)->result.put(k,List.copyOf(v)));','input.forEach((k,v)->{if(k!=null)result.put(k,v==null?List.of():List.copyOf(v));});'),
    alternative:code=>code.replace('new HashMap<String,List<String>>()','new LinkedHashMap<String,List<String>>()'),
  },
  rank:{
    defective:code=>code.replace(".thenComparing(Ticket::id)",""),
    alternative:code=>code.replace("Comparator.comparingInt(Ticket::priority).reversed()","Comparator.<Ticket>comparingInt(t -> t.priority()).reversed()"),
  },
  "java-stock-bundle":{
    defective:code=>code.replace("y>right","false"),
    alternative:code=>code.replace("if (x<=0 || y<=0 || x>left || y>right)","if (!(x>0 && y>0 && x<=left && y<=right))"),
  },
  "java-stock-adjust":{
    defective:code=>code.replace(" || units>Integer.MAX_VALUE-to",""),
    alternative:code=>code.replace("units>Integer.MAX_VALUE-to","(long)units+to>Integer.MAX_VALUE"),
  },
  "java-import-owned":{
    defective:code=>code.replace("long sum=0","int sum=0"),
    alternative:code=>code.replace("sum+=n;","sum=sum+(long)n;"),
  },
  "java-import-failure":{
    defective:code=>code.replace("lineNo++;\n        if(value.isBlank()) continue;","if(value.isBlank()) continue;\n        lineNo++;"),
    alternative:code=>code.replace("usable++;","usable+=1;"),
  },
};
const sandbox=new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
await sandbox.probe();
const run=async(id,files)=>{
  const task=spec(id);
  return sandbox.execute({
    id,mode:"submit",runtime:"java21",edition:gradingEdition(id),op:randomUUID(),
    source:{files,input:task.sample[0]},
  },new AbortController().signal);
};
const only=process.argv.slice(2);
const added=Object.keys(examples).filter(id=>id.startsWith("java-"));
const queue=only.length ? only : [...pending,...added];
const verdicts=await Promise.allSettled(Array.from({length:3},async()=>{
  while(queue.length) {
    const id=queue.shift();
    const task=spec(id);
    const accepted=await run(id,task.reference);
    assert.equal(accepted.status,"accepted",id+" reference "+JSON.stringify(accepted));
    const variant=examples[id];
    const main=task.reference["Main.java"];
    const inferior=variant && variant.defective(main);
    const defective= inferior && inferior!==main ? {...task.reference,"Main.java":inferior} : task.starter.files;
    let result=await run(id,defective);
    if(result.status==="accepted"){
      // Some exercises ship a working sample. An externally wrong behavior must still fail submission.
      result=await run(id,{"Main.java":"class Main { static void deliberatelyIncomplete() {} }"});
    }
    assert.ok(["wrong","compile","runtime"].includes(result.status),id+" defective "+JSON.stringify(result));
    if(variant){
      const different=variant.alternative(main);
      assert.notEqual(different,main,id+" alternate implementation");
      const alternate=await run(id,{...task.reference,"Main.java":different});
      assert.equal(alternate.status,"accepted",id+" alternative "+JSON.stringify(alternate));
    }
    console.log(id+(variant?" reference, defect and alternative":" reference and rejected incomplete code"));
  }
}));
for(const result of verdicts) if(result.status==="rejected") throw result.reason;
