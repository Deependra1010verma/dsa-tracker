import {sqlCases} from "../learning/sql.js";
import {schemas,problems} from "./sqlFeedback.js";

// Private fixtures. Each submission and reference variant runs in its own disposable database.
// Never send reference text to the runner as part of a learner submission.
type Variant=[edge:string,mutation:string,expected:string[]];
const variants:Record<string,Variant>={
  "first-select-1":["Repeated aisle and earlier SKU","INSERT INTO supplies VALUES('0','west',NULL)",["0,west","A,east","B,east","C,west","D,east","E,west"]],
  "first-filter-1":["Unknown and exclusive threshold","UPDATE supplies SET qty=9 WHERE sku IN ('A','C'); INSERT INTO supplies VALUES('F','west',3)",["E,0","B,NULL"]],
  "first-write-1":["Other rows have the same initial quantity","INSERT INTO supplies VALUES('K','west',8),('L','west',2)",["A,6","B,NULL","C,2","E,0","K,8","L,2","N,5"]],
  "first-join-1":["Same shipment counts on different branches","DELETE FROM shipments WHERE id IN (10,11); INSERT INTO shipments VALUES(14,2)",["1,NULL","2,12","2,14","3,NULL"]],
  "relational-1":["Two employees named Ada","INSERT INTO staff VALUES(6,'Ada',2,'B',10)",["Ada,NULL","Bo,Ada","Cy,Ada","Di,Bo","Eli,NULL","Ada,Bo"]],
  "constraints-1":["Target already has tenant 3","INSERT INTO payments VALUES(3,'A',50)",["1,A,100","2,A,60","3,A,50"]],
  "filtering-1":["Exclusive date boundary","DELETE FROM orders WHERE day BETWEEN '2026-01-02' AND '2026-01-03'",[]],
  "joins-1":["No qualifying orders","UPDATE orders SET cents=1",["1,0","2,0","3,0","4,0"]],
  "aggregation-1":["Only one known amount","UPDATE orders SET cents=NULL WHERE id<>10",[]],
  "subqueries-1":["All customers matched","INSERT INTO orders VALUES(16,3,'2026-01-01',1),(17,4,'2026-01-01',1)",[]],
  "cte-1":["Circular reporting path","UPDATE staff SET lead=4 WHERE id=1",["1,0","2,1","3,1","4,2"]],
  "windows-1":["Three distinct A salaries","UPDATE staff SET pay=60 WHERE id=3",["A,1,1","A,2,2","B,4,1","B,5,2"]],
  "normalization-1":["Entire team removed","DELETE FROM staff WHERE team='B'",["A,3"]],
  "transactions-1":["Undo against non-unit stock","UPDATE stock SET qty=3 WHERE sku='A'",["A,3","B,4","C,0"]],
  "conditional-update-1":["Seat was already booked","UPDATE booking SET owner_id=6 WHERE seat=1",["1,6","2,7"]],
  "isolation-1":["Both versions obsolete","UPDATE stock SET version=2 WHERE sku='A'",["1,2"]],
  "locks-1":["Both quantities exactly one","UPDATE stock SET qty=1 WHERE sku='B'",["A,0","B,0"]],
  "mvcc-1":["Start with zero","UPDATE stock SET qty=0 WHERE sku='B'",["1"]],
  "wal-1":["Same external ref for another tenant","INSERT INTO payments VALUES(2,'Z',10)",["1,Z,pending"]],
  "pages-1":["No matches","TRUNCATE catalog",["0"]],
  "b-tree-1":["Nonunique names","UPDATE catalog SET name='item-420' WHERE id=1",["1","420"]],
  "index-range-1":["End excluded","DELETE FROM catalog WHERE price=10",[]],
  "composite-index-1":["New first active item","UPDATE catalog SET active=true WHERE id=12",["2,item-2","12,item-12"]],
  "query-plan-1":["All candidates inactive","UPDATE catalog SET active=false WHERE region=2",["0"]],
  "index-cost-1":["Empty review set","DELETE FROM catalog WHERE price>=999",["0,NULL"]],
  "pagination-1":["Cursor row deleted","DELETE FROM events WHERE id=3",["2","1"]],
  "backup-1":["Already recovered key","INSERT INTO payments VALUES(1,'B',20)",[]],
  "replication-1":["No recent events","DELETE FROM events WHERE id>2",["1,replica","2,replica"]],
  "db-interview-1":["Previously imported B","INSERT INTO payments VALUES(1,'B',20)",["1,REPLAY","2,INVALID","3,REPLAY","4,REPLAY","5,CONFLICT","6,INVALID"]],
  "windows-2":["Missing amount","UPDATE orders SET cents=NULL WHERE id=12",["10,100","11,200","12,200","13,220"]],
  "windows-3":["Fill the gap","INSERT INTO orders VALUES(16,1,'2026-01-03',10)",["2026-01-01,2026-01-04,4"]],
  "windows-4":["Revenue on intervening day","INSERT INTO orders VALUES(16,1,'2026-01-03',10)",["2026-01-01,100","2026-01-02,240","2026-01-03,150","2026-01-04,30"]],
  "aggregation-2":["Two same-cohort buyers","INSERT INTO orders VALUES(16,3,'2026-01-01',10)",["2026-01-01,2,1","2026-01-02,1,0"]],
  "constraints-2":["Different amount survives","INSERT INTO staging VALUES(7,1,'B',30)",["1","2","3","5","6","7"]],
  "normalization-2":["Backfill empty table","DELETE FROM stock",["D,NULL"]],
  "pages-2":["Partition boundary","DELETE FROM events WHERE id<>4",["late,1"]],
  "transactions-2":["Other SKU untouched","UPDATE stock SET qty=3 WHERE sku='B'",["B,3,2"]],
  "db-interview-2":["Everything reconciled","UPDATE payments SET cents=70 WHERE tenant=2; INSERT INTO payments VALUES(1,'B',20)",[]]
};
export function sqlFixture(id:string) {
  const meta=sqlCases.find(c=>c.id===id);
  if(!meta) throw Error("Unknown PostgreSQL edition");
  const [edge,mutation,expected]=variants[id.slice(5,-2)];
  const setup=schemas[meta.seed];
  return {id,dialect:"PostgreSQL 17",isolation:"fresh-database",comparison:"ordered rows",encoding:"comma-separated fixture fields, literal NULL for missing values",
    tests:[{name:"Published seed",setup,expected:problems[id].expected},{name:edge,setup:setup+"\n"+mutation+";",expected}]};
}
