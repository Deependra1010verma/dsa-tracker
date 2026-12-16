# Batch 39 · Spring Boot and low-level design

16 December 2026 · [Roadmap](careeros-remaining-completion-roadmap.md) · [Development rules](CAREEROS-DEVELOPMENT-RULES.md)

Started on master at 40fed9b matching local origin/master, following d757875 and c54558a. Clean index, 50 modified files (+16,311/−346), 53 untracked. Interview 25C held.

## Objective checkpoints

Every row links to a five-step bilingual sequence diagram. Read messages from top to bottom. Exercises are deterministic simulations with four input pairs each. Code includes illustrative fragments and diagnostic traces. Fixture evidence is recorded separately.

| Packet | Objective | Predict and explain | Scripted seconds |
| --- | --- | --- | --- |
| 20C.1 | [spring:boot](http://localhost:5173/#theory/spring/spring:boot/trace) | Can the catalog serve its first request? | 59 |
| 20C.1 | [spring:di](http://localhost:5173/#theory/spring/spring:di/trace) | Which gateway reaches checkout? | 56 |
| 20C.1 | [spring:beans](http://localhost:5173/#theory/spring/spring:beans/trace) | Do two calls share a buffer? | 52 |
| 20C.1 | [spring:autoconfig](http://localhost:5173/#theory/spring/spring:autoconfig/trace) | Who supplies the exporter? | 56 |
| 20C.1 | [spring:configuration](http://localhost:5173/#theory/spring/spring:configuration/trace) | Will binding produce a usable limit? | 51 |
| 20C.1 | [spring:profiles](http://localhost:5173/#theory/spring/spring:profiles/trace) | Can dispatch resolve one sink? | 54 |
| 20C.1 | [spring:mvc](http://localhost:5173/#theory/spring/spring:mvc/trace) | How far does a create request get? | 51 |
| 20C.2 | [spring:validation](http://localhost:5173/#theory/spring/spring:validation/trace) | Does the handler run? | 54 |
| 20C.2 | [spring:errors](http://localhost:5173/#theory/spring/spring:errors/trace) | Who translates the failure? | 54 |
| 20C.2 | [spring:service](http://localhost:5173/#theory/spring/spring:service/trace) | Can an invalid import reach storage? | 55 |
| 20C.2 | [spring:transactions](http://localhost:5173/#theory/spring/spring:transactions/trace) | Will the inserted row survive? | 57 |
| 20C.2 | [spring:propagation](http://localhost:5173/#theory/spring/spring:propagation/trace) | Which rows survive? | 53 |
| 20C.2 | [spring:repositories](http://localhost:5173/#theory/spring/spring:repositories/trace) | Where does the new finder fail? | 54 |
| 20C.2 | [spring:pagination](http://localhost:5173/#theory/spring/spring:pagination/trace) | What is on page two? | 53 |
| 20C.3 | [spring:security-boundary](http://localhost:5173/#theory/spring/spring:security-boundary/trace) | What can the caller learn? | 51 |
| 20C.3 | [spring:security-filters](http://localhost:5173/#theory/spring/spring:security-filters/trace) | Which configured chain applies? | 50 |
| 20C.3 | [spring:cors](http://localhost:5173/#theory/spring/spring:cors/trace) | Does the actual request leave the browser? | 54 |
| 20C.3 | [spring:csrf](http://localhost:5173/#theory/spring/spring:csrf/trace) | Does the CSRF gate pass? | 51 |
| 20C.3 | [spring:testing](http://localhost:5173/#theory/spring/spring:testing/trace) | How many service calls occur? | 50 |
| 20C.3 | [spring:integration-tests](http://localhost:5173/#theory/spring/spring:integration-tests/trace) | What survives test rollback? | 55 |
| 20C.3 | [spring:actuator](http://localhost:5173/#theory/spring/spring:actuator/trace) | Should the orchestrator restart this pod? | 55 |
| 20C.4 | [spring:metrics](http://localhost:5173/#theory/spring/spring:metrics/trace) | How many nonempty label combinations exist? | 57 |
| 20C.4 | [spring:async](http://localhost:5173/#theory/spring/spring:async/trace) | Where is failure observed? | 57 |
| 20C.4 | [spring:events](http://localhost:5173/#theory/spring/spring:events/trace) | Will an unsent intent survive a crash? | 59 |
| 20C.4 | [spring:cache](http://localhost:5173/#theory/spring/spring:cache/trace) | What will the next reader see? | 56 |
| 20C.4 | [spring:resilience](http://localhost:5173/#theory/spring/spring:resilience/trace) | Is another attempt eligible? | 58 |
| 20C.4 | [spring:idempotency](http://localhost:5173/#theory/spring/spring:idempotency/trace) | Can the retry create an order? | 56 |
| 20C.4 | [spring:deployment](http://localhost:5173/#theory/spring/spring:deployment/trace) | Can a twelve-second export finish? | 53 |
| 20C.5 | [spring:security-testing](http://localhost:5173/#theory/spring/spring:security-testing/trace) | Which denial did this regression exercise? | 56 |
| 20C.5 | [spring:spring-interview](http://localhost:5173/#theory/spring/spring:spring-interview/trace) | Which conclusion does the incident support? | 58 |
| 21A.1 | [lld:requirements](http://localhost:5173/#theory/lld/lld:requirements/trace) | May B claim the last seat? | 59 |
| 21A.1 | [lld:responsibilities](http://localhost:5173/#theory/lld/lld:responsibilities/trace) | Does a reprint match the original 105? | 56 |
| 21A.1 | [lld:value-objects](http://localhost:5173/#theory/lld/lld:value-objects/trace) | How many distinct keys remain? | 54 |
| 21A.1 | [lld:boundaries](http://localhost:5173/#theory/lld/lld:boundaries/trace) | Does this substitute preserve the capacity contract? | 56 |
| 21A.1 | [lld:uml](http://localhost:5173/#theory/lld/lld:uml/trace) | What link remains after inspection? | 57 |
| 21A.1 | [lld:strategy](http://localhost:5173/#theory/lld/lld:strategy/trace) | Can checkout release goods? | 56 |
| 21A.1 | [lld:factory](http://localhost:5173/#theory/lld/lld:factory/trace) | Whose token does B send? | 57 |
| 21A.2 | [lld:adapter](http://localhost:5173/#theory/lld/lld:adapter/trace) | What amount does the legacy gateway receive? | 55 |
| 21A.2 | [lld:decorator](http://localhost:5173/#theory/lld/lld:decorator/trace) | How many invocations reach the meter? | 54 |
| 21A.2 | [lld:observer](http://localhost:5173/#theory/lld/lld:observer/trace) | Who receives the event? | 52 |
| 21A.2 | [lld:state](http://localhost:5173/#theory/lld/lld:state/trace) | How many new refund intents result? | 52 |
| 21A.2 | [lld:commands](http://localhost:5173/#theory/lld/lld:commands/trace) | Does undo erase a later edit? | 53 |
| 21A.2 | [lld:repository](http://localhost:5173/#theory/lld/lld:repository/trace) | What total appears above A's page? | 56 |
| 21A.2 | [lld:errors](http://localhost:5173/#theory/lld/lld:errors/trace) | Can the UI safely offer a new booking? | 52 |
| 21A.3 | [lld:concurrency](http://localhost:5173/#theory/lld/lld:concurrency/trace) | How many tickets are issued? | 54 |
| 21A.3 | [lld:testing](http://localhost:5173/#theory/lld/lld:testing/trace) | Is the discount valid? | 57 |
| 21A.3 | [lld:reservation](http://localhost:5173/#theory/lld/lld:reservation/trace) | Does the occupied bay remain consistent? | 61 |
| 21A.3 | [lld:scheduler](http://localhost:5173/#theory/lld/lld:scheduler/trace) | How many of four jobs are rejected? | 57 |
| 21A.3 | [lld:refactoring](http://localhost:5173/#theory/lld/lld:refactoring/trace) | What discount is applied in cents? | 53 |
| 21A.3 | [lld:lld-interview](http://localhost:5173/#theory/lld/lld:lld-interview/trace) | Does the design guarantee one sale? | 61 |

## What changed

**50/50 editions implemented.** Spring adds 1,635 scripted seconds and 120 experiment settings. LLD adds 1,112 seconds and 80 settings. Actual speech duration depends on the device. Each of the 250 cues pairs an animated handoff with a code fragment or observation, English and Hinglish narration and captions. The lanes show reasoning steps, including alternative branches, rather than literal distributed traces. The player supports keyboard seeking, speed, pause, fullscreen, quiet playback, reduced motion and resumed position.

The original overview, Watch/Explore experiments, revision sheets and interviews remain. A design question beside the experiment asks learners to defend a choice. Examples include substituting a fake stock port, moving a meter inside a retry, comparing exact decimal conversions, preserving a historical receipt and rejecting a stale parking ticket. SOLID prompts ask which obligation changes when the implementation changes.

The trace desk links to a relevant Engineering Lab exercise, Company Assessment sessions, Project Studio, Interview Lab, the concept map and Tutor. All 166 engineering references matched registered lab names. These are navigation handoffs. They do not create projects, submit answers or award evidence. The existing assessor records the first prediction and reason, confidence and assistance separately from self-explanation. Knowledge Engine, Tutor and Revision use the same concept identity and seven-day return rule.

## Executable evidence and limits

The offline Maven suite in `scripts/spring-verification` passed **44/44**, zero skipped (27 existing, 17 added). Java 21.0.13.1, Boot 3.5.8, Framework 6.2.14, Security 6.5.7, Hibernate 6.6.36.Final and disposable PostgreSQL 17.12. Maven resolved the existing dependencies into temporary storage first.

| Group | Local executable checks | Simulation boundary |
| --- | --- | --- |
| 20C.1 | [Spring tests](../scripts/spring-verification/src/test/java/careeros/TheorySpringTest.java) exercise runner readiness, qualifier resolution, conditional backoff, CLI precedence and invalid binding. Existing tests exercise profiles, scopes and MVC. | SDK presence and deployment routing are chosen inputs. |
| 20C.2 | [Order fixtures](../scripts/spring-verification/src/test/java/careeros/OrderFixtureTest.java) exercise conversion, validation, owned writes, migrations, proxy and self calls, checked exceptions and propagation. Derived property parser checked. | Error policy, missing-column failure and cursor movement are examples. Page arithmetic checked separately. |
| 20C.3 | Authenticated and denied requests, actual CSRF filter with session tokens, credentialed CORS configuration, MVC slice, direct calls and loopback HTTP worker. | No cross-origin live site, probe cluster or deployed chain-order experiment. |
| 20C.4–5 | Late cache put, exceptional futures, rejected submission, concurrent receipts, rollback, real ownership checks and existing relay fixtures. | Metric label counts, retry budgets and shutdown deadlines are local models. No production load or delivery guarantee. |
| 21A.1 | [Design tests](../scripts/spring-verification/src/test/java/careeros/TheoryDesignTest.java) check frozen quotes, record sets, clocks, exclusive claims and ticket ownership. | Requirement choices, diagrams, payment promises and client lifetime are contract examples. |
| 21A.2 | Java decimal conversion, measured retry wrappers, observer exception isolation, repeated cancellation, stale version checks and filtering before limiting. | Partner responses and ambiguous settlement are hypothetical. |
| 21A.3 | Barrier-controlled lost sale versus atomic claim, fixed-clock boundaries, conditional space release, bounded executors and positive half-up rounding. | Multi-replica sales are reasoned from lock scope. No distributed deployment. |

## Release checks

- `npm test` passed **697/697** including all 645 baseline regressions, 50 edition checks and [two cross-subject tests](../tests/spring-design-traces.test.ts). Zero failed, cancelled or skipped. Checked all 200 input pairs and both stages of 50 protected cases with all prediction/reason combinations, enforced delay, replay, assistance and evidence attribution.
- `npm run lint`, `npm run typecheck`, `npm run content:check`, `npm run build` and `npm run theory:build` passed. Both TypeScript projects, API compilation, 215 routes, 23 mixed packs and ten DSA challenge packs checked. The Batch 13 artifact scan found zero protected prompt, explanation or remediation strings from 340 cases in 93 web and 15 theory files. Both builds withheld all 223 private rubrics and the private import positive control was rejected.
- Chrome ran `tests/java-pilot-browser.mjs` groups s39a–c and d39a–c at 1366, 390 and 820 px. **150/150** journeys passed with 150 temporary captures and 300 matching local Isha Premium first-cue speech events. Checked keyboard cue stepping, SVG bounds, captions, fullscreen, motion and reduced motion, retry payload equality, assistance, refresh recovery, immutable first response and clock-shifted changed return. Scoped axe reported no violations. `tests/theory-workspace-browser.mjs --spring-design-only` also passed the two shorthand routes, all 30 Spring and 45 design routes, ten prior labs and protected resume on light desktop and dark mobile.
- Protocol 24. `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` passed two real workspace launches, stale protocol handling, persistent authentication, historical navigation, unsaved note recovery across an induced backend compile failure, restart and clean shutdown.
- V5 checks exercised 166 trace IDs and the original snapshot fixture, required both theory markers, restored mixed generations, repeated with zero additions and forced late rollback at the existing boundaries of 3,799,999, 3,800,000 and 8,000,000 bytes under their respective limits. With two 1,600-character three-byte explanations per edition, the new 50 rows measured 505,640 JSON bytes and all 166 measured 1,677,903. Other history and envelope bytes consume additional capacity.

## Findings and owner review

- Corrected relative imports in the shared design path, typed practice links against the full Engineering Lab registry and added the player's existing JVM pronunciation to the exact speech expectation. The fixture for invalid property binding initially lacked the readiness dependency after isolating the runner. Supplying the same availability configuration restored both specific exception assertions.
- The first bundle scan found public interview questions reused verbatim in 100 third-position review hints. Zero private questions or explanation strings matched. Replaced those hints with case-specific follow-up exercises stored only on the server. The unchanged scan and the full regression suite passed again.
- The first launcher recovery run timed out waiting for the failure notice. A separate additional browser pass timed out waiting for the tablet draft after reload. Both logs ended at 08:48 during a gap in local activity. Timing alone cannot establish a cause. The launcher passed in isolation with unchanged assertions. The additional 15-lesson run (`--computed39`) passed all 45/45 journeys on rerun, including tablet draft recovery. These repeat checks are excluded from the 150 unique journeys. Keep the historical Batch 15 mobile Tutor timeout separate.
- Start with `npm run dev:workspace`. Compare [proxy and self invocation](http://localhost:5173/#theory/spring/spring:transactions/trace) and [late parking exits](http://localhost:5173/#theory/lld/lld:reservation/trace). Predict before revealing, explain the changed input, then try the unseen case. Return after seven actual days. Device speech quality, physical-device and screen-reader acceptance, independent learner performance and 19A remain open.
- [Matrix](careeros-original-requirements-matrix.md) recount retains all 59 classifications. 24 implemented (20 functionally verified, three product-verified, one unverified), 28 partial, five externally blocked, EXT-03 missing and EXT-05 excluded. The 38 owner checks overlap. There are now 170 visual editions of 215 objectives. Next indexed packet 21B.1 begins the remaining 25 HLD objectives, then 20 DevOps objectives. Interview 25C stays on hold.
- During work an external commit `c9d5984` advanced master and the local origin/master ref from `40fed9b`. Its 103 changed paths exactly match the starting inventory. It was preserved. Final local diff against that commit has 16 modified tracked files (+6,030/−31) and five untracked files including this ledger. Clean index and `git diff --check`. No agent commit, push or deployment. All mutations used synthetic memory or disposable loopback stores. The test replica shut down cleanly. No original Atlas or recovery artifact changes.
