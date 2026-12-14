# CareerOS · Batch 20 · Knowledge Engine

14 December 2026. Local verification ledger.

| Checkpoint | Evidence |
| --- | --- |
| A · Architecture | Reviewed existing sources and domain contracts. Use a versioned server catalog and read-only projections over the existing workspace. |
| B · Identity | 244 canonical skills with 507 aliases |
| C · Relationships | 332 reviewed relationships, including 66 across subjects |
| D · Reasoning | Direct observations and one-step suggestions. The 15 behavioral scenarios passed. |
| E · Integrations | Tutor, Revision, Interview Lab and calibration after independent follow-up |
| F · Knowledge Map | Desktop and touch-emulated Chrome discovery, detail, practice, remediation and recovery |
| G · Verification | Regression, production builds, protected artifacts, desktop and mobile Chrome, disposable recovery and performance comparison below |

## Investigation of Batch 19D

The retained local 19D unit.log showed two Java pilot failures (258/260). Submitted transfer choices had incorrectly incremented the independent-check count. The corrected summary separates submission and assistance. ad1.log showed a ten-second timeout locating the exact Subject priority label. The harness now selects by combobox role and accessible name. ad2.log expected a written Java prompt even though the page offered Core Java timed practice. The corrected test verifies that timer and uses a database question for written practice. Both were test assumptions. ad3.log showed a product defect. The mixed plan selected DSA, Java and an interview and left out Theory Studio. The planner now reserves time for each requested area when the budget permits.

The retained all2.log reported 277 passes and the phone2 and desk2 logs recorded A–G. The [19D report](sprint-batch-19d-advanced-study-tutor.md) and workspace test logic support those corrections. Those runs and the repeated 20-series journeys provide confidence in the specific corrected paths. They do not rule out intermittent device or network failures. No environmental cause was demonstrated. The Batch 15 incident concerned Find an activity after reload. Neither the later skipped-objective suppression bug nor the obsolete preview caption establishes its cause. That timeout remains unexplained. Retain controlled slow and failed reads, dropped and replayed writes, navigation, sign-in expiry and real-device follow-up.

## Architecture and daily use

Start with `npm run dev:workspace`. Open the local address printed by Vite, normally [Knowledge Map](http://localhost:5173/#knowledge), and sign in. Study Tutor, Revision and a finished written round also lead into the map. Bookmark a concept URL or use browser Back to recover a filtered list. Stop the launcher with Ctrl+C. Workspace protocol 6 pairs the new card destinations with the API. On a mismatch, refresh, then restart the same command if necessary. Local drafts remain available.

[Batch 18](sprint-batch-18-original-vision-audit.md) identified a gap between useful module-specific histories and a cross-subject explanation. [19A](sprint-batch-19a-visual-learning-pilot.md) already owns first and delayed Java responses. [19B](sprint-batch-19b-dsa-pattern-intelligence.md) and [19C](sprint-batch-19c-dsa-intelligence-completion.md) own the DSA taxonomy, placement review and mixed assessments. 19D owns budget, deadlines, session history and adjustment. Reuse those records and assessors. A second mutable skill record would introduce conflicting timestamps, a second recovery path and a risk of granting credit twice.

The [server catalog](../src/api/knowledge/catalog.ts) builds ID, alias and neighbor indexes once. The [evidence projection](../src/api/knowledge/evidence.ts) groups source observations by canonical skill. [Reasoning](../src/api/knowledge/reason.ts) produces an explanation and an optional next step. [Map projection](../src/api/knowledge/map.ts) and [Tutor](../src/api/tutor/engine.ts) consume the same policy. Private records stay in the existing workspace. No new collection, migration, background processor, model inference, scraping, learner code execution or recurring service. The current graph fits directly in the API. Deterministic queries need neither similarity search nor a separate graph store.

### Identity and coverage

Edition `knowledge@1` preserves all 215 subject and slug IDs, routes, episode references, prompt IDs, occurrence IDs and assessment editions. The 23 DSA IDs use fixed family codes such as `dsa:paths`, independent of placement or display order. Six explanation skills cover project ownership, trade-offs, incidents and behavioral examples. They describe rehearsal, with no claim of implemented project work. There are 244 canonical nodes and 507 distinct lookup aliases after overlap. These include Theory routes, written practice links, family names, 22 Java exercise references and episode links. Every one of the 223 written prompts resolves. The 215 aligned prompts share the objective ID. Two additional design cases link to queues and reservation. The six remaining prompts use the explanation skills.

| Area | Count | Area | Count |
| --- | ---: | --- | ---: |
| Java | 25 | OOP | 15 |
| Spring | 30 | Hibernate | 15 |
| Databases and SQL | 25 | Networking | 20 |
| Operating systems | 20 | DevOps | 20 |
| Low-level design | 20 | High-level design | 25 |
| DSA | 23 | Interview explanations | 6 |

[Episode mapping](../src/api/knowledge/episodes.ts) separates the lesson's subject from the task actually assessed. For example, one Spring lesson can introduce transactions, check request handling and test idempotency in a new case. The latter two tasks contribute to MVC and idempotency respectively. The same distinction applies to index costs, reservations, outbox and deployment. A future rename needs an explicit alias. A changed assessor needs a new edition and a reviewed mapping before old and new evidence can be compared. Unsupported targets fail closed. Reading a concept never rewrites history.

### Reviewed relationships

The [complete CSV](verification/batch-20-relationships.csv) records both IDs and subjects, relationship type, rationale or exercise, provenance, edition and status for **332** links. Regenerate with `node --import tsx docs/verification/batch-20-relationships.mjs`. There are 259 original curriculum prerequisites across 209 objectives with parents and six roots. [Reviewed tasks](../src/api/knowledge/curriculum.ts) pin each parent list and use a joint exercise where several foundations are needed. The 73 additional links include DSA taxonomy, applications, contrasts and interview skills. Across the inventory, 66 links cross subjects. No isolated node. Maximum ten adjacent links.

| Relationship | Count | How to read the direction |
| --- | ---: | --- |
| Helpful prerequisite | 282 | The first concept can use the second as a foundation |
| Required prerequisite | 1 | The table-based knapsack formulation needs a DP state and recurrence |
| Application | 15 | Work through the second idea within the first |
| Contrast | 10 | Change the objective or guarantee and compare consequences |
| Engineering use | 9 | Explain a concrete implementation decision |
| Reinforcement | 7 | Practice a related mechanism separately |
| Related | 5 | Explore a connection without implied dependency |
| Shared pitfall | 3 | Look for a specific failure under different conditions |

Reviewed means checked against this curriculum during implementation. No independent educational endorsement. Zero proposals contribute to navigation or recommendations. The validator rejects missing endpoints, repeated directed pairs, empty rationale or provenance, self-links and cycles across both active prerequisite types. Other relationships can be explored in either direction. Recommendations inspect one step and guard reciprocal contrasts. An edge alone produces no observation, score or compulsory sequence.

| Connection | What to try and where the inference stops |
| --- | --- |
| Java and OOP | Change a mutable constructor argument, then trace which object a record can still reach. An aliasing match leaves a defensive-copy miss intact. |
| Java and OS | Interleave a compound update and mark the critical section. Publication and indivisibility are different guarantees. |
| Java and Spring | Track the exception seen by the interceptor and inspect rollback policy. Java exception knowledge alone cannot decide it. |
| SQL and Hibernate | Count joined rows and compare them with entities materialized by the ORM. A joins check gives no fetch-plan credit. |
| DBMS and transactions | Compare flush with what a second transaction can observe. Trace the Spring boundary separately. JVM visibility cannot establish database isolation. |
| Networks and HLD | Trace a timed-out write with an unknown server outcome. An HTTP response model leaves retry safety open. |
| DSA and LLD | Model overlapping reservations or choose the next scheduled task from a heap. Check the domain invariant separately. |
| DSA and HLD | Explain eviction order or a rate-limit window. Validate scaling and synchronization independently. |
| Concurrency and distribution | Compare a process-local atomic update with partitioned ownership and replication. Check where coordination is required. |
| DevOps and architecture | Tie a release decision to observed reliability and a rollback condition. Health probes alone do not settle safe release. |

For shortest paths, a priority queue supports minimum-distance selection. A separate traversal check tests reachability. A triangle with unequal weights distinguishes minimizing single-source distances from minimizing total construction cost. Both practice paths remain open.

## Evidence and decisions

Each projected observation retains the source record or attempt, track, kind, readable label, timestamp when available and optional mistake category. The Map displays the origin under Source record. Private answers, reflection text, personal notes, code and answer keys are excluded from the projection.

| Stored producer | Interpretation and limit |
| --- | --- |
| Occurrence and activity history | Solved, shaky, revisit and linked activity indicate practice. A nonempty short or long note differing from supplied teaching content indicates exposure only. Unresolved activities keep their original identities. |
| External attempt and Quick Log | Display the learner verdict and confidence as reported. A provider event needs external-judge origin, judge-verdict kind and provider-verified assurance. No live ingestion or verification service. A verdict gives no independent conceptual grade. |
| Optional DSA reflection | Use the learner's last confirmed categories for each attempt. Cleared labels disappear. A report is a learner observation, never an inferred explanation of arbitrary code. |
| Linked blind recognition and transfer | Preserve contextual practice or assistance. For the protected mixed bank, a correct recognition is practice. Unassisted unfamiliar and delayed successes require both result and approach. Hints retain assistance. |
| Java and Theory Studio | Visits and references are exposure. Experiment predictions and written recall are ungraded practice. Native exercise errors can motivate a check. Visual tasks use only the original assessor's fixed comparisons. Hint or choice assistance remains visible. For the four Java pilots both prediction and mechanism must match without assistance. |
| Interview Lab | Written confidence, help, previous disclosure and self-review are separate signals. Unassisted uncertainty can prompt a check. Neither public practice nor case prose receives automatic credit. Native Java fixed errors can support review. Submitted coding interview work remains ungraded practice. |
| Tutor and Revision | Completed steps from the latest 50 sessions and learner-rated reviews document activity. Current due dates and first responses remain with their original modules. A confirmed step cannot manufacture a result. |

[Placement review](verification/batch-19c-placements.csv) still covers 938 occurrences at 721 addresses. Of these, 630 addresses have individual assessments and 91 remain unverified. There are 836 reviewed and 102 unverified placements. The 27 identity warnings are a separate overlapping constraint. Only reviewed primary assignments without warnings contribute family evidence. No title-only matching, attribution to ambiguous records or edits to placement metadata.

### Decision policy

I chose a **90 elapsed day window** for current signals, a product heuristic with no calibrated learning claim. Events without reliable times cannot diagnose a current issue. Future or invalid observations are rejected by the projection. Older history remains visible and schedules use their own clock. A due task leads the summary, followed by a current concern, a fixed success, assistance, prior practice, introduction or insufficient independent evidence. The ledger keeps contradictory observations visible.

A later independent or delayed match on the same assessment track can retire its earlier mismatch. Separate tracks retain separate concerns. A later match on a relevant foundation can redirect the next action to a new case on the original skill while preserving the earlier miss. A single wrong answer cannot prove that a prerequisite is weak. The engine favors an authored diagnostic, then a direct foundation or other reviewed exercise. With no safe alternative it offers local reconstruction. No recursive grading, propagated mastery or numerical probability.

For DSA, two distinct attempts on one occurrence with the same latest confirmed category can justify a connected check for selection, pattern, model, invariant, definition, state or transition. A single or unrelated label stays local. The existing family-specific repair remains available. Reference errors invite an alias trace, visibility and atomicity invite a contrast, database issues a competing-session trace, network reliability a timeout investigation and design uncertainty a changed constraint. The invitation is a hypothesis. The actual concern and its source remain inspectable.

### Tutor, interviews and revision

* [Tutor ranking](../src/api/tutor/engine.ts) adds five-minute checks with the source, relationship, rationale and evidence that would change the action. A fitting concrete DSA prerequisite keeps its occurrence and receives the added explanation. Matching curriculum cards merge. The existing subject, explicit context, deadline, duration and target checks still govern planning. [Activity matching](../src/api/tutor/activity.ts) recognizes a relevant subsequent response while leaving session confirmation to the learner.
* [Written rounds](../src/components/career/Rounds.tsx) link back to the assessed subject. An uncertain Spring answer can lead to an isolation exercise, with the lesson and optional interactive material available. Related lessons support recall, transfer or a contrast where authored. The map cannot promise a new unseen case for every concept. The 223 self-review rubrics remain server-held.
* [Revision](http://localhost:5173/#knowledge?filter=revision) groups existing problem dates, Java lesson reviews, seven-day pilot checks and the optional network diagram return. The mixed round keeps a single availability indicator without disclosing future family order. A source task is listed once per skill, using calendar days for problem dates and instants for timed gates. The map has no competing reminder writer. A review suggestion does not move a scheduled task. Open the source activity to schedule, postpone or complete it where supported.

## Independently specified behavior

The [tests](../tests/knowledge.test.ts) use fixed dates, constructed histories and explicit destinations, provenance and exclusions. The following expectations passed. Fixtures use the native assessors for response construction. These are software checks, with no inference about an actual learner's ability.

| Scenario | Expected recommendation and observed evidence |
| --- | --- |
| 1 · Historical only | Recall Edit Distance at its recorded due date. Shaky records indicate practice. An edited note adds exposure and no diagnosis. |
| 2 · Sparse | Offer the existing opening diagnostic. Isolation has zero assessment evidence, no hint, and the first page has 12 summaries. |
| 3 · Repetition | Two confirmed transition reports on Edit Distance invite a state-definition exercise through backtracking. Splitting them across occurrences removes the repeated inference. |
| 4 · Advanced failure | A protected records miss suggests an alias trace. The prerequisite still has zero observations. |
| 5 · Improvement | A later unassisted alias match changes the suggestion to a records retest. The original miss remains, including after input reversal. |
| 6 · Assisted then missed | Assisted atomicity success followed by a delayed miss invites a visibility contrast. Neither event grants independent success. |
| 7 · Separate subjects | Java success leaves an uncertain Hibernate fetch response open. Compare row counts through joins. SQL remains unassessed. |
| 8 · Delayed success | A later matched records check closes its own reminder and active miss. Both results remain in history with no credit for aliasing. |
| 9 · Contradiction | Interview uncertainty and an independent match coexist. Retest the original explanation without silently clearing the report. |
| 10 · Stale or missing | A 100-day-old miss stays visible with its due check. Missing or future times add no current diagnosis. |
| 11 · Alternatives | Heaps, traversal and a spanning-tree contrast each offer a justified route from shortest paths. No invented weakness. |
| 12 · Cycles | Reject a reverse prerequisite, duplicate or unknown endpoint before selection. Proposed links cannot drive the active graph. |
| 13 · Deadline | With two days left and 20 minutes available, rehearse first and use the remaining five minutes for isolation based on Spring uncertainty. |
| 14 · Short session | Five minutes admits a sourced diagnostic. An actual later transfer links to the session while confirmation stays pending. |
| 15 · Priorities | Explicit DSA context promotes due Edit Distance ahead of a competing Spring priority. Keep the uncertain interview alternative. |

The seven Batch 18 profile types were also reconstructed with sparse supporting data and with 80 extra curriculum occurrences including 62 solves. Historical flag, DP transition repair, low-energy weekday, Java backend goal, return to an overdue graph task, actual JVM transfer miss and imminent rehearsal all retained their respective checks. Each variant repeated with reversed problem order and identical ranked keys. These paired tests use current synthetic fixtures. They do not replay a historical database. The 19D 14-history tests and 88 budget and deadline combinations ran in the same regression suite.

## Browser acceptance and screenshots

[Knowledge browser test](../tests/knowledge-browser.mjs) against the compiled app, Chrome 158.0.8127.109. Fresh local accounts at 1366 × 900 light desktop and 390 × 844 dark touch emulation, reduced motion. Both widths passed A–G twice, including a final run after the seed-note correction. No page errors. Each captured state passed viewport-width and axe checks scoped to the map. The interaction test uses real controls with synthetic choices selected by a test-only oracle.

| Journey | Result | Desktop | Phone-sized |
| --- | --- | --- | --- |
| A | [Browse](http://localhost:5173/#knowledge?subject=oop), open records, inspect aliasing and reach the exact Java chapter | [Browse](images/sprint-batch-20/browse-1366.png) | [Browse](images/sprint-batch-20/browse-390.png) |
| B | Miss the [records case](http://localhost:5173/#knowledge/oop:records), find the Java diagnostic with no prerequisite assessment | [Diagnostic](images/sprint-batch-20/diagnostic-1366.png) | [Diagnostic](images/sprint-batch-20/diagnostic-390.png) |
| C | Match the [alias case](http://localhost:5173/#knowledge/java:reference-copy), see independent evidence and verify that records now suggests retest | [Improved](images/sprint-batch-20/improved-1366.png) | [Improved](images/sprint-batch-20/improved-390.png) |
| D | Between B and C, select five minutes in [Tutor](http://localhost:5173/#tutor) and inspect evidence from the five-minute card | Passed | Passed |
| E | Complete [Spring transactions](http://localhost:5173/#knowledge/spring:transactions) interview with Uncertain selected, follow the debrief to the DBMS isolation lesson | [Interview](images/sprint-batch-20/interview-1366.png) | [Interview](images/sprint-batch-20/interview-390.png) |
| F | Schedule [network recall](http://localhost:5173/#knowledge/net:http) once, navigate via Revision, complete the available task and verify delayed match with zero remaining reminders | [Revision](images/sprint-batch-20/revision-1366.png) | [Revision](images/sprint-batch-20/revision-390.png) |
| G | Interrupt the map read with HTTP 503, reload, retry and confirm missing synthetic history. Preview and apply v5 recovery, refresh and compare records, networking, Spring and the Tutor plan exactly | Passed | Passed |

For F, the browser scheduled the three-day task. The test then recreated the same events four days earlier via the original progress reducer on the disposable server. The normal availability gate and completion UI ran. There was no real three-day observation. For G the test cleared only synthetic theory and career data before the restore. Anonymous map access returned 401.

Additional browser checks passed on the integrated build. Adaptive Tutor exercised both widths, timed and written practice, restart, adjustment, mixed planning and provenance. The authenticated Tutor suite passed pause/resume across contexts, retry and expiry. Planner rejected stale desktop changes and downloaded v5 on mobile. Career recovered drafts and interrupted writes. Problems passed desktop, tablet and mobile and recovered a pending note across Chrome restart. Mixed DSA passed both widths with nine checks and the expanded 69 via UI and HTTP, manual verdict and external-link stub. The legacy launcher recovered through an intentional compile failure, two launches, durable login and historical navigation. These additional suites preceded the final map-only note filter change.

## Regression and release checks

| Check | Result |
| --- | --- |
| `npm test` on disposable MongoDB | **303 passed** in 52.975 s. All 277 baseline tests plus 24 knowledge tests and two API tests. Zero failed, skipped, cancelled or pending. |
| Additional memory-only API run | 52 passed, three Mongo-only cases skipped. All three passed in the full run. |
| `npm run lint`, `npm run typecheck` | Passed with warnings denied and both TypeScript configurations checked. |
| `npm run content:check`, `npm run verify:dsa` | 215 routes, 23 mixed packs and ten linked packs. Nine mixed results checked with C++17, 60 numeric fixtures and 52 boundary and sample checks across ten maintainer reference programs passed. |
| `npm run build:api`, `npm run build`, `npm run theory:build` | API compilation and both production builds passed. |
| [Artifact scanner](verification/batch-13-artifacts.mjs) | 87 workspace and 15 Theory files. 215 public explanations in the workspace. Zero protected rubric values or long sentences from 223 rubrics in either build. Private data for eight Java cases and 69 mixed cases withheld. Deliberately importing protected code failed as intended. |

### Failures and corrections in this batch

* The first baseline run passed 276/277. A new family recommendation displaced the smaller House Robber prerequisite for repeated DP errors. The correction keeps the concrete destination when it fits and attaches the evidence rationale. The original assertion stayed intact. The 66 focused tests and subsequent full runs passed that test.
* Early compilation caught missing session types, optional edge access and the wrong mixed completion field. Lint caught unused browser helpers. These were corrected before production checks. The first timing harness waited for a row in a collapsed problem view. Both recorded comparisons use the same explicit search.
* After the 300-test pass, the new API fixture first tried writing historical-only shaky status. The API correctly returned 400. The test now writes revisit. Historical shaky coverage remains separate. Inspection then found a genuine product error. Supplied short and long notes appeared as learner exposure. A targeted query returned 63 DP observations including the new report and its note. The corrected implementation compares current text with seed content on the server using the existing Notes rule. A fresh seeded DP view now has zero observations.
* The two new API checks passed in isolation, but the combined run passed 301/302 because the edited note could appear beyond the first ten observations. The test now walks bounded pages and requires exactly one matching note signal and one reminder. It also checks private text exclusion, invalid selections, authentication and complete backup equality. The 302-test run and final 303-test run passed. No production timeout or concurrency guard was relaxed.

### Data preservation

All writes, conflicts, synthetic time changes, fault injection and restores ran on in-process test stores or isolated databases on a disposable loopback MongoDB replica. The replica was stopped after verification. The historical 1,288 records across eleven collections are the previous preservation baseline. No new Atlas read, count or mutation, and no edits to independent recovery artifacts. No push or deployment.

The read path uses existing MongoDB documents. No graph state is exported or restored separately. API checks compared every backup record before and after map reads. Restore tests covered sparse legacy shapes, exact IDs, v5 inventories, multiple size boundaries and rollback after late collision. Existing tests retained stale-edit rejection, session exclusivity, cross-device operations, lost responses, versioned bookmarks, notes and protected answers. The recovery comparison uses the same catalog edition and effective due window. Time and future reviewed catalog editions can legitimately change recommendations without changing original history.

## Performance

[Harness](../tests/knowledge-performance.mjs) used compiled local builds, signed-in Chrome on loopback, in-memory seeded storage and independent browser contexts at 1366 and 390 CSS px. Each cell gives first navigation / median of three subsequent document navigations in milliseconds, including session check, mount and waiting for a usable control. DSA includes searching for Koko Eating Bananas. First navigation follows login and can reuse cached assets. This is a local comparison, with no simulated slow network or production database.

| Destination | 19D desktop | Batch 20 desktop | 19D mobile | Batch 20 mobile |
| --- | ---: | ---: | ---: | ---: |
| Home | 828 / 829.7 | 838 / 833.3 | 828 / 826.1 | 835 / 828.8 |
| DSA row | 872 / 831.5 | 881 / 834.2 | 872 / 824.6 | 880 / 835.9 |
| Theory Java types | 815 / 823.0 | 824 / 829.3 | 814 / 819.9 | 817 / 829.6 |
| Tutor | 821 / 827.0 | 834 / 833.5 | 825 / 826.7 | 828 / 822.0 |

API timings below cover fetch through body consumption. The harness discards the first request and uses the upper middle observation of ten warm requests. Bytes are uncompressed response bodies.

| Read | Bytes | Desktop ms before → after | Mobile ms before → after |
| --- | ---: | ---: | ---: |
| Tutor | 7,846 unchanged | 3.3 → 3.1 | 3.0 → 3.0 |
| Backup | 1,037,034 unchanged | 39.3 → 38.4 | 36.8 → 37.3 |
| DB subject | 2,448 | New · 2.1 | New · 2.0 |
| Records detail | 1,979 | New · 2.0 | New · 1.9 |

The largest warm navigation increase was 11.3 ms on mobile DSA. One final workflow measured subject selection to results at 20 ms desktop and 14 ms mobile. Backup preview plus token-authorized apply took 176 ms and 228 ms respectively in the browser harness. No equivalent pre-change restore timing was captured. These small samples show no large local slowdown. They cannot establish production tail latency.

The web entry remained 212.47 kB (68.04 gzip). Workspace grew from 202.10 to 203.10 kB (60.50 to 60.76 gzip). Lazy map JS is 7.53 kB (2.74 gzip) and CSS 2.35 kB (0.97 gzip). Authenticated `GET /api/knowledge` uses private no-store responses, 12 summaries per page or one skill, ten observations and ten reminders per page, up to three reviewed examples and adjacent links only. It cancels superseded browser reads and refreshes on focus or reconnect. The API still examines the workspace evidence projection, original activity aggregation, journal and nonempty note candidates. Only note IDs reach reasoning. The catalog is cached in process. Private histories are recomputed to avoid stale grades. Large histories, remote latency, cold hosting, bundle optimization and production-scale indexing remain final performance work.

## Future evidence contract

Software Engineering Lab and Project Studio remain future producers. This is a design contract only. No project or practical achievement was synthesized.

1. The producer owns immutable activity and attempt IDs, task edition, timestamp, origin, canonical skill ID and catalog edition. Preserve the original local resource link. Store an explicit mapping for each assessed criterion. A resource can teach multiple skills while a check measures one.
2. Distinguish a viewed example, a learner claim, a submitted artifact, assisted practice, a reviewed fixed criterion and a delayed changed case. Include verifier identity, rule edition, result, confidence if supplied, hint or reference exposure and rehearsal history. An arbitrary client assertion cannot issue a trusted check.
3. Keep project content, private repositories, secrets, debugging logs, source code, interview prose and reviewer notes with their owner. Expose only the minimum outcome, evidence ID and authorized link. A project task can supply practice, an architecture decision can prompt a design contrast, and a recorded test can support its exact criterion. A failed test alone cannot diagnose a misconception. Require explicit confirmation or a specific independent check. A technical explanation remains interview practice unless independently assessed.
4. Require operation IDs, expected revisions, idempotent replay and stale-write rejection. Validate references and disclosure history on import. Version backup support before accepting new stored shapes. Test exact restoration, retired editions, changed criteria, moved or deleted private resources, conflicting claims and reversal of errors. Unknown mappings remain uncredited.
5. Authored branches and reviewed fixtures work locally. Optional free-form critique would need a separate evaluation, explicit consent for processing, cost controls, data minimization, an alternative path and review of incorrect feedback. A generated opinion cannot grant a fixed assessment result.

## Owner acceptance and remaining gates

- [ ] Start the usual workspace and compare a known historical problem, its notes and due date with the [map](http://localhost:5173/#knowledge). Check that supplied explanations do not count as your work.
- [ ] Open [shortest paths](http://localhost:5173/#knowledge/dsa:paths). Decide whether the heap, traversal and construction examples help you choose a useful next exercise.
- [ ] Inspect a genuine [review signal](http://localhost:5173/#knowledge?filter=review). Confirm the source and whether the explanation distinguishes a missed check from an untested foundation.
- [ ] Try the five-minute Tutor flow and one interview review. Judge the actual time, relevance and return to the lesson. Compare with a normal workday and weekend.
- [ ] Use an existing delayed return when genuinely due. Inspect the new observation, the original result and the remaining schedule. No need to overwrite a real first answer for a demo.
- [ ] Review mobile readability, keyboard focus, zoom and screen-reader announcements on real equipment. Give separate feedback on the four Batch 19A pilot lessons before any wider visual expansion.

The [permanent matrix](careeros-original-requirements-matrix.md) retains 59 IDs and classifications. Counts remain 29 partial, 17 functionally verified, five externally blocked, three verified against product acceptance criteria, three unimplemented, one excluded and one implemented but unverified. TUT-01 and OPS-06 retain functional verification. TUT-02 remains partial pending independent review, owner usefulness and real practical evidence. TUT-03, EDU-01, INT-02, PLAN-02 and HOME-05 retain their open gates. The [roadmap](careeros-remaining-completion-roadmap.md) updates 24A and preserves prior acceptance criteria.

The four pilot lessons still await personal acceptance. The other 211 objectives have no new premium lesson. Identity warnings, external verification permissions, finite protected cases, ungraded prose, coarse Java lesson mapping, the 90-day heuristic and the unresolved Batch 15 incident remain limitations. There is no claim of improved retention, job readiness or completion of CareerOS.

### Focused next brief · 25A

Use the original INT-01/02/04/05 and TUT-02 gate. Build one versioned interview branch each for Java/Spring, SQL, CS fundamentals, DSA, LLD/HLD, project and behavior. Use an explicit decision, missed fixed criterion or learner-declared uncertainty to choose a changed constraint. Accept defensible alternatives and link the debrief to one reviewed practice target. Preserve old sessions, private references and ungraded open prose. Verify first response, guided and independent paths, disclosure, hints, retake, draft resume, late expiry, conflicts, restoration and 223-rubric bundle and search protection. Ask the owner to judge specificity on an English rehearsal before expanding.

For independent release verification, use a clean disposable replica, repeat the paired profiles and A–G at both widths, inspect the CSV for direction and technical rationale, compare original records before and after every read and restore, and check emitted assets. Keep educational acceptance separate from regression success.

