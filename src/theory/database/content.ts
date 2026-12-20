import type { LabId } from "./Labs";
import { databaseTracks } from "./manifest";
import type { Diagram } from "../film/StoryDiagram";

export const isolationTopic = "db:isolation";
export const databaseLabs: Partial<Record<string, LabId>> = {
  "db:joins": "joins",
  "hibernate:states": "entity",
  "hibernate:n-plus-one": "queries",
};

const pg = "https://www.postgresql.org/docs/17/";
const jpa =
  "https://jakarta.ee/specifications/persistence/3.1/jakarta-persistence-spec-3.1";
const orm =
  "https://docs.hibernate.org/orm/6.6/userguide/html_single/Hibernate_User_Guide.html";
const references = {
  hikari:["HikariCP 6.3.3 · Pool configuration","https://github.com/brettwooldridge/HikariCP/tree/HikariCP-6.3.3"],
  ddl: ["PostgreSQL 17 · Constraints", pg + "ddl-constraints.html"],
  rows: [
    "PostgreSQL 17 · Table expressions",
    pg + "queries-table-expressions.html",
  ],
  compare: [
    "PostgreSQL 17 · Comparison and NULL",
    pg + "functions-comparison.html",
  ],
  sub: ["PostgreSQL 17 · Subquery expressions", pg + "functions-subquery.html"],
  cte: ["PostgreSQL 17 · WITH queries", pg + "queries-with.html"],
  views: ["PostgreSQL 17 · CREATE VIEW", pg + "sql-createview.html"],
  windows: ["PostgreSQL 17 · Window functions", pg + "tutorial-window.html"],
  design: [
    "IBM · Database normalization",
    "https://www.ibm.com/think/topics/database-normalization",
  ],
  tx: ["PostgreSQL 17 · Transactions", pg + "tutorial-transactions.html"],
  isolation: [
    "PostgreSQL 17 · Transaction isolation",
    pg + "transaction-iso.html",
  ],
  locks: ["PostgreSQL 17 · Explicit locking", pg + "explicit-locking.html"],
  mvcc: ["PostgreSQL 17 · MVCC", pg + "mvcc-intro.html"],
  wal: ["PostgreSQL 17 · Write-ahead logging", pg + "wal-intro.html"],
  pages: [
    "PostgreSQL 17 · Storage page layout",
    pg + "storage-page-layout.html",
  ],
  btree: ["PostgreSQL 17 · B-tree indexes", pg + "btree.html"],
  multi: [
    "PostgreSQL 17 · Multicolumn indexes",
    pg + "indexes-multicolumn.html",
  ],
  plan: ["PostgreSQL 17 · Using EXPLAIN", pg + "using-explain.html"],
  limits: ["PostgreSQL 17 · LIMIT and OFFSET", pg + "queries-limit.html"],
  backup: [
    "PostgreSQL 17 · Continuous archiving and recovery",
    pg + "continuous-archiving.html",
  ],
  repl: [
    "PostgreSQL 17 · Log shipping and replication",
    pg + "warm-standby.html",
  ],
  jpa: ["Jakarta Persistence 3.1 · Specification", jpa],
  orm: ["Hibernate ORM 6.6 · User Guide", orm],
  fetch: ["Hibernate ORM 6.6 · Fetching", orm + "#fetching"],
  batch: ["Hibernate ORM 6.6 · Batching", orm + "#batch"],
  cache: ["Hibernate ORM 6.6 · Caching", orm + "#caching"],
  lock: ["Hibernate ORM 6.6 · Locking", orm + "#locking"],
} as const;

const catalog = [
  [
    "Data shape and query results",
    `
db:relational|Keys and relationships|One team, many staff rows|Teams: id>Staff: team_id;Staff: id>One employee|A relation describes rows over named attributes. Candidate keys identify rows uniquely and minimally. Choose one primary key. A composite key may need both order ID and line number. A nullable foreign key can represent an optional staff team.|A foreign key protects valid references. It does not enforce one-to-one cardinality unless the referencing key is also unique.|Model employee assignments where a person can belong to multiple teams over time.|ddl
db:constraints|Constraints that guard data|Invalid rows stop at the write boundary|Unknown team>Foreign key;Negative stock>CHECK constraint|Use primary and unique constraints for identity, foreign keys for references, and CHECK plus NOT NULL where a value is required. Keep important invariants in the database even when an API validates inputs too.|A PostgreSQL CHECK passes if its expression is true or unknown. Use NOT NULL to reject absent quantities.|Where should you reject a missing SKU, a duplicate SKU and a negative quantity?|ddl
db:filtering|Filters, NULL and ordering|WHERE keeps only true|Comparison to NULL>UNKNOWN;IS NULL>True for absent value|SQL comparisons involving NULL normally produce UNKNOWN. Use IS NULL to detect absence, and PostgreSQL IS NOT DISTINCT FROM for null-safe equality. End ordered reports with a tie-breaker such as id and specify NULL placement where it matters.|Writing column = NULL will not match missing values. A query without ORDER BY has no promised presentation order.|Why can a filter using NOT omit rows whose quantity is unknown?|rows,compare
db:joins|Where Did That Row Come From?|Each matching pair produces a row|Ada + Bo>Fulfillment;Cy>NULL-extended team|INNER returns matched pairs. LEFT keeps unmatched rows from the left, RIGHT keeps those on the right, and FULL keeps unmatched rows from both. The ON condition determines matches before NULL extension.|A filter on right-side columns in WHERE can remove NULL-extended rows. Two staff in one team produce two pairs.|Predict the rows when a finance team has no staff and one staff member has no team.|rows
db:aggregation|Grouping and HAVING|Reduce rows into groups|WHERE>Filter input rows;HAVING>Filter grouped output|Group staff by team to count assignments. In a left join use COUNT(staff.id) to count matched staff, since COUNT(*) also counts an unmatched team's placeholder row. HAVING restricts completed groups.|COUNT(column) ignores NULL. COUNT(*) counts input rows.|How would you show all teams with their staff counts, then keep only teams with two or more staff?|rows
db:subqueries|Subqueries and EXISTS|Ask whether a matching row exists|Team ID>Correlated predicate;No matching staff>NOT EXISTS|A correlated subquery refers to values from the outer row. Find empty teams with NOT EXISTS over staff keyed by each team. Avoid assuming the optimizer physically runs a full inner search per outer row.|NOT IN can return UNKNOWN if its subquery contains NULL. Compare it with NOT EXISTS before using either as an anti-join.|How would you find teams with no staff without being tripped up by unassigned employees?|sub
db:cte|CTEs, recursion and views|Name a query step|WITH active_staff>Scoped to one query;CREATE VIEW>Saved query definition|A CTE names a relation within a statement. A recursive CTE starts with a base row and repeatedly extends it according to the recursive query. An ordinary view names a reusable query definition across statements.|A standard view does not ordinarily store result rows. A materialized view is different and needs a refresh strategy.|Would you use a CTE, view or materialized view for a report shared by several teams? Why?|cte,views
db:windows|Window functions|Keep each input row|Team partition>Order by id;Row number>Keep staff row|ROW_NUMBER labels rows within a partition and leaves each original row in the result. Add a stable tie-breaker when ranking. For running totals, be explicit about ROWS versus a frame that groups peers.|GROUP BY collapses rows. A window order does not by itself order the final result.|How would you rank employees per team and still return each employee?|windows
db:normalization|Normalization and functional dependencies|Store a fact where its determinant lives|team_id>team_name;employee_id>team_id|If team ID determines team name, storing it on every staff row repeats one fact. Moving team name to Teams avoids inconsistent renames. A deliberately denormalized read model may duplicate facts when a refresh or synchronization rule is explicit.|Denormalization trades write and reconciliation complexity for a particular read path. It is a measured decision.|Identify the update anomaly after a team rename and propose a decomposition.|design
`,
  ],
  [
    "Transactions and query performance",
    `
db:transactions|Transactions and ACID|One order and one reservation|Place order>Reserve inventory;Both succeed>Commit|An order insert and a stock change belong in one transaction when both must succeed together. Atomicity is all-or-nothing. Consistency refers to preserving declared and application invariants. Isolation governs interactions. Durability concerns committed data under configured guarantees.|A commit does not automatically include a separate HTTP call. Use an explicit integration strategy for side effects.|Can a transaction roll back a payment provider call? Where would you put the integration boundary?|tx
db:conditional-update|One seat, one winner|Check and claim together|UPDATE with predicate>One matching row;Zero matches>Already claimed|Place the owner predicate in the UPDATE itself and confirm only after a successful commit. This turns a racing read-before-write decision into a conditional state transition. Use returning row data or the update count to distinguish outcomes.|Two reads of an open seat do not give either reader ownership.|How would you prevent two callers from confirming one seat without holding a lock across a network request?|tx,isolation
db:isolation|Same Query, Different Answer|Statement snapshot versus transaction snapshot|Read Committed>Fresh snapshot per read;Repeatable Read>Reuse first snapshot|For the ordinary SELECTs in this PostgreSQL 17 trace, Read Committed takes a fresh snapshot for each command. Repeatable Read holds the snapshot acquired by the first non-transaction-control statement. Both levels exclude a concurrent uncommitted change.|BEGIN by itself does not take the Repeatable Read snapshot. Commit before the first read and commit between reads are different cases.|Why do two identical inventory reads disagree in one PostgreSQL transaction?|isolation
db:locks|Locks, deadlocks and pessimistic writes|Two workers can wait on each other|A holds 1>A waits for 2;B holds 2>B waits for 1|A locking read such as SELECT FOR UPDATE can make conflicting updates wait. A consistent acquisition order across workflows helps avoid cycles. If PostgreSQL detects a deadlock, it aborts one transaction. Retry the whole appropriate unit after rollback.|A database lock cannot preserve assumptions made outside its transaction. Avoid unnecessary lock time across external calls.|Two workers claim the same two items in reverse order. How would you reduce deadlocks?|locks
db:mvcc|Version visibility under MVCC|Reader and writer can see different versions|Reader snapshot>Committed v1;Writer session>Own uncommitted v2|PostgreSQL stores row versions and uses snapshots to decide which are visible. A long-lived snapshot can keep older versions relevant to a reader and delay reclamation. Ordinary snapshot SELECTs differ from locking reads and writes.|A row that another transaction has updated can still be visible in an older snapshot. MVCC does not remove write locking.|Why can a long-running read affect the lifetime of old versions?|mvcc,isolation
db:wal|Write-ahead logging|Log record before the changed page|Change>Durable WAL first;Crash recovery>Replay WAL|Write-ahead logging allows recovery to reconstruct committed changes without forcing every changed data page to disk on commit. This assumes durability settings that make the relevant commit log durable.|WAL is not a substitute for a separate retained backup. Asynchronous commit settings can change the acknowledgement guarantee.|Which records let a database recover a committed change whose data page was not written yet?|wal
db:pages|Pages and sequential scans|Rows live in pages|Filter quantity>Visit table pages;Page inspection>Evaluate rows|A sequential scan visits table data and checks row predicates. Page counts in the indexing episode are logical work in a small fixture. Cache state and storage determine physical I/O.|Finding a match early does not generally finish a scan that must return all matches.|Why can a filter require scanning the whole table even if a matching order appears on the first page?|pages,plan
db:b-tree|B+ tree point lookup|Separators route to candidate leaves|Root separator>Candidate leaf;Leaf match>Row locator|Use separators in internal pages to route toward the key interval. Verify the actual key in the leaf. A matching index entry can identify a heap tuple. An index-only scan can still require heap checks for visibility.|An internal separator is a routing value, not the row payload.|What does the database still need to check after landing at the leaf?|btree,plan
db:index-range|B+ tree range traversal|Once positioned, advance through leaves|Lower bound>First candidate leaf;First candidate leaf>Next leaf;Next leaf>Until upper bound|Find the lower bound once, then walk forward through ordered entries. A half-open range includes the lower bound and excludes the upper bound. The SQL result still needs ORDER BY when presentation order matters.|A match at the upper bound belongs outside a half-open interval.|Trace the rows for a half-open order ID range crossing two leaves.|btree
db:composite-index|Composite indexes|The ordered key begins with a prefix|customer then time>Customer equality;Within customer>Timestamp range|With a PostgreSQL 17 B-tree on customer_id then created_at, equality on customer and a range on time bound a contiguous scan. A predicate on time alone lacks the leading customer constraint and often benefits less.|A multicolumn index is not an independent index per column. Check other access paths with EXPLAIN.|Would (customer_id, created_at) help fetch one customer's latest orders? What about all orders today?|multi,plan
db:query-plan|Query plans and evidence|Compare estimate with observed work|EXPLAIN>Estimated rows and cost;EXPLAIN ANALYZE>Runs the statement|Read operators and their estimated row counts first. With EXPLAIN ANALYZE, interpret observed rows and loops together. Planner cost is a relative unit. Buffer statistics add evidence about cache hits and reads.|EXPLAIN ANALYZE executes the statement, including writes or other side effects. An estimated cost is not elapsed time.|When the planner estimates ten rows but reads many more, what should you inspect before adding another index?|plan
db:index-cost|Index and scan trade-offs|Read benefit, write work|Selective filter>Possible index lookup;Broad filter>Possible scan|An index can reduce read work for selective queries. Broad queries may favor a scan when many heap lookups would cost more. Inserts and indexed updates add maintenance and storage.|An index should not be judged only on its best lookup. Compare real workload shapes and measurements.|Why can an index pass a point-lookup benchmark yet hurt an import-heavy workload?|plan,btree
db:pagination|Offset versus keyset pagination|Continue from an ordered key|OFFSET>Skip before returning;Cursor key>Read after last pair|Order by a stable, unique key combination such as created_at and id. Use that same pair as the keyset boundary. Offset pages can drift when earlier rows change and large offsets can cost more work.|A timestamp alone is not a safe cursor when timestamps tie. Keyset pagination alone does not freeze a live dataset.|Design the cursor for an order feed with ties and explain what happens when rows are inserted.|limits,multi
db:backup|Backups and point-in-time recovery|Replay from a retained base|Base backup>Archived WAL;Recovery target>Stop replay|Combine a valid base backup and required WAL to recover to a target before a mistake. Measure recoverable data and restore time with a rehearsal performed in isolation.|Replication can propagate an unintended delete. A retained recovery point solves a different problem.|How would you recover to just before a mistaken update while keeping the current database intact?|backup
db:replication|Replication lag and failover|Commit can precede replica visibility|Primary commit>Ship and replay WAL;Replica read>May still see old value|An asynchronous standby can lag the primary and may lose recent primary commits after failover. If an order confirmation must be read immediately, choose a read-your-writes policy and account for promotion and fencing.|A healthy replication link does not imply zero lag or automatic split-brain prevention.|Where should a checkout read its order immediately after commit when a replica is behind?|repl
db:db-interview|Design a safe reservation|Protect the invariant at its owner|Unique seat key>Conditional claim;Commit result>Idempotent response|Use a unique reservation key and a conditional transition in one transaction. Index the lookup key. Treat an interrupted response as ambiguous until a retry resolves the original request by its idempotency key. Consider expiry and cleanup separately.|A cached answer can guide discovery but cannot confer ownership of the seat.|Design a seat hold with expiry, two simultaneous claims and a lost response after commit.|tx,locks,ddl
`,
  ],
  [
    "Mapping, ownership and lifecycle",
    `
hibernate:entities|Entity mapping and identifiers|One row identity, many Java instances|Entity @Id>Database primary key;New session>Different Java instance|Map a Purchase entity to a table with a stable identifier. Assigned, sequence-based and identity-generated values have different application and database timing. Let a schema and provider-specific mapping decide the strategy. A row can outlive any particular Java object.|Row identity does not imply Java reference identity across persistence contexts.|Which identifier would you choose for a purchase and what does the generator mean for insertion timing?|jpa,orm
hibernate:context|The persistence context|One managed identity in one context|find(Purchase, 8)>Managed instance;find again>Same instance in context|The Jakarta Persistence context tracks a unique managed instance for an entity identity. It detects managed state changes and may satisfy repeated identity lookups. Closing or clearing the context ends that management relationship.|The context is scoped to its owner. It is neither a shared cross-request cache nor a guarantee of identical objects across sessions.|Why are two find calls in one context different from finding the same row in two contexts?|jpa,orm
hibernate:states|The Journey of a Hibernate Entity|Code changes who manages the object|new then persist>Managed;detach or close>Detached|New objects are outside the context. Persist makes an entity managed. Detach stops management while keeping its Java state. Remove marks a managed entity for deletion. Merge returns a managed instance representing copied state.|Merge does not make the passed detached Java instance managed. Track the value returned by merge.|What happens when you change the state of an object after it is detached?|jpa,orm
hibernate:flush|Dirty checking and flushing|Changes reach SQL at flush|Managed setter>Dirty state;Dirty state>flush;flush>SQL synchronization|Dirty checking detects changes to managed state. Flush synchronizes those changes to SQL. Query and flush mode can affect when flushing occurs. The lab uses explicit flush points to make the sequence clear.|A flushed write can still be rolled back. The method return is not a commit acknowledgement.|Which parts of the system can see a flushed update before the writer commits?|jpa,orm
hibernate:transactions|Flush, commit and rollback|SQL issued, outcome still pending|Flush>Uncommitted changes;Uncommitted changes>Commit or rollback;Commit or rollback>Final database outcome|A transaction gives the ORM a boundary for synchronizing and committing a coherent change. A separate connection cannot read an uncommitted change in this PostgreSQL fixture. After rollback, discard or reload the affected context rather than relying on in-memory fields.|Rollback does not promise to undo each mutation already made to Java objects.|If order flush succeeds and later work fails, which records must be reloaded or discarded?|jpa,tx
hibernate:associations|Association ownership|The mapping identifies who writes the FK|Line.purchase>Owning many-to-one;Purchase.lines>Inverse mappedBy|With a bidirectional one-to-many, the many-to-one side owning the join column writes the FK. Keep both Java sides consistent in helper methods. A one-to-one often has a unique FK, and a many-to-many commonly uses a join table owned by one side.|Adding a Line to an inverse collection alone does not set its purchase FK. Fetch direction is separate from ownership.|Which side should change when transferring a Line to a different Purchase?|jpa,orm
hibernate:cascade|Cascades and orphan removal|Propagation versus dependent lifecycle|persist purchase>Cascade persist;Remove owned line>Orphan deletion|Cascades propagate configured operations to associated entities. Orphan removal fits privately owned children that should disappear when removed from their parent relationship. Removing a many-to-many link should not ordinarily delete the target shared by others.|ORM cascade and database ON DELETE CASCADE are distinct. Broad remove cascades on shared relationships can violate ownership expectations.|Which should you use for a purchase line, and which should you avoid for a shared product?|jpa,orm
`,
  ],
  [
    "Reads, concurrency and operations",
    `
hibernate:fetch|Fetch timing and query shape|Availability differs from SQL strategy|LAZY>Load when needed;EAGER>Required availability|Jakarta Persistence treats LAZY as a hint and EAGER as a requirement of availability. Hibernate may fetch via joins or additional selects. Accessing an uninitialized association after closing the required context can fail.|EAGER does not guarantee SQL joins or a low statement count. Fetch per use case.|How would you supply data for an API response without relying on a still-open session during serialization?|jpa,fetch
hibernate:n-plus-one|One Request, 101 Queries|One parent query, many collection queries|Read 100 purchases>1 parent SELECT;1 parent SELECT>Access each collection;Access each collection>100 extra SELECTs|In Hibernate 6.6.15.Final with batching and shared caches disabled, the verified fixture loads 100 parents and touches each lazy collection. It emits 101 SELECTs. A bounded collection fetch join emits 1. A query projection also emits 1 for this summary.|Statement count is not latency. Fetch joins can multiply SQL rows, and projections return a different shape.|Show how you would measure an N+1 issue and choose between fetch join, batching and projection.|fetch
hibernate:fetch-pagination|Collection fetch with paging|Page parents before loading children|Page ordered parent IDs>Bound parent set;Fetch child rows>Assemble requested parents|A collection join can duplicate parent rows in SQL. Combining collection fetch joins and limits can force Hibernate to limit in memory or reject the query when configured. Page stable parent IDs first, then fetch the associations for that bounded set.|A database row limit on an expanded join is not the same thing as a parent-entity page.|How would you return fifty purchases with their lines without losing parents or loading every row?|fetch
hibernate:queries|JPQL entities and projections|Select the shape the caller needs|JPQL entity query>Managed results;Select id and count>Report rows|JPQL names entity types and mapped attributes. Select managed entities for a transactional edit. Select scalar or DTO projections when a read report only needs certain fields. A fetch join initializes an association on the selected entity.|A projection is not a managed Purchase and changing it does not trigger entity dirty checking.|Choose a query style for rendering a report versus editing purchase state.|jpa,fetch
hibernate:locking|Optimistic and pessimistic locking|Version check or lock before change|@Version predicate>Detect stale write;PESSIMISTIC_WRITE>Database lock|With optimistic locking, a versioned update checks the prior version and reports a conflict for a stale row. With pessimistic locking the provider acquires the underlying database lock within a transaction. Choose based on contention, conflict semantics and wait budgets.|Retrying a stale write without reloading and reconciling state can clobber the winning update. Locks do not outlive the transaction.|Two operators edit one purchase. When would you surface an optimistic conflict instead of serializing edits?|jpa,lock,locks
hibernate:batching|Bulk writes and persistence-context size|Flush and clear in controlled chunks|Accumulate changes>Flush a batch;Clear context>Release tracked objects|Use bounded flush and clear intervals in a long import. JDBC batching groups compatible statements when configured and supported. The ID strategy, statement order and driver can affect batching.|Clearing does not commit. Clear after flush when pending managed changes must reach SQL.|How would you limit memory during an import while protecting its required commit semantics?|batch
hibernate:cache|First-level and second-level caches|Choose scope and freshness deliberately|Persistence context>Local identity map;Optional L2>Across contexts|The first-level persistence context is intrinsic to managing identity. Hibernate's second-level cache is optional, provider-configured and region-scoped. Query caching is a separate choice. Cache policy and invalidation determine freshness trade-offs.|Enabling a cache can hide an N+1 in one observation without fixing the query path on a cold request.|Which cache would explain repeated find calls returning the same managed instance, and which might reduce later requests?|cache,jpa
hibernate:pool|Connection leases and saturation|Measure checkout and hold time separately|Request>Borrow lease;Borrow lease>SQL transaction;SQL transaction>Return lease|A pool limits concurrent physical connections. A caller can wait before SQL even starts. Check active leases, waiters and hold time. Close application-owned JDBC resources on every exit. For a managed transaction let the transaction manager release its connection.|A query timeout cannot rescue a caller that never acquired a connection. A larger pool can increase database contention.|How would you separate connection starvation from a row lock during a slow import?|hikari,jpa
hibernate:orm-interview|Investigate a slow purchase endpoint|Measure, bound, then choose|Unexpected SELECTs>Trace use case;Concurrent edits>Version check|Start with executed SQL, row counts and a cold context. Inspect association access during serialization. Compare bounded fetching and a projection. Preserve the read shape and the version conflict contract while changing query strategy.|One SQL statement can be worse than several measured statements if it yields a huge row product.|Diagnose a slow paged endpoint that loads purchase lines and occasionally loses a status update.|fetch,lock
`,
  ],
] as const;

export type DatabaseConcept = {
  id: string;
  name: string;
  diagram: Diagram;
  lesson: string;
  pitfall: string;
  interview: string;
  prerequisites: string[];
  sources: readonly (readonly [string, string])[];
};

const prerequisites = new Map(
  databaseTracks.flatMap(([scope, , , content]) =>
    content
      .trim()
      .split("\n")
      .map((row) => {
        const [id, , , , , required] = row.split("|");
        return [
          scope + ":" + id,
          required
            ? required
                .split(",")
                .map((ref) => (ref.includes(":") ? ref : scope + ":" + ref))
            : [],
        ] as const;
      }),
  ),
);

export const databaseGroups = catalog.map(([name, content]) => ({
  name,
  concepts: content
    .trim()
    .split("\n")
    .map((row): DatabaseConcept => {
      const [id, name, result, routes, lesson, pitfall, interview, urls] =
        row.split("|");
      const labels: string[] = [];
      const links = routes.split(";").map((link): readonly [number, number] => {
        const [from, to] = link.split(">");
        return [from, to].map((label) => {
          if (!labels.includes(label)) labels.push(label);
          return labels.indexOf(label);
        }) as [number, number];
      });
      return {
        id,
        name,
        lesson,
        pitfall,
        interview,
        prerequisites: prerequisites.get(id) ?? [],
        diagram: { labels, links, result },
        sources: urls
          .split(",")
          .map((key) => references[key as keyof typeof references]),
      };
    }),
}));
export const databaseConcepts = databaseGroups.flatMap(
  (group) => group.concepts,
);
