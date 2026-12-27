export const designTracks = [
  [
    "lld",
    "Low-Level Design",
    20,
    `
requirements|Use cases and invariants|Turn a vague feature into observable behavior and invariants|story|foundation|oop:constructors
responsibilities|Responsibilities and collaboration|Place decisions with the object that owns the required state|flow|practical|requirements
value-objects|Entities and value objects|Choose equality and mutation rules for domain values|comparison|practical|responsibilities,oop:object-contracts
boundaries|Ports and adapters|Isolate infrastructure at replaceable boundaries|flow|practical|responsibilities,oop:dependency-direction
uml|Useful class and sequence diagrams|Sketch ownership and message order for one workflow|infographic|foundation|responsibilities
strategy|Strategy and policy objects|Vary an algorithm independently of its caller|code|practical|responsibilities
factory|Factories and construction|Collect invariant-preserving construction logic at one boundary|code|practical|value-objects
adapter|Adapter and facade|Separate shape conversion from simplification of a subsystem|comparison|practical|boundaries
decorator|Decorator and middleware|Layer behavior with explicit ordering and outcome propagation|trace|practical|strategy
observer|Observer and event delivery|Explain removal ordering and ownership of subscribers|simulation|advanced|responsibilities
state|State machines|Encode legal transitions and reject invalid events|simulation|practical|requirements
commands|Commands and replay|Model an operation with inputs and explicit outcomes|code|advanced|state
repository|Repository abstraction|Name the collection operations required by domain policy|code|practical|boundaries,value-objects
errors|Domain error contracts|Explain when a typed outcome or exception is appropriate|comparison|practical|requirements
concurrency|Concurrent domain objects|Locate synchronization around an invariant|simulation|advanced|state,java:atomicity
testing|Testable designs|Choose seams for time and nondeterministic dependencies|story|practical|boundaries
reservation|Reservation system lab|Assign ownership for a hold cancellation and confirmation|simulation|advanced|state,concurrency
scheduler|Task scheduler lab|Model task priorities and lifecycle without leaking executor state|simulation|advanced|state,java:executors
refactoring|Refactoring an overgrown model|Simplify dependencies while preserving behavior|story|advanced|testing,responsibilities
lld-interview|Low-level design interview|Explain a design and revise it when constraints change|interview|advanced|reservation,scheduler
`,
  ],
  [
    "hld",
    "High-Level Design",
    25,
    `
requirements|Functional and reliability requirements|Choose measurable limits and clarify scope|story|foundation|
estimation|Capacity estimation|Approximate peak load and storage from stated assumptions|code|practical|requirements
apis|API contracts and compatibility|Define stable resources and evolvable request shapes|code|practical|requirements
ownership|Service and data ownership|Identify a single owner for each mutable invariant|flow|practical|requirements
balancing|Routing and load balancing|Choose balancing boundaries across a fleet|infographic|practical|estimation,net:load-balancing
scaling|Vertical and horizontal scaling|Identify which bottleneck each scaling strategy addresses|comparison|practical|estimation
cache|Cache placement|Pick a cache boundary and freshness policy|simulation|practical|ownership
invalidation|Cache invalidation and stampedes|Explain stale-read and synchronized-expiry behavior|simulation|advanced|cache
cdn|CDNs and edge delivery|Move cacheable responses near users while protecting private data|flow|practical|cache,net:http-cache
partitioning|Data partitioning|Choose a key and detect hotspots|simulation|advanced|ownership
replication|Replication and consistency|Choose a reader's freshness boundary under lag|simulation|advanced|db:replication
multi-region|Multi-region placement|Compare cost latency and failure isolation across regions|comparison|advanced|replication
queues|Message queues and delivery|Reason about retries duplicates and consumer acknowledgement|trace|practical|ownership
streaming|Streams and consumer offsets|Explain replay ordering and retention by partition|simulation|advanced|queues,partitioning
outbox|Transactional outbox|Bridge a committed change to reliable message publication|trace|advanced|queues,db:transactions
sagas|Sagas and compensation|Model partial progress and compensation boundaries|simulation|advanced|outbox
rate-limit|Rate limiting|Choose a scope and policy with a burst requirement|simulation|practical|estimation
overload|Load shedding and backpressure|Bound queued work and reject before exhausting capacity|simulation|advanced|queues,rate-limit
reliability|SLIs SLOs and error budgets|Define a measurable reliability target along an actual user path|story|practical|requirements
observability|Distributed observability|Correlate latency and failures across service boundaries|flow|practical|ownership,reliability
disaster-recovery|Disaster recovery|Choose replication and restoration from RTO and RPO|story|advanced|reliability,replication
feed|Feed design case|Compare fan-out choices under skew and freshness goals|simulation|advanced|partitioning,queues
storage|File delivery design case|Design a content upload and download path with ownership|flow|advanced|cdn,apis
notifications|Notification service case|Design retry and deduplication for multiple delivery channels|simulation|advanced|queues,rate-limit
hld-interview|System design interview|Justify capacity trade-offs and follow a failure through the design|interview|advanced|feed,storage,notifications
`,
  ],
] as const;
