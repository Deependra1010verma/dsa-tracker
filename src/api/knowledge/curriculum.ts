// The complete set of parents is pinned to each reviewed joint task. A curriculum edit requires review.
export const foundations: Record<string, [string, string]> = {
  "java:stores":["java:generics,java:reference-copy", "Predict failure at compile time or at the actual store."],
  "java:framing":["java:resources,java:strings", "Recover at a record boundary even after invalid UTF-8."],
  "java:filecommit":["java:framing", "Handle short writes and failed replacement."],
  "java:jupiter":["java:exceptions,java:method-calls", "Expose inclusive limit and invalid input bugs with Jupiter."],
  "java:doubles":["java:jupiter,java:executors", "Separate deterministic unit tests from adapter integration tests."],
  "java:incident":["java:executors,java:exceptions", "Localize a failure with a minimal input and thread evidence."],
  "java:heaplab":["java:reachability,java:incident", "Separate allocation pressure from a growing retained set."],
  "java:capacity":["java:cancellation,java:atomicity", "Measure and release scarce permits during cancellation."],
  "java:receiptbatch":["java:filecommit,java:doubles,java:heaplab,java:capacity,java:equality,java:stores", "Validate a batch and reconcile bounded deliveries after failure."],
  "frontend:responsive": ["frontend:forms", "Check the semantic form before changing its layout."],
  "frontend:focus": ["frontend:forms", "Trace where an ordinary form places focus and reports errors."],
  "frontend:event-loop": ["frontend:closures", "Locate the callback's closure before predicting its execution order."],
  "frontend:promises": ["frontend:event-loop", "Identify the queued reaction after settling the combined promise."],
  "frontend:narrowing": ["frontend:closures", "Trace the value and reference used by a runtime guard."],
  "frontend:unions": ["frontend:narrowing", "Decode an unknown response before selecting the typed branch."],
  "frontend:rendering": ["frontend:event-loop", "Place layout reads relative to tasks and rendering opportunities."],
  "frontend:http-cache": ["net:http-cache", "Use the HTTP validator and age rules to interpret the browser timeline."],
  "frontend:storage": ["frontend:forms", "Apply the draft storage policy to the form's identity and submission."],
  "frontend:state": ["frontend:closures", "Trace the render snapshot captured by the handler."],
  "frontend:effects": ["frontend:state", "Trace the render update that changes the subscription key."],
  "frontend:keys": ["frontend:state", "Identify the state that persists when React matches the same component."],
  "frontend:architecture": ["frontend:state,frontend:keys", "Compare UI state ownership with the identity of keyed child components."],
  "frontend:races": ["frontend:effects,frontend:promises", "Apply cleanup and cancellation reasoning before accepting a response."],
  "frontend:next-rendering": ["frontend:state,frontend:rendering", "Distinguish the first visible React view and the first interactive update."],
  "frontend:next-cache": ["frontend:next-rendering,frontend:http-cache", "Separate route rendering from HTTP and server data reuse."],
  "frontend:next-routing": ["frontend:next-rendering", "Identify which component state belongs to the shared layout."],
  "frontend:performance": ["frontend:rendering", "Use layout and paint boundaries to isolate interaction delay."],
  "frontend:security": ["frontend:narrowing,spring:security-boundary", "Validate incoming data and enforce authority at the owning service."],
  "frontend:testing": ["frontend:forms,frontend:focus,frontend:races", "Exercise the form and deliberately reorder the API completions."],
  "frontend:api-recovery": ["frontend:races,frontend:http-cache,spring:idempotency", "Use request identity, HTTP outcomes and the server receipt to reconcile a save."],
  "frontend:debugging": ["frontend:api-recovery,frontend:performance", "Compare actual persistence with the client update and measure the failing phase."],
  "java:scope": [
    "java:types",
    "Scope controls which typed binding a name denotes.",
  ],
  "java:reference-copy": [
    "java:method-calls",
    "Copy a primitive and a reference and compare what each copy can change.",
  ],
  "java:method-calls": [
    "java:scope",
    "Trace each parameter, returned value and caller assignment after practicing scope.",
  ],
  "java:null": ["java:string-building", "After using text and simple objects, distinguish a missing reference from a numeric zero."],
  "java:strings": [
    "java:reference-copy",
    "Distinguish a String reference from its characters.",
  ],
  "java:string-building": [
    "java:strings",
    "Compare repeated immutable concatenation with one mutable buffer.",
  ],
  "java:exceptions": [
    "java:method-calls",
    "Trace which call frame can handle an exceptional return.",
  ],
  "java:resources": [
    "java:exceptions",
    "Explain what closes when the body and cleanup both fail.",
  ],
  "java:generics": [
    "java:null,oop:records,oop:interfaces,java:exceptions",
    "Use the foundations on references, text, objects and wrappers to understand type arguments.",
  ],
  "java:collections": [
    "java:generics",
    "Predict which element operations the declared collection type allows.",
  ],
  "java:equality": [
    "java:collections,oop:object-contracts",
    "Trace which key an equality-based collection considers already present.",
  ],
  "java:comparators": [
    "java:collections",
    "An ordered collection needs a consistent rule for ties.",
  ],
  "java:views": [
    "java:collections",
    "A backed view can mutate the underlying collection.",
  ],
  "java:iteration": [
    "java:collections",
    "Check what happens to the traversal cursor after a structural edit.",
  ],
  "java:lambdas": [
    "java:method-calls",
    "Trace which method signature supplies the lambda target.",
  ],
  "java:optional": [
    "java:lambdas",
    "Map the present branch without executing it for an absent value.",
  ],
  "java:streams": [
    "java:lambdas,java:collections",
    "Follow a collection source through a deferred function pipeline.",
  ],
  "java:collectors": [
    "java:streams",
    "A collector defines accumulation and combination for stream elements.",
  ],
  "java:class-loading": [
    "java:method-calls",
    "Identify when the first active use of a static method initializes a class.",
  ],
  "java:reachability": [
    "java:reference-copy,java:class-loading",
    "Trace reference paths from roots before deciding what is collectible.",
  ],
  "java:memory-model": [
    "java:reference-copy,java:class-loading",
    "First distinguish a shared object from its thread-local reference copies.",
  ],
  "java:atomicity": [
    "java:memory-model",
    "Compare visibility guarantees with indivisibility of a compound update.",
  ],
  "java:executors": [
    "java:resources,java:atomicity",
    "A pool owns resources that need a shutdown policy.",
  ],
  "java:cancellation": [
    "java:executors",
    "Trace what the worker can still do after the caller cancels a task.",
  ],
  "oop:classes": ["java:types", "Fields give each instance its typed state."],
  "oop:constructors": [
    "oop:classes",
    "Determine which fields must be initialized before the instance escapes.",
  ],
  "oop:encapsulation": [
    "oop:classes",
    "Check which field updates can break a class invariant.",
  ],
  "oop:records": [
    "oop:constructors,oop:object-contracts",
    "Trace validation in a record’s canonical constructor.",
  ],
  "oop:interfaces": [
    "oop:classes",
    "Separate the concrete instance from operations exposed to its client.",
  ],
  "oop:composition": [
    "oop:interfaces,oop:records",
    "Identify the contract a collaborating object must satisfy.",
  ],
  "oop:inheritance": [
    "oop:interfaces",
    "Test whether a subtype honors the behavior promised by its interface.",
  ],
  "oop:dispatch": [
    "oop:inheritance",
    "Trace which override handles a call through a base reference.",
  ],
  "oop:abstract-types": [
    "oop:interfaces,oop:inheritance",
    "Separate inherited implementation from the remaining abstract obligations.",
  ],
  "oop:enum-models": [
    "oop:constructors",
    "Construct each constant with its associated data.",
  ],
  "oop:sealed-models": [
    "oop:interfaces,oop:records",
    "Identify the permitted implementations visible to an exhaustive client.",
  ],
  "oop:object-contracts": [
    "oop:classes",
    "Compare two instances with identical field values.",
  ],
  "oop:dependency-direction": [
    "oop:composition",
    "Separate the policy object's dependency from its concrete collaborator.",
  ],
  "oop:behavior-refactor": [
    "oop:encapsulation,oop:composition",
    "Move a behavior while keeping state private and delegating through a collaborator.",
  ],
  "oop:model-interview": [
    "oop:constructors,oop:abstract-types",
    "Explain construction invariants and which subtype decisions remain open.",
  ],
  "db:constraints": [
    "db:filtering",
    "Relate a uniqueness constraint to row identity.",
  ],
  "db:filtering": [
    "db:relational",
    "Use column domains to predict which rows survive a predicate.",
  ],
  "db:joins": [
    "db:filtering,db:constraints",
    "Check key cardinality before predicting output multiplicity.",
  ],
  "db:aggregation": [
    "db:joins",
    "Separate input filtering from conditions on grouped results.",
  ],
  "db:subqueries": [
    "db:aggregation",
    "Compare an existence test with a join that can multiply matches.",
  ],
  "db:cte": [
    "db:subqueries",
    "Give an intermediate query result a name and state its row shape.",
  ],
  "db:windows": [
    "db:aggregation",
    "Compare one result per group with a value attached to every input row.",
  ],
  "db:normalization": [
    "db:relational",
    "Trace an update anomaly caused by storing the same fact in multiple rows.",
  ],
  "db:transactions": [
    "db:constraints",
    "Identify the constraints a multi-write operation must preserve.",
  ],
  "db:conditional-update": [
    "db:transactions",
    "Compare a guarded write with a separate check in a transaction.",
  ],
  "db:isolation": [
    "db:transactions",
    "Interleave two transaction boundaries before asking which versions are visible.",
  ],
  "db:locks": [
    "db:transactions",
    "Identify which transaction owns a lock and when it can release it.",
  ],
  "db:mvcc": [
    "db:isolation",
    "Use a snapshot boundary to decide which historical version is visible.",
  ],
  "db:wal": [
    "db:transactions",
    "Distinguish committing a transaction from flushing every changed page.",
  ],
  "db:pages": [
    "db:filtering",
    "Count the pages visited even if very few rows pass a filter.",
  ],
  "db:b-tree": [
    "db:pages",
    "Track how many page reads a tree descent requires.",
  ],
  "db:index-range": [
    "db:b-tree",
    "Trace the path to the first matching leaf before walking its neighbors.",
  ],
  "db:composite-index": [
    "db:b-tree",
    "Order compound keys in a leaf before testing a partial lookup.",
  ],
  "db:query-plan": [
    "db:pages",
    "Compare page reads implied by the candidate access paths.",
  ],
  "db:index-cost": [
    "db:query-plan",
    "Compare read savings with maintenance cost using an actual access plan.",
  ],
  "db:pagination": [
    "db:filtering",
    "Specify a stable order and filter rows after the last returned key.",
  ],
  "db:backup": [
    "db:wal",
    "Locate the log position needed to replay changes after a snapshot.",
  ],
  "db:replication": [
    "db:transactions",
    "Distinguish a local commit from visibility at a follower.",
  ],
  "db:db-interview": [
    "db:conditional-update,db:index-range",
    "Defend a write invariant and the expected lookup cost separately.",
  ],
  "os:threads": [
    "os:processes",
    "Separate process resources from each thread’s execution state.",
  ],
  "os:syscalls": [
    "os:processes",
    "Trace a process requesting a privileged service.",
  ],
  "os:scheduling": [
    "os:threads,os:syscalls",
    "Identify runnable threads before comparing scheduling choices.",
  ],
  "os:context": [
    "os:scheduling",
    "Trace what is saved when the scheduler switches tasks.",
  ],
  "os:vm": [
    "os:processes",
    "Separate per-process addresses from physical storage.",
  ],
  "os:paging": [
    "os:vm",
    "Split a virtual address into page number and offset.",
  ],
  "os:faults": [
    "os:paging",
    "Check the page table entry before deciding whether a fault is legal.",
  ],
  "os:memory-mapping": [
    "os:paging,os:files",
    "Mark which pages of a mapped file are actually resident.",
  ],
  "os:files": [
    "os:syscalls",
    "Follow a file descriptor through open and read requests.",
  ],
  "os:filesystem": [
    "os:files",
    "Relate a path lookup to file metadata and data blocks.",
  ],
  "os:sync": ["os:threads", "Interleave two threads updating the same state."],
  "os:conditions": [
    "os:sync",
    "Check a condition predicate while holding its associated lock.",
  ],
  "os:deadlock": [
    "os:sync",
    "Draw the wait cycle induced by acquiring multiple locks.",
  ],
  "os:ipc": [
    "os:processes,os:files",
    "Compare distinct address spaces with descriptors that share a channel.",
  ],
  "os:io": [
    "os:files",
    "Distinguish waiting for a file operation from doing CPU work.",
  ],
  "os:signals": [
    "os:syscalls",
    "Explain how a signal can interrupt a waiting system call.",
  ],
  "os:containers": [
    "os:processes,os:vm",
    "Identify which view of process resources is isolated.",
  ],
  "os:observability": [
    "os:scheduling,os:vm,os:io",
    "Compare runnable time, page faults and blocked reads before diagnosing latency.",
  ],
  "os:os-interview": [
    "os:deadlock,os:observability",
    "Distinguish a wait cycle from CPU saturation using execution observations.",
  ],
  "net:dns": ["net:url,net:ip", "A resolver needs the hostname parsed from the URL."],
  "net:dns-cache": [
    "net:dns",
    "Trace which resolver answer can be reused before expiry.",
  ],
  "net:ip": [
    "net:layers",
    "Identify the network layer that forwards packets between links.",
  ],
  "net:cidr": [
    "net:ip",
    "Mark the address bits that determine prefix membership.",
  ],
  "net:lan": ["net:ip", "Distinguish the target IP from the local next hop."],
  "net:nat": ["net:ip,net:lan", "Track which source address a gateway rewrites."],
  "net:transport": [
    "net:ip",
    "Separate host addressing from application endpoint selection.",
  ],
  "net:tcp": [
    "net:transport",
    "Explain what reliable ordered delivery adds to a transport interface.",
  ],
  "net:tcp-loss": [
    "net:tcp",
    "Trace acknowledgements and missing sequence ranges.",
  ],
  "net:tls": [
    "net:tcp,net:http",
    "Place the secure handshake relative to the underlying connection.",
  ],
  "net:http": ["net:url", "Map the parsed authority and path to a request."],
  "net:http-cache": [
    "net:http",
    "Check method and response metadata before reusing a representation.",
  ],
  "net:http-versions": [
    "net:tcp,net:http",
    "Compare request multiplexing with ordering in the underlying transport.",
  ],
  "net:proxies": [
    "net:http",
    "Trace which endpoint receives the forwarded request.",
  ],
  "net:load-balancing": [
    "net:proxies",
    "Identify where an intermediary selects an upstream instance.",
  ],
  "net:websocket": [
    "net:http",
    "Compare a request-response exchange with a persistent bidirectional channel.",
  ],
  "net:timeouts": [
    "net:http,net:tcp",
    "Separate waiting for a connection from waiting for an application response.",
  ],
  "net:net-interview": [
    "net:dns,net:tls,net:http,net:timeouts,net:load-balancing",
    "Explain name resolution, secure setup and request handling in order.",
  ],
  "spring:boot": [
    "oop:classes",
    "Identify which application class anchors startup.",
  ],
  "spring:di": [
    "spring:boot,oop:composition",
    "Locate the dependency supplied to a composed service.",
  ],
  "spring:beans": [
    "spring:di",
    "Distinguish choosing a dependency from managing its lifetime.",
  ],
  "spring:autoconfig": [
    "spring:boot,spring:beans",
    "Predict which default component backs off when a bean already exists.",
  ],
  "spring:configuration": [
    "spring:boot",
    "Identify which startup values affect component creation.",
  ],
  "spring:profiles": [
    "spring:configuration",
    "Resolve a setting when two environments supply different values.",
  ],
  "spring:mvc": [
    "spring:boot,spring:autoconfig,net:http",
    "Trace an HTTP request from bootstrapped application to controller.",
  ],
  "spring:validation": [
    "spring:mvc",
    "Identify the bound argument checked before handler logic.",
  ],
  "spring:errors": [
    "spring:validation",
    "Follow a controller exception into response mapping.",
  ],
  "spring:service": [
    "spring:mvc,spring:di,spring:errors",
    "Trace a controller call into an injected business service.",
  ],
  "spring:transactions": [
    "spring:service,db:transactions,hibernate:transactions",
    "Place a transaction boundary around service work spanning several writes.",
  ],
  "spring:propagation": [
    "spring:transactions",
    "Compare joining an existing transaction with obtaining a separate one.",
  ],
  "spring:repositories": [
    "spring:transactions,hibernate:queries",
    "Identify which persistence operations the service delegates.",
  ],
  "spring:pagination": [
    "spring:repositories,db:pagination",
    "Translate a page request into stable database ordering.",
  ],
  "spring:security-boundary": [
    "spring:mvc",
    "Locate the checks that must happen before a controller runs.",
  ],
  "spring:security-filters": [
    "spring:security-boundary",
    "Trace the order of checks before dispatch.",
  ],
  "spring:cors": [
    "spring:security-boundary,net:url",
    "Compare the origin of the calling page with the target endpoint.",
  ],
  "spring:csrf": [
    "spring:security-boundary",
    "Distinguish an authenticated browser request from the user's intent.",
  ],
  "spring:testing": [
    "spring:service",
    "Replace a service collaborator to isolate a business rule.",
  ],
  "spring:integration-tests": [
    "spring:testing",
    "Identify which assumptions require a real application context.",
  ],
  "spring:actuator": [
    "spring:boot",
    "Decide which runtime signals the started application should expose.",
  ],
  "spring:metrics": [
    "spring:actuator",
    "Turn an operational signal into a measurement with controlled dimensions.",
  ],
  "spring:async": [
    "spring:service,java:executors",
    "Identify what leaves the request thread when a service delegates work.",
  ],
  "spring:events": [
    "spring:transactions",
    "Distinguish publishing during an update from acting after commit.",
  ],
  "spring:cache": [
    "spring:service",
    "Decide which service results can be reused and invalidated.",
  ],
  "spring:resilience": [
    "net:timeouts,spring:service",
    "Bound retries at the service boundary using the downstream time budget.",
  ],
  "spring:idempotency": [
    "spring:transactions",
    "Decide where a deduplication record and its effect must commit together.",
  ],
  "spring:deployment": [
    "spring:boot,spring:actuator",
    "Check startup and readiness before sending traffic to a new instance.",
  ],
  "spring:security-testing": [
    "spring:integration-tests,spring:security-filters",
    "Test permitted and denied paths through the real request boundary.",
  ],
  "spring:spring-interview": [
    "spring:idempotency,spring:metrics,spring:validation,spring:pagination,spring:integration-tests,hibernate:orm-interview",
    "Defend input validation, duplicate handling and observability together.",
  ],
  "hibernate:entities": [
    "db:relational,db:transactions",
    "Map a row key to the identity of a persistent object.",
  ],
  "hibernate:context": [
    "hibernate:entities",
    "Identify which instance represents a given database key in a session.",
  ],
  "hibernate:states": [
    "hibernate:context",
    "Decide whether an object is currently tracked by the persistence context.",
  ],
  "hibernate:flush": [
    "hibernate:states",
    "Predict which pending changes an ORM can detect.",
  ],
  "hibernate:transactions": [
    "hibernate:flush,db:transactions",
    "Separate sending SQL from making the transaction durable.",
  ],
  "hibernate:associations": [
    "hibernate:entities",
    "Relate entity identity to the foreign key that connects two records.",
  ],
  "hibernate:cascade": [
    "hibernate:associations",
    "Specify which operation propagates across an association.",
  ],
  "hibernate:fetch": [
    "hibernate:context,hibernate:associations",
    "Trace when following an association in a session triggers a load.",
  ],
  "hibernate:n-plus-one": [
    "hibernate:fetch",
    "Count queries issued when traversal encounters unloaded associations.",
  ],
  "hibernate:fetch-pagination": [
    "hibernate:n-plus-one,hibernate:queries,db:pagination",
    "Compare row multiplication with issuing a separate query per parent.",
  ],
  "hibernate:queries": [
    "hibernate:context,db:filtering",
    "Determine whether query results share managed identity.",
  ],
  "hibernate:locking": [
    "hibernate:transactions",
    "Locate the transaction where a version conflict is detected.",
  ],
  "hibernate:batching": [
    "hibernate:flush",
    "Group compatible SQL statements emitted during synchronization.",
  ],
  "hibernate:cache": [
    "hibernate:context",
    "Separate a session identity lookup from shared cache reuse.",
  ],
  "hibernate:pool":["hibernate:transactions,db:locks","Separate transaction duration from lock time and lease acquisition."],
  "hibernate:orm-interview": [
    "hibernate:n-plus-one,hibernate:locking",
    "Defend a fetch plan and a concurrent update policy independently.",
  ],
  "lld:requirements": [
    "oop:constructors",
    "Translate a requirement into conditions on legal initial state.",
  ],
  "lld:responsibilities": [
    "lld:requirements",
    "Assign each required decision to an owner.",
  ],
  "lld:value-objects": [
    "lld:responsibilities,oop:object-contracts",
    "Decide which values are interchangeable as map keys.",
  ],
  "lld:boundaries": [
    "lld:responsibilities,oop:dependency-direction",
    "Identify the side that owns an abstraction.",
  ],
  "lld:uml": [
    "lld:responsibilities",
    "Use a diagram to show collaborations between responsibility owners.",
  ],
  "lld:strategy": [
    "lld:responsibilities",
    "Extract the decision that varies independently of its caller.",
  ],
  "lld:factory": [
    "lld:value-objects",
    "Centralize valid creation of constrained objects.",
  ],
  "lld:adapter": [
    "lld:boundaries",
    "Translate one interface while protecting the consumer contract.",
  ],
  "lld:decorator": [
    "lld:strategy",
    "Compare wrapping an existing behavior with selecting a replacement policy.",
  ],
  "lld:observer": [
    "lld:responsibilities",
    "Decouple event producers from consumers with separate responsibilities.",
  ],
  "lld:state": [
    "lld:requirements",
    "Turn required transitions into an explicit state model.",
  ],
  "lld:commands": [
    "lld:state",
    "Represent a requested transition and its replay semantics.",
  ],
  "lld:repository": [
    "lld:boundaries,lld:value-objects",
    "Design a persistence port independent of the storage adapter.",
  ],
  "lld:errors": [
    "lld:requirements",
    "Specify which invalid requests callers can recover from.",
  ],
  "lld:concurrency": [
    "lld:state,java:atomicity",
    "Protect a legal state transition from concurrent interleaving.",
  ],
  "lld:testing": [
    "lld:boundaries",
    "Use a boundary to substitute a deterministic test collaborator.",
  ],
  "lld:reservation": [
    "lld:state,lld:concurrency",
    "Trace two claims against the same available item.",
  ],
  "lld:scheduler": [
    "lld:state,java:executors",
    "Represent a job lifecycle separately from executor ownership.",
  ],
  "lld:refactoring": [
    "lld:testing,lld:responsibilities",
    "Move responsibilities under characterization tests.",
  ],
  "lld:lld-interview": [
    "lld:reservation,lld:scheduler",
    "Compare invariants in resource reservation and scheduled work.",
  ],
  "hld:estimation": [
    "hld:requirements",
    "Estimate peak demand from an explicit workload.",
  ],
  "hld:apis": [
    "hld:requirements",
    "Express externally observable requirements as operations.",
  ],
  "hld:ownership": [
    "hld:requirements",
    "Assign authority for each required state change.",
  ],
  "hld:balancing": [
    "hld:estimation,net:load-balancing",
    "Trace how a routing choice distributes requests across replicas.",
  ],
  "hld:scaling": [
    "hld:estimation",
    "Translate demand estimates into capacity per instance.",
  ],
  "hld:cache": [
    "hld:ownership",
    "Identify the authoritative copy before deciding what can be cached.",
  ],
  "hld:invalidation": [
    "hld:cache",
    "Trace stale values through an update and cache refill.",
  ],
  "hld:cdn": [
    "hld:cache,net:http-cache",
    "Decide which response an edge location may reuse.",
  ],
  "hld:partitioning": [
    "hld:ownership",
    "Choose a partition key consistent with ownership of writes.",
  ],
  "hld:replication": [
    "db:replication",
    "Explain which database changes a replica has already applied.",
  ],
  "hld:multi-region": [
    "hld:replication",
    "Compare replication delay with the consistency required across regions.",
  ],
  "hld:queues": [
    "hld:ownership",
    "Assign responsibility for acknowledging and retrying work.",
  ],
  "hld:streaming": [
    "hld:queues,hld:partitioning",
    "Relate ordering guarantees to an individual partition and its consumer.",
  ],
  "hld:outbox": [
    "hld:queues,db:transactions",
    "Coordinate durable state change with eventual publication.",
  ],
  "hld:sagas": [
    "hld:outbox",
    "Track a local commit that must trigger the next step or compensation.",
  ],
  "hld:rate-limit": [
    "hld:estimation",
    "Translate peak traffic into an admission budget.",
  ],
  "hld:overload": [
    "hld:queues,hld:rate-limit",
    "Compare queue growth with admitted load and service capacity.",
  ],
  "hld:reliability": [
    "hld:requirements",
    "Express a user-facing requirement as a measurable reliability objective.",
  ],
  "hld:observability": [
    "hld:ownership,hld:reliability",
    "Assign a service owner and measure failures at its boundary.",
  ],
  "hld:disaster-recovery": [
    "hld:reliability,hld:replication",
    "Compare recovery objectives with the data available after replication lag.",
  ],
  "hld:feed": [
    "hld:partitioning,hld:queues",
    "Trace queued fan-out work across follower partitions.",
  ],
  "hld:storage": [
    "hld:cdn,hld:apis",
    "Separate the upload API from subsequent edge delivery.",
  ],
  "hld:notifications": [
    "hld:queues,hld:rate-limit",
    "Bound queued delivery attempts by the downstream provider budget.",
  ],
  "hld:hld-interview": [
    "hld:feed,hld:storage,hld:notifications",
    "Compare fan-out, file delivery and notification failure modes.",
  ],
  "devops:build": [
    "devops:git",
    "Tie a build artifact to the exact source revision.",
  ],
  "devops:ci": [
    "devops:build",
    "Reproduce the build in a clean automated job.",
  ],
  "devops:deployment": [
    "devops:ci",
    "Promote the tested artifact through deployment environments.",
  ],
  "devops:containers": [
    "os:containers",
    "Distinguish packaged user space from kernel resource isolation.",
  ],
  "devops:image-security": [
    "devops:build,devops:containers",
    "Trace which dependency layers enter the final image during the build.",
  ],
  "devops:networking": [
    "net:ip",
    "Check which address a service can reach across a subnet boundary.",
  ],
  "devops:config": [
    "devops:deployment",
    "Separate environment configuration from artifact promotion.",
  ],
  "devops:iam": [
    "devops:networking",
    "Distinguish network reachability from permission to use a resource.",
  ],
  "devops:storage": [
    "devops:networking",
    "Trace what happens to a remote volume when connectivity fails.",
  ],
  "devops:compute": [
    "devops:containers",
    "Size a workload using its runtime resource constraints.",
  ],
  "devops:orchestration": [
    "devops:compute,devops:networking,devops:config",
    "Assign workload instances to available compute capacity.",
  ],
  "devops:probes": [
    "devops:orchestration",
    "Explain when an orchestrator should restart or withhold traffic.",
  ],
  "devops:release": [
    "devops:deployment,devops:probes",
    "Use readiness signals to decide whether a rollout should continue.",
  ],
  "devops:iac": [
    "devops:config",
    "Compare desired configuration with actual provisioned resources.",
  ],
  "devops:observability": [
    "devops:orchestration,hld:reliability",
    "Measure the user impact of failures across changing replicas.",
  ],
  "devops:incident": [
    "devops:observability,devops:release",
    "Correlate a symptom with a release and verify the effect of mitigation.",
  ],
  "devops:backup": [
    "devops:storage,hld:disaster-recovery",
    "Test restoration against recovery time and data loss budgets.",
  ],
  "devops:cost": [
    "devops:compute,devops:storage",
    "Estimate recurring spend for compute and retained data separately.",
  ],
  "devops:devops-interview": [
    "devops:incident,devops:iam",
    "Explain an incident while respecting access boundaries.",
  ],
};
