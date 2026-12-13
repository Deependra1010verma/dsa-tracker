# Batch 14 independent post-correction release audit

13 December 2026 · CareerOS on the owner's Mac

**Local daily-use release verdict — FAIL.** The original Atlas workspace opens and contains the expected study records. Its full application backup fails. The product cannot currently provide the owner with a recoverable portable copy. This supersedes the Batch 13 conditional pass. The failure occurs while validating a readable snapshot, before transfer size matters.

**Internet-facing production readiness — FAIL / hold deployment.** The same export contract is used in production. Hosted authentication, preview isolation, throttling and an infrastructure restore still require operator verification on the intended deployment. This audit changed no application implementation, credentials or hosted configuration.

## Original workspace and the new release blocker

The audit ran the application's snapshot reader against the explicitly selected, existing Atlas database with automatic collection and index creation disabled. The observed commands were topology discovery, reads, cursor continuation and completion of a read-only transaction. The snapshot stayed in process memory. The existing app listener was left running. A cookie-free status request returned HTTP 200 with private configuration enabled, demo off and temporary storage off. The prior authenticated startup had matched all 938 problem IDs, five note IDs and before/after digests of the populated learning collections. A fresh sign-in would write an operational login receipt, so the current audit used the existing startup evidence plus a fresh independent data read.

| Original application table | Records in the fresh snapshot |
| --- | ---: |
| Topics | 65 |
| Problems | 938 |
| Activity history | 279 |
| General notes | 5 |
| Theory progress | 1 |
| Archives, preferences, Java learning, interviews, tutor, career | 0 in each |

**B14-01 · Release blocker.** Passing the complete snapshot to the same `makeBackup` used by browser export and the direct CLI, with the larger recovery limit, raised `BackupError 400: Invalid curriculum.` Three independently reproducible mismatches explain why raising a byte limit or switching transports would be insufficient.

| Historical shape | Read-only observation | Current validation |
| --- | --- | --- |
| Additional curriculum identifier | 14 topics carry `set4`. No problem or activity in the snapshot references one of those topics. | Only `set1`, `set2` and `set3` pass topic export validation. |
| Status outside the current enum | Four problems carry a status outside the current four allowed values. Isolating the curriculum issue in memory exposed the next refusal. | The Mongoose-field enum check raises `Invalid text for status`. |
| Activity with a historical parent that is no longer present | 24 activities point to 19 distinct absent problem IDs. Their topics still exist. There are no archived problem documents. All current problems have a topic. | A parent must exist among current or archived problems, otherwise export raises `Broken backup relationship.` |

These are compatibility findings. The history does not establish when or why a parent became absent. No values were normalized, parents synthesized, original documents changed, or private backup retained. There may be further validation boundaries after these three. A per-set export omits other workspace data. Whether the owner's Atlas service has restorable infrastructure snapshots was outside the read-only application inspection.

**Offline reproduction.** From the repository root, run `node --import tsx docs/verification/batch-14-legacy.mjs`. It exports a valid synthetic control, then changes one field or relationship at a time and asserts each exact error. No connection or owner configuration is used. [Reproducer](verification/batch-14-legacy.mjs) · [Schema, relationship and export validation](../src/api/backup.ts)

**B14-02 · Privacy safeguard gap.** Git ignores the actual dotenv files and key material. The owner's dotenv file has mode 0600. The tracked example contains blanks and placeholders. Neither repository exclusion file covers the app's dated `dsa-workspace-v5-*.json` download, a conventional `backups/` directory, or local MongoDB files such as `local-db/collection-1.wt` and `local-db/mongod.log`. For example, `git check-ignore --no-index dsa-workspace-v5-2026-12-13.json` returned status 1. The checks used filenames only. No matching private data file was found in the tracked inventory or current distributions. None of the configured URI, login-password or signing-secret literals of at least eight characters scanned in memory appeared in the 96 emitted files. Keep operator data outside this checkout. [Git exclusions](../.gitignore) · [Deployment exclusions](../.vercelignore)

## Independent dispositions of the Batch 12 findings

| Finding | Evidence from this audit | Disposition |
| --- | --- | --- |
| B12-01 · Planner history and post-skip backup | Two separate API workers read the same replica. After two moves and a skip, the original persisted confirmation still matched its saved pre-move copy, the effective start equaled the second move, and export matched the stored event sequence. | Corrected for intact historical journals. Previously discarded values cannot be reconstructed from an incomplete file. B14-01 separately blocks owner export. |
| B12-02 · Public interview reference exposure | The 223 current cases resolve to 215 public-practice stems and eight protected independent cases. All 223 current self-review rubrics stayed server-side until disclosure. All 215 public teaching explanations remain available in the web build. | Corrected for current editions. A known public stem can be remembered. Open-ended answers retain their self-assessment provenance. |
| B12-03 · Stale planner starts | Concurrent starts and a lost-response retry made one session. A stale device received 409 after a skip and created zero sessions for that block. The two-worker suite covered both orders of start versus move/skip and simultaneous requests. An accepted start prevents a later move or skip from rewriting it. | Corrected on a transaction-capable replica. The browser offers a schedule refresh on conflict. |
| B12-04 · Logout revocation | Independent sessions on different workers, revocation, expired-session rejection, separated database bindings and write-origin checks passed. The server verifies the signed expiry and active receipt. | Corrected for a single owner per database. Distributed login throttling remains a hosted gate. |
| B12-05 · Interview search ambiguity | Keyboard search distinguished the public concept from the saved round. Browser practice reached the selected case, a locked first answer, debrief and revision. | Corrected on the tested routes. |
| B12-06 · Watch contrast | Original product suite passed at 1366, 820 and 390 px. The dedicated check held the data response, then measured the loading-to-enabled, hovered and keyboard-focused control in four viewport/theme combinations. | Corrected in Chrome automation. |
| B12-07 · Causal diagrams | Inspected the monitor handoff, paging and conditional queue redelivery relationships and reran route/model checks. 193 of 215 diagrams use the two-pair topology. | Named defects corrected. This count does not establish the effectiveness of an illustration. |
| B12-08 · Private local listener | Loopback binding, a separate private launcher, empty-storage refusal, two complete clean process cycles and reopening the saved note and existing login passed. | Corrected for the documented local workflow. |
| B12-09 · Backup documentation | Eleven portable tables agree with the current writer. An induced late failure left all eleven destination collections empty. Login receipts stay outside the portable format. | Count corrected. The published happy-path instructions need a legacy-data qualification under B14-01. |
| B12-10 · Operational limits | 2,499 and 2,500 journal events replayed, 2,501 were refused. 2,000,000 bytes replayed, 2,000,001 were refused. Exporting does not free capacity. | Known limits retained. |

The additional two-worker audit harness uses a new random database name on a supplied disposable loopback replica port. It compares stored MongoDB events and session counts, imports into a clean target twice, checks full record re-export, and completes study on the restored target while the source activity remains pending. [Independent workflow rehearsal](verification/batch-14-workflows.mjs) · [Selected run output](verification/batch-14-results.txt) · [Desktop conflict](images/sprint-batch-14/stale-schedule-desktop.png) · [Mobile historical schedule](images/sprint-batch-14/schedule-history-mobile.png)

## Recovery, authorization and evidence

| Disposable v5 snapshot size | Actual outcome |
| --- | --- |
| 3,799,999 bytes | Browser download, preview and restore passed. Re-export matched all record fields. Unsupported editions and a missing required feature marker were rejected before insertion. Compatible legacy v4 records were accepted. |
| 3,800,000 bytes | Inclusive browser limit passed. Re-exported records matched. |
| 8,000,000 bytes | Browser returned 413. The direct CLI exported and restored exactly. Invalid JSON and a checksum mismatch were rejected. A late unique-index failure rolled back all eleven tables. Retrying a successful apply with the old preview was refused. A fresh preview reported every row skipped and a second apply added zero. |

These datasets included original identities and timestamps, notes and code, solved and revision state, activity and DSA evidence, preferences, all 22 Java lessons, interview histories, Theory progress and exposure, confirmed plans with moves and a skip, a tutor session, career goals, applications, projects and a written round with a saved response. Comparison covered the entire re-exported `records` object. A newly generated export timestamp can differ. The clean-target study rehearsal also verified that the restored records support subsequent writes. Supported modern datasets passed all three size boundaries. The owner's different dataset fails before size checking. [Boundary and rollback fixtures](../tests/deployment.test.ts)

The automated disclosure check inspected every written case before submission, after the first response and at authorized disclosure, giving 669 projections. Prior exposure persisted in the sampled retake. Completing a round also authorizes the debrief. The web and standalone distributions contained 81 and 15 files respectively, zero shipped source maps and zero current private rubric values or scanned long sentences. The build rejected a test import of a private rubric module. Public search and direct routes were checked in the browser. Sixty independent fresh/exposed DSA transfer and receipt checks passed. Hints, replay, objective grading and open-ended self-review stay distinct. The number of previously exposed cases for an individual owner cannot be inferred from the question bank. [Artifact checker](verification/batch-13-artifacts.mjs) · [Interview and evidence fixtures](../tests/deployment.test.ts)

Protected data routes require authentication. Durable sessions use a 12-hour signed cookie and a MongoDB-held digest with expiry and individual revocation. The hosted cookie is HTTP-only, Secure and SameSite=Strict. Source inspection and tests covered bounded inputs, permitted fields, stale versions, backup checksums and preview tokens bound to the current destination and record comparison. An authorized owner can intentionally import a portable file. Its checksum proves file integrity within this workflow and does not attest the author's identity. This was a scoped defensive review of the exercised paths. [Authentication](../src/api/auth.ts) · [Backup contract](data-reliability.md)

## Curriculum and learner workflows

Batch 12 documented ten complete individual reviews and 17 narrower spot checks. Batch 13 reported a source-level editorial pass across all 215, an expansion of **205 objectives** beyond the ten. Its extraction artifacts contain all 215 IDs and teaching fields. Comparison with today's definitions corroborated six specific changes in the captured text or labels, covering Java atomicity, query plans, Spring MVC, CORS, replayable commands and queue acknowledgement. Edge-only diagram changes are outside that comparison. The retained evidence has subject-level conclusions but lacks a per-objective judgment for each of the 205. The precise number individually adjudicated by the previous reviewer therefore remains unverified.

This audit separately inspected **20 current definitions**, two per subject, including their explanation, diagram labels and interview question. The sampled distinctions below held up. Further checks covered the corrected queue edge and executable or bounded models where available.

| Subject and sampled objective IDs | Specific distinction checked |
| --- | --- |
| Java · reference-copy, memory-model | A copied reference can mutate a shared object. Monitor release/acquire relates the same monitor. |
| OOP · records, composition | A final reference can still point at mutable elements. The tracing wrapper delegates to the sender. |
| DBMS · isolation, query-plan | PostgreSQL ordinary SELECT snapshot boundaries differ by isolation level. EXPLAIN ANALYZE executes the statement. |
| Hibernate · flush, n-plus-one | SQL flush may precede rollback. The 101 versus one query counts specify the dataset and fetching configuration. |
| OS · paging, faults | A TLB miss can find a resident page. Demand faults need not fetch data from disk. |
| Networks · tcp, http-cache | FIN permits a half-close. A 304 can revalidate a stored representation. |
| Spring · transactions, propagation | Proxy entry, exception type and propagation affect outcomes. A separate transaction has resource costs. |
| LLD · commands, state | Naturally idempotent commands and duplicate-sensitive side effects require different handling. Repeated exit must preserve a later allocation. |
| HLD · invalidation, replication | A delayed read can repopulate stale data. The CAP claim names a partition and the relevant response/consistency assumptions. |
| DevOps · probes, release | Readiness affects ordinary routing. Liveness can restart a container. Binary rollback depends on schema compatibility. |

All **215** objectives passed route and structural checks, with **26** Watch/Explore entries, **215** revision and interview views and **517** internal link instances. The subject counts were Java 25, OOP 15, DBMS 25, Hibernate 15, OS 20, Networks 20, Spring 30, LLD 20, HLD 25 and DevOps 20. A successful route, fixture or source inspection supplies no human retention measurement.

| Learner journey exercised | Observed result |
| --- | --- |
| Home → Tutor → activity → summary | Budget, alternatives, direct launch, reorder, explicit learner confirmation, cross-device resume and daily summary passed. Completed and missed-plan fixtures checked the next recommendation without adding mastery or backlog. |
| DSA → mistake → follow-up | Browser recorded Quick Log through three actions, followed linked remediation and exercised recognition, transfer, retry, conflict and expiry. Recall and revision tests preserved identity, dates and evidence. |
| Search → Theory → Watch → Explore → revision | Discovery, caption/language settings, all seven speeds, seeking, ±5 seconds, fullscreen and fallback, clean cue cancellation and saved position passed. English and Hinglish produced speech-start events on this Mac. |
| Career → interview → debrief | Desktop/mobile covered goals, gaps, project discussion, timed Java/Core Java rounds, original response drafts, debrief and revision. Closing or refreshing the view preserved confirmed state. |
| Availability → two blocks → study | Morning and evening blocks launched separate sessions. The durable rehearsal checked immutable history, refreshed conflicts and downloaded a valid fixture backup after a skip. |
| Interruption and disaster recovery | Local drafts survived simulated expiry, failed saves and reauthentication in the tested browser profiles. The separately restored Mongo workspace accepted a confirmed outcome and finished a session without changing the source. |

Browser coverage used Chrome at desktop, tablet and emulated-mobile widths across both themes. Keyboard focus, contrast and reflow were exercised alongside axe. The separate standalone Theory, networking, formative evaluation and narration browser suites also passed. Narration controls passed on reduced-motion mobile. Local post-login Home took **783 / 793 / 789 ms** and public-prompt search **5 / 4 / 4 ms** on desktop/tablet/mobile. The durable mobile planner preview took **70 ms**. These observations concern the test machine. Human screen-reader use, physical touch input, voice naturalness and owner satisfaction remain open.

## Verification record and isolation

Before mutation tests, the test preloader stripped a harmless sentinel URI and the inherited database/login/signing variables, forced test mode and selected the null dotenv file. Mongo fixtures used freshly named databases in a disposable loopback MongoDB 8.2.6 replica. Browser demos used separate memory state. The PostgreSQL, Hibernate and Spring fixtures used disposable PostgreSQL. The original connection was used solely for the read-only observations above.

| Gate | Measured result |
| --- | --- |
| Full application regression suite | **220 passed, 0 failed, 0 skipped, 0 cancelled** in **47.307 s**, including the two-function concurrency suite, original-workspace startup and all 223 question lifecycles. |
| C++17 | **52/52** across ten reference programs. The first invocation could not create a compiler temporary file in the sandbox. The unchanged rerun with local permission passed. |
| JDK 21 | Corretto 21.0.13.1. Collections 178 named fixtures, generics 11 fixtures and 126 playground configurations, Core Java 82 executed and ten negative-compilation fixtures. Sixteen Collections and 13 Core capstone prompts were linked to runnable or diagnostic checks. |
| Database and Spring | PostgreSQL/Hibernate **7/7** and Spring Boot **8/8**. Zero skips, failures or errors. |
| Technical models and teaching fixtures | App tests exercised scheduling, paging, caching, transport, retries and evidence. JDK design checks passed 24 payment configurations, 20 parking states, six invalid assertions and 16 coordinated contests. Local Git/JAR promotion and disposable file recovery checks passed. |
| Content, lint and builds | 215 objective contracts and ten DSA packs passed validation. Lint reported zero errors and warnings. Both TypeScript projects, API compilation and both production frontend builds passed. The first build inherited test mode. Both distributions were rebuilt explicitly in production mode before artifact inspection. |
| Restart | Two cold database/application launches and orderly shutdowns on disposable storage preserved the saved note ID/content and a valid prior session. Full export passed after restart. The owner's Mac was not rebooted during the audit. |

The production web entry measured 67.94 kB gzip, its CSS 24.34 kB, the lazy workspace 52.75 kB and the finder 1.54 kB. The standalone Theory entry measured 67.82 kB gzip. [Selected command output](verification/batch-14-results.txt)

## Operating the local workspace

1. Keep the existing private configuration in the ignored file. Use a normal macOS Terminal in the project directory with the installed Node/npm dependencies. Atlas requires network access and the original database binding. No local MongoDB service is required for this workspace.
2. If the private listener is already running, open [the verified local workspace](http://localhost:5177/). After a shutdown, run the command below. Use the **Local** URL it prints. The API selects a free loopback port, and Vite may select a different frontend port if another process has claimed the previous one.

   ```sh
   DOTENV_CONFIG_PATH=.env PORT=0 npm run dev:workspace
   ```

3. Sign in using the original app login. A familiar saved note or status identifies the intended workspace better than a seeded topic. Wait for save confirmation before closing the page. Keep the same browser profile and origin for pending drafts. Stop the process with Ctrl+C in Terminal. Closing Codex leaves an independently launched Terminal process under the owner's control.
4. Explicit dotenv selection clears stale database and login aliases before loading that file. The default launcher without explicit selection preserves shell precedence. The URI requires an explicit database name and correctly encoded user information. The durable launcher refuses missing credentials, an empty workspace and unsupported topology, and reports sanitized operation-specific errors. Preflight reads a known topic. Normal startup can subsequently initialize indexes, insert missing seeds or reconcile pending activity. The prior owner-specific startup check recorded zero missing seeds and zero pending activities. [Mac setup and troubleshooting](../README.md#daily-study-on-a-mac)
5. `npm run dev:demo` opens a temporary practice workspace. Use it for trial changes while recovery is blocked. Keep any operator-approved private database backup outside the repository. The current Atlas infrastructure recovery status is unknown. The browser full export, direct CLI and per-set export cannot currently establish complete recovery for this owner.

## Production gates and retained limits

The Vercel config serves `dist/web`, rewrites API requests to one function and requests a 60-second maximum. The app uses same-origin cookies and a bounded MongoDB pool (one per Vercel instance). Local production-mode fixtures rejected missing configuration, hosted demo and Preview fallback to Production. Production requires the existing MongoDB binding and login pair. Preview requires a separately restricted database binding and login. Preserve the effective signing configuration. The checked-in direct recovery route has a 32 MB application cap. The large rehearsal reached 8 MB.

Before any internet release, close B14-01, verify private-file exclusions, prove an infrastructure recovery on an isolated destination, verify effective hosting limits, scoped Atlas permissions, HTTPS and secure cookies, and supply shared login throttling across serverless instances. Check current dependency advisories and the live target configuration through an authorized deployment process. No live Vercel check or deployment occurred. [Deployment checklist](production-deployment.md)

Quick Log covers 16 reviewed occurrences out of 938 curriculum occurrences, with ten protected pattern packs and four timed DSA cases. Manual external-platform practice remains available. Browser-extension capture requires platform authorization. C++ execution covers authored fixtures. Tutoring uses deterministic learning evidence. Written interview reflection is self-assessed. Browser storage may evict pending drafts. Native speech seeks by reconstructing cues and depends on installed voices. Owner listening, accessibility and learning experience still require direct acceptance.

## Owner acceptance checklist

- [ ] Open the printed private URL after a normal Terminal restart and recognize an existing note, status and revision date.
- [ ] After the correction below, obtain a full private export, restore it only to a clean, separate database and verify equivalent re-export and continued study there.
- [ ] Confirm a private infrastructure recovery point independently of the app export.
- [ ] Try daily learning, keyboard navigation, mobile touch, silent captions and preferred narration. Record any friction or unintelligible explanation.
- [ ] Approve local daily use only after the recovery gate passes. Give separate approval for any future internet deployment.

## Focused correction prompt

**Restore lossless portability for existing MongoDB workspaces.** Start with the three synthetic failures in this audit. Design an explicitly versioned compatibility path for legacy curriculum identifiers, historical status values and activities whose original parent identity is missing. Preserve exact fields, BSON types, identifiers, dates and provenance. Keep unknown historical statuses distinguishable from current mastery. Keep the existing strict rules for new writes, malformed imports, supported evidence editions and current relationships. Require an explicit, bounded representation for historical exceptions and safe refusal by readers that cannot preserve them. Keep ordinary learning and newer v5 records compatible.

Prove a full export, preview, transactionally atomic restore, identical record re-export and continued study using synthetic mixed-generation data, including the observed case counts and supported size boundaries. Exercise duplicate import, stale preview and late rollback. Deliver safe diagnostics that identify the incompatible collection and count without including private content. Verify the corrected writer on the original workspace by read-only snapshot. Never repair, normalize or restore into the original learner database as part of verification.

Add targeted Git and deployment exclusions for app exports, private backup directories and local MongoDB artifacts. Verify both positive exclusions and continued inclusion of public fixtures and the safe environment example. Update the daily-use instructions with actual legacy compatibility and infrastructure-backup limits. Reassess release readiness against the owner's complete dataset.
