import assert from "node:assert/strict";
import { programs } from "../dist/api/boot/cases.js";
import { execute } from "../dist/api/boot/engine.js";

const ids = process.argv.slice(2);
const cases = [
  "web-validation", "web-errors", "web-service", "web-transactions", "bug-transactions",
  "web-propagation", "web-repositories", "web-pagination", "bug-fanout",
  "web-receipt-batch", "web-receipt-correction",
];
for (const id of ids.length ? ids : cases) {
  const spec = programs.get(id);
  assert.ok(spec,id);
  const run = async (files) => execute(
    { id, source:{...spec.starter,files}, runtime:"spring", mode:"submit" },
    AbortSignal.timeout(85000),
  );
  const reference = await run(spec.reference);
  assert.equal(reference.status,"accepted",JSON.stringify({id,...reference}));
  const source = spec.reference["api/Api.java"];
  const check = async (body, accepted, group) => {
    assert.notEqual(body,source);
    const result = await run({...spec.reference,"api/Api.java":body});
    if(accepted) assert.equal(result.status,"accepted",JSON.stringify({id,...result}));
    else {
      assert.ok(["wrong","runtime"].includes(result.status),JSON.stringify({id,...result}));
      if(group)assert.equal(result.group,group,JSON.stringify({id,...result}));
    }
  };
  if (id === "web-transactions") {
    await check(source.replace("if(n>10)throw new IllegalStateException();","").replace(
      '@Transactional public void debit(String id,int n,String owner){',
      '@Transactional public void debit(String id,int n,String owner){if(n>10)throw new IllegalStateException();',
    ),false,"Expected application writes");
    await check(source.replace(
      'if(db.update("update entries set amount=amount-? where id=? and owner=?",n,id,owner)!=1)',
      'if(db.update("update entries set amount=amount-? where owner=? and id=?",n,owner,id)!=1)',
    ),true);
    await check(source.replace('and owner=?",n,id,owner','",n,id'),false,"Protected API or database behavior");
  } else if (id === "bug-transactions") {
    const original = await run(spec.starter.files);
    assert.equal(original.status,"wrong",JSON.stringify({id,...original}));
  } else if (id.startsWith("web-receipt-")) {
    await check(source.replace("@Transactional public void apply","public void apply"),false,"Committed rows");
    if(id==="web-receipt-correction") {
      await check(source.replace("and active and amount>=?", "and active and ?>0"),false,"HTTP status");
    }
    const programmatic=source.replace(
      "final JdbcTemplate db;ReceiptChanges(JdbcTemplate db){this.db=db;}",
      "final JdbcTemplate db; final org.springframework.transaction.support.TransactionTemplate template; ReceiptChanges(JdbcTemplate db,org.springframework.transaction.support.TransactionTemplate template){this.db=db;this.template=template;}",
    ).replace("@Transactional public void apply(String owner,List<String> ids,int amount) {",
      "public void apply(String owner,List<String> ids,int amount) { template.executeWithoutResult(tx->{",
    ).replace("\n }\n}\nrecord ReceiptInput","\n }); }\n}\nrecord ReceiptInput");
    await check(programmatic,true);
  } else if (["web-kafka","web-poison","web-redelivery","web-refund"].includes(id)) {
    await check(source.replace("c.commitSync();",""),false,"Consumer offset");
    await check(source.replace("c.commitSync();","c.commitSync(java.time.Duration.ofSeconds(2));"),true);
  } else if (id === "bug-fanout") {
    const result=await run(spec.starter.files);
    assert.equal(result.group,"Read budget",JSON.stringify(result));
  }
  console.log("Verified Spring",id);
}
