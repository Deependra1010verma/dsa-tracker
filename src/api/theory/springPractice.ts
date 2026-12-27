export const springPractice:Record<string,{request:string;answer:string;measurement?:string}>={
  "boot35-boot@1": {
    "request": "Sketch main and a context smoke test that boots a web application without occupying a fixed port. Predict what a missing web starter changes.",
    "answer": "Use @SpringBootApplication on a root class, call SpringApplication.run(App.class,args) and test with @SpringBootTest(webEnvironment=RANDOM_PORT). Inject @LocalServerPort and make a real GET. Without a web stack, default detection can select a non-web context."
  },
  "boot35-di@1": {
    "request": "Write a service constructor for Ledger with local and remote implementations. Make local the default and explicitly choose remote for reconciliation. Test with a fake.",
    "answer": "Declare interface Ledger, mark the local @Bean @Primary and the remote @Bean @Qualifier(\"remote\"). Use Reconcile(@Qualifier(\"remote\") Ledger ledger). Instantiate Reconcile(fake) in a unit test and check its calls."
  },
  "boot35-beans@1": {
    "request": "Rewrite a singleton formatter that stores currentTenant in a field. Specify a two-thread test that would expose cross-user output.",
    "answer": "Use String format(String tenant, ReceiptView row) with local variables. Pause A after its input arrives, let B format, then resume A. Assert both tenant prefixes. Keep the singleton stateless."
  },
  "boot35-autoconfig@1": {
    "request": "Write a default Ledger client in a reusable Boot auto-configuration. Test the context both with and without a user bean.",
    "answer": "Register @AutoConfiguration in AutoConfiguration.imports under META-INF/spring/org.springframework.boot.autoconfigure. Expose @Bean @ConditionalOnMissingBean(Ledger.class) Ledger ledger(). Use ApplicationContextRunner to assert one bean and the override identity."
  },
  "boot35-configuration@1": {
    "request": "Define receipt.max-page-size with range 1 through 50. Register it and test startup with 0 and 25.",
    "answer": "Use @ConfigurationProperties(\"receipt\") @Validated record Limits(@Min(1) @Max(50) int maxPageSize) {} and @EnableConfigurationProperties(Limits.class). Check the failing bind and valid instance separately."
  },
  "boot35-profiles@1": {
    "request": "Design a demo Ledger and a live Ledger with mutually exclusive activation. Show what happens if neither profile is supplied.",
    "answer": "Use @Profile(\"demo & !live\") and @Profile(\"live & !demo\") on two Ledger beans. Require the port in a constructor. Test each single profile and demand startup failure for both or neither."
  },
  "boot35-mvc@1": {
    "request": "Write POST /receipts using a Principal and validated JSON. Return a resource URI on creation and the representation on replay. Predict which layer writes JSON.",
    "answer": "Use @PostMapping with Principal and @Valid @RequestBody NewReceipt. Pass user.getName() to the service. Return ResponseEntity.created(location).body(view) or ResponseEntity.ok(view). MVC selects a response converter."
  },
  "boot35-validation@1": {
    "request": "Define a DTO with a safe uppercase reference up to 32 characters and positive integer cents. Test an unreadable body and zero amount separately.",
    "answer": "Use @NotBlank @Pattern(regexp=\"[A-Z0-9-]{1,32}\") String ref and @Positive int cents. Submit a broken object and then valid JSON with zero cents. Assert different error codes and no service call."
  },
  "boot35-errors@1": {
    "request": "Design a code-only error DTO for bad input, missing receipt and conflicting retry. Verify one response with MockMvc.",
    "answer": "Return record ErrorBody(String code) from @RestControllerAdvice handlers with 400, 404 and 409 respectively. Assert status and jsonPath(\"$.code\") and ensure SQL text is absent."
  },
  "boot35-service@1": {
    "request": "Sketch a receipt creation service that records a pending dispatch and returns a DTO. Explain where tenant identity comes from.",
    "answer": "Use an injected repository and transaction-aware JDBC on the same data source. Accept the authenticated tenant as an argument. Claim the key, read the projection and write one job inside a transactional public method."
  },
  "boot35-transactions@1": {
    "request": "Create a public write method that atomically saves a receipt and a job. Force a second-write failure and assert state from a new transaction.",
    "answer": "Invoke an injected @Transactional service from the controller. Throw an unchecked exception after the first write or let the database reject the job. Verify no receipt or job remains using another connection."
  },
  "boot35-propagation@1": {
    "request": "Design a separate audit bean whose record survives an outer rollback. Identify the connection budget for two overlapping outer transactions.",
    "answer": "Call a separate public @Transactional(propagation=REQUIRES_NEW) method. With both outer leases held, a third lease allows one inner scope to progress if there is no lock dependency. Verify committed audit and rolled-back receipt separately."
  },
  "boot35-repositories@1": {
    "request": "The Receipt model has direct properties tenant and ref. Declare a derived lookup, then an explicit minimum-amount query returning ReceiptView. How would the lookup change if tenant and ref were inside an embedded id?",
    "answer": "Use findByTenantAndRef for direct properties or findById_TenantAndId_Ref for an embedded id. Use a JPQL constructor expression selecting ref, cents and memo with tenant and lower-bound parameters. Return a DTO before leaving the service boundary."
  },
  "boot35-pagination@1": {
    "request": "Implement GET /receipts?min=100&size=1&order=desc for tenant-local references A and B worth 100 and C worth 50. Predict pages zero and one.",
    "answer": "Validate nonnegative page and minimum, size 1–50 and asc or desc. Pass PageRequest.of(page,size,Sort.by(direction,\"ref\")). Scope by tenant. Expect B then A."
  },
  "boot35-security-boundary@1": {
    "request": "Write a request policy for authenticated reads and buyer-only writes. Scope retrieval by owner.",
    "answer": "Require a buyer role for POST and authentication for GET. Use only principal-derived tenant and ref in the lookup. Return the documented missing-resource response for another tenant."
  },
  "boot35-security-filters@1": {
    "request": "Design ordered matchers for receipt writes, reads and a deny-by-default remainder.",
    "answer": "Scope an early chain to /receipts and descendants. Match POST buyer, GET authenticated, then deny the rest. Add a fallback chain for unmatched paths."
  },
  "boot35-cors@1": {
    "request": "Define credentialed CORS for one trusted dashboard origin using GET and POST with JSON. Specify a negative test.",
    "answer": "Allow the exact HTTPS origin, methods and needed headers. Enable credentials only when required. Verify allowed and unrelated Origin values with OPTIONS."
  },
  "boot35-csrf@1": {
    "request": "Specify a cookie-session POST test with valid credentials and missing, wrong and valid CSRF tokens.",
    "answer": "Keep CSRF protection enabled. Send a real session and assert rejected writes leave no rows. Supply a matching token for the permitted case and verify exactly one row."
  },
  "boot35-testing@1": {
    "request": "Write a web slice rejecting zero cents. Then outline a unit test for a service with a fake claim store.",
    "answer": "Use @WebMvcTest with a mocked service and authorized MockMvc POST. Assert 400 and verifyNoInteractions(service). In a unit test program the fake to report replay and verify no enqueue."
  },
  "boot35-integration-tests@1": {
    "request": "Design a random-port test for a successful POST followed by GET from a different request and a database assertion.",
    "answer": "Boot on loopback with RANDOM_PORT, create an isolated cluster, post a unique key and verify Location. Read from a fresh JDBC connection, then GET the DTO and close clients and database."
  },
  "boot35-actuator@1": {
    "request": "Specify readiness and liveness behavior during database outage, startup and graceful drain.",
    "answer": "Expose restricted probe groups. Mark the instance unready while it cannot serve required calls. Keep local liveness healthy when restart cannot repair the shared dependency."
  },
  "boot35-metrics@1": {
    "request": "Design a receipt timer and a trace distinguishing lease wait, SQL execution and response conversion.",
    "answer": "Tag the timer with method, route template and bounded outcome. Put correlation IDs in traces or structured logs. Record checkout, execute and serialize spans separately."
  },
  "boot35-async@1": {
    "request": "Design a bounded executor for optional PDF generation after commit. Specify behavior if the queue fills.",
    "answer": "Pass immutable receipt identity, reload in a worker transaction and return a tracked result. Bound workers and queue, report rejection and use durable storage for mandatory jobs."
  },
  "boot35-events@1": {
    "request": "Extend the receipt transaction with durable dispatch intent and a replay-safe consumer contract.",
    "answer": "Insert pending_dispatch with the receipt. Relay after commit and deduplicate using a stable event identity at the consumer. Retain failed jobs for bounded retry."
  },
  "boot35-cache@1": {
    "request": "Design a receipt cache key and successful-write eviction policy. Include two users with ref A.",
    "answer": "Use a tenant, ref and representation-version key. Authorize before lookup. Evict after successful commit and bound staleness with expiry."
  },
  "boot35-resilience@1": {
    "request": "Allocate a 900 ms deadline for two attempts, backoff and response time. State which receipt failures qualify.",
    "answer": "Reserve 100 ms for response and at most 100 ms for jittered backoff. Cap each attempt at 350 ms including checkout. Recompute remaining time and retry only a safe command."
  },
  "boot35-idempotency@1": {
    "request": "Implement a claim for tenant and ref with immutable cents and memo. Predict responses for simultaneous equal requests and a later changed amount.",
    "answer": "Use INSERT ON CONFLICT DO NOTHING then read the scoped projection. Only the inserting transaction queues the job. Return 201, 200 on equal replay and 409 on a changed payload."
  },
  "boot35-deployment@1": {
    "request": "Plan a shutdown sequence for a 10-second import and a 30-second termination deadline.",
    "answer": "Stop admitting new work, allow routing propagation and bound the drain below the remaining deadline. Close worker pools before their database resources. Verify committed state after restart."
  },
  "boot35-security-testing@1": {
    "request": "Create a test matrix for anonymous, viewer, buyer and another owner. Check POST, GET and filtered listing.",
    "answer": "Expect unauthenticated rejection, viewer write denial, buyer creation and scoped reads. Verify denied attempts leave no rows and another tenant cannot see the first tenant in a list."
  },
  "boot35-spring-interview@1": {
    "request": "Implement POST /receipts, GET /receipts/{ref} and a filtered list. Use the earlier Java validation, SQL claim and Hibernate projection. Defend the rollback and retry boundaries.",
    "answer": "Separate validated DTO, authenticated controller, transactional service and scoped repository. Claim first, persist one job and project the response. Verify query count, tenant isolation, rollback and equal versus conflicting retries."
  },
  "boot35-transactions-proxy@1": {
    "request": "Draw the call path for this.audit() versus auditService.record() with REQUIRES_NEW. Write the smallest refactor and test the result after rollback.",
    "answer": "Inject an AuditService bean with a public advised method. Call through the bean and verify a separate audit commit survives outer failure. Compare with the direct call on this."
  },
  "boot35-repositories-version@1": {
    "request": "Design a separate edit command using a client revision and @Version. Interleave two independent reads of revision 4 and commits for different amounts.",
    "answer": "Check the client revision, edit a managed row and let Hibernate check revision in UPDATE. Expect one winner and one stale write. Roll back and re-read before retrying. Preserve the original creation fingerprint separately."
  },
  "boot35-spring-interview-audit@1": {
    "request": "Design a read-only tenant reconciliation endpoint after completed jobs start getting deleted. Define schema changes, query, HTTP response and tests for pending, delivered and lost jobs.",
    "answer": "Retain a delivery ledger with tenant, ref and event identity. Left join pending and delivered records under tenant scope and report references missing both. Page by key and assert no writes or per-row loads."
  },
  "boot35-ops-fallback@1": {
    "request": "Write two ApplicationContextRunner cases for a fallback exporter and a supplied CSV implementation. Predict the selected bean in each.",
    "answer": "Register Defaults using AutoConfigurations.of. Assert one fallback without overrides. Add a named Exporter before refresh and assert the exact user instance is selected and only one remains.",
    "measurement": "The test selected the default exporter without an override and the supplied CSV exporter with one."
  },
  "boot35-ops-budget@1": {
    "request": "Bind pool.limit into a validated record. Test default 8, a command-line override of 2 and invalid 0 and blue.",
    "answer": "Use @ConfigurationProperties and @Validated with @Min(1). Start an application with a default then a command argument. Check a validation failure for 0 and a conversion failure for blue.",
    "measurement": "The command-line limit 2 replaced the default 8. Both 0 and nonnumeric input failed startup."
  },
  "boot35-ops-ports@1": {
    "request": "Implement four profile tests for two mutually exclusive providers. Distinguish absence of a port from failure of the whole context.",
    "answer": "Use demo & !live and live & !demo. Each single profile supplies one port. Both or neither supply none. A required constructor dependency then prevents startup.",
    "measurement": "Single profiles exposed one provider each. Mixed and default profiles exposed none."
  },
  "boot35-ops-identity@1": {
    "request": "Draw a browser login using authorization code with PKCE, then a call to the receipt API. Label issuer, client, resource server, token audiences and where scopes are enforced.",
    "answer": "The client binds the redirect to its session and verifies state. The authorization server checks the code verifier at exchange. Validate the ID token including nonce when used. Send an access token to the API. Enforce issuer, audience, expiry, scopes and receipt owner there."
  },
  "boot35-ops-jwt@1": {
    "request": "Configure a stateless bearer chain for /api and a narrower operations policy for /actuator. Reject wrong audience, missing expiry and revoked token ID. Describe renewal.",
    "answer": "Use a trusted decoder and explicit validators. Reject missing identity and expiry. Require read or write scopes by operation and ops for management. Renew via the authorization server, rotate refresh credentials and never send them to the receipt API.",
    "measurement": "Malformed, expired, revoked and wrong-audience bearer credentials returned 401. A valid read returned 200. The test used an ephemeral issuer key and a process-local denylist."
  },
  "boot35-ops-preflight@1": {
    "request": "Write an OPTIONS contract test for a credentialed POST from https://desk.example with Content-Type and X-CSRF-TOKEN. Add an unrelated origin.",
    "answer": "Send Origin, Access-Control-Request-Method and Access-Control-Request-Headers. Verify the approved origin is echoed. Expect denial without allow-origin for the other origin. Test the POST separately.",
    "measurement": "MockMvc tested OPTIONS through the actual filter chain. The allowed origin received 200 and the unrelated one received 403. No browser-origin enforcement was measured."
  },
  "boot35-ops-desk@1": {
    "request": "Log in a buyer via a form. Submit B using the same session with missing, invalid and correct tokens. Prove denial prevents writes.",
    "answer": "Keep the session from successful authentication. Test POST with no token and an invalid token, then count rows. Submit a current token and assert exactly one new record. A MockMvc token helper exercises server checks only.",
    "measurement": "Missing and incorrect CSRF tokens returned 403. The valid session and token added one receipt. MockMvc supplied the tokens."
  },
  "boot35-ops-owner@1": {
    "request": "Write negative tests for a reader editing its own review and a writer editing another tenant. Include one warm allowed read and an invalid credential.",
    "answer": "Read as the owner to warm the cache. Require 403 for insufficient scope and a different owner, 401 for invalid credentials and no row mutation. Enforce the tenant in @PreAuthorize and include it in the data key.",
    "measurement": "The filter and method checks returned 403 for an unauthorized role or owner. The denied write left the review unchanged."
  },
  "boot35-ops-edits@1": {
    "request": "Implement a review edit with If-Match and a transaction-bound cache eviction. Interleave two requests with revision 0. Keep creation replay immutable.",
    "answer": "Store review separately from creation cents and memo. Read the current revision, compare it, modify the managed row and publish Changed. Use an after-commit listener to evict. Check one 204, one 412 and revision 1.",
    "measurement": "Two revision-0 edits returned 204 and 412. Revision reached 1. A rolled-back edit retained its old cached value."
  },
  "boot35-ops-redis@1": {
    "request": "Design a tenant-safe cache-aside lookup. Measure SQL under four simultaneous misses, a warm request and an application cache clear with L2 enabled. Add a Redis outage test.",
    "answer": "Use tenant and ref as key and coordinate fills. Count actual SELECTs. Clear only the Spring cache before checking L2. Separately exercise Redis SET with expiry, GET and DEL. On cache failure bound fallback load on the store.",
    "measurement": "Four concurrent reads produced one SELECT. Warm Spring Cache and then Hibernate L2 after a Spring cache clear each produced zero. A separate Redis process verified expiry, DEL and NX. Its stopped-server fallback used a controlled supplier."
  },
  "boot35-ops-queue@1": {
    "request": "Configure one worker, queue capacity one and rejection on overflow. Saturate it using latches. Carry a correlation ID but no open transaction.",
    "answer": "Submit through another bean. Hold the worker, queue a second submission and expect rejection of a third. Capture MDC with a task decorator, clear it in finally and start a new transaction only if needed.",
    "measurement": "One worker and one waiting slot caused rejection of a third job. The worker retained the correlation ID and saw no caller transaction. The queued future reported cancellation."
  },
  "boot35-ops-kafka@1": {
    "request": "Publish a receipt-created job, stop after broker acknowledgment and replay it. Commit the consumer effect then restart before committing its offset. How many durable notifications should remain?",
    "answer": "Use the immutable tenant and receipt reference as creation identity. Insert a notification with a unique key. Commit the effect, then advance the partition offset. Redelivery after either interruption must leave one durable notification.",
    "measurement": "The relay published twice on Kafka after a simulated interruption. Consumer restart before checkpoint replayed offset 0. PostgreSQL retained one notification."
  },
  "boot35-ops-poison@1": {
    "request": "On partition 0 process two duplicate records then a malformed event at offset 2. Design bounded handling and verify the resulting group checkpoint and dead letter.",
    "answer": "Make duplicates harmless. For permanent invalid input prefer immediate quarantine. Acknowledge the dead-letter publish before committing offset 3. Include original topic, partition, offset, reason and replay identity in a production envelope.",
    "measurement": "Kafka partition 0 advanced to offset 3 after dead-letter acknowledgment. An independent partition started at offset 0. One broker and manual partition assignment were used."
  },
  "boot35-ops-client@1": {
    "request": "Design a status client with three total attempts, exponential waits starting at 20 ms and one concurrent call. Simulate 503, 503, 200 then 400 and a prolonged outage.",
    "answer": "Retry a safe read with waits of 20 and 40 ms. Stop on a permanent error. Open the breaker after the failed window, reject new work while open and admit one recovery probe. Cap each attempt by the remaining deadline in production.",
    "measurement": "Loopback HTTP returned 503, 503, 200. Configured waits were 20 and 40 ms. A 400 stopped immediately. The open breaker suppressed a call and the recovery probe succeeded. A competing call was rejected locally."
  },
  "boot35-ops-saga@1": {
    "request": "A receipt is paid but the delivery provider is unavailable. Define the client response, state transitions and reconciliation. Decide whether a separate service is justified.",
    "answer": "Keep receipt and outbox together. Return the committed receipt with delivery pending, retry with a stable identity and expose status. Extract delivery only for a concrete isolation or scaling reason. Avoid holding a database lease during remote I/O."
  },
  "boot35-ops-health@1": {
    "request": "Restrict health and metrics to operations credentials. Force refusing traffic without killing the process and verify both probe responses and recovery.",
    "answer": "Deny ordinary API scopes. Publish a readiness change, expect readiness 503 and liveness 200, then restore acceptance. Test with actual authorized calls to the management endpoints.",
    "measurement": "The restricted endpoint returned 503 for readiness while liveness returned 200. Readiness recovered to 200."
  },
  "boot35-ops-latency@1": {
    "request": "In one minute 600 calls complete, 30 fail and p99 is 1.2 s. Compute throughput and error rate. Design a trace from the receipt API to its status client and name safe metric labels.",
    "answer": "10 calls per second and 5% failures. Use route template, method and outcome. Propagate traceparent on the client. Correlate redacted events by trace ID. Compare queue, checkout, database and downstream spans in the same window.",
    "measurement": "Micrometer recorded a positive timer for the route template. Three downstream HTTP attempts carried the parent trace ID. Traffic volume and p99 in this exercise are illustrative."
  },
  "boot35-ops-pool@1": {
    "request": "Two leases are active and a third request times out at 600 ms. Design a controlled experiment that distinguishes a row lock from a missing lease.",
    "answer": "Hold both leases, record active count, then attempt the request and check for absence of its SQL. Release and retry. Contrast with a blocked statement on an acquired connection using database wait evidence.",
    "measurement": "Hikari reported two active leases. In the saturation test a request returned 503 at a 600 ms configured checkout limit. Release restored creation."
  },
  "boot35-ops-drain@1": {
    "request": "Hold an HTTP creation in flight during context close. Let it finish, add a nullable column, restart against the same test database and replay the command. State expected statuses.",
    "answer": "The held request completes with 201. The original-compatible reader starts against the expanded schema. Replay returns 200 and one pending job. Test older binaries separately before a real rollout.",
    "measurement": "The held HTTP request returned 201 during context shutdown. Restart against the expanded schema returned 200 on replay and retained one job. This was a local restart of the same binary."
  },
  "boot35-ops-handoff@1": {
    "request": "Present an incident timeline where a review races with an old read, a relay repeats a message and the status provider becomes unavailable. Identify three independent checks and an operator recovery sequence.",
    "answer": "Enforce owner and revision, compare the authoritative review with cache state, reconcile the outbox against deduplicated effects and stop retry amplification. Confirm a bounded recovery probe. Use a trace ID and redact payloads."
  }
};

export const excerpts:Record<string,{file:string;code:string}>={
  "boot35-di@1": {
    "file": "ReceiptApi.java",
    "code": "class ReceiptService {\n    private final ReceiptRepository repo;\n    private final JdbcTemplate jdbc;\n    ReceiptService(ReceiptRepository repo,JdbcTemplate jdbc){this.repo=repo;this.jdbc=jdbc;}"
  },
  "boot35-mvc@1": {
    "file": "ReceiptApi.java",
    "code": "@RestController @RequestMapping(\"/receipts\")\nclass ReceiptApi {\n    private final ReceiptService service;\n    ReceiptApi(ReceiptService service){this.service=service;}\n    @PostMapping ResponseEntity<ReceiptView> post(Principal user,@Valid @RequestBody NewReceipt dto){\n        var result=service.create(user.getName(),dto);\n        return result.created()?ResponseEntity.created(URI.create(\"/receipts/\"+dto.ref())).body(result.receipt())\n                               :ResponseEntity.ok(result.receipt());\n    }\n    @GetMapping(\"/{ref}\") ReceiptView one(Principal user,@PathVariable String ref){\n        return service.get(user.getName(),ref);\n    }"
  },
  "boot35-validation@1": {
    "file": "ReceiptApi.java",
    "code": "record NewReceipt(@NotBlank @Pattern(regexp=\"[A-Z0-9-]{1,32}\") String ref,\n                  @Positive int cents, @Size(max=120) String memo) {}\nrecord ReceiptView(String ref,int cents,String memo) {}"
  },
  "boot35-errors@1": {
    "file": "ReceiptApi.java",
    "code": "@ExceptionHandler(ReceiptFailure.class)\nResponseEntity<OrderErrors.ErrorBody> failed(ReceiptFailure e){\n    return ResponseEntity.status(e.status).body(new OrderErrors.ErrorBody(e.getMessage()));\n}\n@ExceptionHandler(org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class)\nResponseEntity<OrderErrors.ErrorBody> invalidPage(){\n    return ResponseEntity.badRequest().body(new OrderErrors.ErrorBody(\"invalid_page\"));\n}\n@ExceptionHandler({DataAccessException.class,org.springframework.transaction.TransactionException.class})\nResponseEntity<OrderErrors.ErrorBody> unavailable(){\n    return ResponseEntity.status(503).body(new OrderErrors.ErrorBody(\"storage_failure\"));\n}"
  },
  "boot35-service@1": {
    "file": "ReceiptApi.java",
    "code": "class ReceiptService {\n    private final ReceiptRepository repo;\n    private final JdbcTemplate jdbc;\n    ReceiptService(ReceiptRepository repo,JdbcTemplate jdbc){this.repo=repo;this.jdbc=jdbc;}\n\n    @Transactional\n    public Accepted create(String tenant,NewReceipt input){\n        int n=jdbc.update(\"\"\"\n            insert into receipts(tenant,ref,cents,memo) values(?,?,?,?)\n            on conflict(tenant,ref) do nothing\n            \"\"\",tenant,input.ref(),input.cents(),input.memo());\n        var current=get(tenant,input.ref());\n        if(current.cents()!=input.cents() || !Objects.equals(current.memo(),input.memo()))\n            throw new ReceiptFailure(409,\"receipt_conflict\");\n        if(n==1) jdbc.update(\"insert into pending_dispatch values(?,?)\",tenant,input.ref());\n        return new Accepted(current,n==1);\n    }\n    @Transactional(readOnly=true)\n    public ReceiptView get(String tenant,String ref){\n        return repo.findByTenantAndRef(tenant,ref)\n            .orElseThrow(()->new ReceiptFailure(404,\"receipt_missing\"));\n    }"
  },
  "boot35-transactions@1": {
    "file": "ReceiptApi.java",
    "code": "@Transactional\npublic Accepted create(String tenant,NewReceipt input){\n    int n=jdbc.update(\"\"\"\n        insert into receipts(tenant,ref,cents,memo) values(?,?,?,?)\n        on conflict(tenant,ref) do nothing\n        \"\"\",tenant,input.ref(),input.cents(),input.memo());\n    var current=get(tenant,input.ref());\n    if(current.cents()!=input.cents() || !Objects.equals(current.memo(),input.memo()))\n        throw new ReceiptFailure(409,\"receipt_conflict\");\n    if(n==1) jdbc.update(\"insert into pending_dispatch values(?,?)\",tenant,input.ref());\n    return new Accepted(current,n==1);\n}"
  },
  "boot35-transactions-proxy@1": {
    "file": "OrderFixture.java",
    "code": "void internalCall() { this.reserveThenFail(); }\n@Transactional void reserveThenFail() {\n    reserve(new CreateOrder(\"PEN\", 2));\n    throw new IllegalStateException(\"fail before order insert\");\n}"
  },
  "boot35-propagation@1": {
    "file": "OrderFixture.java",
    "code": "@Transactional void withAudit(boolean separate) {\n    reserveAndSave();\n    if (separate) audit.requiresNew(); else audit.required();\n    throw new IllegalStateException(\"outer fails\");\n}"
  },
  "boot35-repositories@1": {
    "file": "ReceiptApi.java",
    "code": "record ReceiptView(String ref,int cents,String memo) {}\ninterface ReceiptRepository extends JpaRepository<ReceiptRow,ReceiptKey> {\n    Optional<ReceiptView> findByTenantAndRef(String tenant,String ref);\n    @Query(\"select new careeros.ReceiptView(r.ref,r.cents,r.memo) from ReceiptRow r where r.tenant=:tenant and r.cents>=:min\")\n    List<ReceiptView> report(String tenant,int min,Pageable page);\n}"
  },
  "boot35-pagination@1": {
    "file": "ReceiptApi.java",
    "code": "@Transactional(readOnly=true)\npublic List<ReceiptView> list(String tenant,int min,int page,int size,String order){\n    if(min<0 || page<0 || page>10000 || size<1 || size>50 || !Set.of(\"asc\",\"desc\").contains(order))\n        throw new ReceiptFailure(400,\"invalid_page\");\n    return repo.report(tenant,min,PageRequest.of(page,size,Sort.by(Sort.Direction.fromString(order),\"ref\")));\n}"
  },
  "boot35-idempotency@1": {
    "file": "ReceiptApi.java",
    "code": "@Transactional\npublic Accepted create(String tenant,NewReceipt input){\n    int n=jdbc.update(\"\"\"\n        insert into receipts(tenant,ref,cents,memo) values(?,?,?,?)\n        on conflict(tenant,ref) do nothing\n        \"\"\",tenant,input.ref(),input.cents(),input.memo());\n    var current=get(tenant,input.ref());\n    if(current.cents()!=input.cents() || !Objects.equals(current.memo(),input.memo()))\n        throw new ReceiptFailure(409,\"receipt_conflict\");\n    if(n==1) jdbc.update(\"insert into pending_dispatch values(?,?)\",tenant,input.ref());\n    return new Accepted(current,n==1);\n}"
  },
  "boot35-spring-interview@1": {
    "file": "ReceiptApi.java",
    "code": "@RestController @RequestMapping(\"/receipts\")\nclass ReceiptApi {\n    private final ReceiptService service;\n    ReceiptApi(ReceiptService service){this.service=service;}\n    @PostMapping ResponseEntity<ReceiptView> post(Principal user,@Valid @RequestBody NewReceipt dto){\n        var result=service.create(user.getName(),dto);\n        return result.created()?ResponseEntity.created(URI.create(\"/receipts/\"+dto.ref())).body(result.receipt())\n                               :ResponseEntity.ok(result.receipt());\n    }\n    @GetMapping(\"/{ref}\") ReceiptView one(Principal user,@PathVariable String ref){\n        return service.get(user.getName(),ref);\n    }\n    @GetMapping List<ReceiptView> list(Principal user,@RequestParam(defaultValue=\"0\") int min,\n            @RequestParam(defaultValue=\"0\") int page,@RequestParam(defaultValue=\"20\") int size,\n            @RequestParam(defaultValue=\"asc\") String order){\n        return service.list(user.getName(),min,page,size,order);\n    }"
  },
  "boot35-testing@1": {
    "file": "OrderMvcSliceTest.java",
    "code": "@Test void rejectReceipt() throws Exception {\n    mock.perform(post(\"/receipts\").contentType(\"application/json\").content(\"{\\\"ref\\\":\\\"A\\\",\\\"cents\\\":0}\"))\n        .andExpect(status().isBadRequest()).andExpect(jsonPath(\"$.code\").value(\"invalid_request\"));\n    verifyNoInteractions(receipts);\n}"
  },
  "boot35-integration-tests@1": {
    "file": "ReceiptApiTest.java",
    "code": "@Test void race() throws Exception {\n    var gate=new CyclicBarrier(2);\n    try(var workers=Executors.newFixedThreadPool(2)){\n        Callable<Integer> submit=()->{gate.await(4,TimeUnit.SECONDS);return request(\"buyer\",\"\",body).statusCode();};\n        var a=workers.submit(submit);\n        var b=workers.submit(submit);\n        assertEquals(Set.of(201,200),Set.of(a.get(),b.get()));\n    }\n    assertEquals(1,jdbc.queryForObject(\"select count(*) from receipts\",Integer.class));\n    assertEquals(1,jdbc.queryForObject(\"select count(*) from pending_dispatch\",Integer.class));\n}"
  },
  "boot35-repositories-version@1": {
    "file": "ReceiptApiTest.java",
    "code": "@Test void staleWrite() throws Exception {\n    check(201,\"100\",request(\"buyer\",\"\",body));\n    var key=new ReceiptKey(\"buyer\",\"A\");\n    var tx=new org.springframework.transaction.support.TransactionTemplate(manager);\n    tx.setPropagationBehavior(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);\n    assertThrows(org.springframework.dao.OptimisticLockingFailureException.class,()->tx.executeWithoutResult(outer->{\n        var stale=repository.findById(key).orElseThrow();\n        tx.executeWithoutResult(inner->repository.findById(key).orElseThrow().cents=110);\n        stale.cents=120;\n        repository.flush();\n    }));\n    assertEquals(110,jdbc.queryForObject(\"select cents from receipts\",Integer.class));\n}"
  },
  "boot35-ops-ports@1": {
    "file": "RolloutTest.java",
    "code": "@Configuration(proxyBeanMethods=false)\nstatic class Providers {\n    @Bean @Profile(\"demo & !live\") String fake(){return \"demo\";}\n    @Bean @Profile(\"live & !demo\") String actual(){return \"live\";}\n}"
  },
  "boot35-ops-jwt@1": {
    "file": "AdvancedReceipts.java",
    "code": "@Bean JwtDecoder decoder(SecretKey key,@org.springframework.beans.factory.annotation.Qualifier(\"revoked\") Set<String> revoked){\n    var decoder=NimbusJwtDecoder.withSecretKey(key).build();\n    decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(\"urn:fixture\"),\n        token->token.getExpiresAt()!=null && token.getId()!=null && token.getSubject()!=null &&\n            token.getAudience()!=null && token.getAudience().contains(\"receipts\") && !revoked.contains(token.getId())\n            ? OAuth2TokenValidatorResult.success()\n            : OAuth2TokenValidatorResult.failure(new OAuth2Error(\"invalid_token\"))));\n    return decoder;\n}"
  },
  "boot35-ops-preflight@1": {
    "file": "AdvancedReceipts.java",
    "code": "@Bean @Order(2) SecurityFilterChain browser(HttpSecurity http) throws Exception {\n    var rules=new CorsConfiguration();\n    rules.setAllowedOrigins(List.of(\"https://desk.example\"));\n    rules.setAllowedMethods(List.of(\"GET\",\"POST\"));\n    rules.setAllowedHeaders(List.of(\"X-CSRF-TOKEN\",\"Content-Type\"));\n    rules.setAllowCredentials(true);\n    return http.securityMatcher(\"/desk/**\").cors(c->c.configurationSource(r->rules))\n        .formLogin(f->f.loginProcessingUrl(\"/desk/login\").permitAll())\n        .authorizeHttpRequests(a->a.anyRequest().hasRole(\"BUYER\")).build();\n}"
  },
  "boot35-ops-desk@1": {
    "file": "OperationsTest.java",
    "code": "var session=(MockHttpSession)login.getRequest().getSession(false);\nvar body=ReceiptApiTest.body.replace(\"A\",\"B\");\nmvc.perform(post(\"/desk/receipts\").session(session).contentType(\"application/json\").content(body)).andExpect(status().isForbidden());\nmvc.perform(post(\"/desk/receipts\").session(session).with(csrf().useInvalidToken()).contentType(\"application/json\").content(body)).andExpect(status().isForbidden());\nassertEquals(1,jdbc.queryForObject(\"select count(*) from receipts\",Integer.class));\nmvc.perform(post(\"/desk/receipts\").session(session).with(csrf()).contentType(\"application/json\").content(body)).andExpect(status().isOk());\nassertEquals(2,jdbc.queryForObject(\"select count(*) from receipts\",Integer.class));"
  },
  "boot35-ops-owner@1": {
    "file": "AdvancedReceipts.java",
    "code": "class Reviews {\n    private final ReviewStore store;\n    Reviews(ReviewStore store){this.store=store;}\n    // Single-instance fixture. Serialize local fills and edits across the commit boundary.\n    @PreAuthorize(\"#p0.tenant() == authentication.name\")\n    public synchronized Review read(ReceiptKey key){return store.read(key);}\n    @PreAuthorize(\"#p0.tenant() == authentication.name and hasAuthority('SCOPE_write')\")\n    public synchronized void edit(ReceiptKey key,int revision,String text){store.update(key,revision,text);}\n}"
  },
  "boot35-ops-edits@1": {
    "file": "AdvancedReceipts.java",
    "code": "@Transactional\npublic void update(ReceiptKey key,int expected,String text){\n    var row=repository.findById(key).orElseThrow(()->new ReceiptFailure(404,\"receipt_missing\"));\n    if(row.revision!=expected) throw new ReceiptFailure(412,\"stale_revision\");\n    row.review=text;\n    events.publishEvent(new Changed(key));\n}\n@TransactionalEventListener\n@CacheEvict(value=\"reviews\",key=\"#p0.key()\")\npublic void evict(Changed event){}"
  },
  "boot35-ops-redis@1": {
    "file": "OperationsTest.java",
    "code": "var auth=token(\"read write\");\ntry(var workers=Executors.newFixedThreadPool(4)){\n    var start=new CyclicBarrier(4);\n    Callable<Integer> read=()->{\n        start.await(4,TimeUnit.SECONDS);\n        return mvc.perform(get(path).header(\"Authorization\",auth)).andReturn().getResponse().getStatus();\n    };\n    for(var f:workers.invokeAll(Collections.nCopies(4,read)))assertEquals(200,f.get());\n}\nassertEquals(1,sql.size());\nsql.clear();\nmvc.perform(get(path).header(\"Authorization\",auth)).andExpect(header().string(\"ETag\",\"\\\"0\\\"\"));\nassertTrue(sql.isEmpty());\ncaches.getCache(\"reviews\").clear();\nvar stats=factory.unwrap(org.hibernate.SessionFactory.class).getStatistics();\nstats.setStatisticsEnabled(true);\nstats.clear();\nassertTrue(factory.getCache().contains(ReceiptRow.class,new ReceiptKey(\"buyer\",\"A\")));\nmvc.perform(get(path).header(\"Authorization\",auth)).andExpect(status().isOk());\nassertTrue(sql.isEmpty());\nassertTrue(stats.getSecondLevelCacheHitCount()>0);"
  },
  "boot35-ops-queue@1": {
    "file": "AdvancedReceipts.java",
    "code": "@Bean ThreadPoolTaskExecutor dispatchExecutor(){\n    var pool=new ThreadPoolTaskExecutor();\n    pool.setCorePoolSize(1);pool.setMaxPoolSize(1);pool.setQueueCapacity(1);\n    pool.setThreadNamePrefix(\"dispatch-\");\n    pool.setTaskDecorator(task->{\n        var id=org.slf4j.MDC.get(\"requestId\");\n        return ()->{try{if(id!=null)org.slf4j.MDC.put(\"requestId\",id); task.run();}\n            finally{org.slf4j.MDC.remove(\"requestId\");}};\n    });\n    return pool;\n}"
  },
  "boot35-ops-kafka@1": {
    "file": "ReceiptDelivery.java",
    "code": "void publish(KafkaProducer<String,String> producer,boolean interrupt) throws Exception {\n    for(var job:jdbc.query(\"select tenant,ref from pending_dispatch order by tenant,ref\",\n            (rs,i)->new ReceiptKey(rs.getString(1),rs.getString(2)))){\n        var event=new ProducerRecord<>(topic,0,job.tenant(),job.ref());\n        producer.send(event).get(8,TimeUnit.SECONDS);\n        if(interrupt)return; // Process stops after broker acknowledgement.\n        jdbc.update(\"delete from pending_dispatch where tenant=? and ref=?\",job.tenant(),job.ref());\n    }\n}\nint handle(ConsumerRecord<String,String> event) {\n    if(!event.value().matches(\"[A-Z0-9-]{1,32}\"))throw new IllegalArgumentException(\"invalid reference\");\n    // The durable notification is the side effect, keyed by creation identity.\n    return jdbc.update(\"insert into notifications values(?,?) on conflict do nothing\",event.key(),event.value());\n}"
  },
  "boot35-ops-poison@1": {
    "file": "ReceiptDelivery.java",
    "code": "var bad=next(c);\nassertEquals(2,bad.offset());\nfor(int attempt=1;attempt<=2;attempt++)\n    assertThrows(IllegalArgumentException.class,()->handle(bad));\nproducer.send(new ProducerRecord<>(dead,0,bad.key(),bad.value())).get(8,TimeUnit.SECONDS);\nc.commitSync();\nassertEquals(3,c.committed(Set.of(primary)).get(primary).offset());"
  },
  "boot35-ops-client@1": {
    "file": "DownstreamProbe.java",
    "code": "int status(RestClient client) throws InterruptedException {\n    if(!slots.tryAcquire())return 429;\n    try {\n        if(System.nanoTime()<blockedUntil)return 503;\n        for(int attempt=0;attempt<3;attempt++){\n            int result;\n            calls++;\n            try {\n                result=client.get().uri(\"/status\").retrieve().toBodilessEntity().getStatusCode().value();\n            }catch(RestClientResponseException e){result=e.getStatusCode().value();}\n            catch(ResourceAccessException e){result=504;}\n            if(result<500)return result;\n            if(attempt<2){\n                long pause=20L<<attempt;\n                pauses.add(pause);Thread.sleep(pause);\n            }\n        }\n        blockedUntil=System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(500);\n        return 503;\n    } finally {slots.release();}\n}"
  },
  "boot35-ops-health@1": {
    "file": "OperationsTest.java",
    "code": "@Test void probes() throws Exception {\n    var ops=token(\"ops\");\n    mvc.perform(get(\"/actuator/metrics\").header(\"Authorization\",token(\"read\"))).andExpect(status().isForbidden());\n    AvailabilityChangeEvent.publish(app,ReadinessState.REFUSING_TRAFFIC);\n    try {\n        mvc.perform(get(\"/actuator/health/readiness\").header(\"Authorization\",ops)).andExpect(status().isServiceUnavailable());\n        mvc.perform(get(\"/actuator/health/liveness\").header(\"Authorization\",ops)).andExpect(status().isOk());\n    } finally {AvailabilityChangeEvent.publish(app,ReadinessState.ACCEPTING_TRAFFIC);}\n    mvc.perform(get(\"/actuator/health/readiness\").header(\"Authorization\",ops)).andExpect(status().isOk());\n}"
  },
  "boot35-ops-latency@1": {
    "file": "OperationsTest.java",
    "code": "@Test void telemetry() throws Exception {\n    var auth=token(\"read\");\n    mvc.perform(get(path).header(\"Authorization\",auth)).andExpect(status().isOk());\n    var timer=meters.get(\"http.server.requests\").tag(\"uri\",\"/api/reviews/{tenant}/{ref}\").tag(\"status\",\"200\").timer();\n    assertTrue(timer.count()>=1 && timer.totalTime(TimeUnit.NANOSECONDS)>0);\n    try(var a=pool.getConnection();var b=pool.getConnection()){\n        assertEquals(2,meters.get(\"hikaricp.connections.active\").gauge().value());\n    }\n}"
  },
  "boot35-ops-pool@1": {
    "file": "OperationsTest.java",
    "code": "@Test void telemetry() throws Exception {\n    var auth=token(\"read\");\n    mvc.perform(get(path).header(\"Authorization\",auth)).andExpect(status().isOk());\n    var timer=meters.get(\"http.server.requests\").tag(\"uri\",\"/api/reviews/{tenant}/{ref}\").tag(\"status\",\"200\").timer();\n    assertTrue(timer.count()>=1 && timer.totalTime(TimeUnit.NANOSECONDS)>0);\n    try(var a=pool.getConnection();var b=pool.getConnection()){\n        assertEquals(2,meters.get(\"hikaricp.connections.active\").gauge().value());\n    }\n}"
  }
};
