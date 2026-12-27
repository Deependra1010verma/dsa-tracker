import { type Lab, probe } from "./scenario.js";
import { capstone } from "./capstone.js";
export function services(): Lab[] {
  const items: Lab[] = [];
  const projection = `@RestController class Api {
 final Entries rows;
 Api(Entries rows){this.rows=rows;}
 @GetMapping("/api/receipts") public List<String> read(@RequestHeader("X-Owner") String owner,@RequestParam int min,@RequestParam int page){
  return rows.page(owner,min,org.springframework.data.domain.PageRequest.of(page,2));
 }
}`;
  for (const [key, path, extra, order] of [
    ["pagination", "receipts", "", "asc"],
    ["repositories", "reports", "", "asc"],
    ["products", "products", " and e.active=true", "desc"],
    ["library", "reservations", " and e.active=true", "asc"],
  ]) {
    const query =
      '@Query("select e.id from Entry e where e.owner=?1 and e.amount>=?2' +
      extra +
      " order by e.id " +
      order +
      '") List<String> page(String owner,int min,Pageable page);';
    items.push({
      seed: key,
      rule:
        "GET /api/" +
        path +
        "?min=40&page=0 returns a JSON array of IDs for X-Owner, amount ≥ min" +
        (extra ? ", active only" : "") +
        ". Sort by id " +
        order +
        ", two per zero-based page. Use one SELECT. " +
        (key === "library" ? "Amount represents days remaining." : ""),
      solution: projection.replace("receipts", path),
      broken: projection.replace("receipts", path),
      repository: query,
      wrongRepo: query.replace("e.amount>=", "e.amount<"),
      steps: (h) =>
        [0, 1, 2].map((page) => {
          const ids = (h ? ["A", "B"] : ["B"]).concat(extra ? [] : ["D"]);
          if (order === "desc") ids.reverse();
          return probe(
            "GET",
            "/" + path + "?min=" + (h ? 45 : 40) + "&page=" + (page === 2 ? 0 : page),
            null,
            200,
            page === 2 ? ["C"] : ids.slice(page * 2, page * 2 + 2),
            { max: 1, owner: page === 2 ? "team-b" : "team-a" },
          );
        }),
      hint: "Owner aur minimum ka filter pagination se pehle lagao.",
      defense:
        "Compare scalar projection and loading full entities. Why is stable sorting required?",
    });
  }
  const transaction = `@Service class Orders {
 private final JdbcTemplate db;
 Orders(JdbcTemplate db){this.db=db;}
 @Transactional public void debit(String id,int n){
 db.update("update entries set amount=amount-? where id=?",n,id);
 if(n>10)throw new IllegalStateException();
 }
}
@RestController class Api {
 final Orders orders;
 Api(Orders orders){this.orders=orders;}
 @PostMapping("/api/orders/{id}") public ResponseEntity<?> place(@PathVariable String id,@RequestParam int n){
 try{orders.debit(id,n);return ResponseEntity.ok(Map.of("status","placed"));}
 catch(IllegalStateException e){return ResponseEntity.status(409).body(Map.of("status","rejected"));}
 }
}`;
  const audit =
    `@Service class Audit {
 private final JdbcTemplate db;
 Audit(JdbcTemplate db){this.db=db;}
 @Transactional(propagation=Propagation.REQUIRES_NEW)
 public void record(String id){db.update("insert into events values(?,'declined')",id);}
}
` +
    transaction
      .replace(
        "Orders(JdbcTemplate db){this.db=db;}",
        "final Audit audit; Orders(JdbcTemplate db,Audit audit){this.db=db;this.audit=audit;}",
      )
      .replace(
        "if(n>10)throw new IllegalStateException();",
        "if(n>10){audit.record(id);throw new IllegalStateException();}",
      );
  const ledger = `@RestController class Api {
 final JdbcTemplate db;
 Api(JdbcTemplate db){this.db=db;}
 @GetMapping("/api/audit") public Object inspect(java.security.Principal principal){
 return db.queryForList("select e.id, coalesce(v.kind,'unknown') as state from entries e left join events v on e.id=v.id where e.owner=? order by e.id",principal.getName());
 }
}`;
  items.push({
    seed: "audit",
    rule: "GET /api/audit returns an array of {id,state} for the authenticated test principal in id order. Use one read. Report the event kind or unknown when no event remains. Preserve all records.",
    solution: ledger,
    broken: ledger.replace("left join", "inner join"),
    steps: (h) => [
      probe(
        "GET",
        "/audit",
        null,
        200,
        [
          { id: "A", state: "pending" },
          { id: "B", state: h ? "pending" : "delivered" },
          { id: "D", state: "unknown" },
        ],
        { max: 1 },
      ),
      probe("GET", "/audit", null, 200, [{ id: "C", state: "delivered" }], {
        max: 1,
        owner: "team-b",
      }),
    ],
    hint: "Deleted job ka matlab successful delivery nahi hai.",
    defense: "How would durable delivery history change reconciliation after queue cleanup?",
  });
  for (const key of ["service", "transactions", "propagation", "proxy"]) {
    const independent = ["propagation", "proxy"].includes(key);
    const code = independent ? audit : transaction;
    const self = transaction.replace(
      "@Transactional public void debit",
      "public void debit(String id,int n){this.write(id,n);}\n @Transactional public void write",
    );
    items.push({
      seed: key,
      rule:
        "POST /api/orders/{id}?n=3 debits n units without changing revision and returns 200 {status:placed}. If n>10, simulate rejection after writing, roll back and return 409 {status:rejected}." +
        (independent
          ? " Preserve a declined event with the same id in its own transaction."
          : " Do not record events.") +
        (key === "transactions"
          ? " Restrict the debit to the synthetic X-Owner. Return 404 with an empty body for an absent or foreign entry."
          : ""),
      solution: key === "transactions"
        ? code.replace("debit(String id,int n)", "debit(String id,int n,String owner)")
          .replace('db.update("update entries set amount=amount-? where id=?",n,id);',
            'if(db.update("update entries set amount=amount-? where id=? and owner=?",n,id,owner)!=1)throw new NoSuchElementException();')
          .replace('@RequestParam int n){', '@RequestParam int n,@RequestHeader("X-Owner") String owner){')
          .replace("orders.debit(id,n);","orders.debit(id,n,owner);")
          .replace("catch(IllegalStateException e)","catch(NoSuchElementException e){return ResponseEntity.notFound().build();} catch(IllegalStateException e)")
        : code,
      broken: independent
        ? audit.replace("REQUIRES_NEW", "REQUIRED")
        : key === "transactions"
          ? self
          : code.replace("@Transactional", ""),
      steps: (h) => {
        const id = h ? "B" : "A",
          n = h ? 8 : 3;
        return [
          probe(
            "POST",
            "/orders/" + id + "?n=12",
            null,
            409,
            { status: "rejected" },
            {
              rollback: true,
              ...(key === "transactions" ? {minWrites:1} : {}),
              post: independent ? "insert into events values('" + id + "','declined')" : "",
            },
          ),
          probe(
            "POST",
            "/orders/" + id + "?n=" + n,
            null,
            200,
            { status: "placed" },
            { post: "update entries set amount=amount-" + n + " where id='" + id + "'" },
          ),
          ...(key === "transactions" && h ? [
            probe("POST","/orders/C?n=3",null,404,null),
            probe("POST","/orders/MISSING?n=3",null,404,null),
            probe("POST","/orders/C?n=3",null,200,{status:"placed"},{owner:"team-b",post:"update entries set amount=87 where id='C'"}),
          ] : []),
        ];
      },
      hint: "Proxy ke bahar se call aur same object ke andar call ka farq dekho.",
      defense:
        "Which writes survive an unchecked failure? Explain the second connection needed for independent auditing.",
    });
  }
  for(const delayed of [false,true]) {
    const status = delayed ? "corrected" : "adjusted";
    const path = delayed ? "/corrections" : "/adjustments";
    const signedDelta = delayed ? "-" : "+";
    const change = `@Service class ReceiptChanges {
 final JdbcTemplate db;ReceiptChanges(JdbcTemplate db){this.db=db;}
 @Transactional public void apply(String owner,List<String> ids,int amount) {
  for(var id:ids){
    if(db.update("update entries set amount=amount${signedDelta}? where id=? and owner=? and active${delayed?" and amount>=?":""}", amount,id,owner${delayed?",amount":""})!=1){
      ${delayed?'if(Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from entries where id=? and owner=? and active)",Boolean.class,id,owner)))throw new IllegalStateException("insufficient");':""}
      throw new NoSuchElementException();
    }
  }
 }
}
record ReceiptInput(@NotEmpty List<@NotBlank String> ids,@Positive int amount){}
@RestController class Api {
 final ReceiptChanges changes;Api(ReceiptChanges changes){this.changes=changes;}
 @PostMapping("/api${path}") ResponseEntity<?> apply(@RequestHeader("X-Owner") String owner,@Valid @RequestBody ReceiptInput input) {
  if(new HashSet<>(input.ids()).size()!=input.ids().size())return ResponseEntity.badRequest().build();
  try{changes.apply(owner,input.ids(),input.amount());return ResponseEntity.ok(Map.of("status","${status}"));}
  catch(NoSuchElementException error){return ResponseEntity.notFound().build();}
  ${delayed?'catch(IllegalStateException error){return ResponseEntity.status(409).body(Map.of("code","insufficient"));}':""}
 }
}`;
    items.push({
      seed:delayed?"receipt-correction":"receipt-batch",
      rule:"POST /api"+path+" accepts ids (a nonempty list of distinct receipt IDs) and amount (positive integer). "+
        (delayed?"Subtract the amount from":"Add the amount to")+
        " each active receipt owned by X-Owner. Test amounts fit the integer range. Stop at the first absent, inactive or foreign receipt and roll back prior writes. Preserve revisions and events. Return 200 with status="+status+", 404 with empty body on unavailable receipt, or 400 for invalid input. Use a service transaction so a later failure cannot leave a partial batch."+
        (delayed?" A correction cannot reduce a balance below zero. If an owned active receipt has insufficient balance, decline the entire batch with 409 {code:insufficient}.":""),
      solution:change,broken:change.replace("@Transactional public void apply","public void apply"),
      steps:h=>[
        probe("POST",path,{ids:["A",h?"C":"D"],amount:3},404,null,{minWrites:1,rollback:true}),
        ...(delayed?[probe("POST",path,{ids:h?["A","B"]:["B","A"],amount:h?55:37},409,{code:"insufficient"},{affectedWrites:1})]:[]),
        probe("POST",path,{ids:["A","B"],amount:h?7:2},200,{status},
          {post:"update entries set amount=amount"+signedDelta+(h?7:2)+" where id in ('A','B')"}),
        probe("POST",path,{ids:["C"],amount:1},200,{status},
          {owner:"team-b",post:"update entries set amount=amount"+signedDelta+"1 where id='C'"}),
        probe("POST",path,{ids:["A","A"],amount:3},400,null),
        ...(h?[probe("POST",path,{ids:["X"],amount:1},404,null)]:[]),
      ],
      hint:"Pehle owner aur active state ko update predicate mein rakho. Ek write ke baad doosra fail ho toh poora unit rollback karo.",
      defense:"Observe failed and successful committed effects from a connection outside the service transaction. The application may use sequential parameterized writes or a JDBC technique that observes the same outcome.",
    });
  }
  const test = `interface Fee {int cents(int n);}
@Component class Fixed implements Fee {public int cents(int n){return n>=100?0:5;}}
@RestController class Api {
 final Fee fee;Api(Fee fee){this.fee=fee;}
 @GetMapping("/api/quote") public Map<String,Integer> quote(@RequestParam int subtotal){return Map.of("total",subtotal+fee.cents(subtotal));}
}`;
  items.push({
    seed: "testing",
    rule: "GET /api/quote?subtotal=99 → 200 {total:104}. Charge 5 below 100, otherwise 0. Inject a Fee port. Write boundary assertions with a fake fee and MockMvc.",
    solution: test,
    broken: test.replace("n>=100", "n>100"),
    steps: (h) =>
      [h ? 21 : 99, 100, h ? 150 : 101].map((n) =>
        probe("GET", "/quote?subtotal=" + n, null, 200, { total: n + (n < 100 ? 5 : 0) }),
      ),
    hint: "Exactly 100 par charge ka test likho.",
    defense: "What does a fake prove that a controller test cannot?",
  });
  return [...items, ...capstone()];
}
