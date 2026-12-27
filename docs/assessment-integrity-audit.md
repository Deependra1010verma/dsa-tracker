# Assessment integrity audit · 49M.3

26 December 2026 · [Per-objective assessment paths](practice-depth-matrix.json) · [Question and contract register](question-quality-audit.json)

## From attempt to recommendation

1. The transfer route projects a prompt for the current stage. A revision-checked write accepts a first prediction, mechanism, confidence, explanation and reported help. A second write cannot replace the first response. An optional reflection does not change its grade. [Transfer writes and reads](../src/api/theory/progress.ts)
2. The server matches the prediction and mechanism to the stage key. The free-text explanation is retained for review. The matching predicate uses the two choices. A brief or poor explanation can accompany a match. [Grade projection](../src/api/theory/javaFeedback.ts#L186)
3. An unaided initial match, an eligible repair match or a delayed match satisfies the standard conceptual checkpoint. HashMap also requires six recorded practice families. Those practice steps require an attempt. Correctness is tracked separately. The retained flag can come from the two matches even when those six attempts are missing. [Completion predicates](../src/api/learning/progress.ts#L49)
4. Course displays topic completion and distinguishes independent and delayed matches. The planner removes a topic needing repair from its set of completed prerequisites and recommends a fresh case when available. At exhaustion it offers a trace for practice. Hub uses the same topic projection for completion and has separate question-level history. [Course](../src/theory/Course.tsx#L76) · [Adaptive planner](../src/api/career/adaptive.ts#L184) · [Hub evidence](../src/api/learning/practiceEvidence.ts)
5. Runner passes are bound to owner, source and edition. Runtime fixtures distinguish samples, protected submissions, assistance and changed versions. Written SQL, design and platform reports use self-review where applicable. A connected app pass and the effectiveness of its learner-authored assertions are separate observations. [Signed execution records](../src/api/execution/records.ts) · [PostgreSQL records](../src/api/postgres/records.ts) · [Connected assessment](../src/api/browser/assessment.ts)

## Synthetic checks on each edition

I called the real transfer write and progress functions in memory with disposable IDs and a synthetic clock. Each check starts from an empty record. The test uses a generic explanation and derives the correct pair through the live grading function. Counts describe the rule's behavior.

| Submitted evidence | Result |
|---|---:|
| Unaided initial match only | 248 complete |
| Assisted initial with matching choices | 0 complete |
| Initial miss followed by a standard repair match | 248 complete |
| Delayed attempt one millisecond before eligibility | 249 rejected |
| Different second first-response for the initial stage | 249 rejected |
| Initial and delayed choice match only | 249 show retention evidence |
| Initial match followed by delayed miss | 248 retain the completion flag |
| Initial, repair and due delayed miss | 248 standard paths with no further fresh or due check |

The last row describes the standard transfer path. Other guidance may still be available. The seven-day timing gate and immutable first response behaved as designed. The concern is educational validity and what a label encourages the learner to infer from those records. Observed learner retention and applicant performance still require a human trial. Reproduce the write and projection counts with `node --import tsx docs/question-audit-inventory.mts --check --check-projections`.

## Alignment findings

- `flow.generated@1/repair` describes identical tenancy and then uses different tenants. Make the sequence equal and the tenants explicitly distinct. It still assesses composite-key equality and needs a different repair to verify the initial question on generated IDs and rollback. [Repair bank](../src/api/theory/repairFeedback.ts)
- `flow.copies@1/repair` and `flow.bounds@1/repair` test numeric narrowing and erased signatures following failures in aliasing and variance. `flow.frontendDebugging@1/repair` tests method receiver binding after a durable-state diagnosis. Move these to relevant families. [Repair bank](../src/api/theory/repairFeedback.ts)
- `flow.frontendHttpCache@1` moves from HTTP error status to client query-key scope, then HTTP validation. Link these under related topics and grade HTTP caching at each needed stage. `ui-http-cache` exercises cursor loading with separate constraints. [Flow checks](../src/api/theory/flowFeedback.ts) · [Browser tasks](../src/api/browser/tasks.ts)
- `flow.cycle@1`, `flow.frontendFocus@1` and `flow.frontendRaces@1` include delayed cases close to their repairs. If the repair explanation has already been seen, vary the decision or add evidence selection. `flow.fanout@1` is a better model. It shifts from lazy collection count to shared entity identity and padded result rows. [Flow checks](../src/api/theory/flowFeedback.ts)
- All 746 protected multi-choice prompts have unique choices within each of their two lists. Choice-list uniqueness checks format. The reviewed distractors often include a plausible misconception alongside a distractor eliminated without tracing the input. For example the timing options in `flow.snapshotRead@1/repair` can be strengthened with an earlier read and a split observer. [Flow and repair banks](../src/api/theory)
- Regular study and timed interviews reuse 34 items through canonical aliases. Separately, 17 architecture rounds reuse the opening written prompt with distinct IDs. Infer help and exposure at the shared prompt boundary. Grade the new constraint at its own boundary. [Question index](../src/api/learning/questions.ts) · [Architecture cases](../src/api/career/architectureCases.ts)

The matrix records 39 follow-up alignment candidates. Some are deliberately adjacent skills. A suitable exercise can remain in guided practice while another resolves the exact failed criterion.

## Prospective evidence design

| Objective type | Smallest meaningful evidence |
|---|---|
| Conceptual or diagnostic | Show one fresh prediction with mechanism and evidence, or correctly classify a new trace. Use short reasoning or mutually plausible alternatives. |
| Implementation | Grade stated observable behavior, boundary and failed-state checks on independent source. Record sample, signed submission, assisted variant and unaided variant separately. |
| Debugging | Require symptom, causal observation, correction and a regression that fails before the correction. Requiring implementation depends on the topic. |
| Systems or design | Commit to constraints, units, invariant and failure response. Change a rule after the first design and review coherent alternatives with an explicit rubric. |
| Product and communication | Verify behavior and artifacts where possible. Obtain a separate human judgment on discovery, incident explanation and handover. |
| Retention | Recheck the same assessed skill after the interval with a meaningful change. Use the most recent aligned evidence to show current concern alongside earned historical milestones. |

Preserve signed proofs, edition IDs, exact prompts, timestamps, assistance and scheduling history. Introduce skill mappings prospectively. Project historical entries at their recorded level of evidence, including historical complete and test scope. A cross-skill repair can retain practice credit while the original skill remains due for an aligned reassessment. Avoid new locks on archival learning. Preserve URL and bookmark aliases. Record explicit exhaustion and schedule a versioned reassessment with the original skills preserved. Regression coverage should exercise legacy restore, wrong adjacent repair, fresh aligned success, stale resume, reviewed aliases, day-seven eligibility and a later miss after a prior pass.

## 49N.1 · Implementation

| Evidence | Interpretation |
|---|---|
| One unaided aligned match | Concept matched and prerequisite progression available. Zero of 249 objectives become complete from that single match. |
| Two aligned first matches | Concept checks complete when required guided steps are recorded and aligned evidence remains current. HashMap keeps its six guided steps. |
| Eligible later match | Retention evidence is scoped to the demonstrated concept. A newer aligned miss or assisted response creates a reassessment need. An older pass remains in history. |
| Signed execution | Linked implementation receipts or guided repair passes remain separate. A transaction write in the WAL exercise does not verify recovery reasoning. |
| Exhaustion | Relevant trace and prerequisites are available. Eight prioritized skills have a fresh case after a one-day pause following both standard attempts, and a distinct follow-up seven days after that fresh response. Other exhausted paths show insufficient evidence and guided practice. |

Question revisions use a server-checked case version and a separate draft key. Legacy submissions keep their original wording, key, timestamp and help flags. Flagged adjacent cases remain accessible as related practice. The original skill stays open when the old response assessed another skill. v5 backup import/export validates the new assessment marker, stage order, version and timing. The old v5 format remains readable.

The server projection feeds Learn, Today, Planner, Tutor and Practice. Knowledge uses the same skill-alignment rule to label events and keep adjacent practice out of independent evidence. Legacy unreviewed editions retain their specified topic association pending the per-ID semantic review. The separate evidence categories are reported at their supported scope. They do not form a single all-purpose mastery score.

[Desktop reassessment link](images/batch-49n1/recovery-1366.png) · [Mobile reassessment link](images/batch-49n1/recovery-390.png)

Verification passed for 911 regressions on a disposable Mongo replica, all 249 course routes, the desktop and phone HashMap journeys and the new authenticated recovery journey at both widths. The recovery journey preserved its exact stage on reload and rejected early retention. The content validator, lint, typecheck, and production application and theory builds passed. Seven-day behavior was tested with synthetic dates.


## 49N.2 · Beginner alignment

All ten beginner objectives have scoped recovery. The nine added case banks cover block scope, method invocation, argument aliasing, nullable unboxing, String value semantics, builder snapshots, instance state, construction invariants and encapsulation. Initial and repair variants use plain expressions and objects taught in context. Follow-ups vary the operation or evidence needed. The existing value and reference-copy bank keeps its 49N.1 edition.

Targeted tests exercised all seventeen revised skills, exhaustion, the one-day fresh gate, the seven-day retention gate, assisted submissions, immutable history, conceptual completion without execution and old backup decoding. A fresh prediction and mechanism in one case count as one observation. Runtime receipts record behavior independently. The global backlog remains 29 repair and 17 delayed alignment gaps. [Exact remaining IDs](question-remediation-backlog.md#49n2--remaining-authorship)


## 49N.3 · Advanced Java alignment

Added 26 protected assessment banks with repair, exhaustion, delayed transfer and retention cases. Three initial cases gained a new edition to assess file publication, behavior-preserving refactoring and executor ownership directly. Earlier attempts still expose the recorded prompt and outcome. A legacy result on an adjacent skill remains historical evidence. The common checks exercised one-match progression, assisted attempts, delayed eligibility, and exhaustion recovery across all 43 revised objectives.

The rank-transfer path has independent source and checks. A signed changed pass links to the verified original. The delayed case requires a linked independent change and enforces seven days from that response. A delayed result gains retention evidence only when the signed attempt is unaided, linked to that change and timely. Coding and conceptual evidence remain distinct.

The corrected meter and recall submissions use runtime grading edition 2. Both editions round-trip through notebook validation and retain independently verifiable signatures. Changing a saved attempt's edition invalidates its signature. The previously skipped Mongo restore passed at all three synthetic sizes and rolled back a late collision in the disposable replica set.


## 49N.3.2 · Java runtime recovery

Added four independently keyed stages to each of eleven remaining standard Java objectives. Repairs, exhaustion cases, delayed transfer and retention are versioned prospectively. Legacy first attempts retain their prompt and key. The standard recovery suite now exercises 54 objectives, including one-match progression, assisted restrictions, exhaustion, the fresh wait and the seven-day retention gate. HashMap keeps its existing independent key work. There are no remaining Java/OOP objectives without a dedicated or standard fresh concept path. Global alignment gaps remain at 21 repairs and 14 delayed cases.

The new practical exercises support distinct production decisions, including atomic reservations, bounded task admission, cleanup and sharing immutable versioned updates. Optional changed constraints are self-tested. A signed seven-day practical track for JVM, concurrency and production Java remains open. The preset schedules were reproducible in Java 21. They establish observed behaviors for those schedules and do not establish exhaustive thread-safety or author competence.


## 49N.3.3 · Signed practical transfer

Added independent tracks for atomic multi-item inventory and owned input processing. The inventory change reserves a pair of quantities with a single business invariant. The delayed exercise transfers between bins while preserving totals and preventing overflow. Import transfer validates numeric batches while preserving reader failures. The delayed exercise separately verifies physical line attribution and close failure. Both tracks use the existing receipt rules and a seven-day gate measured from the earliest linked unaided transfer. Fixtures cover wrong actor, assistance, wrong parent, early entry and the exact cutoff.

Java/OOP has no remaining concept repair or delayed alignment gaps in the tracked graph. The global backlog is 194 standard paths without a fresh exhaustion case, 21 repair alignments and 14 delayed alignments. JVM incident and heap reasoning retain their diagnostic and conceptual workflow. Observed platform acceptance does not establish learner performance, benchmark guarantees, or elapsed recall.


## 49N.4 · SQL recovery and JDBC evidence

The versioned protected cases apply to candidate keys, constraints, NULL filtering, join cardinality, grouped counts, existence, query scope, lock cycles, index lookup and observed plan work. Seven-day gates and synthetic first-response tests use the existing progress rules. Legacy differently attributed existence checks remain readable and do not clear the current recovery requirement. The SQL review register keeps historical material snapshots and the new edition fingerprints. [Review register](question-quality-audit.json)

SQL grading now distinguishes duplicate equal-valued orders, rejects invalid pre-cohort churn and accepts only JSON strings as logged error messages. Edition two is signed with the receipt. Original receipts keep their prior format and evidence. JDBC checks committed state and returned values from five isolated cases. It does not award evidence for a resource pattern just because the shape of the submitted source resembles the example.

Active global backlog is 184 standard topics without fresh recovery, 18 repair alignments, and 11 delayed alignments. SQL has 14 of the fresh gaps and none of the tracked repair or delayed mismatches after applying the current editions. Existing near-repeat ranking and recovery cases still need stronger variation. The four signed SQL paths test simulated eligibility. They do not count as elapsed retention by a learner.


## 49N.4.2 and 49N.5.1 · Persistence assessment

All SQL and Hibernate objectives now have fresh recovery. Current SQL and Hibernate repairs and delayed knowledge checks align to their original skill. The combined batch versions 29 protected families while retaining historical prompts and grades. It adds 58 fresh recovery and retention identities plus two JDBC implementation identities. The existing Hibernate import and reconciliation tracks and the new JDBC batch track preserve signed seven-day eligibility. A browser regression caught a missing mapping for the new delayed exercise. The route now derives its delayed mapping from the shared persistence chain and validates the linked signed baseline.

The updated JDBC judge checks an independent committed snapshot, active leases when the learner returns and checkout with reset auto-commit. It compares new generated dispatches by business columns so rolled-back sequence values do not defeat a correct retry. Existing dispatch IDs still count. The Hibernate rollback grader requires observed reads, update and rollback plus unchanged committed data. The orphan-removal fixture adds a different target parent with a different first dispatch ID. These are bounded observations of implementation behavior. Simulated dates do not measure learner retention.


## 49N.5.2 · Spring recovery and runtime evidence

Thirty Spring concepts have versioned repair, delayed, fresh reassessment and retention cases. The current repository, metrics and deployment repairs assess the original property-path, series and shutdown skills. The aligned repository recall uses the mapped property rather than the physical column. The receipt track links signed adjustment evidence to the original debit and requires an unaided pass before the seven-day correction. Existing assisted results and historical grades keep their original meaning. [Spring review IDs](question-quality-audit.json)

The transaction grader requires an observed write before the synthetic rollback and verifies unchanged committed state with a separate database reader. The Kafka consumer grader reads the committed next offset without joining or advancing the group. The broker observation does not establish ordering across partitions, production failover or exactly-once delivery to external systems. Global standard backlog after this batch is 126 fresh paths, 14 repair alignments and nine delayed alignments.


## 49N.6 · Systems recovery

All 40 OS and networking objectives have separate protected repair, reassessment, delayed and retention cases. Current repairs close `flow.repair@1`, `flow.negative@1`, `flow.session@1` and `flow.boundaryTrace@1`. The TLS identity skill now has aligned delayed evidence for `flow.peer@1`. Review also found that the historical initial event replay case accepted a snapshot when every transition was required, and that its old delayed question switched to transport selection. Version 2 checks durable replay or explicit gap reporting and keeps the historical answers readable. The legacy event questions do not grant current skill credit.

Fresh probes use previously unseen values or synthetic evidence. Examples include OS and pool timings, address arithmetic, a resource allocation order, a resolver cache snapshot, an upstream refusal and a receipt committed after a gateway timeout. Assisted attempts and version-1 misalignments cannot clear a miss. Synthetic clock checks exercise the independent next-day recovery and seven-day retention gates. Observed learner retention remains open. Global standard backlog is 86 fresh recovery paths, 10 repair alignments and eight delayed alignments. [Current review IDs](question-quality-audit.json)

The build check caught a shared policy import that put protected recovery banks in client assets. Public skill metadata now lives apart from the server-only systems, Spring and persistence cases. The browser regression checks both production bundles for all 397 protected prompts and their feedback across the three banks.


## 49N.7 · Design and delivery recovery

All 65 LLD, HLD and DevOps objectives have a fresh reassessment and distinct delayed or retention cases. The added 64 families close the remaining scoped gaps. The earlier uncertain-outcome family keeps its existing protection. Versioned repair and recall align with the assessed skill, including adapter and repository contracts, cache invalidation, replication, queue delivery, overload and build provenance. Existing credited first responses stay historical. Known adjacent prompts keep their original evidence scope.

Recorded conceptual results, signed implementation evidence, design self-review and incident diagnosis remain separate. The fixtures verify next-day recovery and seven-day retention eligibility with simulated times. The two built client surfaces passed a scan for 753 protected strings covering questions, explanations, future requirements, Java grading and reference material. [Design review and runtime register](question-quality-audit.json)

The global remaining standard assessment backlog is 22 fresh paths, one repair and four delayed alignments. Frontend has 21 fresh paths, the performance repair and delayed focus, unions, races and security. The remaining standard Java path is `flow.keys@1`; it is separate from the dedicated HashMap pilot.

## 49N.8 + 49N.9 · Assessment closure

All 249 objectives have an authored current recovery path. The live queues contain zero missing fresh recovery paths, zero repair misalignments and zero delayed misalignments. The final 22 families use distinct protected scenarios. Existing first responses remain bound to their saved editions, and the earlier HashMap lab remains available. A conceptual HashMap pass still requires the existing six practice attempts for topic completion. The new checks use synthetic time to verify seven-day eligibility and restore saved evidence. Learner retention requires an elapsed independent attempt.

The two optimized browser builds were checked for the 176 new prompt and feedback strings and the ten restored rubric strings. Existing FDE signed execution, written handover and learner communication remain separate evidence. [Exact questions, dimensions and contracts](question-quality-audit.json)
