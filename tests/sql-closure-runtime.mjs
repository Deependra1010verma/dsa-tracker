import assert from "node:assert/strict";
import { lessons } from "../dist/api/postgres/cases.js";
import { execute } from "../dist/api/postgres/engine.js";
import { execute as jdbc } from "../dist/api/persistence/engine.js";
import { programs } from "../dist/api/persistence/cases.js";

const checks = [
  ["churn", "select cohort,count(*),sum(case when ended>=cohort and ended<cohort+30 then 1 else 0 end) from plans group by cohort order by 1", "select cohort,count(*),count(*) filter(where ended<cohort+30) from plans group by cohort order by 1"],
  ["latest", "select actor,err from (select actor,data->>'error' err,row_number() over(partition by actor order by at desc,id desc) n from logs where jsonb_typeof(data->'error')='string') r where n=1 order by 1", "select distinct on(actor) actor,data->>'error' from logs where data->>'error' is not null order by actor,at desc,id desc"],
  ["pg17-first-select-1@1", "select supplies.sku, supplies.aisle from supplies order by 1", "select min(sku),aisle from supplies group by aisle order by 1"],
  ["pg17-first-filter-1@1", "select sku,qty from supplies where coalesce(qty,-1)<3 order by qty,sku fetch first 3 rows only", "select sku,qty from supplies where qty<3 order by qty,sku limit 3"],
  ["pg17-first-write-1@1", "delete from supplies where sku='D'; update supplies set qty=6 where sku='A'; insert into supplies values ('N','east',5); select sku,qty from supplies order by 1", "insert into supplies values('N','east',5); update supplies set qty=6 where qty=2 and sku='A'; delete from supplies where qty=8;select sku,qty from supplies order by sku"],
  ["pg17-first-join-1@1", "select branches.id,shipments.id from shipments right join branches on branch=branches.id order by 1,2", "select b.id,s.id from branches b join shipments s on s.branch=b.id order by 1,2"],
  ["pg17-joins-1@1", "select id,(select count(*) from orders where buyer=customers.id and cents>=80) from customers order by id", "select c.id,count(distinct (o.day,o.cents)) filter(where o.id is not null) from customers c left join orders o on o.buyer=c.id and o.cents>=80 group by c.id order by 1"],
  ["inspection", "select id,received from parcels where received between date '2026-02-02' and date '2026-02-03' and weighed is not distinct from null order by 2 desc,1 desc", "select id,received from parcels where weighed is null order by received desc,id desc"],
  ["inspection-return", "select stamp,sensor from readings where stamp in (1,2) and (value<0 or value is null) order by 1 desc,2 fetch first 2 rows only", "select stamp,sensor from readings where stamp between 1 and 2 and value<0 or value is null order by 1 desc,2 limit 2"],
  ["delivery-match", "select p.id,d.id from parcels p left join (select * from deliveries where delivered) d on d.parcel=p.id order by 1,2", "select p.id,min(d.id) from parcels p left join deliveries d on d.parcel=p.id and delivered group by 1 order by 1"],
  ["delivery-match-return", "select d.id,v.id from (select * from visits where day=date '2026-03-02') v right join desks d on v.desk=d.id order by 1,2", "select d.id,v.id from desks d left join visits v on v.desk=d.id where v.day=date '2026-03-02' or v.id is null order by 1,2"],
];
if (process.argv.includes("--sessions")) {
  const result=await execute({id:"pg17-locks-1@1",source:"",mode:"sessions"},process.env.CAREER_PG_IMAGE,AbortSignal.timeout(20000));
  assert.equal(result.status,"ran",JSON.stringify(result));
  assert.match(result.steps.join("\n"),/rollback to hold.+[\s\S]*B waiting[\s\S]*SQLSTATE 40P01/);
  console.log("Observed savepoint rollback, snapshot changes, lock waits and a PostgreSQL deadlock victim.");
} else if (process.argv.includes("--jdbc")) {
  const id = "orm-jdbc";
  const spec = programs.get(id);
  const reference = spec.reference;
  const alt = {...reference, "Main.java":reference["Main.java"].replace("select cents from receipts where tenant=? and ref=?","select cents from receipts where ref=? and tenant=?").replace("lookup.setInt(1,tenant);lookup.setString(2,ref);","lookup.setString(1,ref);lookup.setInt(2,tenant);")};
  const defective = {...reference, "Main.java":reference["Main.java"].replace('if(amount<0){c.rollback();','if(amount<0){c.commit();')};
  for (const [files, status] of [[reference,"accepted"],[alt,"accepted"],[defective,"wrong"]]) {
    const result=await jdbc({id,runtime:"hibernate",mode:"submit",source:{files,input:spec.sample[0]}},AbortSignal.timeout(90000));
    assert.equal(result.status,status,JSON.stringify(result));
  }
  console.log("JDBC verified reference, reordered bindings and incorrect commit on rejection.");
} else {
  const image=process.env.CAREER_PG_IMAGE;
  for(const [id, alternative, defect] of checks.filter(([id])=>!process.argv[2] || process.argv.slice(2).includes(id))) {
    for (const [source, correct] of [[lessons.get(id).sql,true],[alternative,true],[defect,false]]) {
      const result=await execute({id,source,mode:"submit"},image,AbortSignal.timeout(45000));
      if(correct) assert.equal(result.status,"passed",JSON.stringify({id,...result}));
      else assert.ok(["wrong","sample"].includes(result.status),JSON.stringify({id,...result}));
    }
    console.log("PostgreSQL 17 verified",id);
  }
}
