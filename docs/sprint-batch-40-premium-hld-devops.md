# Batch 40 · High-level design, DevOps and cloud

16 December 2026 · [Roadmap](careeros-remaining-completion-roadmap.md) · [Development rules](CAREEROS-DEVELOPMENT-RULES.md)

Started on master c9d5984 matching local origin/master after 40fed9b and d757875. Clean index, 16 modified files (+6,030/−31), five untracked. Preserved the existing changes. Interview 25C stays on hold.

## Objective checkpoints

Every row links to a narrated visual trace and an adjustable experiment. Times are nominal at normal speed. Infrastructure is simulated. Local fixture coverage is recorded below.

| Packet | Objective | Predict and explain | Scripted seconds |
| --- | --- | --- | --- |
| 21B.1 | [hld:requirements](http://localhost:5173/#theory/hld/hld:requirements/trace) | Does the window meet its latency promise? | 56 |
| 21B.1 | [hld:estimation](http://localhost:5173/#theory/hld/hld:estimation/trace) | How many workers cover peak plus one loss? | 54 |
| 21B.1 | [hld:apis](http://localhost:5173/#theory/hld/hld:apis/trace) | Can the old reader decode this receipt? | 59 |
| 21B.1 | [hld:ownership](http://localhost:5173/#theory/hld/hld:ownership/trace) | How many grants are issued for one unit? | 55 |
| 21B.1 | [hld:balancing](http://localhost:5173/#theory/hld/hld:balancing/trace) | Which worker receives the most requests? | 51 |
| 21B.1 | [hld:scaling](http://localhost:5173/#theory/hld/hld:scaling/trace) | How many reads finish each second? | 53 |
| 21B.1 | [hld:cache](http://localhost:5173/#theory/hld/hld:cache/trace) | Whose receipt does B receive? | 56 |
| 21B.2 | [hld:invalidation](http://localhost:5173/#theory/hld/hld:invalidation/trace) | What does a burst of four readers see? | 52 |
| 21B.2 | [hld:cdn](http://localhost:5173/#theory/hld/hld:cdn/trace) | Which image bytes arrive? | 56 |
| 21B.2 | [hld:partitioning](http://localhost:5173/#theory/hld/hld:partitioning/trace) | Does any shard exceed sixty reads per second? | 51 |
| 21B.2 | [hld:replication](http://localhost:5173/#theory/hld/hld:replication/trace) | Can the local follower serve this session now? | 54 |
| 21B.2 | [hld:multi-region](http://localhost:5173/#theory/hld/hld:multi-region/trace) | May West accept writes under the stated rule? | 54 |
| 21B.2 | [hld:queues](http://localhost:5173/#theory/hld/hld:queues/trace) | How many local effects commit? | 52 |
| 21B.2 | [hld:streaming](http://localhost:5173/#theory/hld/hld:streaming/trace) | What survives a crash between the two commits? | 55 |
| 21B.3 | [hld:outbox](http://localhost:5173/#theory/hld/hld:outbox/trace) | How many publications reach the broker? | 57 |
| 21B.3 | [hld:sagas](http://localhost:5173/#theory/hld/hld:sagas/trace) | Can this saga close now? | 53 |
| 21B.3 | [hld:rate-limit](http://localhost:5173/#theory/hld/hld:rate-limit/trace) | How many calls pass in the next burst? | 54 |
| 21B.3 | [hld:overload](http://localhost:5173/#theory/hld/hld:overload/trace) | How much work is left after five seconds? | 58 |
| 21B.3 | [hld:reliability](http://localhost:5173/#theory/hld/hld:reliability/trace) | Does the fixed window pass? | 61 |
| 21B.3 | [hld:observability](http://localhost:5173/#theory/hld/hld:observability/trace) | How much of K is still unexplained? | 59 |
| 21B.3 | [hld:disaster-recovery](http://localhost:5173/#theory/hld/hld:disaster-recovery/trace) | Which recovery targets are met? | 54 |
| 21B.4 | [hld:feed](http://localhost:5173/#theory/hld/hld:feed/trace) | Where is the extra work paid? | 57 |
| 21B.4 | [hld:storage](http://localhost:5173/#theory/hld/hld:storage/trace) | Can the catalog publish the requested version? | 58 |
| 21B.4 | [hld:notifications](http://localhost:5173/#theory/hld/hld:notifications/trace) | What is the strongest supported status? | 56 |
| 21B.4 | [hld:hld-interview](http://localhost:5173/#theory/hld/hld:hld-interview/trace) | Can this resolver distinguish absence from outage? | 59 |
| 21C.1 | [devops:git](http://localhost:5173/#theory/devops/devops:git/trace) | Does this clean text merge parse? | 56 |
| 21C.1 | [devops:build](http://localhost:5173/#theory/devops/devops:build/trace) | Will the two archives be byte-identical? | 55 |
| 21C.1 | [devops:ci](http://localhost:5173/#theory/devops/devops:ci/trace) | Which stage stops this run? | 54 |
| 21C.1 | [devops:deployment](http://localhost:5173/#theory/devops/devops:deployment/trace) | What release evidence is missing? | 52 |
| 21C.1 | [devops:containers](http://localhost:5173/#theory/devops/devops:containers/trace) | Can the next process read order 17? | 55 |
| 21C.1 | [devops:image-security](http://localhost:5173/#theory/devops/devops:image-security/trace) | How many layers must rebuild? | 57 |
| 21C.1 | [devops:networking](http://localhost:5173/#theory/devops/devops:networking/trace) | Does ingress reach the service listener? | 58 |
| 21C.2 | [devops:config](http://localhost:5173/#theory/devops/devops:config/trace) | Does this process accept the order? | 54 |
| 21C.2 | [devops:iam](http://localhost:5173/#theory/devops/devops:iam/trace) | Which request is allowed? | 58 |
| 21C.2 | [devops:storage](http://localhost:5173/#theory/devops/devops:storage/trace) | How many KiB must this client write? | 59 |
| 21C.2 | [devops:compute](http://localhost:5173/#theory/devops/devops:compute/trace) | How many requests must wait at arrival? | 55 |
| 21C.2 | [devops:orchestration](http://localhost:5173/#theory/devops/devops:orchestration/trace) | How many ready targets does this Service select? | 53 |
| 21C.2 | [devops:probes](http://localhost:5173/#theory/devops/devops:probes/trace) | What happens at the failure threshold? | 55 |
| 21C.2 | [devops:release](http://localhost:5173/#theory/devops/devops:release/trace) | At what weight does the rollout stop? | 58 |
| 21C.3 | [devops:iac](http://localhost:5173/#theory/devops/devops:iac/trace) | Does the original add-one plan still describe the change? | 57 |
| 21C.3 | [devops:observability](http://localhost:5173/#theory/devops/devops:observability/trace) | What does the checkout metric say? | 59 |
| 21C.3 | [devops:incident](http://localhost:5173/#theory/devops/devops:incident/trace) | Can the incident be closed under this policy? | 54 |
| 21C.3 | [devops:backup](http://localhost:5173/#theory/devops/devops:backup/trace) | Is this restore candidate eligible? | 61 |
| 21C.3 | [devops:cost](http://localhost:5173/#theory/devops/devops:cost/trace) | What is the combined modeled charge? | 57 |
| 21C.3 | [devops:devops-interview](http://localhost:5173/#theory/devops/devops:devops-interview/trace) | What response fits the release gate? | 58 |

## Coverage and learning evidence

**45/45 new objectives.** HLD has 25 editions, 1,384 scripted seconds and 100 experiment combinations. DevOps has 20 editions, 1,125 seconds and 80 combinations. The [curriculum ledger](premium-theory-objectives.csv) maps each of the 215 canonical IDs to one public teaching route and one protected edition. The four original pilots and 211 trace labs cover all ten subjects. The earlier 29 Watch/Explore routes remain available.

Each new lesson couples five narrated English and Hinglish cues with code, arithmetic or diagnostic observations. Select a label to inspect one component across the elapsed steps. Charts keep a common scale, while routing, pipeline and history diagrams show changes in ownership, eligibility and state. Pin a simulation run, change one input, predict the difference and compare both outcomes. Comparisons are temporary practice. Saved position, confidence, first responses, assistance and the seven-day return use the existing contracts.

The 90 new private cases ask for an outcome and its mechanism. Free reasoning remains ungraded. The trace desk points to Engineering Lab, Company Assessment sessions, Project Studio, the knowledge map, Study Tutor and Interview Lab. All 211 engineering references agreed with registered lab names. Navigation awards no evidence. Confirmed transfer outcomes feed Knowledge Engine, Tutor and Revision under the original concept ID.

## Verification boundaries

The [author fixture](verification/batch-40-architecture.py) passed **10/10** with Python 3, Git, Node and JDK 21. It uses temporary files, isolated SQLite databases and the existing OrderCheck Java source. No application endpoint executes learner code.

| Packet | Independently exercised | What remains simulated |
| --- | --- | --- |
| 21B.1 | Latency distribution, guarded final-unit update and cache isolation by owner | Traffic mix, request routing, worker throughput and API evolution |
| 21B.2 | Versioned cache keys, separate database copies and receipt deduplication across partitions | Edge propagation, distributed fencing, broker acknowledgements and replication timing |
| 21B.3 | Atomic outbox rollback, constant-rate backlog and restoration from an independent earlier copy | Saga recovery, limiter distribution, trace attribution and recovery deadlines |
| 21B.4 | Scoped identities and stored byte verification support the reasoning | Fan-out, upload grants, provider events and origin availability |
| 21C.1 | Git index versus working tree, clean three-way text merge that fails Node parsing, fixed-date JAR equality, timestamp drift, digest-preserving promotion and Java input checks | CI runner, image layers, namespaces and ingress |
| 21C.2 | Same JAR with two configuration limits and missing configuration, file payload sizes, canary rates counted from individual requests | Workload grants, host capacity, Kubernetes reconciliation, probes and traffic shifting |
| 21C.3 | Independent SQLite recovery, deletion propagation, valid snapshot checksum with deliberately corrupted imported relationship | Infrastructure plans, telemetry, incident controls and hypothetical billing credits |

These experiments did not provision or operate a cluster, container daemon, cloud account, broker, CDN or messaging provider. SQLite copies illustrate selected storage invariants. They do not reproduce distributed storage guarantees.

## Release checks

- `npm test` passed **746/746**, including all 697 baseline tests, 45 edition tests and [four coverage and outcome checks](../tests/architecture-traces.test.ts). Zero failed, skipped or cancelled. All 180 input pairs were exercised. Both private stages were checked across prediction/reason combinations, assistance, early access, original responses, exact replay and revision timing. Final focused rerun passed 223/223.
- Chrome via `tests/java-pilot-browser.mjs` groups h40a–d and v40a–c passed **135/135** journeys at 1366, 390 and 820 px. Recorded 135 temporary captures and 270 matching first-cue speech starts with Isha Premium. Checked subtitles, language, seeking, pause, fullscreen, keyboard, bounds, reduced motion, pin/compare, retry payload equality, protected disclosure, draft/position recovery and changed return with a shifted clock.
- The diagram inspection pass initially found a gap in the selectable chart row, followed by an axe visible-name mismatch. Extended hit areas and used the visible SVG text for button names. `--inspect40` passed **135/135** keyboard, pointer, history, scoped axe and overflow checks after correction. `--diagram-sample40` passed 15/15 additional end-to-end journeys across all five diagram types. Rechecks are excluded from the original 135.
- `tests/theory-workspace-browser.mjs --architecture-only` passed shorthand route refresh, all 45 design routes and six existing labs, four DevOps labs, curriculum search, continuation, protected resume and desktop/mobile axe. The complete route check passed 215 objectives, 29 prior Watch/Explore routes, 215 visual revisions and interview prompts, and 517 internal link instances.
- Strict lint, both TypeScript projects, content validation, API compilation and both production builds passed. The first HLD build exceeded Vite's chunk warning threshold. Caching public narration separately brought the final narration and shared player chunks to 315.47 and 245.61 kB without raising the threshold. The Batch 13 artifact scan checked 93 web and 15 theory files. No protected question, explanation or remediation strings from 430 cases or private rubric text from 223 entries were detected. The private import positive control was rejected.
- Protocol 25. `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` passed two daily launches, version mismatch, persistent authentication, historical navigation, draft recovery through an induced compiler failure and API restart, and clean shutdown. Disposable v5 tests included all 211 trace IDs and the legacy snapshot fixture, both required markers, field-equivalent restoration, repeat adding zero and forced late rollback at 3,799,999, 3,800,000 and 8,000,000 bytes under the applicable limits.
- Two 1,600-character three-byte explanations per trace produced 455,026 JSON bytes for the 45 new rows and 2,132,928 for all 211. The envelope and other learner records require additional capacity. These are synthetic sizes.

## Owner review and remaining limits

Run `npm run dev:workspace`. Open [replication](http://localhost:5173/#theory/hld/hld:replication/trace) and track the follower. Pin an unguarded read, then require version nine. In [release](http://localhost:5173/#theory/devops/devops:release/trace), compare overall and candidate error gates, then change schema compatibility. Record first exposure and assistance. Revisit the changed cases after seven actual days.

Implementation coverage is **215/215**. Human narration quality, physical devices, assistive technology, genuine delayed learning and the original 19A owner decision remain open. The historical Batch 15 mobile Tutor timeout remains separate. Interview 25C stays on hold. The [matrix](careeros-original-requirements-matrix.md) retains 59 classifications with 24 implemented, 28 partial, five externally blocked, EXT-03 missing and EXT-05 excluded. The 38 overlapping owner checks remain.

Final local state on master c9d5984, clean index, 18 modified tracked files (+11,538/−53) and ten untracked including prior work. Starting paths retained. `git diff --check` passed. Synthetic memory and disposable local storage only. The replica shut down cleanly. Original Atlas and independent recovery artifacts were untouched. No commit, push or deployment.
