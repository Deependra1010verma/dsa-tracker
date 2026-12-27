const guides: Record<string, {title:string; context:string; action:string; outcome:string; code?:string; link?:[string,string]}> = {
  "spring:boot":{
    title:"Start the receipt API",
    context:"Spring Framework gives you a container to create a working graph of objects. Spring Boot adds dependency management, conditional defaults, and startup for components such as the embedded web server. Start with a Maven pom.xml, Java source in src/main/java, configuration in src/main/resources and tests in src/test/java.",
    action:"Run mvn test for tests, mvn package to compile and package the application, or mvn verify to include configured verification phases. The Spring Boot repackage goal makes a runnable archive when it is configured. The Java main method calls SpringApplication.run, which prepares the environment, refreshes the ApplicationContext and starts the embedded web server for a servlet application.",
    outcome:"Bean creation can fail before runners execute. Port binding alone is insufficient evidence that startup work or readiness has completed. The local coding workspace supplies the Maven-built dependencies so you can concentrate on wiring.",
    code:"@SpringBootApplication\nclass ReceiptApplication {\n  public static void main(String[] args) {\n    SpringApplication.run(ReceiptApplication.class, args);\n  }\n}",
    link:["Review the Hibernate entity and repository boundary","#learn/topic/hibernate:entities/overview/reference"],
  },
  "spring:di":{
    title:"Follow the object graph",
    context:"A controller needs a receipt service, and that service needs a store. The ApplicationContext uses bean definitions to resolve those dependencies, creates the beans, and supplies constructor arguments. Constructor injection makes the required dependencies visible in plain Java.",
    action:"Set an explicit @Qualifier for a role-specific implementation or use @Primary as a default among eligible candidates. Use an interface for the behavior the service actually depends on.",
    outcome:"A constructor test can provide a fake store and verify business rules. A context test must verify configuration and the chosen implementation. A singleton usually serves many requests, so keep mutable request state out of its fields.",
  },
  "spring:autoconfig":{
    title:"Separate scanning from conditional defaults",
    context:"Scanning discovers stereotypes in selected packages. Explicit @Bean methods supply additional definitions. Boot auto-configuration imports candidates with conditions on the environment, classpath and existing beans. Both mechanisms feed the context.",
    action:"If the default receipt store backs off after adding a data source, inspect the condition report before overriding any definitions. Keep startup settings in typed @ConfigurationProperties and validate them.",
    outcome:"Profiles can select a coherent environment configuration. Use a property flag for a single behavior. Higher-priority external sources can override earlier ones. A malformed winning value can fail binding.",
  },
  "spring:mvc":{
    title:"Trace a receipt HTTP request",
    context:"An HTTP request has a method, path, headers and optionally a body. Content-Type describes the sent representation. Accept describes response formats the client can consume. In the JSON request path, the servlet context runs the filter chain before DispatcherServlet dispatches to a controller.",
    action:"The handler mapping chooses the endpoint. Argument resolvers and an HTTP message converter construct the request DTO. MVC validates it before entering the controller. The controller delegates to a service proxy, the service calls its repository, Hibernate may emit SQL, and the response converter serializes the output DTO.",
    outcome:"Predict the first failing stage for malformed JSON, a zero amount or an ownership conflict. The request diagram illustrates stages. The exercise reports the actual HTTP response and database effects.",
    code:"POST /api/receipts\nContent-Type: application/json\n\n{ \"ref\": \"R7\", \"cents\": 125 }",
    link:["Open the existing receipt request trace","#learn/topic/spring:spring-interview/request/reference"],
  },
  "spring:validation":{
    title:"Separate malformed, invalid and conflicting input",
    context:"A JSON syntax error prevents decoding. DTO constraints reject a decoded invalid value such as a nonpositive amount. A valid request can still conflict with current stock or ownership and should reach the business check.",
    action:"Map parser and validation failures to a stable 400 shape. Ordinary @Valid DTO errors can reach MethodArgumentNotValidException. When constraints on method parameters trigger MVC method validation, handle HandlerMethodValidationException as applicable. Map an actual business conflict separately.",
    outcome:"Test that a syntactically valid invalid amount never reaches the writer, and verify a valid command with a separate database reader. Keep enum error codes stable for clients.",
  },
  "spring:transactions":{
    title:"Follow a rejected debit through rollback",
    context:"A call through the service proxy opens or joins a transaction. A call through this to the same target bypasses proxy advice in the default mode. A caught exception that never reaches the interceptor can leave the transaction eligible to commit.",
    action:"The sample debits one owned entry and then deliberately rejects it. Predict the response and amount. Submit to verify a write actually ran, rollback occurred and a separate PostgreSQL connection still sees the starting amount.",
    outcome:"The isolated grader tests protected amounts and a foreign or missing ID. A Version 2 submission requires the rejection to occur after a write. The independent follow-up changes several receipts, and the delayed case adds insufficient-balance handling without disclosing foreign receipts.",
    link:["Open the transaction exercise","#learn/topic/spring:transactions/spring-boot35-transactions-write/reference"],
  },
  "spring:repositories":{
    title:"Keep persistence and HTTP shapes separate",
    context:"The repository queries by authenticated tenant and persistent identity. Hibernate maps entity state inside the transaction. A DTO exposes just the selected data, while a migration owns the database schema.",
    action:"For a receipt page, apply the tenant and business filters first, then a stable sort with a unique key. Project the requested fields or grouped child counts. If loading an entity graph in two queries, page parent IDs first and restore their requested order.",
    outcome:"Measure SQL on a cold context. Many collection reads can reproduce N+1. One huge joined result can cost more than two bounded reads. The fan-out repair checks query count and validates empty child counts and a separate tenant.",
    link:["Practice paging on the measured fixture","#learn/topic/spring:pagination/spring-boot35-pagination-write/reference"],
  },
  "spring:security-boundary":{
    title:"Place identity and ownership checks",
    context:"A SecurityFilterChain selects how authentication and authorization run before MVC. A session can hold the security context server-side. A resource server can instead verify a bearer access token, including issuer, expiry and intended audience under its policy.",
    action:"OAuth 2.0 concerns delegated access. OpenID Connect adds authentication and an ID token for the client. Use access tokens and trusted identity for resource decisions. Check ownership at the query or service boundary even when a role is valid.",
    outcome:"Test anonymous, allowed owner and forbidden foreign identities. CORS governs browser response access. CSRF needs separate analysis whenever the browser sends credentials automatically. The classroom runner uses synthetic identities and separately declared token behavior.",
  },
  "spring:testing":{
    title:"Choose evidence for each failure",
    context:"JUnit and test doubles exercise business logic. MockMvc tests web mapping, validation and the configured security boundary. Repository tests observe actual mapping, constraints and query shape. An integration or contract test verifies important boundaries together.",
    action:"Pair a mocked 409 response test with an independent reader after a deliberately rejected write. For concurrency, hold a database blocker until both calls actually wait. Test success as well as rejection, so blanket denial cannot pass.",
    outcome:"Successful invocation of save, a unit test pass, or an HTTP response alone does not verify committed state.",
  },
  "spring:events":{
    title:"Trace delivery after commit",
    context:"In-process callbacks can be useful for local work. A durable outbox stores publication intent in the same transaction as the business change. Kafka orders records within a partition. A group coordinates partition ownership and committed offsets mark progress.",
    action:"Predict the state when the process dies before publishing, after publishing, or after applying a consumer write but before acknowledging. Use stable scoped keys, bounded retries and a reviewed dead-letter policy for exhausted or invalid records.",
    outcome:"Local Kafka and PostgreSQL labs can inspect records and committed effects. Broker failover, repartitioning and crash recovery have different evidence requirements.",
  },
  "spring:cache":{
    title:"Measure correctness before tuning the cache",
    context:"A Redis key must include tenant and other inputs that change the response. Decide when committed mutations invalidate entries. A cold cache misses for everyone at once unless the system coordinates expensive fills or admits bounded work.",
    action:"Contrast a shared cache miss with a slow SQL query or pool saturation. Measure Redis hit behavior and SQL counts separately. Keep batch size, transaction size and the ORM managed-state window distinct.",
    outcome:"A local TTL and invalidation test provides evidence for that configuration. It does not establish distributed coherence.",
  },
  "spring:resilience":{
    title:"Follow one time budget across a service boundary",
    context:"A gateway owns routing and boundary policies such as throttling. The service owns business correctness. Synchronous requests need a bounded deadline. Durable asynchronous work needs replay, failure ownership and a way to report progress.",
    action:"Reserve time to respond, cap downstream attempts to what remains, and retry only safe operations. A circuit breaker can reduce calls when a dependency is unhealthy. Separate admission limits from retries so overload is not amplified.",
    outcome:"Use route and outcome as bounded labels. Put request and receipt identifiers in logs or traces. During shutdown withdraw readiness, stop intake, drain within the deadline and leave durable outstanding work recoverable.",
  },
};

export default function ReceiptGuide({topic}:{topic:string}) {
  const guide=guides[topic];
  if(!guide)return null;
  return <details open={topic==="spring:boot"||topic==="spring:transactions"}>
    <summary>{guide.title}</summary>
    <p>{guide.context}</p>
    {guide.code && <pre className="spring-receipt-code">{guide.code}</pre>}
    <p>{guide.action}</p>
    <p>{guide.outcome}</p>
    {guide.link && <a href={guide.link[1]}>{guide.link[0]} →</a>}
  </details>;
}
