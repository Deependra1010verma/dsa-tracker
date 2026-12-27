# Question remediation backlog · 49M.3

[Question audit](question-quality-audit.md) · [Assessment integrity](assessment-integrity-audit.md) · [49M.2 foundational backlog](curriculum-gap-backlog.md)

P0 addresses wrong or misleading content and invalid mastery inference. P1 serves 2027 product-company preparation. P2 develops advanced backend and FDE practice. P3 is elective. Findings with scope limits below require targeted verification during the named batch.

## Top 20

| ID | Priority | Affected items and evidence | Impact and acceptance | Batch and dependency |
|---|---|---|---|---|
| Q01 | P0 | `flow.generated@1/repair` says identical tenant values and then uses different tenants. [Repair source](../src/api/theory/repairFeedback.ts) | A learner cannot hold both premises. Use distinct tenants and an identical sequence. Review the revised reasoning and add a separate generated-ID repair. | R2 · F02 |
| Q02 | P0 | `flow.copies@1/repair`, `flow.bounds@1/repair` and `flow.frontendDebugging@1/repair` can complete unrelated learning checkpoints. [Repair bank](../src/api/theory/repairFeedback.ts) | Add aligned fresh questions for aliasing, variance and persisted-state diagnosis. An adjacent pass must leave the original target due. | R2 · F02 |
| Q03 | P0 | `flow.frontendHttpCache@1` combines status, query-key isolation and protocol caching. `ui-http-cache` covers cursor load. [Flow](../src/api/theory/flowFeedback.ts) · [Task](../src/api/browser/tasks.ts) | Add a 200/304 fixture with explicit age, validator, response variation and account boundaries. Preserve the pagination lab under the right concept. | R2/R4 · F09 |
| Q04 | P0 | `complete` can derive from a single two-choice match for `java:receiptbatch`, `spring:transactions` and 246 others. [Completion](../src/api/learning/progress.ts) | Name the conceptual result precisely. Require matching signed work for claims of independent implementation and avoid forcing coding on theory objectives. | R2 · F01 |
| Q05 | P0 | `masteryEvidence` can derive from two fixed-choice matches before the guided HashMap steps finish. Later misses can retain the prior complete flag. [Projection](../src/api/learning/progress.ts) | Show dated and scoped evidence alongside current needs. Test untouched practical steps, initial/repair/delayed matches, missing reasoning and a later misconception. | R2 · F01 |
| Q06 | P0 | In 248 standard cases, after three misses there is no fresh or scheduled check from the same edition. [Planner](../src/api/career/adaptive.ts#L285) | Preserve guided practice and offer a fresh, same-skill later reassessment with a different first exposure. Keep old attempts intact. Verify Planner and Hub agree. | R2 · version and restore validation |
| Q07 | P0 | `flow.frontendResponsive@1/repair` explains a different problem in Hinglish. `flow.lldErrors@1/repair` changes the numeric example. 49M.2 found snapshot and closure trace issues. [Repair bank](../src/api/theory/repairFeedback.ts) · [Earlier audit](educational-audit.md) | Use the same inputs, outcome and misconception in both languages. Replay the two corrected timelines from the displayed statements. | R1/R2 · F10 |
| Q08 | P1 | `flow.frames@1/repair`, `flow.origin@1/repair` and `flow.hldOverload@1/repair` repeat the original reasoning. `flow.cycle@1/delayed` closely follows its repair. [Flow checks](../src/api/theory/flowFeedback.ts) | Keep these for fluent rehearsal. An independent variant should require changed frame semantics, a changed origin boundary, changed retry policy or a fresh wait graph. | R2 · calibrated family IDs |
| Q09 | P1 | Ten 49M.2 topics, including `java:framing` and `hibernate:pool`, have no current interview reference. Existing references frequently describe what to say. [Rubrics](../src/api/career/rubrics.ts) · [F08](curriculum-gap-backlog.md#top-15) | Add a short English answer, a misconception or counterexample and a follow-up. Reveal only in the intended review state, including legacy edition replay. | R2 · F08 |
| Q10 | P1 | `window`, `java:method-calls` and `pg17-relational-1@1/write` assume loops or joins before practice scaffolding. [Java specs](../src/api/execution/java.ts) · [SQL cards](../src/api/theory/sqlFeedback.ts) | Start with tiny construction tasks that print exact outputs. Introduce loop state and a one-table query first. Add recursion and a deliberate edge case only after that. | R1 · F03–F06 |
| Q11 | P1 | `pg17-wal-1@1`, `pg17-query-plan-1@1`, `pg17-locks-1@1` and `pg17-b-tree-1@1` have broader topic claims than outputs verify. [SQL cases](../src/api/postgres/cases.ts) · [Engine](../src/api/postgres/engine.ts) | Verify the relational result, then add a WAL recovery decision, explained plan comparison, observed two-session wait and ordered-access trade-off. Label simulations and evidence explicitly. | R4 · F09/F11 |
| Q12 | P1 | `web-repositories` checks results and SELECT count in a fixed report shape. `orm-n-plus-one` and `orm-fetch-pagination` provide stronger query-shape reasoning but start from supplied mappings. [Spring specs](../src/api/boot/cases.ts) · [ORM cases](../src/api/persistence/cases.ts) | Require the learner to choose a read path in a new domain. Compare equivalent projection and entity-based alternatives with row multiplicity, stable paging and author-written tests. | R4 · R1 mapping bridge |
| Q13 | P1 | `web-testing` custom defect comparison treats a runtime status as a failed repair-starter test. `ui-intake` separates app and assertion results. [Spring engine](../src/api/boot/engine.ts#L418) · [Support verifier](../src/api/browser/assessment.ts) | On correct and defective fixtures, distinguish failed assertions, setup error and no test run. A clean app with a weak test plan should not earn test-authoring credit. | R4 · deterministic failure fixtures |
| Q14 | P1 | `arch-ownership@1/write` and 16 siblings share a timed opening. [Architecture prompt generation](../src/api/career/architectureCases.ts) | Group exact opening exposure. Score the change separately. Provide a novel initial design when first-exposure evidence is the goal. Require capacity, consistency, stores, cost and one rejected option. | R5 · R2 evidence mapping |
| Q15 | P1 | `desk-concurrency` and its change exercise verify behavior in one process. The finite scripts do not establish multi-process safety or design selection. [Machine cases](../src/api/career/machineCases.ts) | Preserve the good cancellation change. Add a fresh unprompted design plus an alternate process boundary, race schedule, regression and spoken trade-off. | R5 · R2 evidence mapping |
| Q16 | P1 | `os:observability`, `net:net-interview` and `devops:incident` teach diagnosis with written or model-based checks. [Systems feedback](../src/api/theory/systemsFeedback.ts) · [Delivery feedback](../src/api/theory/deliveryFeedback.ts) | Present anonymized synthetic raw logs and metrics with two credible explanations. Require measurements, an operator correction and a follow-up run showing user impact. | R5 · R3 units and timing |
| Q17 | P1 | `boot35-mvc@1/debug` lacks the direct runtime linkage used by `bug-mvc`. Generic labels and text search reduce exact skill discovery. [History mapping](../src/api/index.ts#L2989) · [Hub](../src/components/PracticeHub.tsx#L160) | Link the right receipt and keep written reports separately scoped. Add safe public skill tags and a capability filter. Verify exact return, alias, lock, bookmark, edit and previous result. | R2 · protected catalog test |
| Q18 | P1 | Foundation DSA addresses such as Palindrome Number and Reverse Integer remain unverified locally. Existing occurrence structure can revisit the same problem from another roadmap. [Seeds](../src/api/seed.ts) · [Classifier](../src/api/dsaChallenge/classification.ts) | Use existing links to practise invariants, arithmetic width, recurrences, proof and optimization under new constraints. Preserve the occurrence records. Identify missing statements rather than reconstructing them. | R3 · F07 |
| Q19 | P1 | `ui-revalidate` and `ui-route` observe export and client behavior. `ui-uncertain` and `ui-routing` offer stronger connected evidence with bounded fixtures. [Browser tasks](../src/api/browser/tasks.ts) · [FDE closure](fde-closure.md) | Label server claims precisely. Require one from-scratch connected service with old-reader compatibility, negative tests, delayed attempt and independent review of actual handover. | R5 · R4 and F13–F14 |
| Q20 | P2 | Python trace and simulated AI responses provide introductory FDE practice without verifying automation or live retrieval. [Field lessons](../src/components/career/FieldLessons.tsx) | Add independent transformation, reproducible evaluation against a search baseline, access boundaries, refusal, costs and a customer recap. Keep external model assessment separate. | R6 · F15 |

## Combined implementation plan

1. **R1 · Entry bridges and content corrections.** Prioritize F03–F06, F10 and F12 with Q07 and Q10. Have a beginner build and explain a small runnable Java program, one query and one request before the advanced variants. Test the corrected timeline and both language explanations.
2. **R2 · Assessment and discovery.** Apply F01, F02 and F08 with Q01–Q09 and Q17. Require same-skill repair, genuinely fresh check or explicit guided fallback under exhaustion, scoped completion, dated retention, protected answer projection and preserved historical bookmarks. Validate 249 public review projections and verify legacy restore.
3. **R3 · DSA and systems foundations.** Combine F07 with Q18. Work through four existing problems that distinguish invariant, boundary, estimation and optimization. Use no new DSA executor.
4. **R4 · Data and execution evidence.** Combine F09 and F11 with Q03 and Q11–Q13. Require an aligned output and independent explanation or runtime observation where applicable. Verify a legitimate alternative and a useful failing case under the same public specification.
5. **R5 · Independent project and interview.** Combine F13/F14 with Q14–Q16 and Q19. Use the existing receipt and support domains alongside an unexposed small problem. Ask the learner to estimate, implement, diagnose a regression, adapt and hand over. Obtain an operator observation and an English technical defense.
6. **R6 · FDE automation and AI.** Use F15 and Q20. Add a data contract and evaluation on synthetic data before any live provider integration or additional execution work.

Start R1 and R2 with the confirmed items. Continue the remaining audit in source slices with exact IDs before expanding unrelated areas. The previous 23–37 person-day estimate for R1–R5 and 3–6 for R6 remains a planning range for the samples. Budget an additional 7–12 focused days for the unresolved audit, including a separate review of the remaining graders and protected evaluation assumptions. Scope may grow with independent review or learner feedback. P3 remains optional for fleet-wide deployment, live AI, vendor-specific provisioning and multi-region specialization.

## 49N.1 · Resolution and remaining authorship

Q01–Q05 were addressed with versioned alignment and evidence projections. Q06 has a bounded new path on eight topics. Q07 corrected the CSS and uncertain-outcome assessments, including bilingual feedback. The separate lesson timeline fixes remain part of the foundation work. The HTTP-cache and WAL practice contracts remain useful for pagination and transaction behavior respectively. Their results are not protocol or recovery proof. The [49M.3 review register](question-quality-audit.json) still tracks unfinished question and grader review.

Fresh reassessment and delayed follow-up are authored for `java:types`, `java:generics`, `db:wal`, `hibernate:entities`, `lld:errors`, `frontend:responsive`, `frontend:http-cache` and `frontend:debugging`. The other 240 standard tracks need a fresh exhaustion variant. HashMap retains its dedicated key work.

**Repair replacements still needed (31)**

`flow.calls@1/repair`, `flow.text@1/repair`, `flow.optional@1/repair`, `flow.collect@1/repair`, `flow.causes@1/repair`, `flow.future@1/repair`, `java.stores@1/repair`, `java.filecommit@1/repair`, `flow.states@1/repair`, `flow.metrics@1/repair`, `flow.reporting@1/repair`, `flow.cycle@1/repair`, `flow.seek@1/repair`, `flow.repair@1/repair`, `flow.negative@1/repair`, `flow.session@1/repair`, `flow.boundaryTrace@1/repair`, `flow.defense@1/repair`, `flow.springRepositories@1/repair`, `flow.springMetrics@1/repair`, `flow.springDeployment@1/repair`, `flow.lldAdapter@1/repair`, `flow.lldRepository@1/repair`, `flow.hldCache@1/repair`, `flow.hldReplication@1/repair`, `flow.hldQueues@1/repair`, `flow.devopsGit@1/repair`, `flow.devopsBuild@1/repair`, `flow.devopsImageSecurity@1/repair`, `flow.devopsIncident@1/repair`, `flow.frontendPerformance@1/repair`.

**Delayed replacements or independent variants still needed (18)**

`flow.containers@1/delayed`, `flow.causes@1/delayed`, `flow.instances@1/delayed`, `flow.states@1/delayed`, `flow.reporting@1/delayed`, `flow.cycle@1/delayed`, `flow.loops@1/delayed`, `flow.peer@1/delayed`, `flow.defense@1/delayed`, `flow.springRepositories@1/delayed`, `flow.lldAdapter@1/delayed`, `flow.hldInvalidation@1/delayed`, `flow.hldOverload@1/delayed`, `flow.devopsBuild@1/delayed`, `flow.frontendFocus@1/delayed`, `flow.frontendUnions@1/delayed`, `flow.frontendRaces@1/delayed`, `flow.frontendSecurity@1/delayed`.

## 49N.2 · Remaining authorship

Version 2 resolves `flow.calls@1/repair`, `flow.text@1/repair` and `flow.instances@1/delayed`. Remove those three from the historical 49N.1 lists above for the current totals. Across the curriculum, 29 repairs and 17 delayed variants still need alignment. Of the 249 objectives, 231 standard paths still need a fresh exhaustion case. HashMap uses its dedicated recovery path.

The [question register](question-quality-audit.json) now records 144 reviewed beginner items and 29 inspected contracts by exact ID under `foundationReview`. It explicitly flags two older fixture gaps, `meter` (long overflow) and `recall` (input preservation). The other 1,976 Hub items and 396 runtime contracts await equivalent review or re-review at their current edition. Contract checks for the remaining Java slice should open with those two fixture gaps, Collections selection, record-key teaching and production Java boundary reasoning.

The previous 23–37 person-day teaching estimate and 7–12 day audit estimate remain rough planning ranges for the broader program. Estimate the next Java slice independently after scoping its exact advanced IDs and runtime requirements.


## 49N.3 · Advanced Java and follow-up

Closed `flow.optional@1/repair`, `flow.collect@1/repair`, `flow.causes@1/repair`, `flow.future@1/repair`, `java.stores@1/repair`, `java.filecommit@1/repair`, `flow.states@1/repair` and `flow.metrics@1/repair`. Closed `flow.containers@1/delayed`, `flow.causes@1/delayed` and `flow.states@1/delayed`. Historical rows above remain the baseline. Current global totals are 21 repair gaps, 14 delayed gaps and 205 standard objectives without a fresh exhaustion case.

The two runtime fixture gaps, `meter` and `recall`, are closed in test edition 2. The ranking track uses separate exercises for repeated ID consolidation and cutoff ties. The [exact-ID register](question-quality-audit.json) records 190 reviewed items and 14 runtime contracts in this batch. Deduplicated across 49N.2 and 49N.3, 333 of 2,177 questions and 36 of 430 runtime contracts have this deeper review. Of the remainder, 433 advanced Java/OOP question IDs are listed under `outstandingAdvancedQuestions`.

**49N.3.2** should finish fresh recovery for `flow.init@1`, `flow.roots@1`, `java.publish@1`, `java.reserve@1`, `flow.cancel@1`, `java.jupiter@1`, `java.doubles@1`, `java.incident@1`, `java.heaplab@1`, `java.capacity@1` and `java.receiptbatch@1`. Cover driver-specific cancellation, safe publication and visibility, runtime diagnosis, practical JVM profiling, deadline admission and complete independent batch recovery. For each, verify scope-specific correctness, changed behavior and delayed eligibility. Add measured concurrency evidence where a single controlled schedule can only illustrate an allowed outcome. Continue review of the remaining Java/OOP questions and graders by ID. HashMap retains its dedicated recovery path.


## 49N.3.2 · Java closure queue

The eleven remaining Java standard objectives now have fresh concept recovery. The `runtimeReview.outstandingAdvancedQuestions` and `runtimeReview.outstandingJavaContracts` arrays list the exact 256 questions and 35 contracts left. Java educational closure still requires reading each listed source and feedback rule, exercising grader alternatives and testing new delayed practical families. Prioritize `receiptbatch` for verifiable concurrent bounds, representative JUnit mutations, `worker` ownership, and diagnostics driven by disposable JVM artifacts. Current local aggregation tests verify concurrent submission, cleanup and borrowed-pool ownership. They do not independently measure the elapsed deadline across both service waits. Add that observation before representing full deadline fidelity as verified.

For SQL, begin with one-table selection, filtering and NULL semantics. Then introduce inner and left joins with controlled duplicate and unmatched rows before moving to grouping and cardinality. Follow with JDBC transaction and resource boundaries and keep Spring wiring in its own lesson sequence.


## SQL and Hibernate follow-through

The SQL and Hibernate exact-ID queues are closed. Q11 now has a measured B-tree and partial-index comparison, real lock contention and deadlock observations, and a physical WAL restore drill. The SQL query contracts still grade relational results or state. JDBC and ORM have signed implementation evidence and distinct delayed work. Keep production cache coherence, direct learner batch instrumentation and elapsed retention open. Start the next review at the receipt HTTP-to-transaction path in the [requirements tracker](learning-requirements.md#49n42-and-49n51--persistence-learning-and-assessment).


## Spring follow-through

All current Spring question and contract IDs have a review record, and all 30 objectives have recovery. The receipt exercises acknowledge only committed work, and selected Kafka contracts require an observed next offset. Continue the global backlog with scoped reviews. Use the remaining backend project acceptance to verify batch instrumentation, live operational boundaries and elapsed independent transfer rather than repeating the Spring inventory.


## 49N.6 · Systems semantic review

The current systems overlay records 267 existing plus 80 new Hub identities, all reviewed. The 23 repo-owned DSA interview, design and decision prompts and eight new worked examples have a separate review list. The global deduplicated Hub review is 1,972 of 2,439, with 467 IDs outstanding. Use the [exact-ID register](question-quality-audit.json) to resume with LLD, HLD and DevOps. The broad Q16 need for observed operational diagnosis remains, particularly for DevOps. Systems now includes protected diagnostic transfer using synthetic evidence and bounded loopback verification.


## 49N.7 · LLD, HLD and DevOps semantic review

Reviewed all 126 LLD, 127 HLD and 111 DevOps IDs outstanding at the start of this batch. The design overlay also records new recovery IDs and existing changed references. The live Hub review is 2,464 of 2,567. Resume using `designReview.outstandingGlobalQuestions`, with frontend (93), project (6) and behavioral (4). [Exact-ID register](question-quality-audit.json)

## 49N.8 + 49N.9 · Final review queue

All 103 queued questions and 45 new Hub IDs received semantic review. The 2,612 live IDs include 113 with only the recorded baseline dimensions. The execution register includes 452 IDs, with the paused Two Sum pilot the only outstanding deep review. The assessment and rubric queues are empty. Use the [acceptance matrix](learning-requirements.md#49n8--49n9--educational-acceptance) and exact-ID register for the remaining human, runtime and UI/UX work.
