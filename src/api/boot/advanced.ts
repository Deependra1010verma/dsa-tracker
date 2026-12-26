import { probe, type Lab } from "./scenario.js";
export const advanced: Lab[] = [];
const accounts = `
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.access.prepost.PreAuthorize;
import java.security.Principal;

@Configuration @EnableMethodSecurity class Policy {
 @Bean InMemoryUserDetailsManager users(){
  var encoder=new BCryptPasswordEncoder();
  return new InMemoryUserDetailsManager(
   User.withUsername("team-a").password("{bcrypt}"+encoder.encode("practice")).roles("EDITOR").build(),
   User.withUsername("team-b").password("{bcrypt}"+encoder.encode("practice")).roles("READER").build());
 }
 @Bean SecurityFilterChain filterPolicy(HttpSecurity h)throws Exception{
  h.httpBasic(b->b.authenticationEntryPoint((r,s,e)->s.setStatus(401)))
    .exceptionHandling(e->e.accessDeniedHandler((r,s,x)->s.setStatus(403))
     .authenticationEntryPoint((r,s,x)->s.setStatus(401)));
  RULE
  return h.build();
 }
}
`;
const allow = "h.authorizeHttpRequests(a->a.anyRequest().authenticated());";
const endpoint = `@RestController class Api {
 @GetMapping("/api/reviews") public Object read(Principal p){return Map.of("user",p.getName());}
}`;
const viewer = (user: string) => ({ user });
const review = (user: string, status = 200) =>
  probe("GET", "/reviews", null, status, status === 200 ? viewer(user) : null, { owner: user });
const hint = "Pehle identity check karo, phir role aur record ke owner ko alag verify karo.";
const defense =
  "Which rejected call would expose an authorization regression even with a warm cache?";
const flow =
  "Gateway → Spring Security → principal → handler. Basic fixtures use team-a (EDITOR) or team-b (READER), password practice. Empty owner means anonymous.";
function secure(l: Lab) {
  advanced.push({
    flow,
    change:
      "Add an auditor who can read only inactive receipts. Defend where to enforce that rule.",
    ...l,
    starter: l.starter ?? accounts.replace("RULE", "// Define the access policy here."),
  });
}
for (const seed of ["security-filters", "security-testing", "delegation", "revocation"]) {
  const method = seed === "security-testing" || seed === "revocation";
  const role = seed === "delegation" || seed === "revocation" ? "READER" : "EDITOR";
  const solution =
    accounts.replace(
      "RULE",
      method
        ? allow
        : 'h.securityMatcher("/api/**").authorizeHttpRequests(a->a.anyRequest().hasRole("' +
            role +
            '"));',
    ) +
    (method
      ? endpoint.replace("@GetMapping", `@PreAuthorize("hasRole('${role}')") @GetMapping`)
      : endpoint);
  const ok = role === "EDITOR" ? "team-a" : "team-b",
    denied = ok === "team-a" ? "team-b" : "team-a";
  secure({
    seed,
    rule: `GET /api/reviews returns {user:principalName} only for ${role}. Use ${method ? "method authorization" : "a matching SecurityFilterChain"}. Return empty 401 to guests and empty 403 to the other role. Test both denials.`,
    solution,
    broken: solution
      .replace(role === "EDITOR" ? "hasRole('EDITOR')" : "hasRole('READER')", "isAuthenticated()")
      .replace('.hasRole("' + role + '")', ".authenticated()"),
    steps: (h) => [
      review(ok),
      ...(h ? [review("", 401), review(denied, 403)] : [review(denied, 403), review("", 401)]),
    ],
    hint,
    defense,
  });
}
export const bearer =
  accounts.slice(0, accounts.indexOf("  h.httpBasic")) +
  allow +
  `
  var key=new javax.crypto.spec.SecretKeySpec(System.getProperty("course.key").getBytes(),"HmacSHA256");
  var decoder=org.springframework.security.oauth2.jwt.NimbusJwtDecoder.withSecretKey(key).build();
  decoder.setJwtValidator(org.springframework.security.oauth2.jwt.JwtValidators.createDefaultWithIssuer("course"));
  h.oauth2ResourceServer(o->o.jwt(j->j.decoder(decoder)));
  h.csrf(c->c.ignoringRequestMatchers("/api/dispatch/**"));
  h.sessionManagement(m->m.sessionCreationPolicy(org.springframework.security.config.http.SessionCreationPolicy.STATELESS));
  return h.build();
 }
}
`;
for (const seed of ["security-boundary", "owner", "handoff"]) {
  const cache = seed === "owner",
    order = seed === "handoff";
  const solution =
    (order ? bearer : accounts.replace("RULE", allow)) +
    `
@RestController class Api {
 final JdbcTemplate sql;
 final Map<String,Integer> memo=new java.util.concurrent.ConcurrentHashMap<>();
 Api(JdbcTemplate sql){this.sql=sql;}
 ${order ? '@PostMapping("/api/dispatch/{id}") @Transactional' : '@GetMapping("/api/receipts/{id}")'}
 public ResponseEntity<?> read(Principal p,@PathVariable String id){
  String key=p.getName()+":"+id;
  ${cache ? 'if(memo.containsKey(key))return ResponseEntity.ok(Map.of("amount",memo.get(key)));' : ""}
  var values=sql.queryForList("select amount from entries where id=? and owner=?",Integer.class,id,p.getName());
  if(values.isEmpty())return ResponseEntity.notFound().build();
  ${cache ? "memo.put(key,values.get(0));" : ""}
  ${order ? "sql.update(\"insert into events values(?,'pending') on conflict do nothing\",id);" : ""}
  return ResponseEntity.ok(Map.of("amount",values.get(0)));
 }
}`;
  secure({
    seed,
    solution,
    ...(order
      ? {
          starter: bearer + "// Implement the authorized dispatch endpoint.",
          flow: "Local signed JWT → stateless resource server → owner check → transactional enqueue. Test an expired credential and a repeated delivery.",
        }
      : {}),
    broken: cache
      ? solution.replace('p.getName()+":"+id', "id")
      : order
        ? solution.replace("on conflict do nothing", "")
        : solution.replace(" and owner=?", "").replace(",id,p.getName()", ",id"),
    rule:
      (order
        ? "POST /api/dispatch/{id} queues one pending events row keyed by receipt ID even on replay. Accept bearer JWT only (issuer course, HS256 course.key). Use the subject as owner."
        : "GET /api/receipts/{id} " +
          (cache ? "must serve a repeated owner read without another database query." : "")) +
      " Return {amount} only for its owner. Hide other records with empty 404. Guest gets empty 401.",
    steps: (h) => {
      const id = h ? "B" : "A",
        path = (order ? "/dispatch/" : "/receipts/") + id,
        m = order ? "POST" : "GET",
        body = { amount: h ? 50 : 30 };
      return [
        probe(m, path, null, 200, body, {
          post: order ? `insert into events values('${id}','pending')` : undefined,
        }),
        probe(m, path, null, 200, body, { max: cache ? 0 : undefined }),
        probe(m, path, null, 404, null, { owner: "team-b" }),
        probe(m, path, null, 401, null, { owner: "" }),
        ...(order ? [probe(m, path, null, 401, null, { expired: true })] : []),
        probe(
          m,
          (order ? "/dispatch/" : "/receipts/") + "C",
          null,
          200,
          { amount: 90 },
          { owner: "team-b", post: order ? "insert into events values('C','pending')" : undefined },
        ),
      ];
    },
    hint,
    defense,
  });
}
for (const seed of ["identity", "csrf", "desk"]) {
  const logout = seed === "identity",
    write = seed === "desk" ? "/approve" : "/review";
  const solution =
    accounts.replace(
      "RULE",
      allow +
        `
  h.securityContext(c->c.requireExplicitSave(false));
  h.logout(l->l.logoutUrl("/api/logout").logoutSuccessHandler((q,s,a)->s.setStatus(204)));`,
    ) +
    `
@RestController class Api {
 @GetMapping("/api/reviews") public Object start(Principal p,org.springframework.security.web.csrf.CsrfToken token,jakarta.servlet.http.HttpServletResponse response){
  response.setHeader("X-CSRF-TOKEN",token.getToken()); return Map.of("user",p.getName());
 }
 @PostMapping("/api${write}") public Object save(Principal p){return Map.of("user",p.getName());}
}`;
  secure({
    seed,
    solution,
    broken: logout
      ? solution.replace('"/api/logout"', '"/api/end"')
      : solution.replace(
          "h.securityContext",
          'h.csrf(c->c.ignoringRequestMatchers("/api' + write + '"));h.securityContext',
        ),
    rule:
      "Start a session with Basic GET /api/reviews. Return {user:principalName} and X-CSRF-TOKEN from CsrfToken. " +
      (logout
        ? "Cookie-only GET must succeed until token-protected POST /api/logout (204), then return empty 401."
        : "POST /api" +
          write +
          " using the cookie requires X-CSRF-TOKEN. Return {user:principalName} or empty 403 without intent."),
    steps: (h) => {
      const user = h ? "team-b" : "team-a";
      return [
        review(user),
        ...(logout
          ? [
              probe("GET", "/reviews", null, 200, viewer(user), { session: "reuse" }),
              probe("POST", "/logout", null, 204, null, { session: "logout" }),
              probe("GET", "/reviews", null, 401, null, { session: "reuse", owner: "" }),
            ]
          : [
              probe("POST", write, null, 403, null, { session: "reuse" }),
              probe("POST", write, null, 200, viewer(user), { session: "csrf" }),
            ]),
      ];
    },
    hint: "Cookie automatically jaati hai. Write ka intent alag token se check karo.",
    defense: "How do logout, expiration and CSRF protection solve different problems?",
  });
}
for (const seed of ["cors", "preflight"]) {
  const pre = seed === "preflight";
  const solution =
    accounts.replace(
      "RULE",
      allow +
        `
  h.cors(c->c.configurationSource(r->{
   var cfg=new org.springframework.web.cors.CorsConfiguration();
   cfg.setAllowedOrigins(List.of("https://desk.example"));
   cfg.setAllowedMethods(List.of("GET"));return cfg;
  }));`,
    ) + endpoint;
  const call = (owner: string, ok: boolean) =>
    probe(
      pre ? "OPTIONS" : "GET",
      "/reviews",
      null,
      ok ? 200 : 403,
      ok ? (pre ? null : viewer(owner)) : "Invalid CORS request",
      {
        owner,
        origin: ok ? "desk" : "other",
        headers: ok ? { "access-control-allow-origin": "https://desk.example" } : {},
      },
    );
  secure({
    seed,
    solution,
    broken: solution.replace("https://desk.example", "*"),
    rule:
      "Use Spring CORS for GET /api/reviews. Permit only https://desk.example. " +
      (pre
        ? "Handle OPTIONS preflight for GET before authentication (empty 200)."
        : "Return {user:principalName} for an authenticated read.") +
      " Echo the allowed origin. Reject other origins with Spring’s 403 Invalid CORS request.",
    steps: (h) => [call(h ? "team-b" : "team-a", true), call("team-a", false)],
    hint: "Browser ka origin check aur user permission alag hain.",
    defense: "Why must preflight reach CORS handling before login?",
  });
}
const jwt = bearer + endpoint;
secure({
  seed: "jwt",
  flow: "This API verifies a synthetic access token. In the separate local OIDC reference, a client exchanges a code with PKCE and verifies the ID token against the issuer keys, audience, nonce and expiry. A session identifies the buyer. A role permits a type of action. The tenant check still limits which receipts can be read. Logout ends the provider session, but a previously issued bearer token may remain valid until expiry.",
  solution: jwt,
  broken: jwt.replace('createDefaultWithIssuer("course")', 'createDefaultWithIssuer("legacy")'),
  rule: "Use NimbusJwtDecoder with the synthetic HS256 course.key system property, issuer course. GET /api/reviews returns {user:subject}. Expired and absent tokens return empty 401.",
  steps: (h) => [
    review(h ? "team-b" : "team-a"),
    { ...review("team-a", 401), expired: true },
    review("", 401),
  ],
  hint: "Signature ke saath issuer aur expiry bhi check karo.",
  defense: "How do clock skew and revocation affect a short-lived token?",
});
