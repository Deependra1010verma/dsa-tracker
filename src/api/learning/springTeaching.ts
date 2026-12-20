export const springTeaching:Record<string,{bridge:string;why:string;fault:string;repair:string}>={
  "boot35-boot@1": {
    "bridge": "Framework beans sambhalta hai. Boot classpath aur settings dekh kar defaults chunta hai.",
    "why": "SpringApplication prepares the environment, creates a context and refreshes it. A starter bundles dependencies, the BOM aligns versions and auto-configuration contributes conditional definitions. A servlet web app starts an embedded server during refresh.",
    "fault": "The build resolves successfully but startup fails with NoSuchMethodError after a manual Framework upgrade. Would another component scan help?",
    "repair": "Inspect the resolved dependency tree and the first missing signature. Restore the Boot-managed compatible set and smoke-test the packaged artifact. Scanning cannot repair binary linkage."
  },
  "boot35-di@1": {
    "bridge": "Do beans mil gaye toh naam aur qualifier bhi dekho. Sirf interface hona kaafi nahi.",
    "why": "Dependency inversion makes policy depend on a port. IoC gives construction to the container. Constructor injection exposes mandatory collaborators. A qualifier narrows candidates and a primary bean breaks a single-value tie among eligible candidates.",
    "fault": "A registered Ledger cannot be injected because its constructor also needs the service being built. Would @Primary resolve this?",
    "repair": "Trace the dependency path in the startup error. Break the constructor cycle by extracting a shared policy or moving orchestration up a layer. A preference resolves ambiguity only."
  },
  "boot35-beans@1": {
    "bridge": "Singleton sab requests share karte hain. Current user ko field mein mat rakho.",
    "why": "Injection precedes initialization callbacks. A singleton is per bean definition per container. A prototype injected directly into a singleton is resolved at construction. Request scope needs an active request and often a scoped proxy.",
    "fault": "A prototype scratch buffer injected into a singleton still leaks state. Who creates and closes it for each invocation?",
    "repair": "Inject ObjectProvider<Buffer> and call getObject per operation or allocate a local buffer. The caller must arrange prototype cleanup. Check distinct instances and failure cleanup."
  },
  "boot35-autoconfig@1": {
    "bridge": "Scan apne package mein dekhta hai. Condition alag se decide karti hai ki default chahiye ya nahi.",
    "why": "Component scanning discovers candidates under configured roots. Boot imports auto-configurations separately. Missing-bean conditions depend on definitions already processed, so order and exposed types matter.",
    "fault": "A sibling package holds a @Service but the context has no matching bean. Why does adding a starter leave this unchanged?",
    "repair": "Compare application package and scan roots. Import the configuration explicitly or move the root. Read the conditions report separately to diagnose auto-configuration."
  },
  "boot35-configuration@1": {
    "bridge": "Property ko number mein bind karo aur galat limit par startup rok do.",
    "why": "External sources can override packaged settings. Typed configuration binds related values together. Binding, validation and per-request enforcement are distinct boundaries.",
    "fault": "The packaged value is 20 but production uses 200. How would you find the winning value without exposing secrets?",
    "repair": "Check command arguments, environment and imported configuration in precedence order. Inspect sanitized property origins under restricted access. Enforce the maximum at binding and at HTTP input."
  },
  "boot35-profiles@1": {
    "bridge": "Profile se wiring badlo. Business rule aur credentials code mein mat badlo.",
    "why": "Profiles conditionally register definitions. Multiple profiles may be active together. A profile name alone cannot enforce an environment or protect a secret.",
    "fault": "A staging run contacts the live provider because a shared profile group includes live. Is renaming the profile sufficient?",
    "repair": "Inspect the expanded active profiles and bound URL. Fail closed on disallowed combinations, restrict outbound access and keep live credentials unavailable to staging."
  },
  "boot35-mvc@1": {
    "bridge": "Filter pehle aata hai. Dispatcher handler chunta hai, phir body DTO banti hai.",
    "why": "The servlet container initializes the dispatcher servlet and calls service for requests through filters. HandlerMapping selects a method. Interceptors can stop the chain before the adapter resolves arguments. A message converter reads JSON and later writes the response. Servlet destruction follows shutdown.",
    "fault": "A filter logs the raw input stream and the controller reports a missing body. How can a valid client payload disappear?",
    "repair": "A stream can be consumed before conversion. Avoid logging bodies or use a bounded, redacted capture after downstream reads. Verify with a servlet test including the filter."
  },
  "boot35-validation@1": {
    "bridge": "JSON padhna aur valid amount hona alag checks hain.",
    "why": "Malformed input can fail conversion. After successful conversion @Valid triggers Bean Validation. Without a following BindingResult, ordinary body validation failure stops handler invocation. Business invariants still belong in the service and database.",
    "fault": "A nullable Integer passes @Positive when omitted. Why does invalid input reach business logic?",
    "repair": "Most numeric constraints accept null. Add @NotNull for presence, then test missing, explicit null, zero and positive values. Keep primitive default behavior in mind."
  },
  "boot35-errors@1": {
    "bridge": "Client ko stable code do. Stack trace server ke paas rakho.",
    "why": "An exception resolver can invoke a local handler or controller advice. Failures before the dispatcher, including security rejection, may need their own writer. Preserve status semantics and a stable JSON schema.",
    "fault": "Authentication errors are HTML while domain errors are JSON. Why does another controller advice fail to fix both?",
    "repair": "Configure the authentication entry point and access-denied handler to use the same schema. Check anonymous and authenticated forbidden requests through the full chain."
  },
  "boot35-service@1": {
    "bridge": "Controller HTTP samjhe, service poora kaam jode, repository data laaye.",
    "why": "The controller adapts transport, the service coordinates one business operation and the repository handles data access. Return an immutable DTO before leaving the transaction. Avoid depending on lazy navigation during serialization.",
    "fault": "A caller can change the tenant in JSON to see another account. Would hiding the field from the response be enough?",
    "repair": "Remove tenant from writable input. Derive it from the trusted principal and include it in every lookup, update and cache key. Test equal references for different owners."
  },
  "boot35-transactions@1": {
    "bridge": "Proxy ke bahar se call aayegi tab advice chalegi. Flush ke baad bhi rollback ho sakta hai.",
    "why": "A Spring AOP proxy intercepts eligible calls and runs advice around the target. Default transaction advice rolls back on unchecked exceptions and errors. Flush sends pending work. Commit can still fail on deferred checks.",
    "fault": "save returns an entity but a deferred constraint fails after the target returns. Where should HTTP success be decided?",
    "repair": "Return the response only after the proxied service call completes. Catch translated failures outside that transaction. Flushing can expose some errors sooner but cannot guarantee commit."
  },
  "boot35-propagation@1": {
    "bridge": "REQUIRED current transaction join karta hai. REQUIRES_NEW ko extra connection lag sakta hai.",
    "why": "A participating REQUIRED scope can mark the shared transaction rollback-only. REQUIRES_NEW suspends the outer context and starts an independent physical transaction. Isolation applies when starting a new transaction and depends on database support.",
    "fault": "An inner REQUIRED call throws and the outer service catches it. Why can completion still throw UnexpectedRollbackException?",
    "repair": "The interceptor marked the shared transaction rollback-only. Catching the exception cannot clear that decision. Redesign the boundary and test the outer call through its proxy."
  },
  "boot35-repositories@1": {
    "bridge": "Method name se query ban sakti hai. Response ke liye sirf zaroori columns lo.",
    "why": "Spring Data derives predicates from property paths. Explicit JPQL can construct DTOs. Inherited CRUD methods have transaction defaults, while declared query methods need deliberate boundaries. OSIV may allow late loads and hide N+1 reads.",
    "fault": "An endpoint makes 101 selects for 100 entities only when Jackson renders relationships. What changes with OSIV off?",
    "repair": "Detached lazy access may fail. Replace serializer traversal with a projection or bounded fetch plan in the service. Count SQL through response rendering and compare result sizes."
  },
  "boot35-pagination@1": {
    "bridge": "Page ka order stable rakho. Same amount wale rows ko unique tie-breaker chahiye.",
    "why": "A List with Pageable can limit results without total counts. A Page may need an extra count. Offset pages can drift under writes even with deterministic ordering.",
    "fault": "A new row appears ahead of page two. How would you avoid duplicate rows while ordering by amount then ref?",
    "repair": "Use a cursor carrying both last amount and ref. Apply a matching lexicographic predicate and index with tenant first. Define behavior when sort values change."
  },
  "boot35-security-boundary@1": {
    "bridge": "Login se identity milti hai. Har resource par permission alag check karo.",
    "why": "Authentication establishes identity. Authorization checks whether that identity may perform this action on this object. A role check alone cannot establish tenant ownership.",
    "fault": "A buyer can read another buyer’s receipt through the report endpoint. Why did the write rule pass review?",
    "repair": "The role rule restricts actions only. Add tenant predicates to the report query and test two principals sharing the same reference."
  },
  "boot35-security-filters@1": {
    "bridge": "Pehle matching chain chunti hai, phir uske rules chalte hain.",
    "why": "FilterChainProxy selects the first matching SecurityFilterChain. Authorization rules inside it have their own order. A broad earlier match can shadow API-specific policies.",
    "fault": "A custom filter logs twice per request. How can both container and security configuration contribute?",
    "repair": "Check servlet registration, security-chain insertion and dispatcher types. Register it once at the intended boundary and verify the actual invocation count."
  },
  "boot35-cors@1": {
    "bridge": "Browser preflight permission poochta hai. User ki permission service check karegi.",
    "why": "CORS determines browser access across origins. Preflight may lack user credentials and must reach the CORS processor. Explicit allowlists reduce accidental exposure.",
    "fault": "Curl reads a response but a browser blocks it after a proxy caches a different origin. Which headers matter?",
    "repair": "Inspect the actual Origin, Access-Control-Allow-Origin and Vary response. Ensure the cache varies on origin or bypasses shared caching. CORS is no substitute for authorization."
  },
  "boot35-csrf@1": {
    "bridge": "Cookie browser khud bhej sakta hai. Write ke liye intent ka proof lo.",
    "why": "A browser can attach ambient credentials to requests initiated elsewhere. A server-validated CSRF token helps distinguish intended writes. Stateless authentication alone does not settle this risk.",
    "fault": "A service uses browser-managed Basic authentication and no session. Is disabling CSRF always justified?",
    "repair": "Browsers may resend Basic credentials automatically. Evaluate actual credential transport, enforce CSRF protection for ambient credentials and test the browser flow separately."
  },
  "boot35-testing@1": {
    "bridge": "Fake se policy check karo. MVC aur SQL ke liye unki asli boundary chalao.",
    "why": "JUnit drives assertions. Mockito can isolate collaborators. MockMvc exercises MVC dispatch without a listening socket. A web slice omits much service and persistence wiring.",
    "fault": "A mocked repository accepts an invalid derived query. What should fail before release?",
    "repair": "Start a JPA slice or full application with real repository definitions. Exercise it against the migrated PostgreSQL schema and check both result and generated SQL."
  },
  "boot35-integration-tests@1": {
    "bridge": "Test transaction ke andar dikha row commit ka proof nahi hai.",
    "why": "A real HTTP request runs on a server thread. Rolling back the test method does not roll back that server transaction. Use disposable databases and independent observations.",
    "fault": "The test passes alone but fails after a retry test. Why does @Transactional on the test not clean it up?",
    "repair": "Check thread and transaction boundaries. Reset only the disposable schema between tests or isolate each case. Wait for concurrent workers before cleanup."
  },
  "boot35-actuator@1": {
    "bridge": "Dependency down hai toh traffic roko. Har baar JVM restart karna zaroori nahi.",
    "why": "Readiness controls traffic admission and liveness addresses local inability to recover. Using a shared database outage as a liveness signal can create restart storms.",
    "fault": "Management port responds but application workers are exhausted. What does a green probe miss?",
    "repair": "Measure the serving path and queue saturation. Consider a main-port probe and separately monitor dependency health. Avoid expensive queries on every probe."
  },
  "boot35-metrics@1": {
    "bridge": "Request slow hai toh pool wait aur query time alag naapna.",
    "why": "A timer measures duration and count. Traces relate spans for a sampled request. Logs provide redacted events. Keep label cardinality bounded.",
    "fault": "Monitoring costs jump when every receipt ref becomes a metric label. What information can you retain?",
    "repair": "Use a route template and finite outcome tags. Keep sampled trace links for investigation. Verify series count under many unique references."
  },
  "boot35-async@1": {
    "bridge": "Thread badla toh transaction aur request context saath nahi chalte.",
    "why": "Proxy-based asynchronous methods hand off to an executor. Thread-bound transactions do not automatically move. A finite queue and explicit rejection policy make overload visible.",
    "fault": "An internal call to an @Async method blocks the caller. Why does increasing the executor size have no effect?",
    "repair": "Self-invocation bypasses proxy advice. Invoke an injected worker bean, verify thread identities and test saturation separately."
  },
  "boot35-events@1": {
    "bridge": "Commit ho gaya phir process ruk gaya toh event kho sakta hai.",
    "why": "Local application events can coordinate listeners in a process. An after-commit listener avoids sending on rollback but cannot ensure durable delivery after a crash.",
    "fault": "The relay crashes after publishing but before marking sent. Can an outbox prevent a second delivery?",
    "repair": "The durable intent remains eligible. Make consumer effects idempotent and acknowledge only after their commit. Test the crash window explicitly."
  },
  "boot35-cache@1": {
    "bridge": "Cache key mein owner bhool gaye toh sahi ref bhi galat user ko mil sakta hai.",
    "why": "Cache keys must cover authorization scope and representation. A cache hit can avoid the method body. Invalidation ordering matters when database writes roll back.",
    "fault": "A slow reader repopulates an old value immediately after eviction. How do you contain this race?",
    "repair": "Use version-aware writes or bypass the cache for consistency-sensitive reads. Reproduce read-before-commit and fill-after-eviction with a barrier."
  },
  "boot35-resilience@1": {
    "bridge": "Timeout ke baad bhi pehli request commit ho sakti hai. Retry ka total time gino.",
    "why": "A timeout limits waiting and may leave the remote outcome uncertain. Retry transient failures within one deadline and avoid retry multiplication across layers.",
    "fault": "Three layers each make three total attempts. Why can one outage become 27 calls?",
    "repair": "Nested attempts multiply. Select one retry owner, bound concurrency and exclude permanent validation and conflict responses."
  },
  "boot35-idempotency@1": {
    "bridge": "Response kho jaaye toh same key se pehle wala result pehchaano.",
    "why": "A tenant-scoped unique constraint arbitrates competing inserts. At Read Committed a subsequent statement can see the winner after the conflict resolves. Compare the command before treating it as replay.",
    "fault": "A client retries after the retention window deletes old keys. Can you still promise deduplication?",
    "repair": "Define the replay horizon and retain a durable business uniqueness constraint or tombstone. Reject expired commands if the contract requires it. Test the boundary."
  },
  "boot35-deployment@1": {
    "bridge": "Shutdown par naya traffic rokna aur purana kaam khatam karna alag steps hain.",
    "why": "Graceful shutdown gives active requests a bounded period to finish. Orchestrator deadlines and routing delays must leave time for resource cleanup.",
    "fault": "A client sees a reset after the server committed. How should a rolling update handle the retry?",
    "repair": "Replay with the same tenant and key. Persist claim and result atomically across versions. Test compatibility while old and new handlers coexist."
  },
  "boot35-security-testing@1": {
    "bridge": "Sirf happy path se access rule prove nahi hota. Do alag owners lo.",
    "why": "Boundary tests require realistic credentials, object ownership and observable denial effects. A mock principal tests policy but can bypass credential parsing.",
    "fault": "A test using a fabricated principal passes while real requests fail before MVC. Which boundary is missing?",
    "repair": "Exercise a real filter chain with valid, invalid and absent credentials. Check the authentication entry point separately from object-level authorization."
  },
  "boot35-spring-interview@1": {
    "bridge": "Ek request ka safar batao. Kis point par data durable hua aur retry ka kya hoga?",
    "why": "POST creates a tenant-scoped receipt and a pending job. GET projects a stable representation. A filtered list uses bounded ordering. An immediate replay returns the same immutable payload. Version new response contracts without breaking existing clients.",
    "fault": "A mobile client ignores new JSON fields but relies on cents being an integer. How do you introduce currency safely?",
    "repair": "Keep cents semantics for existing clients. Define a compatible default or introduce a versioned command, include currency in replay comparison and run old-client contract tests before migration."
  },
  "boot35-transactions-proxy@1": {
    "bridge": "Method pe annotation tab kaam karti hai jab call proxy se guzre.",
    "why": "Interface proxies intercept interface calls. Class proxies rely on overridable methods. Around advice must proceed to run the target. A call via this stays inside the target.",
    "fault": "A private final helper remains unadvised after switching to class proxies. Why?",
    "repair": "Subclass proxies cannot override private or final methods. Move the boundary to an externally invoked overridable method. Test behavior through the container."
  },
  "boot35-repositories-version@1": {
    "bridge": "Dono editors ne same revision padhi. Pehle commit ke baad doosre ko dobara check karna hoga.",
    "why": "Optimistic versioning protects updates that check the prior version. Bulk statements and arbitrary SQL must enforce their own conditions. A stale DTO arriving later also needs a client precondition.",
    "fault": "A repository reloads the latest row before applying a stale client DTO and both requests succeed. Why?",
    "repair": "The managed row carries the latest version. Compare the client precondition too. Return a documented conflict or 412 for a failed If-Match."
  },
  "boot35-spring-interview-audit@1": {
    "bridge": "Ab create nahi karna. Missing delivery ko bina duplicate bheje dhoondhna hai.",
    "why": "For a pending-only table, absence may mean delivery succeeded. Distinguish durable delivery history from pending work before classifying a missing job.",
    "fault": "An audit flags every delivered receipt during a non-atomic move from pending to history. What contract needs to change?",
    "repair": "Commit delivery history and pending removal together. Read a consistent snapshot and verify concurrent completion. Never resend solely from an ambiguous audit result."
  },
  "boot35-ops-fallback@1": {
    "bridge": "Default tabhi do jab user ka exporter missing ho.",
    "why": "A starter contributes definitions through auto-configuration. A condition should inspect the public port type after user definitions are visible. The report explains matches, while a context test proves actual bean identity.",
    "fault": "A user factory returns Object even though the runtime object is an Exporter. Why might both definitions be registered?",
    "repair": "Type prediction at condition time may see only the declared return type. Expose the port explicitly, examine the condition report and repeat both contexts."
  },
  "boot35-ops-budget@1": {
    "bridge": "Galat pool limit ko deploy hote hi pakdo. Pehli request ka wait mat karo.",
    "why": "Validate typed configuration before accepting traffic. Keep secret values outside source control and error responses. Record the setting name and origin without disclosing its value.",
    "fault": "The config endpoint exposes a connection string in a support bundle. What is the immediate response and durable repair?",
    "repair": "Restrict access and remove the exposure. Follow incident procedures for any disclosed secret. Export an allowlist of safe field names and origins and add tests checking logs and HTTP responses."
  },
  "boot35-ops-ports@1": {
    "bridge": "Demo aur live dono on hain toh pehle wiring check karo.",
    "why": "A profile selects a definition. It does not enforce network policy. Make the disallowed combination explicit and require the selected port in every component that can send a notification.",
    "fault": "An optional provider silently defaults to live when both profiles are active. What changes before release?",
    "repair": "Remove the live fallback, require exactly one trusted binding and verify the destination against an environment allowlist. Keep demo credentials separate."
  },
  "boot35-ops-identity@1": {
    "bridge": "Login ka proof aur API ki permission do alag cheezein hain.",
    "why": "OAuth 2.0 delegates authorization. OpenID Connect adds authentication and an ID token intended for a client. A resource server expects an access token for its own audience. JWT is a token format. Access tokens can also be opaque.",
    "fault": "The UI shows the logged-in user but GET returns 403 after successful token validation. Which evidence separates three plausible causes?",
    "repair": "Check API scope mapping, the selected chain and the owner comparison using a trace ID. Avoid logging tokens. Successful authentication alone does not imply read scope or ownership."
  },
  "boot35-ops-jwt@1": {
    "bridge": "Signature sahi hone par bhi expiry, issuer aur audience check karo.",
    "why": "The bearer filter authenticates before the controller. Validate the expected signature algorithm and trusted key, issuer, time window and API audience. A signed token may remain usable until expiry unless the resource server checks revocation.",
    "fault": "A signed token remains usable on node B after logout on node A. Why does a local denylist fail?",
    "repair": "Revocation state is local. Define propagation time, use shared revocation or introspection when immediate invalidation matters, expire entries with token validity and test both nodes. Short token lifetime bounds residual exposure."
  },
  "boot35-ops-preflight@1": {
    "bridge": "OPTIONS ko credentials se pehle handle karo. Origin ko exact match karo.",
    "why": "CORS processing precedes session authentication for preflight. A successful preflight permits the browser to try the actual request. The application still checks the session, role and CSRF token.",
    "fault": "OPTIONS succeeds but the server rejects a valid session POST. Is broadening the origin list the next step?",
    "repair": "Compare the two exchanges. Check cookies, CSRF token and authority on the POST. Inspect server denial codes before changing CORS. A browser can also hide an error if the actual response lacks sharing headers."
  },
  "boot35-ops-desk@1": {
    "bridge": "Browser session valid hai phir bhi write token chahiye.",
    "why": "Session authentication can persist identity across requests. CSRF protection checks a separate token for unsafe operations. Session rotation and logout can invalidate earlier tokens.",
    "fault": "An SPA keeps its token across login and its first write fails. Should the entire chain become stateless?",
    "repair": "Refresh the CSRF token after authentication and verify cookie and header settings. Retain session protections. Keep explicit bearer-only routes separate and reject ambient session credentials there."
  },
  "boot35-ops-owner@1": {
    "bridge": "Cache warm hai toh bhi doosre owner ko data mat do.",
    "why": "A method interceptor can enforce tenant policy beyond the URL. Put the check on a separate outward-facing bean so even a hit in the delegated cache occurs after authorization. Test through managed proxies.",
    "fault": "A background import bypasses the HTTP filter and calls the store directly. Does controller security protect it?",
    "repair": "Define an explicit service identity and authorized service boundary for the job. Keep store access internal. Test scheduled and HTTP paths separately and default to denial without an identity."
  },
  "boot35-ops-edits@1": {
    "bridge": "Purana ETag bheja toh naya review overwrite mat karo.",
    "why": "If-Match guards the client revision. Hibernate @Version checks the database update. Return 412 for a stale precondition. Evict after commit so rolled-back edits cannot replace a good cache entry.",
    "fault": "A slow miss loads version 0 before commit and inserts it after version 1 eviction. Why did after-commit alone fail?",
    "repair": "Order fills and writes locally or use a version fence at cache insertion. A single-instance lock cannot protect other nodes. Test a delayed fill and reject cache writes older than an observed committed version."
  },
  "boot35-ops-redis@1": {
    "bridge": "Spring cache, Hibernate L2 aur Redis ko alag measure karo.",
    "why": "Spring Cache intercepts method calls. Hibernate L2 stores state across sessions. Redis is a separate server. In cache-aside, a miss loads authoritative data, then stores it with a TTL. Expiry bounds time since fill and does not guarantee freshness.",
    "fault": "A popular key expires across replicas and pool wait spikes. Why might @Cacheable(sync=true) be insufficient?",
    "repair": "Single-node coordination may still produce a miss per replica. Add TTL jitter, bounded refresh and concurrency limits. A distributed lease needs ownership-checked release, expiry and stale-writer protection."
  },
  "boot35-ops-queue@1": {
    "bridge": "Ek worker busy hai, doosra job queue mein hai. Teesre ka outcome policy tay karegi.",
    "why": "@Async typically dispatches through a proxy. Caller and worker use separate thread context. CompletableFuture represents completion. Cancelling that future alone cannot guarantee that a running database operation stopped.",
    "fault": "The HTTP caller cancels a future but the email arrives. How do you design a meaningful cancellation contract?",
    "repair": "Track durable job state and check cancellation before irreversible work. Once delivery starts, report uncertain or completed status and reconcile. Record a stable effect identity independent of the waiting caller."
  },
  "boot35-ops-kafka@1": {
    "bridge": "Broker ne message le liya par relay ka update reh gaya. Same event phir aa sakta hai.",
    "why": "An outbox commits intent with the receipt. Kafka appends records to partitions. Within a group each assigned partition has an active consumer at a time. A committed offset describes the next record. Publishing and committing an external database effect are separate operations.",
    "fault": "Two tenants use ref A and one notification disappears. Why is partitioning by tenant insufficient?",
    "repair": "Partitioning controls placement. A global deduplication key of A still collides. Include tenant and event kind or stable event ID in the durable uniqueness constraint. Reconcile by scoped identity."
  },
  "boot35-ops-poison@1": {
    "bridge": "Offset sirf apne partition ka order batata hai. Failed record ko chupke skip mat karo.",
    "why": "Kafka provides ordering within a partition. Offsets in different partitions are incomparable. A dead-letter topic isolates failed records. Committing an offset before durable quarantine can lose work. Different consumer groups maintain independent progress.",
    "fault": "A later update is applied while an earlier event is quarantined. Can replay restore order automatically?",
    "repair": "No. Decide whether to block that key, buffer successors or reject older aggregate versions. Reconcile before replay. A broker transaction alone cannot atomically cover a third-party side effect."
  },
  "boot35-ops-client@1": {
    "bridge": "Har layer retry karegi toh requests multiply ho jayengi. Ek owner aur deadline chuno.",
    "why": "A timeout limits waiting. A circuit breaker suppresses further calls after failures. A bulkhead limits concurrent work. A rate limiter bounds arrivals per time window. Backpressure tells producers to slow down before downstream resources are exhausted.",
    "fault": "The caller has 300 ms left but each read timeout is 250 ms. Are three attempts safe?",
    "repair": "No. Account for connection, checkout, response and backoff together. Recompute remaining time, add bounded jitter and stop when the next attempt cannot fit. Separate a busy local bulkhead from a failed upstream."
  },
  "boot35-ops-saga@1": {
    "bridge": "Receipt save ho gaya, notification pending hai. Doosre service ki failure se pehla commit undo nahi hota.",
    "why": "Use a local transaction when one component owns both invariants. Use synchronous REST for an immediate answer and durable messaging when later completion is acceptable. A saga records forward and compensating steps. Compensation is another business operation that may itself fail.",
    "fault": "The provider times out after accepting the request. Would immediately refunding the receipt restore consistency?",
    "repair": "A timeout leaves the result unknown. Query or reconcile by command ID before compensating. Make refunds independently idempotent. Distributed commit requires coordinator and participant support and may reduce availability."
  },
  "boot35-ops-health@1": {
    "bridge": "Database slow hai toh har pod restart karne se load aur badh sakta hai.",
    "why": "A readiness change stops new routing once propagated. Liveness should fail when restarting the process can help. Secure management endpoints and expose only the minimum useful detail.",
    "fault": "The deployment reports every instance healthy yet customers time out. Which measurements should you obtain?",
    "repair": "Check whether probes share the serving connector, sample request queues, checkout delays, saturation and dependency latency. Keep probes cheap and prevent shared failure from cascading through restarts."
  },
  "boot35-ops-latency@1": {
    "bridge": "Average theek hai par p99 slow hai. Pehle window aur sample size dekho.",
    "why": "A histogram estimates a latency percentile from a distribution. Throughput counts completions per interval. Error rate divides failed attempts by the chosen population. Trace context links sampled spans. Structured logs carry redacted event fields and correlation IDs.",
    "fault": "A dashboard averages per-instance p99 values. Can it represent the fleet tail accurately?",
    "repair": "Merge compatible histogram bucket counts for the same interval and calculate the percentile on the aggregate. Check volume and sampling bias. Do not put raw receipt IDs or credentials in labels."
  },
  "boot35-ops-pool@1": {
    "bridge": "SQL start hone se pehle bhi request ruk sakti hai. Lease wait ko query time se alag dekho.",
    "why": "Pool active, pending, maximum and checkout time describe a different boundary from database statement duration. A full pool can indicate excessive hold time even with idle database CPUs.",
    "fault": "An engineer doubles the pool and p99 initially improves but database latency later rises. How do you size the next test?",
    "repair": "Model total capacity across replicas. Measure checkout, hold time, query percentiles and database saturation under a repeatable load. Shorten transactions before assuming more connections will help."
  },
  "boot35-ops-drain@1": {
    "bridge": "Purana aur naya version ek saath chal sakte hain. Schema dono ko samajh aana chahiye.",
    "why": "A container image packages application and runtime. Inject environment configuration at launch. Stop admission before a bounded graceful drain and reserve cleanup time. Expand the schema before switching writers and contract after old readers are gone.",
    "fault": "A new release makes currency mandatory while older instances still omit it. Why can rolling back only the image fail?",
    "repair": "Old writes may violate the new constraint. Restore compatible schema behavior, backfill and verify old and new readers and writers. Record a rollback window and delay destructive changes."
  },
  "boot35-ops-handoff@1": {
    "bridge": "Client, cache, broker aur database ke alag failure points samjhao. Har step par durable evidence dekho.",
    "why": "Separate immediate guarantees from eventual delivery. The receipt transaction stores intent. The relay can repeat. A notification row represents one durable effect. Cache state is replaceable. Authorization must survive cache hits and worker handoffs.",
    "fault": "Support sees one database notification but a customer received two emails. Which guarantee was exceeded?",
    "repair": "A unique local row cannot prove exactly-once external delivery. Persist the provider request identity, reconcile uncertain sends against the provider and use its idempotency contract when available."
  }
};
