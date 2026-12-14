# CareerOS · Batch 23 · Production engineering

14 December 2026 · Local implementation and verification ledger

## A · Scope and inventory

[Packet 26C](careeros-remaining-completion-roadmap.md) continues the [26A service](sprint-batch-21-software-engineering-lab.md) and [26B client](sprint-batch-22-advanced-engineering-lab.md). The original obligations are ENG-01 and ENG-03, with TH-05, TH-06 and TH-07. The four pairs, fixture inputs, timelines and bounded practice history are implementation choices. The [permanent register](careeros-original-requirements-matrix.md) retains all 59 IDs and classifications. The three engineering requirements remain partial.

| Before 26C | Gap addressed in this packet | Evidence limit |
| --- | --- | --- |
| DevOps Studio has CI, container, probe and release labs among 20 objectives. The Git case already covers a clean merge that changes behavior and a shared-state test failure. | Trace one image from build to configuration, listener, admission and contract failure. Review an additive migration and the first incompatible write. | Container lifecycle modeled. Real Git, Java and PostgreSQL checks below. |
| Lending replay handles lost responses and broker redelivery. Access review checks ownership and scoped counts. Spring testing covers transaction rollback and an independently committed marker. | Follow the same event from an owner commit to two publications, a consumer crash, replay and a lagging replica. Distinguish identity from ordering. | Real local database invariants. Simulated broker and replicas. |
| The report covers Hibernate reads and detached access. The Java counter covers visibility, atomicity and mutable handoff. | Compare local transaction boundaries and single-process coordination with independently advancing replicas and competing consumers. | No cross-subject mastery inferred. |
| The client covers stable request keys and late callbacks. Network and design objectives include timeouts, overload, observability, replication and outbox teaching. | Count dependency calls across layers. Reconstruct a trace, enforce a deadline and compare admission during recovery. | Deterministic clock and failure orders. No production measurements. |

## B · Owner routes and assessment inventory

Run `npm run dev:workspace` and sign in at the address Vite prints. Open [Production engineering](http://localhost:5173/#engineering?path=production) in the Engineering Lab. Use a five-minute hypothesis and trace when the full estimate does not fit. [Unfinished](http://localhost:5173/#engineering?resume=unfinished) and [due returns](http://localhost:5173/#engineering?resume=due) use the same records. Stop with Ctrl+C. Protocol 8 pairs the API and client. Refresh and restart the launcher if the versions differ.

**Try the cases before reading the technical review or screenshots.** These operator notes reveal outcomes.

| Initial investigation | Changed condition after optional delay | Directly checked concept, first → return |
| --- | --- | --- |
| [Container readiness](http://localhost:5173/#engineering/dock) · intermediate, 20 min | Container replacement and retained data | devops:probes → devops:storage |
| [Release compatibility](http://localhost:5173/#engineering/rollout) · advanced, 25 min | A cached UI meets a mixed API fleet | devops:release → hld:apis |
| [Reliable messaging](http://localhost:5173/#engineering/relay) · advanced, 25 min | A stale snapshot arrives with a valid distinct ID | hld:outbox → hld:streaming |
| [Service reliability](http://localhost:5173/#engineering/surge) · advanced, 20 min | Five simultaneous arrivals compete for a half-open trial | net:timeouts → hld:overload |

Seven existing pairs and 28 predictions become **11 incidents, 11 different returns, 44 integer predictions, 22 optional hints, 22 protected comparisons and 11 external briefs**. Two new timelines show state across the release and message paths. Each case offers one protected first submission. Each return is estimated at 15 minutes. Assisted submissions, after-feedback practice and fixture runs do not add independent assessments.

## C · Technical review, assumptions and reproducibility

The [server cases](../src/api/engineering/production.ts) use synthetic excerpts. [Independent model tests](../tests/production.test.ts) compute outcomes separately and compare them with the reference values. These are specific possible executions. There is no external deployment, real queue, faulted live service or customer telemetry.

### Container and storage boundaries

The [Dockerfile reference](https://docs.docker.com/reference/dockerfile/), [network model](https://docs.docker.com/engine/network/) and [volume lifecycle](https://docs.docker.com/engine/storage/volumes/) distinguish image metadata, instance-local loopback and retained storage. The exercise supplies its own readiness admission policy consistent with [probe semantics](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/). A required runtime port is absent on A. B answers locally but has no database in its own network namespace. C passes a ping but encounters an absent column. Two pass liveness and one passes readiness. Fixing routing alone leaves a schema defect. A probe on 8080 also misses a process listening on 9090. The model retains two flushed records on restart, zero after replacing an unmounted writable layer and two with the original retained mount.

Docker CLI 29.9.2 was present. Its configured desktop engine socket was absent. No container build, orchestrator or volume test is claimed. The independent local DevOps fixture did exercise runtime configuration, identical JAR hashes, a failed compilation, recovery and the separate clean-merge syntax counterexample.

### Release decision and recovery

[Git merge-file](https://git-scm.com/docs/git-merge-file), [PostgreSQL schema modification](https://www.postgresql.org/docs/17/ddl-alter.html) and [migration sequencing](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/) inform this particular rolling-release contract. [The Java/Git reproduction](../scripts/verify-release.ts) kept 24 and 48 hours readable on each separate branch and refused 36. The clean merge compiled and enabled hours-only writes for all three. A bridge retained exact days for 24 and 48 and gated 36. The [JDBC fixture](../scripts/spring-verification/src/test/java/careeros/LendingTest.java) separately reproduced [undefined column 42703](https://www.postgresql.org/docs/17/errcodes-appendix.html), expansion, backfill, the first incompatible row and a compatible forward read.

**Example decision record.** Keep both readers during expansion. Accept exact dual writes while rollback must remain possible. Check backfill parity and all deployed reader versions before relaxing the gate. At P3 a 36-hour insert makes the old binary unsafe. One of two rows remains readable. Stop incompatible writes, preserve affected IDs, route to the hours-capable reader and verify original durations before resuming. Rounding changes the contract. A forward-compatible rescue version is another option with a maintenance cost. The separate cached-UI matrix rejects two of four combinations even with HTTP 200. Both fields work for the representable 48-hour fixture. No claim about migration lock duration or general zero downtime.

### Distributed failure orders

[Transactional outbox guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html), [publisher confirms and consumer acknowledgements](https://www.rabbitmq.com/docs/confirms) and [asynchronous standby behavior](https://www.postgresql.org/docs/17/warm-standby.html) define different boundaries. The toy broker retries once where specified. The relay run combines lost confirm and lost acknowledgement, producing three consumer invocations and one stored credit. With only one confirmed publication, a crash after early acknowledgement can leave zero credits. Committing first permits redelivery with a retained unique claim. A publisher retry can conceal the early-ack loss.

The SQL checks roll back and commit the owner loan and outbox row together. Separate consumer transactions contend on a subscription and event key. A third duplicate leaves one credit. They use the same disposable PostgreSQL instance, without a shared transaction across producer and consumer. There is no guarantee for an unrelated external effect. The client sees a lost reply. The v7 replica cannot refute a v8 primary commit. Read the current owner or wait for a sufficient applied version within a deadline. A promoted stale replica could lose the write. The model assumes one authoritative version issuer and no failover. It does not generalize Java visibility or database isolation to distributed consistency.

The follow-up distinguishes replay from ordering. Distinct full snapshots 6 then 5 followed by repeated 6 leave version 5 under ID-only handling and 6 under atomic version guarding. A malformed event is quarantined after three failures. A delta stream may instead need gap detection or ordered rebuild. See [log and consumer design](https://kafka.apache.org/41/design/design/). No Kafka or RabbitMQ runtime was used.

### Reliability and observability

[HTTP retry semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2), [backoff and jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/), [overload handling](https://sre.google/sre-book/handling-overload/) and [circuit breaker behavior](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) frame the trade-offs. Twenty simultaneous reads, two gateway attempts and three downstream attempts yield 120 calls. At 100 ms per failed call with no other cost every request takes 600 ms. The modeled median and p95 are therefore identical. This shows amplification and saturation, leaving the dependency slowdown unexplained.

With one owner, 40 and 90 ms sampled waits give end times of 100, 240 and 430 ms. A 350 ms budget admits 40 calls total. The tests distinguish 429 from 430, success, validation failure and an unsafe operation. The trial policy admits one probe while others are shed. With success, two requests reach the dependency and 14 are shed. With reopening, one reaches it and 15 are shed. This is a serialized permit model. A bounded queue trades shedding against delay. A labeled stale title can be useful for browsing. Never fabricate a loan or available stock.

## D · Protected assessment and recovery

The [engineering service](../src/api/engineering/service.ts) keeps edition IDs stable. Opening shows the brief and code. Inspection releases the simulated trace and probes. A hint is recorded before it is shown. Submission requires predictions, hypothesis, diagnosis, evidence, correction, alternative, regression, confidence and help declaration. Conditional replacement and an operation fingerprint preserve the first submitted response under retries and stale writes. Disclosure time records release of the comparison. It cannot establish that the learner read it.

Each submitted stage accepts up to five optional append-only guided retries with two predictions, a separate confidence and timestamp. This storage bound is an implementation choice. Correct practice leaves an earlier independent miss intact. The original confidence is preserved. Guided work and writing never receive automatic independent credit. The [validator](../src/api/engineering/contract.ts) rejects malformed attempts and practice predating submission. Version 5 retains its engineering feature marker. Older records without practice remain readable. Use the updated reader for new editions. Save draft to synchronize devices. Unsynced text relies on local site storage.

## E · External workflow

After comparison, open **Starter and verification instructions**. Use a disposable local editor project with synthetic inputs. Keep one artifact fixed while changing runtime settings, reproduce the incompatible merge, track two transaction boundaries with a local delivery list or test the retry policy using virtual time. Optional tools include Java 21, Git, local PostgreSQL and Docker. No engine is needed to study.

Record the configuration diff and correction in implementation notes, the symptom and root cause in observed behavior, and the decision with an alternative and rollback signal in the engineering decision field. Attach plain references, tests, lessons and a private interview explanation as useful. The case owns the note. Repository URLs and test output stay unverified. CareerOS runs no learner code and fetches no repositories. No new paid dependency or AI service was added.

## F · Knowledge, recommendations and revision

The [Batch 20 catalog](sprint-batch-20-knowledge-engine.md) stays at 244 skills, 332 reviewed links and 66 cross-subject relationships. The checked outcome belongs only to the skill in the inventory. Prerequisites link probes to configuration and networking, delivery to CI and transactions, relay behavior to API identity and replication, and deadlines to HTTP, pressure and traces. Existing Java and Spring cases continue to distinguish local atomicity and transaction ownership. The map records guided retry confidence as practice. No related skill receives a pass by association.

The Tutor retains priority, deadline, history and time constraints. Ranking keeps one practical suggestion per shared concept, preserving pending commitments. A five-minute session can inspect a trace and leave the implementation outside the estimate. An unresolved fixed miss can suggest concrete review. A single optional return becomes available 72 hours from first submission. The same source drives Revision and Tutor. The simulation of elapsed time in verification is separate from learner retention. Interview rehearsal remains self-review.

## G · Next authoritative packet and project contract

**27A · Project Studio milestones and artifacts.** First establish stable project identity and measure journal growth at realistic upper bounds. Reuse Mission project fields. Bind one private milestone to a requirement, acceptance criterion and versioned source reference. A release may cite the branch diff, an ADR, compatibility matrix, failing and corrected tests, dependency budget, trace and rollback decision. Preserve author, version, timestamp, fixture versus learner provenance and the incident owner. A changed or removed artifact needs an explicit stale or unavailable state.

Exercise one rejected criterion, a corrected implementation and a retrospective. Verify historical load, direct resume, privacy, edit conflicts, cross-device recovery and exact backup at the measured limit. Keep technical documentation, portfolio selection and interview retelling voluntary. 27B owns presentation. No project-management platform, publication or inferred project success was added.

## H · Verification ledger

| Gate | Local result |
| --- | --- |
| Application | **350/350 passed** in 49.420 seconds, zero failures, skips, cancellations or pending tests. All 330 prior tests plus 12 edition tests, two practice and Tutor regressions and six deterministic model tests. |
| Java and Git | Apple Git 2.54.0, javac 21.0.13.1. New mixed-reader merge, existing semantic renewal merge, syntax failure, conflict resolution, build and recovery checks passed. 178 Collections fixtures, 11 generics examples and 126 configurations, 82 Core Java examples and ten expected compilation failures matched. |
| Spring and database | Maven 3.9.11 offline, Java 21, Boot 3.5.8, Framework 6.2.14, Hibernate 6.6.36.Final in Boot, standalone Hibernate 6.6.15.Final and PostgreSQL 17.12. **19 Spring suite tests** including two new JDBC tests and **eight database suite tests** passed with zero errors, failures or skips. |
| Compilation | Strict lint, both TypeScript configurations, content checks, API compilation, workspace and standalone theory production builds passed. 215 objective routes, 23 mixed packs and ten contextual packs. Engineering JS 19.40 kB, 6.61 gzip. CSS 4.07 kB, 1.42 gzip. |
| Isolation | [Artifact scan](verification/batch-13-artifacts.mjs) examined 90 workspace and 15 standalone files including any emitted maps and assets. No protected content detected from 22 engineering cases, eight pilot cases, 69 mixed prompts or 223 private rubrics. Deliberate private import rejected. Fresh Vite denied private source, raw and URL forms. Unauthorized reads and competing submissions tested. |
| Startup | Two isolated launches and shutdowns of the daily command passed, including historical navigation, sign-in, version mismatch handling and field-preserving note changes. The previous offline client also passed both layouts. |

Reproduce with `npm test`, `npm run lint`, `npm run typecheck`, `npm run content:check`, `npm run build`, `npm run theory:build` and `node --import tsx docs/verification/batch-13-artifacts.mjs`. With Java 21 use `npm run verify:java` and run `scripts/verify-release.ts`, `scripts/verify-engineering.ts` and `scripts/verify-devops.ts` separately via `node --import tsx`. Run the test goal for the [Spring](../scripts/spring-verification/pom.xml) and [database](../scripts/db-verification/pom.xml) POMs. For integration set DSA_TEST_MONGO_PORT only to a disposable loopback replica port. For browser checks set DSA_AXE_PATH to a local axe-core file. Use [engineering-browser.mjs](../tests/engineering-browser.mjs) with widths 390 and 1366, [legacy-launcher.mjs](../tests/legacy-launcher.mjs) and [lending-client.mjs](../tests/lending-client.mjs).

No failed application, browser, build or technical fixture gate was observed in this batch. The intentionally failing operations include a missing-column query, incompatible merge results, rejected compilation, denied reads and a dropped response. The tests asserted those outcomes. Mockito reported the existing dynamic-agent warning on Java 21. Future JDK behavior was not tested. The historical Batch 15 Find an activity timeout on mobile remains unexplained.

### Chrome journeys with synthetic records

Chrome 158.0.8127.109, 1366 × 900 light desktop and 390 × 844 dark touch emulation. Reduced motion checked in both. Each layout passed 18 scoped axe and overflow checks with no page errors. Screenshots below include simulated traces and protected comparisons. Desktop detail shots focus on the lab. [Full workspace](images/sprint-batch-23/workspace-1366.png).

| Journey | Actual observation | Desktop | Mobile |
| --- | --- | --- | --- |
| A · Delivery | Opened the four-case section, used Enter to begin and saved a hypothesis | [Section](images/sprint-batch-23/production-1366.png) | [Section](images/sprint-batch-23/production-390.png) |
| B · Partial failure | Stepped from worker crash and replica lag to catch-up. Compared early acknowledgement with commit first. | [Relay](images/sprint-batch-23/relay-1366.png) | [Relay](images/sprint-batch-23/relay-390.png) |
| C · Safe retry | Compared 429 and 430 ms. Corrected a miss with higher confidence. The initial miss and confidence survived. | [Budget](images/sprint-batch-23/surge-1366.png) | [Budget](images/sprint-batch-23/surge-390.png) |
| D · Evidence | Inspected exit, DB refusal and schema error. Compared liveness, readiness and failed checkout. | [Trace](images/sprint-batch-23/dock-1366.png) | [Trace](images/sprint-batch-23/dock-390.png) |
| E · Recovery trade-off | Switched between P2 and P3, identifying the first unsafe binary revert | [Timeline](images/sprint-batch-23/rollout-1366.png) | [Timeline](images/sprint-batch-23/rollout-390.png) |
| F · External | Opened starter, executed the fixed Git and Java release reproduction outside the app and saved its output and a decision against the case. Verified the output on reload. | Passed | Passed |
| G · Recommendations | Tutor chose the unfinished readiness investigation in a five-minute session. Knowledge showed the independent prediction result and linked back to that incident. | Passed | Passed |
| H · Delayed | Shifted the disposable relay record back four days. One reminder opened the different snapshot case. Submission cleared the reminder and produced a delayed prediction match. | [Return](images/sprint-batch-23/snapshot-1366.png) | [Return](images/sprint-batch-23/snapshot-390.png) |
| I · Recovery | Compared competing drafts, retried a lost committed response, refreshed work notes, restarted Chrome, restored unsynced text, signed back in and retried after authentication expiry. | Passed | Passed |

All database writes used disposable stores and random test databases. The harness deleted the eleven synthetic lab records, previewed and applied the v5 backup with its token, then compared all exported records exactly. The temporary replica shut down successfully. Atlas, the existing deployment and independent recovery artifacts were untouched. No owner records were sampled or recounted. The historical 1,288-record baseline, 938 DSA occurrences, 91 unverified addresses and 27 identity warnings retain their prior dispositions. No push or deployment.

## Owner acceptance and remaining limits

1. Diagnose a delivery issue before opening the comparison. Explain which evidence rules out a competing hypothesis.
2. In your own isolated repository, reproduce a failure, record the decision and defend the recovery boundary with an alternative. The automated developer fixture cannot establish your independent implementation.
3. Revisit a changed case after a real delay. Explain client knowledge versus durable state and identify one assumption that would change the answer.
4. Check physical phone and laptop comfort, keyboard navigation and assistive technology. Retain the separate 26A implementation, 26B client patch and four-lesson 19A personal gates.

Live container scheduling, broker failover, replica promotion, partition coordination, sustained load and actual operational recovery remain unverified. Broader refactoring, frontend delivery and project-linked implementation evidence remain open. This ledger establishes local behavior and fixture outcomes only.
