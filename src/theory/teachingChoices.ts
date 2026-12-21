// Decisions tied to public lessons only. Keep assessment variants and feedback server-side.
export const choices: Record<string, string> = {
  "java:method-calls":
    "Return the updated amount when callers need a new value. Mutating a shared invoice instead affects every holder.",
  "java:null":
    "Reject a missing required ID at the boundary. Model optional contact details explicitly instead of inventing an ID.",
  "java:strings":
    "Use content equality for customer codes. Reference equality tests identity and can give misleading results with pooled literals.",
  "java:string-building":
    "Concatenation reads well for a fixed label. A local builder avoids rebuilding long prefixes in a loop.",
  "java:generics":
    "Use a bounded wildcard for a flexible source. Name a type parameter when the result must preserve the input type.",
  "java:collections":
    "A list keeps duplicate receipt lines. A set enforces membership uniqueness but can discard legitimate repetitions.",
  "java:comparators":
    "A timestamp alone groups ties. Add a stable ID tie-breaker when a sorted set must retain distinct receipts.",
  "java:views":
    "A view tracks changes cheaply. A snapshot costs a copy but keeps an export stable as the cart changes.",
  "java:iteration":
    "Iterator removal edits in place where supported. A filtered copy preserves the input at an allocation cost.",
  "java:lambdas":
    "A small predicate keeps a filter readable. Extract a named method when several policies need separate tests.",
  "java:optional":
    "An empty result can represent a missing customer. A failed lookup needs a distinct error so callers can retry.",
  "java:streams":
    "A pipeline fits independent transformations. Prefer a loop when ordered side effects or early failure dominate.",
  "java:collectors":
    "Merging values saves space when only totals matter. Group the originals if disputes require line-level evidence.",
  "java:exceptions":
    "Handle a recoverable absence near the caller. Propagate an unexpected storage failure with its cause intact.",
  "java:resources":
    "Use try-with-resources for an owned stream. Closing a borrowed stream may break subsequent reads by its owner.",
  "java:class-loading":
    "Eager initialization exposes bad configuration at startup. Lazy initialization shifts work and possible failure to first use.",
  "java:reachability":
    "A strong cache keeps hot entries accessible but can retain unused graphs. Bound it when memory predictability matters.",
  "java:executors":
    "A fixed pool bounds concurrent work. Bound the queue too if overload should be rejected instead of accumulating latency.",
  "java:cancellation":
    "A caller timeout limits waiting. Cooperative cancellation can release worker capacity but requires cleanup at safe interruption points.",
  "oop:constructors":
    "Require essential fields in a constructor. A builder improves readability for many optional values but still needs final validation.",
  "oop:encapsulation":
    "Expose a withdrawal operation to enforce balance rules. A general setter makes every caller responsible for those rules.",
  "oop:interfaces":
    "Depend on an interface when payment providers can vary. A concrete value type is simpler for a stable amount.",
  "oop:composition":
    "Delegate pricing to a replaceable policy. Inherit only when callers can safely substitute the specialized type.",
  "oop:inheritance":
    "Sharing implementation through a base class couples subclasses to its changes. Delegation isolates the reusable behavior.",
  "oop:dispatch":
    "Overriding varies behavior by runtime receiver. Overloads distinguish declared argument types and cannot replace that dispatch.",
  "oop:abstract-types":
    "An abstract class can own shared state. An interface leaves implementations free to inherit another class.",
  "oop:enum-models":
    "An enum fits a closed order lifecycle. Store configurable customer categories as data if tenants can add them.",
  "oop:sealed-models":
    "A sealed hierarchy enables exhaustive handling. An open interface better accommodates third-party extensions.",
  "oop:dependency-direction":
    "Keep the business rule independent of storage through a port. A direct dependency is simpler for a one-off import.",
  "oop:behavior-refactor":
    "Move varying behavior behind a strategy when rules change independently. Keep a short stable branch local.",
  "oop:model-interview":
    "Model only invariants in scope. Explain which new requirement would justify splitting the aggregate.",
  "db:constraints":
    "Application validation gives early feedback. Database constraints also guard competing writers and other clients.",
  "db:filtering":
    "A range on the stored timestamp can use a matching index. Transforming every value may need an expression index.",
  "db:joins":
    "An inner join removes unmatched customers. A left join keeps them if right-side filters preserve null-extended rows.",
  "db:aggregation":
    "Aggregate before joining independent detail sets to prevent multiplication. Keep raw rows when the caller needs individual lines.",
  "db:subqueries":
    "EXISTS checks membership without multiplying parents. Join when the caller needs fields from every matching child.",
  "db:cte":
    "A named CTE can clarify stages. Check the plan before forcing materialization, which can prevent filters moving inward.",
  "db:windows":
    "Window functions keep every row and may require sorting. GROUP BY is simpler when only one total per customer matters.",
  "db:normalization":
    "Normalize shared facts to prevent inconsistent edits. Duplicate an intentional historical snapshot for an issued invoice.",
  "db:conditional-update":
    "A conditional update combines a guard and change. Lock rows explicitly when several related checks must agree.",
  "db:isolation":
    "A stronger isolation level can simplify reasoning. Allow for retries and measure contention on busy transactions.",
  "db:locks":
    "Pessimistic locking queues competing writers. Version checks avoid waiting through user edits but require conflict handling.",
  "db:mvcc":
    "Snapshots allow readers and writers to overlap. Long snapshots can delay cleanup of old row versions.",
  "db:wal":
    "Waiting for durable log flush protects acknowledged changes. Relaxing that wait trades durability for latency.",
  "db:pages":
    "A narrow projection reduces transferred data. It only avoids heap reads when the chosen access path supports that.",
  "db:b-tree":
    "A B-tree supports ranges and ordering. For a tiny table, a sequential scan can be cheaper than index traversal.",
  "db:index-range":
    "Use a half-open range for adjoining report periods. Inclusive end points can count a boundary event twice.",
  "db:composite-index":
    "Lead with tenant for tenant-scoped lookups. A global time feed may need a different index order.",
  "db:query-plan":
    "EXPLAIN estimates cost without running the statement. ANALYZE adds real counts but executes the operation.",
  "db:index-cost":
    "A covering index can reduce reads. Every additional indexed field increases storage and potential write work.",
  "db:pagination":
    "Keyset pagination handles deep feeds efficiently with a stable ordering. Offset makes arbitrary page jumps simpler.",
  "db:backup":
    "A logical export is portable. A physical backup plus logs supports recovery to a specific point in time.",
  "db:replication":
    "A replica can absorb report reads. Route a freshness-sensitive confirmation to an authoritative source when replicas lag.",
  "db:db-interview":
    "Compare read latency against write cost with representative data before recommending another index.",
  "os:threads":
    "Threads share a cache cheaply. A process boundary isolates failures but adds communication overhead.",
  "os:syscalls":
    "Buffer frequent small writes to reduce crossings. Flush at an explicit boundary when visibility matters.",
  "os:scheduling":
    "Shorter time slices can improve interactive response while increasing switching overhead.",
  "os:context":
    "A blocked worker releases CPU time. Spinning avoids a wakeup but consumes CPU while waiting.",
  "os:files":
    "A shared open file description can share an offset. Separate opens simplify independent scans.",
  "os:filesystem":
    "Buffered writes improve throughput. A successful write alone does not prove crash durability.",
  "os:io":
    "Blocking I/O simplifies one request. Nonblocking I/O can multiplex idle connections at the cost of explicit state handling.",
  "os:ipc":
    "Pipes simplify ordered local transfer. Shared memory can reduce copying but requires coordination.",
  "os:signals":
    "Allow graceful shutdown to drain active requests. A hard stop bounds waiting but can interrupt work.",
  "os:vm":
    "Demand allocation saves physical memory initially. Touching pages up front makes some latency and capacity costs visible earlier.",
  "os:paging":
    "Large pages can reduce translation overhead while wasting space for sparse allocations.",
  "os:faults":
    "Preload a predictable hot set to reduce first-request faults. Lazy loading avoids reading unused data.",
  "os:memory-mapping":
    "Mapping fits repeated random reads. Explicit buffered reads make streaming limits and errors easier to control.",
  "os:sync":
    "One lock simplifies an invariant. Finer locks permit more concurrency but require consistent acquisition order.",
  "os:conditions":
    "Wait on a condition for long gaps. Busy polling trades processor time for responsiveness.",
  "os:deadlock":
    "A global lock order prevents circular waits. Timeouts alone need safe rollback and retry logic.",
  "os:containers":
    "Resource limits protect neighbors. A tight CPU quota can increase tail latency even when average utilization looks low.",
  "os:observability":
    "Counters reveal trends cheaply. Short traces cost more but can attribute delays to an individual request.",
  "os:os-interview":
    "Collect thread samples for waiting and CPU profiles for active work. Each alone can hide the other bottleneck.",
  "net:layers":
    "Inspect transport when connections fail. Use application traces when connections succeed but responses are wrong.",
  "net:url":
    "Use paths for stable resource identities and query parameters for optional filtering. Both may appear in access logs.",
  "net:dns":
    "Longer record lifetimes reduce lookups but make cutovers slower for clients holding cached answers.",
  "net:dns-cache":
    "Respect negative caching to avoid repeated lookups. It can delay discovery of a newly created record.",
  "net:ip": "A literal address avoids name lookup but couples callers to a deployment address.",
  "net:cidr":
    "Larger subnets leave growth room but reserve more address space and make later subdivision harder.",
  "net:lan":
    "A local destination uses its own link address. A remote destination requires a next hop even though its IP remains the target.",
  "net:nat":
    "Address translation conserves public addresses. Shared mappings introduce state and a finite port budget.",
  "net:transport":
    "TCP supplies an ordered stream. Datagram delivery suits applications that can discard stale updates and handle loss.",
  "net:tcp":
    "Reuse a healthy connection to avoid setup latency. Bound idle time to avoid relying on stale paths.",
  "net:tcp-loss":
    "Retransmission restores missing bytes but can delay later data. Starting another request can duplicate business work.",
  "net:tls":
    "Reuse verified sessions to reduce setup cost. Keep certificate and hostname validation for new connections.",
  "net:http":
    "A synchronous success can confirm completion. An accepted asynchronous job needs a status resource and failure reporting.",
  "net:http-cache":
    "Fresh cached results save a round trip. Revalidation spends one to check whether a representation changed.",
  "net:http-versions":
    "HTTP/2 multiplexes streams over TCP. HTTP/3 reduces cross-stream loss blocking but needs QUIC support along the path.",
  "net:proxies":
    "Central termination simplifies certificate management. Forward identity only through explicitly trusted proxy paths.",
  "net:load-balancing":
    "Round robin is simple for similar requests. Least connections can help with variable durations but needs current load data.",
  "net:websocket":
    "Use a persistent channel for two-way updates. Polling is simpler for rare changes and stateless servers.",
  "net:net-interview":
    "Trace one slow request across hops for attribution. Check latency distributions before treating that example as typical.",
  "hibernate:entities":
    "Use entities for managed changes. Choose a projection for a read-only view that needs only selected fields.",
  "hibernate:context":
    "One persistence context preserves identity. Periodically clear a batch context after flushing to bound retained objects.",
  "hibernate:states":
    "Change a managed instance for tracked updates. When merging detached data, continue with the returned managed copy.",
  "hibernate:flush":
    "Explicit flush surfaces database errors earlier but can interrupt batching and still permits rollback.",
  "hibernate:transactions":
    "Keep related writes in one transaction. Break independent bulk work into chunks to reduce lock duration.",
  "hibernate:cascade":
    "Cascade lifecycle changes to owned children. Shared catalog entries need independent deletion rules.",
  "hibernate:fetch-pagination":
    "Page parent IDs before loading children. A single collection join can multiply rows and undermine the page boundary.",
  "hibernate:queries":
    "Parameters keep values separate from query structure. Dynamic sort fields instead need an allowed set of names.",
  "hibernate:locking":
    "Use versions for infrequent conflicts. Under sustained contention a short row lock can avoid repeated retries.",
  "hibernate:batching":
    "Batch compatible statements to reduce round trips. Bound batch size to control memory and failure recovery.",
  "hibernate:cache":
    "Cache stable shared lookups when invalidation is reliable. Prefer authoritative reads for rapidly changing stock.",
  "hibernate:orm-interview":
    "Compare generated SQL and row counts before choosing a fetch plan. Fewer statements can still transfer more rows.",
  "spring:boot":
    "Use defaults to start a conventional service. Take ownership of configuration where deployment constraints differ.",
  "spring:di":
    "Constructor injection makes required dependencies visible. A provider can defer expensive or scoped creation.",
  "spring:beans":
    "A stateless singleton avoids repeated creation. Request-specific mutable state needs a narrower lifetime.",
  "spring:autoconfig":
    "Auto-configuration reduces setup. An explicit bean offers control but can change which defaults apply.",
  "spring:configuration":
    "Typed settings allow startup validation. Individual property bindings are simpler for one isolated value.",
  "spring:profiles":
    "Profiles group environment behavior. External properties avoid a growing set of profiles for every value combination.",
  "spring:mvc":
    "A controller can format an HTTP response. Keep business operations in a service when another entry point needs them.",
  "spring:validation":
    "Validate shape at the request boundary. Check current stock atomically at write time.",
  "spring:errors":
    "Return stable error codes to callers. Keep internal exception detail in restricted logs tied to a request ID.",
  "spring:service":
    "A service boundary centralizes a use case. Splitting every small operation into its own transaction can lose atomicity.",
  "spring:propagation":
    "Join the caller for one atomic change. Independent transactions can survive its rollback and need extra connection capacity.",
  "spring:repositories":
    "Derived queries suit simple predicates. Explicit projections make complex read shapes and joins visible.",
  "spring:pagination":
    "Return a slice when only the next page matters. Exact totals may add a costly count query.",
  "spring:security-boundary":
    "Authenticate the caller at entry. Enforce ownership again where the requested resource is known.",
  "spring:security-filters":
    "Filter rules cover broad paths. Method checks can express resource-level policies shared by several endpoints.",
  "spring:cors":
    "Allow specific browser origins for cross-site access. Same-origin deployment reduces configuration but still requires authorization.",
  "spring:csrf":
    "Cookie authentication needs protection against unwanted browser submissions. Explicit authorization headers shift responsibility to token handling.",
  "spring:testing":
    "A slice test isolates request mapping quickly. A full context catches wiring errors at a higher startup cost.",
  "spring:integration-tests":
    "Use a real disposable database for dialect and transaction behavior. Fakes make business-rule tests faster.",
  "spring:actuator":
    "Expose minimal health signals for routing. Restrict diagnostic endpoints that disclose internal details.",
  "spring:metrics":
    "Use bounded labels for aggregated trends. Put individual request IDs in traces to avoid excessive time series.",
  "spring:async":
    "Background work reduces request waiting. A durable queue is needed when process failure must preserve work.",
  "spring:events":
    "In-process events simplify local coordination. A transactional outbox can survive a failure between commit and publication.",
  "spring:cache":
    "Short expiry limits stale reads but raises load. Explicit eviction reduces the stale interval when updates are observable.",
  "spring:idempotency":
    "A durable key can make retries safe. Scope it to the caller and operation and reject a conflicting payload.",
  "spring:deployment":
    "A rolling release preserves capacity but requires overlapping versions to understand shared data. A maintenance window simplifies incompatible changes.",
  "spring:security-testing":
    "A mocked identity tests access rules quickly. Exercise the real filter chain to verify authentication wiring.",
  "spring:spring-interview":
    "A synchronous receipt write gives an immediate result. Moving notification off the request path requires observable failure handling.",
};
