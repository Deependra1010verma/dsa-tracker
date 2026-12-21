import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { designPilots, followUps, delayedDesign } from "../dist/api/execution/contract.js";
import { spec } from "../dist/api/execution/java.js";
const alternative = {
  "desk-responsibilities": `package project;
import java.util.*;
public class Solution {
 private final Map<Integer,int[]> ledger=new TreeMap<>();
 public synchronized int borrow(int c,int m,int d){
  if(c<1||m<1||d<0||d>365||ledger.containsKey(c))return -1;
  int count=0;for(var loan:ledger.values())if(loan[0]==m)count++;
  if(count==2)return -1;
  ledger.put(c,new int[]{m,d+14,0});return d+14;
 }
 public synchronized boolean giveBack(int c,int m){
  if(!ledger.containsKey(c)||ledger.get(c)[0]!=m)return false;
  ledger.remove(c);return true;
 }
 public synchronized int extend(int c,int m,int d){
  int[] v=ledger.get(c);
  if(v==null||v[0]!=m||d<v[1]-14||d>v[1]||v[2]!=0)return -1;
  v[2]++;return v[1]+=7;
 }
}`,
  "desk-kit": `package project;
import java.util.*;
public class Solution {
 Map<String,Integer> ledger=new TreeMap<>();
 Set<String> returned=new HashSet<>();
 public synchronized int reserve(String d,String k,int n){
 if(n<1||n>10||!k.matches("[A-Z0-9]{1,16}"))return 400;
 if(ledger.containsKey(d+k))return ledger.get(d+k)==n?200:409;
 if(sensors()<n)return 409;
 ledger.put(d+k,n);return 201;
 }
 public synchronized String status(String d,String k){return !ledger.containsKey(d+k)?"404":returned.contains(d+k)?"CANCELLED":"HELD";}
 public synchronized int sensors(){int n=2;for(var k:ledger.keySet())if(!returned.contains(k))n-=ledger.get(k);return n;}
 public synchronized int cables(){return 2+2*sensors();}
 public synchronized int cancel(String d,String k){if(!ledger.containsKey(d+k))return 404;returned.add(d+k);return 200;}
}`,
};
const recall = {
  "review-library": `import java.util.*;
class Main {
 static String process(String input){
  var queue=new ArrayDeque<String>();
  var trace=new ArrayList<String>();
  for(String event:input.split(" ")){
   var name=event.substring(1);
   if(event.charAt(0)=='-')queue.remove(name);
   else if(!queue.contains(name))queue.addLast(name);
   trace.add(queue.isEmpty()?"-":queue.peek());
  }
  return String.join(" ", trace);
 }
}`,
  "review-stock": `import java.util.*;
class Main {
 static String process(String input){
  Map<String,Set<Long>> ledger=new TreeMap<>();
  var trace=new ArrayList<String>();
  for(String event:input.split(" ")){
   String[] pair=event.split(":");
   ledger.computeIfAbsent(pair[0],k->new HashSet<>()).add(Long.valueOf(pair[1]));
   long sum=0;
   for(var amounts:ledger.values())if(amounts.size()==1)sum+=amounts.iterator().next();
   trace.add(String.valueOf(sum));
  }
  return String.join(" ", trace);
 }
}`,
};
export async function verifyDesign({ p, api, post, wait, endpoint, base }) {
  const run = async (id, expected, files) => {
    const source = { files, input: spec(id).sample[0] };
    const saved = await post(p, id, { action: "save", expected, source, op: randomUUID() });
    assert.equal(saved.status(), 200, id + " " + (await saved.text()));
    const op = randomUUID();
    const start = await post(p, id, {
      action: "start",
      expected: (await saved.json()).version,
      source,
      mode: "submit",
      op,
      assisted: false,
    });
    assert.equal(start.status(), 202, id + " " + (await start.text()));
    return wait(p, id, op);
  };
  let errors = 0;
  for (const [id] of [...designPilots, ...followUps, ...delayedDesign]) {
    try {
      const change = id.startsWith("change-"),
        key = change ? id.slice(7) : id;
      if (process.argv.includes("--delayed-only") && !alternative[key] && !recall[id]) continue;
      if (id.startsWith("desk-"))
        assert.equal((await p.request.get(endpoint + "change-" + id)).status(), 403);
      if (id.startsWith("review-")) {
        assert.equal((await p.request.get(endpoint + id)).status(), 403);
        const { draftScope } = await import("../dist/api/auth.js");
        const { books, pack, sign } = await import("../dist/api/execution/records.js");
        const { loadHub, commitHub } = await import("../dist/api/learning/hubStore.js");
        const hub = await loadHub(false),
          rows = books(hub.code);
        for (const stage of ["", "change-"]) {
          const row = rows.find(
            (x) =>
              x.id === stage + (id === "review-library" ? "desk-responsibilities" : "desk-kit"),
          );
          const a = row.history.find((a) => a.result.status === "accepted" && !a.assisted);
          assert.ok(a);
          a.at = new Date(Date.now() - (stage ? 8 : 9) * 86400000).toISOString();
          a.signature = sign(draftScope, row.id, a);
        }
        assert.ok(
          await commitHub(false, hub.version, {
            ...hub,
            version: randomUUID(),
            code: rows.map(pack),
          }),
        );
      }
      const v = await api(p, id);
      assert.ok(v.ready && !v.reference && !v.checks);
      if (change) assert.deepEqual(v.source.files, (await api(p, key)).history[0].source.files);
      const bad = await run(id, null, v.starter.files);
      assert.ok(
        ["runtime", "wrong"].includes(bad.history[0].result.status),
        id + " starter " + JSON.stringify(bad.history[0].result),
      );
      const files = { ...spec(id).reference };
      if (recall[id]) files["Main.java"] = recall[id];
      if (alternative[key]) files["project/Solution.java"] = alternative[key];
      const good = await run(id, bad.version, files);
      assert.equal(
        good.history[0].result.status,
        "accepted",
        JSON.stringify(good.history[0].result),
      );
      if (recall[id]) {
        const { draftScope } = await import("../dist/api/auth.js");
        const { signals } = await import("../dist/api/execution/records.js");
        const { loadHub } = await import("../dist/api/learning/hubStore.js");
        assert.ok(
          signals((await loadHub(false)).code, draftScope).find((row) => row.id === id)
            .designRetained,
        );
      }
      if (alternative[key]) {
        assert.equal(good.history[0].assisted, false);
        if (change) {
          const alt = await run(id, good.version, spec(id).reference);
          assert.equal(alt.history[0].result.status, "accepted");
        }
      }
      console.log(id, "rejected then accepted", good.history[0].result.ms);
    } catch (e) {
      errors++;
      console.log("FAILED", id, e.message.slice(0, 250));
    }
  }
  const backup = await p.request.get(base + "api/backup");
  assert.equal(backup.status(), 200);
  assert.equal(
    (
      await p.request.post(base + "api/backup/preview", { data: { backup: await backup.json() } })
    ).status(),
    200,
  );
  assert.equal(errors, 0);
}
