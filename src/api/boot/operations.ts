import { probe, type Lab } from "./scenario.js";
export const operationsLabs: Lab[] = [];
for (const seed of ["edits", "allocation", "payment"]) {
  const inventory = seed === "allocation",
    payment = seed === "payment";
  const sql = inventory
    ? "update entries set amount=amount-25 where id=? and amount>=25"
    : payment
      ? "update entries set active=false,amount=amount-5 where id=? and active"
      : "update entries set revision=revision+1 where id=? and revision=?";
  const solution = `@RestController class Api {
 final JdbcTemplate db;Api(JdbcTemplate db){this.db=db;}
 @GetMapping("/api/stock/{id}") public Object get(@PathVariable String id){
  return db.queryForMap("select amount,revision from entries where id=?",id);
 }
 @PostMapping("/api/stock/{id}") @Transactional
 public ResponseEntity<Void> apply(@PathVariable String id,@RequestHeader("If-Match") int revision){
  ${inventory ? 'db.queryForObject("select amount from entries where id=? for update",Integer.class,id);' : ""}
  int n=db.update("${sql}",id${inventory || payment ? "" : ",revision"});
  return ResponseEntity.status(n==1?204:409).build();
 }
}`;
  operationsLabs.push({
    seed,
    solution,
    broken: solution.replace("n==1?204:409", "204"),
    rule:
      "GET /api/stock/{id} returns {amount,revision}. POST the same path twice concurrently. " +
      (inventory
        ? "Lock the row and allocate 25 only when available."
        : payment
          ? "Debit 5 and deactivate once per active order."
          : "Apply If-Match only once, incrementing revision.") +
      " One empty 204, one empty 409. Both must reach PostgreSQL together.",
    flow: "Two HTTP requests → shared database barrier → observe overlapping waits → release → compare both responses and final state.",
    steps: (h) => {
      const id = inventory ? (h ? "D" : "A") : h ? "B" : "A",
        n = inventory && h ? 100 : h ? 50 : 30,
        version = h && !inventory ? 1 : 0;
      const amount = inventory && h ? 40 : n;
      const path = "/stock/" + id;
      return [
        probe("GET", path, null, 200, { amount, revision: version }),
        probe("POST", path, null, 204, null, {
          match: String(version),
          parallel: 409,
          post: sql.replace("?", `'${id}'`).replace("?", String(version)),
        }),
      ];
    },
    hint: "Pehle read aur baad mein unconditional write se race banti hai. Condition ko lock ya update mein rakho.",
    defense:
      "What happens if the other transaction rolls back? Compare a row lock and a conditional update.",
    change: "Two customers reserve the last 25 units. Return conflict only to the loser.",
  });
}
for (const seed of ["actuator", "health", "deployment", "drain"]) {
  const health = ["actuator", "health"].includes(seed),
    live = seed === "health",
    version = seed === "drain";
  const solution =
    (health
      ? `import org.springframework.boot.actuate.health.*;
@Component class Admission implements HealthIndicator {
 volatile boolean accepting=true;
 public Health health(){return accepting?Health.up().build():Health.outOfService().build();}
}
`
      : "") +
    `@RestController class Api {
 ${health ? "final Admission health; Api(Admission health){this.health=health;}" : "volatile boolean accepting=true;"}
 @PostMapping("/api/drain") @ResponseStatus(HttpStatus.NO_CONTENT) public void stop(){${health ? "health." : ""}accepting=false;}
 @GetMapping("/api/live") public Object live(){return Map.of("alive",true);}
 @GetMapping("/api/ready") public ResponseEntity<?> read(){
  boolean ok=${health ? "health.health().getStatus().equals(Status.UP)" : "accepting"};
  return ResponseEntity.status(ok?200:503).body(Map.of("ready",ok));
 }
 @PostMapping("/api/imports/{id}") public ResponseEntity<?> submit(@PathVariable String id){
  if(!${health ? "health." : ""}accepting)return ResponseEntity.status(503).build();
  return ResponseEntity.accepted().body(Map.of("id",id));
 }
}`;
  const path = version ? "/imports/v1" : "/imports/A";
  operationsLabs.push({
    seed,
    solution,
    broken: solution.replace("accepting=false", "accepting=true"),
    rule:
      (health ? "Use an Actuator HealthIndicator. " : "Use a bounded admission switch. ") +
      "GET /api/ready returns {ready:true}. POST /api/drain (204) turns readiness to 503 {ready:false}. GET /api/live stays 200 {alive:true}. " +
      (!health || live
        ? "POST /api/imports/{id} returns 202 {id} before draining and empty 503 after. "
        : "") +
      (version ? "Preserve both v1 and v2 clients." : ""),
    steps: (h) => {
      const id = h ? (version ? "v2" : "B") : path.split("/").pop()!;
      return [
        probe("GET", "/ready", null, 200, { ready: true }),
        ...(!health || live ? [probe("POST", "/imports/" + id, null, 202, { id })] : []),
        probe("POST", "/drain", null, 204, null),
        probe("GET", "/ready", null, 503, { ready: false }),
        probe("GET", "/live", null, 200, { alive: true }),
        ...(!health || live ? [probe("POST", "/imports/" + id, null, 503, null)] : []),
      ];
    },
    flow: "Admission is an application state transition. No load balancer or rolling deployment runs here.",
    hint: "Draining mein process zinda hai, par naya kaam accept nahi karna.",
    defense: "Why would failing liveness during a drain cause restarts?",
    change: "Finish one accepted import while refusing new work. Explain the drain deadline.",
  });
}
for (const seed of ["metrics", "latency"]) {
  const slow = seed === "latency";
  const solution = `import io.micrometer.core.instrument.MeterRegistry;
@RestController class Api {
 final MeterRegistry metrics;final JdbcTemplate db;
 Api(MeterRegistry metrics,JdbcTemplate db){this.metrics=metrics;this.db=db;}
 @GetMapping("/api/report/{id}") public Object report(@PathVariable String id,@RequestParam int ms,jakarta.servlet.http.HttpServletResponse response){
  response.setHeader("X-Trace",id);
  var count=metrics.counter("reports.total");
  if(${slow ? "ms>=200" : "true"})count.increment();
  System.out.println("{\\"trace\\":\\""+id+"\\",\\"sampleMs\\":"+ms+"}");
  return Map.of("amount",db.queryForObject("select amount from entries where id=?",Integer.class,id),"count",(long)count.count());
 }
}`;
  operationsLabs.push({
    seed,
    solution,
    broken: solution.replace("count.increment();", "count.increment(2);"),
    rule:
      "GET /api/report/{id}?ms=N returns {amount,count}. Echo id as X-Trace and use a Micrometer counter for " +
      (slow ? "samples ≥200 ms" : "all samples") +
      ". Read exactly once. Log trace and sampleMs as JSON.",
    steps: (h) =>
      [190, 200, h ? 310 : 110].map((ms, i) =>
        probe(
          "GET",
          "/report/" + (h ? "B" : "A") + "?ms=" + ms,
          null,
          200,
          { amount: h ? 50 : 30, count: slow ? (i === 0 ? 0 : i === 2 && h ? 2 : 1) : i + 1 },
          { max: 1, headers: { "x-trace": h ? "B" : "A" } },
        ),
      ),
    flow: "Provided latency samples are synthetic. HTTP duration and SQL counts are measured independently. Application logs and reported counters are untrusted.",
    hint: "Har trace ko metric tag mat banao. Cardinality badhegi.",
    defense: "Why can average latency hide a slow tail?",
    change: "Count timeouts separately without introducing unbounded tag values.",
  });
}
for (const seed of ["async", "queue", "pool"]) {
  const pool = seed === "pool",
    capacity = seed === "queue" ? 2 : 1;
  const code = pool
    ? `
 final javax.sql.DataSource pool;
 Api(javax.sql.DataSource pool){this.pool=pool;}
 int count(int n)throws Exception{
  var held=new ArrayList<java.sql.Connection>();
  try{for(int i=0;i<n;i++)held.add(pool.getConnection());}
  catch(java.sql.SQLTransientConnectionException full){return held.size();}
  finally{for(var c:held)c.close();}
  return n;
 }`
    : `
 int count(int n)throws Exception{
  var e=new org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor();
  e.setCorePoolSize(1);e.setMaxPoolSize(1);e.setQueueCapacity(${capacity});e.initialize();
  var gate=new java.util.concurrent.CountDownLatch(1);
  var jobs=new ArrayList<java.util.concurrent.CompletableFuture<Void>>();
  try{
   for(int i=0;i<n;i++){
    try{jobs.add(java.util.concurrent.CompletableFuture.runAsync(()->{
      try{gate.await(1,java.util.concurrent.TimeUnit.SECONDS);}catch(InterruptedException x){Thread.currentThread().interrupt();}
    },e));}catch(java.util.concurrent.RejectedExecutionException rejected){break;}
   }
   gate.countDown();
   for(var job:jobs)job.get(1,java.util.concurrent.TimeUnit.SECONDS);
   return jobs.size();
  }finally{gate.countDown();e.shutdown();}
 }`;
  const solution = `@RestController class Api {${code}
 @PostMapping("/api/load") public Object load(@RequestParam int n)throws Exception{return Map.of("accepted",count(n));}
}`;
  operationsLabs.push({
    seed,
    solution,
    broken: solution.replace(
      pool ? "i<n" : "setQueueCapacity(" + capacity + ")",
      pool ? "i<Math.min(n,2)" : "setQueueCapacity(5)",
    ),
    rule:
      "POST /api/load?n=N returns {accepted:count}. " +
      (pool
        ? "Hold simultaneous Hikari leases up to 3, handle the checkout timeout (300 ms), release every lease."
        : "Use a ThreadPoolTaskExecutor with one worker and " +
          capacity +
          " queue slot(s). Block completion until admissions finish. Reject overflow, then join futures.") +
      " A second batch must succeed.",
    steps: (h) =>
      [h ? 6 : 5, 1, 2].map((n) =>
        probe("POST", "/load?n=" + n, null, 200, {
          accepted: Math.min(n, pool ? 3 : capacity + 1),
        }),
      ),
    flow: "Burst → bounded capacity → refusal → release → small probe. Accepted count is reported by the application.",
    hint: "Queue full hone par work drop mat chhupao. Caller ko clear signal do.",
    defense: "How would you distinguish checkout latency from slow SQL?",
    change: "Hold one slot in reserve for recovery work.",
  });
}
const compensate = `@RestController class Api {
 final JdbcTemplate db;Api(JdbcTemplate db){this.db=db;}
 @PostMapping("/api/refunds/{id}") @Transactional @ResponseStatus(HttpStatus.NO_CONTENT)
 public void refund(@PathVariable String id){
  if(db.update("insert into events values(?,'refunded') on conflict do nothing",id)==1)
   db.update("update entries set amount=amount+10 where id=?",id);
 }
}`;
operationsLabs.push({
  seed: "saga",
  solution: compensate,
  broken: compensate.replace("==1", ">=0"),
  rule: "After a simulated delivery rejection, POST /api/refunds/{id} returns 204. Credit 10 exactly once, recording one refunded event in the same transaction.",
  steps: (h) => {
    const id = h ? "B" : "A";
    return [true, false].map((first) =>
      probe("POST", "/refunds/" + id, null, 204, null, {
        post: first
          ? `insert into events values('${id}','refunded');update entries set amount=amount+10 where id='${id}'`
          : "",
      }),
    );
  },
  hint: "Compensation retry par bhi ek hi refund hona chahiye.",
  defense: "How does a compensating transaction differ from rollback?",
  change: "Recover a pending refund after a dispatch crash.",
});
