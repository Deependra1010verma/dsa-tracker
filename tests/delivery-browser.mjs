import assert from "node:assert/strict";
import { controller } from "../dist/api/browser/service.js";
import { ledgerController } from "../dist/api/browser/ledger.js";
import { entry, repo, imports } from "../dist/api/boot/project.js";
export async function journey({
  view,
  execute,
  programs,
  p,
  endpoint,
  base,
  age,
}) {
  for (const id of [
    "ui-receipts",
    "ui-reserve",
    "ui-return",
    "ui-ledger",
    "ui-uncertain",
  ]) {
    const before = await view(id);
    const api =
      id === "ui-ledger"
        ? imports + ledgerController
        : id === "ui-return"
          ? controller(1, 0).trimEnd().slice(0, -1) +
            `
@GetMapping("/api/summary") ResponseEntity<?> summary(@RequestHeader(value="Authorization",defaultValue="") String token){
 if(!token.equals("Bearer practice-team-a"))return ResponseEntity.status(401).build();
 return ResponseEntity.ok(db.queryForMap("select amount as available, (select substring(kind from 6)::integer from events where id='R1') as credited, (select count(*) from events) as receipts from entries where id='A'"));
}
}`
          : controller(-1, id === "ui-reserve" ? 5 : 0) +
            (id === "ui-uncertain"
              ? ledgerController.replace("class Api", "class OldReceipts")
              : "");
    const migration =
      imports +
      `
 @Component class Migration implements org.springframework.beans.factory.InitializingBean {
 @Autowired JdbcTemplate db;
 public void afterPropertiesSet(){
 db.execute("create table delivery.reconciliation(id varchar(64) primary key)");
 db.execute("insert into delivery.reconciliation select id from entries");
 }
 }`;
    const source = {
      ...before.source,
      files: {
        ...programs.get(id).reference,
        "Api.java": api,
        "Entry.java": entry,
        "Entries.java": repo(),
        "Migration.java": migration,
        "Runbook.md": "Reconcile the committed event before retry.",
      },
    };
    if (id === "ui-receipts") {
      const bad = await execute(id, {
        ...source,
        files: { ...source.files, "Api.java": controller(1, 0) },
      });
      console.log("defective", bad.status, bad.group);
      assert.equal(bad.status, "wrong");
    }
    if (id === "ui-reserve")
      assert.equal(before.source.files["Migration.java"], migration);
    if (id === "ui-return") {
      assert.match(before.brief, /credit summary/);
      assert.equal(before.source.files["Migration.java"], migration);
    }
    const result = await execute(id, source);
    console.log(
      id,
      result.status,
      result.group,
      result.time,
      result.trace?.slice(-210),
      result.stderr?.slice(-220),
    );
    assert.equal(result.status, "accepted");
    assert.match(result.trace, /Connected project/);
    if (id === "ui-reserve") {
      assert.match(result.trace, /stock unchanged/);
      assert.equal((await p.request.get(endpoint + "ui-return")).status(), 403);
      await age(["ui-reserve"]);
      assert.ok((await view("ui-return")).ready);
    }
    const account = await (await p.request.get(base + "api/career")).json();
    assert.equal(
      account.field.find(
        (x) =>
          x.id ===
          (id === "ui-return" || id === "ui-receipts" || id === "ui-reserve"
            ? "inventory"
            : "receipts"),
      ).stack[
        id === "ui-return"
          ? 2
          : id === "ui-reserve" || id === "ui-uncertain"
            ? 1
            : 0
      ].verified,
      true,
    );
  }
}
