export const databaseTracks = [
  [
    "db",
    "DBMS and SQL",
    25,
    `
relational|Relations and keys|Identify candidate primary and foreign keys in a small schema|infographic|foundation|
filtering|Filtering and SQL nulls|Predict WHERE behavior under three-valued logic|code|foundation|relational
constraints|Safe writes and constraints|Insert, update and delete at the intended row grain|code|practical|filtering
joins|Joins and join cardinality|Predict multiplicity and preserve unmatched rows when intended|simulation|practical|filtering,constraints
aggregation|Grouping and aggregates|Separate row filters from group filters|code|practical|joins
subqueries|Subqueries and EXISTS|Choose a correlated or set-based existence check|comparison|practical|aggregation
cte|CTEs and recursion|Trace a base case and recursive expansion|trace|advanced|subqueries
windows|Window functions|Compute rank and running totals without collapsing rows|simulation|practical|aggregation
normalization|Normalization and anomalies|Explain when repetition creates a write anomaly|story|practical|relational
transactions|Atomic transactions|Place the database commit around a consistent state transition|flow|practical|constraints
conditional-update|Conditional writes|Prevent two confirmations for one seat|simulation|practical|transactions|ticket
isolation|Isolation and anomalies|Explain when two reads can observe different snapshots|simulation|advanced|transactions
locks|Locks and contention|Interpret competing resource ownership and blocking|simulation|advanced|transactions
mvcc|MVCC and snapshots|Trace visible row versions for a reader and writer|trace|advanced|isolation
wal|Write-ahead logging|Explain recovery after a committed write and a crash|trace|advanced|transactions
pages|Pages and full scans|Trace page visits for a simple table lookup|trace|foundation|filtering|index
b-tree|B+ tree point lookup|Trace separator descent and the leaf match|simulation|practical|pages|index
index-range|Index range scans|Follow leaf links and stop at the upper bound|simulation|practical|b-tree|index
composite-index|Composite index keys|Predict which predicates can narrow an ordered index search|simulation|advanced|b-tree
query-plan|Reading query plans|Distinguish estimated rows from observed rows and plan costs|story|advanced|pages
index-cost|Index costs and workload|Explain write overhead and when a sequential scan may win|comparison|advanced|query-plan
pagination|Offset and keyset pagination|Design stable pages under cursor and ordering requirements|comparison|practical|filtering
backup|Backups and point-in-time recovery|Choose a recovery procedure from loss and restore targets|story|practical|wal
replication|Replication and lag|Predict stale reads and recovery choices after a failover|simulation|advanced|transactions
db-interview|Database design interview|Defend a schema and a concurrency strategy for reservations|interview|advanced|conditional-update,index-range
`,
  ],
  [
    "hibernate",
    "Hibernate",
    16,
    `
entities|Entities and identity|Distinguish row identity from entity instances|comparison|foundation|db:relational,db:transactions
context|Persistence context|Trace management and identity inside a session|trace|practical|entities
states|Entity lifecycle states|Identify transient managed detached and removed instances|simulation|practical|context
flush|Dirty checking and flushing|Explain when a managed mutation reaches SQL|trace|practical|states
transactions|Hibernate transaction boundaries|Separate flush from commit and rollback|comparison|practical|flush,db:transactions
associations|Association ownership|Identify which side controls the foreign-key change|simulation|practical|entities
cascade|Cascade and orphan removal|Predict which dependent entities are persisted or deleted|simulation|advanced|associations
fetch|Lazy and eager fetching|Choose observation points for relationship loads|comparison|practical|context,associations
queries|Projection and query design|Choose entity loading or projections for a report|code|practical|context,db:filtering
n-plus-one|N plus one queries|Diagnose query amplification and choose a bounded fetch strategy|simulation|advanced|fetch
fetch-pagination|Collections and pagination|Avoid incompatible fetch strategies with paged roots|story|advanced|n-plus-one,queries,db:pagination
locking|Optimistic concurrency|Detect a stale write with a versioned entity|simulation|advanced|transactions
batching|Batch writes and memory|Bound managed state during large imports|trace|advanced|flush
cache|Session and shared caches|Explain scope and invalidation responsibilities|comparison|advanced|context
pool|Connection leases and saturation|Distinguish waiting for a pool lease from waiting for a database lock|trace|advanced|transactions,db:locks
orm-interview|ORM incident interview|Debug a query explosion and concurrent change safely|interview|advanced|n-plus-one,locking
`,
  ],
] as const;
