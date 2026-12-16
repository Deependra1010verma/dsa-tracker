# Batch 44 · Original vision functional completion

## Checkpoints

1. Clean master, local origin/master and origin/HEAD at 33b7aca after c9d5984, 40fed9b and d757875. Empty staged, tracked and untracked diffs. Archived HEAD without dotenv into /private/tmp/career44/app. Started a disposable loopback replica. No remote inference.
2. Reviewed the permanent rows against Batch 43 and the packet decisions. Owner requested both HOME-04 controls. Next reproduce the Tutor overlap on the unmodified build and exercise the local planning and playback changes.
3. Reproduced the pending mobile retry stall against 33b7aca with the added browser steps. Fixed read ownership and observed the same sequence recover. The planning controls, collection navigation, voice recovery and new tests are in the working tree. The first film fixture changed the persisted speed before a pre-existing assertion. Restored 2× after injecting a 1× stall and retained the assertion.
4. Compared the 786 previous TAP names including multiplicity against the 789 replica passes. Zero missing. Verified three planning widths, protected outputs and manual handoffs. Added saved-month selection and a direct unsolved start. Repeat final product and replica checks before closure.

## What changed

Use `npm run dev:workspace` and the printed origin. On **Home** or **Problems**, expand **Monthly targets and collections**. Goals belong to a problem set and calendar month. They count distinct currently solved occurrences with a solve date in that device-local month. Reopening a problem can change the count. Missing timestamps do not count. Select a saved month, open the next unsolved problem, adjust a session in Tutor or check Planner availability. No weekly goal or confirmed block is rewritten.

Search by title, platform, topic or occurrence ID. Add to a named collection, remove a member or delete the collection after confirmation. Start selects the first available unfinished member, falling back to review. Previous and Next follow the selected order and skip unavailable members. A set switch separates lists. Export preserves unavailable IDs. Restore checks the version, set, months, counts, names, duplicate identities and size before explicit replacement. Titles, notebook text, evidence and credentials stay out of that file. Treat names and IDs as private.

**Storage decision.** These are optional browser preferences under the signed-in draft namespace, with separate version 1 JSON export. There is no cross-device sync or inclusion in v5. Use the same workspace and set when restoring. Browser eviction can remove preferences. Web Locks serialize writes and a changed snapshot requires reload. A denied write shows an error. Maximum 100 collections, 60 characters per name, 1–9,999 solves per target, 262,144 UTF-8 bytes per set. A synthetic 938-member list of 24-character IDs fits. The boundary and one byte over are tested. Zero new journal events or backup fields. No protocol change or database migration.

**Tutor.** On touch-emulated 390 px Chrome, reject Pause with 503, reload with a pending operation, stall the initial GET, return 503 on replay, then release the GET successfully. The old component invalidated the read's serial number and left loading true indefinitely. The old build still showed the status at the test's 10-second timeout. StudyTutor now clears loading when a write takes ownership and avoids starting a read during the write. The same operation can be retried and resumed. Separate checks force the three-second slow-load control, failed read, reload, prerequisite selection, lost committed reply and authentication expiry. The first test setup released a Playwright route after unregistration. Waiting for the resumed response fixed the fixture before the baseline comparison. The Batch 15 trace lacks proof of this sequence.

**Narration.** In WatchFilm, a mid-cue seek still preserves exact visual position. Restart chapter for narration now starts speech and the visual together from the current boundary, including from pause. Five seconds without a start event switches to subtitles and reports the failure. Cleanup cancels stale timers and speech. The visual timeline continues. No new voice provider or media was added.

## Gap and completion ledger

The [permanent matrix](careeros-original-requirements-matrix.md) retains the 59 contracts. The following 35 were partial, unverified, absent or externally blocked at entry. The remaining 24 retain their [Batch 43 per-ID findings](sprint-batch-43-final-release-audit.md#final-status-of-the-59-permanent-requirements) with the TUT-01 and MED-02 corrections above. Evidence carried forward is identified by the linked audit. The new runs below sample actual workflows.

| ID | Local disposition | Remaining evidence or decision |
| --- | --- | --- |
| HOME-04 | Both requested controls implemented. Chrome created, saved and reopened a plan, imported an unavailable member and launched the correct two-member workspace. | Functionally verified for browser-local use. Owner to judge the monthly metric and convenience. |
| HOME-05 | Three-width Home, keyboard, 200% font reflow and scoped axe. Mobile Tutor defect corrected. | Owner to check one-handed navigation, zoom, native screen reader and interruption on actual equipment. |
| DSA-02 | Placement audit retained 836 reviewed and 102 unverified placements. | Need exact evidence for 64 destinations and review of 27 taxonomy exclusions. Preserve 27 identity warnings, 75 title variations and four difficulty conflicts as overlapping groups. |
| DSA-06 | 23 packs and 69 protected decisions preserved. | Human reviewer to hear an unseen invariant, baseline, counterexample and cost argument. |
| DSA-07 | First exposure, assistance, confidence and delayed cases remain separate. | Observe fresh unfamiliar work across families and delayed external solving. |
| DSA-08 | Recurrence repair and linked return exercised. | Time five real reflections and assess whether targeted help changes later mistakes. |
| EXT-01 | Exact occurrence, quick log, interrupted return and manual evidence exercised locally. | Owner to return from real providers including a repeated address, closed tab and refresh. |
| EXT-03 | Missing. No explicit opt-in received for the optional extension. See feasibility below. | Owner must authorize scope before pairing, expiry, revocation and offline replay implementation. |
| EXT-04 | External block. No verified account binding or permitted verdict adapter. | Provider method, consent, stable identity, limits and rejudge semantics required. |
| TH-01 | 40 Java/OOP routes and four pilot flows exercised. | Owner to predict and explain references, records, visibility and atomicity. 19A hold remains. |
| TH-02 | 40 database and ORM routes, protected transfer and lab predictions. | Independently explain isolation, fetch cost, cache scope and durable effects after delay. |
| TH-03 | 40 systems and network routes, diagnostic boundaries and replay. | Justify a changed diagnosis from evidence after seven days. |
| TH-04 | 30 Spring routes and request failure labs. | Identify first failed boundary, rollback and safe retry on a changed request. |
| TH-05 | 45 low- and high-level design objectives retained. | Defend an alternative after capacity, partition or ownership changes. |
| TH-06 | 20 delivery objectives and prior Git and rollback fixtures retained. | Explain an independent release and recovery decision with changed schema and load. |
| TH-07 | Commit, relay, replay and replica exercises span subjects. | Trace an acknowledged write through failure and defend a consistency choice unaided. |
| MED-01 | Adjustable traces, chapter replay and quiet alternatives available. | Owner to track entities, predict consequences and judge continuity across scenes. |
| MED-03 | Installed English and Hinglish speech starts verified for four pilots at two widths. Stall recovery exercised separately. | Implemented but listening quality unverified. Native listener and owner must check pacing, omissions and technical terms at normal speed. |
| EDU-01 | First and delayed protections and confidence paths remain intact. | Obtain voluntary first exposure, help, explanation judgment and an actual unseen seven-day response. |
| TUT-02 | Miss to prerequisite preview to exact Java lesson exercised. | Owner to assess relevance of prerequisite and repair across subjects. |
| TUT-03 | Short deadline, manual adjustment, missed work and restart exercised. | Compare estimates with real weekdays and weekends and assess difficulty shifts. |
| ENG-01 | 35 pairs and external task handoff preserved. | Owner to implement a service repair, link regression evidence and explain limits. |
| ENG-02 | 24 frontend objectives and loan handoff retained. | Independently preserve a draft through retry and explain state, rendering and keyboard behavior. |
| ENG-03 | Existing branch, compatibility and rollback fixtures retained. | Review a real diff, ADR, failing and repaired checks and promotion decision. |
| PROJ-01 | Synthetic refused check, repair and recovery exercised. | Real project change and second-device resumption with owner effort measurement. |
| PROJ-02 | Versioned claims, source withdrawal and selected redaction available. | Defend real personal contribution and inspect a redacted export on an actual device. |
| INT-02 | Project defense, changed branch and exact gap return exercised. | Rehearse an actual full-stack artifact and evaluate specificity. |
| INT-04 | Ungraded spoken and written rehearsal remains available. | Human feedback on clarity, evidence, alternatives and handling a challenge. |
| PLAN-02 | Direct planning access, confirmed gap, move, skip and stale rejection exercised. | Observe a real week including protected time, deadline and competing commitments. |
| CAR-03 | Synthetic weekly review, interview and mission return exercised. | Follow a real goal through review and record duplicate entry and benefit. |
| CO-02 | External block. Five candidates declined below. | Require attributable evidence and reuse authority for broader coverage. |
| CO-03 | External block. Dated private sources remain usable. | No authorized independent employer feed and opportunity identity match. |
| OPS-04 | Measured enlarged journal restart and lightweight planning without another full-set request. | Full reads remain. Measure sustained latency and rendering on physical devices before architectural changes. |
| OPS-05 | External block. Local access and protected build checks retained. | Hosted isolation, shared throttling, HTTPS, dependency review, recovery rehearsal and authorization outstanding. |
| EDU-02 | External block. No consented longitudinal results supplied. | Obtain voluntary repeated observations, exposure controls and missing follow-ups. No hiring or efficacy claim. |

## Integration decisions

[Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) supports a temporary, user-invoked URL read. Pasted links and synthetic tabs can avoid background observation. That capability supplies neither provider permission nor workspace authorization. Follow the [pairing design](dsa-evidence-ingestion.md) only after opt-in. No manifest, ingress, credentials or site observation added. [LeetCode](https://leetcode.com/terms/) and [GeeksforGeeks](https://www.geeksforgeeks.org/legal/terms-of-use/) remain manual. There is no approved [Codeforces](https://codeforces.com/apiHelp) account or selected reference and no seeded address. No account, payment, publishing or employer integration was authorized. Keep quick log, external coding reports, private dated sources and local voices.

The [16 March 2025 account](https://leetcode.com/discuss/post/6542280/amazon-sde-1-interview-experience-by-ano-e59a/) links directly to five exercises in interview rounds. Compared exact canonical paths with the [placement ledger](verification/batch-19c-placements.csv). The account does not establish employer confirmation or permission to redistribute a tag catalog. No OA mapping, preparation inference or question text imported. All five decisions preserve the existing catalog version, seven addresses and ten placements before and after. Recheck availability, attribution and permission before any future admission. Withdrawal leaves these candidates excluded.

| Canonical slug | Placements | Decision |
| --- | ---: | --- |
| path-sum | 1 | Decline phone-screen report pending reuse authority. |
| path-sum-ii | 1 | Decline separate phone-screen link for the same permission gap. |
| intersection-of-two-linked-lists | 2 | Decline round one report on both sets without reuse authority. |
| word-break | 2 | Decline round two link without reuse authority. |
| longest-substring-without-repeating-characters | 3 | Decline round two link on all placements without reuse authority. |

## Verification and final checkpoint

5. Final local gates passed. The isolated source copies under `/private/tmp/career44` used tracked files plus pending sources and existing installed dependencies, with no private dotenv. Node 22.24.0 ran UTC suites. Node 24.22.0 ran local builds and Chrome 159 scripts. Synthetic memory and uniquely named disposable loopback databases only. The controller shut down with exit 0. No private recovery input used. This is a developer verification pass. Batch 43’s independent decision applies to its earlier candidate.

| Gate | Result |
| --- | --- |
| `TZ=UTC npm test` with and without `DSA_TEST_MONGO_PORT` | Replica 789 passed, zero failed or skipped. Memory 776 passed, 13 replica skips, zero failed. All 786 baseline names retained plus three plan tests. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `npm run theory:build` | Exit 0 including API compilation and both TS projects. PersonalPractice JS 7.22 kB, 2.98 kB gzip. |
| `npm run content:check` | 239 objectives, 23 mixed and ten contextual packs, 938 keys and 173 repeated address groups. No seed or edition changes. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | 107 web and 15 theory files. Protected content withheld for 478 transfer cases, 69 mixed prompts, 70 engineering cases and 247 rubrics. Private import control rejected. |
| `product-browser`, `problems-browser`, `dsa-evidence-browser` | Home, planning, search, keyboard, restore, collection navigation, notes after restart and evidence retry passed. Home 783/797/789 ms at 1366/820/390 in the last synthetic run. Quick log 425 ms in automation. No human time inferred. |
| `tutor-browser`, `tutor-adaptive-browser 390` and `1366` | Mobile retry 503 seen at 466 ms on repeat, then recovery, active session, prerequisite, adaptive deadline, restart and plan integrity passed. |
| `java-pilot-browser`, `theory-workspace-browser` | Four pilot starts in both languages at both widths. Full journey passed including controlled speech failures, 239 routes, 29 Watch/Explore routes, 239 visual revisions and prompts and 546 internal link instances. No acoustic quality judgment. |
| `defense-browser 390`, `studio-browser 390 center`, `career-browser`, `external-browser 390`, `planner-recovery-browser 390` | Synthetic project, career, assessment, feedback and planner paths passed, including cross-device recovery, stale revision and lost receipt. |
| `growth-browser 390` | 4,012 events. Cold restart view 236,479 bytes in 90 ms with 99,300 bytes remaining. Single local measurement. |

Run browser names as `node tests/NAME.mjs` with listed arguments. Use `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/NAME.mjs` for defense, studio, career, external, planner and growth. Supply the disposable replica port and `DSA_AXE_PATH` pointing to axe-core. Scoped axe, dark phone, light larger screens, reduced motion and overflow checks passed where exercised. Temporary synthetic captures are in `lastshots` (24 files) and `tutorShots` under the working directory above. Browser checks used successive builds. Final saved-month and navigation changes repeated the affected product journey, both suites and all static and build gates. No real device, provider verdict or owner trial was simulated as acceptance.

**Remaining owner work.** Use the [owner checklist](sprint-batch-43-final-release-audit.md#owner-acceptance-checklist) and [evaluation protocol](theory-evaluation.md). Replace the earlier feature choice with an actual monthly and collection trial. Leave the extension off absent explicit consent. Preserve the four pilot hold. Record confusion, help, exposure, time and missing delayed responses privately.

## Minimal production checklist

- [ ] Freeze and independently verify this changed candidate with authorized hosted Linux CI, dependency review, both suites and protected builds.
- [ ] Verify isolated preview and production access, HTTPS, private cookies, no-store, shared throttling, redaction and health on an authorized synthetic preview.
- [ ] Rehearse off-device recovery, exact restore, repeat apply and a compatible rollback. Save device drafts and private plan exports separately.
- [ ] Obtain explicit promotion approval, monitor identity, access and write integrity, and stop on drift under the [release runbook](sprint-batch-43-final-release-audit.md#safe-production-release-and-rollback).

Final local state remains master at 33b7aca with an empty index, ten modified tracked files and five untracked additions including this report. No commit, push, deployment, original Atlas mutation or learner execution. Internet release remains on hold.
