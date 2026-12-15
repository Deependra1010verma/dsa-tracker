# CareerOS · Batch 26 · Career Center

15 December 2026 · Local implementation and verification · Packet 28A

## A · Repository and scope

Before changing code I ran git status --short --branch, git log -5 --oneline, git diff --stat, git diff --cached --stat, git show --stat d757875, git rev-parse HEAD and enumerated local refs/remotes. The branch was master. HEAD, origin/HEAD and origin/master pointed to d757875580027a8d491b78abf043254d2cdbb486. The five commits in order were d757875, c54558a, a4532fe, d530189 and a7b0c3b. The index was clean. The working tree had 11 tracked modifications (+809/−278) and seven untracked entries counting the screenshot directory once.

**Partial Batch 25.** The “feat: premium feel” commit touched 240 files (+21,450/−414). It contains the 27A workspace and part of 27B, including the initial paper model, Studio replay, v5 document marker, protocol 10, launcher expectation and 23 report lines. Pending changes comprised the matrix, roadmap, report, papers, studio, studioDomain, Tutor engine, CareerHub, ProjectStudio and both studio test files. Portfolio.tsx, StudioEditor.tsx, markdown.ts, outlines.ts, portfolio.css, the portfolio browser journey and Batch 25 images were untracked. These were retained.

I extracted d757875 by git archive to a separate local directory and built the API, workspace and theory target with the existing dependencies. The protected-artifact checker scanned 90 workspace and 15 theory files. Both withheld 223 rubric values and long sentences, eight pilot cases, 69 mixed cases and 22 engineering cases. The private-import control failed as intended. The snapshot can compile without the later Portfolio UI. Protocol 10 alone cannot prove that UI is present. Private server source in a Git repository is distinct from emitted browser assets. Repository access and hosted behavior were not tested. Local tracking refs establish neither live remote state nor a Vercel deployment. No remote query was needed for the local implementation.

[Original packet](careeros-remaining-completion-roadmap.md) · **28A · Career Center.** CAR-01/02/03, PLAN-02, HOME-04

> After 27A/B. Extend Mission, preserve application history. Add optional referral relationship, verified opportunity source/date, resume edition and claim references, follow-up and weekly progress review. Decide whether a monthly target or named collection helps this learner.
>
> Synthetic application traverses referral, interview, rejection and separate offer, with original dates preserved. Attach/redact one resume edition and restore the journal. Mobile/desktop weekly review reaches one feasible practice action. Owner completes the workflow without mandatory duplicate entry. Done when all career requirements have tested paths or an explicit owner disposition. No email, applications or publication sent.

## B · Inventory and storage baseline

Mission owns a primary profile, career milestones, skills, applications, projects, presets, archive flags and an append-only private journal. Existing target companies and compensation are free text. An application had ten fields and a change-name history. There were no structured referral, company research or feedback items. [Project Studio](sprint-batch-24-project-studio.md) owns project UUIDs, milestone and artifact versions. [Portfolio](sprint-batch-25-documentation-portfolio.md) owns document versions and claim sections. Interview Lab owns simulated rounds and protected feedback. [Knowledge](sprint-batch-20-knowledge-engine.md) interprets evidence on individual concepts. [Tutor](sprint-batch-19d-advanced-study-tutor.md) ranks feasible activities and Planner owns dated study windows and confirmed reservations.

Before enabling writes, synthetic UTF-8 event envelopes with a 600-character note measured 1,067 bytes for a historical application and 1,468 for an expanded application with referral and document references. A status-only change measured 257 bytes. Under the existing 2,500-event or 2,000,000-byte ceilings those isolated estimates allow approximately 1,874, 1,362 and 2,500 events respectively. They are upper estimates for an otherwise empty journal. Other records and multibyte text reduce capacity. Store field changes and reference IDs to avoid copying full records or documents on each edit.

## C · Career direction and evidence

The primary Mission profile remains the place for current role, experience, compensation aspiration, priorities and role templates. Seven editable starting points include SDE and Spring Boot. Multiple additional goals hold a role, target date, stack, available time, domains and one chosen focus concept. Existing dated milestones retain their own success criteria. Planner availability governs actual time. The goal's preparation note cannot change that budget.

A company target can inherit the role and focus, hold research and a project reference, then prefill an application. The learner classifies the source as employer posting, public report, personal research or assumption. Marking a source checked requires a type other than assumption, address and date. The label means the learner checked it. The app neither visits the URL nor extracts employer requirements. New references reject embedded credentials, query strings and fragments. Historical job links remain readable. DSA company metadata is unchanged.

## D · Applications, referrals and weekly review

An application keeps its original ID. New journal entries store changed fields. History shows original writes and subsequent corrections, archive and reopening in append order with server times. Application, round, deadline, outcome and follow-up dates are learner-supplied calendar dates. A saved status records no external action. The optional referral lives on the application and appears in the referrals view. Multiple rounds reference one application. Reported interviewer comments, learner interpretation, unanswered questions, difficulty and the next objective are separate.

Weekly review counts each non-archived application once by current status, including final outcomes. Unresolved excludes both offer labels, rejection, withdrawal and closure. Rounds count active records on non-archived applications, with a separate total for today and the preceding six local dates. Milestones show overall learner-confirmed progress. Open dates are sorted, including overdue follow-ups and application deadlines. Clear a handled follow-up or record the next date. Completed and past interviews leave the upcoming list. There are no inferred rejection causes, conversion or readiness scores, hiring predictions or salary forecasts.

## E · Claims and achievements

Applications reference a project, document, exact version and selected section IDs. Review the rendered claims for accuracy and confidentiality. Changing the selection clears approval. A new attachment requires a current résumé or portfolio version and valid referenced sources. A subsequent edit or withdrawal leaves the original association visible with a warning. Detach and review again to change it. Edit and redact the source in Portfolio. Its separate selective download and checks remain authoritative. Career Center sends nothing.

Achievements can record declarations, public references or specific supporting artifact versions. A changed artifact is flagged. No URL proves project completion. There is no manual switch for provider verification or independent credit. Such evidence remains with its original assessor.

## F · Learning and planning

Mission reads the Knowledge Engine's concept summaries for 215 objectives, 23 DSA families and six explanation skills. Self-report, exposure, assisted work, an open check and independent evidence have different meanings. A reported round creates no assessment. Weekly review selects one chosen focus, preferring outstanding evidence concerns, then recorded round feedback and recency. Follow the reason to the evidence, matching engineering case where available, Interview Lab, DSA or Planner. Project rehearsal stays in the existing project workflow.

Tutor compares upcoming application dates with profile and study settings. Within 14 days a linked focus or interview format can direct preparation, subject to explicit session choices, recent work and remaining time. The browser case used tomorrow's technical interview and a five-minute budget. A single additional goal can supply a fallback subject. Free-text job descriptions are never interpreted as grades. Planner offers one short application comparison, referral review, claim check or feedback exercise per action key. It subtracts confirmed reservations and uses available windows of at least five minutes, capped at ten for these tasks. Project work and skill sessions retain their own paths. Only confirmation adds reservations.

## G · Access and recovery

The authenticated single-owner API uses private, no-store responses. Career text remains in the private workspace, local drafts and private backups. Routes use IDs. Home and scheduled actions avoid copying employer, contact or interview text. Use a trusted device. Local drafts do not synchronize across devices. Existing Mission application drafts can be compared and imported explicitly. The shared Studio editor, journal revision and operation receipt handle server confirmation, stale edits and exact retry.

Protocol 11 separates this client and API from the partial protocol 10 snapshot. v5 uses `career-center-v1` when the journal, new templates or Tutor settings require it. Older records keep their existing shape. No data migration was performed. The Mongo integration case includes project documentation, applications, round and outcome history. A late unique-index collision rolls back the transaction. Clean restore reproduces the journal and applying it again adds zero. All mutation runs used synthetic memory or disposable loopback stores. The original Atlas database, independent BSON and v5 artifacts, 91 unverified addresses and 27 identity warnings were untouched.


## H · Verification on the complete working tree

| Run | Observed result |
| --- | --- |
| `npm test` with disposable MongoDB replica | **383 passed of 383** in 53.513 s. 371 baseline and 12 additions. Zero failed, cancelled, skipped or todo. Includes the expanded late-collision test, sparse legacy restore and transfer boundaries. |
| `npm run lint`, `npm run typecheck` | Strict lint and both TypeScript projects passed. |
| `npm run content:check` | 215 objective routes, 23 mixed packs, ten contextual packs and both pattern audits passed. |
| `npm run build`, `npm run theory:build` | API compilation and both frontend production builds passed. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | 90 workspace and 15 theory files. Zero of 223 protected values or long sentences. Eight pilot, 69 mixed and 22 engineering cases withheld. Intentional private import rejected. |
| `node tests/studio-browser.mjs <width> center` | Chrome 158.0.8127.109 passed A–K below at 1366×900 and 820×900 light, 390×844 dark touch emulation. Reduced motion, keyboard entry, no horizontal overflow and zero axe violations within the career workspace at all 18 captures. |
| `node tests/career-browser.mjs` | Existing desktop and mobile Mission, project interview, Planner, Tutor launch, authentication, private draft, loss, conflict, accessibility and viewport checks passed. Synthetic read 36,192 bytes, first 5.8 ms and warm median 4.4 ms. Phone preview 71 ms. Local observations only. |
| `node tests/studio-browser.mjs 390 portfolio` | Prior Portfolio journey also passed, including exact redacted Markdown, source withdrawal, conflict and recovery. |
| `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` | Two starts and shutdowns, stale shell settings, durable login, historical Set 4 and unresolved activity passed. An intentional compiler error in a temporary source copy returned 503. Chrome retained the failed draft, used header 11, recovered after restart and persisted the expected note. |

Browser and application tests used temporary credentials and synthetic records. The integration runs set `DSA_TEST_MONGO_PORT` to a disposable loopback replica, browser runs used `DSA_AXE_PATH` and captures used `DSA_STUDIO_SHOTS`. The replica was shut down. No hosted, multi-tenant, physical-device, native screen-reader or real candidate study is implied.

**Investigated failures.** The broader kind union exposed missing Mission captions at typecheck. Lint found an unused browser helper. Both were corrected. Dark-mode save contrast measured 4.4 against 4.5, the standalone weekly page skipped a heading level and a populated Notes field timed out under exact label lookup after reload. The control style, heading hierarchy and explicit label were corrected. After adding the topic to the Tutor explanation, the original text selector matched both heading and paragraph at all widths. The rerun required the exact heading, one-day rationale and five-minute estimate separately. Timeouts and accessibility thresholds were retained. The historical **Batch 15 mobile Tutor “Find an activity” timeout remains unexplained**.

### Owner checklist and local routes

Run `npm run dev:workspace` and sign in at the printed address. The links assume port 5173. Use a disposable workspace for rehearsal. Synthetic IDs from these captures are not permanent review destinations. Every checkbox below still needs personal review.

| Owner review | Browser evidence and task |
| --- | --- |
| ☐ A · [Mission](http://localhost:5173/#career/mission) and [Goals](http://localhost:5173/#career/mission/goal) | Added a Java developer direction. Check your own role, intermediate milestone and available time. |
| ☐ B · [Companies](http://localhost:5173/#career/mission/company) | Inherited the role, added a dated fictional source and linked a project. Judge whether entering a real requirement needs duplicate work. |
| ☐ C · [Knowledge](http://localhost:5173/#knowledge/spring:transactions) | An unassessed focus stayed unassessed. A regression separately verifies an uncertain transaction response leads to an isolation check without exposing the answer. |
| ☐ D · [Applications](http://localhost:5173/#career/mission/application) | Checked referral requested → interview scheduled → interview completed → rejection and a separate offer. Verify prior dates and correction history. |
| ☐ E · [Referrals](http://localhost:5173/#career/mission/referrals) and [Planner](http://localhost:5173/#career/planner) | Confirmed one private follow-up task without altering previous blocks. Check real effort and reminder clarity. |
| ☐ F · [Study Tutor](http://localhost:5173/#tutor) | Tomorrow's technical interview led to a five-minute transactions prompt. Check whether the explanation and shorter alternative fit the workday. |
| ☐ G · [Interviews](http://localhost:5173/#career/mission/feedback) and [Interview Lab](http://localhost:5173/#career/interviews) | A real-round style reflection led to testing evidence with zero independent checks, then a practice question from weekly review. Try explaining the repair unaided. |
| ☐ H · [Project Studio](http://localhost:5173/#career/projects) and [Achievements](http://localhost:5173/#career/mission/achievement) | A synthetic résumé version was seeded through the private API. One cited design section was reviewed and attached in Chrome. The excluded section stayed out of the application. Achievement provenance was regression-tested. Trace and redact your own evidence. |
| ☐ I · [Weekly review](http://localhost:5173/#career/mission/review) | Two applications, zero unresolved, one round, one rejection and one offer. Judge whether the suggested action is worth the entry time. Decide if monthly quantities or a named collection would reduce effort. |
| ☐ J · Application → Edit | Reload, persistent-profile restart, offline retry, expired authentication, lost response after commit and a conflicting second login passed. The second draft remained until explicit comparison. Check on two physical devices. |
| ☐ K · Backup and restore | Verified exact application outcomes, history, document links and unchanged schedule after disposable restoration and repeat. Rehearse only in disposable storage. |

### Captures with synthetic data

| View | Desktop | Tablet | Phone |
| --- | --- | --- | --- |
| Goal | [1366 px](images/sprint-batch-26/center-goal-1366.png) | [820 px](images/sprint-batch-26/center-goal-820.png) | [390 px](images/sprint-batch-26/center-goal-390.png) |
| Edition | [1366 px](images/sprint-batch-26/center-edition-1366.png) | [820 px](images/sprint-batch-26/center-edition-820.png) | [390 px](images/sprint-batch-26/center-edition-390.png) |
| Interview | [1366 px](images/sprint-batch-26/center-interview-1366.png) | [820 px](images/sprint-batch-26/center-interview-820.png) | [390 px](images/sprint-batch-26/center-interview-390.png) |
| Feedback | [1366 px](images/sprint-batch-26/center-feedback-1366.png) | [820 px](images/sprint-batch-26/center-feedback-820.png) | [390 px](images/sprint-batch-26/center-feedback-390.png) |
| History | [1366 px](images/sprint-batch-26/center-history-1366.png) | [820 px](images/sprint-batch-26/center-history-820.png) | [390 px](images/sprint-batch-26/center-history-390.png) |
| Weekly | [1366 px](images/sprint-batch-26/center-weekly-1366.png) | [820 px](images/sprint-batch-26/center-weekly-820.png) | [390 px](images/sprint-batch-26/center-weekly-390.png) |

## Completion and handoff

The [permanent matrix](careeros-original-requirements-matrix.md) preserves all 59 IDs. **22 implemented, 30 partial, one missing, five externally blocked, one excluded.** The new, separately enumerated owner register has **36 overlapping IDs**. Only CAR-02 advanced to verified functionally. Weekly effectiveness, real effort, competing goals, HOME-04 disposition, the four 19A pilot lessons and delayed outcomes remain open. No educational or employment outcome was measured.

**Next · 28B · Private growth and interoperability.** Measure journal, discovery and restore limits before more durable writes. The [dependency order, focused brief and safe combinations](careeros-remaining-completion-roadmap.md) retain the 34 deferred subject packets, remaining DSA evidence and source decisions, Tutor and device gates, 25A–C interview work, practical owner checks, 29A and the final independent audit. Provider access, company and opportunity sourcing, hosted controls and consented evaluation remain external constraints. Use the [permanent development rules](CAREEROS-DEVELOPMENT-RULES.md).

Final Git inspection found the same branch, five commits and local tracking tips as A. No staged changes. There were 24 tracked modifications (+1,069/−334 relative to HEAD including Batch 25) and 16 untracked entries counting each screenshot directory once. All prior paths remain. No reset, stash, commit, push, deployment or hosted change occurred. Daily startup remains `npm run dev:workspace`.

