import assert from "node:assert/strict";
import { execFileSync,spawnSync } from "node:child_process";
import { mkdtempSync,writeFileSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { programs,faultyRetry } from "../src/api/learning/keyBuild.js";

const bin=(name:string)=>process.env.JAVA_HOME ? join(process.env.JAVA_HOME,"bin",name):name;
assert.match(execFileSync(bin("javac"),["-version"],{encoding:"utf8"}),/^javac 21[. ]/);
const behavior=`import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

class Main {
  record Slot(String site, int number) { public int hashCode(){ return 1; } }
  record Token(byte[] bytes) {}
  record Event(int time, int id) {}
  static void check(boolean condition) { if(!condition) throw new AssertionError(); }
  static int capacity(HashMap<?,?> m) throws Exception {
    var field=HashMap.class.getDeclaredField("table");
    field.setAccessible(true);
    return ((Object[])field.get(m)).length;
  }
  public static void main(String[] args) throws Exception {
    check(Runtime.version().feature()==21);
    HashMap<String,Integer> m=new HashMap<>();
    m.put(null,null);
    check(m.containsKey(null) && m.get("x")==null && m.size()==1);
    m.put("x",null);
    check(m.getOrDefault("x",8)==null && m.putIfAbsent("x",9)==null && m.get("x")==9);
    m.entrySet().removeIf(e->e.getKey()==null);
    check(m.size()==1);
    var slots=new HashMap<Slot,Integer>();
    slots.put(new Slot("A",7),null);
    slots.put(new Slot("B",7),6);
    check(slots.putIfAbsent(new Slot("A",7),4)==null && slots.size()==2);
    check(slots.merge(new Slot("A",7),2,Integer::sum)==6);
    check(!slots.remove(new Slot("B",7),8) && slots.size()==2);
    slots.computeIfPresent(new Slot("A",7),(k,v)->null);
    check(slots.size()==1 && slots.get(new Slot("B",7))==6);
    slots.replace(new Slot("B",7),9);
    check(slots.get(new Slot("B",7))==9);
    var dense=new HashMap<Integer,Integer>();
    for(int i=0;i<12;i++) dense.put(i,i);
    check(capacity(dense)==16);
    dense.put(65536,1); check(capacity(dense)==32);
    var expected=HashMap.<Integer,Integer>newHashMap(1000);
    expected.put(1,1); check(capacity(expected)==2048);
    var hot=new HashMap<Slot,Integer>(32);
    for(int i=1;i<=8;i++) hot.put(new Slot("s",i),i);
    check(capacity(hot)==32);
    hot.put(new Slot("s",9),9); check(capacity(hot)==64);
    hot.put(new Slot("s",10),10);
    check(hot.entrySet().iterator().next().getClass().getSimpleName().equals("TreeNode"));
    check(!new Token(new byte[]{1}).equals(new Token(new byte[]{1})));
    var stops=new ArrayList<>(List.of("A"));
    var snapshot=List.copyOf(stops); stops.add("B"); check(snapshot.size()==1);
    var order=new LinkedHashMap<String,Integer>(16,0.75f,true);
    order.put("first",1); order.put("last",2); order.get("first");
    check(order.firstEntry().getKey().equals("last"));
    var tree=new TreeMap<Event,String>(Comparator.comparingInt(Event::time).thenComparingInt(Event::id));
    tree.put(new Event(2,1),"a"); tree.put(new Event(2,2),"b");
    check(tree.size()==2 && tree.ceilingEntry(new Event(1,0)).getValue().equals("a"));
    var claims=new ConcurrentHashMap<String,Integer>();
    check(claims.putIfAbsent("a",1)==null && claims.putIfAbsent("a",2)==1);
    try { claims.put("null",null); throw new AssertionError(); } catch(NullPointerException ok) {}
    System.out.println("All checks passed");
  }
}`;

// Only repository-authored fixtures can enter this verifier. No submission or file input.
const cwd=mkdtempSync(join(tmpdir(),"key-fixtures-"));
try {
  for(const source of [faultyRetry,programs.build.solution,programs.solo.solution,behavior]){
    writeFileSync(join(cwd,"Main.java"),source);
    const args=source===behavior?["--add-opens","java.base/java.util=ALL-UNNAMED"]:[];
    const run=spawnSync(bin("java"),[...args,"Main.java"],{cwd,encoding:"utf8",timeout:15000});
    if(source===faultyRetry) {
      assert.notEqual(run.status,0);
      assert.match(run.stderr,/AssertionError: lost first receipt/);
    } else {
      assert.equal(run.status,0,run.stderr);
      assert.equal(run.stdout.trim(),"All checks passed");
    }
  }
  console.log("Java 21 verified the retry defect, both reference builds, Map behavior and OpenJDK bucket transitions.");
} finally {rmSync(cwd,{recursive:true,force:true});}
