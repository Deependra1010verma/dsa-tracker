# Batch 37 · Database and Hibernate Theory Studio

16 December 2026 · [Roadmap](careeros-remaining-completion-roadmap.md) · [Earlier 56 editions](sprint-batch-36-premium-theory-completion.md)

Started on master 40fed9b matching local origin/master, clean index, 47 modified (+8,094/−335) and 48 untracked. Keep 25C on hold and 19A owner review open. Preserve existing editions. Trace experiments are local deterministic models. Author fixtures run separately with synthetic data.

## Objective checkpoints

| Objective | Seconds · configurations | Experiment and teaching focus | Technical check |
| --- | --- | --- | --- |
| [db:wal](http://localhost:5173/#theory/db/db:wal/trace) | 73 · 4 | Lagging page, commit boundary and replay | Crash model. Physical WAL and restore probes separately |
| [db:pages](http://localhost:5173/#theory/db/db:pages/trace) | 64 · 6 | Move a failed job and stop early | Serial toy layout oracle. Real sequential plan separately |
| [db:b-tree](http://localhost:5173/#theory/db/db:b-tree/trace) | 69 · 6 | Route hit or miss and change projection | Visibility model. Actual heap and covered plans |
| [db:index-range](http://localhost:5173/#theory/db/db:index-range/trace) | 72 · 6 | Slide the exclusive fence across a leaf | SQL returned keys |
| [db:composite-index](http://localhost:5173/#theory/db/db:composite-index/trace) | 66 · 6 | Change prefix and suffix to separate runs | SQL lag over ordered pairs |
| [db:query-plan](http://localhost:5173/#theory/db/db:query-plan/trace) | 71 · 6 | Reconstruct inner output from loops | Lateral query counts and measured 100-loop plan |
| [db:index-cost](http://localhost:5173/#theory/db/db:index-cost/trace) | 71 · 6 | Selectivity and import burden | Million-row filters and plans. Logical index maintenance modeled |
| [db:pagination](http://localhost:5173/#theory/db/db:pagination/trace) | 74 · 9 | Insert a peer, shift offsets or delete an earlier item | Nine fresh SQL pages |
| [db:backup](http://localhost:5173/#theory/db/db:backup/trace) | 73 · 4 | Move restore target and break archive continuity | Timeline model. Actual named restore separately |
| [db:replication](http://localhost:5173/#theory/db/db:replication/trace) | 73 · 6 | Move receipt and replay independently | Visibility model. Actual standby separately |
| [db:db-interview](http://localhost:5173/#theory/db/db:db-interview/trace) | 70 · 6 | Change payload and retry at expiry | Unique key rejection, SQL time boundary and receipt policy |
| [hibernate:entities](http://localhost:5173/#theory/hibernate/hibernate:entities/trace) | 69 · 4 | Sequence allocation versus insert-generated ID | Same-connection counts at persist and flush, second connection and rollback |
| [hibernate:states](http://localhost:5173/#theory/hibernate/hibernate:states/trace) | 69 · 6 | Fork the argument and merge result | Managed identity, detached state and stored status |
| [hibernate:transactions](http://localhost:5173/#theory/hibernate/hibernate:transactions/trace) | 68 · 4 | Compare field and row after commit or rollback | Writer JDBC and independent read |
| [hibernate:associations](http://localhost:5173/#theory/hibernate/hibernate:associations/trace) | 73 · 6 | Move one parcel by lists, reference or both | Initialized graph and stored FK |
| [hibernate:cascade](http://localhost:5173/#theory/hibernate/hibernate:cascade/trace) | 70 · 4 | Remove a private line or shared label link | Flushed target and join counts after commit or rollback |
| [hibernate:fetch](http://localhost:5173/#theory/hibernate/hibernate:fetch/trace) | 69 · 6 | Move serialization across close and vary fetch path | Initialized values and actual LazyInitializationException |
| [hibernate:n-plus-one](http://localhost:5173/#theory/hibernate/hibernate:n-plus-one/trace) | 73 · 6 | Change parent count and join strategy | Hibernate selects, root objects and SQL row counts |
| [hibernate:fetch-pagination](http://localhost:5173/#theory/hibernate/hibernate:fetch-pagination/trace) | 78 · 6 | Limit flat rows versus parent IDs | Ordered parent page and complete collections |
| [hibernate:queries](http://localhost:5173/#theory/hibernate/hibernate:queries/trace) | 71 · 4 | Edit scalar slot or entity inside tuple | Empty and populated counts, independent status read |
| [hibernate:locking](http://localhost:5173/#theory/hibernate/hibernate:locking/trace) | 68 · 4 | Change B's read time and edited field | Optimistic rejection and stored version. Existing pessimistic probe |
| [hibernate:batching](http://localhost:5173/#theory/hibernate/hibernate:batching/trace) | 72 · 6 | Reverse flush and clear, vary chunk size | Session entity counts and committed rows. No driver throughput claim |
| [hibernate:cache](http://localhost:5173/#theory/hibernate/hibernate:cache/trace) | 71 · 6 | Compare find, JPQL and clear after external write | Statement counts, reference identity and status. Stale shared hit simulated |
| [hibernate:orm-interview](http://localhost:5173/#theory/hibernate/hibernate:orm-interview/trace) | 78 · 4 | Combine grouped counts with guarded or unsafe edits | Hibernate selects, counts and isolated SQL stale-write replay |

## Completion and limits

The 24 additions complete 19D.3 (7), 19D.4 (4), 19E.1 (5), 19E.2 (7) and 19E.3 (1). Together with the [Batch 36 ledger](sprint-batch-36-premium-theory-completion.md) and [retained pilots and traces](sprint-batch-30-premium-theory-java-database.md), **80/80 objectives have dedicated lessons**. Java 25, OOP 15, DBMS 25 and Hibernate 15. Four pilots and 76 trace editions. All 68 comparison exercises remain available.

Each new lesson pairs five illustrated chapters with synchronized code and bilingual captions, a variable-input experiment, interview prompt, unseen first case and different seven-day return. In total, 120 new cue pairs, 1,705 seconds at normal speed, 131 configurations and 48 protected cases. Only prediction and mechanism receive deterministic marks. Explanations remain ungraded. Guidance, confidence and timing stay with the original evidence. Checked 76 investigation IDs and titles against the existing catalog.

## Verification

- **Application** · `npm test` passed 602/602, zero skips, including the 576 baseline. The focused flow run passed 84/84. All 80 identities match the original inventory even when comparison fallbacks are excluded. Tests exercise every fixed answer pair, seven-day boundaries, prior help, immutable first responses, exact retries, knowledge evidence, Tutor and revision routing. Corrected an omitted final test key and stale totals. The uniqueness test covers 200 choices across all 36 upgraded database comparisons, including 131 in this batch.
- **Author checks** · [Generated excerpt suite](verification/batch-30-excerpts.mjs) 21/21 and [standalone Maven suite](../scripts/db-verification/pom.xml) 22/22, zero skips. These suites overlap. JDK 21, PostgreSQL 17.12 and Hibernate 6.6.15.Final. New cases compare against [independent fixture operations](../scripts/db-verification/src/test/java/careeros/DatabaseFixturesTest.java) or explicit model expectations. The JDBC probe initially assumed implicit table names for nested entities. Explicit mappings corrected that failure. The [recovery fixture](../scripts/db-verification/src/test/java/careeros/RecoveryLessonTest.java) exercised real receipt, paused replay and isolated named recovery. No live crash, missing-segment injection, shared cache provider, physical I/O count or throughput benchmark. The schedule diagrams and SQL snippets are teaching examples. No learner code executes.
- **Browser** · [Chrome harness](../tests/java-pilot-browser.mjs) groups `--db3`, `--db4`, `--orm1`, `--orm2` and `--orm3`. All 72 journeys passed at 1366, 390 and 820 px. 72 temporary captures under `/tmp/careeros36/shots37`. Keyboard traversal, reduced motion, SVG bounds, width, fullscreen, captions, playback position, changed experiment code, retry, reload, first-response review and simulated delayed return passed. Zero axe violations in the tested study path. Observed 144 local Isha (Premium) speech starts across both languages. An initial literal speech comparison failed because the player spells SQL aloud. The corrected check requires exact pronunciation expansion and separately verifies the lesson caption. The affected group passed again. Mid-cue seeks can remain silent until the next cue. Physical devices, screen readers, listening comfort and real retention need owner review.
- **Recovery** · Protocol 22. Two plain launches and clean shutdowns, version mismatch, persistent authentication, historical navigation and unsaved draft recovery through an induced compile failure passed with `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs`. V5 round trip, repeated apply adding zero and forced late rollback passed on disposable loopback data at 3,799,999, 3,800,000 and 8,000,000 bytes under their applicable limits. Both existing theory markers remain required. Two 1,600-character three-byte responses per trace measured 242,530 JSON bytes for the 24 new records and 768,025 for all 76 traces. Other records and the envelope consume additional capacity.
- **Release** · `npm run lint`, `npm run typecheck`, `npm run content:check`, `npm run build`, `npm run theory:build` and `node --import tsx docs/verification/batch-13-artifacts.mjs` passed. Both builds withheld private material for 160 first and delayed cases. The private import control was rejected. Final master 40fed9b, clean index, 47 tracked modifications (+11,531/−338), 49 untracked including earlier work. Diff whitespace check passed. Disposable replica stopped. No Atlas or owner recovery mutations, commits, pushes or deployment.

## Review

Run `npm run dev:workspace` and open the objective links above. Predict a tied cursor page, compare the two parent limits and explain why a grouped read cannot prevent a stale write. Record first exposure, assistance and an actual delayed return under the [evaluation protocol](theory-evaluation.md). Batch 19A and owner acceptance remain open. The ledger records implementation and local verification only.

The same 59 requirement IDs remain. 24 implemented (20 functionally verified, three product-verified, one unverified), 28 partial, five externally blocked, EXT-03 missing and EXT-05 excluded. The 38 owner checks overlap. See the [matrix](careeros-original-requirements-matrix.md) and [roadmap](careeros-remaining-completion-roadmap.md). Keep 25C on hold. The historical Batch 15 mobile Tutor timeout remains unresolved.
