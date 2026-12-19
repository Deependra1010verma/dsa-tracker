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
| D01 | 49D | Pending | Sync confirmed position and return context across sessions. Preserve filters on Back, local drafts, notes, bookmarks, question and attempt pointers | Learn, trace, practice, transfer, timed interview and review across refresh, sign-in, second device and unavailable editions |
| D02 | 49D | Pending | Preserve records on stale update, retry and offline recovery | v1–v5 synthetic backup, rollback and conflict matrix |
| E01 | 49E | Pending | Add a reported Java build with five key behaviors and a changed constraint. Label exact reuse and offer a fresh repair after missed checks | Equal keys, collisions, tenants, duplicate retries, edited display name, three follow-ups and delayed owner walkthrough |
| F01 | 49F | Pending | Central Practice Hub and shared review over Java, transfers, Career, interviews and labs. Keep DSA queue accessible | Due, missed and attempted filters, search, prior answer within three actions, schedule, confidence, mistakes, bookmarks, help state and distinct attempts |
| F02 | 49F | Pending | Label synthetic items, repeats, changed inputs and verified company sources. Keep private reports private | Check source, role, dates, relationship and disclosure per surface. No inferred employer claims |
| G01 | 49G | Pending | Align Core Java, OOP and Collections and simplify duplicate navigation while preserving legacy scope | 40 objectives, 22 lessons and attribution differences, replay 169 exercises and 111 capstone items |
| H01 | 49H | Pending | Complete SQL, Hibernate and Spring request-to-query path and exits | 70 objectives, joins, N+1, ownership, validation, rollback, retry and query budget |
| I01 | 49I | Pending | Extend content and exit checks to OS, networks, LLD, HLD, operations and frontend | 129 objectives, five paths, 239 legacy links and no filter mismatch. Exercise concurrent claims and end-to-end delivery |
| J01 | 49J | Pending | Tutor and Planner recommend one reasoned action or explain no fit. Respect calendar, DSA time, fixed due gates and skip | Fresh, interrupted, overdue, assisted, missed and retained fixtures at 5/20/45 minutes, no duplicate reminders |
| K01 | 49K | Pending | Optional isolated Java execution with distinct verified and reported results | Correct and failing submissions, timeout, memory/process/output bounds, clean reset, no private files or network, manual fallback |
| L01 | 49L | Pending | Reuse isolation for disposable SQL and Spring/Hibernate integration tasks | Two identical resets, reject faulty joins, N+1, partial commits and duplicate retries. Keep offline alternatives |
| M01 | 49M | Pending | One customer-facing project from discovery to demo and handover. Assess engineering and communication separately | Clarifications, permissions, metric, API, schema, cost, assisted patch review, unaided baseline, changed requirement, incident update, mitigation and rollback |
| M02 | 49C–M | Pending | Preserve Batch 48 budgets, DSA presentation, old links, private projections, backups and recovery at every release gate | Matched 48F profiles, ≤4 Today reads, phone DSA p95 ≤1 s, zero hidden polling and retention check. Owner acceptance and deployment authorization separate |

## HashMap contract

Open **Learn → Core Java → Collections → HashMap lookup and collisions** or search Learn for **HashMap**, **hash keys** or **equality**. The lesson starts at `#learn/topic/java:equality/overview`. **All steps and related practice** lists requirements and extensions. The original Theory curriculum and Study steps remain under Study tools. The ordered foundations are `java:types` → `java:generics` → `java:collections`. Object contracts are an optional reference. Comparator contracts follow HashMap.

- `java:equality` links to the three `java-equality@1` stages, the key experiment, Watch, Explore and the five-chapter trace. The first six exercises each require one saved attempt at any supported seed. The rubric is optional. Practice includes wrong and ungraded responses.
- The Collections bank keeps four bindings. `q1ebfsaj` and `qv5o2hx` reuse hash-contract seed 0 and collision-invoices seed 2. `qd7knvu` and `q64h6rv` remain separate. The bank owns selection and disclosure. Career practice and interview rehearsal remain optional.
- Completion requires the listed practice and one unaided match on both choices of a first `flow.keys@1` response, initial or delayed. Two such matches at least seven days apart provide retention evidence. This measures those checks only. A missed or assisted answer remains recorded. Repetition, visits, reveals and learner reports cannot satisfy the check.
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

## Boundaries and next work

Learn requests a compact progress summary. Outside HashMap, completion uses the topic’s protected case pair. The other 21 written Java lessons keep their own histories. Isolation playback, timed interviews and engineering labs retain their existing workspaces. Further alignment covers Java, OOP and Collections in 49G, SQL, Hibernate and Spring in 49H, and systems, networking, design, operations and frontend in 49I. A browser-scoped cursor stores a title and route. Chapters and drafts retain their existing scoped slots. A confirmed record can travel across devices independently of that cursor.

**Missing content** includes a fresh repair if both checks are exhausted, the five-behavior key build and a reviewed change of constraint. **Missing capabilities** include synced continuation, unified practice and review, per-item provenance curation, and isolated execution. Keep these rows open through the owner and performance gates. Next is 49D for synced position, return context and recovery. Estimate including optional execution is 10 batches (49D–49M), roughly 12–16 focused prompts.
