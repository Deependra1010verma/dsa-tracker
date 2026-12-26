import { checkoutSeeds } from "./catalog.js";
import { wire, redis } from "./delivery.js";
import { bearer } from "./advanced.js";
import { probe, type Lab } from "./scenario.js";

// Reuse the local identity boundary and wire adapters. The learner owns the
// complete business transaction and the two independently retryable stages.
const support =
  wire.slice(0, wire.indexOf("class Wire")) +
  bearer.replace("/api/dispatch/**", "/api/orders/**") +
  wire.slice(wire.indexOf("class Wire")) +
  redis;
export const checkout: Lab[] = checkoutSeeds.map((seed, index) => {
  const refund = index === 2,
    buffer = index === 1 ? 5 : 0;
  const kind = refund ? "credit" : "paid";
  const apply = refund ? "+" : "-";
  const delta = refund ? "amount+?<=100" : "amount-?>=" + buffer;
  const start = `
@RestController class Api {
 final JdbcTemplate db;
 final org.springframework.transaction.support.TransactionTemplate tx;
 Api(JdbcTemplate db,org.springframework.transaction.support.TransactionTemplate tx){
  this.db=db;this.tx=tx;
 }
`;
  const solution =
    support +
    start +
    `
 @GetMapping("/api/orders/stock")
 public ResponseEntity<?> stock(Principal p)throws Exception{
  if(!p.getName().equals("team-a"))return ResponseEntity.notFound().build();
  String v=LocalCache.command("GET r:team-a:A");
  if(v==null){
   v=db.queryForObject("select amount from entries where id='A'",Integer.class).toString();
   LocalCache.command("SET r:team-a:A "+v+" EX 60");
  }
  return ResponseEntity.ok(Map.of("stock",Integer.valueOf(v)));
 }
 @PostMapping("/api/orders/{id}")
 public ResponseEntity<Void> buy(Principal p,@PathVariable String id,@RequestParam int n)throws Exception{
  if(!p.getName().equals("team-a"))return ResponseEntity.notFound().build();
  if(n<=0||!id.matches("R[0-9]+"))return ResponseEntity.badRequest().build();
  int status=tx.execute(t->{
   if(db.update("insert into events values(?,?) on conflict do nothing",id,"${kind}"+n)==0)
    return db.queryForObject("select kind from events where id=?",String.class,id).equals("${kind}"+n)?200:409;
   if(db.update("update entries set amount=amount${apply}?,revision=revision+1 where id='A' and ${delta}",n,n)==0){
    t.setRollbackOnly();return 409;
   }
   if(n==13){t.setRollbackOnly();return 402;}
   db.update("insert into events values(?,'pending')","D"+id);
   return 201;
  });
  if(status==201)LocalCache.command("DEL r:team-a:A");
  return ResponseEntity.status(status).build();
 }
 @PostMapping("/api/orders/{id}/relay")
 public ResponseEntity<Void> relay(Principal p,@PathVariable String id,@RequestParam boolean interrupt)throws Exception{
  if(!p.getName().equals("team-a"))return ResponseEntity.notFound().build();
  if(db.queryForList("select id from events where id=? and kind='pending'","D"+id).isEmpty())return ResponseEntity.noContent().build();
  Wire.send("dispatch",id);
  if(interrupt)return ResponseEntity.status(503).build();
  db.update("update events set kind='sent' where id=?","D"+id);
  return ResponseEntity.noContent().build();
 }
 @PostMapping("/api/orders/notify")
 public ResponseEntity<Void> consume(Principal p,@RequestParam boolean interrupt){
  if(!p.getName().equals("team-a"))return ResponseEntity.notFound().build();
  try(var consumer=Wire.open()){
   for(var r:consumer.poll(java.time.Duration.ofMillis(1600))){
    db.update("insert into events values(?,'notified') on conflict do nothing","N"+r.value());
    if(interrupt)return ResponseEntity.status(503).build();
   }
   consumer.commitSync();
  }
  return ResponseEntity.noContent().build();
 }
}`;
  const name = refund
    ? "Refund returned stock without exceeding 100 units"
    : buffer
      ? "Reserve inventory while retaining at least five units"
      : "Reserve inventory without going below zero";
  const rule = `${name}. Use the supplied bearer policy and adapters. Only team-a may access stock A (other teams get empty 404).\nGET /api/orders/stock returns {stock:number}. Fill Redis r:team-a:A on miss for 60 s.\nPOST /api/orders/{id}?n=units accepts positive quantities for R followed by digits. Return empty 400 for invalid input, 409 for a stock limit or changed retry. Simulate a payment rejection at 13 with a real rollback (402).\nAtomically ${refund ? "add" : "deduct"} n, increment revision and insert events (id,${kind} followed by n) and (D+id,pending). Evict after commit (201). Identical replay returns 200.\nPOST /api/orders/{id}/relay publishes pending ID on dispatch partition 0 and marks sent.\nPOST /api/orders/notify reads as notify and inserts (N+id,notified) once before offset commit.\nBoth accept ?interrupt=true to stop after the first durable effect before acknowledgment (503). Retry with false to finish (204). All POST responses have empty bodies.`;
  return {
    seed,
    rule,
    solution,
    broken: solution.replace("if(status==201)", "if(status==402)"),
    starter:
      index === 0
        ? solution.replace("if(status==201)", "if(status==402)")
        : support + start + " // Implement stock, buy, relay and consume here.\n}",
    flow: "Bearer → owner → stock and synthetic payment → commit → evict → relay → duplicate Kafka records → one notification. Interruptions are controlled early returns. Compare the public sequence with actual committed rows.",
    hint: "Payment fail hui toh stock aur outbox dono rollback karo. Cache key sirf successful commit ke baad hatao.",
    defense:
      "Explain why a publish acknowledgement can be lost and how a durable notification key makes replay safe.",
    change: refund
      ? "Explain how to enforce the original sale quantity across partial returns."
      : "Keep five units for urgent orders, including during concurrent reservations.",
    steps: (h) => {
      const id = h ? "R27" : "R1",
        qty = h ? 4 : 2,
        stock = h ? 70 : 30,
        next = stock + (refund ? qty : -qty);
      const path = "/orders/" + id;
      const read = (n: number, max: number) =>
        probe("GET", "/orders/stock", null, 200, { stock: n }, { cache: String(n), max });
      const buy = (n: number, status: number, extra: Parameters<typeof probe>[5] = {}) =>
        probe("POST", path + "?n=" + n, null, status, null, extra);
      const record = "dispatch:0:" + id,
        twice = record + "\ndispatch:1:" + id;
      return [
        read(stock, 1),
        buy(qty, 404, { owner: "team-b" }),
        buy(0, 400),
        buy(13, 402, { rollback: true, cache: String(stock) }),
        buy(refund ? 101 - stock : stock - buffer + 1, 409),
        read(stock, 0),
        buy(qty, 201, {
          post: `update entries set amount=${next},revision=1 where id='A';insert into events values('${id}','${kind}${qty}'),('D${id}','pending')`,
          cache: null,
        }),
        buy(qty, 200),
        buy(qty + 1, 409),
        read(next, 1),
        probe("POST", path + "/relay?interrupt=true", null, 503, null, { broker: record }),
        probe("POST", path + "/relay?interrupt=false", null, 204, null, {
          broker: twice,
          post: `update events set kind='sent' where id='D${id}'`,
        }),
        probe("POST", "/orders/notify?interrupt=true", null, 503, null, {
          offset: -1,
          broker: twice,
          post: `insert into events values('N${id}','notified')`,
        }),
        probe("POST", "/orders/notify?interrupt=false", null, 204, null, {
          offset: 2,
          broker: twice,
        }),
      ];
    },
  };
});
