# CareerOS · Batch 22 · Advanced engineering lab

14 December 2026 · Developer verification and owner review

## A · Scope and practical inventory

[Roadmap 26B](careeros-remaining-completion-roadmap.md) follows the service change in [26A](sprint-batch-21-software-engineering-lab.md). The original requirement is accessible frontend practice. The retry control, three pairs and lending setting are implementation choices. The [permanent register](careeros-original-requirements-matrix.md) retains all 59 IDs. Only ENG-02 moves from unimplemented to partial, leaving 30 partial and two unimplemented. ENG-01 and ENG-03 remain partial. Responsive keyboard checks support HOME-05. MED-01 and INT-03 retain their separate gates. There is no new film, machine-coding certification or expansion of the four 19A lessons.

The detailed 26-lab Studio inventory and 15-row gap table in Batch 21 remain the baseline. This delta distinguishes an executable reference (R), existing guided practice (G), subject teaching without a dedicated investigation here (T) and absent hands-on tasks (M). Every external implementation and delayed owner attempt remains pending. Even R establishes only the authored behavior.

| Domain | Previous coverage | Added in 22 | Unfinished practical work |
| --- | --- | --- | --- |
| Client | HTTP and CORS T, client M | R form, keyboard, validation, responsive layout, uncertain writes, stale responses, frame observations | Independent patch, real devices, persistence across client reload |
| Java | References, collections, resources and interleavings G | R volatile lost update, atomic increment, mutable list handoff, snapshot | Collection workload selection, deep element ownership, resource failure and performance investigation |
| Spring | R request validation, controller, permission, service transaction and replay. DI and profiles G | R runtime failure, exception boundary, propagation, rollback, mock and database oracle | Binding failures, remote dependency recovery and real pagination client |
| Database | R constraints, conditional writes, isolation examples, scoped counts, Hibernate fetching and detachment. Index planning G | R committed state under independent and joined JDBC transactions | Competing plans with real data distributions, deadlock retries and stale writers. No index speed guarantee |
| Quality | R shared test order, MVC, merge and SQL checks | R misleading Mockito interaction, success, failure, no stock, forced interleaving | Flaky external timing, broader test suite design |
| Security | R controlled principal, permission, ownership, scoped query and logging. Session and credential subjects T | Existing access review rerun, client invalid input exercised | Dedicated credential, injection prevention, configuration and session hardening reviews. UI validation cannot authorize a request |
| Architecture | Strategy and composition G | Gateway boundary, rollback policy, outbox trade-off and lock ownership reviewed qualitatively | Larger refactoring with duplicate rules, adapter replacement and maintenance review |
| Delivery | R semantic merge and syntax counterexample. CI, Docker and health probes G | Client timeout simulation | 26C configuration drift, failed promotion, resource pressure, monitoring, rollback and replica lag |

## B · Paths and exact assessment inventory

Run `npm run dev:workspace`, sign in and open [the lab](http://localhost:5173/#engineering). Use the location printed by Vite if the port differs. Filter by path, level, skill or prerequisite, duration, unfinished or due. Try a case before consulting review screenshots or operator fixtures.

| Path | Investigation and changed case | Fixed check skill → delayed skill |
| --- | --- | --- |
| [Frontend engineering](http://localhost:5173/#engineering/client) · 25 min | Trace Enter through a lost acknowledgement, sketch validation focus and reconcile keys. Later resolve out-of-order receipts with an editable draft. | spring:idempotency → net:timeouts |
| [Java concurrency](http://localhost:5173/#engineering/counter) · 20 min | Reconstruct a forced volatile update and compare a serial schedule. Later identify an alias in a record passed to a worker. | java:atomicity → java:reference-copy |
| [Spring testing](http://localhost:5173/#engineering/rollback) · 25 min | Diagnose a successful mock verification with incorrect persistent state. Later preserve an attempt marker across outer rollback. | spring:testing → spring:transactions |

Previous replay, access, report and merge pairs retain their editions. Four pairs and 16 predictions become **seven pairs, 14 first-response opportunities and 28 integer predictions**. Six new comparisons, six optional hints and three new external briefs bring totals to 14, 14 and seven respectively. Each return is a separate submission. There is no repeat grading of a revealed item.

## C · Technical review and fixtures

* [Offline desk](../scripts/lending-client.html) and [Chrome checks](../tests/lending-client.mjs) use a fixed in-memory receipt ledger. The [form submit event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/submit_event) covers keyboard activation. Separate stable command identity from the rendering sequence. Receipt lookup is an alternative when the server is authoritative. The fixture has one pending intent, no remote transport and no durable reload guarantee.
* [Java and Spring tests](../scripts/spring-verification/src/test/java/careeros/LendingTest.java) use Java 21. A barrier forces both reads before stores. One increment survives that schedule, two survive serial execution or atomic increments. The worker schedule is possible, not inevitable. A monitor also supports larger invariants. Copying an integer list isolates membership, while mutable elements need a separate boundary. See [Java memory model](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html).
* With Spring Boot 3.5.8, local JDBC transactions and embedded PostgreSQL 17, a caught adapter failure returned false but left two copies. Explicit rollback retained three. A typed unchecked exception translated outside the transaction is another option. A remote message already delivered cannot be recalled by SQL rollback. A joined audit insert rolled back, while a separate transaction retained one marker. Independent commits need available connections and independent locks. See [Spring programmatic transactions](https://docs.spring.io/spring-framework/reference/data-access/transaction/programmatic.html) and [PostgreSQL transactions](https://www.postgresql.org/docs/17/tutorial-transactions.html).
* Run the Spring and database Maven test goals with the Batch 21 Java 21 setup and disposable embedded stores. The Hibernate investigation remains unchanged. Incident traces are simulated. No production timings or universal framework behavior are inferred.

## D–G · Protection, implementation, evidence and continuation

The authenticated server projects descriptors, then the opened task, then inspected evidence. Only a committed first response releases the comparison and starter. Diagnosis, observations, correction, reasoning, test, confidence, help and predictions are required. Recorded hints and outside help prevent independent credit. Disclosure time records availability, not proof of reading. Versioned operations preserve first submissions and distinguish a retry from a competing write. Use Save draft for server recovery.

After comparison open the starter. Copy the offline file into a separate directory, open it directly and compare broken and repaired modes. In your own editor add a separate retry action for the uncertain book while preserving a different unsent edit. Check focus, narrow layout, input preservation, both reply orders and ledger effects. The Java paths ask for a synchronized reproduction and a real post-transaction assertion. Save observed failures, repair, decisions, tests, lessons, references and interview rehearsal in the private record. No code execution or repository inspection by CareerOS. Reports remain self-reported.

The [Knowledge Engine](sprint-batch-20-knowledge-engine.md) keeps 244 skills and 332 links. Only the listed fixed predictions supply outcomes. Writing, implementation, layout, architecture and interview fluency receive no inferred grade. Explicit engineering sessions still offer new work. A miss from another lab sharing a skill cannot generate a duplicate automatic assignment. The existing five-minute diagnostic, deadlines, planner and source-linked unfinished cards remain. An optional changed case opens 72 elapsed hours after the initial submission. Revision uses one source and clears it on completion.

For 27A retain the [Batch 21 milestone contract](sprint-batch-21-software-engineering-lab.md#project-studio-handoff-and-limitations). Attach a requirement and versioned skill reference to a decision, reviewed diff, incident reproduction, failing and passing assertions, deployment gate, documentation and interview explanation. For a client include viewport, input method, response order and trace provenance. Version or mark stale links. Portfolio inclusion requires owner selection. Project Studio and trusted external evidence ingestion remain pending.

## H · Verification and owner acceptance

[Chrome journeys](../tests/engineering-browser.mjs) used synthetic records, a temporary profile and Chrome 158.0.8127.109 on macOS. Desktop ran at 1366 × 900 in light mode. Mobile used dark touch emulation at 390 × 844. Both requested reduced motion. These are developer observations. Screenshots include spoilers.

| Workflow | Observed at both widths | Desktop | Phone |
| --- | --- | --- | --- |
| A · Backend | Submitted a diagnosis of stock loss after a caught failure | [Trace](images/sprint-batch-22/rollback-trace-1366.png) | [Trace](images/sprint-batch-22/rollback-trace-390.png) |
| B · Concurrency | Reconstructed the two reads, proposed atomic repair and compared worker orders | [Counter](images/sprint-batch-22/counter-review-1366.png) | [Counter](images/sprint-batch-22/counter-review-390.png) |
| C · Test quality | Replaced an interaction-only oracle with a durable state check in the proposed test | [Review](images/sprint-batch-22/rollback-review-1366.png) | [Review](images/sprint-batch-22/rollback-review-390.png) |
| D · Security | Identified missing owner scoping and logging, retained an intentional denial-status miss | [Access](images/sprint-batch-22/access-1366.png) | [Access](images/sprint-batch-22/access-390.png) |
| E · Alternatives | Submitted a command snapshot design and considered authoritative lookup. Reviewed transaction policy alternatives. | [Design](images/sprint-batch-22/client-review-1366.png) | [Design](images/sprint-batch-22/client-review-390.png) |
| F · External | Opened starters, exercised the separate offline desk, ran the Java/Git fixture and recorded a self-report | [Desk](images/sprint-batch-22/offline-1366.png) | [Desk](images/sprint-batch-22/offline-390.png) |
| G · Tutor | Five-minute engineering session selected an unfinished report trace | [Library](images/sprint-batch-22/library-1366.png) | [Library](images/sprint-batch-22/library-390.png) |
| H · Return | A single reminder opened a different aggregate case. The earlier miss survived completion. | [Return](images/sprint-batch-22/return-1366.png) | [Return](images/sprint-batch-22/return-390.png) |
| I · Recovery | Refreshed unsaved client implementation notes, saved them, compared a stale tab, replayed a dropped response, restarted Chrome, signed back in and restored seven records | Passed | Passed |

The return used a four-day adjustment to a disposable record. Tests cover the eligibility boundary for every pair. No elapsed learning trial, physical phone, manual screen reader or independent owner implementation was observed. The harness checked scoped axe rules and horizontal overflow at 12 lab states per width. Both final runs had zero page errors.

The separate client check used Tab and Enter, invalid values, a dropped receipt, normal and reversed orders and an unsent edit. Broken mode created two loans and let an earlier receipt replace the current one. Repaired mode kept one effect on retry, accepted a changed request and kept 43 visible with 44 still editable. Axe passed on the repaired desk. Local Performance API samples from submit timestamp to animation frame callback for the last two commands were 9.0 and 4.9 ms at 390 px and 12.0 and 7.9 ms at 1366 px. These samples exclude any guarantee about completed paint, production performance or network latency.

### Final gates and unsuccessful attempts

* **330/330** application tests passed in 51.745 seconds with zero skips or cancellations. This includes 321 prior tests and nine additional case tests. The existing API race test also checks unauthenticated initial and return reads, pre-open privacy and unavailable returns for the three new editions.
* 17 Spring tests and eight database/Hibernate tests passed with zero skips, errors or failures. Both browser runs invoked the real local Git/Java semantic merge fixture. The original syntax counterexample remains unchanged.
* Strict lint, both TypeScript configurations, content checks, API compilation, workspace and standalone theory builds passed. The [artifact scan](verification/batch-13-artifacts.mjs) checked 90 workspace files and 15 standalone files, including maps where emitted. It found no protected material from 14 engineering cases, eight pilot cases, 69 mixed assessments or 223 rubrics. The deliberate private import failed as expected. Vite denied the private case source, compiled case module, offline desk, test and operator document.
* The first regression run passed 329/330. A shared idempotency skill displaced the targeted review. The projection now suppresses duplicate automatic suggestions from another lab's miss. The first desktop run failed axe at 3.12 to 1 on the primary button. A fixed dark background, white text and no transition passed both widths. The scanner matched the generic comparison title “Notification” in public Java and design material. A specific transaction comparison name removed the collision without changing the assertion. An exhausted-stock fixture edit also changed a void callback in the prior duplicate test. Compilation failed twice before the unrelated change was restored and the new negative test passed.
* All data-changing checks used isolated stores, temporary PostgreSQL or random databases on a disposable loopback MongoDB replica. Version 5 preview and apply restored exact exported records after deleting all seven lab documents. The temporary replica process was no longer running at final cleanup. Atlas and independent recovery artifacts were untouched. No fresh count of original records was taken. The 91 unverified addresses and 27 warnings retain their dispositions. No push, deployment, paid service or learner-code execution. The unrelated historical Batch 15 mobile timeout remains unexplained.

### Owner checklist and next brief

1. Try the client investigation before opening the reference. Explain the difference between a failed response and a failed operation.
2. Implement the separate retry control externally. Record a failing and passing check, compare keyboard use and layout on two devices, and explain one rendering observation.
3. Complete the pending 26A implementation and a genuinely delayed changed case. Keep the 19A personal review separate.

**26C · Delivery and distributed boundaries.** Extend the lending change through an incompatible reader, a branch review and an architecture decision. Simulate configuration drift, readiness failure and an unsafe rollback point. Verify both acknowledgement orders and replica lag with isolated fixtures. Require an owner explanation of the recovery decision, including which data needs repair. Keep Project Studio in 27A. Broader engineering competence and educational effectiveness remain open.
