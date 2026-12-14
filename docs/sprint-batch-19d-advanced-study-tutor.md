# CareerOS · Batch 19D · Advanced Study Tutor

14 December 2026 · Local engineering verification complete. Owner review and independent release verification remain open.

**The 20-minute deadline defect is corrected.** With an interview two days away, the original empty-history fixture now gets a 15-minute explanation of a technical disagreement and five minutes on atomic transactions. Without a date it still gets collection selection, atomic transactions and message queues. A learner selecting Java instead gets a 15-minute Core Java rehearsal with five minutes for review.

[18 audit](sprint-batch-18-original-vision-audit.md) · [19A pilot](sprint-batch-19a-visual-learning-pilot.md) · [19B patterns](sprint-batch-19b-dsa-pattern-intelligence.md) · [19C completion](sprint-batch-19c-dsa-intelligence-completion.md) · [59 requirements](careeros-original-requirements-matrix.md) · [Remaining acceptance and implementation briefs](careeros-remaining-completion-roadmap.md)

## Daily use

Run `npm run dev:workspace` from the project root. Use the local address printed by Vite and sign in. Choose **Study Tutor**. Choose a duration and context, then open **Goals and priorities** if this session has a particular subject. **Weekly goal, availability and interview date** shows the study target, recorded activity, calendar capacity and date editor. Career profile and active application dates are also considered. Clearing a study date leaves those career records intact.

Open the activity directly or start a session to track the sequence. After an outcome, return to Tutor and confirm it. Pause if interrupted. **Adjust session time** takes a new total including existing completed and skipped estimates. Preview, keep the current plan or explicitly accept. Use Planner for changes to confirmed appointments. Stop the local launcher with Ctrl+C. Protocol 5 protects the changed Tutor response and session actions. Refresh after an update. If the versions still differ, stop and rerun the same command.

## Defect reproduction and correction

Before editing the engine I replayed the [Batch 18 near-interview comparison](sprint-batch-18-original-vision-audit.md) on 13 December 2026 at 09:00 UTC, Asia/Kolkata study calendar, empty problem, Java, theory and interview histories, weekly goal 5, graphs-dp focus, short saved preference, explicit 20 minutes, balanced goal, focused context and unrestricted subject/mode. The only variable was an empty interview date versus 15 December. I passed the ranked cards through the original mixed-fill call. [Permanent regression](../tests/tutor-planning.test.ts) also checks ordinary focused selection.

| Input | Original result in order | Corrected result in order |
| --- | --- | --- |
| Empty date | Java collection choice 10, atomic transactions 5, message queues 5 | Same three activities |
| Two days | Same three activities, zero eligible interview cards | Technical disagreement 15, atomic transactions 5 |
| Two days in the seeded Chrome workspace | Separate browser control with no date led with bookmarked 3Sum for 20 | Technical disagreement 15, atomic transactions 5 at both widths |

The date was stored correctly. The old engine read the study preference, gave a 12-point ordering bonus within 14 days and generated a 30-minute problem-solving diagnostic. Filtering by available minutes removed that candidate before ordering could help. Java rounds required explicit interview context. There was no shorter prompt and career dates and planned days had different paths through recommendation selection.

[Planning](../src/api/tutor/planning.ts) resolves the nearest valid non-past date from preferences, an active profile or a non-archived application, excluding rejected, withdrawn and offer states. Ties use the source label. Only the selected date, relative days and source type are needed in the Tutor. The [engine](../src/api/tutor/engine.ts) now creates feasible alternatives before enforcing the cap. The [Planner](../src/api/career/routes.ts) evaluates deadlines for each proposed day and checks them again at confirmation. A date outside the next fortnight remains visible. No interview is inferred from a milestone or a role.

## Learner state and recommendation policy

The authenticated [workspace projection](../src/api/index.ts) combines the existing learning records, latest activity per occurrence, recent solve/review events and replayed career journal. The engine reads this snapshot. It writes no assessment, revision or calendar data. [Activity links](../src/api/tutor/activity.ts) match source identifiers and timestamps within the assigned interval. A session completion records a plan decision. The original assessor owns the answer.

| Evidence | Permitted use and boundary |
| --- | --- |
| Historical status, activity, bookmark, revision date | Continue a topic, revisit a flag or offer recall. A missing assessment leaves present competence unknown. Keep duplicate occurrence histories separate. |
| Quick Log, confidence, hints, labels, review outcomes | Record learner claims with provenance. Only repeated supported labels trigger specific recurrence exercises. A wrong answer alone gives no algorithm diagnosis. |
| Provider observations | Count explicitly verified observations separately. Following a link or typing a verdict provides no independent provider verification. |
| Blind selection, mixed result, approach, exposure, help and stage | Use scored parts, order and actual eligibility. Preserve the first response. A successful unfamiliar or delayed check supports a new test on the original problem. |
| Lesson viewing, simulations, protected recall, transfer and delayed checks | Distinguish exposure, prediction, fixed-response comparison and retrieval. A pilot submission and confidence alone award no independent check. |
| Interview sessions, written responses and saved rounds | Resume unfinished work, debrief a submission or revisit a specific scored miss. Free text remains ungraded. A saved round matches its own later answer. |
| Goals, availability and history gaps | Choose relevance, cap suggestions and offer a short return after at least 14 elapsed days since recorded study. No timestamp means no inferred break. |

**Ordering is deterministic for a fixed snapshot, calendar, clock and settings.** The priority rules are product choices. No readiness probability is computed.

1. An active session retains its agreed sequence. For new suggestions, an explicit subject takes precedence over a mapped learning goal, career priority, earliest open subject milestone and first supported role-template subject. The session context takes precedence in ordering, so DSA or revision can override Java. A deadline can stay visible while another explicit priority leads.
2. Generate specific candidates from the evidence. Exclude items over budget, repeated targets already handled today and set-aside suggestions. Later evidence can reopen a target. Preserve pending activities. Limit repeat short interviews in ordinary untargeted sessions.
3. Within context and subject matches, prioritize unfinished imminent rounds and applicable rehearsals today through day two, then due retrieval. Days three through seven share priority with recurring repairs. Days eight through fourteen receive a smaller preference. Beyond that horizon ordinary study priorities apply.
4. Within a group the existing ordering weights favor due checks, practice, continuation and reinforcement over generic exploration. Goal, mode, gap, weekly progress, topic preference and recent work refine ties. Use earliest due date, otherwise more recent evidence, then a stable key. The weights are inspectable in the engine.
5. [Plan assembly](../src/api/tutor/contract.ts) allows up to six distinct targets and one interview per generated plan. Mixed mode reserves room for DSA, Theory Studio and an interview when a combination fits. It then seeks variety. An earlier implementation admitted Java and DSA alongside a long interview and dropped Theory Studio. The 60-minute regression now requires all three areas.

## Time, weekly planning and deadlines

The paired deadline fixture exercised 88 combinations of eleven budgets and eight date offsets, yesterday, today, tomorrow, two, seven, fourteen, fifteen and forty-five days. All totals stayed within budget. Negative dates expired. The two-day result on an otherwise empty account follows.

| Available minutes | Suggested estimates | Planned minutes |
| --- | --- | --- |
| 5 / 10 / 15 | One appropriately sized written or spoken explanation | 5 / 10 / 15 |
| 20 | One prompt and one short concept | 20 |
| 30 | Problem-solving round with a 25-minute timer and review time | 30 |
| 45 | Full rehearsal, Java diagnostic, one concept | 45 |
| 60 | Full rehearsal, Java diagnostic, four short concepts | 60 |
| 90 / 120 / 183 / 240 | Same six useful items for this sparse account | 60 |

These are estimates. A short written question uses an untimed Interview Lab prompt with a suggested breakdown. The 15-minute version allocates three minutes to framing, eight to answering and four to challenging the answer. A DSA opening uses a five, ten or fifteen minute timer and leaves omitted items unanswered. A short plan explains that the 30-minute round needs a longer block. The learner can choose a custom whole-minute budget from 5 to 240, including 17 minutes in the existing browser test. Actual elapsed learning and available time can differ.

The weekly count follows Monday-based solves and reviews, deduplicated by local date, event kind and occurrence. Revisit-only events do not advance it. The rolling seven-day view uses Planner's time zone, weekly study windows, office or rest exclusions, exceptions, blackouts, confirmed blocks and daily cap. Separate gaps may require separate sessions. In the fixed test 120 window minutes less 30 protected and 20 booked left 70 open. A spring-forward 01:00–04:00 window in New York yielded 120 actual minutes. Another test moved a 15-day deadline inside the horizon on the following planned day and excluded an elapsed date. No default work schedule is assumed.

## Fourteen learner scenarios

[Disposable scenarios and assertions](../tests/tutor-planning.test.ts) test eligibility, provenance, timing, reversibility and preservation. Run `DSA_TUTOR_REPORT=1 node --import tsx --test tests/tutor-planning.test.ts` for the selected keys and leading reasons. Evidence expectations are independent of exact wording or numerical readiness scores.

| Learner | Behavioral expectation | Observed choice and explanation |
| --- | --- | --- |
| 1. New account | Offer a diagnostic without inventing weakness | Java collection selection, 10 min. No assessment was recorded. |
| 2. Substantial legacy history | Use earlier work despite sparse modern checks | 65 solved statuses retained. Revisit shaky Course Schedule for 8 min, then recall an earlier solve. A bookmark remained available. |
| 3. Repeated graph selection mistakes | Distinguish source distances from spanning cost | 15 min on Cheapest Flights Within K Stops after two confirmed unsuitable-algorithm labels. Compare one source with connecting everyone and test a late improvement. |
| 4. Repeated DP transition mistakes | Exercise legal predecessors | 15 min on Edit Distance. Trace a transition using a frozen previous state after two learner confirmations. |
| 5. Java interview tomorrow | Use the closest active date and relevant subject | Core Java, 15 min timed and 5 min review. The active application preceded dates five and nine days away. A rejected and an archived record were ignored. |
| 6. Working day with 20 minutes | Spend available time on learning | Collection choice 10, atomic transactions 5, message queues 5. No administrative filler. |
| 7. Several overdue reviews | Prioritize earlier due work within the cap | Two eight-minute recalls due nine and four days ago. The two-day overdue item did not fit. |
| 8. Long interruption | Provide a manageable return grounded in history | A 71-day recorded gap prompted a short return. The same shaky graph problem led. No reset or inferred memory loss. |
| 9. Recent independent transfer | Change the repair only after relevant later evidence | After both unassisted binary-search checks matched, continue mixed practice 10 and retest Koko 10. Earlier or assisted transfer left the boundary repair in place. |
| 10. Unfinished session | Resume the first pending item only | After collection choice was marked done, pause and resume preserved it and left atomic transactions next. Chrome separately recovered the confirmed written response. |
| 11. Conflicting priorities | Respect explicit context while retaining the date | DSA context led with overdue recall despite a Java preference and interview tomorrow. Removing the override let a two-day interview lead. |
| 12. Time changes | Preserve completed items and prevent stale edits | Reducing 20 to 15 kept the first ten and next five. Chrome extended 20 to 30 after a 15-minute response, with an unchanged completed entry. |
| 13. Insufficient evidence | Avoid diagnosing from failed external attempts | Independent Koko retry, 20 min. Two verdicts, a single label or a cleared label never produced recurring boundary guidance. |
| 14. Rehearsal cannot fit | Change the short plan without shrinking the full interview | Two days and 20 minutes produced a 15-minute disagreement explanation and five-minute transaction lesson. The full 30-minute card stayed ineligible. |

## Practice and subject connections

**DSA.** The existing 23 families and 69 mixed cases remain in force. Family-specific prompts use [reviewed repair guidance](../src/api/dsaChallenge/repair.ts). Two off-by-one labels lead to tracing adjacent candidates and strict progress. Two unsuitable greedy choices produce an exchange argument or a counterexample. Graph and DP cases appear in the table. Correct later unassisted transfer or delayed comparisons in the same reviewed family can replace selected reasoning repairs with a provider retest. An identity warning prevents this inference. Family success cannot certify the original coding solution. No execution, submission scraping or new provider integration was added.

**Theory.** Recorded predictions can offer continuation. An assessed JVM transfer miss leads to the Java reference lesson. The four 19A pilots retain separate mismatch guidance and seven-day delayed checks. All four passed immediately-before and exact-boundary checks. An initial implementation incremented the independent-check counter on pilot submissions. Two baseline tests rejected it. The corrected summary keeps submission, assistance and independent checks distinct. The 215 objectives are unchanged and the other 211 remain outside the pilot.

**Interview Lab.** Existing short prompts cover Java, OOP, DBMS, Hibernate, Spring Boot, operating systems, networks, LLD, HLD and DevOps. DSA has a separate short opening and full round. Timed resumes use remaining time. Saved written rounds offer one unfinished response. Interview practice never implies a company requirement. The procedure for choosing a role-template subject is a fallback the learner can override.

Six reviewed questions connect OOP to Java aliasing, database transactions to Java atomicity, Hibernate flush to isolation, Spring transactions to Java exceptions, distributed retries to transport and LLD invariants to records. Their purpose is to test a connection. They neither diagnose a miss nor change any grade. The comprehensive Knowledge Engine remains open.

## Chrome verification and captures

Chrome 158.0.8127.109. [Adaptive journey](../tests/tutor-adaptive-browser.mjs) ran in isolated persistent profiles at 1366 × 900 light and 390 × 844 dark, with reduced motion requested and mobile touch emulation at 390. The existing [Tutor journey](../tests/tutor-browser.mjs) used 1280 × 880 and 390 × 844. Both routes used real login and browser controls. New screenshots use synthetic accounts only.

| Workflow | Observed result |
| --- | --- |
| A · Daily | Selected 20 minutes, opened the database prompt, submitted a first response and returned. Tutor displayed an ungraded written outcome. Confirming advanced to a different activity. |
| B · Deadline | Set the date through Tutor. Both Chrome widths changed from bookmarked 3Sum to a short explanation and transactions. Selecting Java opened Core Java with 15 minutes selected. |
| C · Repair | Added two explicit boundary labels in the workspace. Tutor asked for adjacent candidates. The fixture placed an unanswered binary transfer next in the disposable deck. The browser submitted the numeric prediction and strategy. The repair disappeared and a provider retest was available. This exercised the recommendation change independently of random deck order. |
| D · Interruption | Declined a preview, then accepted a new total, paused, closed Chrome, launched Chrome again with the same isolated profile, compared saved session data, resumed and ended. Previously confirmed work survived. |
| E · Mixed | Under a 60-minute cap both widths produced 3Sum 20, problem-solving interview 30, atomic transactions 5 and message queues 5. |
| F · External | Opened the exact Koko Eating Bananas provider URL in a popup with the remote response stubbed. Logged two unsuccessful self-reports through Quick Log. Verdict alone added no mistake label. Verified observation count stayed zero. No external submission was made. |
| G · Planner | Confirmed two future blocks totaling 40 minutes. The Tutor week showed 40 reserved and zero available under the daily cap. Both the block list and schedule history compared equal after today's adjustment. The separate MongoDB journey also moved and skipped a confirmed block, rejected a stale desktop edit, refreshed and downloaded v5. |

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Deadline and Java | [1366](images/sprint-batch-19d/deadline-1366.png) | [390](images/sprint-batch-19d/deadline-390.png) |
| Mixed plan | [1366](images/sprint-batch-19d/mixed-1366.png) | [390](images/sprint-batch-19d/mixed-390.png) |
| Capacity | [1366](images/sprint-batch-19d/weekly-1366.png) | [390](images/sprint-batch-19d/weekly-390.png) |
| Resumed session | [1366](images/sprint-batch-19d/resumed-1366.png) | [390](images/sprint-batch-19d/resumed-390.png) |
| Confirmed recurring mistake | [1366](images/sprint-batch-19d/repair-1366.png) | [390](images/sprint-batch-19d/repair-390.png) |
| Existing daily flow | [1280](images/sprint-batch-19d/tutor-desktop.png) | [390](images/sprint-batch-19d/tutor-mobile.png) |

[Mobile prerequisite](images/sprint-batch-19d/prerequisite-mobile.png) · [Mobile schedule history](images/sprint-batch-19d/schedule-history-mobile.png)

## Session recovery and mobile investigation

[Session changes](../src/api/tutor/session.ts) preserve the active-session uniqueness constraint, revision preconditions, operation receipts and bounded entries. The [API](../src/api/tutor/routes.ts) generates adjustment options against the remaining time after fixed estimates. It refuses an adjustment if a pending item has acquired a matching outcome. Accepted estimates and short timers survive reopening. A plan receipt never manufactures a second response. Changed availability requires explicit acceptance. Confirmed schedule blocks have their own independent history.

| Injection or boundary | Observed behavior |
| --- | --- |
| Initial read held indefinitely | A manual retry became available after three seconds. Retrying superseded the stalled request and loaded the plan. |
| 10-minute read held while switching to 60 | The newer request won. The browser released the earlier request and saved the 60-minute plan. Reads use cancellation and a request sequence guard. |
| Mobile reload with slow evidence then HTTP 503 | Loading appeared while the selector was absent. The error appeared, Reload tutor succeeded, the prerequisite selector worked and the Java lesson opened. |
| Pause dropped before delivery | Server state stayed unchanged. Reload recovered the local operation. Retrying advanced the revision once and the receipt matched the original operation. |
| Completion committed and response lost | Reload and retry returned the same revision with a single completion. |
| Authentication expired before pause | Login and retry recovered the intended pause. A separate context also resumed and reordered session work. |
| Adjustment conflicts | Both browser profiles received 409 for a resize before outcome confirmation. Exact replay of an accepted adjustment returned 200 with the same session. A fresh operation against the stale revision received 409. |
| Concurrent edits | API tests retained one active session, accepted one competing edit and rejected its stale peer. Reusing an operation with changed data is rejected. |

[Batch 15](sprint-batch-15-legacy-compatibility.md) recorded a ten-second wait for **Find an activity** after refresh. The log lacks request status, authentication state and rendered content. [Batch 16](sprint-batch-16-owner-feedback.md) separately found that a skipped objective suppressed a later prerequisite at the same destination after the selector had worked. [Batch 19B](sprint-batch-19b-dsa-pattern-intelligence.md) reached the correct lesson and waited for an obsolete preview caption. These are distinct observations. The prior four Batch 18 passes and three consecutive authenticated 19D reruns do not identify the original cause. **The original mobile timeout remains unexplained.** No timeout was increased. If it recurs, capture sanitized route, request sequence, response status, sign-in state, visible loading/error text and selector timing.

## Regression, build and data integrity ledger

| Verification | Local result |
| --- | --- |
| `npm test` | **277 passed** including 260 baseline and 17 new tests. Zero failed, skipped, cancelled or pending. |
| `npm run lint`, `npm run typecheck` | Passed with warnings denied and both TypeScript configurations checked. |
| `npm run content:check`, `npm run verify:dsa` | 215 routes, 23 mixed packs and 10 linked packs checked. Nine mixed outputs checked with C++17 and 60 additional numeric results compared with author fixtures. 52 C++17 fixtures passed across ten references. These are maintainer tests. |
| `npm run build`, `npm run theory:build` | API compilation, workspace production build and standalone Theory production build passed. |
| [Private artifact check](verification/batch-13-artifacts.mjs) | Scanned 85 workspace files and 15 theory files. Zero of 223 protected rubric values or long sentences. Eight private pilot cases and 69 mixed cases withheld. The deliberately forbidden import failed the positive control as intended. |
| [Career](../tests/career-browser.mjs), [Planner](../tests/planner-recovery-browser.mjs), [mixed practice](../tests/dsa-mixed-browser.mjs) | Passed. Career included project practice, draft recovery and planned Tutor launch. Mixed covered both widths, 69 cases via UI plus authenticated HTTP, review gates and external return. |
| Browser accessibility | No axe violations in the tested Tutor states. Career and Planner accessibility checks passed. No horizontal overflow on adaptive captures and no page errors. Reduced motion was requested. Actual phone ergonomics and native screen-reader behavior await review. |
| [Legacy launcher](../tests/legacy-launcher.mjs) | Two isolated launches and clean shutdowns using the daily command. Real backend compile failure, recovery of the offline draft, mismatched version rejection, legacy navigation and field-preserving edits passed. |

All writes, races, restoration and injected failures used temporary in-memory workspaces or separately named databases on a disposable loopback MongoDB replica. No original Atlas data or independent recovery artifacts were used for mutation tests. The historical **1,288 records across eleven collections** remain the prior preservation baseline. This batch did not reread or recount Atlas. No push or deployment.

The [new adjusted-session test](../tests/tutor-planning.test.ts) round-tripped the exact session including receipts through backup encoding and decoding. The complete regression suite passed exact-ID restoration, sparse records, mixed generations, stale-preview rejection, rollback on late failure and recovery below, at and above the 3.8 MB boundary. No new collection or learner migration was needed. Problem identities, bookmarks, historical flags, notes, code, first responses, revisions and prior interview and Planner records remain under the existing contracts.

The [19C inventory](verification/batch-19c-placements.csv) still covers 938 occurrences at 721 addresses, 630 assessed and 91 explicitly unverified. Keep all 27 identity warnings. The 23 families, 69 protected cases and four pilot lessons retain their prior scope.

## Limits and optional AI

The deterministic architecture is sufficient for time budgeting, evidence attribution, eligibility, controlled practice, scheduling and an explanation of why an item appears. It cannot establish how persuasive an arbitrary spoken or written explanation is. It cannot observe a private provider submission, predict an interview outcome, infer a precise misconception from a verdict, or measure actual study pace from an estimate. The deck is finite. A long absence can reflect unrecorded work. Confirmed future commitments can still be inappropriate after a real-world change until the learner adjusts them.

No model, paid API, subscription, remote processing of learner history or simulated chat was introduced. Open-ended, context-sensitive dialogue and natural-language critique beyond authored checks would benefit from a separate language model or human reviewer. Either would need a benchmark against reviewed examples and a way to challenge feedback. Neither should grant independent credit automatically.

| Optional approach | Conditions for a separate decision |
| --- | --- |
| Local model | Check model license, disk space, available RAM or unified memory, accelerator support, context size, latency and power on the actual machine. Benchmark a selected model before making a hardware promise. Local inference can avoid sending prompts out. Logs and caches still need privacy controls. Hardware and energy have costs. |
| Hosted model | Require explicit approval per use, show a minimal redacted payload, exclude credentials, private journals and unreleased answer keys, and evaluate retention and deletion terms. Measure per-request cost and enforce a spending cap. Plan for latency, outages and plausible incorrect feedback. |

## Owner acceptance checklist

- [ ] On a real short workday, compare the same time with and without an actual approaching date. Check relevance and the suggested next step.
- [ ] Compare estimates with elapsed time for Java, external coding and a longer weekend session. Note where preparation feels rushed or repetitive.
- [ ] Pause and return on the usual devices. Change availability, decline a preview and verify the expected calendar remains intact.
- [ ] Use a genuine recurring mistake and a later unfamiliar case. Decide whether the recommended retest improves reasoning after a delay.
- [ ] Check keyboard, zoom, native screen reader and actual phone usability. Record any refresh failure with the evidence above.
- [ ] Review the four Batch 19A lessons separately. Owner acceptance remains pending. Hold expansion to the remaining 211.

## Permanent ledger and next independent check

The [updated matrix](careeros-original-requirements-matrix.md) retains **59 original IDs**. Counts remain 29 partially implemented, 17 verified functionally, five externally blocked, three verified against their existing product acceptance criteria, three unimplemented, one excluded by owner decision and one implemented but unverified. TUT-01 retains functional verification. TUT-02, TUT-03, PLAN-02 and HOME-05 remain partial. A fixed deadline regression cannot establish long-term educational effectiveness.

The [updated roadmap](careeros-remaining-completion-roadmap.md) records technical progress on 24B and controlled recovery on 24C. For independent verification, use a clean disposable replica, repeat the paired 20-minute comparison, run workflows A–G on both widths, compare the exact saved session and schedule history, recheck restoration and inspect the emitted assets. Separate owner feedback from technical results.

**Focused Knowledge Engine brief · 24A.** Take three initial contrasts from the existing content. Cover Java aliasing and constructor invariants, ORM flush and transaction visibility, and shortest paths and network construction. Store reviewed directional relationships with stable objective or family IDs, rationale, evidence threshold, exclusion conditions, version and an independent check. A suggestion must identify its source, show uncertainty and open the correct task. Test incomplete legacy history, exposure, assistance, later contradictions, shuffled input, cycles and invalid targets. Preserve independent grades and prove backup compatibility. Compare the result with these 19D histories and request owner assessment of the explanations before scaling. The comprehensive Knowledge Engine remains a separate implementation.
