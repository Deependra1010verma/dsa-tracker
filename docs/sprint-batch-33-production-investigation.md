# Batch 33 · Production investigation

15 December 2026 · A. Started on master at 40fed9b matching local tracking refs. Clean index, 36 modified (+965/−322), 22 untracked. Audited counter, rollback, replay, dock, rollout, relay, surge, signal and checkout with their Java and deterministic tests. Preserve those editions. Seven more pairs using the existing 7,187 / 90,347-byte samples add 50,309 / 632,429 bytes if fully populated. No new stored fields. Next exercise lock, scheduling and delivery mechanisms.

B. JDK 21 barrier race, interruptible lock cycle, saturated executor, retained payloads and PostgreSQL receipt rollback verified. The initial receipt test collided with an older table. Isolated the table and all 25 Spring suite tests passed. Fourteen protected stages authored. Next connect seven guides, review routes and backup tests.

C. 496/496 application tests passed, including all 470 baseline cases. Production builds and protected checks passed. The first Chrome sweep covered every new stage. The initial rules disappeared when evidence opened. Retained them in the desk and added an exact reload assertion. Next finish the affected browser sweep.

## Scenario ledger · AL-01–06

[Batch 34 continuation](sprint-batch-34-engineering-work-simulation.md) adds seven code and ticket families. The counts below describe Batch 33.

Each row has a three-step worked investigation, a protected 15-minute assessment and a changed 15-minute return scheduled by choice for 72 hours after first submission. Together with [Batch 31](sprint-batch-31-investigation-lab-foundation.md) and [Batch 32](sprint-batch-32-backend-investigation.md) this gives 15 guides and 15 timed pairs within 26 Engineering Lab pairs.

| Track | Guided reasoning | Independent investigation | Changed retest | Evidence and limits |
| --- | --- | --- | --- | --- |
| [Concurrency](http://localhost:5173/#engineering/progress) | Race between checking and reserving one slot | Find a lock cycle and distinguish a waiting bystander | Explain why queued children cannot run | JDK barrier, lock ownership via ThreadMXBean and bounded worker pool reproduced. Dumps reconstructed. |
| [JVM](http://localhost:5173/#engineering/runtime) | Compare post-GC floors with churn | Trace obsolete buffers to a strong root | Compare per-thread CPU deltas and repeated stacks | JDK payload count checked. GC, roots, stack and CPU samples are synthetic. No claim of measured heap size or infinite loop. |
| [Performance](http://localhost:5173/#engineering/tail) | Find the critical path across parallel spans | Reconstruct fleet p95 and its regional concentration | Derive a throughput bound from permit occupancy | Deterministic nearest-rank and capacity checks. No claim about an unobserved dependency or live benchmark. |
| [Freshness](http://localhost:5173/#engineering/freshness) | Compare local cache generations | Trace a stale refill after eviction | Separate receipt from visibility on a follower | Controlled generation and apply-time models. Cause of replication delay unknown. |
| [Resilience](http://localhost:5173/#engineering/cascade) | Recognize synchronized retries | Bound nested attempts and evaluate shared capacity | Reconstruct half-open trial admission | Attempt and gate models. No attribution of the original downstream failure. |
| [Release](http://localhost:5173/#engineering/canary) | Normalize cohort error rates | Hold the image constant while comparing budgets | Determine which running containers can receive traffic | Synthetic cohort and readiness checks. No cluster changes. |
| [Messaging](http://localhost:5173/#engineering/delivery) | Distinguish delivery envelopes from business IDs | Reconcile a receipt committed separately from its effect | Recover a gap below the maximum processed offset | PostgreSQL rollback and duplicate replay executed. Broker delivery and contiguous checkpoints simulated. |

The desk reuses the timeline, event pins and line citations for thread dumps, counters, configuration differences and partition records. Required response fields ask for a rival explanation, immediate mitigation and risk, durable correction and regression experiment. Only a supported claim and a measurement receive automatic checks. A debrief provides event references, alternatives, controlled comparisons and check-specific remediation. Knowledge, Theory Studio quick review, Tutor and Revision use the relevant stage concept. No extra write path or schedule history.

## Release evidence

- `npm test` passed 496, zero skipped, failed or cancelled. Added 21 shared staged-assessment checks and five [production checks](../tests/production.test.ts). Corrected the independent percentile reader to handle both singular and plural request labels while retaining the exact 100-observation assertion. All seven IDs joined the mixed v5 restore at 3,799,999, 3,800,000 and 8,000,000 bytes. Field equality, zero repeat additions and rollback on late collision passed.
- Offline `mvn test` in `scripts/spring-verification` under JDK 21 passed 25 with zero skips, including [controlled JVM checks](../scripts/spring-verification/src/test/java/careeros/ProductionInvestigationTest.java) and [receipt consistency](../scripts/spring-verification/src/test/java/careeros/LendingTest.java). Only loopback embedded PostgreSQL and disposable MongoDB or synthetic memory stores were used.
- `npm run lint`, `npm run typecheck` (both), `npm run content:check`, `npm run build` (API and web), `npm run theory:build` and `node --import tsx docs/verification/batch-13-artifacts.mjs` passed. The strengthened scan checks private briefs and long excerpt lines. 92 web and 15 standalone files passed for 52 engineering stages with a working private-import rejection control. `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` passed protocol 18 checks, stale request rejection, private paths, restart, draft recovery and shutdown.

- Final `node tests/engineering-browser.mjs WIDTH --operations` passed in Chrome 158.0.8127.109 at 390×844 dark touch, 820×900 and 1366×900 light with reduced motion. Seven guides and fourteen stages per width. Keyboard steps, reload with rules and cited evidence, protected review, Knowledge state, scheduling, changed case, Theory links and export passed. Zero scoped axe violations or page overflow at 45 checkpoints. [Desktop guide](images/sprint-batch-33/operations-guides-1366.png) · [Phone guide](images/sprint-batch-33/operations-guides-390.png).

D. Disposable replica stopped. HEAD 40fed9b, clean index, 38 modified and 27 untracked including prior work. All 59 original classifications unchanged. Batch 30 ledger hash unchanged. Atlas and recovery artifacts untouched. No repository commit, push or deployment.

## Owner review

Run `npm run dev:workspace` and open [Company assessment lab](http://localhost:5173/#engineering?path=investigation). Choose a guide, then an unfamiliar case. Explain what remains unknown, the risk of your first mitigation and how you would verify recovery. Schedule a changed case through the debrief. Automation aged disposable timestamps. Real delayed transfer, mitigation judgment, physical-device and assistive-technology acceptance remain open.
