# CareerOS · Batch 28 · Advanced Interview Lab

15 December 2026 · [Packet 25A](careeros-remaining-completion-roadmap.md) · INT-01/02/04/05 and TUT-02

## A · Baseline and capacity

The starting branch was master. HEAD and local origin/HEAD and origin/master agreed at d757875. Recent history continued c54558a, a4532fe, d530189, a7b0c3b. The index was clean with 29 tracked modifications (+1,222/−409) and 24 untracked entries including earlier batches. See the [28B report](sprint-batch-27-private-growth-interoperability.md) and [standing rules](CAREEROS-DEVELOPMENT-RULES.md).

The original written follow-up depended on the subject. The new route uses a locked decision in the same round history.

Before writes, a synthetic journal envelope with three-digit revision used 209 bytes to start, 876 and 877 for two 600-byte responses and 194 to finish, including separators. A response of 2,400 three-byte characters used 7,476. Drafts and optional actions cost additional entries. Retain both 28B ceilings and the existing opt-in mechanism.


## B · Implementation checkpoint

Edition 1 adds seven decision cases alongside the existing 215 public practice stems and eight protected cases. Each has three choices, three different changed constraints, a first hint, three follow-up hints and a private comparison. The selected choice alone directs the follow-up. Confidence affects revision. The text and oral rehearsal are never assessed.

| Canonical concept | Decision and counterexample |
| --- | --- |
| java:atomicity | Spring singleton counter, volatile lost update, paired state and multiple JVMs |
| db:conditional-update | Last seat, stale write, two legs and retry after commit |
| net:timeouts | Lost reply, ambiguous commit, stale lookup and expired key |
| dsa:paths | Weighted route, fewest hops, negative edge, binary weights and a cycle |
| hld:queues | Credit delivery, premature acknowledgement, outbox and projection replay |
| project:incident | Clean merge, failing integration, controlled comparison |
| behavior:conflict | Mixed readers, competing deadlines and release evidence |

Five technical cases have ten defensible decisions and five fixed misses. Six project and behavioral openings are discussion only. All 21 second responses are ungraded. A miss, risky framing, uncertainty, assistance, exposure or skipped follow-up can schedule a return. A reflection retires that return without erasing the source or proving mastery. Six related lab links and one mixed DSA link supplement the seven map routes.

The Career journal, server deadlines, conditional writes and retry path remain shared. A separate decision edition pins choice order. Protocol 13 and the v5 `interview-decisions-v1` marker prevent incompatible writes and silent downgrade. The initial 18 decision checks passed before the browser and release gates below.

## C · Release evidence

- `npm test` on a disposable loopback replica passed **412/412** in 51.691 s. All 392 baseline and [20 new tests](../tests/defense.test.ts) ran with zero failures, cancellations, skips or todo. Each branch had checks for the committed decision, changed prompt, comparison, disclosure, help, retake and expiry. Additional checks cover concurrent exposure, distinct written editions, abstention, valid alternatives, private evidence and precise review reasons.
- V5 replay preserved all seven open follow-ups with drafts. Missing and unearned markers failed validation. A 3,902,620-byte mixed Mongo backup with a completed decision survived forced late rollback to empty, exact restoration, stale-token rejection and repeat apply adding zero.
- `npm run lint`, `npm run typecheck`, `npm run content:check`, `npm run build`, `npm run theory:build` and the [artifact guard](verification/batch-13-artifacts.mjs) passed. The 90 web and 15 theory files and authenticated discovery withheld 223 rubrics and the seven new cases. The forced private import failed as intended. Public teaching explanations remain distinct from the private rubrics.
- [Java fixture](verification/DecisionCheck.java) on Corretto 21 returned 8/8 for coordinated split reads and writes and 8/9 for atomic and synchronized increments. The cached JDK lacked configuration files. Only a temporary copy received local launcher and provider configuration. [Independent checks](verification/batch-28-author.py) reproduced legal stale writes, guarded updates, rollback and duplicate credit delivery with in-memory SQLite. Path enumeration gave 3, −1 and 3. A bounded key model distinguished lost replies and eviction. These checks model the specified isolation and transport assumptions. They did not exercise a live network, Spring server or production row locks.
- Two synthetic Java variants compiled separately. Combining the old String caller with the new int signature failed compilation and the corrected caller passed. A renamed JSON key broke the older reader while a dual-key example passed both. Personal experience remains unassessed.

### Browser and recovery

[Chrome 158.0.8127.109 harness](../tests/defense-browser.mjs) used temporary profiles, authenticated loopback databases and reduced motion at 1366×900 and 820×900 light and 390×844 dark touch emulation. All 12 scoped axe and overflow checks passed. Keyboard entry, unaided Java, guided SQL, a workspace draft, device-only refresh, a conflicting second login, loss after commit with identical retry, cold server and browser restart, early reference, offline reflection retry and retake passed. Knowledge, scheduled Revision and Study Tutor reopened the exact SQL round. Captures use synthetic data only. [Setup](images/sprint-batch-28/setup-820.png) · [Changed constraint](images/sprint-batch-28/follow-1366.png) · [Guided debrief](images/sprint-batch-28/guided-390.png).

Initial browser runs timed out locating a select by its exact wrapping text and a hint without its visible prefix. Explicit accessible names and the full hint assertion resolved both. Keyboard focus now follows the changed constraint and debrief. Existing `tests/career-browser.mjs` desktop and mobile passed. `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` passed protocol mismatch, two starts and shutdowns, a real compiler failure, recovery with retained draft and historical navigation.

## D · Owner gate and remaining scope

Run `npm run dev:workspace`. Open [Interview Lab](http://localhost:5173/#career/interviews) at the printed port. Use **Round setup → Defend a decision**. On a fresh case explain your choice aloud in English before using help. Give a counterexample under the changed constraint. Judge whether the prompt addressed your decision, whether a valid alternative was respected and whether the suggested rehearsal was useful. Record help, time, confusion and willingness to repeat. Try one guided return separately.

25A implementation is delivered. Owner judgment stays open. One changed constraint per case cannot establish conversational competence or transfer. Physical devices, native screen readers, the 19A pilot and the historical Batch 15 mobile Tutor timeout remain open. [Next](careeros-remaining-completion-roadmap.md) is 25B external rehearsal, then 25C integrated project defense after dependencies and owner feedback. The [59 IDs](careeros-original-requirements-matrix.md) remain 23 implemented, 29 partial, one missing (EXT-03), five externally blocked and one excluded. The 37 owner gates overlap these statuses. INT-02/04 and TUT-02 remain partial.

Final local check · master at d757875, clean index, 33 modified paths and 33 untracked entries including prior work. No original Atlas or independent recovery access, commit, push or deployment.
