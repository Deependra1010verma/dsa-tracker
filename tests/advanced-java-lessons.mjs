import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { runtimeLessons } from "../src/theory/java/runtimeLessons.ts";
import { advancedLessons } from "../src/theory/java/advancedLessons.ts";

const renderer = new JavaContainer(process.env.FOUNDATION_JAVA_IMAGE);
const entry = {
  "oop:constructors":[null,"class base-field base-body child-field child-body child-default"],
  "oop:encapsulation":['var stock = new inventory.Stock(); System.out.print(stock.reserve(1));',"false"],
  "oop:dispatch":[null,"route mail"],
  "oop:composition":[null,"receipt\naudit receipt"],
  "oop:records":[null,"received"],
  "oop:abstract-types":['var service = new CheckedSender() { protected void deliver(String m) { System.out.print(m); } }; service.send("ready");',"ready"],
  "oop:sealed-models":['System.out.print(message(new Retry(3)));',"retry in 3"],
  "java:generics":[null,"[3, 7]"],
  "java:collections":[null,"west east"],
  "java:comparators":[null,"3\n3\n5"],
  "java:views":[null,"[A, B] [A]"],
  "java:streams":[null,"6"],
  "java:collectors":[null,"7 7"],
  "java:exceptions":['try { count("x"); } catch (ImportFailure e) { System.out.print(e.getMessage()+" "+e.getCause().getClass().getSimpleName()); }',"Invalid count NumberFormatException"],
  "java:resources":[null,"row close"],
  "java:framing":[null,"2"],
};
assert.deepEqual(Object.keys(entry).sort(),Object.keys(advancedLessons).filter(id=>!Object.hasOwn(runtimeLessons,id)).sort());

function source(topic, suppliedBody) {
  const example=advancedLessons[topic].example;
  let top="";
  let body=example;
  const files={};
  if (example.includes("\n// Inside main\n")) [top,body]=example.split("\n// Inside main\n");
  if (suppliedBody!==null) {
    top=example;
    body=suppliedBody;
  }
  if (topic==="oop:records" || topic==="java:collectors") {
    const lines=body.split("\n");
    top=lines.shift();
    body=lines.join("\n");
  }
  if(topic==="oop:encapsulation") {
    files["inventory/Stock.java"]=top;
    top="";
  }
  if(topic==="java:framing") body='var path=java.nio.file.Path.of("fixture.txt"); java.nio.file.Files.writeString(path,"a\\n\\nb\\n");\n'+body;
  top=top.replace(/^(class |final class |abstract class )/gm,"static $1");
  return {...files,"Main.java":`import java.util.*;
public class Main {
  ${top}
  public static void main(String[] args) {
    try { ${body} }
    catch (Exception e) { throw new IllegalStateException(e); }
  }
}`};
}
const pending = Object.entries(entry);
const workers = await Promise.allSettled(Array.from({length:3},async ()=>{
  while (pending.length) {
    const [topic,[body,output]]=pending.shift();
    const result=await renderer.execute({id:"foundation-start",runtime:"java21",mode:"custom",edition:1,
      op:randomUUID(),source:{files:source(topic,body),input:""}},new AbortController().signal);
    assert.equal(result.status,"ran",topic+" "+JSON.stringify(result));
    assert.equal(result.stdout.trimEnd(),output,topic);
  }
}));
for(const result of workers) if(result.status==="rejected") throw result.reason;
console.log("Verified "+Object.keys(entry).length+" advanced lesson examples in isolated Java 21.");
