import { checkout } from "./checkout.js";
import { outages } from "./outage.js";
import { operationsLabs } from "./operations.js";
import { delivery } from "./delivery.js";
import { advanced } from "./advanced.js";
import { bootPilots } from "./catalog.js";
import { schema, imports, app, identity, main, repo, entry, checks } from "./project.js";
import { probe, seed, type Lab } from "./scenario.js";
import type { Spec } from "../execution/java.js";
import { incidents, line, data } from "./incidents.js";
import { services } from "./services.js";
const items: Lab[] = [];
const get = (path: string, body: unknown) => probe("GET", path, null, 200, body);
const ready =
  '@RestController class Api { @GetMapping("/api/ready") public Map<String,Object> read(){return Map.of("ready",true);} }';
items.push({
  seed: "boot",
  rule: "Start the embedded server. GET /api/ready must return 200 and JSON {ready:true}.",
  solution: ready,
  broken: ready.replace("ready", "wrong"),
  steps: (h) => [get("/ready" + (h ? "?probe=2" : ""), { ready: true })],
  hint: "Application ke package ke neeche controller scan hota hai.",
  defense: "Explain how scanning finds a controller and when embedded Tomcat starts.",
});
const adapter = `interface Port {String name();}
@Configuration class Wiring {
 @Bean Port local(){return ()->"local";}
 @Bean Port remote(){return ()->"remote";}
}
@RestController class Api {
 final Port port;
 Api(@Qualifier("local") Port port){this.port=port;}
 @GetMapping("/api/settlement") public Map<String,String> read(){return Map.of("provider",port.name());}
}`;
const ambiguous = adapter.replace('@Qualifier("local") ', "");
for (const [key, code, broken, rule] of [
  ["di", adapter, ambiguous, "Inject local by constructor qualifier despite a second Port."],
  [
    "profiles",
    ambiguous
      .replace("@Bean Port local", '@Bean @Profile("practice") Port local')
      .replace("@Bean Port remote", '@Bean @Profile("live") Port remote'),
    ambiguous.replaceAll("@Bean", '@Bean @Profile("live")'),
    "In the practice profile register only local. Reserve remote for live.",
  ],
  [
    "autoconfig",
    ambiguous.replace(
      "@Bean Port remote",
      "@Bean @org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean(Port.class) Port remote",
    ),
    ambiguous,
    "Make the remote fallback conditional on absence of a custom Port.",
  ],
  [
    "fallback",
    ambiguous
      .replace(
        "@Bean Port local",
        '@Bean @org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name="export.csv",havingValue="false") Port local',
      )
      .replace(
        "@Bean Port remote",
        '@Bean @org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name="export.csv",havingValue="true") Port remote',
      )
      .replace('return ()->"remote"', 'return ()->"csv"'),
    adapter.replace('Qualifier("local")', 'Qualifier("remote")'),
    "Return provider csv when export.csv is true. Fall back to local when false.",
  ],
  [
    "ports",
    ambiguous
      .replace("@Bean Port local", '@Bean @Profile("practice & !live") Port local')
      .replace("@Bean Port remote", '@Bean @Profile("live & !practice") Port remote'),
    adapter.replace('Qualifier("local")', 'Qualifier("mixed")'),
    "Select local for practice alone, remote for live alone. Exclude mixed profile combinations.",
  ],
] as const)
  items.push({
    seed: key,
    rule: rule + ' Sample GET /api/settlement → 200 {"provider":"local"}.',
    solution: code,
    broken,
    steps: (h) => [
      get("/settlement" + (h ? "?probe=2" : ""), {
        provider:
          h && ["profiles", "ports"].includes(key)
            ? "remote"
            : h && key === "fallback"
              ? "csv"
              : "local",
      }),
    ],
    hint: "Ek interface ke do beans hain. Selection clear karo.",
    defense: "When should a default bean back off instead of overriding an explicit choice?",
  });
const scope = `@Component @org.springframework.web.context.annotation.RequestScope
class Counter {int n; public int next(){return ++n;}}
@RestController class Api {
 private final Counter counter;
 Api(Counter counter){this.counter=counter;}
 @GetMapping("/api/count") public Map<String,Integer> count(){return Map.of("count",counter.next());}
}`;
items.push({
  seed: "beans",
  rule: "Use a request-scoped counter. Each GET /api/count returns 200 and {count:1}, including repeated calls.",
  solution: scope,
  broken: scope.replace("@org.springframework.web.context.annotation.RequestScope", ""),
  steps: (h) => Array.from({ length: h ? 3 : 2 }, () => get("/count", { count: 1 })),
  hint: "Singleton field sab requests mein share hota hai.",
  defense: "Explain why a scope proxy is required inside a singleton.",
});
const limit =
  `@RestController class Api {
 final int limit;
 Api(@Value("$` +
  "{course.limit}" +
  `") int limit){if(limit<1||limit>20)throw new IllegalArgumentException();this.limit=limit;}
 @GetMapping("/api/limit") public Map<String,Integer> read(@RequestParam(defaultValue="20") int size){return Map.of("size",Math.min(size,limit));}
}`;
for (const key of ["configuration", "budget"])
  items.push({
    seed: key,
    rule: "Read course.limit at startup (sample 3, varies per environment). Reject limits outside 1..20. GET /api/limit?size=8 returns 200 with size capped at that limit. Default requested size 20.",
    solution: limit,
    broken: limit.replace("course.limit", "missing.limit"),
    steps: (h) => [get("/limit?size=8", { size: h ? 7 : 3 }), get("/limit?size=1", { size: 1 })],
    hint: "Property ko startup par bind karo. Request size alag hai.",
    defense: "How would you verify invalid configuration before accepting traffic?",
  });
const mvc = `@RestController class Api {
 @GetMapping("/api/employees/{id}") public ResponseEntity<?> find(@PathVariable int id,@RequestParam(defaultValue="false") boolean detail){
 return ResponseEntity.ok().header("X-Region","local").body(Map.of("id",id,"detail",detail));}
}`;
items.push({
  seed: "mvc",
  rule: "GET /api/employees/{id}?detail=true → 200 {id:number, detail:boolean}, X-Region local. Default detail false.",
  solution: mvc,
  broken: mvc.replace("@GetMapping", "@PostMapping"),
  steps: (h) =>
    [
      get("/employees/" + (h ? 18 : 2) + "?detail=true", { id: h ? 18 : 2, detail: true }),
      get("/employees/9", { id: 9, detail: false }),
    ].map((p) => ({ ...p, headers: { "x-region": "local" } })),
  hint: "Path se id aur query se detail bind karo.",
  defense: "Which errors should be handled before a service call?",
});
const validation = `record Signup(@NotBlank String name,@Email @NotBlank String email){}
@RestController class Api {
 @PostMapping("/api/customers") public ResponseEntity<?> register(@Valid @RequestBody Signup in){
 return ResponseEntity.status(201).body(Map.of("customer",in.name().trim()));}
}
@RestControllerAdvice class Errors {
 @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,org.springframework.http.converter.HttpMessageNotReadableException.class})
 public ResponseEntity<?> bad(){return ResponseEntity.badRequest().body(Map.of("code","invalid"));}
}`;
for (const key of ["validation", "errors"])
  items.push({
    seed: key,
    rule: "POST /api/customers with nonblank name and valid email. Return 201 {customer:trimmedName}. Invalid fields or malformed JSON return 400 {code:invalid}.",
    solution: validation,
    broken:
      key === "validation"
        ? validation.replace("@Valid ", "")
        : validation.split("@RestControllerAdvice")[0],
    steps: (h) => [
      probe("POST", "/customers", { name: h ? " Dev " : " Ana ", email: "a@example.org" }, 201, {
        customer: h ? "Dev" : "Ana",
      }),
      probe(
        "POST",
        "/customers",
        h ? { name: "", email: "a@b.org" } : { name: "A", email: "bad" },
        400,
        { code: "invalid" },
      ),
      probe("POST", "/customers", "{", 400, { code: "invalid" }),
    ],
    hint: "JSON parsing aur validation alag failures hain.",
    defense: "Why do malformed JSON and constraint violations need distinct handlers?",
  });
export const labs = new Map(
  [
    ...items,
    ...advanced,
    ...delivery,
    ...operationsLabs,
    ...checkout,
    ...outages,
    ...services(),
    ...incidents,
  ].map((x) => [x.seed, x]),
);
export const programs = new Map<string, Spec>();
for (const [id, , , title] of bootPilots) {
  const lab = labs.get(id.slice(4));
  if (!lab) continue;
  const debug = id.startsWith("bug-"),
    step = lab.steps(false)[0],
    r = step.request;
  const extra = data(lab.seed, false),
    hasLines = extra.includes("table lines");
  const files = (code: string, broken = false) => ({
    ...(lab.seed === "spring-interview" || lab.seed === "audit"
      ? { "api/ExerciseIdentity.java": identity }
      : {}),
    ...(hasLines ? { "api/Line.java": line } : {}),
    "Main.java": main,
    "api/Application.java": app,
    "api/Entry.java": hasLines
      ? entry.replace(
          "@Id public",
          '@OneToMany(mappedBy="receipt") public java.util.List<Line> lines;\n @Id public',
        )
      : entry,
    "api/Entries.java": repo(broken ? (lab.wrongRepo ?? lab.repository) : lab.repository),
    "api/Api.java": imports + code,
    "api/Checks.java": checks(r.method, r.path, r.body, step.status, r.owner, r.match, lab.seed),
  });
  const starter = files(
    debug
      ? lab.broken
      : (lab.starter ?? "@RestController class Api {\n // Implement the HTTP contract here.\n}"),
    debug,
  );
  if (debug && lab.seed === "boot") {
    starter["api/Api.java"] = imports + lab.solution;
    starter["api/Application.java"] = app.replace(
      "@SpringBootApplication\n",
      '@SpringBootApplication(scanBasePackages="missing")\n',
    );
  }
  const input = JSON.stringify(r);
  programs.set(id, {
    brief: (debug ? "Diagnose and repair. " : "") + lab.rule,
    format:
      "Edit api/Api.java. Each send starts a fresh server. Protected tests can make several calls on one server.",
    sample: [r.method + " " + r.path + " " + r.body, step.status + " " + JSON.stringify(step.body)],
    starter: { files: starter, input },
    reference: files(lab.solution),
    checks: [[title, ""]],
    driver: "",
    hints: [lab.hint, lab.defense],
    review: {
      why: lab.defense,
      change: lab.change ?? "Explain which observable failure a regression test would catch.",
    },
    persistence: {
      schema: schema + seed(false) + extra,
      diagram:
        lab.flow ??
        "HTTP → MVC → service → repository → PostgreSQL. This path is illustrative. Inspect SQL for measured activity.",
      rule: lab.rule,
    },
    requests: lab.steps(false).map((p) => p.request),
    requestLabels: lab
      .steps(false)
      .map((p) =>
        p.expired
          ? "Expired token"
          : p.origin
            ? "Origin " + p.origin
            : p.session === "reuse"
              ? "Cookie only"
              : p.session === "csrf"
                ? "Cookie + CSRF"
                : p.session === "logout"
                  ? "Logout + CSRF"
                  : p.parallel
                    ? "Two simultaneous requests"
                    : p.request.owner || "Guest",
      ),
  });
}
