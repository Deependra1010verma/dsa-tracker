import { probe, type Lab, type Probe } from "./scenario.js";
const implementation = `record Payment(@NotBlank String id,@Positive int amount){}
record View(String id,int amount,int revision,boolean active){
 static View of(Entry r){return new View(r.id,r.amount,r.revision,r.active);}
}
@Service class Ledger {
 private final Entries rows;
 private final JdbcTemplate db;
 Ledger(Entries rows,JdbcTemplate db){this.rows=rows;this.db=db;}
 @Transactional public ResponseEntity<?> create(String owner, Payment p){
  int n=db.update("insert into entries(id,owner,amount) values(?,?,?) on conflict do nothing",p.id(),owner,p.amount());
  Entry r=rows.findById(p.id()).orElseThrow();
  if(!r.owner.equals(owner)||r.amount!=p.amount())return ResponseEntity.status(409).build();
  if(n==1)db.update("insert into events values(?,'pending')",p.id());
  return ResponseEntity.status(n==1?201:200).header("Location","/api/receipts/"+p.id()).body(View.of(r));
 }
 @Transactional public ResponseEntity<?> edit(String owner,String id,int revision,Integer amount){
  Entry r=rows.findById(id).orElseThrow();
  if(!r.owner.equals(owner))return ResponseEntity.notFound().build();
  if(r.revision!=revision)return ResponseEntity.status(409).build();
  if(amount==null)r.active=false;else r.amount=amount;
  rows.flush();
  return ResponseEntity.ok(View.of(r));
 }
}
@RestController @RequestMapping("/api") class Api {
 final Ledger ledger;final Entries rows;
 Api(Ledger ledger,Entries rows){this.ledger=ledger;this.rows=rows;}
 @PostMapping("/receipts") public ResponseEntity<?> create(@RequestHeader("X-Owner") String owner,@Valid @RequestBody Payment p){
  return ledger.create(owner,p);
 }
 @GetMapping("/receipts/{id}") public ResponseEntity<?> read(@RequestHeader("X-Owner") String owner,@PathVariable String id){
  return ResponseEntity.of(rows.findById(id).filter(r->r.owner.equals(owner)).map(View::of));
 }
 @PutMapping("/receipts/{id}") public ResponseEntity<?> edit(@RequestHeader("X-Owner") String owner,@PathVariable String id,@RequestHeader("If-Match") int revision,@RequestParam int amount){
  return ledger.edit(owner,id,revision,amount);
 }
 @DeleteMapping("/receipts/{id}") public ResponseEntity<?> cancel(@RequestHeader("X-Owner") String owner,@PathVariable String id,@RequestHeader("If-Match") int revision){
  return ledger.edit(owner,id,revision,null);
 }
 @GetMapping("/receipts") public List<String> search(@RequestHeader("X-Owner") String owner,@RequestParam int min,@RequestParam int page){
  return rows.page(owner,min,org.springframework.data.domain.PageRequest.of(page,2));
 }
 @GetMapping("/reconcile") public List<String> reconcile(@RequestHeader("X-Owner") String owner){
  return rows.pending(owner);
 }
 @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
 public ResponseEntity<?> invalid(){return ResponseEntity.badRequest().body(Map.of("code","invalid"));}
}`;
const repository = `@Query("select e.id from Entry e where e.owner=?1 and e.amount>=?2 order by e.id") List<String> page(String owner,int min,Pageable page);
 @Query(value="select id from entries join events using(id) where owner=?1 and kind='pending' order by id",nativeQuery=true) List<String> pending(String owner);`;
export function capstone(): Lab[] {
  const labs: Lab[] = [];
  for (const key of ["idempotency", "integration-tests", "version", "spring-interview"]) {
    const full = key === "spring-interview",
      edit = key === "version",
      retry = key === "idempotency";
    const intro =
      "Use X-Owner and globally unique IDs. Represent a receipt as {id,amount,revision,active}. ";
    const creation =
      "POST /api/receipts {id,amount} creates an active entry at revision 0 and one pending event. Return 201 with Location /api/receipts/{id}. Amount must be positive or return 400 {code:invalid}. ";
    const replay =
      "Repeat the same request for 200 with the original result. A different amount for that ID returns empty 409. ";
    const update =
      "PUT /api/receipts/{id}?amount=45 with If-Match revision returns 200 with the updated receipt and incremented version. Stale revision returns empty 409. DELETE with the current revision soft-cancels, returning 200 and the revised receipt. ";
    labs.push({
      seed: key,
      repository,
      rule:
        intro +
        (edit ? "" : creation) +
        (retry || full ? replay : "") +
        (edit || full ? update : "") +
        (full || key === "integration-tests"
          ? "GET /api/receipts/{id} returns the receipt or empty 404 for other owners. "
          : "") +
        (full
          ? "GET /api/receipts?min=0&page=0 lists owner IDs with amount ≥ min in ascending pages of two. GET /api/reconcile lists that owner's pending event IDs in ascending order. One read per list. Require a test principal for POST or return empty 401. A reserved FAIL id violates the dispatch constraint. Roll back creation and return 409 {code:dispatch}."
          : ""),
      solution: full
        ? implementation
            .replace(
              'create(@RequestHeader("X-Owner") String owner,',
              "create(java.security.Principal user,",
            )
            .replace(
              "return ledger.create(owner,p);",
              'if(user==null)return ResponseEntity.status(401).build();try{return ledger.create(user.getName(),p);}catch(org.springframework.dao.DataIntegrityViolationException failure){return ResponseEntity.status(409).body(Map.of("code","dispatch"));}',
            )
        : implementation,
      broken: edit
        ? implementation.replace("r.revision!=revision", "false")
        : retry
          ? implementation.replace("n==1?201:200", "201")
          : full
            ? implementation.replace("r.active=false", "r.active=true")
            : implementation.replace("if(n==1)db.update", "if(n==0)db.update"),
      steps: (hidden) => {
        const n = hidden ? 65 : 40,
          id = hidden ? "T" : "R",
          path = "/receipts/" + id;
        const image = (amount: number, revision: number, active = true) => ({
          id,
          amount,
          revision,
          active,
        });
        const post = (value: number, status: number, body: unknown, extra: Partial<Probe> = {}) =>
          probe("POST", "/receipts", { id, amount: value }, status, body, extra);
        if (edit) {
          const target = hidden ? "B" : "A",
            v = hidden ? 1 : 0;
          return [
            probe(
              "PUT",
              "/receipts/" + target + "?amount=" + n,
              null,
              200,
              { ...image(n, v + 1), id: target },
              {
                match: "" + v,
                post:
                  "update entries set amount=" +
                  n +
                  ",revision=revision+1 where id='" +
                  target +
                  "'",
              },
            ),
            probe("PUT", "/receipts/" + target + "?amount=18", null, 409, null, { match: "" + v }),
            probe(
              "DELETE",
              "/receipts/" + target,
              null,
              200,
              { ...image(n, v + 2, false), id: target },
              {
                match: "" + (v + 1),
                post:
                  "update entries set active=false,revision=revision+1 where id='" + target + "'",
              },
            ),
          ];
        }
        const list = [
          post(n, 201, image(n, 0), {
            headers: { location: "/api" + path },
            post:
              "insert into entries values('" +
              id +
              "','team-a'," +
              n +
              ",0,true);insert into events values('" +
              id +
              "','pending');",
          }),
          post(0, 400, { code: "invalid" }),
        ];
        if (retry || full) list.push(post(n, 200, image(n, 0)), post(n + 1, 409, null));
        if (!retry)
          list.push(
            probe("GET", path, null, 200, image(n, 0)),
            probe("GET", path, null, 404, null, { owner: "team-b" }),
          );
        if (full)
          list.push(
            probe(
              "POST",
              "/receipts",
              { id: "FAIL", amount: 5 },
              409,
              { code: "dispatch" },
              { rollback: true },
            ),
            probe("POST", "/receipts", { id: "N", amount: 5 }, 401, null, { owner: "" }),
            probe("GET", "/receipts?min=0&page=1", null, 200, ["D", id], { max: 1 }),
            probe("GET", "/reconcile", null, 200, [id], { max: 1 }),
            probe("PUT", path + "?amount=45", null, 200, image(45, 1), {
              match: "0",
              post: "update entries set amount=45,revision=1 where id='" + id + "'",
            }),
            probe("PUT", path + "?amount=12", null, 409, null, { match: "0" }),
            probe("DELETE", path, null, 200, image(45, 2, false), {
              match: "1",
              post: "update entries set active=false,revision=2 where id='" + id + "'",
            }),
          );
        return list;
      },
      hint: "Pehle unique key aur retry ka contract likho. Commit ke baad alag request se state dekho.",
      defense:
        "Explain how a lost acknowledgement differs from a conflicting update. Where should the transaction begin?",
    });
  }
  for (const key of ["reserve", "subscription"]) {
    const reserve = key === "reserve",
      base = reserve ? "/stock/" : "/subscriptions/";
    const code =
      `@RestController class Api {
 final Entries rows;Api(Entries rows){this.rows=rows;}
 @Transactional @PatchMapping("/api` +
      base +
      `{id}") public ResponseEntity<?> change(@PathVariable String id,@RequestHeader("X-Owner") String owner` +
      (reserve ? ",@RequestParam int units" : "") +
      `){
 var row=rows.findById(id).orElseThrow();
 if(!owner.equals(row.owner))return ResponseEntity.notFound().build();
 ` +
      (reserve
        ? "if(units<=0||units>row.amount)return ResponseEntity.status(409).build();row.amount-=units;"
        : "if(!row.active)return ResponseEntity.status(409).build();row.active=false;") +
      `
 rows.flush();return ResponseEntity.ok(Map.of("revision",row.revision));
 }
}`;
    labs.push({
      seed: key,
      rule:
        "PATCH /api" +
        base +
        "{id}" +
        (reserve
          ? "?units=5 reserves positive units from amount. Overdraft and nonpositive quantity"
          : " cancels an active subscription. Repeated cancellations") +
        " return empty 409. Wrong X-Owner returns empty 404. On success increment revision once and return 200 {revision:number}.",
      solution: code,
      broken: code.replace("row.owner", "owner"),
      steps: (h) => {
        const id = h ? "B" : "A",
          path = base + id + (reserve ? "?units=5" : "");
        return [
          probe(
            "PATCH",
            path,
            null,
            200,
            { revision: h ? 2 : 1 },
            {
              post:
                "update entries set revision=revision+1," +
                (reserve ? "amount=amount-5" : "active=false") +
                " where id='" +
                id +
                "'",
            },
          ),
          probe("PATCH", reserve ? base + id + "?units=1000" : path, null, 409, null),
          probe("PATCH", path, null, 404, null, { owner: "team-b" }),
        ];
      },
      hint: "Owner ka check mutation se pehle karo.",
      defense: "How would two concurrent requests observe an optimistic failure?",
    });
  }
  return labs;
}
