// Public discussion guides. The independent checks stay server-side.
export const sqlTeaching:Record<string,{bridge:string;why:string;fault:string;repair:string}>={
  "pg17-first-select-1@1": {
    bridge: "Table se pehle columns chuno. Har row ek supply item hai aur SKU uski pehchaan hai.",
    why: "FROM supplies chooses the table. SELECT sku, aisle projects two columns. ORDER BY sku sorts the result. Equal aisles still belong to different items.",
    fault: "SELECT DISTINCT aisle FROM supplies returns too few rows and leaves out the SKU. Explain both differences from the requested report.",
    repair: "Project SKU and aisle in that order and preserve every supply row. Sort by the unique SKU."
  },
  "pg17-first-filter-1@1": {
    bridge: "Quantity NULL hai toh humein value pata nahi. Us row ko laane ke liye IS NULL likho.",
    why: "WHERE evaluates the condition once per row. qty < 3 can be true, false or unknown. OR qty IS NULL explicitly admits unknown quantities. ORDER BY qty NULLS LAST, sku resolves ties before LIMIT takes the first rows.",
    fault: "An inspection query uses qty < 3 OR qty = NULL. Predict which rows disappear if all but one known quantity are at least 3.",
    repair: "Use IS NULL and verify the case with few qualifying rows, where the unknown quantity must be visible."
  },
  "pg17-first-write-1@1": {
    bridge: "UPDATE aur DELETE lagane se pehle wahi WHERE SELECT mein chalao. Dekho kaunsi rows badlengi.",
    why: "INSERT names its target columns. UPDATE changes the rows selected by WHERE. DELETE removes matching rows. A primary key predicate isolates one row, even when other rows share the same quantity.",
    fault: "DELETE FROM supplies WHERE qty=8 works on the visible sample. What happens when another aisle has the same quantity?",
    repair: "Use SKU D to scope deletion. Verify the other row with quantity 8 survives and the new row has the required aisle."
  },
  "pg17-first-join-1@1": {
    bridge: "Ek branch ke do shipments hain toh do rows aayengi. LEFT JOIN khaali branch ke liye bhi ek row rakhta hai.",
    why: "ON tests each branch-shipment pair. INNER JOIN returns the matched pairs. LEFT JOIN then emits one NULL-extended row for each unmatched branch.",
    fault: "A branch disappears when WHERE s.id IS NOT NULL is applied after a LEFT JOIN. Where did its row go?",
    repair: "WHERE discards the generated row because its shipment ID is NULL. Keep that row for complete branch reporting."
  },
  "orm66-entities@1": {
    "bridge": "Tenant aur ref dono se receipt pehchaano. Nayi Java object banane se nayi business identity nahi banti.",
    "why": "JDBC sends SQL and binds columns directly. Jakarta Persistence defines mapping and lifecycle contracts. Hibernate implements those contracts and adds Session and HQL. A composite key needs stable equality matching database comparison. A sequence can allocate a dispatch ID before insert. Identity generation commonly requires the insert first in Hibernate.",
    "fault": "A HashSet loses a dispatch after persist. Its hash used a generated ID that changed from null. A proxy also fails an exact getClass comparison. Repair both boundaries.",
    "repair": "Prefer immutable assigned business keys when available. For generated IDs avoid equating two transient null IDs and keep the hash stable. Test equality symmetrically against getReference and detached values. Proxy subclasses complicate class checks and type resolution may load data."
  },
  "orm66-context@1": {
    "bridge": "Ek context mein same key se wahi managed object milta hai. Clear ke baad database row wahi hai lekin Java instance naya ho sakta hai.",
    "why": "The persistence context maintains one managed representation per entity identity. A repeated find can avoid SQL. A JPQL query still executes for its result set and may reuse existing objects. Never share a Session across request threads.",
    "fault": "An operator changes the database directly. Calling find again shows old cents. Should the service always clear first? Explain what can be lost.",
    "repair": "Refresh the specific managed entity if discarding local changes is intentional and isolation permits seeing the new version. Flush needed changes before clearing. A new transaction may be required for a new snapshot."
  },
  "orm66-states@1": {
    "bridge": "Merge ka return value sambhalo. Purana object ab bhi detached hai. Us par agla edit apne aap save nahi hoga.",
    "why": "A new instance is transient until managed by persist or copied by merge. Detach stops tracking. Merge copies state into a managed target. Remove schedules deletion. A later flush can issue DELETE before commit.",
    "fault": "A PATCH request maps missing fields to null and merges the resulting object. Existing values disappear. How should a sparse update work?",
    "repair": "Load the current version, apply only allowed and present fields, and verify a version conflict on stale input. Do not treat a partially populated entity as a patch document."
  },
  "orm66-flush@1": {
    "bridge": "Managed object par display ke liye setter chalaya toh Hibernate usse real change samajh sakta hai. Formatting DTO par karo.",
    "why": "Hibernate can detect changed state through snapshots or enhancement. In AUTO mode a query needing pending changes may trigger synchronization. Explicit flush sends pending work. Neither a setter nor flush alone guarantees commit.",
    "fault": "A read endpoint rounds monetary fields on managed entities. UPDATE statements appear when an overlapping query runs. Fix the endpoint and propose a regression assertion.",
    "repair": "Map to immutable response values without mutating managed data. Capture statements and verify no UPDATE plus unchanged cents in a new transaction. Treat read-only hints as optimizations, not authorization."
  },
  "orm66-transactions@1": {
    "bridge": "Flush SQL bhejta hai. Doosre connection ko committed value dikhegi. Rollback ke baad purane Java object ko sach mat maano.",
    "why": "Jakarta Persistence coordinates an enlisted context with the transaction. In a resource-local application begin and finish explicitly. Spring Data JPA repository defaults do not define atomicity across a service workflow. Put the unit of work around both effects. Spring proxy interception normally requires a call through the proxy.",
    "fault": "A Spring service calls its own transactional method, catches a checked exception and returns success. Why might a half-import commit? Give a repair.",
    "repair": "Check whether proxy interception occurred. Move the boundary to an externally invoked service method. Configure checked-exception rollback where needed and propagate failures or mark rollback-only. Verify from a fresh connection."
  },
  "orm66-associations@1": {
    "bridge": "List mein child jodne se owning side set nahi hoti. Child ko parent ka reference do aur dono Java sides sync rakho.",
    "why": "The owning association supplies the foreign key. Cascade controls operation propagation separately. Join columns must correspond to both parts of the composite key. A nonoptional association can fail before a bad insert reaches PostgreSQL.",
    "fault": "An inverse-only add saved a child without a parent in a nullable legacy schema. A new NOT NULL constraint now rejects the operation. How would you migrate safely?",
    "repair": "Backfill valid links and quarantine ambiguous ones. Deploy the two-sided helper before enforcing the constraint. Reload a joined row and verify both tenant and ref, including tenants sharing a ref."
  },
  "orm66-cascade@1": {
    "bridge": "Cascade persist naye child ko save karta hai. Orphan removal private child ka link tootne par delete schedule karta hai. Shared data ko private mat samjho.",
    "why": "Use orphan removal for privately owned children whose lifetime follows the parent. Cascade REMOVE propagates parent removal. They solve different problems. Keep shared labels independent.",
    "fault": "Deleting one receipt also deletes a tag used on another receipt. Why is cascading REMOVE to a shared target unsafe? Give a safer mapping.",
    "repair": "Remove the join-table association only. Avoid REMOVE and ALL for shared many-to-many targets. Test that the second parent and tag survive reload."
  },
  "orm66-fetch@1": {
    "bridge": "Session close hone ke baad unloaded jobs maangoge toh query ka context nahi bachega. Pehle required graph ya DTO banao.",
    "why": "In Jakarta Persistence LAZY is a hint and EAGER requires availability. Neither mandates a join. A fetch graph expresses requested attributes. Hibernate can throw LazyInitializationException when access needs a closed session.",
    "fault": "The graph fixes the exception but returns thousands of dispatches for one receipt. The page needs only a count. What should change?",
    "repair": "Project receipt ID and count using a left join and grouping. Compare SQL count, transferred rows and memory, including an empty receipt. Avoid keeping a session open just for serialization."
  },
  "orm66-n-plus-one@1": {
    "bridge": "Teen parent aaye toh teen alag child queries chal sakti hain. Parent count badha kar dekho ki query count bhi badh raha hai kya.",
    "why": "Measure against a cold context. A collection fetch join can eliminate per-parent round trips. A DTO count avoids hydrating children. Batch fetching can group lazy loads. A single large join can multiply rows across collections.",
    "fault": "A fetch join cut calls to one but joining two many-valued associations multiplied rows. What should be measured and changed?",
    "repair": "Measure rows and bytes as well as calls. Fetch one collection or use bounded secondary queries by parent IDs. Test empty and high-fan-out parents. Two bags can also trigger a Hibernate fetch exception."
  },
  "orm66-fetch-pagination@1": {
    "bridge": "Join ki do rows ek hi receipt ho sakti hain. Limit pehle parent IDs par lagao phir unke saare jobs fetch karo.",
    "why": "Paging a collection fetch can force in-memory pagination in Hibernate. Enable fail_on_pagination_over_collection_fetch in tests. Use stable unique ordering, handle empty ID pages and restore the original order after the second query.",
    "fault": "A second query uses IN without ORDER BY. Page order varies, and another tenant shares R1. Repair ordering and isolation.",
    "repair": "Filter by tenant in both phases. Reapply the sort with a unique tie-breaker or reorder by the ID list. Use a consistent snapshot if both queries must see one moment."
  },
  "orm66-queries@1": {
    "bridge": "Report mein do fields chahiye toh poori entity load karna zaroori nahi. Projection se response ka shape seedha choose karo.",
    "why": "JPQL addresses mapped entities and attributes. Criteria builds a typed query tree, useful for dynamic filters. JPQL constructor expressions use a qualified DTO name. Hibernate HQL adds features. Native SQL addresses physical columns and trades portability for database features.",
    "fault": "A dynamic filter concatenates user-supplied sort text and then returns managed entities. How would you restrict the query and validate the result?",
    "repair": "Allowlist sort attributes and directions, bind filter values and project only required fields. Check tenant isolation and stable ordering. Spring Data method names are repository conveniences outside JPA."
  },
  "orm66-bulk@1": {
    "bridge": "Bulk update seedha database ko badalta hai. Context mein pehle se loaded object khud refresh nahi hota.",
    "why": "JPQL bulk DML bypasses normal managed-state synchronization and does not automatically perform per-entity optimistic checks. Hibernate createMutationQuery is provider-specific. Flush any required pending work before clearing.",
    "fault": "A bulk worker decrements stock without changing the version. A checkout later overwrites its result. How would you detect this?",
    "repair": "Include the expected version and business condition in the predicate. Increment the version explicitly and check the affected count. Clear or refresh affected state before continuing."
  },
  "orm66-locking@1": {
    "bridge": "Dono editors ne purana version padha. Pehla update version badha deta hai. Doosre ko naya data dekhkar faisla phir karna hoga.",
    "why": "A version predicate detects an obsolete write at flush or commit. Roll back the failed unit and use a fresh context. Pessimistic locking can serialize a short contested section but consumes a connection while waiting.",
    "fault": "The client retries the entire payload after a conflict and overwrites a manual correction. How would you distinguish safe retries from user conflicts?",
    "repair": "Reload the winner, re-evaluate an idempotent intent and bound retries. Surface conflicting human edits. For a pessimistic alternative set a wait budget and acquire locks in consistent order."
  },
  "orm66-batching@1": {
    "bridge": "Flush queue database tak le jaata hai. Clear tracked objects hataata hai. Har chaar rows ke baad dono karo aur last do rows mat bhoolo.",
    "why": "Hibernate can batch compatible statements. Flush size, JDBC batch size and transaction size are separate controls. IDENTITY generation can prevent normal insert batching. Measure actual JDBC batch calls, not just log lines.",
    "fault": "A million-row import clears every 100 rows but holds one huge transaction. What remains unbounded? How would you restart after chunk 70?",
    "repair": "Locks, log volume and rollback cost may grow. Commit bounded chunks only when partial progress is allowed. Record the checkpoint atomically with idempotent writes, and replay a failed chunk using stable keys."
  },
  "orm66-cache@1": {
    "bridge": "Ek session ka identity map usi session tak hai. Doosra session wahi row alag object mein la sakta hai. L2 ki policy alag hai.",
    "why": "L1 provides managed identity per context. Optional shared caching can reuse entity state across contexts. Hibernate regions, concurrency strategy and invalidation matter. Query caching is configured separately. A shared cache hit does not imply shared Java object identity.",
    "fault": "A native maintenance job updates a row behind the ORM. What can remain stale even after closing one session? Propose a verification plan.",
    "repair": "Inspect L2 and query regions, evict or coordinate invalidation, and compare cold and warm runs against an independent database read. Avoid caching volatile balances without a freshness contract."
  },
  "orm66-pool@1": {
    "bridge": "Connection borrow karte waqt wait aur SQL chalne ka time alag hain. Slow network call transaction ke andar hui toh doosre requests ko connection nahi milega.",
    "why": "JDBC DataSource supplies connections. Hibernate acquisition and release depend on its handling mode and transaction integration. Closing a pooled connection usually returns a logical lease. Size from observed hold time, database capacity and concurrent service instances.",
    "fault": "Two outer transactions hold both leases and each needs an independent inner transaction. The DB has no lock cycle. Diagnose the stall and choose a repair.",
    "repair": "Check pool pending requests, checkout duration, active transactions and thread stacks. Avoid nested independent work under saturation. Spring REQUIRES_NEW may need another connection. Bound admission and test rollback and release."
  },
  "orm66-import@1": {
    "bridge": "Pehle unique key claim karo. Sirf nayi receipt ka job banao. Dono ka commit ek saath hona chahiye warna retry mein kaam kho sakta hai.",
    "why": "Map DTOs at the boundary and keep sessions thread-confined. Under PostgreSQL Read Committed the losing insert waits, then a separate find in a fresh context can read the committed winner. Native ON CONFLICT is PostgreSQL-specific. A pending job still requires provider idempotency.",
    "fault": "The importer performs find then persist and catches the duplicate inside the same failed transaction. Why is the next write unsafe? What if the accepted amount is later corrected?",
    "repair": "Abort on a persistence failure and discard the context. Use an atomic claim. Keep immutable original request fingerprints separate from mutable operational state when classifying later replays. Never dispatch before commit."
  },
  "orm66-reconcile@1": {
    "bridge": "Missing job dhoondhna hai toh inner join mat lagao. Left join se receipt bachi rahegi aur child ID ka count zero aayega.",
    "why": "Group by scoped receipt identity, count non-null job IDs and filter with HAVING. A read-only audit must not enqueue work automatically. Preserve evidence for provider reconciliation.",
    "fault": "A retry may legitimately create multiple historical attempts but exactly one active delivery is allowed. How should the model and audit change?",
    "repair": "Separate delivery intent from attempts. Enforce one active intent with a scoped key or PostgreSQL partial unique index. Filter active rows in the join condition to preserve missing cases and verify against provider state."
  },
  "pg17-relational-1@1": {
    "bridge": "Employee aur manager ek hi table mein hain. Do aliases se role alag karo. Root ka manager NULL rahega.",
    "why": "Each employee has zero or one lead. The self foreign key expresses the relationship, but cannot exclude a multi-row cycle. A schema groups database objects. A table declares columns and their types. Use date for a calendar day, timestamptz for an instant and exact numeric or bounded integer cents for money. A candidate key is a minimal unique identifier. Names need not qualify.",
    "fault": "A report using INNER JOIN loses two employees. Predict which. Now list only roots without joining.",
    "repair": "Ada and Eli lack a parent. Use WHERE lead IS NULL. A foreign key checks references only when present."
  },
  "pg17-constraints-1@1": {
    "bridge": "Tenant aur ref milkar identity bante hain. Sirf ref unique rakhoge toh alag customers ke payments takrayenge.",
    "why": "The composite primary key enforces both non-null components and uniqueness. A positive check alone permits NULL. Use NOT NULL too. PostgreSQL ON CONFLICT names the arbitration key.",
    "fault": "A retry changed cents. Why is unconditional DO UPDATE dangerous? Specify a response for equal and different payloads.",
    "repair": "It rewrites money already accepted. Compare stored cents under the scoped key, acknowledge exact replay and reject different amounts as conflicts."
  },
  "pg17-filtering-1@1": {
    "bridge": "NULL ko zero maan liya toh missing bill small ban jayega. Pehle unknown ki branch likho.",
    "why": "WHERE retains true. Half-open bounds also work for timestamps with the intended zone. CASE branches are ordered. Integer cents avoid binary floating point for these fixed-scale amounts.",
    "fault": "A timestamp report uses BETWEEN midnight Jan 2 and midnight Jan 3. Which records disappear when the column changes from date? Repair for UTC days.",
    "repair": "Most of Jan 3 falls beyond the inclusive end. Use an exclusive Jan 4 midnight UTC bound and explicit timestamptz parameters."
  },
  "pg17-joins-1@1": {
    "bridge": "Left join ke baad unmatched row bhi hoti hai. COUNT star use karoge toh zero ki jagah one dikhega.",
    "why": "Filter the right side in ON so unmatched customers survive. Count a non-null right-side key. Pre-aggregate order lines before joining payments to avoid multiplying money.",
    "fault": "A two-line order has three payment attempts. How many rows after joining both children? Return one total for each child set.",
    "repair": "Six pairs. Group each child by order before joining. SUM DISTINCT would collapse legitimate equal amounts."
  },
  "pg17-aggregation-1@1": {
    "bridge": "WHERE pehle rows hataata hai. HAVING group banne ke baad count dekhta hai.",
    "why": "COUNT(column) ignores NULL. SUM on an empty input is NULL. COALESCE is appropriate only if the reporting contract maps absence to zero.",
    "fault": "A report uses SUM(DISTINCT cents). Predict buyer 1’s undercount and adapt to a minimum of two distinct purchase days.",
    "repair": "It drops a legitimate 100 and returns 160. Sum every row and use HAVING count(DISTINCT day)>=2."
  },
  "pg17-subqueries-1@1": {
    "bridge": "Guest ki NULL buyer value NOT IN ko unknown bana sakti hai. Har customer ke liye matching row dhoondo.",
    "why": "A correlated NOT EXISTS is an anti join. EXISTS gives the semi join without multiplying outer rows. IN works for membership when its null semantics match the contract.",
    "fault": "Predict WHERE id NOT IN (SELECT buyer FROM orders). Change the task to customers with purchases on Jan 4.",
    "repair": "No IDs pass because the list contains NULL. Use EXISTS with buyer=c.id and day=DATE '2026-01-04'. Only 1 qualifies."
  },
  "pg17-cte-1@1": {
    "bridge": "Pehle root lo. Har round mein pichhle level ke bachche jodo. Path mein ID pehle aa chuki hai toh ruk jao.",
    "why": "The anchor starts a working set and recursion extends it until empty. PostgreSQL arrays track ancestors. A nonrecursive, side-effect-free CTE referenced once can be folded into its parent. Check EXPLAIN before assuming a temporary result is materialized. Changing UNION ALL to UNION cannot remove cycles when depth changes.",
    "fault": "A cycle 1→2→1 appears. Why does DISTINCT over ID and depth fail? Restrict the report to direct reports.",
    "repair": "Depth changes every pass. Keep a visited path for general recursion. For one level use WHERE lead=1, yielding 2 and 3."
  },
  "pg17-windows-1@1": {
    "bridge": "Do salary bands aur do employees alag requirements hain. Tie todne se pehle business rule poochho.",
    "why": "Dense rank keeps equal salaries together without gaps. Rank by salary alone, filter in the outer query and use ID only to display peers in stable order. For 90, 70, 70 the bands are 1, 2, 2.",
    "fault": "A developer adds id inside the ranking order. Why is Cy lost? Change to exactly two employees per team.",
    "repair": "The extra column separates peers. Use row_number over each team ordered by pay DESC,id for deterministic exact slots."
  },
  "pg17-normalization-1@1": {
    "bridge": "Team ka office employee ki property nahi hai. Team code se office milta hai toh usse team table mein rakho.",
    "why": "In an ER model one team has many employees. A many-to-many project assignment needs a junction table with employee and project foreign keys. Their pair identifies an assignment, while hours depend on the pair. If employee ID determines team and team determines office, storing office on staff creates a transitive dependency. Split it for 3NF. A regular view recomputes rather than caching results.",
    "fault": "An office rename touches 500 staff rows. A cached headcount is now stale. Explain one safe write policy and a reconciliation check.",
    "repair": "Update office once in teams. Maintain any denormalized count transactionally or expose a refresh watermark. Compare counts against a grouped left join including empty teams."
  },
  "pg17-transactions-1@1": {
    "bridge": "Debit aur credit alag commit hue toh beech mein crash se stock gayab ho sakta hai. Ek transaction mein dono rakho.",
    "why": "Atomicity groups effects, constraints guard consistency, isolation governs interference and durability concerns acknowledged commits. A savepoint lets a transaction abandon a suffix. Verify affected counts before crediting.",
    "fault": "Source C is empty. A guarded debit affects zero rows but a credit still executes. How would you prevent stock creation?",
    "repair": "Condition credit on a successful debit using RETURNING and abort unless both single-row effects occurred. Lock both keys in a stable order."
  },
  "pg17-conditional-update-1@1": {
    "bridge": "Pehle check phir alag update karoge toh dono clients seat khaali dekh sakte hain. Condition ko write ka hissa banao.",
    "why": "At PostgreSQL Read Committed the contender waits on a conflicting update and rechecks the predicate against the updated row. Report success only for one affected row.",
    "fault": "Two separate reads both return NULL. Why does an unconditional second write lose a booking? Adapt to cancellation by the original owner only.",
    "repair": "The later writer replaces the first. Guard cancellation with seat and owner_id, clear only on a match and check the row count."
  },
  "pg17-isolation-1@1": {
    "bridge": "Purani screen par dikhne wala version update ke waqt compare karo. Zero rows aaye toh naya state padho.",
    "why": "Optimistic version checks detect stale writes to that row. PostgreSQL Read Committed takes a new statement snapshot. Repeatable Read holds a transaction snapshot but permits write skew. Serializable may abort a transaction to preserve a serial outcome.",
    "fault": "Two doctors each see two on call and independently go off duty on different rows. Why can row versions miss this? Repair the invariant.",
    "repair": "Neither updates the other row. Serialize on a common guard row or use Serializable with whole-transaction retry and re-evaluate the invariant."
  },
  "pg17-locks-1@1": {
    "bridge": "Do workers ulte order mein locks lenge toh cycle ban sakti hai. Sab jagah ek hi key order rakho.",
    "why": "Pessimistic row locks serialize conflicting writers until transaction end. Keep network calls outside the lock window. A connection pool leases existing sessions to callers. Eight connections with a 100 ms hold time allow at most about 80 leases per second at that service time. Bound queue depth and reset transaction state before returning a lease. PostgreSQL can abort a deadlock victim with SQLSTATE 40P01.",
    "fault": "Eight requests hold eight pooled connections while awaiting nested database calls. The database sees no deadlock. How do you confirm and repair it?",
    "repair": "Compare pool waiters, checkout duration and idle-in-transaction sessions. Reuse one connection per transaction, bound acquisition time, close in finally and avoid nested checkout."
  },
  "pg17-mvcc-1@1": {
    "bridge": "Snapshot stable hai lekin apni transaction ki writes phir bhi dikhti hain. Doosri committed writes ka rule alag hai.",
    "why": "PostgreSQL establishes the repeatable snapshot at the first non-control statement. Versions visible to an older snapshot can delay vacuum cleanup. A normal snapshot read does not need to block a row writer.",
    "fault": "A long report sees old stock after another commit. Would executing the same SELECT again refresh it? How can stale versions accumulate?",
    "repair": "Remain on the old snapshot at Repeatable Read. End the transaction for a fresh snapshot. Limit report duration and check old transaction horizons before tuning vacuum."
  },
  "pg17-wal-1@1": {
    "bridge": "Database commit aur network send ek cheez nahi hain. Pending ka record saath commit karo taaki restart par kaam mil jaaye.",
    "why": "With normal synchronous local durability the WAL commit record is flushed before acknowledgment. Heap pages can follow. Crash recovery replays logged changes. The outbox preserves intent, while a provider key protects retries.",
    "fault": "A crash follows remote acceptance but precedes marking sent. Would WAL prevent a second external effect? Design a restart check.",
    "repair": "WAL only covers local state. Reconcile provider status using the stable tenant and receipt key before resending unresolved entries."
  },
  "pg17-pages-1@1": {
    "bridge": "Disk se har row alag nahi aati. Ek page mein kai rows hain. Bahut saari rows chahiye toh seedha scan sasta ho sakta hai.",
    "why": "Heap pages contain multiple tuples. Reading most pages through random index lookups can cost more than a sequential scan. Check actual buffers and row counts on the target data.",
    "fault": "A dashboard calls every shared hit a physical disk read. What would you report instead for a cold versus warm comparison?",
    "repair": "A shared hit found a block in shared buffers. A read can still hit the OS cache. Separate hits, reads, elapsed time and comparable runs."
  },
  "pg17-b-tree-1@1": {
    "bridge": "Hash se equality lookup hota hai. Sorted range aur order ke liye B-tree ka key order kaam aata hai.",
    "why": "The primary B-tree orders IDs. A hash index supports equality on name but cannot produce name order or enforce uniqueness. The planner can still prefer a scan.",
    "fault": "Search changes to a prefix and ordered names. Why does the hash path stop helping? Name a test before releasing a replacement.",
    "repair": "Test a B-tree with compatible collation and pattern operator class for the prefix and check whether a sort remains. Leading-wildcard search needs another strategy."
  },
  "pg17-index-range-1@1": {
    "bridge": "Lower bound se leaf tak jao. Upper bound milte hi ruk jao. Same price mein ID order stable rakhta hai.",
    "why": "A compatible B-tree can seek the lower bound and scan ordered entries. LIMIT can avoid reading the rest. Whether PostgreSQL chooses it depends on cost.",
    "fault": "The API wraps price in price+0 and full scans appear. Why might a normal price index not narrow the search? Change the upper bound to include 11.",
    "repair": "Prefer a predicate directly on price or a matching expression index. For integer prices use price<12. Check Index Cond rather than assuming use."
  },
  "pg17-composite-index-1@1": {
    "bridge": "Region fix karo phir price aur ID se order milega. INCLUDE mein name sirf payload hai. Inactive rows index se bahar hain.",
    "why": "The equality prefix and ordered suffix match this query. The predicate must imply the partial index condition. An index-only scan can still visit heap pages for visibility checks.",
    "fault": "A generic plan uses active=$1. Can it always use this partial index? What if all statuses must be searchable?",
    "repair": "The planner cannot assume the parameter is true for every call. Test a dedicated active query or a broader index and weigh its maintenance."
  },
  "pg17-query-plan-1@1": {
    "bridge": "Plan ka cost milliseconds nahi hai. Pehle estimated aur actual rows compare karo. Loops bhi dekho.",
    "why": "EXPLAIN estimates work. EXPLAIN ANALYZE executes the query. Actual rows are per loop averages. Compare the scan below the aggregate, inspect filters and buffers, then test with representative selectivity.",
    "fault": "A node says actual rows 4 loops 500. A change reduced estimated cost alone. What evidence do you need?",
    "repair": "About 2000 rows flowed from that node. Compare repeated execution times, buffers and row estimates on equivalent data. Refresh statistics and inspect correlation before adding indexes."
  },
  "pg17-index-cost-1@1": {
    "bridge": "Har index ki write cost hoti hai. Chhota subset hai toh partial index ka fayda measure karo.",
    "why": "A partial structure can reduce storage and maintenance for excluded rows. Changing a qualifying predicate or included field may still require new entries. Compare read benefits with write amplification.",
    "fault": "A team proposes including every mutable display field to remove heap reads. What could regress on a write-heavy catalog?",
    "repair": "Wider leaf tuples consume space. Changes to indexed payload can prevent HOT updates. Compare write latency and heap fetches under realistic churn."
  },
  "pg17-pagination-1@1": {
    "bridge": "Date same ho sakti hai. Cursor mein date aur ID dono rakho warna tie mein record chhoot jaayega.",
    "why": "PostgreSQL row comparison applies the first unequal field. Use a unique tie-breaker with non-null keys and matching directions. Keysets avoid counting skipped rows but cannot freeze changing data.",
    "fault": "Only the date is stored in the cursor. Predict the skipped ID. How would you provide a stable multi-page export under writes?",
    "repair": "ID 2 is skipped. Use immutable keys plus an export snapshot or materialized result. Bound transaction duration to avoid holding old versions indefinitely."
  },
  "pg17-backup-1@1": {
    "bridge": "Backup file milna aur successful recovery alag hain. Restore ke baad missing keys aur amount mismatch alag check karo.",
    "why": "EXCEPT keeps keys found only on the left. INTERSECT keeps common keys. UNION combines both sets and eliminates duplicates. UNION ALL preserves multiplicity. Align column order and compatible types before comparing. In this seed valid staging has three distinct keys, two match payments and one is missing. Point-in-time recovery needs a suitable base backup and an uninterrupted WAL chain to the target. Measure actual restore time against RTO and lost transactions against RPO.",
    "fault": "A restore contains all expected keys but a payment amount is stale. How would you detect it? Can a replica replace an archive after accidental deletion?",
    "repair": "Compare valid staged amounts by composite key using IS DISTINCT FROM. Tenant 2 A differs. Replicas can replay the deletion. Restore separately and verify before cutover."
  },
  "pg17-replication-1@1": {
    "bridge": "Commit primary par ho gaya toh bhi replica par turant dikhna zaroori nahi. Read ko apni write chahiye toh safe route chuno.",
    "why": "This is a routing model. A real PostgreSQL replica replays WAL. Use a known post-commit WAL position on the same timeline or read from the primary. Sequence IDs do not prove commit order.",
    "fault": "A customer sees an old balance after a successful commit. Would another connection from the same pool guarantee freshness? Specify a fallback.",
    "repair": "Connections may target different replicas. Confirm replay to a required watermark with a timeout or route this read to the primary. Track replay lag independently."
  },
  "pg17-db-interview-1@1": {
    "bridge": "Pehle valid row chuno. Claim aur pending send ek saath commit karo. Same ID par amount badla toh overwrite mat karo.",
    "why": "PostgreSQL DISTINCT ON chooses the earliest valid line. RETURNING isolates this transaction’s claims in new_keys. A restart sees existing payments as replays even if delivery is pending. Publish the report only after commit. Persist batch and line provenance for an auditable import.",
    "fault": "A refactor replaces new_keys with the whole pending table. Why can a retry now look NEW? Design a restart protocol and a check that money did not change.",
    "repair": "Track each run’s RETURNING set or use a stable batch ledger. Reconcile before retrying external work. Replaying inserts must add zero payments and zero messages. Check totals by tenant and retain conflicts."
  },
  "pg17-windows-2@1": {
    "bridge": "Ek din mein do orders hain. Running sum ke liye pehle order decide karo aur ROWS frame do.",
    "why": "The window retains one row per order. Ordering only by day with the default frame includes all peers in the running total.",
    "fault": "Both Jan 2 rows show 240. How do you instead return exactly one closing balance per day?",
    "repair": "Group by day first then compute sum(sum(cents)) over the day order. Jan 2 closes at 240."
  },
  "pg17-windows-3@1": {
    "bridge": "Date aur row number dono ek badhen toh difference same rahega. Duplicate day pehle hatao.",
    "why": "Subtracting an increasing integer from consecutive dates gives a stable group. A lag-based gap flag and cumulative sum also works.",
    "fault": "A second order on Jan 2 breaks the sequence. Change to all buyers. What keys must participate?",
    "repair": "Deduplicate buyer and date, partition numbering by buyer and group by buyer plus island key."
  },
  "pg17-windows-4@1": {
    "bridge": "Pichhli row aur pichhla din alag ho sakte hain. Jan 3 missing hai toh Jan 4 mein Jan 2 mat jodo.",
    "why": "An interval RANGE includes values within the date interval. ROWS counts observations. For a full calendar, join a generated date spine before windowing.",
    "fault": "A ROWS 1 PRECEDING result shows 160 on Jan 4. How do you include Jan 3 as zero sales?",
    "repair": "Generate dates Jan 1 through Jan 4, left join daily sums and coalesce missing sales to zero. Jan 3 rolling revenue is 140."
  },
  "pg17-aggregation-2@1": {
    "bridge": "Ek buyer ke do orders ko do returning users mat gino. Pehle cohort ka grain ek buyer rakho.",
    "why": "A correlated EXISTS tests return without counting orders. PostgreSQL FILTER can be replaced with a conditional sum. Exclude cohorts with incomplete follow-up when computing mature rates.",
    "fault": "A join shows 200% retention on Jan 1. What went wrong? How would you define a seven-day return window?",
    "repair": "Two matching orders duplicated the numerator. Count users once and test days strictly after first purchase through first_day+7 inclusive."
  },
  "pg17-constraints-2@1": {
    "bridge": "Duplicate ki definition pehle fix karo. Same key aur different amount investigation hai, delete karne ka reason nahi.",
    "why": "Rank valid copies by immutable line number. In a real import retain raw input and perform cleanup on staged copies. Preview affected keys before committing.",
    "fault": "A cleanup grouped by ref alone. Which rows are at risk? What keeps the next batch safe?",
    "repair": "A occurs in two tenants. B has an invalid first line. Use tenant, ref and payload for exact duplicates plus a scoped unique target key."
  },
  "pg17-normalization-2@1": {
    "bridge": "Pehle column add karo. Purane writers chalne do. Backfill aur validation ke baad hi strict rule lagao.",
    "why": "Expand, dual-write, backfill in small batches and monitor NULLs. PostgreSQL NOT VALID still checks new writes. Plan lock timeouts. Impose NOT NULL only after old writers retire and a final sweep succeeds.",
    "fault": "A rename breaks older clients during a rolling deployment. Give a rollback-safe sequence.",
    "repair": "Keep both columns compatible, switch reads after backfill, retain rollback compatibility until old binaries drain, then drop the old field separately."
  },
  "pg17-pages-2@1": {
    "bridge": "Partition ek logical table ke andar split karta hai. Sharding mein alag nodes tak request route karni padti hai.",
    "why": "PostgreSQL range upper bounds are exclusive. Partition predicates allow pruning. A unique key on a partitioned parent must include the partition keys. Sharding adds routing, skew and cross-node transaction costs.",
    "fault": "A monthly partitioned table is queried only by ID. Why might it visit every child? Would sharding by tenant fix a hot tenant?",
    "repair": "Supply a date bound or an ID-to-partition directory. Tenant routing co-locates work but a single dominant tenant can still overload one shard."
  },
  "pg17-transactions-2@1": {
    "bridge": "Trigger same transaction ke andar chalta hai. Rollback par audit row bhi hat jaati hai.",
    "why": "The trigger function sees OLD and NEW. PostgreSQL executes a trigger function per affected row here. SQL procedure syntax and trigger timing vary by engine. Use a row trigger for transactional history and avoid hidden external calls. Ordinary stored routines can encapsulate an explicit operation instead.",
    "fault": "A team expects a failed write to leave a trigger audit row. How do you preserve a failure event without inventing a successful change?",
    "repair": "The audit insert rolls back too. Record diagnostic failure after rollback in a separate controlled sink and correlate it with the request."
  },
  "pg17-db-interview-2@1": {
    "bridge": "Missing aur conflict ka action alag rakho. Missing mein provider status dekho. Conflict ko human review mein bhejo.",
    "why": "A composite join prevents cross-tenant contamination. IS DISTINCT FROM detects unmatched NULLs. Deduplicate payloads, not just keys. Never send directly from a reconciliation query.",
    "fault": "A retry arrives with a new amount under an accepted key. Explain why an upsert is risky. Add target-only payments to the report.",
    "repair": "Overwriting would hide a conflict. Append a NOT EXISTS anti join on valid staging keys with UNION ALL, label TARGET_ONLY and review against the expected batch scope."
  }
};
