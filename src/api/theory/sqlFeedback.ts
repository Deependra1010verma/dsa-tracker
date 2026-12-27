import {deliveryFeedback} from "./deliveryFeedback.js";
import {comparisons} from "../career/architectureCases.js";
import {architectureFor,workload} from "../learning/architecture.js";
import {patternExample} from "./patternFeedback.js";
import {systemsFeedback} from "./systemsFeedback.js";
import {springTeaching} from "../learning/springTeaching.js";
import {springPractice,excerpts} from "./springPractice.js";
import {ormExamples} from "./ormFeedback.js";
import {sqlTeaching} from "../learning/sqlTeaching.js";
import {writtenCases,type SqlCard} from "../learning/sql.js";
import type {Hub} from "../learning/hub.js";
export const schemas:Record<string,string>={
  supplies: "CREATE TABLE supplies(sku text PRIMARY KEY, aisle text NOT NULL, qty int CHECK(qty>=0));\nINSERT INTO supplies VALUES ('A','east',2),('B','east',NULL),('C','west',2),('D','east',8),('E','west',0);",
  branches: "CREATE TABLE branches(id int PRIMARY KEY); CREATE TABLE shipments(id int PRIMARY KEY, branch int REFERENCES branches);\nINSERT INTO branches VALUES(1),(2),(3); INSERT INTO shipments VALUES(10,1),(11,1),(12,2),(13,NULL);",
  "team": "CREATE TABLE staff(id int PRIMARY KEY, name text NOT NULL, lead int REFERENCES staff, team text, pay int NOT NULL);\nINSERT INTO staff VALUES\n (1,'Ada',NULL,'A',90),(2,'Bo',1,'A',70),(3,'Cy',1,'A',70),\n (4,'Di',2,'B',60),(5,'Eli',NULL,'B',40);",
  "shop": "CREATE TABLE customers(id int PRIMARY KEY, email text UNIQUE);\nCREATE TABLE orders(id int PRIMARY KEY, buyer int REFERENCES customers, day date NOT NULL, cents int CHECK(cents>0));\nINSERT INTO customers VALUES (1,'A@X'),(2,'b@x'),(3,NULL),(4,NULL);\nINSERT INTO orders VALUES\n (10,1,'2026-01-01',100),(11,1,'2026-01-02',100),\n (12,1,'2026-01-02',40),(13,1,'2026-01-04',20),\n (14,2,'2026-01-02',80),(15,NULL,'2026-01-03',NULL);",
  "stock": "CREATE TABLE stock(sku text PRIMARY KEY, qty int NOT NULL CHECK(qty>=0), version int NOT NULL DEFAULT 0);\nINSERT INTO stock(sku,qty) VALUES ('A',1),('B',4),('C',0);",
  "pay": "CREATE TABLE payments(tenant int, ref text, cents int NOT NULL CHECK(cents>0), PRIMARY KEY(tenant,ref));\nINSERT INTO payments VALUES(1,'A',100),(2,'A',60);\nCREATE TABLE staging(line int PRIMARY KEY, tenant int NOT NULL, ref text NOT NULL, cents int);\nINSERT INTO staging VALUES(1,1,'A',100),(2,1,'B',0),(3,1,'B',20),(4,1,'B',20),(5,2,'A',70),(6,2,'C',NULL);",
  "search": "CREATE TABLE catalog(id int PRIMARY KEY, region int NOT NULL, price int NOT NULL, active boolean NOT NULL, name text NOT NULL);\nINSERT INTO catalog SELECT i,i%10,i/10,i%3<>0,'item-'||i FROM generate_series(1,10000) AS s(i);\nANALYZE catalog;",
  "book": "CREATE TABLE booking(seat int PRIMARY KEY, owner_id int);\nINSERT INTO booking VALUES(1,NULL),(2,7);",
  "feed": "CREATE TABLE events(id int PRIMARY KEY, happened date NOT NULL);\nINSERT INTO events VALUES(1,'2026-01-01'),(2,'2026-01-02'),(3,'2026-01-02'),(4,'2026-01-03');"
};
export const problems:Record<string,{request:string;sql:string;expected:string[]}>= {
  "pg17-first-select-1@1": {
    request: "Return the SKU and aisle of every supply row, in that column order. Sort by SKU ascending. Keep every row even when several share an aisle.",
    sql: "SELECT sku, aisle FROM supplies ORDER BY sku",
    expected: ["A,east","B,east","C,west","D,east","E,west"]
  },
  "pg17-first-filter-1@1": {
    request: "A supply needs inspection if its quantity is below 3 or unknown. Return SKU and quantity for up to three supplies, with known quantities first in ascending order, then missing quantities. Break ties by SKU ascending.",
    sql: "SELECT sku, qty FROM supplies WHERE qty < 3 OR qty IS NULL ORDER BY qty ASC NULLS LAST, sku LIMIT 3",
    expected: ["E,0","A,2","C,2"]
  },
  "pg17-first-write-1@1": {
    request: "Add SKU N in aisle east with quantity 5, set only SKU A to quantity 6, and delete only SKU D. In each dataset A and D exist and N is new. Return all remaining SKUs and quantities ordered by SKU.",
    sql: "INSERT INTO supplies(sku,aisle,qty) VALUES ('N','east',5); UPDATE supplies SET qty=6 WHERE sku='A'; DELETE FROM supplies WHERE sku='D'; SELECT sku,qty FROM supplies ORDER BY sku",
    expected: ["A,6","B,NULL","C,2","E,0","N,5"]
  },
  "pg17-first-join-1@1": {
    request: "Return branch ID and shipment ID for all branches. A branch with multiple shipments contributes one row per shipment. A branch with no shipment contributes one row with a NULL shipment ID. Ignore unassigned shipments. Sort by branch ID and then shipment ID.",
    sql: "SELECT b.id,s.id FROM branches b LEFT JOIN shipments s ON s.branch=b.id ORDER BY b.id,s.id",
    expected: ["1,10","1,11","2,12","3,NULL"]
  },
  "pg17-relational-1@1": {
    "request": "List employee name and direct lead name in employee ID order. Include roots.",
    "sql": "SELECT s.name,l.name\nFROM staff s\nLEFT JOIN staff l ON l.id=s.lead\nORDER BY s.id",
    "expected": [
      "Ada,NULL",
      "Bo,Ada",
      "Cy,Ada",
      "Di,Bo",
      "Eli,NULL"
    ]
  },
  "pg17-constraints-1@1": {
    "request": "Claim (1,A,999) and (3,A,20) atomically without changing existing amounts. Return tenant, ref and amount for A ordered by tenant.",
    "sql": "INSERT INTO payments\nVALUES(1,'A',999),(3,'A',20)\nON CONFLICT(tenant,ref) DO NOTHING;\nSELECT *\nFROM payments\nWHERE ref='A'\nORDER BY tenant",
    "expected": [
      "1,A,100",
      "2,A,60",
      "3,A,20"
    ]
  },
  "pg17-filtering-1@1": {
    "request": "Return order ID, lower-case email or guest and small for amounts under 80, large for 80 or more, unknown for NULL. Use Jan 2 through Jan 3 inclusive, ordered by day and ID.",
    "sql": "SELECT o.id,coalesce(lower(c.email),'guest'),CASE WHEN cents IS NULL THEN 'unknown' WHEN cents<80 THEN 'small' ELSE 'large' END\nFROM orders o\nLEFT JOIN customers c ON c.id=o.buyer\nWHERE day>=DATE '2026-01-02' AND day<DATE '2026-01-04'\nORDER BY day,o.id",
    "expected": [
      "11,a@x,large",
      "12,a@x,small",
      "14,b@x,large",
      "15,guest,unknown"
    ]
  },
  "pg17-joins-1@1": {
    "request": "Return every customer ID and their count of orders worth at least 80 cents. Count each qualifying order, even when dates and amounts match. Include customers with zero qualifying orders and sort by customer ID.",
    "sql": "SELECT c.id,count(o.id)\nFROM customers c\nLEFT JOIN orders o ON o.buyer=c.id AND o.cents>=80\nGROUP BY c.id\nORDER BY c.id",
    "expected": [
      "1,2",
      "2,1",
      "3,0",
      "4,0"
    ]
  },
  "pg17-aggregation-1@1": {
    "request": "For each non-guest buyer with at least two orders whose amount is known, return buyer ID, count of known amounts and total cents. Sort by buyer ID.",
    "sql": "SELECT buyer,count(cents),sum(cents)\nFROM orders\nWHERE buyer IS NOT NULL\nGROUP BY buyer\nHAVING count(cents)>=2\nORDER BY buyer",
    "expected": [
      "1,4,260"
    ]
  },
  "pg17-subqueries-1@1": {
    "request": "List IDs of customers without any orders, smallest first. Handle the guest row.",
    "sql": "SELECT c.id\nFROM customers c\nWHERE NOT EXISTS (SELECT 1\nFROM orders o\nWHERE o.buyer=c.id)\nORDER BY c.id",
    "expected": [
      "3",
      "4"
    ]
  },
  "pg17-cte-1@1": {
    "request": "Starting at Ada (1), list reachable IDs and depth, root at zero. Do not revisit an ID on the same path. Order by depth then ID.",
    "sql": "WITH RECURSIVE tree(id,depth,path) AS (SELECT id,0,ARRAY[id]\nFROM staff\nWHERE id=1\nUNION ALL SELECT s.id,t.depth+1,array_append(t.path,s.id)\nFROM staff s\nJOIN tree t ON s.lead=t.id\nWHERE NOT s.id=ANY(t.path)) SELECT id,depth\nFROM tree\nORDER BY depth,id",
    "expected": [
      "1,0",
      "2,1",
      "3,1",
      "4,2"
    ]
  },
  "pg17-windows-1@1": {
    "request": "Return team, ID and dense rank for the top two distinct salaries in each team, including ties. Sort by team, rank, ID.",
    "sql": "WITH ranked AS (SELECT team,id,dense_rank() OVER(PARTITION BY team\nORDER BY pay DESC) AS r\nFROM staff) SELECT *\nFROM ranked\nWHERE r<=2\nORDER BY team,r,id",
    "expected": [
      "A,1,1",
      "A,2,2",
      "A,3,2",
      "B,4,1",
      "B,5,2"
    ]
  },
  "pg17-normalization-1@1": {
    "request": "Model team as a separate relation with one row per non-null team, expose headcount through a view and return team and size ordered by team.",
    "sql": "CREATE TABLE teams(code text PRIMARY KEY);\nINSERT INTO teams SELECT DISTINCT team\nFROM staff\nWHERE team IS NOT NULL;\nALTER TABLE staff ADD FOREIGN KEY(team) REFERENCES teams(code);\nCREATE VIEW sizes AS SELECT team,count(*) AS n\nFROM staff\nGROUP BY team;\nSELECT *\nFROM sizes\nORDER BY team",
    "expected": [
      "A,3",
      "B,2"
    ]
  },
  "pg17-transactions-1@1": {
    "request": "Within a transaction move one A to B then undo just the move with a savepoint. Commit and show SKU and quantity in SKU order.",
    "sql": "BEGIN;\nSAVEPOINT move;\nUPDATE stock\nSET qty=qty-1\nWHERE sku='A';\nUPDATE stock\nSET qty=qty+1\nWHERE sku='B';\nROLLBACK TO move;\nCOMMIT;\nSELECT sku,qty\nFROM stock\nORDER BY sku",
    "expected": [
      "A,1",
      "B,4",
      "C,0"
    ]
  },
  "pg17-conditional-update-1@1": {
    "request": "User 8 tries seat 1 before user 9. Perform guarded writes then return seat and owner by seat. Never replace an existing reservation.",
    "sql": "UPDATE booking\nSET owner_id=8\nWHERE seat=1 AND owner_id IS NULL;\nUPDATE booking\nSET owner_id=9\nWHERE seat=1 AND owner_id IS NULL;\nSELECT *\nFROM booking\nORDER BY seat",
    "expected": [
      "1,8",
      "2,7"
    ]
  },
  "pg17-isolation-1@1": {
    "request": "At Read Committed accept one purchase of A at version 0 and reject a stale attempt to restock A at version 0. Return quantity and version.",
    "sql": "BEGIN ISOLATION LEVEL READ COMMITTED;\nUPDATE stock\nSET qty=qty-1,version=version+1\nWHERE sku='A' AND version=0 AND qty>0;\nUPDATE stock\nSET qty=9,version=version+1\nWHERE sku='A' AND version=0;\nCOMMIT;\nSELECT qty,version\nFROM stock\nWHERE sku='A'",
    "expected": [
      "0,1"
    ]
  },
  "pg17-locks-1@1": {
    "request": "Lock A and B in SKU order, decrement each once and report remaining quantities for both. Assume both rows exist with enough units.",
    "sql": "BEGIN;\nSELECT sku\nFROM stock\nWHERE sku IN ('A','B')\nORDER BY sku FOR UPDATE;\nUPDATE stock\nSET qty=qty-1\nWHERE sku IN ('A','B');\nCOMMIT;\nSELECT sku,qty\nFROM stock\nWHERE sku IN ('A','B')\nORDER BY sku",
    "expected": [
      "A,0",
      "B,3"
    ]
  },
  "pg17-mvcc-1@1": {
    "request": "At Repeatable Read increment B by one and read its quantity in that transaction. Commit. Report the last SELECT.",
    "sql": "BEGIN ISOLATION LEVEL REPEATABLE READ;\nUPDATE stock\nSET qty=qty+1\nWHERE sku='B';\nSELECT qty\nFROM stock\nWHERE sku='B';\nCOMMIT",
    "expected": [
      "5"
    ]
  },
  "pg17-wal-1@1": {
    "request": "Write (1,Z,30) and a pending outbox entry in one transaction. Return the tenant, ref and state of pending entries in key order.",
    "sql": "CREATE TABLE outbox(tenant int,ref text,state text,PRIMARY KEY(tenant,ref),FOREIGN KEY(tenant,ref) REFERENCES payments);\nBEGIN;\nINSERT INTO payments\nVALUES(1,'Z',30);\nINSERT INTO outbox\nVALUES(1,'Z','pending');\nCOMMIT;\nSELECT *\nFROM outbox\nORDER BY tenant,ref",
    "expected": [
      "1,Z,pending"
    ]
  },
  "pg17-pages-1@1": {
    "request": "Count products priced below 900. Predict whether a scan could be rational and run EXPLAIN (ANALYZE, BUFFERS) on the SELECT separately.",
    "sql": "SELECT count(*)\nFROM catalog\nWHERE price<900",
    "expected": [
      "8999"
    ]
  },
  "pg17-b-tree-1@1": {
    "request": "Create a PostgreSQL hash index on name, then return ID for item-420. Compare its usefulness with the primary B-tree.",
    "sql": "CREATE INDEX exact_name ON catalog USING hash(name);\nSELECT id\nFROM catalog\nWHERE name='item-420'\nORDER BY id",
    "expected": [
      "420"
    ]
  },
  "pg17-index-range-1@1": {
    "request": "Add a B-tree on price and id. Return IDs and prices from 10 inclusive to 11 exclusive in price and ID order, first three.",
    "sql": "CREATE INDEX price_order ON catalog(price,id);\nSELECT id,price\nFROM catalog\nWHERE price>=10 AND price<11\nORDER BY price,id\nLIMIT 3",
    "expected": [
      "100,10",
      "101,10",
      "102,10"
    ]
  },
  "pg17-composite-index-1@1": {
    "request": "Build a partial covering B-tree for active products by region and ascending price then ID. Return ID and name for the first two active products in region 2.",
    "sql": "CREATE INDEX active_list ON catalog(region,price,id) INCLUDE(name)\nWHERE active;\nSELECT id,name\nFROM catalog\nWHERE active AND region=2\nORDER BY price,id\nLIMIT 2",
    "expected": [
      "2,item-2",
      "22,item-22"
    ]
  },
  "pg17-query-plan-1@1": {
    "request": "Count active products in region 2. Compare estimated and actual rows at the scan before and after indexing. Return the count only.",
    "sql": "CREATE INDEX region_live ON catalog(region)\nWHERE active;\nANALYZE catalog;\nSELECT count(*)\nFROM catalog\nWHERE active AND region=2",
    "expected": [
      "667"
    ]
  },
  "pg17-index-cost-1@1": {
    "request": "Only expensive active items are reviewed. Build an index on id for active products priced at least 999 and return count and smallest qualifying ID.",
    "sql": "CREATE INDEX review_subset ON catalog(id)\nWHERE active AND price>=999;\nSELECT count(*),min(id)\nFROM catalog\nWHERE active AND price>=999",
    "expected": [
      "7,9991"
    ]
  },
  "pg17-pagination-1@1": {
    "request": "Continue after Jan 2 ID 3 in descending date and ID order. Fetch up to two rows, returning IDs.",
    "sql": "SELECT id\nFROM events\nWHERE (happened,id)<(DATE '2026-01-02',3)\nORDER BY happened DESC,id DESC\nLIMIT 2",
    "expected": [
      "2",
      "1"
    ]
  },
  "pg17-backup-1@1": {
    "request": "Compare distinct valid staged identities with restored payments. List missing tenant and ref in key order. Exclude invalid amounts.",
    "sql": "SELECT tenant,ref\nFROM staging\nWHERE cents>0\nEXCEPT SELECT tenant,ref\nFROM payments\nORDER BY 1,2",
    "expected": [
      "1,B"
    ]
  },
  "pg17-replication-1@1": {
    "request": "Model a replica applied through event ID 2 under a strictly ordered synthetic log. Return every event ID and replica or primary for a read requiring that event, sorted by ID.",
    "sql": "SELECT id,CASE WHEN id<=2 THEN 'replica' ELSE 'primary' END\nFROM events\nORDER BY id",
    "expected": [
      "1,replica",
      "2,replica",
      "3,primary",
      "4,primary"
    ]
  },
  "pg17-db-interview-1@1": {
    "request": "Extend Java receipt delivery. First valid line per tenant and ref wins. Insert missing positive payments once, preserve existing amounts, create pending deliveries only for new keys and report every line as INVALID, REPLAY, NEW or CONFLICT. Sort by line.",
    "sql": "CREATE TABLE pending(\n  tenant int, ref text,\n  PRIMARY KEY(tenant,ref),\n  FOREIGN KEY(tenant,ref) REFERENCES payments\n);\nBEGIN;\nCREATE TEMP TABLE new_keys ON COMMIT DROP AS\nWITH chosen AS (\n  SELECT DISTINCT ON (tenant,ref) tenant,ref,cents\n  FROM staging\n  WHERE cents>0\n  ORDER BY tenant,ref,line\n), added AS (\n  INSERT INTO payments SELECT * FROM chosen\n  ON CONFLICT (tenant,ref) DO NOTHING\n  RETURNING tenant,ref\n)\nSELECT * FROM added;\nINSERT INTO pending SELECT * FROM new_keys;\nSELECT s.line,\n  CASE\n    WHEN s.cents IS NULL OR s.cents<=0 THEN 'INVALID'\n    WHEN s.cents<>p.cents THEN 'CONFLICT'\n    WHEN d.ref IS NOT NULL AND s.line=(\n      SELECT min(x.line) FROM staging x\n      WHERE x.tenant=s.tenant AND x.ref=s.ref AND x.cents>0\n    ) THEN 'NEW'\n    ELSE 'REPLAY'\n  END\nFROM staging s\nLEFT JOIN payments p USING(tenant,ref)\nLEFT JOIN new_keys d USING(tenant,ref)\nORDER BY s.line;\nCOMMIT;",
    "expected": [
      "1,REPLAY",
      "2,INVALID",
      "3,NEW",
      "4,REPLAY",
      "5,CONFLICT",
      "6,INVALID"
    ]
  },
  "pg17-windows-2@1": {
    "request": "For buyer 1 return order ID and cumulative cents by day then ID. Include each order separately.",
    "sql": "SELECT id,sum(cents) OVER(ORDER BY day,id ROWS UNBOUNDED PRECEDING)\nFROM orders\nWHERE buyer=1\nORDER BY day,id",
    "expected": [
      "10,100",
      "11,200",
      "12,240",
      "13,260"
    ]
  },
  "pg17-windows-3@1": {
    "request": "For buyer 1 collapse duplicate dates, then return start, end and length of each consecutive activity streak ordered by start.",
    "sql": "WITH days AS (SELECT DISTINCT day\nFROM orders\nWHERE buyer=1), tagged AS (SELECT day, day-row_number() OVER(ORDER BY day)::int AS grp\nFROM days) SELECT min(day),max(day),count(*)\nFROM tagged\nGROUP BY grp\nORDER BY min(day)",
    "expected": [
      "2026-01-01,2026-01-02,2",
      "2026-01-04,2026-01-04,1"
    ]
  },
  "pg17-windows-4@1": {
    "request": "Return each active date for buyer 1 with its revenue over that date and the previous calendar day. Order by date.",
    "sql": "WITH daily AS (SELECT day,sum(cents) AS total\nFROM orders\nWHERE buyer=1\nGROUP BY day) SELECT day,sum(total) OVER(ORDER BY day RANGE BETWEEN INTERVAL '1 day' PRECEDING AND CURRENT ROW)\nFROM daily\nORDER BY day",
    "expected": [
      "2026-01-01,100",
      "2026-01-02,240",
      "2026-01-04,20"
    ]
  },
  "pg17-aggregation-2@1": {
    "request": "For each first-purchase date report cohort size and number returning the next calendar day. Ignore guests and sort by date.",
    "sql": "WITH cohort AS (SELECT buyer,min(day) AS first_day\nFROM orders\nWHERE buyer IS NOT NULL\nGROUP BY buyer) SELECT first_day,count(*),count(*) FILTER(WHERE EXISTS(SELECT 1\nFROM orders o\nWHERE o.buyer=c.buyer AND o.day=c.first_day+1))\nFROM cohort c\nGROUP BY first_day\nORDER BY first_day",
    "expected": [
      "2026-01-01,1,1",
      "2026-01-02,1,0"
    ]
  },
  "pg17-constraints-2@1": {
    "request": "Delete only later exact duplicates from staging, preserving mismatched payloads and invalid rows. Return surviving line numbers in order.",
    "sql": "WITH ranked AS (SELECT line,row_number() OVER(PARTITION BY tenant,ref,cents\nORDER BY line) AS rn\nFROM staging\nWHERE cents>0) DELETE\nFROM staging s USING ranked r\nWHERE s.line=r.line AND r.rn>1;\nSELECT line\nFROM staging\nORDER BY line",
    "expected": [
      "1",
      "2",
      "3",
      "5",
      "6"
    ]
  },
  "pg17-normalization-2@1": {
    "request": "Add an optional label, backfill it from SKU, add a nonempty-when-present constraint and validate it. Insert D with the old column list and show SKU and label ordered by SKU.",
    "sql": "ALTER TABLE stock ADD COLUMN label text;\nUPDATE stock\nSET label=sku;\nALTER TABLE stock ADD CONSTRAINT label_ok CHECK(label IS NULL OR length(label)>0) NOT VALID;\nALTER TABLE stock VALIDATE CONSTRAINT label_ok;\nINSERT INTO stock(sku,qty)\nVALUES('D',2);\nSELECT sku,label\nFROM stock\nORDER BY sku",
    "expected": [
      "A,A",
      "B,B",
      "C,C",
      "D,NULL"
    ]
  },
  "pg17-pages-2@1": {
    "request": "Create a range-partitioned table split at Jan 3. Load events and return child table names and counts in name order.",
    "sql": "CREATE TABLE audit(id int,happened date,PRIMARY KEY(happened,id))\nPARTITION BY RANGE(happened);\nCREATE TABLE early PARTITION OF audit FOR VALUES\nFROM (MINVALUE) TO ('2026-01-03');\nCREATE TABLE late PARTITION OF audit FOR VALUES\nFROM ('2026-01-03') TO (MAXVALUE);\nINSERT INTO audit SELECT *\nFROM events;\nSELECT tableoid::regclass::text,count(*)\nFROM audit\nGROUP BY 1\nORDER BY 1",
    "expected": [
      "early,3",
      "late,1"
    ]
  },
  "pg17-transactions-2@1": {
    "request": "Create a PostgreSQL row trigger and PL/pgSQL trigger function logging old and new quantity. Sell one B, then return SKU and both amounts from the audit table.",
    "sql": "CREATE TABLE audit(sku text,before_qty int,after_qty int);\nCREATE FUNCTION log_qty() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO audit\nVALUES(NEW.sku,OLD.qty,NEW.qty);\nRETURN NEW;\nEND $$;\nCREATE TRIGGER changed AFTER UPDATE OF qty ON stock FOR EACH ROW WHEN (OLD.qty IS DISTINCT\nFROM NEW.qty) EXECUTE FUNCTION log_qty();\nUPDATE stock\nSET qty=qty-1\nWHERE sku='B';\nSELECT *\nFROM audit\nORDER BY sku",
    "expected": [
      "B,4,3"
    ]
  },
  "pg17-db-interview-2@1": {
    "request": "The importer must flag mismatches and missing payments without resending. Return each distinct valid staged key and amount absent from the target or differing from it. Sort by tenant, ref and amount.",
    "sql": "SELECT DISTINCT s.tenant,s.ref,s.cents,CASE WHEN p.ref IS NULL THEN 'MISSING' ELSE 'CONFLICT' END\nFROM staging s\nLEFT JOIN payments p USING(tenant,ref)\nWHERE s.cents>0 AND s.cents IS DISTINCT\nFROM p.cents\nORDER BY 1,2,3",
    "expected": [
      "1,B,20,MISSING",
      "2,A,70,CONFLICT"
    ]
  }
};
import {uiFeedback} from "./uiFeedback.js";
import {uiSources} from "./uiSources.js";
export function sqlCard(id:string,state:Hub|null):SqlCard|undefined {
  const [key,mode]=id.split("/");
  const entry=writtenCases.find(c=>c.id===key);
  if(!entry || (mode!=="write" && mode!=="debug") || id!==key+"/"+mode) return;
  const p={...problems[key],...sqlTeaching[key]},attempts=state?.sql?.filter(a=>a.id===id)??[];
  if(key.startsWith("ui-")){
    const c=uiFeedback[key],write=mode==="write";
    return {version:state?.version??null,attempts,setup:c.signature+"\nAcceptance · "+c.test,
      prompt:write?c.task:c.change+" Diagnose the failure, propose a correction and design a regression test.",
      ...(attempts.length?{reference:write?uiSources[key]:c.repair}:{})};
  }
  if(key.startsWith("ops-")){
   const c=deliveryFeedback[key],write=mode==="write";
   return {version:state?.version??null,attempts,setup:c.setup,
    prompt:write?c.task:c.fault+" Give a diagnosis, independent correction and regression check.",
    ...(attempts.length?{reference:write?c.answer:c.repair}:{})};
  }
  if(key.startsWith("arch-")){
    const c=architectureFor(entry.topic)!,a=comparisons[entry.topic],write=mode==="write";
    return {version:state?.version??null,attempts,setup:workload(c),
      prompt:write?c.stem:c.incident+" Give evidence, a repair, its cost and a regression check.",
      ...(attempts.length?{reference:write?a.base+" "+a.scale:a.diagnosis,why:write?a.hi:undefined}:{})};
  }
  if(key.startsWith("pattern-")){
    const task=patternExample(key),write=mode==="write";
    return {version:state?.version??null,attempts,
      setup:"Java 21 · one JVM. Show the smallest useful abstraction, its caller and a deterministic test. State when a simpler design would suffice.",
      prompt:write?task.task+" Include a Java example, an edge case and one alternative.":task.fault+" Supply a regression test and explain the cost of the fix.",
      ...(attempts.length?{reference:write?task.java:task.repair,why:write?"Author check · javac Demo.java && java -ea Demo. Your submission has not run.":undefined}:{})};
  }
  if(key.startsWith("systems-")){
    const task=systemsFeedback[key],write=mode==="write";
    return {version:state?.version??null,attempts,
      setup:"Synthetic receipt service. No live targets. State your assumptions and keep timings in consistent units.",
      prompt:write?task.request:task.issue+" Cite evidence, form a hypothesis, rule out another layer, propose a correction and specify a regression check.",
      ...(attempts.length?{reference:write?task.answer:task.repair}:{})};
  }
  if(entry.topic.startsWith("spring:")){
    const guide=springTeaching[key],task=springPractice[key];
    return {version:state?.version??null,attempts,
      setup:"Java 21 · Boot 3.5.8 · MVC · PostgreSQL 17.12\nPrincipal supplies tenant. NewReceipt(ref, cents, memo) maps to ReceiptView. Unique key (tenant, ref). One pending dispatch per new receipt. OSIV off.\nExplain the boundary, predict the outcome and specify one failure test.",
      prompt:mode==="write"?task.request:guide.fault,
      ...(attempts.length?{reference:mode==="write"?task.answer:guide.repair,why:guide.why,observation:task.measurement,excerpt:excerpts[key]}:{})};
  }
  if(entry.topic.startsWith("hibernate:")){
    const example=ormExamples[key];
    return {version:state?.version??null,attempts,
      setup:[
        "Hibernate 6.6 · Java 21 · PostgreSQL 17.12",
        "factory = SessionFactory, s = Session in a transaction",
        "Receipt(id: Key(int tenant, String ref), int cents, int revision @Version)",
        "Receipt.jobs ↔ Dispatch.receipt (tenant, ref). Inverse collection with PERSIST and orphan removal. Dispatch.id uses a sequence in this author example. The isolated learner fixture generates dispatch IDs with PostgreSQL identity.",
        "Tenant 2 has R1, R2, R3 worth 100, 200, 300 with 2, 1, 1 jobs respectively.",
        "Input(int tenant, String ref, int cents). Summary(String ref, int cents).",
        "sql records statements, scalar reads via separate JDBC, batches counts executeBatch calls. L2 off."
      ].join("\n"),
      prompt:mode==="write"?example.request:p.fault,
      ...(attempts.length?{reference:mode==="write"?example.source:p.repair,why:p.why,
        observation:example.result+(example.sql?"\n"+example.sql:"")}:{})};
  }
  return {version:state?.version??null,setup:schemas[entry.seed],attempts,
    prompt:mode==="write"?p.request:p.fault,
    ...(mode==="write"?{expected:p.expected}:{}),
    ...(attempts.length?{reference:mode==="write"?p.sql:p.repair,why:p.why}:{})};
}
