import { models, check, solution, schema } from "./project.js";
import { ormPilots } from "./catalog.js";
import { ormExamples } from "../theory/ormFeedback.js";
import { sqlTeaching } from "../learning/sqlTeaching.js";
import type { Spec } from "../execution/java.js";
import { domains } from "./domains.js";
import { scenario, type Case, type Lab } from "./scenario.js";
const labs: Lab[] = [];
const rec = (t: number, r: string, n: number) =>
  "insert into receipts values(" + t + ",'" + r + "'," + n + ",0);";
const one = (want: (n: number) => string, after?: (n: number) => string, start = 100) =>
  [start, 231].map((n) =>
    scenario(rec(1, "A", n) + rec(2, "A", 17), want(n), after?.(n), 1, "A", n),
  );
const update = (delta: number) =>
  "update receipts set revision=1,cents=cents+" + delta + " where tenant=1 and ref='A';";
const fill = `insert into receipts values(2,'R1',80,0),(2,'R2',60,0),(2,'R3',10,0);
insert into dispatches(tenant,ref) values(2,'R1'),(2,'R1'),(2,'R2'),(2,'R3');`;
const many = (a: string, b: string, post = "") => [
  scenario(fill, a, post, 2, "R1", 80),
  scenario(
    fill +
      rec(3, "R1", 80) +
      rec(2, "R4", 42) +
      "insert into dispatches(tenant,ref) values(2,'R2'),(3,'R1');",
    b,
    post,
    2,
    "R1",
    80,
  ),
];
const get = "var r=s.find(Receipt.class,key);";
const tx = (text: string) => "return f.fromTransaction(s->{\n   " + text + "\n  });";
const detach = tx(
  get +
    `
   s.detach(r);
   r.cents+=20;
   var managed=s.merge(r);
   r.cents=999;
   return s.contains(r)+":"+s.contains(managed)+":"+managed.cents;`,
);
const lock = `try(var a=f.openSession();var b=f.openSession()){
   var ta=a.beginTransaction();var tb=b.beginTransaction();
   var x=a.find(Receipt.class,key);
   var y=b.find(Receipt.class,key);
   x.cents+=10;ta.commit();
   y.cents+=20;
   try{tb.commit();return "lost";}
   catch(jakarta.persistence.OptimisticLockException e){
    if(tb.isActive())tb.rollback();
    return "conflict:"+x.cents;
   }
  }`;
const report = `var list=s.createQuery("select new model.Summary(r.id.ref,r.cents) from Receipt r where r.id.tenant=:t order by r.id.ref",Summary.class).setParameter("t",tenant).list();
   return list.toString();`;
const query = `var cb=s.getCriteriaBuilder();
   var q=cb.createQuery(Summary.class);
   var r=q.from(Receipt.class);
   var id=r.get("id");
   q.select(cb.construct(Summary.class,id.get("ref"),r.get("cents")))
    .where(cb.equal(id.get("tenant"),tenant)).orderBy(cb.asc(id.get("ref")));
   return s.createQuery(q).list().toString();`;
const page = `var ids=s.createQuery("select r.id.ref from Receipt r where r.id.tenant=:t order by r.id.ref",String.class)
    .setParameter("t",tenant).setMaxResults(2).list();
   var rows=s.createQuery("select r from Receipt r left join fetch r.jobs where r.id.tenant=:t and r.id.ref in :ids order by r.id.ref",Receipt.class)
    .setParameter("t",tenant).setParameterList("ids",ids).list();
   return rows.stream().map(r->r.id.ref+":"+r.jobs.size()).toList().toString();`;
const fetch = `var r=f.fromTransaction(s->{
   var graph=s.createEntityGraph(Receipt.class);
   graph.addAttributeNodes("jobs");
   return s.find(Receipt.class,key,Map.of("jakarta.persistence.fetchgraph",graph));
  });
  return ""+r.jobs.size();`;
const count = `var rows=s.createQuery("select r from Receipt r left join fetch r.jobs where r.id.tenant=:t order by r.id.ref",Receipt.class).setParameter("t",tenant).list();
   return rows.stream().map(r->r.id.ref+":"+r.jobs.size()).toList().toString();`;
const repeat = `int total=0;
  for(int i=0;i<2;i++){
   total+=f.fromTransaction(s->{
    var a=s.find(Receipt.class,key);
    var b=s.find(Receipt.class,new Key(tenant,ref));
    if(a!=b)throw new IllegalStateException();
    return b.cents;
   });
  }
  return ""+total;`;
labs.push(
  {
    key: "entities",
    rule: "Map model.Key and Receipt.id. Persist the given key and amount. Return equal-key equality, different-tenant equality and reloaded cents separated by colons.",
    body: `f.inTransaction(s->s.persist(new Receipt(key,amount)));
  var same=new Key(tenant,ref);
  int stored=f.fromTransaction(s->s.find(Receipt.class,same).cents);
  return key.equals(same)+":"+key.equals(new Key(tenant+1,ref))+":"+stored;`,
    fault: 'return "false:false:0";',
    cases: [100, 207].map((n) =>
      scenario(rec(2, "A", 9), "true:false:" + n, rec(1, "A", n), 1, "A", n),
    ),
    writes: "insert",
  },
  {
    key: "context",
    rule: "Return same-before-clear:same-after-clear:cents. Expect two receipt SELECTs.",
    body: tx(
      get +
        'var same=s.find(Receipt.class,new Key(tenant,ref));s.clear();var after=s.find(Receipt.class,key);return (r==same)+":"+(r==after)+":"+after.cents;',
    ),
    fault: tx(get + 'return "true:"+(r==s.find(Receipt.class,key))+":"+r.cents;'),
    cases: one((n) => "true:false:" + n),
    reads: [2, 2],
  },
  {
    key: "states",
    rule: "Increase by 20 after detach. Return detached-managed:copy-managed:committed-cents.",
    body: detach,
    fault: detach.replace("s.merge(r)", "r"),
    cases: one(
      (n) => "false:true:" + (n + 20),
      () => update(20),
    ),
    writes: "update",
  },
  {
    key: "flush",
    rule: "Increase by 20. Return Hibernate entity-update counts immediately before and after flush, then cents, separated by colons. Commit.",
    body: tx(
      get +
        'r.cents+=20;var stats=f.getStatistics();long pending=stats.getEntityUpdateCount();s.flush();return pending+":"+stats.getEntityUpdateCount()+":"+r.cents;',
    ),
    fault: tx(get + 'r.cents+=20;return "0:0:"+r.cents;'),
    cases: one(
      (n) => "0:1:" + (n + 20),
      () => update(20),
      120,
    ),
    writes: "update",
  },
  {
    key: "transactions",
    rule: "Flush a 20-cent increase. Read cents in another session before rollback and after it. Return both values separated by a colon.",
    body: `try(var s=f.openSession()){
   var tx=s.beginTransaction();var row=s.find(Receipt.class,key);
   row.cents+=20;s.flush();
   int during=f.fromTransaction(other->other.find(Receipt.class,key).cents);
   tx.rollback();
   int after=f.fromTransaction(other->other.find(Receipt.class,key).cents);
   return during+":"+after;
  }`,
    fault: tx(get + 'r.cents+=20;s.flush();return r.cents+":"+r.cents;'),
    cases: one((n) => n + ":" + n, undefined, 120),
    rollback: true,
    reads: [3, 3],
    writes: "update",
  },
  {
    key: "associations",
    rule: "Complete the owning-side helper. Append a pending job and flush. Return whether its generated ID is positive.",
    body: tx(
      get + 'var job=new Dispatch();r.queue(job);s.flush();return ""+(job.id!=null&&job.id>0);',
    ),
    fault: tx(get + 'r.jobs.add(new Dispatch());s.flush();return "true";'),
    cases: one(
      () => "true",
      () => "insert into dispatches(tenant,ref) values(1,'A');",
    ),
    writes: "insert",
  },
  {
    key: "cascade",
    rule: "Remove only the lowest-ID job of the given receipt, detach the inverse link and return the remaining count.",
    body: tx(
      get + 'var first=r.jobs.removeFirst();first.receipt=null;s.flush();return ""+r.jobs.size();',
    ),
    fault: tx(get + 'r.jobs.clear();return "0";'),
    cases: [
      ...many("1", "1", "delete from dispatches where id=1;"),
      scenario(fill + "insert into dispatches(tenant,ref) values(2,'R2'),(2,'R2');",
        "2", "delete from dispatches where id=3;", 2, "R2", 60),
    ],
    writes: "delete",
  },
  {
    key: "fetch",
    rule: "Return the job count after closing the session. At most two application reads.",
    body: fetch,
    fault: 'var r=f.fromTransaction(s->s.find(Receipt.class,key));return ""+r.jobs.size();',
    cases: [scenario(fill, "2", "", 2, "R1", 80), scenario(fill, "1", "", 2, "R2", 60)],
    reads: [1, 2],
  },
  {
    key: "n-plus-one",
    rule: "Replace the baseline with one bounded fetch. Return [ref:jobCount, …] in ref order for every receipt of tenant, including empty collections. Maximum two reads.",
    body: tx(count),
    fault: tx(count.replace(" left join fetch r.jobs", "")),
    cases: many("[R1:2, R2:1, R3:1]", "[R1:2, R2:2, R3:1, R4:0]"),
    reads: [1, 2],
  },
  {
    key: "fetch-pagination",
    rule: "Return [ref:count, …] for the first two keys in ascending order. No collection pagination in memory. At most two reads.",
    body: tx(page),
    fault: tx(
      page
        .replace("r.id.tenant=:t and r.id.ref in", "r.id.ref in")
        .replace('.setParameter("t",tenant).setParameterList', ".setParameterList")
        .replace("setMaxResults(2)", "setMaxResults(1)"),
    ),
    cases: many("[R1:2, R2:1]", "[R1:2, R2:2]"),
    reads: [1, 2],
  },
  {
    key: "queries",
    rule: "Return the typed list rendered as [ref:cents, …] in key order. One SELECT.",
    body: tx(query),
    fault: tx(report.replace("tenant=:t", "tenant<>:t")),
    cases: many("[R1:80, R2:60, R3:10]", "[R1:80, R2:60, R3:10, R4:42]"),
    reads: [1, 1],
  },
  {
    key: "bulk",
    rule: "Add five with a bulk update. Return affected:stale:refreshed cents. Leave revision unchanged.",
    body: tx(
      get +
        `
   int rows=s.createMutationQuery("update Receipt set cents=cents+5 where id=:key").setParameter("key",key).executeUpdate();
   int old=r.cents;s.refresh(r);
   return rows+":"+old+":"+r.cents;`,
    ),
    fault: tx(
      get +
        's.createMutationQuery("update Receipt set cents=cents+5").executeUpdate();return "1:"+r.cents+":"+r.cents;',
    ),
    cases: one(
      (n) => "1:" + n + ":" + (n + 5),
      () => "update receipts set cents=cents+5 where tenant=1",
      120,
    ),
    writes: "update",
  },
  {
    key: "locking",
    rule: "Return conflict:winner-cents after a stale write is rejected. Both sessions must load before either commit. No sleeps.",
    body: lock,
    fault: lock
      .replace("var y=b.find(Receipt.class,key);", "")
      .replace("y.cents+=20", "var y=b.find(Receipt.class,key);y.cents+=20"),
    cases: one(
      (n) => "conflict:" + (n + 10),
      () => update(10),
    ),
    writes: "update",
    reads: [2, 4],
  },
  {
    key: "batching",
    rule: "Insert amount records for the given tenant, keys B0 through B(amount-1), cents 1..amount. Return inserted count. Use bounded flush windows.",
    body: tx(`for(int i=0;i<amount;i++){
    s.persist(new Receipt(new Key(tenant,"B"+i),i+1));
    if((i+1)%4==0){s.flush();s.clear();}
   }
   s.flush();return ""+amount;`),
    fault: tx('for(int i=0;i<amount;i++)s.persist(new Receipt(key,i+1));return ""+amount;'),
    cases: [10, 13].map((n) =>
      scenario(
        rec(1, "A", 1),
        "" + n,
        "insert into receipts select 1,'B'||i,i+1,0 from generate_series(0," + (n - 1) + ") i",
        1,
        "B",
        n,
      ),
    ),
    writes: "insert",
  },
  {
    key: "cache",
    rule: "Return total cents from two separate transactions, one record per transaction. Two database reads with shared caching disabled.",
    body: repeat,
    fault: repeat
      .replace("var b=s.find", "s.clear();var b=s.find")
      .replace("if(a!=b)", "if(b==null)"),
    cases: one((n) => "" + 2 * n),
    reads: [2, 2],
  },
  {
    key: "pool",
    rule: "Occupy two connections. Catch the bounded third-checkout failure, then return timeout:<sum of receipt cents for the given tenant> after recovery.",
    body: `boolean expired=false;
  try(var a=pool.getConnection();var b=pool.getConnection()){
   try(var third=pool.getConnection()){throw new AssertionError();}
   catch(java.sql.SQLTransientConnectionException expected){expired=true;}
  }
  try(var c=pool.getConnection();var s=c.createStatement();var r=s.executeQuery("select sum(cents) from receipts where tenant="+tenant)){
   r.next();return (expired?"timeout":"unexpected")+":"+r.getInt(1);
  }`,
    fault:
      'try(var a=pool.getConnection();var b=pool.getConnection();var c=pool.getConnection()){return "ok";}',
    cases: one((n) => "timeout:" + n),
    reads: [1, 1],
  },
  {
    key: "shared",
    rule: "Run the same cacheable HQL lookup twice, across sessions. Return total cents. Use at most one receipt SELECT with JCache and L2 enabled.",
    body: repeat.replace(
      /var a=s.find[\s\S]*?return b.cents;/,
      `return s.createQuery("from Receipt where id=:key",Receipt.class)
     .setParameter("key",key).setCacheable(true).getSingleResult().cents;`,
    ),
    fault: repeat.replace("var a=s.find", "var a=s.find"),
    cases: one((n) => "" + 2 * n),
    reads: [1, 1],
    hint: "Pehle query result cache aur entity cache ka difference samjho.",
    why: "Explain stale reads after native writes and the invalidation cost across replicas.",
  },
);
labs.push({
  key:"jdbc",
  checkLeases:true,
  rule:"Use JDBC through pool. Read the source receipt (tenant, ref) using a prepared statement and ResultSet. If absent, return MISSING. Create a receipt with ref + '-copy' and cents from the source, then add one dispatch with the supplied amount as its state text. When amount is negative, deliberately roll back after inserting the copy and return REJECTED. On an existing copy return CONFLICT after rollback. On success commit both writes and return SAVED:<source cents>. Return borrowed resources on all paths.",
  body:`try(var c=pool.getConnection()){
    c.setAutoCommit(false);
    try {
      int value;
      try(var lookup=c.prepareStatement("select cents from receipts where tenant=? and ref=?")){
        lookup.setInt(1,tenant);lookup.setString(2,ref);
        try(var rows=lookup.executeQuery()){
          if(!rows.next()){c.rollback();return "MISSING";}
          value=rows.getInt(1);
        }
      }
      var copy=ref+"-copy";
      try(var insert=c.prepareStatement("insert into receipts(tenant,ref,cents) values (?,?,?)")){
        insert.setInt(1,tenant);insert.setString(2,copy);insert.setInt(3,value);insert.executeUpdate();
      }
      if(amount<0){c.rollback();return "REJECTED";}
      try(var insert=c.prepareStatement("insert into dispatches(tenant,ref,state) values (?,?,?)")){
        insert.setInt(1,tenant);insert.setString(2,copy);insert.setString(3,Integer.toString(amount));insert.executeUpdate();
      }
      c.commit();return "SAVED:"+value;
    }catch(java.sql.SQLException e){
      try{c.rollback();}catch(java.sql.SQLException cleanup){e.addSuppressed(cleanup);throw e;}
      if("23505".equals(e.getSQLState()))return "CONFLICT";
      throw e;
    }
  }`,
  fault:'return "TODO";',
  cases:[
    scenario(rec(1,"A",74)+rec(2,"A",12),"SAVED:74",rec(1,"A-copy",74)+"insert into dispatches(tenant,ref,state) values(1,'A-copy','20');",1,"A",20),
    scenario(rec(1,"A",93),"REJECTED","",1,"A",-1),
    scenario(rec(2,"A",50),"MISSING","",1,"A",0),
    scenario(rec(1,"A",31)+rec(1,"A-copy",45),"CONFLICT","",1,"A",0),
    scenario(rec(1,"O''Neil",64),"SAVED:64",rec(1,"O''Neil-copy",64)+"insert into dispatches(tenant,ref,state) values(1,'O''Neil-copy','5');",1,"O'Neil",5),
  ],
  hint:"DataSource se connection lo aur apne scope mein close karo. Tenant aur ref ko ? placeholders mein bind karo.",
  why:"JDBC owns the SQL and mapping. Use one transaction for both inserts and explicitly roll back on a rejected copy or SQL failure. A fresh session checks committed rows. Hibernate can move mapping boilerplate to the persistence context while the application still owns the unit of work.",
});
const queued = (key: string, state: string) =>
  "insert into dispatches(tenant,ref,state) values(1,'" + key + "','" + state + "');";
const jdbcBatchRule = "Use one JDBC transaction. Bind the tenant and ref in a PreparedStatement and batch one insert per supplied state. Commit all rows together. A NULL state violates the schema. On a failed batch roll back before returning an outcome. Close all owned resources. Report OK:<inserted count> or FAILED.";
const batchMethod = `static int append(java.sql.Connection c,int tenant,String ref,String[] states)throws java.sql.SQLException {
  try(var insert=c.prepareStatement("insert into dispatches(tenant,ref,state) values (?,?,?)")){
    for(var state:states){
      insert.setInt(1,tenant);insert.setString(2,ref);insert.setString(3,state);insert.addBatch();
    }
    int[] updates=insert.executeBatch();
    for(int n:updates)if(n!=1&&n!=java.sql.Statement.SUCCESS_NO_INFO)throw new java.sql.SQLException("Batch did not insert a row");
    return updates.length;
  }
 }
 static void rollback(java.sql.Connection c,java.sql.SQLException cause)throws java.sql.SQLException {
   try{c.rollback();}catch(java.sql.SQLException cleanup){cause.addSuppressed(cleanup);throw cause;}
 }`;
labs.push({
  key:"jdbc-batch", checkLeases:true,
  rule:jdbcBatchRule + " For positive amount, the states are 'review' then 'queued'. When amount is zero or negative, use 'review' then NULL to trigger a real constraint error. Treat only constraint failure as FAILED.",
  body:`try(var c=pool.getConnection()){
    c.setAutoCommit(false);
    try {
      int count=append(c,tenant,ref,new String[]{"review",amount>0?"queued":null});
      c.commit();return "OK:"+count;
    }catch(java.sql.SQLException error){
      rollback(c,error);
      if("23502".equals(error.getSQLState()))return "FAILED";
      throw error;
    }
  }`,
  helpers:batchMethod, fault:'return "FAILED";',
  cases:[
    scenario(rec(1,"R",45),"OK:2",queued("R","review")+queued("R","queued"),1,"R",2),
    scenario(rec(1,"R",68)+rec(2,"R",40),"FAILED","",1,"R",0),
    scenario(rec(1,"ALT",71),"OK:2",queued("ALT","review")+queued("ALT","queued"),1,"ALT",4),
  ],
  hint:"Har parameter set addBatch se queue karo. Error aaye toh clear result dekhne se pehle transaction rollback karo.",
  why:"A batch may execute earlier rows before a later failure. Validate committed state separately, and propagate failures outside the specified constraint.",
},{
  key:"jdbc-retry", checkLeases:true,
  rule:"For this incident, first try a JDBC batch containing 'prepare' then NULL, then roll back that whole transaction. Use a fresh lease to insert exactly one 'retry' dispatch if amount is positive. If amount is not positive, do not insert a retry. A separate successful query must count this receipt's dispatches after the retry decision. Return the count as a string. Preserve pre-existing dispatches and never commit 'prepare'.",
  body:`try(var first=pool.getConnection()){
    first.setAutoCommit(false);
    try{append(first,tenant,ref,new String[]{"prepare",null});throw new AssertionError("expected rejected batch");}
    catch(java.sql.SQLException e){rollback(first,e);if(!"23502".equals(e.getSQLState()))throw e;}
  }
  try(var retry=pool.getConnection()){
    if(amount>0) append(retry,tenant,ref,new String[]{"retry"});
    try(var read=retry.prepareStatement("select count(*) from dispatches where tenant=? and ref=?")){
      read.setInt(1,tenant);read.setString(2,ref);
      try(var result=read.executeQuery()){result.next();return result.getString(1);}
    }
  }`,
  helpers:batchMethod, fault:'return "0";',
  cases:[
    scenario(rec(1,"R",42),"1",queued("R","retry"),1,"R",3),
    scenario(rec(1,"R",42)+queued("R","existing"),"1","",1,"R",0),
    scenario(rec(1,"ALT",51)+queued("ALT","existing")+rec(2,"ALT",6),"2",queued("ALT","retry"),1,"ALT",1),
  ],
  hint:"Rollback ke baad pehli lease close karo. Nayi lease mein sirf allowed retry likho.",
  why:"The failed transaction must be rolled back before reuse. A fresh lease and the grader's independent committed snapshot distinguish old rows from retry effects.",
});
export const cases = new Map<string, Lab>();
export const programs = new Map<string, Spec>();
for (const l of [...labs, ...domains()]) {
  cases.set(l.key, l);
  for (const [id, , question] of ormPilots.filter(([id]) => id.slice(4) === l.key)) {
    const debug = id.startsWith("fix-"),
      base = question.split("/")[0],
      teaching = sqlTeaching[base];
    const seed = l.cases[0];
    const visible = check.replace(
      "class Checks {",
      "class Checks {\n @Test void sample() throws Exception {\n   assertEquals(" +
        JSON.stringify(seed.want) +
        ", Main.solve(Judge.factory,Judge.pool," +
        seed.t +
        "," +
        JSON.stringify(seed.r) +
        "," +
        seed.n +
        "));\n }",
    );
    const files = (body: string) => ({
      ...models,
      ...l.types,
      "Checks.java": visible,
      "Main.java": solution(body, body === l.body ? l.helpers : ""),
    });
    const starter: Record<string, string> = files(debug ? l.fault : 'return "TODO";');
    if (l.key === "entities") {
      starter["model/Key.java"] = models["model/Key.java"].replace("k.tenant==tenant && ", "");
      if (!debug)
        starter["model/Receipt.java"] = models["model/Receipt.java"].replace(
          "@EmbeddedId",
          "// add identifier mapping\n ",
        );
      else starter["Main.java"] = solution(l.body);
    }
    if (l.key === "associations")
      starter["model/Receipt.java"] = models["model/Receipt.java"].replace("job.receipt=this;", "");
    const pair = (s: Case): [string, string] => [s.t + " " + s.r + " " + s.n, s.want];
    programs.set(id, {
      brief:
        (debug ? "Repair the failing project. " : "") +
        (l.hint ? "" : ormExamples[base].request + " ") +
        l.rule,
      format:
        l.key.startsWith("jdbc")
          ? "Implement Main.solve(f,pool,tenant,ref,amount) using JDBC on pool. The existing runner supplies f, which this task does not use. Keep other rows unchanged."
          : "Implement Main.solve(f,pool,tenant,ref,amount). Sample input is tenant, ref, amount. Keep other rows unchanged. Use Checks.java for your own tests.",
      sample: pair(seed),
      starter: { files: starter, input: pair(seed)[0] },
      reference: files(l.body),
      checks: l.cases.map(pair),
      driver: "",
      hints: [l.hint ?? teaching.bridge, l.why ?? teaching.why],
      review: { why: l.why ?? teaching.why, change: l.why ?? teaching.fault },
      persistence: {
        schema: schema + (l.ddl ?? "") + seed.setup,
        diagram:
          l.diagram ??
          "Receipt (tenant, ref) 1 → many Dispatch (id). Dispatch owns the foreign key.",
        rule: l.rule,
      },
    });
  }
}
