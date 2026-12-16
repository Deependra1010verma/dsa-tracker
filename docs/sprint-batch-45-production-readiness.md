# Batch 45 · Production readiness and remaining quality

## Checkpoints

1. Entered on master at 33b7aca, local origin/master and origin/HEAD matching, after c9d5984, 40fed9b and d757875. Index empty. Preserved Batch 44's ten tracked modifications (+158/−24) and five additions. Read the development rules, matrix, roadmap and functional ledger. Copied tracked and pending sources without ignored files to /private/tmp/career45/app. No remote inference.
2. Isolated npm ci installed 169 packages. Initial sandbox DNS failure resolved by an authorized registry check. npm audit reported zero findings across 236 dependencies. Started a unique loopback replica. Next verify shared throttling, pre-parser boundaries and opt-in recovery of the four sets of device preferences.
3. Atomic window, missing configuration and early parser tests passed. The first marked export exposed a reader feature-count mismatch. Adding the validated plan to the reader inventory repaired it. Replica 793/793, memory 779 plus 14 skips. The first multi-tab fixture needed an explicit browser context. It then reproduced lost Escape focus after Confirm restore disappeared. Restored dialog focus and passed all three widths including repeated restore.
4. A DOM/resource trace showed a roughly 300 ms wait between workspace download and Home creation. A transition alone had no effect. Loading the signed-in shell explicitly moved the shell earlier but left a second wait for Home. Co-loading Home and personal practice with that authenticated chunk moved Home readiness from 476 to 156 ms after navigation in a local probe. Next verify on the final build, including interrupted chunk recovery.
5. Final signed-in startup and recovery tests passed. The download fault initially blocked only one request. Holding the chunk unavailable through the retry prompt and releasing it before Reload verified recovery. A temporary measurement script with unused imports triggered lint in the isolated copy. Moved the probe outside the candidate and repeated strict lint. After inspecting the mobile capture, grouped the checkbox with its label and tightened backup spacing. Repeated both builds, lint, both TS projects, content checks, scan and all three product widths. The temporary controller exited 0. Next steps require owner evidence or authorized infrastructure.

## Decision

**Local verification passed. Hold internet promotion.** No remaining reproducible local implementation defect was identified in the tested original contracts. The optional extension remains absent by design pending consent. The historical Batch 15 timeout still lacks a matching causal trace. Browser tests cannot resolve human comprehension, real work performance or native accessibility. No new acceptance statuses were awarded.

[Permanent matrix](careeros-original-requirements-matrix.md) · [Roadmap](careeros-remaining-completion-roadmap.md) · [Batch 44 ledger](sprint-batch-44-functional-completion.md) · [Recovery contract](data-reliability.md)

## Corrections and boundaries

- **Authentication.** Hosted workers use one atomic MongoDB failure window per owner database. Eight failed attempts in ten minutes block new logins until the original deadline. There is no extension on blocked requests. A successful login outside lockout resets failures. One operational row with a TTL index stores count and expiry, without submitted credentials or IP addresses. Failure to access configured shared storage returns 503. This is distinct from edge traffic control. A deliberate flood could still deny the owner new logins during a window. Keep edge rate limits. Local development retains the existing per-process IP limit. See [OWASP login throttling](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling).
- **Request boundaries.** Apply no-store and defensive headers before API errors. Check origin before login parsing. Limit login JSON to 16 KiB. Authorize private routes before 2 MiB general and 4 MiB backup parsing. Controlled invalid JSON, cross-origin, oversized, anonymous and unsupported-encoding cases returned 400, 403, 413, 401 and 415 respectively. Two isolated function workers shared eight 401s and four 429s across 12 concurrent failures. A valid login remained blocked until simulated expiry. The other worker accepted the session, then refused it after logout. Twelve-hour signed expiry, server-side digest lookup, Secure hosted host-only cookie, HttpOnly, Strict and path checks retained. One owner per database remains required.
- **Deployment.** Added static framing, content-type, base URI, object and referrer controls plus API cache exclusion in vercel.json. Express mirrors these protections. Preview rejects an exact copy of an exposed production binding. This cannot identify equivalent database aliases. Missing metadata, preview-only binding, production precedence, cookie isolation, unavailable storage and two cold starts were exercised through the actual handler on loopback. Checked web output, API entry, rewrites and 60-second function configuration locally. Consult [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) and [function limits](https://vercel.com/docs/functions/limitations). No hosted build, real routing or cloud payload measurement.
- **Private files and CI.** Git, Vercel exclusions and Vite dev restrictions now cover personal plan and evaluation downloads. Checked ignored names, synthetic dev-file requests and both protected builds. A limited tracked and pending source scan for private key headers, credential-bearing Mongo URIs and common token patterns flagged no paths. This cannot attest to deployed secrets. Keep arbitrary user-named note exports outside the repository. CI has read-only contents permission, no persisted checkout credentials, UTC, high-severity npm gate, zero replica skips and two more browser checks. Parsed all 12 workflow steps and checked referenced scripts. No Docker daemon socket at the checked local paths. No Linux or hosted result claimed.
- **Recovery and access.** Protocol 28 adds optional marked v5 personal plans. Default storage remains browser-local and signed-in workspace scoped. In Settings → Backup and restore, opt in to include set 1–4 plans. Standalone per-set files remain available. Counts use device-local solved dates. The shared validator rejects malformed, extra, duplicate and mismatched data. The checksum covers the plan. An older reader must refuse the new feature. Each set remains capped at 256 KiB before envelope escaping. Up to 1 MiB of raw preferences, zero new study events or learner rows. Existing 3.8 MB browser and 32 MB direct limits stay in force. The CLI cannot install browser preferences. A device storage failure after database success is separate. Retain the backup, resolve storage access and preview again. Existing slots win. No background synchronization.
- **Usability.** Restore now recovers keyboard focus after its initiating control disappears. The owner can dismiss with Escape. The planning workflow includes stale-tab detection and reload, default-off consent, exact JSON recovery including archived IDs, repeat apply, and scoped Previous/Next. The signed-in workspace keeps its own dynamic import with a reload option on failure. Home and personal practice now load with that chunk, eliminating a measured wait before API reads. No authenticated data request was moved before sign-in.

## Verification evidence

macOS arm64, Node 22.24.0, Chrome 159.0.8154.107, Corretto 21.0.13.1 and local C++17 compiler. UTC suites ran in source copies without dotenv. All mutations used synthetic memory or generated disposable databases on a single loopback replica. Browser and author scripts used successive builds, with affected checks repeated after corrections. Earlier preserved recovery artifacts and original records were untouched.

| Check | Observed result |
| --- | --- |
| npm ci and npm audit --json | Fresh locked install. Zero reported advisories. npm warned about install script review for esbuild and fsevents. No package changes. |
| npm test with DSA_TEST_MONGO_PORT | 793 passed, zero failed, skipped, cancelled or todo in 62.825 s. Compared TAP names with multiplicity to Batch 44. All 789 retained and four added. |
| npm test without replica | 779 passed, zero failed, 14 Mongo-only skips in 15.186 s. |
| npm run lint, typecheck, build, theory:build, content:check | All exited 0, including API compilation. 239 objective routes, 938 unique placements, 173 duplicate address groups, 23 mixed and ten contextual packs. |
| npm run verify:java and npm run verify:dsa | 178 Java fixtures, 11 generics examples and 126 configurations, 82 standard examples and ten negative compilation fixtures. Nine mixed and 60 further numeric checks plus 52 C++ samples and boundaries. Author-only execution. |
| node --import tsx docs/verification/batch-13-artifacts.mjs | 100 web and 15 theory files. Zero protected rubric matches among 247 entries. Protected 478 theory, 69 mixed and 70 engineering cases withheld. Private import positive control rejected. |
| Replica recovery | Verified legacy reads, field-equivalent disposable restores, wrong destination, size limits, concurrent revisions, late transaction rollback, repeated zero additions, marked plans, tampering and downgrade refusal. No provider recovery or original database operation. |
| CI Chrome journeys | All 14 scripts in the revised workflow passed locally, including seven Java scripts, workflows, interviews, core, DSA evidence, Tutor, product and mobile defense. Separate Problems flow recovered an offline note after Chrome restart on the same occurrence. |
| Additional journeys | theory-workspace-browser passed 239 objectives, 29 Watch/Explore routes, 239 visual revisions and interview prompts and 546 links, both languages, stalled speech, subtitle recovery, seek, speed, keyboard and fullscreen. Defense 820, Studio 390 center, external 390, planner recovery and career journeys passed. Verified confirmed gap return, assisted practice, lost receipt, expiry, conflicts and resumption. |
| Mobile and accessibility | 390/820/1366 product checks include scoped axe, overflow, 200% Home font reflow, keyboard, reduced motion and dark/light layouts. One 390 px Tutor retry received 503 at 156 ms then recovered. The historical Batch 15 cause remains unknown. |

For reproduction run the [workflow commands](../.github/workflows/ci.yml) in a clean copy with synthetic bindings. Additional plain scripts use `node tests/NAME.mjs`. Use `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/NAME.mjs` for legacy-launcher with LEGACY_BROWSER=1, defense, studio, external, planner-recovery and career browser scripts. Use DSA_AXE_PATH pointing to axe-core and a fresh DSA_TEST_MONGO_PORT. Local evidence lives under `/private/tmp/career45` including rc-results, rc-replica, rc-memory, rc-knowledge, done-gates, done-scan, 27 final synthetic product captures in done-shots and three Tutor captures in tutor. Initial failed attempts remain in those logs. Do not publish captures.

## Local measurements

The workspace launcher announced readiness at 626 and 488 ms on two starts with shutdown, stale binding, mismatched protocol, deliberate API compile failure and recovery. One browser DOM trace measured the interval from workspace JS completion to Home API start falling from 320 to 20 ms. Post-login Home locator timings at 1366/820/390 were 786/805/799 ms before and 89/89/85 ms on the last product run. Search took 6/4/4 ms. These include automation polling. They do not estimate real network gains.

| Warm median in ms | 1366 before → after | 390 before → after |
| --- | ---: | ---: |
| Home | 820.8 → 56.1 | 817.5 → 30.4 |
| DSA search | 822.9 → 68.2 | 819.8 → 50.7 |
| Java types | 818.2 → 824.4 | 805 → 52.5 |
| Tutor | 830.5 → 47.8 | 811.8 → 47 |

`node tests/knowledge-performance.mjs --map` reloads each route four times and uses the last three for the median. Java timings varied, including an 816 ms first mobile visit. No general Java speedup claimed. Ten warm HTTP observations per endpoint gave desktop/mobile medians of 2.2/2.2 ms for Tutor (7,846 bytes), 49.7/43.8 ms for backup (1,037,034 bytes), 3.1/2.5 ms for database Knowledge (2,482 bytes) and 3.4/2.4 ms for records (2,028 bytes). The final product demo measured 16.7 ms Home and 0.8 ms discovery. Local workloads overlapped.

Final entry JS 212.82 kB (68.14 gzip), authenticated workspace 224.70 kB (68.11 gzip, previously 62.38), largest lazy JavaLearningView 409.12 kB (115.08 gzip). The startup change trades about 5.7 kB gzip on non-Home authenticated entry for earlier Home access. Large full-set reads and sustained physical-device performance remain measurement questions.

## Individual partial requirements

The [Batch 44 evidence](sprint-batch-44-functional-completion.md#gap-and-completion-ledger) remains the reference for unchanged content. All 27 partial IDs are listed individually. The right column is the specific outstanding gate.

| ID | Current local path | Remaining gate |
| --- | --- | --- |
| HOME-05 | Restore focus, reflow and keyboard recovery | Physical phone and laptop, native screen reader, zoom and one-handed return |
| DSA-02 | 836 reviewed placements at 630 addresses, 102 unverified at 91 | Confirm 64 destinations and review 27 taxonomy exclusions with legitimate evidence. Preserve 27 identity warnings, 75 title variations and four difficulty conflicts. |
| DSA-06 | Blind strategy choices and cost comparisons | Human review of invariant, proof and complexity on unseen work |
| DSA-07 | Confidence, help, first exposure and delayed checks | Observe unfamiliar independent solving after a delay |
| DSA-08 | Confirmed recurring mistakes and targeted repair | Time five real reflections and check later benefit |
| EXT-01 | Manual exact-occurrence logging and interrupted handoff | Real provider returns, lost tabs and ambiguous duplicates |
| TH-01 | Java predictions and pilot paths | Owner decision on four 19A pilots and changed explanation |
| TH-02 | Database and ORM predictions | Delayed isolation, fetch and durability explanation |
| TH-03 | OS and network diagnosis | Independent changed diagnosis after seven days |
| TH-04 | Spring request and failure tracing | Identify the failed boundary and retry implications unassisted |
| TH-05 | LLD and HLD transfer | Defend an alternative after capacity or partition changes |
| TH-06 | Git, delivery and rollback labs | Independent release and recovery judgment |
| TH-07 | Commit, relay, replay and replica paths | Explain cross-subject consistency after failure |
| MED-01 | Manipulable traces and playback | Owner prediction and causal continuity judgment |
| EDU-01 | Protected first and delayed responses | Genuine first exposure and seven-day outcome with help recorded |
| TUT-02 | Miss to prerequisite to lesson | Judge relevance across domains |
| TUT-03 | Budget, deadline and missed-work adjustment | Compare actual workdays, weekends and difficulty |
| ENG-01 | Protected service and debugging cases | Implement a real repair and explain regression evidence |
| ENG-02 | Frontend lessons and loan form | Independently deliver an accessible draft-preserving client change |
| ENG-03 | Merge and rollback fixtures | Review a real diff, ADR, failed check, repair and release decision |
| PROJ-01 | Refused milestone, repair and resume | Real implementation and second-device return |
| PROJ-02 | Traceable claims and redacted export | Verify actual contribution and inspect disclosure on device |
| INT-02 | Project defense and changed follow-up | Rehearse an actual full-stack artifact |
| INT-04 | Written and spoken reflection | Human judgment of clarity and trade-offs |
| PLAN-02 | Confirmed gap and exact return | Real week with competing commitments and deadline |
| CAR-03 | Weekly review and interview return | Follow a real goal and assess duplicate effort and usefulness |
| OPS-04 | Earlier signed-in startup and local timings | Sustained device and larger-workspace latency including Java variability |

**Other open contracts.** MED-03 remains implemented but unverified for naturalness and pronunciation. EXT-03 is the sole absent implementation, consent-gated pairing, revocation and offline replay. EXT-04 needs permitted verdict access and account proof. CO-02 needs source identity and reuse rights. CO-03 needs an authorized employer source. OPS-05 needs actual hosted security and recovery checks. EDU-02 needs voluntary longitudinal evidence. EXT-05 remains excluded. The other 24 rows retain 21 functional and three product-criteria verifications. The 44 overlapping owner checks remain separate. No platform access, invented metadata, learner execution, mandatory payment or learning claim was added.

## Production release checklist

- [ ] Freeze the exact source and matched artifacts. Obtain independent review, check automatic deployment triggers, then run authorized Linux CI with Node 22, Java 21, GCC, Chrome and a disposable writable Mongo 8.0 replica. Require zero replica skips, current dependency and secret review, both builds and positive control.
- [ ] Verify destination identity, accounts and privileges independently. Scope MONGODB_URI to production and PREVIEW_MONGODB_URI to synthetic preview. Verify Vercel target metadata, alias precedence, separate signing secrets and login pairs. Disable demo, empty restore and local workspace flags. Confirm session and throttle collection privileges and TTL indexes.
- [ ] On authorized preview check HTTPS, cookies, logout across workers, anonymous and cross-origin refusal, static and API headers, shared login limit and edge flood controls. Verify host routing, timeout, request and response limits, log redaction, health, protected reveal and plan recovery.
- [ ] Before promotion preserve drafts, separate device exports, native off-device snapshot, compatible v5 file and last healthy release ID. Rehearse provider recovery to a separate empty destination, compare fields and confirm zero repeat additions. Require explicit promotion approval.
- [ ] Stop traffic and writes on identity mismatch, data drift, auth failure or exposure. Preserve new writes. Roll back both layers only with compatible readers and edge protection. Older versions may reject marked plan files or lose shared throttling. Reconcile on a separate restore before reopening. Follow the [full runbook](sprint-batch-43-final-release-audit.md#safe-production-release-and-rollback).

Final non-document source digest **51d8a6b2e05ea84396841c671530448c6a4dd85cdf40214e256896f72e5fb2f9**. Hash sorted nonempty paths from `git ls-files -co --exclude-standard -z` outside docs, each path followed by NUL and its raw SHA-256 digest. Master 33b7aca, empty index, 29 modified tracked files and seven untracked additions including the Batch 44 baseline. No commit, push, deployment or original Atlas mutation. No hosted CI, native assistive technology, physical device or learner outcome verification.
