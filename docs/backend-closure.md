# Backend closure · 49L.2.4

## What a learner can do

Follow Java → SQL → Hibernate → Spring HTTP and transactions → security → caching → messaging → reliability. In Project Studio open the last receipt milestone → Build the receipt REST service → Recover a checkout across services. The earlier single-service labs remain available. Use the preceding incident milestone to investigate 15 cases. Write a hypothesis and supporting evidence before opening the repair exercise, competing explanation, interview prompt and customer update. Written diagnosis remains self-reported.

| Area | Learner-executable contracts | Independently observed locally | Limits |
| --- | ---: | --- | --- |
| [Java](java-execution.md) | 59 | Isolated compilation, tests and returned results | Selected implementations |
| LLD and machine coding | 69 | Executed behavior under test inputs | Architecture and maintainability need review |
| [SQL](sql-execution.md) | 53 | Disposable PostgreSQL, query and transaction outcomes | Workload and production tuning remain open |
| [Hibernate](hibernate-execution-coverage.json) | 47 | Java results, PostgreSQL rows, SQL and transaction counts, selected session samples | JVM internals require trusted reference instrumentation |
| [Spring](spring-execution-coverage.json) | 127 | HTTP, database, selected cache and broker outcomes across 30 objectives | Includes three integrated variants. Repaired and changed contracts share objectives |

355 contracts include 352 prior contracts. No additional credit for the same work reached through a project or question link. A pass demonstrates the tested behavior. Only the changed implementation can earn independent evidence in the new chain. An unassisted pass opens delayed transfer after seven days. Synthetic date checks verify eligibility only.

## Checkout evidence

The guided exercise deliberately evicts on failure. The public run warmed stock at 30, denied the other tenant, rejected invalid quantity and rolled back a synthetic payment rejection (402). The repaired version retained 30 in Redis. A successful reservation committed stock 28 and a pending event, then evicted the cache. An identical retry returned 200, a changed quantity returned 409, and the next read cached 28.

The relay stopped after publication. Retry produced two records for one order. Notification stopped after a durable effect, with no group offset. Replay left one notification row and committed next offset 2. The trace correlates order ID, HTTP outcome, latency, SQL counts, Redis value and expiry, broker records and offset. Unacknowledged records can already have business effects. The change reserves five units and delayed transfer adds stock under a 100-unit cap. Matching partial returns against original sales remains a design question.

**Controlled simulation.** The Spring application hosts request, relay and consumer handlers. Charging, notification delivery and interruption points use synthetic rules, committed rows and early returns. PostgreSQL, Redis and Kafka run as separate local processes. No external money movement or email occurs. A crash between commit and eviction still needs reconciliation. Reported executor depth, application counters and timing inputs remain application evidence. Socket readiness includes build time. Session sampling at 80 ms can miss short transactions.

## Trusted references only

- [Persistence](../scripts/db-verification/src/test/java/careeros/ReceiptPersistenceTest.java) verifies callbacks, managed and detached transitions, dirty flush, L1 reuse, a deferred unique failure at commit with rollback and two-lease recovery. The same three parents and four children took four lazy queries versus one fetch join. A 128-row import issued 32 JDBC batches with at most eight attached entities. This bounds the managed set. Heap consumption remains unmeasured.
- [Spring](../scripts/spring-verification/src/test/java/careeros/OperationsTest.java) recorded one Hibernate L2 hit after clearing the Spring cache. Two Redis clients exercised a single server, late stale fill, expiry, rollback, commit eviction, two cold misses with one database load, fallback and restart. These checks do not establish distributed coherence.
- [Kafka](../scripts/java-worker/restart.mjs) restarted one broker gracefully on retained temporary storage. After A at offset 0 and commit 1, the consumer resumed with B at 1 and committed 2. Existing poison-record and duplicate exercises cover quarantine and replay. No replicated failover was tested.
- [Local OIDC](../scripts/oidc-verification/verify.mjs) used an ephemeral issuer, code with PKCE, state, nonce, issuer keys, ID-token validation, expiry under a shifted clock, UserInfo, reader and tenant policy, silent session and logout. The scripted buyer uses loopback HTTP. The learner resource server still uses exercise-issued JWTs. Hosted login and distributed revocation remain open.

## Local execution and migration

Use the [private setup](spring-execution.md#local-setup) and [operations image](spring-execution.md#advanced-practice--49l23) once. With Docker Desktop running, use `npm run build` after changes and `npm run start:java` for normal startup. Keep pinned image IDs in the existing private configuration. No standing Redis, Kafka or Spring process is required.

For verification only, supply disposable Mongo replica port `DSA_TEST_MONGO_PORT`, `DSA_AXE_PATH` and pinned images as in the existing tests. Run `node tests/spring-execution.mjs checkout checkoutBrowser checkoutRestore`, then `node scripts/java-worker/restart.mjs`. For the isolated issuer run `npm ci --prefix scripts/oidc-verification --ignore-scripts` and `npm test --prefix scripts/oidc-verification`. No provider credentials are needed.

Concurrent suites previously overlapped separate Docker startups. The private API now admits two lightweight jobs or one database-backed JVM job in FIFO order. Queued cancellation releases the place immediately. Active work retains its reservation through cleanup. Per-exercise container limits and deadlines remain in force. Separate API processes have separate budgets. Prefer one verification group at a time on a 16 GB host.

The editor, versioned drafts, history, signed eligibility and server grading remain reusable behind `ExecutionProvider` and `SqlProvider`. Local dependencies include image probes, subprocesses, Docker namespaces, loopback HTTP, temporary storage and process-local admission. Remote execution needs authenticated tenant-bound jobs, durable scheduling and cancellation, quotas, isolated workspaces, trusted result provenance, secret rotation and cleanup after disconnects. No remote provider was deployed.

## Remaining requirements

Frontend content and the API recovery link are ready for an isolated browser provider. Next implement controlled React builds, browser tests and authenticated full-stack submissions. Retain editable resource policies, invalid profiles, richer failure permutations, bounded poison retries, partition ordering and rebalances, exact pool and retry timing, JVM telemetry, in-flight draining, fleet throttling and mixed-version rollback. Keep the 49M prerequisite and depth review across Java, LLD, SQL and backend topics, independent diagnosis and delayed observation, FDE customer handover and M02 release budgets mandatory. DSA expansion remains postponed.

## Verification · 26 December 2026

Authenticated synthetic submissions on disposable databases used defective starters and passing implementations. Three additional stock predicates passed both datasets. The desktop and phone journeys included API startup, cache failure, correction, SQL and broker inspection, independent change and synced source. The phone retained an offline conflict until explicit selection. Workspace restore recovered files and rejected foreign credit. Tablet axe, 249 course routes, desktop and mobile course journeys, DSA offline restart, 887 regressions, 31 database and 69 Spring fixture tests, content checks, lint, typecheck, application and theory production builds passed.

[Desktop failure](images/batch-49l24/desktop-failure.png) · [Replay](images/batch-49l24/desktop-replay.png) · [Database](images/batch-49l24/desktop-database.png) · [Tablet](images/batch-49l24/tablet-workspace.png) · [Phone failure](images/batch-49l24/mobile-failure.png) · [Replay](images/batch-49l24/mobile-replay.png) · [Database](images/batch-49l24/mobile-database.png)

First editor response took 539 ms with Docker and 74–81 ms with missing runtime components. The worker sampled 63,488 KiB RSS. After interruption, two Java submissions took 2.54 and 2.48 seconds. The final guided submissions took 23.29 s on desktop and 21.44 s on mobile including separate protected execution. During concurrent verification across independent launchers Docker exposed 10 CPUs and 8.32 GB configured. The virtualization process sampled 1.82 GiB RSS, Docker backends 208 MiB total, PostgreSQL 55–61 MiB per instance, Kafka 158–161 MiB and Redis 2.24 MiB. Host and guest figures overlap. These are samples, not peaks or dedicated VM overhead.

All 355 unique contracts passed, including all 352 prior IDs. Median successful wall times including polling were 2.53 s Java, 2.33 s LLD, 2.39 s SQL, 9.47 s Hibernate and 8.98 s Spring. No matching disposable containers remained. Immediately after cleanup the virtualization process still held 1.78 GiB RSS and Docker backends 283 MiB. Stopping a job frees its containers without stopping Docker Desktop.
