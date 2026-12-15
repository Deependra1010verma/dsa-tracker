# CareerOS · Batch 29 · External OA and machine coding

15 December 2026 · [25B](careeros-remaining-completion-roadmap.md) · INT-01/03/04/05, EXT-01, ENG-01

## A · Baseline and capacity

Master and local origin/master and origin/HEAD point to d757875, following c54558a, a4532fe, d530189 and a7b0c3b. Clean index. The 33 modified paths (+1,334/−430) and 33 untracked entries match the [Batch 28](sprint-batch-28-advanced-interview-lab.md) closing inventory. Keep prior work and the [standing rules](CAREEROS-DEVELOPMENT-RULES.md).

Before implementation, a synthetic six-event Career journal sample measured 226 bytes to start, 876 to plan, 1,022 and 1,025 for two manual reports, 218 to finish and 504 for reflection. That totals 3,871 bytes including separators with 600-byte answers and a 300-byte reflection. One 2,400-character three-byte report used 7,622. Additional drafts and citations consume capacity. Retain the existing 2,500-event / 2 MB and opt-in 5,000-event / 4 MB ceilings.

## B · Implementation checkpoint

The timed 25A round now supports a locked plan, an original external report, a changed requirement, a second report and a private debrief. Edition 1 has two OA tasks (zero-sum windows and peak dispatch capacity) and two repository tasks (expiring holds and idempotent credit receipts). Four changed requirements cover length limits, weighted demand, cancellation races and restart durability. Each plan offers two defensible designs and one specific counterexample.

The text file contains only the released brief. The optional editor link carries no task or learner data. Manual reports reuse practice vocabulary. Learners may attach a private file name or commit ID and a current Project Studio artifact version. No code, file or repository is fetched, executed or graded. Scaffolding, help, exposure and confidence remain recorded. Review links reopen the source round. Protocol 14 and the v5 `external-rehearsal-v1` marker gate the new contract.

## C · Verification

- `npm test` on the isolated loopback replica passed **425/425** in 52.242 s, including 412 baseline and [13 new tests](../tests/external.test.ts). Zero failures, cancellations, skips or todo. All 12 plan choices, explicit disclosure, repeat exposure, help, confidence, stage order, exact deadline rejection, forged evidence, stale drafts and revision provenance were checked. A defensible plan records practice. A fixed miss applies only to the choice. External reports confer no independent or provider credit.
- [Author checks](verification/batch-29-author.py) ran separately with Python, standard-library threads and temporary SQLite. Exhaustive comparisons covered 3,280 signed arrays, 27,884 length bounds and 8,421 trip batches. Maximum fixtures returned 20,000,100,000 windows and 20 billion drivers. Expiry at 40, both cancel/confirm orders, stale cancellation and 50 races passed. Reopening the ledger after faults before and after commit preserved account isolation, conflict handling and the original receipt after a later credit.
- V5 retained superseded and withdrawn version identities. Missing and unearned markers failed validation. The mixed 3,901,652-byte [Mongo recovery fixture](../tests/growth.test.ts) included two pinned reports and a reflection. Forced late failure left an empty target. Restoration matched the original records, stale authorization failed and repeat apply added zero.
- Strict lint, both TypeScript projects, content checks, API compilation and both production builds passed. The [artifact guard](verification/batch-13-artifacts.mjs) checked 90 web and 15 theory files and rejected the private-import control. Client and discovery checks withheld all 223 rubrics, seven decision cases and four new briefs with changes and comparisons. During integration the new view prop was wired through the shared writer and an unused fixture import was removed before rerunning the gates.

### Browser evidence

[Chrome 158.0.8127.109](../tests/external-browser.mjs) passed 1366×900 and 820×900 light, 390×844 dark touch emulation, reduced motion and 12 scoped axe and overflow checks. Each run covered an expired draft, keyboard start, two downloaded briefs, unaided equipment holds, a pinned test report, two-login conflict comparison, cold API and browser restart, identical retry after a lost response, device-only refresh, Knowledge revision return, offline reflection, history, guided OA without proof and retake. The external editor was intercepted. The request had no referrer or workspace payload. No live platform or judge was tested.

[Setup](images/sprint-batch-29/external-setup-1366.png) · [Return](images/sprint-batch-29/external-return-820.png) · [Machine debrief](images/sprint-batch-29/external-debrief-390.png) · [OA](images/sprint-batch-29/oa-debrief-1366.png)

The 25A phone journey, existing desktop and mobile Career workflows and two `LEGACY_BROWSER=1` development launches passed. Protocol mismatch, real API compile failure, retained offline draft, restart, historical navigation and shutdown passed.

## D · Owner check and handoff

Run `npm run dev:workspace`. Open [Interview Lab](http://localhost:5173/#career/interviews) at the printed port. Choose **Round setup → External coding rehearsal**. Use a fresh OA and a repository brief. Lock the plan, run your own tests, record the first result and implement the change locally. Explain a failure, save a reflection and reopen it from history. Judge timing, specificity and usefulness. The timer measures elapsed time including time away. Active coding time, execution and learning outcomes remain unverified.

[Matrix](careeros-original-requirements-matrix.md) · INT-03 advances to functional verification. INT-01/05 retain their verified scopes. INT-04, EXT-01 and ENG-01 remain partial. All 59 IDs remain, with 24 implemented, 28 partial, EXT-03 missing, five externally blocked and one excluded. The 38 overlapping owner checks include INT-03. [Next packet](careeros-remaining-completion-roadmap.md) is 25C integrated preparation after owner feedback. Keep the 19A hold, physical devices, native screen readers and unexplained Batch 15 mobile Tutor timeout open.

Final local check · master at d757875, clean index, 33 tracked modifications and 41 untracked entries including prior work. The disposable replica stopped. Original Atlas and recovery artifacts were untouched. No commit, push or deployment.
