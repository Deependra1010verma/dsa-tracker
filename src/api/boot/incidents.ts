import { probe, type Lab } from "./scenario.js";
export const detailsSchema = `create table lines(id int primary key, parent varchar(64) not null references entries);
insert into lines values(1,'A'),(2,'A'),(3,'C');
`;
export const line = `package api;
import jakarta.persistence.*;
@Entity @Table(name="lines")
public class Line {
 @Id public int id;
 @ManyToOne(fetch=FetchType.LAZY)
 @JoinColumn(name="parent")
 public Entry receipt;
}
`;
const incident = `@RestController class Api {
 private final Entries rows;
 Api(Entries rows){this.rows=rows;}
 @GetMapping("/api/summary")
 @Transactional(readOnly=true)
 public Object report(@RequestHeader("X-Owner") String owner){
  return rows.report(owner).stream().map(e->Map.of("id",e.id,"lines",e.lines.size())).toList();
 }
}`;
const query =
  '@Query("select e from Entry e left join fetch e.lines where e.owner=?1 order by e.id") List<Entry> report(String owner);';
export const incidents: Lab[] = ["fanout", "detached", "recursion"].map((seed) => ({
  seed,
  rule: "GET /api/summary lists [{id,lines}] for X-Owner in id order. Count children, including zero. Use one or two reads. Keep OSIV off.",
  solution: incident,
  repository: query,
  wrongRepo: seed === "recursion" ? query : query.replace(" left join fetch e.lines", ""),
  broken:
    seed === "detached"
      ? incident.replace("@Transactional(readOnly=true)", "")
      : seed === "recursion"
        ? incident.replace(/\.stream\(\).*\.toList\(\)/, "")
        : incident,
  steps: (h) => [
    probe(
      "GET",
      "/summary",
      null,
      200,
      [
        { id: "A", lines: h ? 3 : 2 },
        { id: "B", lines: 0 },
        { id: "D", lines: 0 },
      ],
      { max: 2 },
    ),
    probe("GET", "/summary", null, 200, [{ id: "C", lines: 1 }], { max: 2, owner: "team-b" }),
  ],
  hint: "Serializer se pehle session aur dono directions ka object graph check karo.",
  defense:
    "Compare fetch joins and grouped projections. Why can an open session conceal a query explosion?",
}));
const unique = `@RestController class Api {
 final JdbcTemplate db;
 Api(JdbcTemplate db){this.db=db;}
 @PostMapping("/api/enroll/{id}") public ResponseEntity<?> enroll(@PathVariable String id,@RequestHeader("X-Owner") String owner){
  try{db.update("insert into entries(id,owner,amount) values(?,?,0)",id,owner);}
  catch(org.springframework.dao.DuplicateKeyException e){return ResponseEntity.status(409).body(Map.of("code","exists"));}
  return ResponseEntity.status(201).body(Map.of("id",id));
 }
}`;
incidents.push({
  seed: "unique",
  rule: "POST /api/enroll/{id} creates a zero-balance account for X-Owner with 201 {id}. A duplicate must preserve the original row and return 409 {code:exists}.",
  solution: unique,
  broken: unique.replace(
    "org.springframework.dao.DuplicateKeyException",
    "IllegalArgumentException",
  ),
  steps: (h) => {
    const id = h ? "S" : "J";
    return [
      probe("POST", "/enroll/" + (h ? "B" : "A"), null, 409, { code: "exists" }),
      probe(
        "POST",
        "/enroll/" + id,
        null,
        201,
        { id },
        { post: "insert into entries values('" + id + "','team-a',0,0,true)" },
      ),
    ];
  },
  hint: "Database constraint aur Spring exception translation ka relation dekho.",
  defense: "Why is checking existence before insertion insufficient?",
});
export function data(key: string, hidden: boolean) {
  if (key === "allocation" && hidden) return "update entries set amount=40 where id='D';";
  if (key === "spring-interview")
    return "alter table events add constraint dispatch_failure check(id<>'FAIL');";
  if (key === "audit")
    return (
      "insert into events values('A','pending'),('C','delivered'),('B','" +
      (hidden ? "pending" : "delivered") +
      "');"
    );
  return ["fanout", "detached", "recursion"].includes(key)
    ? detailsSchema + (hidden ? "insert into lines values(4,'A');" : "")
    : "";
}
