# Batch 36 · Theory Studio · 19B.1 through 19D.2

15–16 December 2026. [Roadmap](careeros-remaining-completion-roadmap.md) · [Batch 30 inventory](sprint-batch-30-premium-theory-java-database.md) · [Assessment handoff](sprint-batch-35-company-assessment-intelligence.md).

A. Started on master 40fed9b matching local tracking refs with clean index, 45 tracked modifications (+1,352/−333) and 40 untracked. Preserve the twelve existing visual lessons and all 68 guided pairs. Extend the existing trace, film and seven-day transfer contracts. Same bounded record per new edition as Batch 30. Check 18 examples separately from instructional depth. 25C and further investigation expansion held.

## B · Previously unchecked comparisons

`java scripts/TheoryBoundaries.java` passed six JDK 21 probes. Offline Maven in `scripts/db-verification` passed 19/19 including five new fixture groups in DatabaseFixturesTest on disposable PostgreSQL 17.12 and Hibernate. These are checks of examples, not completed premium lessons.

| Objective | Observed behavior and limit |
| --- | --- |
| java:reachability | A service map retains a key after method return. Eviction removes that path. Collection timing unmeasured. |
| oop:interfaces | Enqueue succeeded with processing still pending. No real payment or durability claim. |
| oop:inheritance | Broken writer threw. Read-only archive lacks writer capability. |
| oop:enum-models | Reordered ordinal decoded incorrectly. Stable lookup and unknown value checked. |
| oop:dependency-direction | Two incompatible quote shapes produced 425 through the same port. |
| oop:model-interview | Blind duplicate, sequential replay and conflicting payload. Database atomicity covered separately. |
| db:normalization | Current address and retained dispatch snapshot diverged. |
| db:conditional-update | Confirmed second writer blocked, then zero rows after commit and one after rollback. |
| db:wal | Flush position advanced on synchronous insert. Async setting checked. Crash loss untested. |
| db:pages | Sequential scan versus index-only with zero heap fetches. No cold-cache claim. |
| db:b-tree | Indexed key versus unindexed payload plans. Tree height unmeasured. |
| db:composite-index | Three ticks for one shop and ten distinct shops across the same interval. |
| db:query-plan | Inner three rows over 100 loops, 300 outputs. |
| db:index-cost | Index for 12 rare jobs versus sequential scan for the rest of one million. Distribution-specific. |
| db:backup | Segment continuity model only. Live point-in-time recovery outstanding. |
| db:replication | Fresh primary snapshot checked. Lag modeled with a replay cutoff, no physical standby. |
| db:db-interview | Repeated decrement versus transactional outcome lookup and conflicting SKU. |
| hibernate:entities | Same instance on repeated find. Equal numeric IDs in two mapped types resolved independently. |

## C · 19B.1

C. The seven 19B.1 trace labs now share the existing player and independent assessor. JDK 21 compiled all 43 new experiment configurations, and [independent Java oracles](../scripts/TheoryCalls.java) passed for the 14 new assessment outcomes. All 21 flow tests passed, including the two fixed checks across every possible answer combination. Desktop Chrome passed the original eight traces and all seven new ones.

| Objective · trace | Visual and experiment | Duration · choices | Verification |
| --- | --- | --- | --- |
| [java:types](http://localhost:5173/#theory/java/java:types/trace) | Primitive and array storage, alias, clone, rebind | 65 s · 4 | JDK and nested-array transfer |
| [java:scope](http://localhost:5173/#theory/java/java:scope/trace) | Block closing, parameter shadowing and field retention | 64 s · 4 | JDK and captured reference |
| [java:method-calls](http://localhost:5173/#theory/java/java:method-calls/trace) | Discard or install filtered result, vary cutoff | 61 s · 6 | JDK and exceptional argument order |
| [java:null](http://localhost:5173/#theory/java/java:null/trace) | Missing key versus explicit null, guard and unbox | 62 s · 6 | JDK and numeric conditional |
| [java:strings](http://localhost:5173/#theory/java/java:strings/trace) | Object identity, character comparison, case and absence | 59 s · 8 | JDK and runtime concatenation |
| [java:string-building](http://localhost:5173/#theory/java/java:string-building/trace) | Live handoff versus snapshot through append, clear and overwrite | 57 s · 6 | JDK and logical output size |
| [java:exceptions](http://localhost:5173/#theory/java/java:exceptions/trace) | Empty result versus lost or retained cause at the adapter boundary | 64 s · 9 | JDK and suppressed close failure |

D. [Physical PostgreSQL fixture](../scripts/db-verification/src/test/java/careeros/RecoveryLessonTest.java) supersedes the model-only limits for db:wal, db:backup and db:replication above. Confirmed fsync, receipt while replay paused, visibility after replay, WAL segment switch and successful recovery of a deleted row to a named restore point from a stopped base plus WAL alone. No live power loss, missing-segment failure injection or original data. The first standby startup timed out with inline connection settings. The same timeout passed with primary_conninfo in the disposable standby configuration.

## E · 19B.2 · 16 December checkpoint

The second group passed 52 configuration checks, including six direct javac checks of generic bounds. [Separate Java probes](../scripts/TheoryCollections.java) cover the 14 initial and delayed cases. Mutated-key lookup and undetected iteration changes are observations on one runtime. No portable outcome is promised for either. The workspace survived a restart at 40fed9b with 47 modified paths and 45 untracked. Temporary browser and full-suite logs did not survive. Recheck those outcomes.

| Objective | Mechanism | Time · choices | Technical check |
| --- | --- | --- | --- |
| java:resources | Close stack, primary and suppressed errors | 61 s · 8 | Failed acquisition and interrupted return |
| java:generics | Read and write bounds | 74 s · 6 | javac acceptance and rejection |
| java:collections | Replay arrivals as history, membership and counts | 66 s · 9 | Encounter order and indexed insertion |
| java:equality | Collision candidates, equal-key replacement | 63 s · 6 | Previous value and unstable-key counterexample |
| java:comparators | Deadline ties and overflow | 66 s · 6 | TreeMap equivalence and subtraction |
| java:views | Live wrapper, copied membership and captured text | 65 s · 9 | Backed slot and null rejection |
| java:iteration | Iterator position and legal removal | 61 s · 8 | Removal target, unsupported operation and fail-fast limit |

## F · 19B.3 and 19B.4

19B.2 passed all three Chrome sizes with axe enabled after restart. Optional and streams stay on their original trace editions. Six more Java traces passed the displayed JDK excerpt checks and [12 separate lifecycle probes](../scripts/TheoryLifecycle.java). All 34 flow tests passed. Browser checks in progress. Source examples use only fixed author inputs. Runtime execution is confined to the author harness.

| Objective | Mechanism | Time · choices | Verification |
| --- | --- | --- | --- |
| java:lambdas | Capture a changing list or an earlier count | 64 s · 6 | Deferred snapshot, javac rejection |
| java:collectors | Out-of-order events and conflicting versions | 72 s · 9 | Duplicate keys and explicit merge |
| java:class-loading | Constant, class token and two active uses | 70 s · 6 | Parent initialization and unrecompiled client |
| java:reachability | Remove independent owners and detach a buffer | 68 s · 8 | Graph model and captured queue object, no GC timing |
| java:executors | Observe or discard worker outcome | 67 s · 4 | Shutdown rejection, timeout followed by result |
| java:cancellation | Cancel before start or after simulated acceptance | 68 s · 4 | Gated FutureTask, interrupted permit acquisition, completed result |

## G · 19C.1

All six remaining Java journeys passed Chrome at three widths with axe. Java now has 25 trace or pilot editions. The five additions below join the existing constructor and encapsulation traces. 32 new JDK experiment configurations passed. 39 focused tests passed. Chrome and separate assessment probes pending.

| Objective | Mechanism | Time · choices | Tested distinction |
| --- | --- | --- | --- |
| oop:classes | Scan a second reference or another parcel | 70 s · 4 | Static versus instance state |
| oop:interfaces | Confirm before releasing funds | 66 s · 6 | Behavioral contract versus method shape |
| oop:composition | Trace outside or inside a retry | 67 s · 6 | Count calls versus attempts |
| oop:inheritance | Select a counterexample to a weight restriction | 62 s · 8 | Promised domain versus stronger precondition |
| oop:dispatch | Overload selection before overriding | 62 s · 8 | Declared argument, runtime receiver and typed null |

## H · 19C.2

19C.1 Chrome passed three widths and [object contract probes](../scripts/TheoryObjects.java) passed. Seven more labs passed 42 JDK 21 configurations and [design probes](../scripts/TheoryDesign.java). A local sealed implementation failed javac. Moved the variants into a member hierarchy in a complete class and compiled each configuration independently. 46 focused trace tests passed. All three widths passed at the next checkpoint.

| Objective | Mechanism | Time · choices | Verification |
| --- | --- | --- | --- |
| oop:abstract-types | Lifecycle hooks versus standalone capability | 69 s · 6 | Managed cleanup and final method compiler check |
| oop:enum-models | Evolve persisted codes | 65 s · 6 | Unknown value and ordinal changes |
| oop:sealed-models | Validate payload and extend the family | 65 s · 6 | Old binary MatchException, new compile rejection and null |
| oop:object-contracts | Tenant identity and changing status | 63 s · 4 | Record equality and cross-tenant collision |
| oop:dependency-direction | Adapter unit and rounding boundary | 67 s · 6 | Exact decimal conversion and fractional rejection |
| oop:behavior-refactor | Compare failure identity and call counts | 67 s · 8 | Telemetry failure, throwing finally and rounding |
| oop:model-interview | Reconcile lost acknowledgments | 67 s · 6 | Replay, conflict and expiry models. No live provider |

## I · 19D.1

19C.2 passed Chrome at 1366, 390 and 820 px. Added five relational traces alongside the existing filtering and aggregation labs. All 30 experiment configurations matched PostgreSQL through the [excerpt runner](verification/batch-30-excerpts.mjs). 51 focused tests passed. Transfer probes initially used a temporary table referencing permanent fixtures, which PostgreSQL rejects. Aligned table lifetimes inside the disposable cluster.

| Objective | Mechanism | Time · choices | Verification |
| --- | --- | --- | --- |
| db:relational | Project visits onto two candidate keys | 70 s · 6 | Duplicate groups. No interval exclusion simulation |
| db:constraints | Trace unknown, false and required presence | 60 s · 6 | Column predicate and independent DDL |
| db:joins | Match, pad and count staff with a movable predicate | 68 s · 6 | Exact grouped counts and missing teams |
| db:subqueries | Vary nullable references and exclusion strategy | 66 s · 6 | Exact team IDs |
| db:cte | Compare captured counts with a live query after a change | 67 s · 6 | Explicit snapshots in the exercise, actual view refresh in the author suite |

## J · 19D.2

19D.1 passed all three Chrome widths, 20/20 author tests and 569/569 app regressions including v5. Seven more editions passed 58 focused tests. The generated project passed 21/21 tests with 12 additional SQL outputs and 27 schedules reproduced on PostgreSQL. Schedules are labeled session instructions, checked by separate JDBC transactions. Wait checks observe blocking PIDs before releasing locks. The database chose the deadlock victim.

| Objective | Mechanism | Time · choices | Verification |
| --- | --- | --- | --- |
| db:windows | Peer frame versus ordered steps, shift a tie | 76 s · 6 | Ordered sums, rank gaps and last value |
| db:normalization | Rename a team and reconstruct two badges | 73 s · 6 | Joined versus independently edited labels |
| db:transactions | Commit or roll back on zero reservations | 68 s · 4 | Persisted orders and savepoint probe |
| db:conditional-update | Alter first commit and waiting predicate | 73 s · 4 | Actual winner after the wait |
| db:isolation | Move commit around two ordinary reads | 72 s · 6 | Both snapshot levels on two sessions |
| db:locks | Reverse acquisition order and vary wait policy | 72 s · 4 | 40P01, 55P03, SKIP LOCKED and serial progress |
| db:mvcc | Change observer and write state | 71 s · 9 | Three connections and vacuum. Physical reclamation unmeasured |

## K · Release checkpoint · 16 December

**56/80 pilot or trace editions**. Java 25/25, OOP 15/15, DBMS 14/25 and Hibernate 2/15. Retained four pilots, eight earlier traces and all 68 guided comparisons. Added 44 traces with 220 English/Hinglish cue pairs, 275 configurations and 88 protected cases. The player uses chapter timing and local speech. In the experiment, predict first, change a control and inspect the derived trace. Guided choices reset on exit. First and changed seven-day checks score outcome and mechanism only. Open explanations are private and ungraded. A passing automation run cannot establish independent retention.

- **Author evidence.** JDK 21 and PostgreSQL 17.12 with Hibernate. The excerpt runner checked 248 Java cases, six compiler outcomes and 108 database/ORM configurations across all 52 traces. Generated Maven suite 21/21. Standalone `scripts/db-verification/pom.xml` 22/22 including physical recovery. All 18 Batch 30 review-only examples have supporting checks. Diagrams and experiment results use deterministic models. The application never executes learner input.
- **Application.** `npm test` 576/576, including the 532 baseline, zero skips. 58 focused flow tests include every fixed answer pairing, disclosure, assisted exposure, due gating, evidence and v5 validation. Checked all 52 practice destinations against Engineering Lab IDs and titles. Each trace links its concept, an investigation, assessment setup and Tutor. Learners choose the assessment section. No automatic assignment or credit for following a link.
- **Recovery.** Two 1,600-character three-byte explanations per edition measured 444,651 JSON bytes for the 44 new records and 525,496 for all 52, excluding other workspace data and envelope. This sample is not a whole-workspace guarantee. Both existing v5 markers required. Disposable replica exact restore, repeated apply and late rollback passed at 3,799,999 / 3,800,000 / 8,000,000 bytes under the applicable limits. Protocol 21. `tests/legacy-launcher.mjs` passed version mismatch, two launches and shutdowns, historical navigation, authentication and draft recovery across an induced compiler failure.
- **Build.** Lint, both TypeScript projects, content checks for 215 objectives, API and web build, theory build and `docs/verification/batch-13-artifacts.mjs` passed. Both frontends withheld protected content for 112 private cases. Positive control rejected.

- **Browser.** Across checkpoints, `tests/java-pilot-browser.mjs` passed 164 Chrome journeys with synthetic progress and axe checks in the study path. All 52 traces at 1366, 390 and 820 px, plus four pilots at 1366 and 390. Captures in temporary `/tmp/careeros36/shots`. Verified controls, caption language, keyboard chapter traversal, SVG bounds, reduced motion, fullscreen, reload, forced save failure and identical retry, first-response review and changed return after advancing fixture time. Observed 328 local Isha (Premium) speech starts matching first captions. Full audio quality, physical devices, screen readers and actual week-later retention require human review.
- **Workspace.** Master 40fed9b, clean index, 47 tracked modifications (+8,094/−335) and 48 untracked files including prior work. Diff whitespace check passed. Disposable replica stopped. No original Atlas writes, owner recovery operations, commit, push or deployment.

## Owner review and resumption

Run `npm run dev:workspace`. Try [method calls](http://localhost:5173/#theory/java/java:method-calls/trace), [sealed variants](http://localhost:5173/#theory/java/oop:sealed-models/trace), [anti-joins](http://localhost:5173/#theory/db/db:subqueries/trace) and [seat contention](http://localhost:5173/#theory/db/db:conditional-update/trace). Predict before revealing. Change one input and explain the difference. Use a fresh case for independent evidence. Record help, confusion, narration comfort and delayed recall separately under the [evaluation protocol](theory-evaluation.md). Batch 19A approval remains open.

**24 guided-only objectives remain** in [roadmap order](careeros-remaining-completion-roadmap.md). The earlier ledger retains their individual example details.

- 19D.3 · WAL, pages, B-tree, range traversal, composite indexes, query plans and index costs.
- 19D.4 · pagination, backup, replication and reservation interview.
- 19E.1 · entities, states, transactions, associations and cascade. Preserve context and flush.
- 19E.2–3 · fetching, N+1, fetch pagination, queries, locking, batching, cache and ORM interview.

The 59 IDs match HEAD. Counts remain 24 implemented (20 functional, three product-verified and one unverified), 28 partial, five blocked externally, EXT-03 missing and EXT-05 excluded. 38 owner checks overlap. No independent release sign-off. Interview 25C, assessment expansion and the other 135 curriculum objectives remain outside this checkpoint. The historical Batch 15 mobile Tutor timeout remains unresolved.
