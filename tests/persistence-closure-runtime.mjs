import assert from "node:assert/strict";
import { programs } from "../dist/api/persistence/cases.js";
import { execute } from "../dist/api/persistence/engine.js";
import { execute as sql } from "../dist/api/postgres/engine.js";

async function judge(id, source) {
  return execute({id,source,runtime:"hibernate",mode:"submit"},AbortSignal.timeout(90000));
}
if (process.argv.includes("--plans")) {
  for (const [id, pattern] of [
    ["pg17-b-tree-1@1",/Index Scan using catalog_name_order/],
    ["pg17-query-plan-1@1",/Bitmap Index Scan on active_regions|Index (Only )?Scan using active_regions/],
  ]) {
    const result=await sql({id,source:"",mode:"compare"},process.env.CAREER_PG_IMAGE,AbortSignal.timeout(20000));
    assert.equal(result.status,"ran",JSON.stringify(result));
    assert.match(result.plan,/Before[\s\S]*Seq Scan[\s\S]*After/);
    assert.match(result.plan,pattern);
    console.log("Observed sequential scan and index access",id);
  }
} else if (process.argv.includes("--alternatives")) {
  for(const [id, tweak, bug] of [
    ["orm-jdbc",s=>s.replace("where tenant=? and ref=?","where ref=? and tenant=?").replace("lookup.setInt(1,tenant);lookup.setString(2,ref);","lookup.setString(1,ref);lookup.setInt(2,tenant);"),s=>s.replace("try(var c=pool.getConnection()){","{var c=pool.getConnection();")],
    ["orm-jdbc-batch",s=>s.replace("insert.setInt(1,tenant);insert.setString(2,ref);insert.setString(3,state);","insert.setString(3,state);insert.setString(2,ref);insert.setInt(1,tenant);"),s=>s.replace("c.setAutoCommit(false);","c.setAutoCommit(true);").replace('int count=append(c,tenant,ref,new String[]{"review",amount>0?"queued":null});','if(amount<=0){append(c,tenant,ref,new String[]{"review"});return "FAILED";}int count=append(c,tenant,ref,new String[]{"review","queued"});').replace('c.commit();return "OK:"','return "OK:"')],
    ["orm-jdbc-retry",s=>s.replace("if(amount>0) append(retry,tenant,ref,new String[]{\"retry\"});","if(amount>0){retry.setAutoCommit(false);append(retry,tenant,ref,new String[]{\"retry\"});retry.commit();}"),s=>s.replace('if(amount>0) append(retry','if(amount>=0) append(retry')],
    ["orm-cascade",s=>s.replace("var first=r.jobs.removeFirst();","var first=r.jobs.getFirst();r.jobs.remove(first);"),s=>s.replace("var first=r.jobs.removeFirst();first.receipt=null;", "var first=s.find(Dispatch.class,1L);first.receipt.jobs.remove(first);first.receipt=null;")],
    ["orm-associations",s=>s.replace("r.queue(job);","job.receipt=r; r.jobs.add(job);"),s=>s.replace("r.queue(job);","r.jobs.add(job);")],
    ["orm-n-plus-one",s=>s.replace("select r from Receipt r left join fetch r.jobs where r.id.tenant=:t order by r.id.ref","select r.id.ref,count(j) from Receipt r left join r.jobs j where r.id.tenant=:t group by r.id.ref order by r.id.ref").replace("Receipt.class","Object[].class").replace('r.id.ref+":"+r.jobs.size()','r[0]+":"+r[1]'),s=>s.replace("left join fetch","join fetch")],
    ["orm-transactions",s=>s.replace("row.cents+=20;s.flush();","row.cents=Math.addExact(row.cents,20);s.flush();"),s=>s.replace("int during=f.fromTransaction(other->other.find(Receipt.class,key).cents);","int during=amount;").replace("int after=f.fromTransaction(other->other.find(Receipt.class,key).cents);","int after=amount;")],
  ].filter(([id])=>!process.argv[3] || process.argv.slice(3).includes(id))) {
    const spec=programs.get(id);
    for(const [mutate,status] of [[tweak,"accepted"],[bug,"wrong"]]){
      const source={...spec.starter,files:{...spec.reference,"Main.java":mutate(spec.reference["Main.java"])}};
      assert.notEqual(source.files["Main.java"],spec.reference["Main.java"]);
      const result=await judge(id,source);
      if(status==="wrong") assert.ok(["wrong","runtime"].includes(result.status),JSON.stringify({id,...result}));
      else assert.equal(result.status,status,JSON.stringify({id,...result}));
    }
    console.log("Alternative accepted and defective implementation rejected",id);
  }
} else {
  const select=process.argv.slice(2);
  for(const [id,spec] of programs) {
    if(select.length&&!select.includes(id))continue;
    const valid=await judge(id,{...spec.starter,files:spec.reference});
    assert.equal(valid.status,"accepted",JSON.stringify({id,...valid}));
    if(id.startsWith("fix-")){
      const bug=await judge(id,spec.starter);
      assert.ok(["wrong","runtime","compile"].includes(bug.status),JSON.stringify({id,...bug}));
    }
    console.log("Verified",id);
  }
}
