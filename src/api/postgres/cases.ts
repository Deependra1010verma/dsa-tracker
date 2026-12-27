import { sqlFixture } from "../theory/sqlFixtures.js";
import { problems, schemas } from "../theory/sqlFeedback.js";
import { sqlTeaching } from "../learning/sqlTeaching.js";
import { tasks } from "./contract.js";
type Lesson = {
  prompt: string;
  setup: string[];
  sql: string;
  expected: string[];
  write: boolean;
  hints: string[];
  why: string;
  unordered?: boolean;
};
export const lessons = new Map<string, Lesson>();
const names: Record<string, string> = {
  "normalization-1": "Use teams(code primary key), staff.team referencing it and sizes(team,n).",
  "normalization-2": "Use stock.label text with a validated nonempty check.",
  "wal-1": "Use outbox(tenant,ref,state text) with a composite primary key referencing payments.",
  "transactions-2": "Use audit(sku text,before_qty int,after_qty int).",
  "pages-2": "Use audit(id,happened), partition key happened, primary key (happened,id).",
  "db-interview-1": "Use pending(tenant,ref) with a composite primary key referencing payments.",
  "query-plan-1": "Create a partial B-tree on region for active rows.",
};
for (const task of tasks.filter((t) => t.id.startsWith("pg17-"))) {
  const id = task.id,
    p = problems[id],
    g = sqlTeaching[id],
    key = id.slice(5, -2);
  const write =
    /^(first-write|constraints|normalization|transactions|conditional-update|isolation|locks|mvcc|wal|b-tree|index-range|composite-index|query-plan|index-cost|pages-2|db-interview-1)/.test(
      key,
    );
  lessons.set(id, {
    prompt: [p.request, names[key]].filter(Boolean).join(" "),
    setup: sqlFixture(id).tests.map((t) => t.setup),
    sql: p.sql,
    expected: p.expected,
    write,
    hints: [g.bridge, g.why],
    why: g.fault + " " + g.repair,
  });
}
// A cycle and a missing cursor can leave the visible output unchanged.
lessons
  .get("pg17-joins-1@1")!
  .setup.push(schemas.shop + "\ndelete from orders; insert into orders values(21,1,'2026-01-01',80),(22,1,'2026-01-01',80),(23,2,'2026-01-02',NULL),(24,null,'2026-01-02',100);");
lessons
  .get("pg17-cte-1@1")!
  .setup.push(schemas.team + "\ninsert into staff values(9,'N',4,'C',0);");
lessons.get("pg17-pagination-1@1")!.setup.push(schemas.feed + "\ndelete from events where id=2;");
function add(
  id: string,
  base: string,
  edge: string,
  prompt: string,
  sql: string,
  expected: string[],
  hi: string,
  why: string,
  write = false,
  unordered = false,
) {
  lessons.set(id, {
    setup: [base, base + "\n" + edge + ";"],
    sql,
    prompt,
    expected,
    write,
    unordered,
    hints: [hi, why],
    why,
  });
}
add(
  "salary",
  schemas.team,
  "update staff set pay=10",
  "Return the second distinct highest pay, one NULL if absent.",
  "select max(pay) from staff where pay < (select max(pay) from staff)",
  ["70"],
  "Do employees same pay par ho sakte hain. Pehle values alag karo.",
  "Use a maximum below the maximum or dense rank then aggregate. Why does OFFSET alone lose the empty case?",
);
add(
  "leaders",
  schemas.team,
  "insert into staff values(6,'Joy',1,'A',90),(7,'Uma',null,'C',0)",
  "Change the cut to everyone on the highest pay in each team. Return team, id, pay ordered by team and id.",
  "select team,id,pay from staff s where pay=(select max(pay) from staff where team=s.team) order by team,id",
  ["A,1,90", "B,4,60"],
  "Tie par dono log chahiye.",
  "Compare a correlated maximum with a grouped join. When would an index on team and pay pay for itself?",
);
add(
  "staff-return",
  schemas.team,
  "delete from staff where id=5;update staff set pay=90 where team='A'",
  "Return team and difference between its two highest distinct pay levels. Omit teams with one level. Sort by team.",
  "with r as(select distinct team,pay from staff), g as(select team,pay-lead(pay) over(partition by team order by pay desc) gap,row_number() over(partition by team order by pay desc) n from r) select team,gap from g where n=1 and gap is not null order by team",
  ["A,20", "B,20"],
  "Pehle equal salary hatao, phir gap dekho.",
  "Compare LEAD on deduplicated levels with conditional aggregation on dense ranks. Does the sort spill?",
);
const ledger =
  "create table entries(id int primary key,account text,cents int);insert into entries values(1,'A',50),(2,'A',-30),(3,'B',9),(4,'A',-20);";
add(
  "flow",
  ledger,
  "insert into entries values(5,'B',-12),(6,'A',0)",
  "Return id and balance per account after each entry in id order, starting from zero.",
  "select id,sum(cents) over(partition by account order by id rows unbounded preceding) from entries order by id",
  ["1,50", "2,20", "3,9", "4,0"],
  "Har account ka hisaab alag rakho.",
  "Use a ROWS frame or a correlated sum. Explain the cost of rescanning history for every row.",
);
add(
  "average",
  ledger,
  "insert into entries values(5,'B',-12),(6,'A',5)",
  "Per account return id and mean of up to three most recent entries including this one. Round to two decimals. Order by id.",
  "select id,round(avg(cents) over(partition by account order by id rows 2 preceding),2) from entries order by id",
  ["1,50", "2,10", "3,9", "4,0"],
  "Teen entries mein current row bhi hai.",
  "Compare a bounded ROWS frame with a lateral LIMIT. How would equal timestamps change your order?",
);
add(
  "growth",
  schemas.shop + "insert into orders values(17,1,'2026-02-01',400);",
  "insert into orders values(18,2,'2026-04-01',99)",
  "Return first day of each observed month, total known cents and absolute growth from previous observed month. First growth NULL. Month order.",
  "with m as(select date_trunc('month',day)::date d,sum(cents) n from orders group by 1) select d,n,n-lag(n) over(order by d) from m order by d",
  ["2026-01-01,320,NULL", "2026-02-01,400,80"],
  "Month total nikalo, phir pichhle total se compare karo.",
  "LAG runs after aggregation. A calendar join would include missing months. Which is appropriate for finance?",
);
add(
  "churn",
  "create table plans(id int primary key,cohort date,ended date);insert into plans values(1,'2026-01-01','2026-01-30'),(2,'2026-01-01',null),(3,'2026-02-01','2026-03-03');",
  "insert into plans values(4,'2026-02-01','2026-03-02'),(5,'2026-01-01','2025-12-31'),(6,'2026-01-01','2026-01-01')",
  "Return cohort, total subscriptions and cancellations on or after cohort start and before day 30. Count subscriptions with an invalid early end date in the total but not as cancellations. Sort by cohort.",
  "select cohort,count(*),count(*) filter(where ended>=cohort and ended<cohort+30) from plans group by cohort order by cohort",
  ["2026-01-01,2,1", "2026-02-01,1,0"],
  "Active plan ki end date NULL hai.",
  "Compare FILTER with SUM(CASE). Why does WHERE lose cohorts with no cancellations?",
);
const logs = `create table logs(id int primary key,actor int,at timestamptz,data jsonb);insert into logs values(1,1,'2026-01-01 05:30+05:30','{"op":"login"}'),(2,1,'2026-01-01 02:00Z','{"op":"paid"}'),(3,2,'2026-01-01 02:00Z','{"op":"login","error":"NULL"}'),(4,2,'2026-01-01 02:00Z','{"error":""}');`;
const eventEdge = `insert into logs values(5,2,'2026-01-01 02:00Z','{"op":"paid","error":"NULL"}'),(6,3,'2026-01-01 03:00Z','{"error":null}'),(7,2,'2026-01-02 00:00Z','{"op":"paid"}')`;
add(
  "funnel",
  logs,
  eventEdge,
  "Count distinct actors who logged in, then those with any paid event strictly after first login. Return both counts in one row.",
  "with l as(select actor,min(at) t from logs where data->>'op'='login' group by actor) select count(*),count(*) filter(where exists(select from logs where actor=l.actor and at>l.t and data->>'op'='paid')) from l",
  ["2,1"],
  "Same instant par payment ko conversion mat gino.",
  "Reduce logins before joining. Compare EXISTS with pre-aggregating the last payment. Could an expression index help?",
);
add(
  "latest",
  logs,
  eventEdge + `,(8,2,'2026-01-03 00:00Z','{"error":404}'),(9,4,'2026-01-03 00:00Z','{"error":true}')`,
  "For each actor with an error string return actor and latest error by instant then greatest id. Preserve empty strings and literal NULL text. Ignore JSON null. Sort by actor.",
  "select distinct on(actor) actor,data->>'error' from logs where jsonb_typeof(data->'error')='string' order by actor,at desc,id desc",
  ['2,""'],
  "Khali string aur SQL NULL alag hain.",
  "PostgreSQL DISTINCT ON needs matching leading order keys. Compare a portable row_number and a partial index.",
);
const orders =
  "create table dispatch(receipt int,attempt int,ok boolean,primary key(receipt,attempt));insert into dispatch values(1,1,true),(1,2,true),(2,1,false);create table receipts(id int primary key);insert into receipts values(1),(2),(3);";
add(
  "dispatch",
  orders,
  "insert into dispatch values(2,2,true),(3,1,true)",
  "Return receipt id and successful dispatch count wherever it differs from one. Keep missing receipts. Sort by id.",
  "select id,count(*) filter(where ok) from receipts left join dispatch on receipt=id group by id having count(*) filter(where ok)<>1 order by id",
  ["1,2", "2,0", "3,0"],
  "Failed retry successful delivery nahi hai.",
  "Aggregate successful attempts or filter the join. Why would WHERE ok hide missing work?",
);
add(
  "delivery-return",
  orders,
  "insert into dispatch values(2,3,true),(2,4,false),(3,1,false)",
  "Return id and latest attempt number only for receipts whose last attempt failed. Exclude never attempted. Order by id.",
  "select receipt,attempt from dispatch d join receipts on id=receipt where not ok and not exists(select from dispatch where receipt=d.receipt and attempt>d.attempt) order by id",
  ["2,1"],
  "Latest nikaalne se pehle failures filter mat karo.",
  "Compare anti-join and ranking. Can an index on receipt and descending attempt serve both?",
);
add(
  "overlap",
  "create table stays(id int primary key,room int,a int,b int,check(a<b));insert into stays values(1,1,0,3),(2,1,3,5),(3,1,2,4);",
  "insert into stays values(4,2,0,2),(5,1,1,2)",
  "Return overlapping pairs in the same room as smaller id, larger id sorted by both. Intervals are half open.",
  "select x.id,y.id from stays x join stays y on x.room=y.room and x.a<y.b and y.a<x.b and x.id<y.id order by 1,2",
  ["1,3", "2,3"],
  "Boundary touch hona overlap nahi.",
  "Use a self join or PostgreSQL range overlap. Explain the cost of enumerating pairs.",
);
add(
  "reserve",
  schemas.stock,
  "update stock set qty=1 where sku='B'",
  "In one statement reserve two B only when enough remain. Return changed SKU and remaining quantity or no rows.",
  "update stock set qty=qty-2 where sku='B' and qty>=2 returning sku,qty",
  ["B,2"],
  "Read aur write ke beech race mat chhodo.",
  "Compare guarded UPDATE RETURNING with locking before writing. Which approach needs more round trips?",
  true,
);
add(
  "daily",
  schemas.shop,
  "insert into orders values(16,null,'2026-01-03',10)",
  "Create materialized view daily(day,total) of known cents summed by day. Insert (20,1,2026-01-01,1), refresh and return all view rows by day.",
  "create materialized view daily as select day,sum(cents) total from orders group by day;insert into orders values(20,1,'2026-01-01',1);refresh materialized view daily;select * from daily order by day",
  ["2026-01-01,101", "2026-01-02,140", "2026-01-04,20"],
  "View ka snapshot refresh karo.",
  "PostgreSQL materialized views trade stale data for cheap reads. Compare a plain view. What locks does refresh need?",
  true,
);
add(
  "pairs",
  schemas.stock,
  "insert into stock values('D',3,0)",
  "Return every ordered pair of different in-stock SKUs, first SKU then second. Row order is immaterial.",
  "select a.sku,b.sku from stock a cross join stock b where a.sku<>b.sku and a.qty>0 and b.qty>0",
  ["A,B", "B,A"],
  "Dono directions gino.",
  "CROSS JOIN with filters is equivalent to a non-equality join. Estimate output size before running.",
  false,
  true,
);
add(
  "channels",
  schemas.shop,
  "insert into orders values(21,2,'2026-01-01',1)",
  "Return non-null buyer IDs active on both Jan 1 and Jan 2 of 2026, one each by id.",
  "select buyer from orders where day='2026-01-01' and buyer is not null intersect select buyer from orders where day='2026-01-02' and buyer is not null order by 1",
  ["1"],
  "Dono din chahiye, sirf ek nahi.",
  "Compare INTERSECT with a grouped count of distinct days. What happens to duplicates?",
);
add(
  "ledger",
  schemas.pay,
  "insert into staging values(8,2,'Q',12)",
  "Insert the first positive staged amount by line for each new tenant and ref. Preserve existing payments. Return all payments by tenant and ref.",
  "insert into payments select distinct on(tenant,ref) tenant,ref,cents from staging where cents>0 order by tenant,ref,line on conflict do nothing;select * from payments order by tenant,ref",
  ["1,A,100", "1,B,20", "2,A,60"],
  "Purane amount overwrite nahi karne.",
  "Rank first, then use ON CONFLICT. Which unique index makes concurrent retries safe?",
  true,
);
add(
  "sell-through",
  "create table products(id int primary key,units int not null);insert into products values(1,6),(2,0),(3,4);create table sales(line int primary key,product int references products,units int);insert into sales values(1,1,1),(2,1,1);",
  "insert into sales values(3,3,3)",
  "For every product return id and percent of initial units sold rounded to two decimals. No sales means zero, zero initial units means NULL. Sort by id.",
  "select p.id,round(100.0*coalesce(sum(s.units),0)/nullif(p.units,0),2) from products p left join sales s on p.id=s.product group by p.id,p.units order by p.id",
  ["1,33.33", "2,NULL", "3,0"],
  "Pehle sales jodo. Denominator zero ho to percent defined nahi hai.",
  "Compare NULLIF with CASE. Why cast before dividing? Could an index on sales(product) help a filtered report?",
);
add(
  "net",
  "create table credits(day date,cents int);create table refunds(day date,cents int);insert into credits values('2026-01-01',4),('2026-01-01',4);insert into refunds values('2026-01-01',5),('2026-01-02',1);",
  "insert into credits values('2026-01-03',3)",
  "Report day and net cents received, including refund-only days. Both sources contain positive amounts and every row counts. Order by day.",
  "select day,sum(n) from (select day,cents n from credits union all select day,-cents from refunds) x group by day order by day",
  ["2026-01-01,3", "2026-01-02,-1"],
  "Same amount do baar mil sakta hai. UNION duplicate hata dega.",
  "Compare UNION ALL on signed movements to a full join of daily subtotals. Why does joining raw transactions multiply cash?",
);

add(
  "inspection",
  "create table parcels(id int primary key, received date not null, weighed int); insert into parcels values(1,'2026-02-01',5),(2,'2026-02-02',NULL),(3,'2026-02-03',4),(4,'2026-02-04',1),(5,'2026-02-02',5);",
  "update parcels set weighed=null where id=4; insert into parcels values(6,'2026-02-03',NULL)",
  "Return ID and received date for parcels with no recorded weight, received Feb 2 through Feb 3 inclusive. Sort latest day first, then highest ID.",
  "select id,received from parcels where weighed is null and received>=date '2026-02-02' and received<date '2026-02-04' order by received desc,id desc",
  ["2,2026-02-02"],
  "Separate the date range from the missing weight condition.",
  "Apply both conditions. One protected fixture has two qualifying days and a missing weight outside the window.",
);
add(
  "inspection-return",
  "create table readings(sensor text, stamp int, value int, primary key(sensor,stamp)); insert into readings values('a',1,NULL),('b',1,-1),('c',2,-1),('d',2,3),('a',3,-2);",
  "delete from readings where sensor in ('a','b'); insert into readings values('e',2,NULL),('z',4,NULL)",
  "Return stamp and sensor of up to two readings from stamps 1 through 2 inclusive that are missing or negative. Sort by stamp descending and sensor ascending.",
  "select stamp,sensor from readings where stamp between 1 and 2 and (value is null or value<0) order by stamp desc,sensor limit 2",
  ["2,c","1,a"],
  "The time range applies to both types of bad readings.",
  "Parenthesize the OR condition, and sort before selecting the first two rows.",
);
add(
  "delivery-match",
  "create table parcels(id int primary key);create table deliveries(id int primary key,parcel int references parcels,delivered boolean);insert into parcels values(1),(2),(3);insert into deliveries values(8,1,true),(9,1,true),(10,2,false),(11,null,true);",
  "update deliveries set delivered=true where id=10; insert into deliveries values(12,3,null)",
  "Return each parcel ID paired with every successful delivery ID. Parcels without a successful delivery must appear once with NULL. Sort by parcel ID then delivery ID.",
  "select p.id,d.id from parcels p left join deliveries d on d.parcel=p.id and d.delivered is true order by p.id,d.id",
  ["1,8","1,9","2,NULL","3,NULL"],
  "Match successful deliveries before adding the missing right-side row.",
  "The qualifying filter belongs in the match condition or a filtered right input. An unmatched parcel may have failed deliveries.",
);
add(
  "delivery-match-return",
  "create table desks(id int primary key);create table visits(id int primary key,desk int references desks,day date);insert into desks values(1),(2),(3);insert into visits values(1,1,'2026-03-01'),(2,1,'2026-03-02'),(3,1,'2026-03-02'),(4,2,'2026-03-03');",
  "delete from visits where id in (2,3); insert into visits values(5,3,'2026-03-02'),(6,3,null)",
  "Return desk ID and every visit ID for March 2 only, including one NULL visit for desks without a March 2 visit. Sort by desk and visit ID.",
  "select d.id,v.id from desks d left join visits v on v.desk=d.id and v.day=date '2026-03-02' order by d.id,v.id",
  ["1,2","1,3","2,NULL","3,NULL"],
  "A visit on a different day does not qualify as a match.",
  "Treat the day condition as part of matching. Keep every qualifying pair and preserve desks with no qualifying visits.",
);
