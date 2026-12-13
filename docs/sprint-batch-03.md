# CareerOS completion sprint · Batch 03

Choose **Open Demo Workspace** from the local Theory Studio. The database and ORM paths provide concept navigation and separate Continue actions within the signed-in browser. Prerequisites link lessons across both paths and back to Java object identity, reference semantics and composition.

| Path | Before | After | Learning material |
| --- | ---: | ---: | --- |
| [DBMS and SQL](http://127.0.0.1:4187/#theory/db) | 4 of 25 | 25 of 25 | Relational design and normalization, SQL query shape, transactions and visibility, indexes and plans, pagination, recovery and replication |
| [Hibernate and ORM](http://127.0.0.1:4187/#theory/hibernate) | 0 of 15 | 15 of 15 | Mapping and identity, lifecycle and ownership, dirty checking, fetching, locking, batching, caching and a production debugging interview |
| Full curriculum | 50 of 215 | 86 of 215 | 129 objectives remain planned |

All 40 include an original diagram, a worked distinction, a misconception, a revision panel, an English interview prompt and source references. The Last Ticket and Finding One in a Million open from their relevant concepts. The next backend modules can reuse the transaction and ownership lessons as prerequisites for Spring transaction boundaries and service design. [Curriculum manifest](curriculum-manifest.md#careeros-theory-concept-map)

| Lab | Learner action | Independently verified result |
| --- | --- | --- |
| [Same Query, Different Answer](http://127.0.0.1:4187/#theory/isolation/watch) | Step through two connections, predict the second read, switch isolation level or writer outcome, and revisit the protected transfer case | PostgreSQL 17.12, with both readers seeing 12 before the writer commits. After commit, Read Committed sees 7, Repeatable Read sees 12, and a fresh transaction sees 7. Both levels see 12 after rollback. A separate explicit BEGIN probe shows that the first Repeatable Read data statement can see a write committed after BEGIN. |
| [Where Did That Row Come From?](http://127.0.0.1:4187/#theory/db/db:joins) | Predict counts for INNER, LEFT, RIGHT or FULL and select a result row to highlight matching inputs | PostgreSQL oracle returned 3, 4, 4 and 5 rows in order by employee ID, then team ID. The data includes two employees in the same team, one employee without a team and one team without staff. |
| [The Journey of a Hibernate Entity](http://127.0.0.1:4187/#theory/hibernate/hibernate:states) | Trace new, managed, flushed, detached and removed states, and predict visibility after commit or rollback | Hibernate ORM 6.6.15.Final on Corretto 21.0.13.1 and PostgreSQL 17.12 verified dirty checking, flushing with an independent reader, detach, commit, a rolled-back insert and change, and removal. |
| [One Request, 101 Queries](http://127.0.0.1:4187/#theory/hibernate/hibernate:n-plus-one) | Compare lazy access in a loop, a bounded collection fetch join and a summary projection | The statement inspector counted **101, 1 and 1 SELECTs**, respectively, for 100 purchases with one line each, without batch fetching or shared caches. Counts describe this fixture. |

The four labs use the shared player, bilingual chapter captions, installed local voice options and the existing transport. Other objectives use compact visual lessons with optional depth and ungraded self-review. Isolation also uses the existing authenticated prediction, visual recall, protected transfer and backup APIs. Study-path locations are device-local, while explicitly saved isolation bookmarks, first responses and exposure are in backup v5. Use this release or a reader that supports the new `dbms.same-query@1` edition to restore it. Older readers can reject the unknown edition.

## Reproduce the engine checks

Run with JDK 21 and Maven. The test module fetches its pinned dependencies at verification time and creates a fresh temporary PostgreSQL cluster on loopback. It closes the cluster after the tests. The app and Vercel build do not load the fixture dependencies.

```sh
mvn -f scripts/db-verification/pom.xml test
```

The fixture also checks constraint failures, NULL predicates, subqueries, grouped counts, window functions, a recursive CTE, a view, keyset semantics, association ownership, cascade and orphan removal, detached lazy loading, stale versions and a contending pessimistic lock. PostgreSQL visibility is verified with separate backend PIDs and bounded JDBC/server timeouts. The written material on PITR, replication, other identifier strategies, additional association cardinalities and second-level caching is documentation-backed. Production tuning and performance, human screen-reader and device listening tests, and educational outcomes remain unmeasured.

## Verification and screenshots

- Seven Maven integration tests passed in 9.157 seconds, with zero failures or skips. PostgreSQL ran 18 SQL result and constraint checks plus four two-connection isolation scenarios and the separate snapshot-acquisition check. Hibernate used real transactions, JDBC connections and SQL statement inspection.
- All 150 application regression tests passed against disposable MongoDB, with zero failures, cancellations or skips. Backup v5 restored the new isolation edition alongside older theory records, Java histories, and DSA data. The API checks cover feedback withholding, authorization and duplicate prediction saves.
- Chrome passed the full authenticated Theory Studio workflow in desktop light and emulated mobile dark. The database checks visited all 40 concepts and covered all four predictions, source-row highlights, exact episode resume on a second browser context and protected transfer. Axe reported no violations in inspected regions.
- Content validation, lint, both TypeScript projects, the application and standalone production builds, and `git diff --check` passed.

[Isolation · desktop](images/sprint-batch-03/isolation-desktop.png) · [Joins · desktop](images/sprint-batch-03/joins-watch-desktop.png) · [Entity lifecycle · mobile](images/sprint-batch-03/lifecycle-watch-mobile.png) · [N+1 · mobile](images/sprint-batch-03/n-plus-one-mobile.png)

Five cache-disabled local Chrome samples with 2× CPU slowdown, 50 ms latency and 256 KiB/s yielded a median **789.9 ms** from the catalog click to the first database diagram. The DBMS route requested **25,717 bytes** at gzip level 9, including shared assets. The new isolation player chunk is **2,764 gzip bytes** before shared assets. The catalog's dedicated JavaScript rose by **705 gzip bytes** and the initial entry grew by **2 bytes** compared with Batch 02.

PostgreSQL maps Read Uncommitted to Read Committed. Serializable can reject a transaction that cannot fit a serial execution, and callers should handle retry at the transaction boundary. The runnable lab focuses on Read Committed and Repeatable Read. [PostgreSQL 17 isolation reference](https://www.postgresql.org/docs/17/transaction-iso.html)

## Batch 04 · Operating Systems and Computer Networks

> Complete the 20 Operating Systems and 20 Computer Networks objectives already defined in the curriculum manifest. Start by mapping The Journey of a Click to exact URL, DNS, TCP, TLS and HTTP outcomes and reusing its verified traces and protected review. Build a navigable path for OS process isolation, scheduling, virtual memory, synchronization, I/O and diagnosis, and a networking path from packets to service failures. Use compact visual explanations by default. Prioritize deterministic labs for scheduling, page translation, lock ordering, and contrasting network failures or cache paths. Use local disposable fixtures, record protocol and operating-system assumptions, and preserve workspace evidence and backup contracts. Verify all routes, fixtures, desktop/mobile accessibility and builds before publishing the coverage.
