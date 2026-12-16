# Batch 43 · Independent final release audit

## Checkpoint ledger

1. On 16 December 2026, master and local origin/master at c9d5984d322bd9a294078b2036f76a26d4060626, origin/HEAD pointing to origin/master, following 40fed9b and d757875. Empty index diff, 59 modified tracked files (+15,603/−240), 17 untracked files. Preserved this state before editing. The nonignored working tree including untracked sources is the candidate. The local ref alone lacks these changes. No remote state inferred.
2. Archived the input in a new private temporary directory. Start tar SHA-256 f2c8bf11a0fb91991598780d2a956d2c1fbd5f60adf7c939c5554585cca6085e. Excluded local secrets, installed dependencies and outputs. Fresh offline install, static checks, builds and protected scan passed. UTC memory 772 passed, 13 skipped. Verified a single writable loopback member and ran the full suite separately, 785 passed with zero skips. Next verify the independent recovery drill, objective integrity, author fixtures and browser results.
3. Rehearsed pinned BSON and v5 recovery on a separate short-lived replica, confirmed zero repeat additions and stopped it. Ran the application journeys. The Knowledge Map lost the diagram return, and a busy debrief failed contrast. Reproduced the missing map link with the new regression against the original source. Next isolate both corrections and repeat affected journeys.
4. Corrected the two regressions, froze a second clean source copy and used a fresh networked install. Extended the standalone editorial check to cover the missing frontend group. Compared the baseline and final TAP test names including multiplicity. Every baseline name remains. The single addition checks coexisting visual recall and trace routes. See the final gates below.

## Verdict

**GO for private, single-owner local use. Feature development is frozen. HOLD internet production, owner sign-off and learning claims.** No reproducible critical local blocker remains. This is a release decision for the tested files. It grants no authorization to publish or deploy. The original vision includes sustained independent work, retention and credible personal evidence. Automation cannot establish those outcomes.

The [permanent matrix](careeros-original-requirements-matrix.md), [roadmap](careeros-remaining-completion-roadmap.md), [vision audit](sprint-batch-18-original-vision-audit.md), [rules](CAREEROS-DEVELOPMENT-RULES.md) and [Batch 42](sprint-batch-42-production-readiness.md) define the claims examined. The individual findings below take precedence over historical counts.

### Reproduce the candidate

On this workspace the release input contains 1,091 files. SHA-256 **104f0fc6dc8a544c25b52165533a231fc5ab2a0d707b0d9bb9f342000ba0e186** matched the isolated build tree. From the root, hash the sorted UTF-8 paths in `git ls-files -co --exclude-standard -z`, omitting only this report, the permanent matrix and the completion roadmap. Feed each path, one NUL byte and the raw 32-byte SHA-256 of its contents to a single SHA-256 in that order. This includes tests, fixtures, CI, earlier reports and the updated editorial checker. The [239-row CSV](premium-theory-objectives.csv) SHA-256 is `beab55c6c70cfdf56865aafdd8b6f051bb300caadb9ca1ccef37add19e58c840`. No content edition, schema, storage budget or API protocol changed in Batch 43. Daily entry stays `npm run dev:workspace`, protocol 27.

### Confirmed corrections

- **Knowledge → visual recall.** On the original build, `#knowledge/net:http` timed out waiting for **Recall diagram**. The original map returned undefined because the first matching edition was the newer trace. [map.ts](../src/api/knowledge/map.ts) now finds the visual route separately, retaining the direct transfer. [Regression](../tests/knowledge.test.ts) failed against the original implementation and passed for all 15 affected concept IDs across nine episodes, plus two negative controls. The browser scheduled a reminder, revisited it with a synthetic past clock, completed it, retried a 503 and recovered the same evidence and Tutor plan at all three widths. The visual exercise retains its own assessed concept.
- **Interview Lab contrast.** The 1,366 px light debrief scan found five controls at 3.98:1 while the enclosing fieldset disabled them during a save. [Career styles](../src/components/career/career.css) preserve full text opacity and mark that state with a dashed border and inactive cursor. The write lock remains. All six audited states passed at each width without relaxing axe or adding sleeps.
- **Verification coverage.** The [standalone curriculum checker](verification/batch-13-curriculum.mjs) had a fixed 215-objective list. It now includes all 24 frontend definitions, verifies catalog identity and checks their teaching text, trade-offs, mistakes, sources, diagrams and prompts. The learner content is unchanged.

## Evidence ledger

### Installation, code and operational gates

macOS arm64, Node 22.24.0, npm 11.19.1, UTC, Chrome 159.0.8154.107, axe-core 4.14.1, MongoDB 8.2.6 single-member replica. All test mutations used memory or generated loopback databases. Inherited private bindings were cleared. The original Atlas workspace was never connected. Native and portable recovery inputs were read only.

| Check | Observed evidence |
| --- | --- |
| Installation | Initial `npm ci --offline --no-audit` installed 169 packages. Corrected copy `npm ci` installed 169 and audited 170. Registry `npm audit --json` on the identical lock reported zero known advisories. The first sandboxed request failed DNS. npm warned about future script approvals for esbuild and fsevents. |
| Baseline and final tests | `npm test` in memory initially passed 772/785, 13 Mongo-only skips. With `DSA_TEST_MONGO_PORT` bound to the verified disposable primary, 785/785 passed in 65.077 s. Final memory passed 773/786 with the same 13 skips in 22.287 s. Final replica **786/786 in 112.856 s**, zero failed, skipped, cancelled or todo. Suites ran sequentially. Other browser workloads overlapped, so durations are not benchmarks. |
| Build and code | `npm run lint`, `npm run typecheck` for both projects, `npm run content:check`, `npm run verify:dsa`, `npm run build` including API compilation and `npm run theory:build` all exited zero on both copies. |
| Private material | `node --import tsx docs/verification/batch-13-artifacts.mjs` checked 105 web and 15 theory files. No matches for protected strings from 478 cases, 247 rubrics, 69 mixed or 70 engineering cases. The scan includes decision and external variants. The build rejected the private-module positive control. Both dev configurations excluded private sources. String checks cover known material only. |
| Access | [API](../tests/api.test.ts) and [deployment](../tests/deployment.test.ts) tests covered required login, 401, origin and expiry rejection, local throttling, unavailable storage, no-store reads, aliases, secure hosted cookie settings, preview isolation, cold starts and selective session revocation across instances. [Auth](../src/api/auth.ts) uses one workspace identity, 12-hour sessions and a process-local failure map. This provides no shared multi-instance throttle or multi-tenant isolation. |
| Legacy and recovery | Used the pinned [Batch 15](sprint-batch-15-legacy-compatibility.md) digests, verified a new single-primary loopback target and used separate generated destinations. `scripts/verify-bson-snapshot.mjs` matched every raw collection checksum after transactional restore. The v5 file matched its digest. `decodeBackup`, preview, token-bound apply and re-export matched records and historical metadata, with zero conflicts and zero additions on repeat. No private files, token values or learner examples entered the repository. |
| Failure injection | [Mixed generation](../tests/legacy-recovery.test.ts) preserved sparse Set 4, shaky statuses and unresolved activity at 3,799,999, 3,800,000 and 8,000,000 bytes. A late unique-index failure left zero rows before a successful retry and repeat. [Growth](../tests/growth.test.ts), deployment and domain tests covered historic readers, refused downgrades, linked decisions, edition limits, the 3,800,000-byte browser and 32,000,000-byte direct limits. Expanded storage requires confirmation. |
| Launcher | `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` on the disposable replica completed two starts and stops with stale shell settings, durable login, Set 4, unresolved activity, induced API compile failure and same-origin offline draft recovery. Suite also exercised stale processes and version mismatch. |

### Learning, technical accuracy and assessment

The [objective ledger](premium-theory-objectives.csv) is the item-level index. All 239 owner decisions remain pending. The current [catalog](../src/api/tutor/catalog.ts), search index, protected routes, Knowledge nodes and written question IDs matched. The Knowledge graph contains 268 nodes and 361 edges. The bank contains 239 public practice stems plus eight protected cases with 247 distinct private rubrics. Public practice and first exposure are different evidence.

A separate disposable enumeration joined each CSV ID, title, route and edition to the live modules. Four pilots and 235 trace editions had 478 distinct prompt texts. For both stages I exercised all nine outcome × mechanism pairs with synthetic first responses through `applyProgress` and `caseFile`. Across **4,302 combinations**, each stage had one fully matching pair. Pre-submit responses exposed prompt and revision only. Replacements and delayed reads and writes one millisecond early were refused. The seven-day boundary was accepted. [Flow tests](../tests/flow.test.ts) also compare trace grades to separately listed expected selections and check replay, assistance, reminders and Tutor. Distinct text alone cannot prove a task is genuinely unfamiliar to a learner.

| Area | Objectives | Trace settings enumerated | Independent technical evidence and limits |
| --- | ---: | ---: | --- |
| Core Java and OOP | 25 + 15 | 156 + 98 | Four pilots separately covered shared references, defensive copying, visibility and atomicity. Java 21 excerpt and compiler checks support the other traces. A modeled interleaving gives a possible execution, not its probability. |
| DBMS and Hibernate | 25 + 15 | 161 + 78 | PostgreSQL and Hibernate fixtures exercised SQL results, visibility, flush, identity and stale locking. A simulated shared cache cannot establish a live provider's fetch cost. |
| OS and networks | 20 + 20 | 82 + 92 | Process and file behavior, synchronization, loopback TCP/UDP, service identity and HTTP checked. Scheduling and network timings depend on the supplied model. |
| Spring and LLD | 30 + 20 | 120 + 80 | Embedded service, validation, ownership, transaction and design tests. Alternative architectures and operational failure choices require explanation. |
| HLD and DevOps | 25 + 20 | 100 + 80 | Capacity, cache, replication, outbox, merge, recovery and canary fixtures. These are local failure models. No cloud rollout took place. |
| Frontend | 24 | 96 | Native form submission, invalid data, retry, React state, hydration, layout and cache controls. Independent delivery of an accessible application remains open. |

The 1,143 trace settings produced populated excerpts and state traces, with more than one distinct trace per edition. The 235 five-step stories had both language cues and a code or observation step. The four pilots use their separate scene model. Chrome traversed **239 overviews, 239 quick revisions, 239 interview prompts, 29 Watch/Explore entries and 546 internal link instances**. The overview diagrams for 193 objectives still use two separate pairs. This limits their value for explaining a multi-stage causal chain. The trace and experiment are important in those lessons. The audit found no additional reproducible wrong grade in these checks. It did not independently certify every sentence, distractor, translation or real-world assumption.

Author checks on the unchanged content used the following fixtures.

- `npm run verify:java` initially found no system JDK. With Corretto 21.0.13.1 it matched 178 Collections fixtures, 11 generics examples and 126 playground configurations, 82 Core Java executions and ten negative compilations.
- `node --import tsx docs/verification/batch-30-excerpts.mjs` prepared 248 Java checks, six compiler cases and 239 database examples. Offline Maven 3.9.11 ran the generated project (21 tests), `scripts/db-verification` (22) and `scripts/spring-verification` (44), all with zero failures, errors or skips and disposable embedded databases.
- Python 3 ran `batch-38-systems.py`, `batch-38-network.py` and `batch-40-architecture.py` under [verification](verification/). Three systems groups, four network groups and ten architecture tests passed. Local network fixtures required loopback permission. Node ran `batch-41-frontend.mjs` and `batch-41-next.mjs` with a temporary Next.js 16.2.9 prefix. Both passed.
- C++17 with Apple Clang 21, warnings as errors, matched nine mixed cases, 60 further numeric results and 52 sample and boundary fixtures across ten programs. No learner code was executed.

### Browser and integration evidence

All eleven [CI browser scripts](../.github/workflows/ci.yml) exited zero on both builds. This includes workflows, seven Java lesson suites, interview, core foundations and DSA evidence. The corrected build also passed the CI decision journey at 390 px and the two larger sizes. Each run used synthetic credentials or demo mode. Set `DSA_AXE_PATH` to the installed axe-core script, supply only the disposable replica port where required and run from a clean build with no private dotenv. For TypeScript-backed journeys use `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/defense-browser.mjs 390` and the corresponding script and arguments below. Plain `node tests/problems-browser.mjs` initializes itself. My first extra preload propagated to its fork and cleared the fixture login. The plain invocation passed unchanged.

| Journey | Evidence and limits |
| --- | --- |
| Daily work | `product-browser` passed Home launch, empty continuation, keyboard search, revision, interview deep link, occurrence return and backup entry at 390/820/1366. Synthetic post-login Home times were 872/806/788 ms, search 8/11/10 ms. These single local observations include harness overhead. |
| DSA | `problems-browser` passed at all three widths including filters, stars, notebooks, conflicting edits, restore and recovery of an offline note after Chrome restart. `dsa-evidence-browser` passed desktop/mobile retry, session loss, linked follow-up and quick log. `dsa-mixed-browser` at 1366/390 used the UI for ten cases and authenticated HTTP for 59, with gated delay, hint, reflection, stubbed provider, manual verdict and schedule return. |
| Tutor and Knowledge | `tutor-browser` exercised delay, retry, refresh, expiry, alternatives and cross-device pause/resume. `tutor-adaptive-browser` passed at 390 and 1366 with changed deadline, restart and confirmed adjustment. One fresh combined mobile Tutor run passed. The historical Batch 15 timeout still has no established cause. `knowledge-browser` passed at 390/820/1366 after correction including an interview uncertainty → database prerequisite → lesson and the scheduled diagram return. |
| Theory | `java-pilot-browser` with no range flag passed all four pilots at 1366 and 390, including local English and Hinglish utterance starts. `theory-workspace-browser` with separate `--frontend-only`, `--systems-only`, `--spring-design-only` and `--architecture-only` runs passed on the corrected build, including the frontend loan-form handoff, playback, selected cross-context assessment returns and curriculum traversal. Full interactive submission in Chrome for every trace was outside this sweep. |
| Project and career | `studio-browser 390 center` exercised milestone refusal, offline ADR, revision conflict, five-minute plan, referral, evidence edition, interview, rejection and separate offer, recovery and repeat. `studio-browser 820 portfolio` covered claims, withdrawn sources, rehearsal and exact redacted export. `career-browser` exercised desktop/mobile launch, stale edits, expiry, lost reply and recovery. |
| Interview and Assessment | `defense-browser` passed 390/820/1366 on the corrected build. Verified private project context, unaided choice, changed constraint, draft, identical lost-response retry, guidance, conflict, restart, exact planned gap, Knowledge and Tutor returns, retake and mixed budget. `engineering-browser 390 --mock-return` and `external-browser 390` passed source return, private reports, clocks and assisted retry paths. Only fixed choices carry automated judgments. |
| Planning and scale | `planner-recovery-browser` passed historical move, confirmed skip, stale rejection, refresh and mobile export. `growth-browser 390` exercised 1, 2,500 and 4,012 journal events. The expanded cold restart returned a 236,479-byte view in 251 ms with 99,300 bytes remaining. `knowledge-performance --map` measured the 2,028-byte records concept response at 7.3 ms mobile and 14.8 ms desktop warm medians. |
| Accessibility and performance | Scoped axe, focus/keyboard, dark phone, light larger screens, reduced motion and overflow checks passed where exercised. The final CareerHub JS was 7.75 kB before compression, Project Studio 47.72 kB and JavaLearningView 409.12 kB. Real network, zoom, native assistive technology and sustained large-workspace performance remain open. |

The first build supplied the unaffected Problems, mixed DSA, legacy, growth, portfolio, mobile adaptive Tutor, planner recovery, pilot, external and engineering smoke evidence. The corrected build repeated all CI scripts and the affected Knowledge, decisions, desktop adaptive Tutor, career, center and theory checks. The working area `/private/tmp/cos43.3rjjFa` contains local run logs, nine synthetic Problems/Notes/Tutor screenshots in `problems` and 18 corrected setup, follow, debrief, guided, gap and mixed captures in `finalShots`. These are temporary, private test outputs. Do not publish assessment captures. No private recovery payload was stored in that directory.

## Final status of the 59 permanent requirements

The original scope remains binding. **20 functionally verified, 3 verified against product acceptance criteria, 28 partial, 1 implemented but unverified, 5 externally blocked, 1 not implemented and 1 explicitly excluded.** Counts reflect the full learner contract per row. The earlier owner register has 38 distinct IDs (36 plus OPS-07 and INT-03). Include the six subsequent subject obligations TH-02–07 for **44 overlapping owner checks** in this review. These are separate from the 59 status counts, integration permissions and release authorization.

| ID | Status | Evidence and remaining boundary |
| --- | --- | --- |
| HOME-01 | Functional | Direct Home launch and continuation passed. Owner to assess everyday return. |
| HOME-02 | Functional | Keyboard search, selection and dismissal exercised. Search remains public-content only. |
| HOME-03 | Functional | Activity, study-day, weekly and duplicate handling tested. Legacy and self-reported entries retain their meaning. |
| HOME-04 | Partial | Weekly goals and dates exist. Monthly quantity and named collections await an owner use case or disposition. |
| HOME-05 | Partial | Three widths and scoped accessibility checks. Physical phone, zoom and native screen reader remain open. |
| DSA-01 | Functional | 938 unique placement keys and 721 addresses. Cross-set progress stays separate. |
| DSA-02 | Partial | [Placement ledger](verification/batch-19c-placements.csv) and content audit agree on 836 reviewed placements at 630 addresses and 102 unverified placements at 91 addresses. Retain 27 identity warnings, 75 title variations and four difficulty conflicts as overlapping address groups. |
| DSA-03 | Functional | Notebook, general notes, previous versions, stale write and browser restart passed. |
| DSA-04 | Product criteria verified | Existing owner acceptance of the star retained. Rapid toggle, rollback, reload and isolation rechecked. |
| DSA-05 | Functional | Cadence, snooze, idempotence and delayed scheduling tested. Ordinary recall is self-rated. |
| DSA-06 | Partial | 23 families, 69 rotation cases, 207 choices and ten contextual packs. Human review of invariants and complexity remains open. |
| DSA-07 | Partial | Assistance, confidence, repetition and delay distinguished. Independent unfamiliar work remains unobserved. |
| DSA-08 | Partial | Recurring confirmed mistakes lead to targeted repairs. Effort and subsequent benefit unmeasured. |
| EXT-01 | Partial | Manual external return and precise occurrence logging passed with stubs. Real provider handoffs pending. |
| EXT-02 | Functional | Source, event identity, replay and forged verdict rejection tested. External account ownership remains unknown. |
| EXT-03 | Not implemented | No extension or pairing ingress. Requires owner choice and consent. |
| EXT-04 | Externally blocked | No authorized judge and account binding. Manual outcomes stay self-reported. |
| EXT-05 | Explicitly excluded | Owner excluded internal judging and learner code execution. |
| TH-01 | Partial | 40 Java/OOP objectives. Four 19A lessons remain on owner hold. |
| TH-02 | Partial | 40 DBMS/ORM objectives. Changed isolation, row cost and durability explanations pending. |
| TH-03 | Partial | 40 OS/network objectives. Independent diagnosis and delayed retest pending. |
| TH-04 | Partial | 30 Spring objectives. Owner to identify first failed boundary and retry implications. |
| TH-05 | Partial | 45 design objectives. Defending an alternative after changed constraints needs human review. |
| TH-06 | Partial | 20 delivery objectives. Real release and recovery judgment unobserved. |
| TH-07 | Partial | Commit, relay, replay and replica cases exist. Cross-subject retention unobserved. |
| MED-01 | Partial | Manipulable traces complement repeated overview topology. Owner comprehension pending. |
| MED-02 | Functional | Playback, seek, captions and quiet paths exercised. Chapter speech can be silent after mid-cue seek. |
| MED-03 | Implemented, unverified | Local utterance starts observed. Naturalness and technical pronunciation require listening. |
| EDU-01 | Partial | Locked initial and delayed items, help and confidence tracked. No real seven-day results. |
| TUT-01 | Functional | Sparse and substantial histories, overrides, interruption and return exercised. Older mobile timeout unexplained. |
| TUT-02 | Partial | Graph, prerequisite diagnosis and repaired visual return verified. Usefulness and relationship quality require review. |
| TUT-03 | Partial | Deadline, budget, missed work and help change plans. Workweek feasibility and effectiveness unknown. |
| TUT-04 | Functional | Core practice and planning ran without AI credentials. AI advice remains opt-in only. |
| ENG-01 | Partial | 35 pairs, 70 protected cases and service fixtures. Owner implementation and debugging evidence pending. |
| ENG-02 | Partial | 24 frontend objectives, working fixtures and loan-form handoff. Independent client change pending. |
| ENG-03 | Partial | Merge, compatibility and rollback fixtures passed. Owner review and delivery decision pending. |
| PROJ-01 | Partial | Milestones, refusal, artifact versions and resumption verified with synthetic work. Real project pending. |
| PROJ-02 | Partial | Private documents, citation withdrawal and redacted export verified. Owner contribution and export review pending. |
| INT-01 | Functional | Native timed rounds, immutable answers, cross-device recovery and bounded debrief passed. |
| INT-02 | Partial | 247 written entries, 12 decisions and 36 changed branches. Full-stack defense of a real artifact pending. |
| INT-03 | Functional | Two OA and two repository briefs support assisted, changed and timed return. Execution and outcomes remain external. |
| INT-04 | Partial | Writing and spoken rehearsal remain ungraded. Human communication assessment needed. |
| INT-05 | Product criteria verified | Discovery, staged reveal, first-answer locks and both artifact scans passed with positive control. |
| PLAN-01 | Functional | Availability, protected time, DST, confirmation, move, skip and conflict checked. |
| PLAN-02 | Partial | One exact gap can enter a confirmed plan. Real competing priorities and time fit untested. |
| CAR-01 | Functional | Dated application, interview, rejection and separate offer replay verified. |
| CAR-02 | Functional | Referral, resume edition, claims, redaction and withdrawal verified locally. No submissions. |
| CAR-03 | Partial | Weekly review and interview return exist. Owner effort and usefulness remain open. |
| CO-01 | Functional | Exact address, filters, accessible badges and unknown cases tested. |
| CO-02 | Externally blocked | Catalog intersection covers seven addresses and ten placements. No employer confirmation or broader reuse authority. |
| CO-03 | Externally blocked | Personal opportunity sources can be recorded. No independent employer feed. |
| OPS-01 | Product criteria verified | Independent BSON and v5 restore, repeat and synthetic transaction rollback passed. Provider recovery separate. |
| OPS-02 | Functional | Single-owner access, session checks, stale writes, device drafts and recovery passed. |
| OPS-03 | Functional | Launcher protocol 27, startup, restart, mismatch and shutdown verified. |
| OPS-04 | Partial | Local timing, split chunks and bounded history measured. Full reads and physical-device performance remain concerns. |
| OPS-05 | Externally blocked | Local controls verified. Authorized hosting, shared throttling, HTTPS and recovery sign-off pending. |
| OPS-06 | Functional | Independent frozen build, test preservation and decision recorded. Hosted CI result unavailable. |
| OPS-07 | Functional | Journal limits, explicit expansion, large-file path and repeated recovery verified. Capacity remains finite. |
| EDU-02 | Externally blocked | No consented longitudinal learner evidence. No mastery, hiring or causal benefit claim. |

## Owner acceptance checklist

Use the private workspace only for intended study. Use a separate synthetic workspace for failure drills. Open routes on the origin printed by `npm run dev:workspace`. Record dates, help, elapsed time, confusion and willingness to return. Every item below remains open.

- [ ] On a real phone and MacBook, use keyboard, zoom, screen reader, dark and quiet modes. Launch from Home, interrupt Tutor during refresh, recover an offline note and verify the correct bookmark, revision and storage warning. If a stall recurs record sanitized timing, route and response status.
- [ ] Review the four 19A lessons on references, records, visibility and atomicity. Listen in both languages and decide whether the teaching format helps. Sample the other subjects with a changed prediction and spoken explanation.
- [ ] Try two unfamiliar DSA families, explain an invariant, solve externally and log the exact occurrence. Time five ordinary returns and record errors and assistance. Decide whether monthly targets or named collections would help.
- [ ] Carry a real private project from a failed check through repair, an accessible client change and a release decision. In `#career/projects`, `#career/interviews` and `#career/assessments`, defend the artifact, answer a changed constraint and complete an external coding task. Inspect a redacted claim locally. Trace one gap through `#career/planner`, confirm a feasible week and return to the exact debrief. Check the Career Center weekly review and actual effort.
- [ ] With voluntary consent follow the [evaluation protocol](theory-evaluation.md). Record prior exposure, independent first response, confidence, help, time, error and human explanation judgment. Revisit an unseen changed task after seven days. Record missed follow-ups as missing. No study or hiring outcome was supplied.

Provider access, account binding, extensions, AI critique, paid voices and publication each require their own legitimate access, scope and consent. Do not scrape, infer employer facts, post artifacts, send applications or treat a backup as a portfolio. No such action was taken.

## Safe production release and rollback

**Hold until authorized.** The Docker daemon socket was unavailable. Local macOS checks used Apple Clang and MongoDB 8.2.6. They cannot certify Ubuntu GCC, the CI MongoDB 8.0 container, a hosted Chrome run, provider limits or deployed secrets. The [deployment reference](production-deployment.md) includes historical versions. Use the current [backup limits](../src/api/backupFormat.ts), [data contract](data-reliability.md) and the following gates.

1. **Identify and authorize.** Record the exact reviewed source and built artifacts, including all pending sources. Verify the digest before packaging. Require separate approval for any repository publication, preview and production traffic change. Check automatic deploy triggers first. Run the checked-in workflow on that exact candidate on Linux with Node 22, Java 21, strict GCC, Chrome and a writable disposable MongoDB 8.0 replica. Require clean install, current dependency review, both test modes, zero replica skips, both builds, scan control and browser logs. Stop on drift or failure.
2. **Prepare recovery before startup.** Record the healthy deployment ID, origin, configuration version, database identity, compatible rollback reader and agreed recovery point. Quiesce writers and save device drafts. With operator authorization, establish a read-only baseline by set, IDs, dates, notes, pins and history. Require an access-controlled off-device snapshot, provider recovery rehearsal and a verified v5 export. Startup can insert missing seeds, create indexes or reconcile activity. Check those effects on a disposable restore before cutover.
3. **Prove separation.** Use separate credentials and transaction-capable databases. Preview receives only its restricted `PREVIEW_MONGODB_URI`, synthetic data and its own login and signing material. Verify no production privilege. Validate target metadata, alias precedence and production-only `MONGODB_URI`. Keep demo and empty-restore flags off. Confirm HTTPS, same-origin requests, shared throttling, secret handling, log redaction and private backup access. Serve only the web build to clients.
4. **Smoke and promote.** On the approved preview verify `/api/health` returns 200 with `databaseReady` true and `storageMode` mongo. Check anonymous rejection, Secure/HttpOnly/SameSite=Strict cookie, sign-out revocation, origin refusal, no-store, draft conflict, protected reveal, confirmed plan, cold restart and restore. Only after sign-off release the matched frontend/API under production settings. Start with read-only baseline comparisons and monitor readiness, errors, latency, duplicate writes and unexpected changes before resuming normal writes.
5. **Stop and roll back** on an identity mismatch, missing or changed records, access failure, exposed content, failed writes or unhealthy service. Restrict traffic, pause writes, preserve current data including post-cutover activity and capture sanitized diagnostics. Revert both app layers only to a known deployment compatible with every written edition, feature marker, journal capacity and startup behavior. If compatibility is uncertain keep writes paused. Never let an older reader discard new history.
6. **Recover data separately.** Restore into a new empty isolated database. Confirm destination name and privileges before writing. Use browser preview within 3,800,000 bytes or the [direct CLI](../scripts/workspace-backup.ts) within 32,000,000 bytes. Bind `DSA_BACKUP_MONGODB_URI` and `DSA_BACKUP_DATABASE` explicitly to the disposable destination. Run `npm run workspace:backup -- preview FILE`, inspect counts and require zero conflicts, then `npm run workspace:backup -- apply FILE PREVIEW_TOKEN` with that preview's token. Compare re-exported fields, types, identities, histories and clocks. Preview again and require zero new records on repeat. For oversized or incompatible files use verified native recovery. Reconcile newer writes, obtain approval for any binding change and repeat the health, login, record and recovery checks before reopening. Never overwrite the original or truncate history to fit.

## Closure checkpoint

5. The corrected candidate passed all eleven CI Chrome scripts, the three decision journeys and the three Knowledge returns. Both temporary replica controllers exited cleanly. The final review found no additional local release blocker. The next decision belongs to the owner and operator under the gates above. No commits, pushes, deployment, Atlas changes or recovery artifact edits.

Final checkout remains on master at c9d5984 with a clean index, 62 modified tracked files (+15,660/−248 against HEAD) and 18 untracked files. Batch 43 changed only the map projection, Career CSS, Knowledge regression, curriculum checker, matrix, roadmap and this new report. The final input comparison matched the isolated copy. `git diff --check` passed.
