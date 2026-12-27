import { probe, type Lab } from "./scenario.js";
export const delivery: Lab[] = [];
export const redis = `
class LocalCache {
 static String command(String request)throws Exception {
  try(var s=new java.net.Socket()){
   s.connect(new java.net.InetSocketAddress("127.0.0.1",6379),150);s.setSoTimeout(200);
   s.getOutputStream().write((request+"\\r\\n").getBytes());
   var reader=new java.io.BufferedReader(new java.io.InputStreamReader(s.getInputStream()));
   String reply=reader.readLine();
   if(reply.startsWith("-"))throw new IllegalStateException(reply);
   return reply.equals("$-1")?null:reply.startsWith("$")?reader.readLine():reply;
  }
 }
}
`;
for (const seed of ["cache", "redis", "invalidate", "catalogue"]) {
  const local = seed === "cache",
    factor = seed === "catalogue" ? 2 : 1,
    delta = seed === "invalidate" ? 5 : 1;
  const solution =
    (local
      ? `import org.springframework.cache.annotation.*;
@Configuration @EnableCaching class Setup {}
`
      : redis) +
    `
@Service class Prices {
 final JdbcTemplate db;
 Prices(JdbcTemplate db){this.db=db;}
 ${local ? '@Cacheable(cacheNames="prices",sync=true)' : ""}
 public synchronized int price(){
  ${local ? "" : 'String key="r:team-a:A";try{String v=LocalCache.command("GET "+key);if(v!=null)return Integer.parseInt(v);}catch(Exception unavailable){return load();}'}
  int amount=load();
  ${local ? "" : 'try{LocalCache.command("SET "+key+" "+amount+" EX 60");}catch(Exception ignored){/* DB remains authoritative */}'}
  return amount;
 }
 int load(){return db.queryForObject("select amount from entries where id='A'",Integer.class)*${factor};}
 ${local ? '@CacheEvict(cacheNames="prices")' : ""}
 public synchronized void raise()throws Exception {
  db.update("update entries set amount=amount+${delta} where id='A'");
  ${local ? "" : 'LocalCache.command("DEL r:team-a:A");'}
 }
}
@RestController class Api {
 final Prices p;Api(Prices p){this.p=p;}
 @GetMapping("/api/price") public Object get(){return Map.of("amount",p.price());}
 @PostMapping("/api/raise") @ResponseStatus(HttpStatus.NO_CONTENT) public void raise()throws Exception{p.raise();}
}`;
  delivery.push({
    seed,
    solution,
    starter: local ? undefined : redis + "// Implement Prices and Api",
    broken: solution.replace(
      local ? '@CacheEvict(cacheNames="prices")' : 'LocalCache.command("DEL r:team-a:A");',
      "",
    ),
    rule: `GET /api/price returns {amount: A.amount × ${factor}}. First call reads once, repeat reads zero. POST /api/raise adds ${delta} to A (204). Evict after commit and refill on next read. ${local ? "Use Spring caching with synchronized fills." : "Store the decimal result in Redis r:team-a:A for at most 60 s. LocalCache supports inline commands on fixed keys."}`,
    flow: "Read → cache lookup → PostgreSQL on miss → fill. Write → commit → invalidate. Inspect read counts and repeat after a write.",
    steps: (h) => {
      const a = h ? 70 : 30;
      const read = (value: number, max: number) =>
        probe(
          "GET",
          "/price",
          null,
          200,
          { amount: value * factor },
          { max, cache: local ? undefined : String(value * factor) },
        );
      return [
        read(a, 1),
        read(a, 0),
        probe("POST", "/raise", null, 204, null, {
          post: `update entries set amount=amount+${delta} where id='A'`,
          cache: local ? undefined : null,
        }),
        read(a + delta, 1),
      ];
    },
    hint: "Commit se pehle key hataoge toh purani value phir bhar sakti hai.",
    defense:
      "When can a concurrent fill survive invalidation? Compare version keys with a short TTL.",
    change: "Keep the read available during a cache outage. Explain how to bound parallel misses.",
  });
}
export const wire = `import org.apache.kafka.clients.producer.*;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.*;
class Wire {
 static final String url=System.getProperty("course.broker");
 static void send(String topic,String value)throws Exception{
  try(var producer=new KafkaProducer<String,String>(Map.of("bootstrap.servers",url,"acks","all","max.block.ms",1500),new StringSerializer(),new StringSerializer())){
   producer.send(new ProducerRecord<>(topic,0,"order",value)).get(2,java.util.concurrent.TimeUnit.SECONDS);
  }
 }
 static KafkaConsumer<String,String> open(){
  var c=new KafkaConsumer<String,String>(Map.of("bootstrap.servers",url,"group.id","notify","enable.auto.commit",false,"auto.offset.reset","earliest"),new StringDeserializer(),new StringDeserializer());
  c.assign(List.of(new TopicPartition("dispatch",0)));
  return c;
 }
}
`;
for (const seed of ["events", "kafka", "poison", "redelivery", "refund"]) {
  const publish = seed === "events",
    dead = seed === "poison",
    kind = seed === "refund" ? "refund" : seed === "redelivery" ? "receipt" : "sent";
  const delta = seed === "refund" ? 5 : seed === "redelivery" ? 2 : 1;
  const solution =
    wire +
    `
@RestController class Api {
 ${
   publish || dead
     ? "final JdbcTemplate db;Api(JdbcTemplate db){this.db=db;}"
     : `final JdbcTemplate db;final org.springframework.transaction.support.TransactionTemplate tx;
 Api(JdbcTemplate db,org.springframework.transaction.support.TransactionTemplate tx){this.db=db;this.tx=tx;}`
 }
 @PostMapping("/api/process/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
 public void run(@PathVariable String id)throws Exception{
  ${
    publish
      ? `if(db.update("insert into events values(?,'pending') on conflict do nothing",id)==1){
   Wire.send("dispatch",id);
   db.update("update events set kind='sent' where id=?",id);
  }`
      : `try(var c=Wire.open()){
   for(var r:c.poll(java.time.Duration.ofMillis(1700))){
    ${
      dead
        ? 'if(!r.value().matches("[A-Z]"))Wire.send("dead","REJECT");'
        : `tx.executeWithoutResult(status->{if(db.update("insert into events values(?,'${kind}') on conflict do nothing",r.value())==1)
      db.update("update entries set amount=amount+${delta} where id=?",r.value());});`
    }
   }
   c.commitSync();
  }`
  }
 }
}`;
  delivery.push({
    seed,
    solution,
    starter: wire + "// Implement the POST handler using Wire.",
    broken: publish
      ? solution.replace('Wire.send("dispatch",id);', "")
      : dead
        ? solution.replace('"REJECT"', '"IGNORED"')
        : solution.replace("==1", ">=0"),
    rule:
      "POST /api/process/{id} returns 204. " +
      (publish
        ? "Create pending event, publish ID once to dispatch partition 0, mark sent after acknowledgement. Replay the POST without duplicating."
        : dead
          ? "Poll the malformed dispatch record. Send REJECT to dead partition 0 then commit the notify offset. No database changes."
          : `Poll dispatch partition 0 as notify. Two records carry the same ID. Insert one events row (kind ${kind}), increase that entry by ${delta} exactly once and commit offsets after processing.`),
    flow: "Wire connects to one local KRaft broker with two partitions. Inspect topic:offset:value and committed rows. The observer masks malformed values.",
    steps: (h) => {
      const id = h ? "B" : "A",
        path = "/process/" + id;
      const broker = publish
        ? "dispatch:0:" + id
        : dead
          ? "dispatch:0:?\ndead:0:REJECT"
          : `dispatch:0:${id}\ndispatch:1:${id}`;
      return [
        probe("POST", path, null, 204, null, {
          broker,
          ...(!publish ? {offset:dead ? 1 : 2} : {}),
          post: dead
            ? ""
            : `insert into events values('${id}','${kind}');` +
              (publish ? "" : `update entries set amount=amount+${delta} where id='${id}'`),
        }),
        ...(publish ? [probe("POST", path, null, 204, null, { broker })] : []),
      ];
    },
    hint: "Offset aur business ID alag hain. Crash ke baad same ID dobara aa sakti hai.",
    defense: "Where can a crash separate acknowledgement, local commit and offset advancement?",
    change:
      "Process a replay after a crash. Make the debit and deduplication atomic, then describe how pending rows are retried.",
  });
}
