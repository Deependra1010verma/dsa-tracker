# Batch 48F · Final optimization and release closure

**LOCAL RELEASE CANDIDATE VERIFIED — PRODUCTION APPROVAL PENDING.** The optimization phase met the main startup and DSA objectives on local fixtures. The final suite also found and corrected a sustained browser retention issue and a stale revision after logging a practice attempt. Two measured activity indexes passed populated-data and compatibility checks. Owner acceptance, hosted performance and authorization remain separate release gates.

## Checkpoint ledger and candidate inventory

| Step | Evidence |
| --- | --- |
| Freeze | Master and the local origin tracking ref were both `d237c7cf417e841f310493c98677eef3cdf2416e`. Recent revisions were `3565096`, `33b7aca` and `c9d5984`. The index was empty. The 1,157-path isolated copy included intentional Batch 48A–48D working-tree changes, including required untracked modules and tests. The pre-optimization reference was rebuilt from local HEAD in a separate copy. Neither copy used a user dotenv file. |
| Verify | Rebuilt both application targets and the pre-optimization web/API pair. Ran disposable Mongo, recovery, browser, performance, security and content checks. |
| Investigate | Reproduced the pre-optimization progress overwrite on the old build, and the candidate's sustained browser retention on two clocks. The intermittent historical restoration failure itself remained unclassified. |
| Correct | Removed memoization from two callbacks invoked by current-render controls. The browser also now refreshes the confirmed problem revision after recording a practice attempt. Targeted fixes to stale Mixed Practice selectors use the live lab and Tutor controls. |
| Recheck | Final paired builds, full replica suite, browser journeys, retention snapshots and integrity reruns are recorded below. No hosting or production database operations were in scope. |

The application uses a single-owner React workspace, Express API and Mongoose datastore. Auth gates the private lazy workspace. Today reads its calendar projection without the DSA list. Each active view owns its reads. A small, route-keyed in-memory cache shares selected GETs, keeps at most eight completed entries and clears on mutations and session changes. A separate 30-second workspace snapshot covers the current problem set and activity view. DSA search, grouping and row limits use the full applicable compact list. Details open by occurrence ID. Activity reports use a date window or indexed cursor, with existing authoritative export and backup. Planning uses one request-scoped Career journal replay and the existing learning engines.

| Batch | Finding | Final disposition |
| --- | --- | --- |
| [47](sprint-batch-47-contextual-workspaces.md) | Flat navigation and Tutor rewrite and settings reliability | Existing five-workspace shell and corrected Tutor route passed local navigation, assessment and saved-session tests. Hosted rewrite verification remains open. |
| [48A](sprint-batch-48a-production-optimization-audit.md) | Eager startup reads, oversized feeds, journal duplication, silent progress overwrite and one unclassified network failure | Current benchmark reproduces the startup cost and historical fault on the old build. The original intermittent request failure remains open. |
| [48B](sprint-batch-48b-data-integrity-hardening.md) | Ahead-of-clock device snapshot could overwrite a newer confirmed server revision | Recovery uses explicit consent and atomic revision checks. Legacy hydration produces zero progress writes. New server refused the old browser's unversioned write. |
| [48C](sprint-batch-48c-intelligent-data-loading.md) | Too much startup and idle work, with first DSA rows deferred to a large response | Scoped startup, idle and warm read results confirmed. Compact delivery addresses the first-use regression. |
| [48D](sprint-batch-48d-backend-database-optimization.md) | Large DSA and activity transfers, duplicate and broad evidence reads | Compact authenticated responses, activity window, request-scoped evidence and two measured indexes passed independent probes. |
| 48E | Broad follow-up optimization | Intentionally skipped. |
| 48F | Release proof and sustained session stability | Reproduced and corrected retained Workspace render scopes. No new application features. Separate deployment review remains required. |

## Matched performance and trade-offs

| Matched journey in ms | Desktop | Tablet | Throttled phone |
| --- | ---: | ---: | ---: |
| Cold sign-in page | 61.7 → 78.9 / 80.6 → 176.3 | 56.5 → 52.9 / 73.9 → 83.6 | 2,481.9 → 2,474.1 / 2,486.7 → 2,483.1 |
| Sign-in to Today | 101.4 → 123.1 / 199.6 → 355.9 | 88.9 → 97.7 / 116.8 → 144.8 | 1,809.9 → 2,308.3 / 1,811.4 → 2,314.9 |
| Cold signed-in refresh | 93.5 → 104 / 104.6 → 124.7 | 96.7 → 50.4 / 107 → 99.8 | 3,984.2 → 3,985 / 4,004.7 → 3,988 |
| Warm signed-in refresh | 89.9 → 98.1 / 100.7 → 116.9 | 91.3 → 92.2 / 91.9 → 112 | 980.6 → 971.8 / 992.9 → 974.5 |
| DSA search control visible | 75.2 → 60.8 / 82.4 → 76.6 | 70 → 56.3 / 84.1 → 75.5 | 177.6 → 96.8 / 197.5 → 98.7 |
| First problem detail | 50.3 → 55.9 / 56.8 → 115.5 | 52.2 → 53.1 / 59.4 → 60.5 | 277.1 → 248.9 / 279.3 → 285.5 |
| Repeat problem detail | 57.4 → 59.2 / 59.1 → 97.3 | 58.1 → 57.9 / 58.8 → 66.5 | 234.8 → 215.2 / 235.6 → 241.8 |
| Protected problem refresh | 94.7 → 99.6 / 104.6 → 114.3 | 95.3 → 43.5 / 104.1 → 104.1 | 3,483.1 → 1,473.4 / 3,502.2 → 1,480.9 |
| Theory Studio | 783.9 → 784.6 / 789.2 → 790.7 | 782.6 → 789.9 / 785.6 → 795.7 | 797.7 → 791.9 / 802.2 → 793.8 |
| First Java objective | 783.6 → 784.3 / 787.2 → 809.4 | 783.8 → 792 / 786.7 → 800.5 | 4,308.3 → 4,302.6 / 4,310.4 → 4,302.9 |
| Watch & Learn | 782.7 → 783.6 / 788.6 → 792.2 | 783.4 → 785.7 / 790.7 → 787.2 | 793.5 → 790 / 795.9 → 792.5 |
| First Tutor | 810.6 → 107 / 820.3 → 135.6 | 811.2 → 112.1 / 818.4 → 809.4 | 825.9 → 821 / 831.7 → 824.5 |
| Tutor refresh | 94.1 → 100.6 / 106.3 → 163.1 | 94.6 → 41.3 / 97.8 → 109.6 | 1,489.1 → 1,472.7 / 1,496.7 → 1,476.5 |
| Tutor return | 104.2 → 109.1 / 121.5 → 115.7 | 105.3 → 103.9 / 119 → 106.7 | 322.3 → 311.1 / 326.2 → 314.5 |
| Assessment Lab | 785.4 → 785.4 / 792.1 → 799.3 | 785.7 → 792 / 789 → 793 | 802.6 → 795.6 / 811.9 → 797.1 |
| Engineering Investigation Lab | 782.9 → 784.5 / 797.5 → 812.1 | 783 → 791.5 / 785.6 → 796.7 | 831.7 → 817.3 / 837.7 → 817.6 |
| DSA Interview Lab | 786.4 → 789.4 / 802.1 → 791.7 | 784.7 → 799.5 / 786 → 801.4 | 324.4 → 807.3 / 811.7 → 809.1 |
| Career Mission | 783.4 → 781.8 / 803.2 → 784.9 | 782.8 → 784 / 798 → 788.5 | 1,292.4 → 1,285.7 / 1,300.4 → 1,290.9 |
| Reference notes | 17.2 → 10 / 19.3 → 17.1 | 16.4 → 13.8 / 20.9 → 18.9 | 62.7 → 24.6 / 63.8 → 25.8 |
| Analytics | 29.7 → 54 / 35.1 → 65.2 | 35 → 41.4 / 36.9 → 47.9 | 56.2 → 205.2 / 79.8 → 213.3 |
| Finder result | 787.6 → 792.4 / 796.5 → 816.8 | 788.3 → 789.7 / 793.8 → 797.4 | 1,583.2 → 1,577.4 / 1,604.1 → 1,578.5 |

Cells show before → final median / before → final p95. Each build completed seven desktop, five tablet and five throttled-phone journeys with zero failed timed windows. The five desktop demo sign-ins per build were 105.9 → 116.7 / 120 → 122.6 ms and 451,502 → 10,572 API bytes. Demo uses a separate populated in-memory profile. [Matched baseline](verification/batch-48f/pre-journeys.json) · [Final journeys](verification/batch-48f/final-journeys.json)

| Focused final DSA probe in ms | Desktop | Tablet | Throttled phone |
| --- | ---: | ---: | ---: |
| First table | 116.6 / 131.7 | 110.4 / 113.9 | 839.4 / 844 |
| First actual problem row including topic open | 157.4 / 166.8 | 156.7 / 165.7 | 924.9 / 929.1 |
| Verified search result | 26.6 / 28.3 | 27.9 / 28.3 | 54.4 / 55.4 |
| Filter result out and restore it | 31.3 / 32.9 | 32.1 / 33.1 | 44.4 / 48.9 |
| Sort and render | 86.3 / 100.1 | 90 / 97.2 | 147.1 / 152.1 |
| Topic switch | 103.9 / 112 | 158.4 / 164.8 | 260.8 / 261.6 |
| Warm table return | 77.9 / 83.3 | 82.5 / 87.9 | 104.6 / 106.1 |

Cells show median / p95. Search and filter times start when the complete list is ready and end when the expected row state renders. The query operates across all applicable rows, including rows past the visible limit. Browser probes confirmed stable title ordering after revealing rows 21–50, unique IDs, and zero search requests. The exact DSA locator definitions and samples are in [focused controls](verification/batch-48f/final-controls.json) and [table timings](verification/batch-48f/final-rows.json).

The browser profiles use Chrome on this machine. Desktop is 1366 × 900, tablet 820 × 1024 and phone 390 × 844. The phone uses 150 ms latency, 200,000 bytes/s down, 96,000 bytes/s up and 4× CPU throttling. The route marker is the retained visible selector. DSA's table selector precedes opening the first collapsed topic, so the separate control probe measures an actual problem row. Encoded body bytes exclude headers. Browser transfer includes headers. Use the per-route distributions, actual request counts, JS transfer, main-thread, layout and failure series in the evidence directory.

- **Startup and sign-in.** Today-only sign-in used 427,735 → 2,053 API bytes and 7 → 4 requests on the seeded fixture. Visible idle Theory made four → one request in 31 seconds. The final hidden interval made zero. The pre-optimization match has no calendar route. The final API uses that narrow projection. A separate five-per-build browser-native probe measured Home DOM insertion at 1,774.1 → 1,805 ms on phone, so the network reduction did not establish faster first content. The full matched journey measures the retained Home locator separately.
- **First DSA use.** The preloaded initial table took 235.7 ms after DSA navigation. The fresh 48C phone recheck took 2,450.2 ms. The final phone took 839.4 ms with 924.9 ms to show an actual row and a 929.1 ms p95. This confirms the targeted improvement over 48C and preserves the explicit startup trade-off against the preloaded baseline.
- **Warm DSA.** Short returns issued zero requests. The fresh 48C comparison was 115.7 → 104.6 ms on phone. The earlier 48D result of 133.7 ms remains recorded. Small warm-render differences vary with the run and do not show a persistent route-level regression.
- **Whole journey.** Across the same 26 timed windows, API transfer was 2,446,949 → 467,760 bytes across 57 → 53 API requests. The sum of median-per-run elapsed windows was 8,837.3 → 8,203.2 ms on desktop, 8,847.1 → 8,075.4 ms on tablet and 28,321.2 → 27,057.7 ms on throttled phone. These windows exclude pauses between automated actions. They are neither observed learner duration nor hosted real-user monitoring.
- **Bundled assets.** JavaScript was 2,494,925 → 2,509,344 raw bytes and 843,177 → 847,927 gzip bytes across 69 files. CSS was 224,118 → 224,163 raw bytes and 56,012 → 56,035 gzip bytes. Visible behavior and complete-dataset checks accompany the byte comparison.
- **Comparison limits.** The pre-optimization checkout is local HEAD before uncommitted Batch 48 work. The fresh API profiles and browser runs used equivalent isolated fixtures. Time samples can vary with locator polling, thread scheduling and concurrent verification on the machine. Transfer, count and parity checks are less sensitive. The long session and native sign-in probes have distinct readiness boundaries. Retain their samples separately from the full journey.

## Database and activity history

| Route and fixture | Serialized bytes | Encoded bytes | HTTP median / p95 ms |
| --- | ---: | ---: | ---: |
| Set 1 list | 406,134 → 355,131 | 406,134 → 59,877 | 11.4 → 14 / 13.9 → 16.9 |
| DSA evidence summary | 10,729 → 10,729 | 10,729 → 2,467 | 9.3 → 9.4 / 10.2 → 10.8 |
| Pattern evidence | 52,454 → 52,454 | 52,454 → 8,438 | 6.1 → 6.5 / 7.2 → 7.3 |
| Empty study window | 61 → 66 | 61 → 66 | 1.3 → 1.3 / 1.7 → 2.3 |
| 2,000 events study window | 564,253 → 69,002 | 564,253 → 15,043 | 16.5 → 9.2 / 17.6 → 13 |
| 12,000 events study window | 1,410,970 → 69,002 | 1,410,970 → 15,044 | 36.6 → 15.5 / 37.9 → 18.6 |
| 36,000 events study window | 1,410,970 → 69,002 | 1,410,970 → 15,044 | 46.3 → 30.6 / 47.6 → 35.8 |
| 12,000 events history page | 1,410,970 → 421,648 | 1,410,970 → 60,875 | 36.7 → 38 / 40.3 → 40.5 |
| 36,000 events history page | 1,410,970 → 421,648 | 1,410,970 → 60,875 | 51.2 → 37.9 / 67.6 → 42.8 |

| Route and fixture | Commands | Summed command median ms | HTTP median / p95 ms |
| --- | ---: | ---: | ---: |
| Seeded Home | 13 → 11 | 7 → 6 | 10.5 → 9 / 28.7 → 27.1 |
| Seeded Career | 13 → 11 | 8 → 5 | 13.2 → 12.3 / 15.2 → 14.2 |
| 12,000 events Home | 15 → 11 | 12 → 11 | 15 → 17.1 / 16.1 → 19.3 |
| 12,000 events Career | 15 → 11 | 14 → 9 | 18.5 → 20.3 / 22.8 → 21.5 |
| 36,000 events Home | 15 → 11 | 14 → 12 | 15.9 → 17.2 / 21.2 → 19.1 |
| 36,000 events Career | 15 → 11 | 12 → 13 | 18 → 20.1 / 19.1 → 21.9 |

Eleven samples per endpoint and fixture. Command durations can overlap. Candidate API code is byte-identical to the final browser build’s API. Home and Career reduce duplicated and cursor work. Read the HTTP medians separately from those command savings. [Before API](verification/batch-48f/pre-api.json) · [Candidate API](verification/batch-48f/final-api.json)

The upgrade rehearsal uses the shipping `Activity.createIndexes()` schema mechanism on a populated synthetic database. Equal-timestamp history ordering and latest dates matched the old query exactly at 12,000 and 36,000 events. Reapplying the declarations preserved legacy indexes and created no duplicate definitions. Existing startup uses Mongoose auto-indexing, so an authorized operator should build and await the two definitions before opening application traffic. Verify `occurredAt_-1__id_-1` and `problem_1_occurredAt_-1` against the intended workspace. `syncIndexes` can remove indexes and is outside this rollout. Monitor progress, quorum, disk and write latency using the approved provider tooling. Keep old indexes through rollback. [Mongoose index behavior](https://mongoosejs.com/docs/production/indexes.html) · [MongoDB replica index builds](https://www.mongodb.com/docs/v8.0/core/index-creation/)

At 36,000 events, the 5,000-row history query moved from 36,000 to 5,000 documents examined and 35 → 2 ms in explain. The latest-date aggregation moved from 36,000 documents examined to zero documents and 542 keys for 542 results, at 6 → 1 ms. The two index sizes reported were 176,128 and 233,472 bytes at that checkpoint. Local storage statistics can lag writes. Under ten matched 200-record inserts, median majority-acknowledged time was 7.0 → 7.0 ms. The index build took 245.0 ms on the populated disposable collection. These figures bound the rehearsal only. [Populated upgrade and write samples](verification/batch-48f/indexes.json)

The 15-day study window remains distinct from the latest-5,000 analytics view and full authorized export. A continuous streak can read older dates to compute its preceding range. Its response size stays bounded for the grown fixture. The replica suite follows all 12,000 unique IDs across equal timestamps and an unavailable parent, checks exact-ID v5 restoration and rollback, and confirms the 3.8 MB browser backup limit. The 36,000-event browser backup still returns 413. The direct CLI and native procedures carry their own limits.

## Long-session resource verification

Both the virtual-clock and real-clock pre-fix runs showed sustained growth. The real-clock run ended at 21,851,684 post-GC bytes. The exact final build ended at 9,354,072 bytes with 596 nodes, 255 listeners and zero pending API requests. From cycle 20 through cycle 45, heap grew 7,311,060 → 414,768 bytes. Snapshot objects matching the revision-state shape were 5,422 → 53,118 in the unfixed snapshot run and 1,086 → 1,086 in the final run between cycles 5 and 45. This is direct evidence of the fixed retained-map chain over the tested interval. Total process memory and longer physical-device use remain separate. [Real-clock before](verification/batch-48f/long-session-initial.json) · [Real-clock final](verification/batch-48f/long-session-final.json) · [Heap shape and retainer summary](verification/batch-48f/heap-summary.json)

The allocation sampler implicated DSA category and revision-map construction. Heap snapshots then showed strong retaining paths from current Workspace controls through alternating prior render contexts that held obsolete maps. The two affected callbacks only run through current-render controls, so they no longer need memoized identities. Their bodies, async behavior, drafts and route inputs stayed the same. The fix was tested in an isolated copy before promotion. Deterministic hidden Theory intervals issued no requests. Offline note writes at cycles 10 and 30 recovered after reconnect. No unfinished API request remained at the sampled idle checkpoints. The two snapshot runs used the virtual clock before the fix and the real clock after it. An independent real-clock run on the unfixed build also showed sustained growth. The one-set and eight-entry bounds come from the implementation and dedicated cache regression tests.

## Integrity, recovery and network failure

A quick log committed a new problem revision, but the open detail still had the prior revision. The next explicit status PATCH returned 409 in a reproducible Mixed Practice handoff. The browser now reads and adopts the confirmed problem after the attempt save. Existing draft data stays in the form. A delayed detail older than the active problem or associated with an abandoned view is discarded. The PATCH still uses its server revision and timestamp. The additional detail read runs only after a saved attempt. The browser regression checks successful status and scheduling, persisted revision and preservation of the logged attempt.

- The retained 48A probe ran against its intended pre-optimization build and reproduced a 200 response and a persisted overwrite from solved to revisit. Running its deliberate unsafe-write assertion on the candidate timed out waiting for the absent write. The retained 48B recovery probe independently observed zero automatic writes, confirmed solved under five legacy clock variants, HTTP 428 for retired writes, 409 for stale and repeated conflicts, and 404 for an absent occurrence.
- The probe checked explicit owner-confirmed atomic recovery, repeated and competing saves, lost-response convergence, byte-identical archive retention, wrong-scope hiding, sign-out recovery, and storage-denied sign-in and Settings. The API suite verified both legitimate status transitions and exact restoration. The Chrome suite held delayed reads across logout and checked that the synthetic marker from the obsolete session could not be found after sign-in.
- The old browser and new API were also paired over one local origin. A previously cached client attempted the retired write, received 428 and left the saved record and revision intact. The current client opened the full-table fallback and exact problem detail on the guarded 48C API. Independent database bindings rejected the foreign session cookie with HTTP 401. The 428 body directs the owner to compare the device copy in Settings. An older cached UI may not surface that response, so operator instructions preserve browser storage and direct the owner to refresh before comparing the saved copy.
- The independent throttled direct-refresh run finished 10 attempts with zero unexpected failed API requests. Slow auth, delayed compact list, temporary connection loss, retry, reconnect, canceled detail read, history navigation, storage denial and Set 4 were exercised in the retained fixtures. They validate mitigation and user-visible recovery. They do not reproduce or identify the original intermittent network failure. It remains an open hosted smoke item. Pause promotion if it reappears without successful retry or if recovery loses work.

## Security and production configuration

An authenticated instance owns one workspace. Keep separately scoped login, signing and database bindings for separate owners or environments. The final replica and hosted-mode fixtures exercise private route access before body parsing, rejection for backup and recovery without authorization, session revocation, cross-worker throttling, origin checks and hosted fail-closed settings. Private projections specify `private, no-store` where negotiated and preserve Vercel's API-wide private header. Cookies are HttpOnly, SameSite Strict and Secure in hosted mode. The compact payloads do not contain grading rubrics or recovery secrets. The positive-control build rejected a deliberate private module import. The live registry audit ran on the frozen lockfile. The npm registry reported 0 known advisories across the locked tree of 236 dependencies. This covers the registry at scan time and the locked tree only.

The checked-in Vercel config routes `/api/:path*` to the function before its SPA fallback, uses the paired production build and preserves security headers. This local inspection and hosted-mode fixture do not establish what is deployed. Review the actual target settings before deployment. [Vercel rewrite reference](https://vercel.com/docs/routing/rewrites)

## Functional and regression verification

| Command / harness | Result |
| --- | --- |
| `TZ=UTC DSA_TEST_MONGO_PORT=<port> npm test` | 805 passed, zero failed, skipped, cancelled or todo. All names and multiplicities match 48D. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `npm run theory:build`, `npm run content:check` | All passed. This includes the API and both production browser builds. |
| `JAVA_HOME=<JDK21> npm run verify:java`, `npm run verify:dsa` | Passed Java and C++ content examples. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | Both builds passed protected-material checks. Deliberate forbidden import rejected. |
| `npm audit --json`, `npm ls --all --json` | Current advisory response and dependency inventory recorded in the verification run. A clean `npm ci` rebuilt all distributed files byte-for-byte. |
| `node tests/{context-navigation-browser,workspace-loading-browser,problems-browser,planner-recovery-browser,workflows,tutor-browser,product-browser}.mjs` | Ran each existing script with synthetic bindings. Rail, sidebar, tablet/mobile drawer, typing and focus, active route, protected detail, device drafts, Settings, planner and Tutor covered. |
| `node tests/{dsa-mixed-browser,dsa-evidence-browser,engineering-browser,interview-browser}.mjs` | Mixed Practice covered 69 cases, progress after attempt logging, retry, delayed round, mistakes and stubbed external exercise. Engineering and Interview workflows passed. Engineering used `DSA_TEST_MONGO_PORT=<port>` and the existing JDK path. |
| `node tests/{theory-workspace-browser,theory-browser,catalog-watch-browser}.mjs` | Desktop and mobile, 239 objective routes, 29 Watch/Explore routes, 239 revisions and interview prompts, and 546 internal link instances. Narration exercised browser-controlled events. |
| `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/{legacy-launcher,career-browser,studio-browser,defense-browser}.mjs 390` | Invoked each script separately. Historical Set 4, protocol mismatch and process restart, journal, Project Studio, assessment and pause/retry passed. |
| `B48_MONGO_PORT=<port> node docs/verification/batch-48a/legacy-probe.mjs` | Reproduced on its intended baseline. The 48B recovery-browser companion passed on the final build. |
| `node docs/verification/batch-48c/benchmark.mjs <output> --profiles=desktop,tablet,slow-phone,demo` | Full matched journeys. Used `--rows-only` and `--observe-home` for the table and native DOM probes. |
| `node docs/verification/batch-48d/benchmark.mjs <output> --profiles=desktop,tablet,slow-phone --focused` | First actual problem row, search, filter, sort, topic switch and protected resume. Used `--api-only` separately with matched 0/2,000/12,000/36,000-event fixtures. |
| `node docs/verification/batch-48d/parity.mjs <48C checkout> <output>` | Nine equivalent responses on the same 12,001-record fixture, excluding the moving server clock. |
| `node docs/verification/batch-48f/{transitions,index-rehearsal,long-session}.mjs` | Ran each script separately with paths shown in its source. Transitional builds, long study session and index upgrade. The long session used `--real-clock --heap-snapshots` and the checked-in Python summary. |

Node 22.24.0, UTC and loopback-only fixture variables were used. Chrome accessibility checks used the installed Axe fixture where supported. The initial Engineering invocation could not find Java on PATH. It passed with the existing JDK 21. The first Theory Studio sweep hit a mobile retry control that detached before the tap. The full rerun passed including the same recovery assertion. Mixed Practice initially used selectors that collided with the contextual shell and the family heading. The corrected probe then exposed the real 409 after a saved attempt. The final rerun passed desktop and mobile with the persisted status and attempt assertions. The retired 48A probe's candidate timeout expected the old automatic write. Its absence was measured directly by the retained 48B probe. The clean install initially used an empty offline npm cache. The registry-backed retry and both clean builds passed. npm printed its existing install-script advisory for esbuild and fsevents. Byte comparisons found identical output. [Exact results and initial exits](verification/batch-48f/results.json)

## Release gate matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Data integrity | PASS | No legacy auto-writes, revision checks, conditional updates, persisted outcomes and scoped recovery. |
| Authentication and authorization | PASS | Local authenticated and hosted-mode fixture checks. |
| Caching safety | PASS | Scoped late-read, logout, expiration, private headers and hidden-tab checks. |
| Backup and recovery | PASS | Disposable replay, transactional rollback, v5, size boundaries and interrupted drafts. |
| Core functionality | PASS | Representative normal and failure browser journeys. |
| Automated regressions | PASS | Complete replica suite with exact prior test-name matches. |
| Content integrity | PASS | 239 premium objectives, 938 occurrences and 59 requirement IDs. |
| Local performance | PASS | Startup and HTTP transfer improved substantially, with the latency trade-offs above. |
| Mobile performance simulation | PASS | Matched throttling and usable-row checks. |
| Long-session resource stability | PASS | 45-cycle real-clock rerun after the retention fix. |
| Database readiness | PASS | Local populated upgrade, matched results and execution plans. |
| Production configuration | NOT VERIFIED | Repository config and local hosted-mode fixtures reviewed. Actual environment, permissions and index status require approval. |
| Authorized CI | NOT VERIFIED | Workflow inspected and relevant commands exercised locally. |
| Hosted API behavior | NOT VERIFIED | Authorized synthetic Preview and Production smoke checks pending. |
| Hosted application behavior | NOT VERIFIED | Cold/warm, rewrites, cache headers and timed observation pending. |
| Physical-device verification | USER ACCEPTANCE REQUIRED | MacBook Safari/Chrome, Android phone and tablet. |
| Owner acceptance | USER ACCEPTANCE REQUIRED | Usability, consent and educational checks remain owner decisions. |
| Deployment readiness | NOT VERIFIED | Exact approved artifact, CI, recovery, index rollout, owner and hosted gates required. |

## Owner review and release procedure

1. Open the paired build locally with `npm run dev:demo`. Use a disposable private account for saved progress, backup and offline checks. On MacBook, sign in, check Today and Tutor, exercise keyboard navigation and Finder, inspect a DSA occurrence and open a Theory lesson with narration and subtitles.
2. On Android phone and tablet, verify the drawer, rapid DSA access, first actual rows, search and sorting, direct protected refresh, save and resume an offline draft, and return to a running Tutor or rehearsal. Check both themes and text size. Confirm that consent remains explicit for optional integrations. Use the same signed-in disposable fixture for cross-device checks.
3. Freeze the approved source manifest including required currently untracked files. Record the paired artifacts and previous healthy deployment ID. Obtain authorization for CI, Preview, index preparation and promotion. Review auto-deploy triggers before publishing. Require a green Node 22, Java 21, Chrome and Mongo 8 replica workflow with zero regression skips.
4. Verify independent v5 and native recovery copies and an isolated restore with record-equivalent re-export and zero additions on replay. Confirm database and target identity, transactions, credentials, least privilege and operational TTLs. Approve and complete index preparation through the schema declarations on the exact target in a low-traffic window. A failed index build, unexpected lock, resource saturation or incompatible index definition stops promotion.
5. In an authorized synthetic Preview, verify routes and response MIME types, Tutor settings and resume, CSP and cookie flags, no-store and gzip negotiation, direct routes, 428 for retired writes, account isolation, correct history cursor and schema index plans. Record cold, warm and mobile-device timings. Confirm the old safe API can serve the new client’s list fallback. Prefer an atomic paired deploy. Where staging is unavoidable, serve the guarded API first. Retain cache-safe asset versions and guide old tabs to refresh without clearing drafts.
6. After an approved promotion, smoke-test with the authorized account and monitor auth failures, 412/428/409, 5xx, request latency, pool waits, index builds and progress conflicts without logging private payloads. Roll back on unexpected write acceptance, data loss, access leakage, sustained failures, or a repeatable owner-impacting regression. Restore the last compatible **guarded** frontend/API pair and keep the additive indexes. Never resume writes with a binary that accepts retired snapshots. If the only previous binary is unsafe, keep affected writes paused and retain the guard until repair. Reconcile intervening writes and rehearse restore on a separate destination before changing production bindings. [Batch 46 gates and rollback](sprint-batch-46-release-closure.md#production-gates-and-rollback)

## Files and maintenance disposition

Application changes are in `src/Workspace.tsx`, `src/components/AttemptPanel.tsx` and `src/components/ProblemWorkspaceView.tsx`. Browser assertions updated in `tests/dsa-mixed-browser.mjs`. Evidence scripts and compact JSON are under [verification/batch-48f](verification/batch-48f/). The [candidate manifest](verification/batch-48f/candidate-manifest.json) records 584 source hashes and 262 byte-matched build outputs. The matrix, roadmap and deployment guide link to this closure record. Batch 48E remains unnecessary. Freeze broad optimization work and use the measured startup, recovery and resource checks for subsequent maintenance. The disposable replica shut down cleanly. Original Atlas records and protected recovery files were preserved. No commits, pushes, remote CI triggers or deployment were performed.
