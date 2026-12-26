# CareerOS learning requirements

[Brief](careeros-learning-brief.md) · [49A findings and gates](sprint-batch-49a-learning-audit.md) · [Baseline inventory](batch-49a-coverage.json)

Keep IDs when work moves. Pending means open, Implemented means code exists, Tested means automated coverage ran, and Verified means the named acceptance check passed. Technical verification uses synthetic workspaces. Learning outcomes require a separate owner walkthrough.

| ID | Batch | Status | Acceptance criteria | Evidence or next verification |
| --- | --- | --- | --- | --- |
| A01 | 49A | Verified | Inventory, career priorities, compatibility risks and pilot gates captured | Linked audit and inventory |
| B01 | 49B | Verified | One typed subject, module, topic and step order covers all published IDs, with entries, exits, prerequisites and previous/next | [Generator](../scripts/learning-sequence.ts), [contracts](../tests/learning-journey.test.ts), 11 subjects, 29 modules, 239 topics |
| B02 | 49B | Verified | Reject missing, duplicate, cyclic, unreachable and late references. Offer missing foundations on five paths | Manifest check, negative graph fixtures and five path checks |
| B03 | 49B | Verified | Retain old topic routes. List available modes and classify engineering links without transferring credit | [Route sweep](../tests/theory-devops-browser.mjs), 239 routes, 29 Watch/Explore pairs, 235 trace links |
| B04 | 49B | Verified | Canonical variant and source mappings, capability metadata, protected bodies withheld, validated company fields and optional coding contract | [Index](../src/api/learning/questions.ts), 1,115 lookups, 1,081 identities, 34 exact reuses, protected build guard, synthetic attribution tests |
| B05 | 49B | Verified | Distinguish local opens and activity, practice, independent assessment, revision and delayed evidence. Replay and assistance confer no independent success | [Projection](../src/api/learning/progress.ts), immutable attempt, assisted, mismatch, wrong skill, legacy review and day-seven tests |
| B06 | 49B | Verified | Continue the current mode, chapter or exercise and seed with scoped drafts. Keep optional references separate | [Desktop and phone journey](../tests/learning-journey-browser.mjs), Home, Curriculum, reload, detour and two isolated device contexts |
| B07 | 49B | Verified | Resolve HashMap prerequisites, three stages, seven exercises, four capstone bindings, case pair, advanced application and next topic | [Journey](../src/api/learning/journey.ts), canonical IDs and browser tests below |
| B08 | 49B | Verified | Keep DSA, saved attempts, loading boundaries, backup and recovery behavior without migrations | Existing workspace loading, Java equality, problem browser and disposable replica regressions |
| C01 | 49C | Verified | Give Learn one start or resume action, reason and estimate. Reach a topic in ≤2 choices and visual or practice in one action each. Keep Studio, Finder and graph available | [Start, search, detour, resume and completion walkthroughs](#49c-verification) |
| C02 | 49C | Verified | Clear step and optional detail, sources, notes, accessible navigation and wrapped answer choices | [Keyboard, touch, accessibility, radio sizing and screenshots](#49c-verification) |
| D01 | 49D | Verified | Sync confirmed position and return context across sessions. Preserve filters on Back, local drafts, notes, bookmarks, question and attempt pointers | [Browser handoffs, nested returns and edition checks](#49d-verification) |
| D02 | 49D | Verified | Preserve records on stale update, retry and offline recovery | [v1–v5 fixtures, replica rollback, lost receipts, conflicts and offline recovery](#49d-verification) |
| E01 | 49E | Verified | Reported Java build, changed business rule, exact reuse and unaided repair after a missed check | [Java 21 fixtures, saved histories, delayed transfer and device checks](#49e-verification) |
| E02 | 49E | Pending | Uncoached owner walkthrough and real seven-day return | Find the start, predict a collision, repair the key, retrieve yesterday’s work and explain the next action. Record detours and delayed results |
| F01 | 49F | Verified | Centralized searchable practice and revision bank over Java, transfers, Career, interviews and labs. Keep DSA queue accessible | [Search, prior answers in three actions, filters, schedules, mistakes, bookmarks and distinct attempts](#49f-verification) |
| F02 | 49F | Verified | Label synthetic items, repeats, changed inputs and verified company sources. Keep private reports private | [Source and disclosure checks](#49f-verification). No verified employer rows in this bank |
| G01 | 49G | Verified | Align Core Java, OOP and Collections and simplify duplicate navigation while preserving legacy scope | [40 objectives, 22 lessons, 22 attribution differences and legacy replay](#49g-verification). [Material and repair checks](#49g2-verification) |
| G02 | 49G.3 | Verified | Extend NIO, testing, debugging, arrays and virtual threads | [Nine objectives, receipt capstone and bounded investigation fixtures](#49g3-verification) |
| H01 | 49H | Verified | Guided backend path and exit materials. Learner execution remains open in 49K–L | 71 objectives including the added pool lesson, joins, N+1, ownership, validation, rollback, retry and query budget |
| H01a | 49H.1 | Verified | SQL and DBMS material across 25 existing objectives | [Coverage, PostgreSQL fixtures and device evidence](#49h1-verification) |
| H01b | 49H.2 | Verified | Hibernate and JPA learning across 16 objectives | [Coverage, ORM fixtures and device evidence](#49h2-verification) |
| H01c | 49H.3 | Verified | Reconcile all 30 Spring objectives and connect HTTP, validation, service transactions, persistence and response | [Receipt service, checks and device evidence](#49h3-verification) |
| H01d | 49H.4 | Verified | Advanced Spring lessons and bounded reference tests across all 30 objectives | [Evidence and limitations](#49h4-verification) |
| H01e | 49H.5 | Verified | Receipt roadmap, transfer challenge, incidents and project defense | [Backend closure matrix](#49h5-backend-closure) |
| I01 | 49I | Verified materials | OS, networks, LLD, HLD, operations and frontend learning paths | 129 objectives across six subjects. Learner execution and independent verification remain open. |
| I01a | 49I.1 | Verified | OS and network materials, simulations, protected checks and receipt investigation | [Coverage and limits](#49i1-systems-verification) |
| I01b | 49I.2 | Verified materials | LLD curriculum, Java traces, machine coding, independent checks and review | [Coverage and limits](#49i2-lld-verification) |
| I01c | 49I.3 | Verified materials | HLD workspaces, capacity, failure models, system design interviews and receipt evolution | [Coverage and limits](#49i3-hld-verification) |
| I01d | 49I.4 | Verified materials | DevOps and cloud labs, delivery simulations, receipt packaging and HLD settings | [Coverage and limits](#49i4-delivery-verification) |
| I01e | 49I.5 / 49L.3.2 | Materials and local browser execution | Browser, JS, TypeScript, React and full-stack receipt client | [Materials](#49i5-frontend-verification) · [Execution and limits](frontend-execution.md) |
| J01 | 49J | Verified core | Shared daily recommendations, roadmap, time limits, study support and review | [Decision rules and verification](#49j-adaptive-planning) |
| J02 | 49J.2 | Implemented · verification limits below | Finish cross-surface scheduling, recovery, contextual teaching and skill evidence | [Closure matrix](#49j2-closure-matrix) |
| K01 | 49K | 49K.3 Java/OOP and LLD verified locally · DSA expansion postponed by owner | Mandatory in-platform executable coding practice with isolated Java execution and test cases. Distinguish verified and reported results | Compile and run learner code, show test failures and rerun corrected code. Verify timeout, memory/process/output bounds, clean reset, no private files or network. Manual fallback earns no execution credit |
| L01 | 49L | SQL, Hibernate and Spring verified locally through 49L.2.4 · distributed guarantees pending | Mandatory hands-on SQL and Spring Boot/Hibernate environments using disposable data | Run learner SQL and application code in-platform. Verify query results, API behavior, two identical resets, faulty joins, N+1, partial commits and duplicate retries. Offline alternatives remain available |
| M01 | 49M | 49M.1.3 support assessment and recovery · human acceptance open | Integrated FDE-oriented engineering practice in a customer-facing project from discovery to demo and handover. Assess engineering and communication separately | Clarifications, permissions, metric, API, schema, cost, assisted patch review, unaided baseline, changed requirement, incident update, mitigation and rollback |
| M02 | 49C–M | Pending | Preserve Batch 48 budgets, DSA presentation, old links, private projections, backups and recovery at every release gate | Matched 48F profiles, ≤4 Today reads, phone DSA p95 ≤1 s, zero hidden polling and retention check. Owner acceptance and deployment authorization separate |

## Required scope for 49E–49M

All deliverables below are mandatory. This supersedes the optional execution wording in earlier estimates. Offline and learner-reported alternatives cannot satisfy execution checks.

- **49E–I** require a centralized searchable practice and revision bank with topic-linked theory, coding and interview variations, plus real-world debugging and engineering scenarios. Add coverage checks for each topic and variation, links back to the exact attempt and lesson, and a failing case reproduced before its repair. A repeated prompt or seed change alone does not count as a new constraint.
- **49F and 49J** require adaptive revision and independent mastery verification. Test rescheduling after a miss, assistance, success and delayed unaided transfer. Require an unseen changed case and preserve the earlier evidence.
- **49K–L** require in-platform execution, isolated Java with test cases, practical SQL and Spring Boot environments. Verify isolation across runs and separate runner failures from learner failures.
- **49M** requires integrated FDE practice linking discovery, constraints, implementation, production diagnosis and customer handover. Validate the delivered fix against customer acceptance criteria and demonstrate rollback.

## HashMap contract

Open **Learn → Core Java → Collections → HashMap lookup and collisions** or search Learn for **HashMap**, **hash keys** or **equality**. The lesson starts at `#learn/topic/java:equality/overview`. **All steps and related practice** lists requirements and extensions. The original Theory curriculum and Study steps remain under Study tools. The ordered foundations are `java:types` → `java:generics` → `java:collections`. Object contracts are an optional reference. Comparator contracts follow HashMap.

- `java:equality` links to the three `java-equality@1` stages, the key experiment, Watch, Explore and the five-chapter trace. The first six exercises each require one saved attempt at any supported seed. The rubric is optional. Practice includes wrong and ungraded responses.
- The Collections bank keeps four bindings. `q1ebfsaj` and `qv5o2hx` reuse hash-contract seed 0 and collision-invoices seed 2. `qd7knvu` and `q64h6rv` remain separate. The bank owns selection and disclosure. Career practice and interview rehearsal remain optional.
- Completion requires the listed practice and both choices correct on the first unaided response to an original `flow.keys@1` check or a reserved changed case after a miss or assistance. Retention requires matching the original pair or the repair and its own changed follow-up, at least seven days apart. This measures those checks only. A missed or assisted answer remains recorded. Repetition, visits, reveals and learner reports cannot satisfy the check.
- `delivery` connects deduplication to durable redelivery after transactions and queues. It assesses `hld:outbox` then `hld:streaming`. The 235 lab labels use the initial assessed skill. There are 20 direct, 91 related and 124 cross-topic links. Existing lab scoring still selects the actual stage skill.

## 49B verification record

- `npm test` passed 813 tests with no skips on a fresh loopback replica. Eight [journey tests](../tests/learning-journey.test.ts) cover ordering, identity, local state, legacy attempts and evidence rules. The clock jumps in the day-seven fixtures are synthetic.
- `npm run content:check`, `npm run typecheck`, `npm run lint`, `npm run build` and `npm run theory:build` passed. The lazy TopicGuide chunk measured 10.49 kB gzip in this build.
- [HashMap browser tests](../tests/learning-journey-browser.mjs) ran against both memory and a disposable replica. The in-memory run also checked delayed draft recovery and accessibility of the expanded guide. [Theory](../tests/theory-workspace-browser.mjs), [Java pilots](../tests/java-pilot-browser.mjs), equality, core foundations, [workspace loading](../tests/workspace-loading-browser.mjs), context navigation and [DSA](../tests/problems-browser.mjs) passed. Full matched 48F profiling and owner acceptance remain open.

## 49C verification

- [Course browser checks](../tests/course-browser.mjs) covered fresh and returning learners, Learn and Finder search, Back, prerequisites, syllabus previews, Notes, chapter and seeded draft recovery, seven exercises, interview rehearsal, protected assessment, revision, simulated day seven and Comparator contracts on desktop and phone. The route sweep rendered 239 topics in 11 subjects. The original Theory suite also checked all 239 objectives and 3,114 internal links. [Contract tests](../tests/course.test.ts) check step bindings and progress recommendations.
- Tested keyboard, touch and reflow at 320, 390, 820 and 1366 px plus 200% Chrome emulation. Checked wrapped choices, drawer focus and Escape, axe on the four desktop and phone screens, dark theme after Finder and reload, all three written stages, and inactive subject requests. The before images use the 49B Studio and Java-filtered curriculum.
- 816 tests passed on a disposable replica. Content validation, lint, typecheck, production builds, workspace loading, context navigation, Java equality, core foundations, memory and replica journey checks and DSA browser recovery passed. The matched 48F profile and owner review remain open under M02.

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Learn | [before](images/batch-49c/before/desktop-learn.png) → [after](images/batch-49c/after/desktop-learn.png) | [before](images/batch-49c/before/mobile-learn.png) → [after](images/batch-49c/after/mobile-learn.png) |
| Java syllabus | [before](images/batch-49c/before/desktop-java.png) → [after](images/batch-49c/after/desktop-java.png) | [before](images/batch-49c/before/mobile-java.png) → [after](images/batch-49c/after/mobile-java.png) |
| HashMap lesson | [before](images/batch-49c/before/desktop-lesson.png) → [after](images/batch-49c/after/desktop-lesson.png) | [before](images/batch-49c/before/mobile-lesson.png) → [after](images/batch-49c/after/mobile-lesson.png) |
| HashMap practice | [before](images/batch-49c/before/desktop-practice.png) → [after](images/batch-49c/after/desktop-practice.png) | [before](images/batch-49c/before/mobile-practice.png) → [after](images/batch-49c/after/mobile-practice.png) |

## 49D verification

- [Position tests](../tests/position.test.ts) check supported activity identities, invalid editions, duplicate and stale writes, v1–v5 compatibility and restore conflicts. A marked v5 position is optional in the file format. Existing evidence, preferences, notebooks and bookmarks retain their own records.
- [Browser checks](../tests/position-browser.mjs) use separate desktop and mobile contexts, a persistent Chrome profile and isolated storage. The synchronized pointer includes the route, edition, chapter, exercise seed, saved attempt or timed question where applicable, and a return destination. Confirmed answers reload from their original stores. Device drafts and presentation preferences stay local.
- Both directions passed with HashMap, including a prerequisite → Knowledge Map → reload → prerequisite → assessment detour. Separate tests covered timed interview recovery, conflicting tab drafts, a lost write receipt, offline reconnect, browser restart, wrong recovery scope, session expiry, sign-out, reauthentication and v5 preview.
- 819 tests passed with no skips on a disposable Mongo replica, including rollback at the backup size boundaries. All 239 course routes, Java equality, interviews, context navigation, workspace loading and desktop/tablet/phone DSA recovery passed. Content validation, lint, typecheck and both production builds passed.

## 49E verification

**Practice → Key lab** adds 23 activities to HashMap. The [question index](../src/api/learning/questions.ts) moves from **14 to 37 distinct questions** and **10 to 15 families** for this topic. The two exact interview aliases still point to the same variants. The full index has 1,138 lookups and 1,104 distinct items. The three interview follow-ups remain part of one response. All new scenarios are authored exercises without employer attribution.

| Practice type | Foundation | Practical | Advanced |
| --- | ---: | ---: | ---: |
| Theory | 1 | 1 | 1 |
| Prediction | 7 | 2 | 0 |
| Debugging | 0 | 5 | 2 |
| Java implementation | 0 | 1 | 1 |
| Application including performance and design | 0 | 4 | 3 |
| Interview | 0 | 2 | 1 |
| Independent assessment | 0 | 3 | 2 |
| Revision rubric | 0 | 1 | 0 |
| Total | 8 | 19 | 10 |

- The [field guide](../src/theory/java/HashGuide.tsx) separates [Java 21 Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) and [HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html) contracts from [OpenJDK 21](https://raw.githubusercontent.com/openjdk/jdk/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java) spreading, growth and tree bins. The [verifier](../scripts/verify-key-lab.ts) reproduced the faulty retry and ran both trusted solutions plus null, mutation, collision, order, capacity, range and atomic-claim checks on JDK 21.
- [Two Java builds](../src/api/learning/keyBuild.ts) each include six check groups. Repair receipt identity across equal objects, collisions, tenants, retries, renamed users and invalid input. Then implement regional imports with case folding, leading zeroes and first-write semantics. Learners run locally and save code, diagnosis and an unverified report. K01 remains mandatory. Range queries with tied times and concurrent claims test design decisions.
- [Evidence tests](../tests/key-lab.test.ts) cover two hints, exposure, wrong reasons, replay, stale writes, family exhaustion and the seven-day boundary. Only a fresh unaided outcome and reason clear the corresponding practice weakness. Written explanations remain for review. Only the protected pairs can establish retention. Two fresh transfer repairs and one changed delayed check are finite. A new delayed case after exhausting these remains a content gap.
- [Browser journey](../tests/fixtures/key-lab.mjs) extends [the course test](../tests/course-browser.mjs) with `--full --key-lab` at widths 1366 and 390 on separate disposable databases. Both directions covered prediction, experiment, mistake, prerequisite return, assisted repair, fresh match, builds, interview, missed assessment, independent repair, synthetic day eight and Comparator contracts. Reload recovered text and code locally. A competing device resumed the same step without draft content. Signed-out access failed and a stale submission kept both responses. After confirming the saved position, marked v5 export and preview passed.
- 824 tests passed with zero skips on an isolated Mongo replica. The original desktop and phone path, all 239 course routes, 49D recovery, interview boundaries, keyboard trace, workspace loading, DSA desktop/tablet/phone and offline restart passed. Key lab screenshots passed axe checks. Java verification, content validation, typecheck, lint and both production builds passed.
- Reuse the [typed activity and execution metadata](../src/api/learning/keyLab.ts), [server disclosure and event replay](../src/api/learning/keyWork.ts), canonical family links and scoped drafts. Match the domain’s real constraints before extending a family. Keep verified execution, reported results and independent checks separate.

| Journey | Desktop | Mobile |
| --- | --- | --- |
| Assisted repair | [Desktop](images/batch-49e/desktop-repair.png) | [Mobile](images/batch-49e/mobile-repair.png) |
| Retry store | [Desktop](images/batch-49e/desktop-build.png) | [Mobile](images/batch-49e/mobile-build.png) |
| Index selection | [Desktop](images/batch-49e/desktop-transfer.png) | [Mobile](images/batch-49e/mobile-transfer.png) |
| Fresh assessment | [Desktop](images/batch-49e/desktop-assessment.png) | [Mobile](images/batch-49e/mobile-assessment.png) |
| Delayed revision | [Desktop](images/batch-49e/desktop-revision.png) | [Mobile](images/batch-49e/mobile-revision.png) |

## 49F verification

Open **Practice → Practice Hub** or **All practice for this topic**. From Practice, choose **Practice history** and expand a result to see the latest saved response. Search, page, selection and the originating topic travel in the URL. Scroll and unsent drafts stay on the device. A versioned v5 record syncs bookmarks, notes, misconceptions, last question and one session cursor. Advancing a session or rating recall adds no independent evidence.

### Inventory

The [49E index](../src/api/learning/questions.ts) supplied 1,138 lookups for 1,104 unique questions. The [hub catalog](../src/api/learning/practiceCatalog.ts) retains those questions and all 34 exact reuse links. It adds 64 existing activities to discovery. Counts below use the assessed topic and one primary type per question. Before means unique indexed items in 49E. There was no cross-subject list.

| Subject | Before | Now | Interview | Assessment | Scenario | Coding | Theory | Prediction | Debugging | Revision | Lab |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Core Java | 353 | 359 | 85 | 53 | 23 | 2 | 35 | 94 | 36 | 21 | 10 |
| OOP | 90 | 90 | 30 | 30 | 3 | 0 | 3 | 14 | 7 | 3 | 0 |
| DBMS and SQL | 80 | 95 | 27 | 50 | 1 | 0 | 0 | 7 | 0 | 5 | 5 |
| Operating systems | 62 | 66 | 21 | 40 | 1 | 0 | 0 | 0 | 0 | 2 | 2 |
| Networks | 67 | 81 | 21 | 40 | 1 | 0 | 0 | 4 | 0 | 8 | 7 |
| Spring Boot | 107 | 111 | 31 | 60 | 1 | 1 | 0 | 0 | 0 | 2 | 16 |
| Hibernate | 49 | 49 | 15 | 30 | 0 | 0 | 0 | 0 | 0 | 0 | 4 |
| LLD | 62 | 66 | 21 | 40 | 2 | 1 | 0 | 0 | 0 | 2 | 0 |
| HLD | 91 | 95 | 26 | 50 | 2 | 0 | 0 | 0 | 0 | 2 | 15 |
| DevOps and cloud | 71 | 75 | 21 | 40 | 1 | 0 | 0 | 0 | 0 | 2 | 11 |
| Frontend | 72 | 73 | 24 | 48 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Project and behavioral | 0 | 8 | 6 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 1104 | 1168 | 328 | 481 | 38 | 4 | 38 | 119 | 43 | 47 | 70 |

- **712 → 775 distinct families**, 329 with multiple entries. Source labels cover 809 originals, 293 changed cases, 44 changed inputs and 22 follow-ups. Some families span subjects.
- **Source reconciliation** covers 247 Career prompts (including six project and behavioral), 478 transfer checks for 239 topics, 213 seed-specific Java items for 169 exercises, 23 Key lab activities, 77 additional timed items out of 111, 70 stages of 35 engineering labs, two external machine coding tasks, 11 decision rounds, 28 visual recall tasks and 19 embedded episode prompts. Assessment sessions reuse source records. Follow-ups, hints, oral rehearsal, rubrics and recall cues without separate IDs stay with their parents.
- **Limits** include 77 timed-bank items selected by the assessment and 19 prompts inside episode sequences. These open the source and stay out of custom selection. Only the networking episode supports delayed visual recall, so eight invalid combinations are excluded. Locked checks retain source gates. DSA including two external exercises and one decision round stays in its own workflows. Private project artifacts, reports and records without a stable question ID stay at source. The hub reports unmatched indexed IDs. No verified company rows exist in the non-DSA inventory, so the company filter stays hidden. External run reports remain unverified. Execution and the wider adaptive revision work remain mandatory in the later batches.

### Checks

- [Inventory and evidence tests](../tests/practice-hub.test.ts) cover exact aliases, blind submissions, separate attempts, delayed eligibility, Tutor context, assisted recall, schedules, family limits, stale writes and v5 recovery. [Browser checks](../tests/practice-hub-browser.mjs) use synthetic records and disposable Mongo. They exercise all subject filters, keyboard discovery, lesson round trips, saved responses, drafts, due review, cross-device pause and resume, stale note comparison and local recovery after reload, mixed sessions, scroll restoration, axe, reflow at 320 and 683 CSS pixels and backup preview.
- The production Practice chunk is 7.30 kB gzip plus 1.40 kB CSS gzip. Learn requested neither the chunk nor practice data. The on-demand metadata response measured 443,595 bytes, 38,452 bytes with local gzip. Search runs locally, 20 rows per page. Opening an item requests scoped history. Source engines retain scoring and review dates.
- 832 tests passed with no skips on a disposable replica. All 239 course routes, desktop and phone HashMap journeys, position sync and offline restart, DSA recovery, workspace loading, Java equality, interviews, content checks, Java 21 fixtures, lint, typecheck and production builds passed. Timed checks used synthetic dates.

[Desktop library](images/batch-49f/desktop-library.png) · [Topic filters](images/batch-49f/desktop-question.png) · [History](images/batch-49f/desktop-history.png) · [Tablet](images/batch-49f/tablet-library.png) · [Phone library](images/batch-49f/mobile-library.png) · [Phone review](images/batch-49f/mobile-question.png) · [Phone session](images/batch-49f/mobile-session.png)

## 49G verification

**Learn → Core Java** now expands into the existing OOP syllabus. The 40 objectives keep their original subject IDs, completion rules and links. Each has written practice and an independent transfer pair. Across the 22 [shared chapter differences](../src/api/learning/javaScope.ts), known exercise IDs and exact capstone reuses follow the tested skill. Unscoped chapter history retains its broad association. No launch origin or completion is inferred.

[Generated matrix](java-coverage.json) · Rebuild with `npm run java:coverage`. Content validation checks drift. Counts below show unique questions / families. The OOP object count changed because record equality now belongs to object contracts. A family may span modules.

| Module | Before | After |
|---|---:|---:|
| Values and methods | 34 / 23 | 37 / 24 |
| Strings | 20 / 12 | 20 / 12 |
| Collections and functional programming | 202 / 132 | 208 / 134 |
| Runtime and concurrency | 103 / 67 | 115 / 71 |
| Objects | 28 / 18 | 27 / 17 |
| Object contracts | 3 / 2 | 7 / 4 |
| OOP design | 59 / 37 | 74 / 42 |
| **Unique overall** | **449 / 288** | **488 / 301** |

[Thirteen original cases](../src/api/learning/javaWork.ts) add 39 items. Each has a Hinglish introduction, an ungraded Java implementation with two hints, an English review, a changed constraint and a different debugging problem. The checked choices feed existing recall. The new exercises carry no employer attribution or independent credit. Only reference solutions ran. [Java 21 checks](../scripts/verify-java-work.ts) passed 27 fixtures including concurrent stock reservation, overflow, immutable keys, resource failures and rejected cache limits.

**Technical references.** The [JLS on classes](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html), [interfaces](https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html) and [resource handling](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3) govern dispatch, default conflicts and suppression. [Streams](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html), [collectors](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html), [ConcurrentHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html), [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html) and [Future](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html) define the API contracts. Bucket thresholds are [OpenJDK 21 implementation details](https://github.com/openjdk/jdk/blob/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java), outside the [Map contract](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html).

**Verification.** 834 tests passed with zero skips on disposable Mongo. [Legacy replay and practice tests](../tests/java-alignment.test.ts) cover 169 original exercise IDs, 111 capstone IDs and 34 aliases. [Browser checks](../tests/java-alignment-browser.mjs) opened all 13 cases and exercised draft recovery, saved work in both directions, fresh debugging and scheduled review. All 239 course routes, desktop/mobile foundations, equality, Streams, collection mechanics, sync, Practice Hub, backup, DSA recovery, Java fixtures, content validation, lint, typecheck and both production builds passed. Learn skipped Java exercise chunks on startup. The whole Practice catalog measured 39,761 bytes with local gzip.

**49G.2 gate.** HashMap alone meets the full material criteria. The remaining 39 topics have partial coverage. Expand fresh independently assessed repairs, Hinglish walkthroughs and English model answers. Prioritize the eight without dedicated coding, debugging or engineering tasks listed in the matrix. Add file encoding and writes, array copying, learner-authored tests, debugger and heap investigations, modern pattern matching and virtual thread capacity cases. Keep the same disclosure, replay and fixture checks.

[Desktop syllabus](images/batch-49g/desktop-syllabus.png) · [Topic](images/batch-49g/desktop-topic.png) · [Practice](images/batch-49g/desktop-practice.png) · [Mobile topic](images/batch-49g/mobile-topic.png) · [Practice](images/batch-49g/mobile-practice.png) · [Review](images/batch-49g/mobile-review.png)

## 49G.2 verification

The [coverage matrix](java-coverage.json) records 1 → 40 complete material pathways out of 40 existing objectives. Java and OOP grew from 488 to 605 unique questions and 301 to 327 families. The increase comprises 26 implementation, changed requirement and debugging sets plus 39 protected repair cases. Existing IDs and HashMap’s Key lab remain in place. No standalone objectives were added.

Each new repair requires a missed or assisted response. A single unaided prediction and mechanism match can resolve the weakness. A subsequent independent match after seven days supplies retention evidence. An assisted or missed follow-up after repair leaves the family exhausted. Disclosure outside the app relies on self-report. Learner code remains reported until isolated execution in 49K.

Java 21 ran 39 reference implementations against 79 fixtures. Technical checks included [expression evaluation](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html), [visibility](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html), [future cancellation](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html) and [file readers](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html).

Synthetic replica and browser checks covered assisted failure, reload, mobile repair, desktop recall with simulated elapsed time, history and v5 recovery. All 39 case launches, 239 desktop routes, mobile HashMap, protected keys, lazy loading, DSA including offline restart, 836 regression tests, curriculum checks, lint, typecheck and both production builds passed.

[Desktop repair](images/batch-49g2/desktop-repair.png) · [Mobile feedback](images/batch-49g2/phone-feedback.png) · [Syllabus](images/batch-49g2/desktop-syllabus.png) · [Practice](images/batch-49g2/mobile-practice.png)

## 49G.3 verification

The [matrix](java-coverage.json) tracks 49/49 material pathways across Core Java (34) and OOP (15). The new Production Java module covers array stores, bounded decoding, file publication, Jupiter, doubles, stack and thread investigation, heap retention, virtual thread capacity and the receipt capstone. All 605 earlier question IDs, families and topic assignments match the frozen 49G.2 checksum. The 671 questions span 355 families, with 51 coding, 92 debugging, 75 application, 10 engineering, 149 assessment, 124 interview, 108 prediction, 24 revision and 38 theory items.

The [assignment](../src/api/learning/productionWork.ts) extends Core Java receipt delivery through validation, ordered deduplication, two bounded workers, failure reconciliation, fake-based tests and concurrent tenant replay. It handles a restricted CSV dialect and a bounded batch. Durable claims, real adapter transactions and cross-process recovery belong in 49H and 49L. Ten new practice sets and 27 protected cases use shared history, first-response gating and delayed review.

[Reference verification](../scripts/verify-java-work.ts) on Java 21 ran 49 implementations against 107 fixtures, a negative compilation, a bounded worker stall and a synthetic heap dump. With `JUNIT_CLASSPATH` set to Jupiter 5.11.4 and Platform Launcher 1.11.4 plus dependencies, all five Jupiter invocations passed. Mockito is explained through interaction examples. The executable double is a recording fake. Learner code remains ungraded pending 49K. Delayed recall used a simulated interval.

Version checks cover [Java 21 carrier pinning](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html), [Java 21 structured concurrency preview](https://docs.oracle.com/en/java/javase/21/core/structured-concurrency.html), [JDK 24 monitor changes](https://docs.oracle.com/en/java/javase/24/core/virtual-threads.html), [file move guarantees](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html) and [array store checks](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ArrayStoreException.html).

836 tests passed without skips on a disposable replica. Browser checks covered 248 routes, desktop and mobile HashMap, all 49 guided cases, capstone repair across devices, Practice Hub, v5 recovery, offline DSA restart and workspace loading. Content validation, lint, typecheck and both builds passed. [Capstone](images/batch-49g3/desktop-topic.png) · [Mobile practice](images/batch-49g3/mobile-practice.png) · [Repair](images/batch-49g3/desktop-repair.png) · [Mobile feedback](images/batch-49g3/phone-feedback.png)

## 49H.1 verification

[DBMS coverage](sql-dbms-coverage.json) records 25 existing topics, 95 → 188 questions and 69 → 103 families. All 95 original identities, families and topic mappings are checked for drift. Each topic now has SQL writing, changed-requirement debugging, a Hinglish explanation, an English interview response, an independent check, a fresh protected repair and delayed review. New work uses the existing syllabus, Practice Hub and v5 backup. The practice record accepts up to 500 SQL answers of 4,000 characters each. A saved answer records practice only.

[PostgreSQL verification](../scripts/db-verification/src/test/java/careeros/SqlPracticeTest.java) ran 34 reference scripts twice on PostgreSQL 17.12 with published and edge seeds. The receipt capstone covers rejected rows, tenant identity, constraints, atomic claims and pending sends, rollback, replay and reconciliation. Independent sessions verified booking, stock, duplicate payment and deadlock behavior. On 10,000 products a partial index changed the sequential scan to a bitmap heap scan with 667 matches. A six-row receipt lookup still used a sequential scan. These are measurements on synthetic data. See PostgreSQL 17 on [execution plans](https://www.postgresql.org/docs/17/using-explain.html), [transaction isolation](https://www.postgresql.org/docs/17/transaction-iso.html), [locking](https://www.postgresql.org/docs/17/explicit-locking.html), [CTEs](https://www.postgresql.org/docs/17/queries-with.html), [partitioning](https://www.postgresql.org/docs/17/ddl-partitioning.html) and [recovery](https://www.postgresql.org/docs/17/continuous-archiving.html).

838 regressions passed with no skips. The [browser journey](../tests/sql-practice-browser.mjs) covers reload, cross-device resume, conflicting drafts, bookmarks, history, fresh repair, simulated delayed recall and backup preview. All 248 routes, Java compatibility, DSA offline restart, lazy loading, lint, typecheck, curriculum checks and both production builds passed. [Desktop SQL](images/batch-49h1/desktop-query.png) · [Mobile reference](images/batch-49h1/mobile-reference.png) · [Capstone](images/batch-49h1/mobile-capstone.png) · [Repair](images/batch-49h1/desktop-repair.png) · [Feedback](images/batch-49h1/phone-feedback.png)

The [49L fixture contract](../src/api/theory/sqlFixtures.ts) specifies a fresh database per test. Current fixtures compare ordered text rows with controlled values. Before accepting arbitrary learner data, require typed values, explicit NULLs, safe read and write verification, isolated permissions, resource limits and cleanup. Live connection-pool and adapter work continues in 49H.2 and 49L. Sharding is conceptual. The replica routing exercise is illustrative, with physical recovery tested separately.

## 49H.2 verification

[Hibernate coverage](hibernate-coverage.json) checks all 49 prior identities and grows 15 → 16 topics, 49 → 104 questions and 32 → 52 families. Pool acquisition now has its own lesson. The bank includes 18 implementation briefs, 18 changed-case diagnoses, 16 interview prompts, four engineering tasks and 48 protected initial, repair and delayed checks. Written work shares the existing 500-response database practice limit and earns practice evidence only.

[ReceiptPersistenceTest](../scripts/db-verification/src/test/java/careeros/ReceiptPersistenceTest.java) extends the Java and SQL assignment with tenant keys, owned dispatches, DTO reads, rollback after flush, racing NEW/REPLAY, conflicting amounts, stale update rejection and a separate missing/duplicate dispatch audit. All 28 Java database tests passed on disposable PostgreSQL 17.12. The 100-purchase fixture measured 101 lazy SELECTs versus one fetch join or one grouped projection. Ten assigned-key inserts at batch size four made three executeBatch calls. With two leases held the third timed out, then checkout succeeded after release. No throughput or network latency inference.

Mapping and lifecycle follow [Jakarta Persistence 3.1](https://jakarta.ee/specifications/persistence/3.1/jakarta-persistence-spec-3.1). Provider examples use [Hibernate 6.6](https://docs.hibernate.org/orm/6.6/userguide/html_single/Hibernate_User_Guide.html) at 6.6.15.Final and [HikariCP 6.3.3](https://github.com/brettwooldridge/HikariCP/tree/HikariCP-6.3.3). [Repository transactions](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html) and [Spring proxy boundaries](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html) are teaching examples. Verify service interception, HTTP responses, retries and query budgets in 49H.3. Shared L2 cache hits, load sizing and sharding remain illustrative. Retain the SQL edge cases above, typed NULL comparisons and mandatory isolated learner execution in 49K–L.

839 regressions, 249 routes, Java and SQL journeys, Practice Hub, DSA offline restart, loading, curriculum checks, lint, typecheck and both builds passed. [Browser test](../tests/sql-practice-browser.mjs) with `--orm` checks reload, stale drafts, bookmarks, assisted miss, cross-device repair, simulated delayed review and v5 preview. [Desktop Criteria](images/batch-49h2/desktop-query.png) · [Repair](images/batch-49h2/desktop-repair.png) · [Phone reference](images/batch-49h2/mobile-reference.png) · [Receipt project](images/batch-49h2/mobile-capstone.png) · [Pool](images/batch-49h2/mobile-pool.png) · [Feedback](images/batch-49h2/phone-feedback.png)

## 49H.3 verification

[Spring coverage](spring-coverage.json) preserves 30 objectives and all 111 prior identities. The bank now contains 207 questions across 110 families, up from 77. Each topic adds an implementation or design brief, changed-case diagnosis and protected repair. Proxy interception, stale edits and an independent dispatch audit have separate practice routes within existing topics, bringing the total to 33 paired briefs. Learn now orders Hibernate before Spring. The eight-scenario request path is a simulation with measured outcomes and captured lookup SQL. Saved answers earn practice evidence only.

The [receipt API](../scripts/spring-verification/src/test/java/careeros/ReceiptApi.java) and [loopback tests](../scripts/spring-verification/src/test/java/careeros/ReceiptApiTest.java) used Java 21, [Boot 3.5.8](https://docs.spring.io/spring-boot/3.5/reference/using/auto-configuration.html), [Framework 6.2.14 MVC](https://docs.spring.io/spring-framework/docs/6.2.14/javadoc-api/org/springframework/web/servlet/mvc/method/annotation/RequestResponseBodyMethodProcessor.html), [Spring Data JPA 3.5](https://docs.spring.io/spring-data/jpa/reference/3.5/jpa/query-methods.html), [Hibernate 6.6.36.Final](https://docs.hibernate.org/orm/6.6/userguide/html_single/Hibernate_User_Guide.html), [Jakarta Persistence 3.1](https://jakarta.ee/specifications/persistence/3.1/jakarta-persistence-spec-3.1) and disposable PostgreSQL 17.12.

- POST /receipts returned 201 and Location. Equal concurrent retries returned 201 and 200 across two requests with one receipt and one pending job. A changed body returned 409. Invalid input and malformed JSON returned distinct 400 codes. The MVC slice verified no service call for zero cents.
- GET /receipts/{ref} respected owner scope. GET /receipts filtered by minimum amount, paged and sorted by ref. A filtered page used one projected SELECT with OSIV disabled. SQL NULL and literal “NULL” round-tripped separately.
- Missing injection stopped context startup. An immediate dispatch error and a deferred commit failure rolled back the claim. The stale edit lost and 110 cents survived. Holding both leases caused 503 at a 600 ms acquisition limit and release restored creation. This demonstrates bounded checkout, not load capacity. The service is a test fixture with synthetic principals. Production error classification, durable delivery and HTTP edit preconditions remain open.

840 regressions, 51 tests in the Spring verification module and 28 database tests passed. All 249 course routes, the 30 legacy Spring routes, four labs, Java, SQL, Practice Hub, DSA offline restart, loading, curriculum checks, lint, typecheck and both builds passed. The [browser test](../tests/sql-practice-browser.mjs) with `--spring` checks reload, exact cross-device trace recovery, competing drafts, bookmark, history, assisted miss, fresh repair, simulated delayed review and v5 preview. [Desktop trace](images/batch-49h3/desktop-request.png) · [Mobile rollback](images/batch-49h3/mobile-rollback.png) · [Practice](images/batch-49h3/desktop-query.png) · [Reference](images/batch-49h3/mobile-reference.png) · [Capstone](images/batch-49h3/mobile-capstone.png) · [Repair](images/batch-49h3/desktop-repair.png) · [Feedback](images/batch-49h3/phone-feedback.png)

## 49H.4 required scope

- Test ordered security chains, credential expiry and revocation, roles, tenant isolation, browser CORS and CSRF, including denied writes with unchanged state.
- Exercise tenant-safe caching, stale fills, invalidation after commit, expiry and enabled L2 behavior. Compare cold and warm query counts and test versioned HTTP edits.
- Bound async queues and context propagation. Run a durable outbox relay with consumer deduplication, retry, failed-message recovery and crash/replay tests.
- Separate permanent errors from transient overload. Verify deadlines, retry budgets, circuit breaking, pool saturation under load and recovery.
- Secure Actuator, distinguish readiness and liveness, correlate redacted logs, metrics and traces, verify query and latency budgets, compatible migrations, graceful shutdown and restart. Demonstrate all boundaries in the receipt project and assess independent failure diagnosis.

49K–L still require isolated learner execution. Typed NULL coverage here concerns the receipt fixture only. Arbitrary SQL result typing, safe writes, resource limits, Spring application isolation and cleanup remain mandatory.

## 49H.4 verification

[Spring coverage](spring-coverage.json) maps each objective to reference tests and remaining gaps. Runtime mapping increased from 18 to 30 of 30. The earlier inventory omitted existing conditional backoff and configuration tests. Profiles and the remaining operational paths have new tests. Original identities and all 207 prior questions are checked for drift. The 20 new implementation and diagnosis pairs bring the bank to 247 questions and 130 families. The four modules now have 43/22, 62/35, 36/19 and 106/57 questions/families respectively. Eight guided incidents reconstruct test outcomes. Practice responses remain ungraded and separate from protected initial, fresh repair and delayed checks.

- [OperationsTest](../scripts/spring-verification/src/test/java/careeros/OperationsTest.java) exercises [Spring Security 6.5 bearer validation](https://docs.spring.io/spring-security/reference/6.5/servlet/oauth2/resource-server/jwt.html), method ownership, session separation, preflight and [CSRF](https://docs.spring.io/spring-security/reference/6.5/servlet/exploits/csrf.html) using synthetic identities and MockMvc. Expired, revoked and wrong-audience credentials were rejected. The review API checks owner before cache access. Two If-Match edits produced 204 and 412. A local lock serialized four cold reads into one SELECT. Warm Spring Cache and Hibernate L2 reads each used zero. Rollback retained the original cached value. [Redis](https://redis.io/docs/latest/commands/set/) ran separately on loopback with a 16 MB setting for expiry, deletion and exclusive lease checks. The stopped-server fallback used a controlled supplier.
- [ReceiptDelivery](../scripts/spring-verification/src/test/java/careeros/ReceiptDelivery.java) ran one [Spring Kafka 3.3 embedded KRaft broker](https://docs.spring.io/spring-kafka/reference/3.3/testing.html) with two partitions. The fixture stopped after publish and again after committing a database effect before the consumer checkpoint. Replays left one PostgreSQL notification. A rejected event reached the dead-letter topic before the group committed offset 3. A second partition independently started at 0. The integrated test also verified authorized edits, cache eviction, a replay-safe receipt and successful request metrics.
- [DownstreamProbe](../scripts/spring-verification/src/test/java/careeros/DownstreamProbe.java) used a controlled HTTP server. Three attempts shared a trace ID, with 20 and 40 ms waits before recovery. A 400 stopped immediately. Breaker suppression, timeout, one-slot admission and recovery were exercised. Worker saturation rejected a third task and preserved the correlation ID without the caller transaction. [Actuator](https://docs.spring.io/spring-boot/3.5/reference/actuator/endpoints.html) returned readiness 503 with liveness 200 and recovered to 200. [Graceful shutdown](https://docs.spring.io/spring-boot/3.5/reference/web/graceful-shutdown.html) drained an active 201 request. Same-binary restart after an additive migration returned 200 on replay.

65 Spring-module tests and 28 database tests passed without skips. 841 regressions, all 249 course routes, desktop/mobile continuity, Java, SQL, Hibernate, Practice Hub, v5 preview, DSA offline restart, loading, curriculum validation, lint, typecheck and both production builds passed. [Desktop replay](images/batch-49h4/desktop-replay.png) · [Mobile resume](images/batch-49h4/phone-replay.png) · [Measured result](images/batch-49h4/phone-measurement.png) · [Cache exercise](images/batch-49h4/desktop-cache.png)

Limits remain explicit. [OIDC](https://openid.net/specs/openid-connect-core-1_0.html) sign-in, external revocation, browser-origin enforcement, multi-node cache coherence, broker failover and rebalancing, external delivery, distributed rate limits, saga compensation, fleet percentiles and multi-version container rollout are teaching scenarios. No SLA or exactly-once external effect is inferred. Retain practical environment, isolation and cleanup requirements for 49K–L and customer incident work for 49M.

## 49H.5 backend closure

Open [Project Studio](../src/components/career/ProjectStudio.tsx) at `#career/projects/receipts`. Starting the [13 milestones](../src/api/career/receiptBlueprint.ts) creates a private project. Its tasks, artifacts and completion are learner reports. A reference test verifies the author's implementation only.

| Guided material | Independent work | Runtime evidence | Simulation, pending execution and learning gaps |
| --- | --- | --- | --- |
| 1–4. Requirements, [Java](java-coverage.json), [SQL](sql-dbms-coverage.json) migrations and [Hibernate](hibernate-coverage.json) | Design depot ownership, shared stock, request identity and schema | Java 21 ran 49 implementations against 107 fixtures plus five Jupiter invocations. 28 database tests covered PostgreSQL and ORM | Separate teaching fixtures share business rules. Learners still need to reconcile input and tenant formats and execute their own code in isolation |
| 5–11. [Spring](spring-coverage.json) REST, validation, access, concurrency, cache, delivery and integration | Implement field kit reservation, retry and a later customer change. Report observed rows and failures | 68 Spring module tests including three [kit tests](../scripts/spring-verification/src/test/java/careeros/KitApiTest.java) with MockMvc, injected identities and disposable PostgreSQL. Verified owner isolation, partial rollback, contention, replay and concurrent cancellation | Protected solution follows plan, report, change and finish. Hints and retakes count as exposure or assistance. Only the selected plan has a fixed check. Reports, code and tests are unverified |
| 12–13. Ten investigations, production signals, release and recovery | Record evidence, competing explanations, corrections, trade-offs, regression results and customer updates | [Bounded operations fixtures](#49h4-verification) include real Redis, single-broker Kafka, controlled HTTP, drain and restart | Incident narratives simulate production. External OIDC, distributed cache coherence, Kafka cluster failover, fleet-wide rate limiting and multi-version deployment remain unverified |
| Project defense and FDE | Architecture and customer briefs in Practice Hub, six changed constraints and English/Hinglish comparisons | [Decision tests](../tests/defense.test.ts) and [report tests](../tests/external.test.ts) cover answer protection, incomplete rounds and replay | Discussion and communication are ungraded. Independent implementation, stakeholder review and delayed transfer still require evidence |

[Browser verification](../tests/receipt-browser.mjs) used disposable Mongo and separate Chrome contexts for status, recovered local incident writing, synced report drafts, reload, project-linked defense, bookmarks and v5 preview. [Desktop roadmap](images/batch-49h5/desktop-roadmap.png) · [Milestones](images/batch-49h5/desktop-milestones.png) · [Defense](images/batch-49h5/desktop-defense.png) · [Phone roadmap](images/batch-49h5/mobile-roadmap.png) · [Challenge](images/batch-49h5/mobile-challenge.png).

844 regression tests passed without skips. All 249 course routes, desktop and phone HashMap journeys, Practice Hub (1,677 entries), Java, SQL, Hibernate, Spring incidents, loading and DSA desktop, tablet, phone and offline restart checks passed. Content validation, lint, typecheck, API, web and theory builds passed.

49K–L must run learner Java, SQL and Spring submissions in isolated, resource-limited environments with fresh data and hidden failure and race tests. Preserve attempt provenance and distinguish external reports from runner results. No production deployment or production data changes.

## 49I.1 systems verification

[Generated matrix](systems-coverage.md) covers the same 20 OS and 20 network objectives. OS increased from 66 questions in 46 families to 126 in 66. Networks increased from 81 in 58 to 141 in 78. The additions are 40 worked tasks including 22 numerical exercises and seven implementation briefs, 40 changed investigations and 40 gated remediation checks. Reports require evidence, a competing explanation, diagnosis, correction with trade-off and a regression check. Written responses and simulation predictions remain ungraded. Original interview explanations remain available to historical rounds.

Eight deterministic models support 34 choices across 16 topic routes. [Worked fixtures](../tests/systems-practice.test.ts) cover CPU scheduling, memory, interleavings, lock cycles, DNS and TCP. From Project Studio’s incident milestone, trace a receipt across DNS, TCP/TLS, ingress, JVM dispatch, Spring, lease acquisition, PostgreSQL and response delivery. The timeline combines synthetic timings with links to the existing [Spring reference](#49h3-verification). A [controlled HTTP fixture](../tests/systems-loopback.mjs) observed socket queuing, refusal, invalid responses, withdrawal, deadline expiry and recovery on loopback. Name failure was injected. No live packet manipulation, external target, real host resource exhaustion or learner code execution is involved.

Technical checks used [OSTEP](https://pages.cs.wisc.edu/~remzi/OSTEP/), [Linux resource limits](https://man7.org/linux/man-pages/man2/getrlimit.2.html), [cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html), [Java Condition](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Condition.html), [DNS negative caching](https://www.rfc-editor.org/rfc/rfc2308.html), [TCP](https://www.rfc-editor.org/rfc/rfc9293.html), [congestion control](https://www.rfc-editor.org/rfc/rfc5681.html), [QUIC](https://www.rfc-editor.org/rfc/rfc9000.html), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html), [caching](https://www.rfc-editor.org/rfc/rfc9111.html) and [Fetch](https://fetch.spec.whatwg.org/).

[Browser journey](../tests/sql-practice-browser.mjs) with `--systems` used disposable Mongo and separate desktop and phone contexts. It checked exact policy, inputs, prediction and position, interrupted drafts, conflicting saves, bookmark and history, protected remediation, simulated seven-day recall and v5 backup preview. [Desktop CPU](images/batch-49i1/desktop-schedule.png) · [Phone CPU](images/batch-49i1/phone-schedule.png) · [TCP loss](images/batch-49i1/phone-tcp.png) · [Pool](images/batch-49i1/phone-receipt.png) · [Fresh case](images/batch-49i1/desktop-repair.png).

848 regressions passed without skips, including the unchanged historical interview digest. All 249 course routes, the 40 legacy systems routes, desktop and phone accessibility checks on legacy paths, Practice Hub, loading and desktop, phone, tablet and offline-restart DSA checks passed. Content validation, lint, typecheck and API, web and theory builds passed. The final feedback wording pass was checked with 23 focused tests. Learner competence and real-time retention remain unverified.

## 49I.2 LLD verification

[Generated coverage](lld-coverage.json) retains 20 ordered objectives and increases Practice Hub coverage from 67 questions in 46 families to 149 in 85. Each objective has a fresh remediation case. The 23 patterns pair a Java task with a debugging variant. Six objectives link to resumable parking or payment traces.

Interview Lab grew from 2 to 18 rounds. The 16 new rounds support 45, 60, 90 and 120 minutes, optional assistance, locked plans, a changed brief and a six-part self-review. New solutions require both reports and finish. Field kits reuse the 49H.5 inventory project. Legacy equipment holds retain early comparison and have no full Java reference.

`npm run verify:lld` passed on Java 21 for 23 pattern examples and 16 two-file solutions, including coordinated ticket, driver and limiter contention. Existing payment and parking checks passed 24 configurations, 20 states, six refusals and 16 contests. These checks run author code. External reports and subjective choices remain ungraded. **49K must run isolated learner submissions against independent tests**. Real retention still requires elapsed time.

Disposable Mongo and two Chrome contexts verified trace continuation, interrupted Builder work, protected solutions, ticket design and draft handoff, changed constraints, history, bookmarks and v5 backup preview. [Library](images/batch-49i2/desktop-library.png) · [Classes](images/batch-49i2/desktop-uml.png) · [Phone trace](images/batch-49i2/phone-state.png) · [Builder](images/batch-49i2/phone-builder.png) · [Change](images/batch-49i2/phone-change.png).

851 regressions, 249 course routes, legacy design paths, Project Studio, Interview Lab, Practice Hub, loading and DSA desktop, tablet, phone and offline restart passed. Content checks, lint, types and API, web and theory builds passed. Final presentation and brief edits received 27 focused tests and a fresh browser journey.

## 49I.3 HLD verification

[Generated coverage and primary references](hld-coverage.json) preserve 25 objectives and expand Practice Hub from 95 questions in 67 families to 171 in 101. The additions are 25 fresh remediation checks, 17 design tasks paired with 17 incident variants, and 17 timed defenses with distinct changes in the same domains. Existing reporting, export, routing, invalidation and queue work remains available. A defense or saved version earns no automatic mastery credit.

The architecture workspace saves ordered calls, selected hop, components and notes in versioned written practice. Twelve capacity results use decimal payload assumptions. Eleven failure models compare controlled inputs with a deterministic baseline. Scratch estimates and simulator settings are temporary. Diagrams allow 18 components and 24 calls within the existing 4,000-character limit per version and shared 500-entry written history.

[Receipt evolution](images/batch-49i3/desktop-receipts.png) starts from the owner-scoped receipt API, transactional dispatch, local review cache and notification fixtures in 49H.5. Six design changes address demand, contention, stale fills, replay, uncertain delivery and region loss. Distributed operation, measured throughput and learner competence remain unverified. External OIDC, cache coherence, broker failover, fleet limits and mixed-version deployment remain open.

Disposable Mongo and separate Chrome contexts verified [desktop design](images/batch-49i3/desktop-board.png), [capacity](images/batch-49i3/desktop-capacity.png), [phone recovery](images/batch-49i3/phone-board.png), [failure tuning](images/batch-49i3/phone-failure.png), version restoration, [interrupted defense and change](images/batch-49i3/phone-interview.png), withheld references and v5 backup preview. All 855 regressions, 249 routes, legacy design and Spring paths, Project Studio, Interview Lab, Practice Hub, startup and DSA desktop, phone, tablet and offline restart passed. Final calculator and navigation refinements passed 29 focused tests, another two-device journey, content validation, lint, typecheck and API, web and theory builds.

## 49I.4 delivery verification

[Coverage and official references](devops-coverage.json) retain 20 objectives and expand 75 questions in 51 families to 135 in 71. Each objective adds a lab, changed diagnosis and protected repair. Nine simulation paths have 39 scenario choices with saved predictions, inputs and steps. HLD workload and failure settings now travel with saved diagram versions. Older diagrams still open. Scratch guesses and interview calculator inputs remain temporary.

[Receipt delivery lab and recovery drill](../scripts/delivery/README.md) reuse ReceiptApi and migrations V2–V3. Java 21, Maven 3.9.11, Boot 3.5.8 and disposable PostgreSQL 17.12 passed missing-configuration, probe and tenant read checks on thin and executable archives. The release checksum matched after testing. Git conflict and invalid merge, file restore and bounded JVM pressure ran locally. The request queue used a semaphore substitute. Compose configuration and five negative contract checks passed. Kubernetes, Dockerfile and workflow checks were static. No container, cluster, cloud resource, hosted workflow, real rollout or multi-zone recovery was exercised. The packaged test seeds SQL and covers reads. Prior fixtures own write and dispatch evidence. Isolated learner execution remains mandatory in 49K–49L.

[Library](images/batch-49i4/desktop-library.png) · [Placement](images/batch-49i4/desktop-scheduling.png) · [Phone resume](images/batch-49i4/phone-scheduling.png) · [Canary](images/batch-49i4/phone-canary.png) · [Lab](images/batch-49i4/phone-lab.png). Separate Chrome contexts and temporary Mongo verified predictions, exact step, reload, protected comparisons, Hub history, HLD settings and v5 backup preview. 859 regressions passed with no skips. The legacy audit passed 249 objectives and 3,318 internal link instances after routing integrated study steps through Learn. Desktop and mobile accessibility checks, Practice Hub, DSA including offline recovery, loading, content validation, lint, types and API, web and theory builds passed. Written practice remains ungraded. Delayed retention needs real learner evidence.

## 49I.5 frontend verification

[Frontend matrix and sources](frontend-coverage.json) preserves 24 objectives. The bank grew from 73 to 125 questions and from 49 to 63 families. Fourteen implementations pair with changed debugging briefs. Each topic has interview guidance, a fresh protected repair and delayed review. The 104 simulation configurations are illustrative. [Local instructions](../scripts/frontend/README.md) separate the 14 browser-tested references with synthetic dependencies from the real Spring Boot and disposable PostgreSQL receipt integration. Local session authentication, duplicate handling, stale requests, conflict drafts, retries and session expiry were exercised.

[Consolidated matrix](learning-coverage.json) reconciles 11 subjects, 249 topics, 2,057 unique curriculum questions and 1,088 families. Ten other Hub questions are outside these subjects. All 249 have protected initial and seven-day checks, 248 have standard repair probes and HashMap retains its distinct lab. Written attempts and fixture passes give no learner mastery credit.

861 tests passed on a disposable replica. Browser checks covered 249 routes, desktop to phone prediction recovery, keyboard, bookmarks, protected comparison, draft reload, shared history, backup preview, axe on the Hub and receipt screens, loading boundaries and DSA offline restart. Content, lint, types and both builds passed. [Desktop simulation](images/batch-49i5/desktop-event-loop.png) · [Phone practice](images/batch-49i5/phone-lab.png) · [Receipt desk](images/batch-49i5/desktop-receipts.png) · [Conflict](images/batch-49i5/phone-conflict.png).

49K–L must isolate learner builds and browser execution with bounded resources, denied network and fresh storage, verify unseen behavior and keep assistance separate. Next.js rendering and caching are conceptual. Cross-browser, assistive technology, real identity-provider and deployed performance checks remain open.

## 49J adaptive planning

Previously Today chose a Tutor card while Learn, custom sessions and Planner each selected their own next work. [Daily projection](../src/api/career/adaptive.ts) now joins the existing topic, practice, calendar, session and position records for Today, Tutor and Planner. Learn uses the same prerequisite graph and priority ordering. Daily choices are read-only. Explicit preferences and deferrals use the existing revisioned career journal. The private home response carries this projection without an extra Today fetch. No remote AI or code runner.

- The [course order](../src/api/learning/courseOrder.ts) starts at Java foundations and prioritizes backend work before operations and frontend. A chosen subject brings forward its missing prerequisites. Diagnostic placement uses existing unseen checks. A product target within six weeks increases interview priority. The longer horizon labels the next stage. Dates are planning targets only.
- The Planner calendar determines the civil day. 49J.2 defaults new unconfigured calendars to Asia/Kolkata. Explicit zones, including UTC, remain in force. Weekly rules, blackouts and exceptions constrain remaining windows. With no rules, Today offers flexible time within the daily limit. A temporary cap supersedes weekend and weekday limits. Confirmed bookings count once. Confirmed unbooked Tutor steps consume their estimates. Other time spent outside sessions is unknown.
- Active sessions and confirmed bookings take precedence. Remaining suggestions combine continuation, repair, retrieval, new material, parallel DSA and application. Fit up to six distinct families into available gaps. Short days rotate eligible categories and long queues rotate across dates. Missed days add no debt. Skip or defer hides suggestions without altering eligibility. A learner may choose any listed step.
- Only existing protected first responses support independent evidence. A visit is a start, a written submission is practice, and a match requires both parts unaided. Assisted and incorrect work can trigger a changed case. A due delayed attempt takes precedence over a withheld repair. Retention uses the existing seven-day gate. Exhausted variants provide practice only. Weekly evidence describes the last seven local dates. Project declarations, communication attempts, execution and transfer remain distinct.

**Examples.** A synthetic learner with a due Java check, a scope repair and SQL practice available received the following on 2 November 2026. The supplied DSA choices took 8 and 20 minutes. Unused time is intentional.

| Budget | Suggested sequence | Planned |
| --- | --- | --- |
| 5 | Delayed Java check | 5 |
| 15 | Interview answer, scope repair | 15 |
| 30 | Scope repair, delayed check, reference copying, DSA trace | 23 |
| 60 or 120 | Same four steps plus a Java exercise and relational SQL | 56 |

[Simulation tests](../tests/adaptive.test.ts) used 42 calendar days, three and ten missed days, 45 overdue checks and budgets from 5 to 120 minutes. Across 29 active days there were 31 revision slots, 3 fresh repairs, 23 learning, 23 DSA, 16 interview and 23 practice slots. These are suggestions with a fixed backlog. A separate 28-day run saved a synthetic independent match each day and exactly 21 delayed matches became eligible and were submitted. No over-budget day or duplicate family occurred in these fixtures.

[Browser journey](../tests/adaptive-browser.mjs) used isolated MongoDB, desktop and phone contexts. Verified Today, keyboard launch, Tutor, assisted miss, interrupted local draft, mobile repair, stale override rejection, shared budget, practice history, delayed lock and synthetic time shift, priority change, weekly review, axe and v5 preview. A separate backup round trip preserved the journal. 869 regression tests passed. The eight adaptive tests passed again with the backup assertion. Product, Tutor, Planner recovery, loading, 249 routes, desktop and phone HashMap, content checks, lint, typecheck and production and theory builds passed.

[Desktop Today](images/batch-49j/desktop-today.png) · [Tutor](images/batch-49j/desktop-tutor.png) · [Repair](images/batch-49j/desktop-repair.png) · [Phone Today](images/batch-49j/phone-today.png) · [Feedback](images/batch-49j/phone-feedback.png) · [Weekly review](images/batch-49j/phone-planner.png)

### 49J.2 closure matrix

| Requirement | Delivered and checked | Boundary |
| --- | --- | --- |
| 1. Shared decisions | [Daily candidates](../src/api/career/adaptive.ts) feed [Tutor and Planner](../src/api/career/alignment.ts). Learn, Revision, Practice and Knowledge request the same decision on disclosure. Each step has a reason, time and outcome. Tests compare custom Java, default, reserved and deferred choices. | Explicit modes, focused diagnostics, fixed sessions and DSA review rules take precedence. A block reserves time, not completion. |
| 2. Teaching | [Coaching](../src/theory/coaching.ts) opens on demand across 11 subjects. Automated checks cover 249 technical explanations, Hinglish explanations, worked flows, mistakes, comparisons, interview prompts, references and activity links. 235 use narrated sequences and 14 use shorter explanations. [132 additional comparisons](../src/theory/teachingChoices.ts) replace reused conclusions. | Coverage checks presence and routing. Authored material varies in depth. The references come from the existing course. No generated grading or external tutor service. |
| 3. Recovery | [Diagnostic probes](../src/api/learning/recovery.ts) distinguish HashMap equality from key mutation, proxy calls from commit scope and N+1 association traversal from fetch timing. A single miss allows diagnosis. Repeated difficulty can suggest one prerequisite. A React effects → state → prerequisite journey returned through the trace, variation and independent check. | Suggestions are hypotheses. An unaided match offers cancellable automatic return. Manual return remains available on mismatch or exhaustion. The bounded detour trail is per tab. Synced position and step drafts keep their existing scopes. |
| 4. Depth | Check-first option, examples, traces, implementation and debugging prompts, changed cases, project follow-ups and delayed checks reuse course gates. A missed delayed response after successful repair revoked retention in the fixture. | No new credit for repeating a case. Topics without an unused eligible case offer practice or rehearsal only. |
| 5. Readiness | [Ten areas](../src/api/career/readiness.ts) show families or DSA occurrences, recent activity, unresolved signals, independent and retained evidence, remaining work and next links. The incident fixture counts two flagged responses in one FDE family as one weak family with zero checked matches. An empty DSA history stays unknown. | Subjective answers, author tests and reported work confer no verified execution. Runner receipt type only. No hiring or compensation predictions. |
| 6. Planning | Weekday windows, exceptions, weekend capacity, dated overrides, bookings and the nearest target inform feasibility. Weekly reflection separates misses, assistance and delayed matches. The core estimate allows ten minutes per outstanding objective and five per due or weak item. | This lower bound excludes variable implementation, projects, DSA and interview practice. Keep 2027 product preparation separate from the 2030 development horizon. |
| 7. Calendar and recovery | Kolkata Sunday/Monday rollover, New York travel, earlier interview, explicit UTC windows and DST tests. [Chrome journey](../tests/adaptive-recovery-browser.mjs) covers device competition, offline save, comparison, deliberate replacement, lost response, replay, session expiry, fresh browser with persisted storage and v5 apply into a separate empty replica database. | Authentication is needed to reopen. Pending edits live in scoped device storage. A new server revision requires explicit resolution. An independently seeded destination rejected conflicting identities. |
| 8. UX and performance | One Today action, expandable help, keyboard navigation, axe checks on the adaptive region, 1366 desktop, 820 dark tablet, 390 phone and 410 CSS pixels with doubled root text. See measurements below. | Reflow and semantics checks do not establish native browser zoom or human screen-reader acceptance. |
| 9. Verification | [Deterministic tests](../tests/adaptive.test.ts), protected attempts, Java, Knowledge, Planner, DSA, Practice Hub, route and restore journeys. | Synthetic time and responses cannot establish actual long-term retention. |
| 10. Release | Local production builds only. No infrastructure purchase, deployment or production write. | Owner walkthrough and release authorization remain separate. |

**Examples.** A new learner's 30-minute Today starts with five minutes of Java values and references followed by a DSA problem. A five-day synthetic week with 07:30–08:00 IST windows and a 20-minute cap reserved one introductory step per day in Java, relational keys, processes, network layers and URLs. The fixture has no DSA rows. Recompute after each check. With an overloaded queue and 15 minutes, the first simulation offered revision, repair and new learning.

**Simulation.** The updated six-week run skipped three days and then fourteen days. Across 25 active dates with 45 overdue cases it offered 27 revision, 3 repair, 20 new, 20 DSA, 14 interview and 19 practice slots. No duplicate family or budget overflow appeared. A separate mixed run covered 21 topics, 3 misses, 4 assisted checks, 4 repairs and 13 delayed submissions with skipped sessions. In-process daily computation over its 25 dates took 2.62 ms median and 3.28 ms p95 in a standalone run, excluding I/O. The four-week run retained 21 eligible delayed matches from 28 first matches. These samples show category rotation, without proving fairness for every possible schedule.

**48F measurements.** The retained [benchmark](verification/batch-48c/benchmark.mjs) ran with Node 22.24.0, Chrome 159.0.8154.108 against .107, 938 problems, zero initial activities and growth fixtures of 12,000 activities and 85 notes. The first 49J.2 production build passed 452 journey, 85 row and 10 native Home observations with no failed samples. Median/p95 first rows in ms were 113/117 desktop, 109/115 tablet and 838/842 slow phone. The 45-cycle simulated clock probe finished with no page errors, pending API calls or hidden requests at either probe. Both offline recoveries passed. Slow-phone cold startup rose from 3985/3988 to 4495/4509 ms. A first split delayed Notes and Analytics, so the final build keeps them immediately available and loads exercise metadata with the course. Measurements are local, with overlapping test traffic. Desktop, tablet and long-session figures precede the last bundle split.

The final slow-phone rerun passed 130/130 observations across five samples. Signed-in cold median/p95 reached 3997/4008 ms with four API reads each time, 459,826 JS bytes and 614,548 total bytes against 454,231 and 601,012. Tutor took 828/846 ms, DSA 109/111 ms, Notes 30/47 ms and Analytics 214/217 ms. Returning to Today still rose from 195/202 to 300/302 ms with 7,704 versus 1,637 transferred bytes. Revisit the expanded decision payload before release. Median blocking was zero on cold startup and 5 ms on DSA entry.

**Final checks.** The disposable replica suite passed 875/875 with zero skips. All 249 course routes and both desktop and mobile HashMap journeys passed. The keyboard test matched the daily destination and title on all four contextual surfaces. Nested return, cross-device Java repair, offline conflict, fresh Chrome recovery, second-database restore, DSA desktop/mobile/tablet and offline restart passed. Knowledge, core foundations, Tutor, Practice Hub and legacy product journeys passed during integration. Content check, theory build, lint, typecheck, API and web builds passed. The additional standalone 49D position browser rerun could not start because automatic approval review hit a usage limit. The scoped position and concurrency regression tests passed. Remaining checks include native 200% zoom, human screen-reader review, an open-tab midnight transition, direct interruption during a nested recovery on another device and the combined pin, resize and mid-session rest scenario.

[Desktop](images/batch-49j2/desktop-today.png) · [Tutor](images/batch-49j2/desktop-teaching.png) · [Phone](images/batch-49j2/mobile-today.png) · [Conflict](images/batch-49j2/mobile-conflict.png) · [Dark tablet](images/batch-49j2/tablet-dark.png) · [Large text](images/batch-49j2/large-text.png)

**Mandatory 49K–L.** Start with an authenticated submission queue and a separate, disposable sandbox per attempt. Pin the JDK and test edition, deny network and host credentials, bound CPU, wall time, memory, processes, storage and output. Verify containment, cancellation, reset, hidden-test privacy and replay protection before accepting authenticated verifier receipts bound to owner, attempt and source version. Record assistance separately. Require fresh independent and delayed evidence. Extend the same controls to disposable SQL, Spring Boot and FDE tasks.

## 49K.1 · Local Java execution

[Setup, trust boundary, reproduction and screenshots](java-execution.md) · [Coverage by ID](java-execution-coverage.json). Eleven Java 21 pilots share the authenticated workspace, versioned Practice Hub and v5 backup. Learn, Practice, Knowledge, completed interviews and Two Sum open the lazy editor. The daily plan and tutor surface implementation results and repeated misses. Protected passes, recorded help, regional transfer practice and delayed mastery remain distinct.

| Evidence | Scope |
|---|---|
| Learner path | Desktop invoice totals and dark mobile Unicode went from wrong to sample pass to protected pass, history, restore and undo. Authenticated submissions also rejected and then accepted retry keys, regional imports, payroll, packaged delivery fakes, exception wrapping, JUnit budget, concurrent stock, seat reservations and Two Sum. |
| Verification | 879/879 tests on a disposable replica, 249 curriculum routes, full desktop and phone HashMap journeys, DSA desktop/tablet/phone and restart, Java author fixtures, coverage checks, lint, typecheck, web/API and theory builds passed. Docker checks distinguished compile, runtime, timeout, memory, output and cancellation. |
| Recovery | Tablet offline conflict, stale writes, duplicate operations, assisted credit, cross-context source and separate database restore without transferable credit. Worker queue overflow, disconnect, forced restart and automatic removal checked locally. |
| Runtime | Cold sample including worker startup 1,251–1,272 ms, warm sample 746–769 ms. Docker reported 24.88–24.97 MiB during two waiting JVM samples, with a 320 MiB cap. Peak and host memory remain unmeasured. Editor 162.22 kB gzip deferred until opened. Workspace chunk 78.84 kB gzip versus 77.68 previously. |
| Inventory | 2,035 indexed questions minus 34 aliases plus 66 Hub items and 721 DSA addresses across 938 placements give 2,788 identities. 11 ready, 875 need contracts, 42 need protected cases, 531 subjective, 1,329 unsupported by this runtime. |
| Limits | Local single-owner trust, no multi-tenant certification. No proof of authorship, exhaustive race safety or subjective quality. Unrecorded public practice help remains possible. Test real devices and assistive technology. Reopen a saved exercise to continue. Browser drafts require a loaded editor. History has a hard quota. |

## 49K.2 · Java and OOP implementation

[Setup, recovery, measurements and screenshots](java-execution.md) · [All 671 item decisions](java-execution-coverage.json) · [49 objective paths and prerequisites](java-coverage.json).

| Module | Questions | Distinct coding items | Additional tasks |
|---|---:|---:|---:|
| Java values | 54 | 5 | 3 |
| Strings | 28 | 2 | 0 |
| Collections | 238 | 11 | 2 |
| Runtime | 135 | 8 | 0 |
| Production | 66 | 10 | 1 |
| OOP objects | 43 | 4 | 0 |
| OOP contracts | 8 | 1 | 0 |
| OOP design | 99 | 10 | 0 |
| Total | 671 | 51 | 6 |

Java/OOP rose from 9 to 51 executable coding items across 49 objectives and 355 question families. The remaining questions comprise 200 predictions or diagnoses, 237 subjective responses and 183 assessment, engineering or revision prompts with existing engines. No chapter-only demonstration enters the question count. The six new tasks share related prompts and do not increase those totals. Across subjects, 11 ready became 53, all 42 pending Java adapters gained tests and 92 Java debugging prompts were reclassified from the old 875 contract estimate. The 34 aliases and 938 DSA placements still resolve separately from distinct items.

**Verification.** 880/880 tests passed on a disposable replica and 249 course routes passed. All 59 contracts rejected incorrect attempts and accepted corrections through authenticated requests, including the two earlier LLD and DSA pilots. Desktop and mobile exercised the editor directly. All 51 Java/OOP launches returned to their original topics with execution offline and the worker-free draft save passed. Tablet verified recovery, focused accessibility checks and the synthetic delayed review. Java author fixtures, all DSA browser sizes and restart, content checks, lint, types, API, web and theory builds passed. Managed worker tests covered a missing Docker CLI, an absent socket, missing image, interrupted submission, restart and retry. The local engine remained running.

**Evidence.** The original exercises use fresh Java containers with behavioral checks, visible errors, post-attempt guidance and signed source history. The first independent path changes invoice summation into refund reconciliation, then a fresh till-reserve task after seven days. The delayed gate was exercised with synthetic signed dates. Source comparison, hidden inputs and local operator trust cannot prove authorship. Preserve the separate conceptual, transfer and retention gates. Archived history remains recoverable and consumes quota.

**Still open.** Extend independent and delayed coding variants beyond invoice processing. Review design and complexity manually, including concurrency guarantees, resource bounds and atomic file publication. Improve language tooling, assistive technology coverage, archival beyond the local quota and distribution security before considering hosted use. Preserve 49J.2 gaps, owner walkthrough and real delayed evidence. The 49K.2 baseline left 63 LLD coding/diagnostic candidates and 720 DSA addresses. 49L retains isolated SQL, Spring Boot, frontend and FDE environments.

## 49K.3 · Executable design and machine coding

[All 63 decisions](java-execution-coverage.json) · [149 questions, aliases and prerequisites](lld-coverage.json) · [Setup, limits, measurements and screenshots](java-execution.md#design-practice)

| Scope | Local evidence | Limits |
|---|---|---|
| 20 objectives, 149 questions | 23 pattern implementations and 23 paired repairs share 23 contracts. The 17 remaining machine prompts and the existing reservation address now cover 18 timed projects. | 25 subjective prompts and 60 conceptual checks retain their own assessment rules. A demo or repaired starter carries no independent implementation credit. |
| 59 → 128 runnable stages | 45 new base exercises, 22 customer changes and two fresh delayed tasks. All 69 rejected faulty submissions and accepted working Java. All 59 earlier contracts passed again. | 46 distinct LLD base exercises include the preserved seat extension. Refunds, meetings, board modeling and dependency scheduling are additional untimed projects. There are 93 unique execution-ready addresses across subjects plus 23 linked repairs. |
| Engineering evidence | Alternate library, stock and booking models passed. Original tests rerun with each change, subject to explicit superseded behavior. Signed receipts distinguish help, timing, change and delayed success. | Behavior cannot establish architecture quality, originality, race freedom or maintainability. Reports and defenses are self-review. In-memory receipt and inventory behavior requires durable SQL and Spring verification in 49L. |
| Recovery | Builder repair, compiler jump, timed booking reload, desktop → mobile → tablet handoff, cancellation defect and repair, version restoration, backup preview and isolated workspace restore. Worker interruption, outage, stale saves, DSA restart, legacy design and HashMap routes passed. | Simulated dates only. The local provider still depends on Docker, a Java image and a single trusted owner. Remote execution requires an authenticated provider, attestation, quotas and durable recovery. |

**Checks.** 881/881 regressions with a disposable replica, all 249 curriculum routes, 49 Java objectives and 51 worker-off launch paths passed. The author checks covered 49 Java references with 107 fixtures, 23 patterns and 16 project references. Both fresh tasks rejected early access and accepted alternate implementations after simulated time advancement. Content, coverage, lint, type checks and production builds passed locally.

**Depth still required.** Broader 49K.2 Java/OOP independent implementation, changed constraints and fresh seven-day tasks remain mandatory beyond the invoice chain. Include concurrency, I/O, collections and test design with alternate solutions and defective submissions. For LLD, only library and stock have fresh delayed coding tasks. Pattern changes are design follow-ups. The timed projects grade behavioral changes, with discussion of refactoring left to the learner. Preserve conceptual assessments and verify real delayed outcomes separately. No production competence claim.

## 49L.1 · Interactive PostgreSQL

[Runtime and screenshots](sql-execution.md) · [53 contracts, all 188 classifications and per-topic counts](sql-execution-coverage.json) · [DBMS coverage](sql-dbms-coverage.json)

- **Owner decision.** 49K.4 DSA execution expansion is postponed. The 720 remaining addresses stay in the backlog. Two Sum, external links, occurrence progress, revision and offline recovery retain their existing behavior.
- **Coverage.** Learner SQL rose from zero to 53 contracts across 25 objectives. The 34 original writing prompts have 18 query, four schema, seven transaction and five performance contracts. The 34 debugging reports and 120 reasoning prompts keep their existing evaluation. Nineteen related tasks include two changed requirements and two delayed tasks. The 108 dataset variants use synthetic data.
- **Verification.** Authenticated PostgreSQL submissions rejected defects and accepted corrections across all 53 contracts. Alternate queries, hardcoded examples, committed state, isolated roles, reset, cancellation, worker loss, schema metadata, lock waits and deadlock recovery were exercised. The measured plan changed from a sequential scan to a bitmap scan. This is data dependent. Desktop, tablet, dark mobile, keyboard, selected execution, history, offline conflicts, synchronized drafts, assisted evidence and v5 restore into a separate workspace passed. Delays were simulated.
- **Compatibility.** 885/885 regressions, 28 database fixture tests, 249 curriculum routes, all 128 Java/LLD stages, the previous SQL journey, DSA restart, coverage validation, lint, type checks and builds passed. No production changes.
- **Limits.** Sessions replay real orchestrated events. Free-form concurrent scheduling, physical durability, guaranteed plan improvements and architectural judgment are outside these behavioral checks. Two families have independent delayed SQL. Preserve the wider 49K.2 and 49K.3 assessment gaps, real elapsed retention, assistive technology review and owner walkthrough. Local execution does not establish cloud isolation. A remote provider still requires authenticated tenant binding, quotas, attestation, private storage, cancellation and recovery.

## 49L.2.1 · Executable Hibernate and JPA

[Setup, measurements, screenshots and limits](hibernate-execution.md) · [All 104 classifications](hibernate-execution-coverage.json) · [16 objectives](hibernate-coverage.json)

| Area | Delivered and verified | Still required |
| --- | --- | --- |
| Learning | 0 → 47 runnable contracts. All 18 implementation identities and 18 paired repairs retain their written work. Eleven additions cover payroll, orders, inventory, bank rollback, subscription history, reservations, JCache and four transfer or retention tasks. | Add focused inheritance, association-entity, lifecycle, proxy and batch-fetching work. Give each additional domain its own repair, change and independent follow-up. |
| Evidence | 47 authenticated reference passes, 47 defects rejected, alternate join, 4 → 1 reads, separate state comparison and cancellation. Signed transfer and synthetic day-eight retention gates for import and reconciliation. | Verify overlap and contention independently of learner coordination. Expand runtime lifecycle events, prepared-batch instrumentation, cache hit metrics and matched strategy comparisons. Observe actual learner retention separately. |
| Recovery | Cross-device source, offline divergence, explicit conflict recovery, fresh worker after cancellation, hidden-result filtering, disabled provider and separate workspace restore with foreign evidence rejected. | Exercise physical Docker interruption during a submission and long-running resource pressure. No production deployment. |
| Compatibility | 885 regressions, 28 database fixtures, 128 Java/LLD and 53 SQL contracts, 249 routes, DSA restart and three layouts, tablet axe, content validation, lint, types and production builds. | Preserve the prior Java, LLD and SQL depth backlog, external-provider limitations and all 720 postponed DSA addresses. |

## 49L.2.2 · Isolated Spring Boot and REST practice

[Setup, measurements and screenshots](spring-execution.md) · [Objective and question inventory](spring-execution-coverage.json)

| Area | Verified scope | Remaining acceptance |
| --- | --- | --- |
| Content | Classified all 30 objectives and 247 questions (54 coding, 53 debugging, 90 assessments, 31 interviews, 16 engineering, two revision, one application). Spring execution grew from 0 to 56 contracts across 18 objectives, bringing the total from 228 to 284. The 24 implementation and repair pairs link to 48 canonical questions. Four extra incident repairs and two change/delay pairs extend them. | Preserve original prompts and evidence. Executable variants cover selected behaviors. The 29 advanced families (58 briefs and investigations) in the inventory remain mandatory. |
| Runtime | Real Java 21 application, HTTP gateway and disposable PostgreSQL. All 56 correct submissions passed and 56 faulty submissions failed across the sweep and targeted reruns. An identical 409 concealed a committed debit until the transaction repair. The receipt scenario includes replay, conflict, version, cancellation, rollback and reconciliation. | Broaden configuration failures, tenant isolation, concurrent retries, resource editing and lifecycle observations. The internal walkthrough is illustrative. |
| Evidence | Two changed tasks and two delayed tasks. Verified signed eligibility with synthetic dates, isolation on restore and edited MockMvc checks on working and faulty code. Desktop and mobile repair journeys include database inspection and revision. | Authored tests are practice signals. Actual seven-day retention and broader independent transfer remain unproven. |
| Regression | All 228 earlier contracts (59 Java, 69 LLD, 53 SQL, 47 Hibernate), 885 tests, 249 routes, 68 Spring fixture tests, 28 database tests, DSA compatibility, accessibility, content, lint, types and production builds. | Keep all earlier Java, LLD, SQL and Hibernate assessment and instrumentation gaps open. |

## 49L.2.3 · Advanced Spring learner execution

[Runtime and limitations](spring-execution.md) · [29 family mappings](spring-execution-coverage.json) · [Hibernate boundary](hibernate-execution-coverage.json)

| Area | Scope | Open criteria |
| --- | --- | --- |
| Inventory | 56 → 124 Spring contracts across 30/30 objectives, 284 → 352 total. All 53 practical families have paired variants. The 247 canonical questions retain their IDs. | Behavior coverage varies by family. Keep original briefs and prior acceptance requirements. |
| Access and service delivery | Local Security filters, role and method access, expiry, CORS, CSRF, logout, ownership, secured enqueue, cache-aside, Kafka publication and duplicate processing. | External OIDC, distributed coherence, atomic relay recovery, cluster failover, integrated receipt and inventory workflow. |
| Runtime and operations | Database barrier for overlapping requests, controlled slow HTTP peer and counted retries, bounded queue and pool exercises, readiness and drain switches. | Independent lifecycle, JDBC batches, pool, L2, JVM and trace measurements, verified overload, fleet rate limiting and multi-version deployment. |
| Evidence | Five new signed change and delayed pairs. Guided repairs and test runs remain practice. | Observe actual delayed retention. Expand independent diagnosis and domain-specific changes. |

[Verification and screenshots](spring-execution.md#verification-and-measurements) cover 68/68 new authenticated passes and 68 observed starter failures, all 284 earlier contracts across runs and retries, 885 regressions, 249 curriculum routes, DSA recovery, tablet accessibility, 68 Spring and 28 database fixture tests, content validation, lint, types and builds. Independent schedule checks used synthetic dates. No deployment.

## 49L.2.4 · Integrated backend verification

[Closure matrix, setup, measurements and evidence](backend-closure.md) · [Spring contracts](spring-execution-coverage.json) · [Hibernate observations](hibernate-execution-coverage.json)

| Scope | Implemented | Evidence boundary |
| --- | --- | --- |
| Java → SQL → Hibernate → Spring | 59 Java, 69 LLD, 53 SQL, 47 Hibernate, 127 Spring contracts across existing identities | 355 executable contracts including guided work. No inference of mastery |
| Receipt and inventory | Guided checkout, independent five-unit buffer and delayed stock return. 15 linked investigations | Real HTTP, SQL, cache, broker and committed offset checks. Synthetic payment, interruption and notification effects |
| References | Lifecycle, batches, matched fetching, L2, two Redis clients, retained broker restart, local OIDC | Single-host fixtures. Learner JVM internals, hosted identity, distributed coherence, failover and multi-version deployment remain open |
| Reliability | Shared admission per launcher, cancellation and isolated recovery | No multi-host scheduler. Browser execution and full-stack grading still mandatory |

## 49L.3 · Isolated frontend and connected engineering

[Local setup, measurements and screenshots](frontend-execution.md) · [Execution inventory](frontend-execution-coverage.json). All 14 original write/debug pairs share their existing identities. Learner execution increased from 0 to 38 contracts across 21 of 24 frontend objectives. The question bank remains 125. Testing has externally graded examples. Next.js client routing uses browser history, while rendering and caching stay conceptual.

- Project Studio connects four React assignments to disposable Spring Boot and PostgreSQL. Verified synthetic session expiry, invalid input, paging, versioned edits, conflict recovery, replay and committed state. The supplied service is separate from learner-authored clients.
- Assistance, public interactions and independent submissions remain distinct. Three changed assignments lead to gated seven-day follow-ups. Synthetic timestamp tests verify enforcement only. A passing fixture gives no evidence of actual learner retention.
- Final synthetic verification passed all 393 contracts (59 Java, 69 design, 53 SQL, 47 ORM, 127 Spring, 38 browser), 891 regression tests with zero skips, 249 curriculum routes, desktop and mobile course journeys, tablet workspace axe, DSA offline restart, backup isolation, lint, typecheck, content validation and production builds. Interrupted groups were rerun. No matching disposable containers remained.
- The follow-up criteria are tracked below. External infrastructure and cloud readiness remain open.

## 49L.3.2 · Frontend practice and recovery

[Setup, measurements, limitations and screenshots](frontend-execution.md) · [Execution matrix](frontend-execution-coverage.json). Retained all original identities. The bank now has 128 frontend questions including three new decision scenarios, 52 executable contracts and seven changed/delayed chains. Each of the 24 objectives links to at least one practical task. Existing prerequisites and learner evidence remain intact.

| Requirement | Local evidence and boundary |
|---|---|
| Preview and resources | Isolated session, stateful input, debounced saved edits, CSS swap, keyboard and accessible text output. Admission preemption, idle reclamation, cancellation, renderer failure and clean restart tested. Protected submissions always start fresh. |
| Learner testing and profiling | Two Playwright test plans against healthy fixtures and eight defects. Measured 600-row workload with draft edits, price revisions and a context change. Test design and component behavior are separate evidence. |
| Full stack | Seven connected assignments including partial failure, slow delivery, lost response after commit and client abort. Read back the database separately. Suitable for 49M.1 customer diagnosis and explanation. |
| Next.js | Real pinned export of shared layout and dynamic product routes. Learner work covers the client boundary. Request-time rendering, streaming, hydration and server invalidation still need their own environment. |
| Continuity and assessment | Practice links open the correct result page. Interview scenarios cover focus, tests, rendering and races. Seven-day gates use synthetic aged evidence. Actual delayed learner competence remains unobserved. |
| Accessibility | Keyboard, touch, reduced motion, dark mode, focus return, long files, axe and compact layout tested. Headless Chrome did not change native zoom. Manual 200% zoom, real screen readers and another engine remain required. |

**Verification.** All 407 contracts passed in the combined runs, including 355 existing backend contracts on the isolated baseline copy and all 52 browser contracts on the final pinned worker. The 900 regression tests passed without skips, along with 249 curriculum routes, desktop/mobile course journeys, DSA offline restart, backup isolation, content checks, lint, typecheck and production builds. Alternate implementations passed for the 14 new assignments. The final cleanup check found zero matching exercise containers. Three warm interactions fell from 5.97 s to 638 ms. Connected cold preview still took 4.34–4.85 s in the benchmark.

## 49M.1 · Customer engineering in Project Studio

[Learning path and acceptance](fde-learning-path.md) · [Coverage by contract and topic](fde-coverage.json) · [Desktop](images/batch-49m1/discover-1366.png) · [Tablet](images/batch-49m1/discover-820.png) · [Phone](images/batch-49m1/change-390.png)

| Evidence | Delivered and remaining limits |
| --- | --- |
| Discovery and delivery | Seven short lessons and ten synthetic engagements across eight milestones. Three link to executable assignments. Seven are guided investigations. First questions select stakeholder objections. Nine mapping branches, timed and untimed modes, private changes and a separate written transfer after seven days. |
| Implementation | Existing signed, per-exercise evidence and original independent change and revision gates. [Desktop](images/batch-49m1/desktop-evidence.png) and [phone](images/batch-49m1/mobile-evidence.png) linked React tests checked HTTP, session isolation, stale write, replay and committed PostgreSQL state with supplied services. The learner-owned single-stack release and rollback remain open. |
| Assessment | Asked areas and decisions stay distinct from passing code. Self-review covers impact, architecture, communication, changed scope, incident handling and technical defense. Tutor activity remains ungraded. No mastery from a template, synthetic aging, model simulation or a Python trace. |
| Runtime sweep | 407/407 engine-qualified contracts reconciled against the current catalogs on an isolated copy of the 49L.3.2 baseline. Java 59, LLD 69, PostgreSQL 53, Hibernate 47, Spring 127 and browser 52. Two bounded lanes, no residual matching containers. The two connected FDE journeys used the updated app. |
| Verification | 905 regressions with zero skips, 249 course routes, desktop and phone course journeys, DSA recovery after offline restart, three-width Chrome and axe, keyboard entry, dark phone, two-context draft sync, deadline and disclosure checks, v5 restore and repeat, content validation, lint, typecheck and production builds passed locally. |

## 49M.1.2 · Connected delivery

[Closure and limits](fde-closure.md) · [Coverage](fde-coverage.json) · [Desktop](images/batch-49m12/stack-1366.png) · [Phone](images/batch-49m12/stack-390.png)

Inventory and receipts support learner Java, JPA, migration, React and runbook files in one versioned notebook. Synthetic submissions verified rejection, changed behavior, database backfill, transactional DDL rollback, failed dispatch recovery, earlier receipt API reads, replay, session expiry and an artificially aged return-credit transfer. The JPA alternative passed after cancellation. A foreign restore recovered files without credit.

All 407 existing contracts passed across two bounded lanes with no missing or duplicate engine-qualified IDs and zero matching residual containers. 906 regressions, 249 routes, DSA offline recovery, Studio cross-device edits, three viewport journeys, scoped axe, lint, content checks, typecheck and application and theory builds passed. Synthetic delivery results confer no learner mastery.

## 49M.1.3 · Independent support delivery

[Closure evidence and screenshots](fde-closure.md) cover gated discovery, two signed connected applications, assertion grading, application rollback on the same database, five worker interruptions and release-bound handover. The original 407 contracts and two new assessments passed locally, alongside 908 regressions and 249 routes. Scoped assertion coverage and synthetic recovery establish platform behavior. Human judgment, independently observed transfer and actual seven-day retention remain open.

## Boundaries and next work

The existing private workspace has one authenticated owner per database. Sync happens at supported navigation boundaries and on reconnect. A device must reconnect and authenticate to reopen the app. Offline typing requires an already loaded activity. The pointer does not include playback seconds, unsaved answers or arbitrary widget state. Separate engineering labs and episode players keep their own checkpoints. Retest the final release build under M02 and complete the owner walkthrough.

Next recommended is the **comprehensive educational audit**. Use the [FDE closure matrix](fde-closure.md) to separate executable coverage from competence. Require observed independent delivery, operator review and an elapsed seven-day check. Carry the [frontend follow-up checks](frontend-execution.md#remaining-acceptance) into release acceptance. Complete **49M** educational depth and prerequisite checks, independent transfer and delayed observations, FDE practice and M02. Carry forward the [remaining backend requirements](backend-closure.md#remaining-requirements) and all 720 postponed DSA addresses. Estimate 2–5 focused integration batches excluding exhaustive exercise authoring, external infrastructure verification, elapsed retention windows and postponed DSA work.
