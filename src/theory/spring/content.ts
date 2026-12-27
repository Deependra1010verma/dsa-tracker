import { springTrack } from "./manifest";
import type { Diagram } from "../film/StoryDiagram";

const boot = "https://docs.spring.io/spring-boot/3.5/reference/";
const core = "https://docs.spring.io/spring-framework/reference/6.2/";
const security = "https://docs.spring.io/spring-security/reference/6.5/servlet/";
const data = "https://docs.spring.io/spring-data/jpa/reference/3.5/";
const refs = {
  startup: ["Spring Boot 3.5 · Using Spring Boot", boot + "using/index.html"],
  scanning: [
    "Spring Boot 3.5 · Code structure",
    boot + "using/structuring-your-code.html",
  ],
  beans: [
    "Spring Framework · Bean scopes",
    core + "core/beans/factory-scopes.html",
  ],
  di: [
    "Spring Framework · Dependency injection",
    core + "core/beans/dependencies/factory-collaborators.html",
  ],
  life: [
    "Spring Framework · Lifecycle callbacks",
    core + "core/beans/factory-nature.html",
  ],
  auto: [
    "Spring Boot 3.5 · Auto-configuration",
    boot + "using/auto-configuration.html",
  ],
  config: [
    "Spring Boot 3.5 · Externalized configuration",
    boot + "features/external-config.html",
  ],
  profiles: ["Spring Boot 3.5 · Profiles", boot + "features/profiles.html"],
  servlet: [
    "Spring MVC · DispatcherServlet",
    core + "web/webmvc/mvc-servlet.html",
  ],
  mapping: [
    "Spring MVC · Request mapping",
    core + "web/webmvc/mvc-controller/ann-requestmapping.html",
  ],
  validation: [
    "Spring MVC · Validation",
    core + "web/webmvc/mvc-controller/ann-validation.html",
  ],
  errors: [
    "Spring MVC · Exception handlers",
    core + "web/webmvc/mvc-controller/ann-exceptionhandler.html",
  ],
  tx: [
    "Spring Framework · Declarative transactions",
    core + "data-access/transaction/declarative/annotations.html",
  ],
  rollback: [
    "Spring Framework · Rollback rules",
    core + "data-access/transaction/declarative/rolling-back.html",
  ],
  propagation: [
    "Spring Framework · Transaction propagation",
    core + "data-access/transaction/declarative/tx-propagation.html",
  ],
  repo: ["Spring Data JPA · Repositories", data + "repositories.html"],
  query: ["Spring Data JPA · Query methods", data + "jpa/query-methods.html"],
  migrations: [
    "Spring Boot 3.5 · Database initialization",
    boot + "how-to/data-initialization.html",
  ],
  security: [
    "Spring Security · Servlet architecture",
    security + "architecture.html",
  ],
  auth: [
    "Spring Security · Authentication",
    security + "authentication/architecture.html",
  ],
  cors: ["Spring Security · CORS", security + "integrations/cors.html"],
  csrf: ["Spring Security · CSRF", security + "exploits/csrf.html"],
  test: [
    "Spring Boot 3.5 · Testing Spring applications",
    boot + "testing/spring-boot-applications.html",
  ],
  actuator: [
    "Spring Boot 3.5 · Actuator endpoints",
    boot + "actuator/endpoints.html",
  ],
  metrics: ["Spring Boot 3.5 · Metrics", boot + "actuator/metrics.html"],
  async: [
    "Spring Framework · Scheduling and async",
    core + "integration/scheduling.html",
  ],
  events: [
    "Spring Framework · Transaction-bound events",
    core + "data-access/transaction/event.html",
  ],
  cache: [
    "Spring Framework · Cache annotations",
    core + "integration/cache/annotations.html",
  ],
  http: ["RFC 9110 · HTTP semantics", "https://www.rfc-editor.org/rfc/rfc9110"],
  postgres: [
    "PostgreSQL 17 · INSERT and ON CONFLICT",
    "https://www.postgresql.org/docs/17/sql-insert.html",
  ],
  shutdown: [
    "Spring Boot 3.5 · Graceful shutdown",
    boot + "web/graceful-shutdown.html",
  ],
} as const;

const groups = [
  [
    "Boot, wiring and configuration",
    `
boot|From main to ApplicationContext|Boot assembles a Framework application|SpringApplication.run>ApplicationContext;Starter dependency>Class path conditions|Spring Framework supplies the IoC container, MVC and transaction abstractions. Boot adds dependency conventions, starters, auto-configuration and executable packaging. SpringApplication starts an ApplicationContext and ordinarily a web server for a servlet app.|The order application can use the web starter and its managed dependencies instead of wiring MVC and the embedded container by hand.|A starter groups dependencies. It does not by itself prove that each auto-configuration condition matched.|Which pieces belong to Spring Framework, and what does Boot add?|startup,scanning
di|IoC and constructor injection|Policy declares what it needs|OrderService>OrdersRepository;Container>Injects collaborator|Inversion of control means the container constructs and wires registered objects. A constructor makes required dependencies explicit and permits plain unit tests. With one constructor Spring can inject it without Autowired.|Build OrderService with a repository and stock gateway in a unit test. Let the application context provide real collaborators in integration tests.|Dependency injection preserves a clear dependency direction only when the service contract itself is well designed.|Why prefer constructor injection for mandatory collaborators?|di
beans|Bean lifecycle and scopes|Choose who owns state|Construct → inject>Initialize bean;Context closes>Managed cleanup|Spring singleton is normally one bean per container and bean definition. A prototype is created when requested, and Spring does not automatically manage its full destruction lifecycle. Request scope is tied to a web request. Initialization callbacks run after applicable dependencies have been supplied.|A shared order service can stay stateless. Per-request data belongs in arguments or a request-scoped collaborator.|A singleton does not make mutable fields safe for concurrent HTTP requests. Injecting a prototype once into a singleton does not produce a new instance on each call.|How do you choose a scope and ensure the resource owner closes it?|beans,life
autoconfig|Scanning and conditional configuration|Registration and conditions are distinct|Component scan>Find application beans;Auto-configuration>Apply matching conditions|SpringBootApplication combines configuration, auto-configuration and component scanning. Boot conditions can depend on classes, settings or existing beans. Explicit application beans can replace defaults when configured conditions provide that behavior.|Supply a DataSource in the fixture. Inspect Boot conditions when expecting the embedded database configuration to back off.|Adding a jar can make a condition eligible. It does not make every possible bean active.|How would you explain an unexpected bean or a configuration that did not activate?|auto,scanning
configuration|External configuration and secrets|Feed settings from outside the artifact|Properties and env>Property sources;Typed settings>Validated configuration|Boot resolves property sources with documented precedence. Bind related values to ConfigurationProperties and validate required inputs. Keep credentials in protected external configuration with deliberate scope, rotation and redaction.|Use a fixture-only database binding. Validate pool limits and avoid exposing connection data in logs or runtime metadata.|A packaged properties file is not a secret store. High precedence can override a good default with a bad external value.|How would you diagnose which property source won without printing any secret value?|config
profiles|Profiles and environments|Switch wiring by environment|Active test profile>Isolated adapters;Same service>Stable rules|Profiles activate selected beans and profile-specific configuration documents. They are useful for runtime wiring, with environment-specific values supplied independently. Keep ordinary order rules and transaction semantics consistent across environments.|Use isolated notification adapters in a test profile. Keep stock reservation rules the same.|A test profile does not make a production URL harmless. Use explicitly isolated test resources.|When should you choose a profile rather than a property flag or a test override?|profiles,config
`,
  ],
  [
    "Requests, layers and persistence",
    `
mvc|The Journey of an API Request|Follow one order from HTTP to a committed row|Servlet filters>DispatcherServlet;Controller → service>Repository and response|A servlet container calls filters before dispatch. Spring MVC resolves a handler and arguments. A message converter reads JSON into a DTO and validation can reject it before the controller body runs. The controller delegates to a service. For a JSON response body, Spring MVC uses a message converter to serialize the returned value.|POST /orders binds the JSON body. GET /orders/{id} binds a path variable. Pagination belongs in query parameters rather than hiding it in the body.|A filter wraps the servlet chain. A HandlerInterceptor participates in handler processing and is not a replacement for the Security filter chain.|Locate mapping, deserialization, validation, service work and response serialization in one request.|servlet,mapping,security|request
validation|Why Was My Request Rejected?|Find the boundary that stopped the request|Malformed JSON>Converter rejects;Valid DTO>Service checks stock|A request converter can reject unreadable JSON. After binding, Jakarta Validation checks declared constraints. The service checks business invariants using current state, with durable constraints or conditional writes where concurrency matters.|Zero quantity is a 400 validation failure. A valid quantity beyond current stock triggers the fixture's 409 conflict without creating an order.|Bean Validation does not authenticate a caller, decide order ownership or guarantee inventory availability.|How do you separate syntax, input shape, authorization and business-rule failures?|validation,errors,http|rejection
errors|Consistent HTTP errors|Expose a stable contract with useful status|Known exception>Controller advice;Authentication error>Security handler|Use controller advice to translate application exceptions to stable HTTP responses, without returning internal stack traces. Errors raised earlier by security filters use the security entry point or access-denied handler. HTTP status and body code serve different audiences.|In the fixture 401 challenges for credentials, 403 denies the viewer, 404 hides another buyer's order, and 409 reports stock or key conflict.|One universal 200 status with an error string breaks client and gateway semantics. A missing response also does not imply a transaction failed.|How would you return consistent errors from both MVC and the security chain?|errors,security,http
service|Controller, service and repository boundaries|Give each decision an owner|Controller>HTTP boundary;Service>Transactional business operation|A controller owns transport concerns and a service applies workflow rules. A repository expresses persistence access. Separate DTOs protect the HTTP contract from accidental entity field exposure and persistence lifecycle details.|CreateOrder is the inbound DTO. The service reserves inventory and stores an order through Spring Data JPA. The controller returns a response DTO with a Location header.|Moving code into a class named Service does not establish a boundary. Keep transaction ownership with the method that represents the complete use case.|Where would you enforce stock, serialize JSON and filter a lookup by owner?|servlet,tx,repo
transactions|The Transaction That Did Not Roll Back|Rollback depends on the intercepted boundary|External proxy call>Transaction interceptor;this.method()>Ordinary internal call|By default in this configuration, Spring rolls back on unhandled unchecked exceptions and Error. Checked exceptions normally commit unless configured otherwise. Proxy-based interception applies to eligible calls through the proxy; an internal this call does not apply that method's annotation.|A direct external call to reserveThenFail rolls back the stock change. An unannotated outer method calling it through this leaves JDBC’s independent statement committed in the test.|Self-invocation does not remove an existing outer transaction. It bypasses the callee's requested interception. Isolation rules belong to the database.|Why can the same annotated method behave differently when invoked externally or via this?|tx,rollback|transaction
propagation|Transaction propagation|Join or suspend the outer transaction|REQUIRED>Join an existing transaction;REQUIRES_NEW>Separate transaction|REQUIRED normally joins an existing transaction or opens one. REQUIRES_NEW suspends the outer transaction and runs with separate physical resources. An inner joined scope can mark the shared transaction rollback-only.|The order and REQUIRED audit rows roll back together. The fixture's REQUIRES_NEW audit survives an outer order rollback.|REQUIRES_NEW is not a nested savepoint. It can need another connection and contend with locks held by the suspended caller.|When should an audit survive a business transaction failure, and what resources does that require?|propagation
repositories|Spring Data JPA and migrations|Keep repository and schema responsibilities separate|Repository method>Managed entity;Flyway version>Schema contract|Spring Data generates repository behavior from declared interfaces and supports derived queries such as findByIdAndOwner. JPA maps entities and manages their lifecycle. Use versioned migrations for controlled schema evolution and validate the mappings against it.|Flyway creates orders, inventory and request receipts before Hibernate validates the schema. Change the migration deliberately when adding an index.|Repository save is not a commit acknowledgement. Entity generation strategy or flush can issue SQL before the transaction ends.|How do a JPA repository, Hibernate and a migration tool each contribute to a durable order write?|repo,query,migrations
pagination|Stable pagination and sorting|Sort and bound what the caller can read|Validated page request>Stable order;Cursor boundary>Fetch next bounded page|Spring Data supports paging and sorting. Bound page size and restrict externally supplied sort fields. Add a unique tie-breaker such as ID. Page commonly carries total-count metadata, while a Slice can answer whether another slice exists without a total count.|Return a bounded buyer order list sorted by created time and then ID. At scale, compare keyset continuation with expensive offsets.|An unordered page and a timestamp-only cursor can repeat or skip records. Offset drift under writes is a separate issue.|How would you design stable pagination for a continuously updated order feed?|repo,query
`,
  ],
  [
    "Security at the request boundary",
    `
security-boundary|Authentication and authorization|Identity and permission answer different questions|Credentials>Authenticated principal;Principal + resource>Authorization decision|Authentication establishes an identity. Authorization checks whether that identity can perform this action on this resource. Sessions normally maintain server-side state with a cookie identifier. Bearer credentials require validation and careful storage and expiry decisions.|The fixture's role can create orders, and repository lookup also scopes the ID to the authenticated owner. It uses fixture-only HTTP Basic with stateless security.|An authenticated principal is not authorized for every order. A token does not eliminate the need for ownership checks.|Distinguish a missing credential, a forbidden action and an order owned by another buyer.|auth,security
security-filters|Spring Security filter chains|Reject before the controller runs|Servlet container>FilterChainProxy;Selected chain>Authentication and authorization|Spring Security's servlet filter proxy chooses the first matching SecurityFilterChain. Authentication and access decisions run before MVC in the normal chain. Review matchers and filter order. Narrow what a custom filter inspects or changes.|POST /orders requires the buyer role. An authenticated viewer receives a 403 before the request body reaches a controller.|A controller interceptor cannot replace missing authorization at a service or data boundary. The first matching security chain matters.|Where should the application map unauthenticated versus forbidden requests?|security,auth
cors|CORS and browser credentials|Server declares readable cross-origin responses|Browser preflight>Check allowed origin and method;Allowed request>Eligible response exposure|CORS is browser enforcement of cross-origin access to responses and may include a preflight. Handle CORS before an authentication filter that would otherwise reject a credential-free preflight. Configure precise origins, methods and credential behavior for the browser app.|Allow the dashboard origin to call the order API with its intended methods and headers. Distinguish an allowed preflight from a successful authorized operation.|CORS is not authorization. Credentials with an allow-origin wildcard do not form a valid credentialed CORS permission.|Why might curl work while the browser cannot read the response?|cors,http
csrf|CSRF and ambient credentials|Verify the user intended a state change|Ambient session cookie>Browser attaches it;CSRF token>Server checks intent signal|Browsers can attach session cookies to some cross-site requests. A server can require a CSRF token for state-changing browser requests, with same-site cookie choices and origin checks as additional layers. Evaluate how authentication is actually attached.|Keep CSRF protection on a browser order form that uses sessions. The deliberately narrow non-browser fixture uses explicit Authorization and no session cookies to focus on filter behavior.|CORS alone is not CSRF defense. A stateless API is not automatically immune when a browser attaches credentials on its own.|When does a backend with no server-side session still need CSRF analysis?|csrf,cors
`,
  ],
  [
    "Tests, asynchronous work and operations",
    `
testing|Choose a test boundary|Use a fast check and one real path|Plain unit test>Business logic;MVC slice>Web boundary|Use units for business rules, MVC slices for mapping, validation and error views, and full integration tests for wiring, transactions, security and storage. Test the important guarantee at the layer that provides it.|Use a recording sender for a unit check, MockMvc for the order request boundary, and PostgreSQL for unique-key blocking.|A mocked repository cannot prove transaction rollback or a database constraint.|Which regression suite should prove the 409 response, and which should prove stored stock did not change?|test,tx
integration-tests|Reproducible integration fixtures|Observe stored state after the boundary|Start disposable PostgreSQL>Run migrations;Run migrations>Issue observed request;Issue observed request>Inspect committed rows|A Boot test can load the real application context and security chain while MockMvc drives servlet requests. Use isolated seed data, bounded coordination and separate transactions for conflicting writes. Inspect database state after responses.|Hold the first receipt claim, wait for PostgreSQL to report the second request blocked, then release the first transaction.|A synchronized start alone does not prove database operations overlapped. A test-wide transaction can hide a real commit boundary.|How will you prove the retry waited on the unique key rather than running later?|test,postgres
actuator|Actuator health and probes|Expose only the operational signals needed|Liveness>Should process restart?;Readiness>Should it receive work?|Actuator provides management endpoints with configurable access and exposure. Keep liveness independent of fragile downstream services when restarting cannot repair them. Readiness can represent whether this instance should receive new work.|Allow infrastructure to read appropriate health groups without exposing environment values or bean metadata to public callers.|A passing probe tells you what it checks. It does not demonstrate that every business operation is healthy.|What should happen when the database is unavailable and restarting every application instance would make things worse?|actuator
metrics|Metrics, traces and structured logs|Correlate symptoms without leaking values|Request duration>Bounded metric labels;Trace ID>Correlate downstream work|Record rates, errors and latency with bounded labels. Use trace or correlation IDs in structured logs and retain useful error categories. Treat payloads, credentials and key material as sensitive and avoid logging them by default.|Count stock conflicts and time order requests by templated route and status class. Use a trace ID to investigate a single failure.|Order IDs in metric labels explode cardinality. Logs about exceptions should not expose raw authorization headers or database secrets.|Which signals distinguish an inventory conflict spike from a database outage?|metrics,actuator
async|Asynchronous service boundaries|Hand off work and context deliberately|Caller thread>Submit task;Executor worker>Independent context|Async execution moves work to an executor when applied through the configured interception boundary. Thread-local transaction and security context do not automatically follow arbitrary thread changes. Control capacity, lifetime and how failures return.|Build a receipt export using a bounded executor and explicit owner context. Keep database writes in the transaction on the worker where needed.|An asynchronous task does not inherit the caller's transaction as a general rule. Fire-and-forget can lose exceptions or overload a queue.|Where would you place transaction and cancellation boundaries for an order export?|async,tx
events|Application events and durable delivery|Tie event guarantees to the boundary|Local application event>In-process listener;Outbox row>Durable publisher|An in-process event is useful for decoupling local listeners. A transaction-bound listener can defer action to a phase such as AFTER_COMMIT. For reliable external publication, persist a durable outbox entry with the business write and handle delivery retries.|Save an order and its notification request together. Publish later with an independently retryable consumer and deduplication key.|After-commit callbacks alone do not guarantee delivery if the process stops after commit. Outbox delivery can still be repeated.|What survives a crash immediately after the order commits?|events,tx
cache|Application caching and invalidation|Cache at the right identity and lifetime|Owner + order + version>Scoped key;Committed change>Evict or refresh|Cache only a well-defined read shape. Choose keys that capture identity, ownership and other dimensions that change the result. Decide when invalidation runs relative to committed writes, and define expiry and failure behavior.|Cache a public product lookup separately from an order view filtered by buyer. Evict a summary after committing an update.|A broadly keyed cache can return stale or unauthorized values. A cache eviction is not a durability guarantee.|How would you avoid serving the previous buyer's result or stale summary after a commit?|cache,tx
resilience|Time budgets and retry choices|Keep failure work bounded|End-to-end deadline>Bound each dependency;Safe retry>Backoff and budget|Assign deadline and cancellation behavior across network and database work. Retry transient failures only within a budget and when the operation is safe or replayable. Limit concurrent work and consider a circuit breaker for repeated dependency failures.|A checkout gateway can retry a lost order response with the original key. A retry should not open an unbounded loop around an insufficient-stock result.|A timeout may leave an ambiguous commit. Retrying a mutation as though it never ran can duplicate effects.|How would you decide whether a 503 or timeout should trigger a retry?|http,tx
idempotency|One Request, Two Orders?|Claim the key before creating the order|Owner + request key>Unique receipt claim;Identical payload>Replay committed result|This fixture claims an owner-scoped PostgreSQL primary key inside the order transaction. A concurrent duplicate waits, then reads the committed receipt at Read Committed. Matching commands replay the original result; a different command with the same key is rejected.|After a lost 201 response, retry with the same buyer, key, SKU and quantity. Compare that with sending two ordinary POSTs without a key.|This is one committed effect within the fixture's database and key scope. It does not provide exactly-once distributed effects, and a key retention window matters.|How do you avoid recording a receipt if the order transaction rolls back?|postgres,http,tx|retry
deployment|Packaging and graceful shutdown|Stop new work and drain bounded in-flight requests|Executable artifact>Start and configure;Shutdown signal>Drain until deadline|Boot can package an executable application with managed dependencies and an embedded web server. Configure readiness, drainage and a bounded shutdown phase. Closing the context also closes owned resources through managed lifecycle callbacks.|Remove an order-service instance from readiness, allow active requests to finish, and keep client retry keys stable during rollouts.|A grace period does not guarantee every task finishes. Unbounded external calls can outlive the desired shutdown budget.|What happens when a process exits just after committing an order but before sending its response?|startup,shutdown
security-testing|Authorization regression tests|Prove action and resource boundaries|No principal>401;Wrong role or owner>403 or scoped 404|Test absent and valid credentials, baseline roles, wrong roles and resource ownership separately. Ensure denied writes leave state unchanged. If using browser sessions, test CSRF and configured CORS expectations in the actual security chain.|Assert buyer can create, viewer cannot, and another buyer cannot fetch the same order by guessing its numeric ID.|A controller-only test with the security filter chain omitted cannot prove servlet authorization boundaries.|Which user combinations prove creation and retrieval are both safe?|security,test,csrf
spring-interview|Design an observable order API|Defend the whole request boundary|Validate → authorize>Execute one service action;Commit → serialize>Return and observe outcome|Map transport, service rules, ownership, transaction and response separately. Require stable request identity for retryable mutation, add an observable failure category and state what happens when the client loses the response.|Walk a buyer's order from DNS and TLS through MVC, then describe a 409 stock conflict and an identical replay.|Formatting errors, correctness conflicts and downstream unavailability need different remedies. A neat diagram is incomplete unless it explains the failure path.|Design a buyer-scoped order API and explain rollback, replay and how you diagnose intermittent duplicates.|servlet,tx,http,metrics
`,
  ],
] as const;

export type SpringLab = "request" | "rejection" | "transaction" | "retry";
type SpringConcept = {
  id: string;
  title: string;
  diagram: Diagram;
  explanation: string;
  example: string;
  mistake: string;
  interview: string;
  prerequisites: string[];
  sources: readonly (readonly [string, string])[];
  lab?: SpringLab;
};
const needs = new Map(
  springTrack[3]
    .trim()
    .split("\n")
    .map((line) => {
      const [slug, , , , , requires] = line.split("|");
      return [
        "spring:" + slug,
        requires
          ? requires
              .split(",")
              .map((key) => (key.includes(":") ? key : "spring:" + key))
          : [],
      ] as const;
    }),
);
export const springGroups = groups.map(([title, rows]) => ({
  title,
  concepts: rows
    .trim()
    .split("\n")
    .map((row): SpringConcept => {
      const [
        slug,
        title,
        result,
        flow,
        explanation,
        example,
        mistake,
        interview,
        sources,
        lab,
      ] = row.split("|");
      const id = "spring:" + slug;
      const labels: string[] = [];
      function node(label: string) {
        if (!labels.includes(label)) labels.push(label);
        return labels.indexOf(label);
      }
      const links = flow.split(";").map((segment) => {
        const [from, to] = segment.split(">");
        return [node(from), node(to)] as const;
      });
      return {
        id,
        title,
        explanation,
        example,
        mistake,
        interview,
        diagram: { labels, links, result },
        lab: lab as SpringLab | undefined,
        prerequisites: needs.get(id) ?? [],
        sources: sources
          .split(",")
          .map((key) => refs[key as keyof typeof refs]),
      };
    }),
}));
export const springConcepts = springGroups.flatMap(({ concepts }) => concepts);
