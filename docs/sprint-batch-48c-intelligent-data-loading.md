# Batch 48C · Workspace-aware data loading

## Executive summary

Today starts with authentication, Home, synced study settings and a narrow calendar. On the seeded loopback fixture, sign-in through the Today feature used **4 API requests and 2,053 transfer bytes**, down from **7 and 427,735**. The 406,134-byte problem response moved to first DSA use or explicit practice expansion. A visible idle Theory tab made **one GET instead of four** over 31 simulated seconds. Both hidden measurements were zero.

**Implementation and local verification are complete. Performance acceptance is partial.** First-time DSA rows cost more on all profiles, particularly on the slow phone. The prior unclassified network failure remains open.

The owner can review the change with `npm run dev:demo`. Start on `#home`, open Monthly targets and collections, switch to Problems and return through Theory. Use the Network panel to inspect the initial calendar, the first list and a warm return within 30 seconds. Private device recovery requires a private fixture. Production promotion remains on hold.

## Checkpoints and cause

1. The entry state was master at `d237c7cf417e841f310493c98677eef3cdf2416e`, matching local origin/master and origin/HEAD. The preceding commits were 3565096 and 33b7aca. The index was empty. The unstaged Batch 48B implementation, tests and documentation plus untracked 48A and 48B reports, sources and evidence were present. Copied tracked and pending files into a disposable baseline. The 578 non-document paths matched the published Batch 48B SHA-256 `cd765982903c7a393923ffb638135c06c7b47e773ebedb2ee0a8598d59d4ad61`. [Prior audit](sprint-batch-48a-production-optimization-audit.md) · [Recovery baseline](sprint-batch-48b-data-integrity-hardening.md) · [Route contract](sprint-batch-47-contextual-workspaces.md)
2. The prior Workspace mounted notes and a parallel topics, brief problems and activity read on every route. Its visible 30-second timer repeated all three. The preferences hook independently refreshed study settings. The collapsed personal plan used the whole list to compute a monthly count. The contextual sidebar needed a due count on Today, plus topic and set controls on DSA. Opening a saved problem waited for the full list and the subsequent detail GET. A failed detail could leave Retry reloading the list after the one-shot restore effect had already run.
3. Reproduced the seven Today calls and four visible Theory reads before editing. Scoped list, calendar and notes consumers, then tested rapid route changes. A first implementation used live `location.hash` in the consumer decision. A render could observe the future hash with the previous topic. The delayed phone and historical launcher showed a DSA shell stuck loading with no list GET. The corrected effect uses the committed topic and React navigation state. The historical launcher and responsive suite then passed. [Workspace](../src/Workspace.tsx) · [Focused browser fixture](../tests/workspace-loading-browser.mjs)
4. The final source verification copy includes 581 non-document paths with digest `20901bf906d79fc21979709c4110cd300435bce455404caeaedce7ac61142681`. The comparison build preceded the final local protocol bump and narrower invalidation of writes unrelated to progress. Both builds used the same GET lifecycle. Build sizes below use the final verification copy. The benchmark extension adds a separate table-ready pass so search readiness and actual row availability are both visible.

## Read ownership and refresh

| Consumer | Required reads and lifetime |
| --- | --- |
| Authentication | Status on document entry, login, logout and revocation on protected requests. Cookie and 401 behavior remain authoritative. The app ends its in-memory read session on logout, expiry and login. |
| Global shell | Study preferences retain visible 30-second sync, focus and visibility recovery for cross-device changes, plus reconnect. One read per current write generation. The only retained idle Theory request is this sync. |
| Today and its navigation | Home gets the current career/home projection. The Today menu and monthly target use `GET /api/study-calendar?set=…`. The collapsed plan reads the active schedule dates. Expanding the editor loads the selected problem set for exact member IDs and ordering. |
| DSA | Selected set topics, brief occurrences and up to 5,000 activities load in parallel for the DSA context, including its curriculum drawer, and Revision. The existing Problems page displays learning summaries and an interview suggestion. The evidence overview loads on expansion or its own route. An exact problem GET on open or reload remains fresh for notes, attempt history and version. |
| Notes and Java | General notes load for the reference library or Java lesson notes. Explicit exports read fresh server pages independently. Java, Theory, Knowledge and playback retain their existing module loading and content identities. |
| Tutor, Practice and Career | Plans, Tutor context, protected interviews, engineering scenarios, assessment clocks, career views, reveals and attempts remain owned by the destination. Recommendations and active sessions continue to use their own server and revision contracts. |
| Search | Opening Finder requests the authenticated discovery projection. Pattern members remain interaction-triggered. Build-local curriculum labels and versioned lesson chunks keep the existing Vite split. |
| Recovery | Backup, preview, apply, recovery comparison and conditional adoption bypass ordinary GET reuse. The retained 48B probe checks the original local bytes, API status, durable server state and explicit replay. |

The new authenticated calendar is a supporting API projection. It returns IDs and schedule fields for solved, revisit and historical shaky rows, plus IDs revised during the applicable study day. Browser-local dates, the current interval preset and the existing monthly calculation determine the two visible counts. No notes, titles, links, attempt bodies or grading keys travel here. Empty seeded progress costs 29 body bytes. Active learner histories scale with scheduled rows. The calendar checks recent revision events, while the DSA view still uses its existing bounded activity window. Very large histories and historical topic moves merit comparison when revisiting activity queries. No index, persistent record or recovery schema was added. Protocol 30 pairs this endpoint with the workspace client. Brief memory results also carry the actual version for subsequent status edits.

## Cache and request policy

- One signed-in Workspace retains one selected-set snapshot. Fresh data is reusable for 30 seconds. Returning with older confirmed rows permits background revalidation. Switching sets drops the old snapshot. Invalidations expire freshness, supersede an outstanding list request and leave the explicit mutation response and pending bookmark overlay in control. The mounted list checks sequence and record revision. A set of three responses publishes together. A failure retains the last usable state with a retry notice. Automatic backoff is capped at five minutes.
- Leaving the last consumer cancels the list or calendar. Hidden tabs suspend scheduled reads. Focus and visibility resume expired list data, and reconnect requests a recheck. A restored detail starts in parallel with the list. Navigation cancels abandoned detail requests and ignores earlier completions. Retry and reconnect repeat the failed GET. Existing draft and pending-save guards protect a focused editor.
- The in-memory GET store accepts three exact routes. Discovery lives for 60 seconds. Learning summaries and the interview suggestion live for 10 seconds. The exact path and study zone identify an entry within a session. Eight completed entries are the limit. Equivalent readers share one transport. Leaving the final subscriber aborts it. Failed or aborted results cannot populate the store. Relevant successful mutations and restore clear eligible projections. Cookie authentication, notes, live Home, Tutor settings and sessions, private assessment data, drafts, detail reads, recovery, personalized analytics and exports retain their dedicated state. No service worker, public HTTP cache or durable private response store was introduced. [Read ownership](../src/utils/workspaceReads.ts) · [API wrapper](../src/utils/storageUtils.ts)
- No speculative requests were added. The Today path has no guaranteed next DSA occurrence. Loading an entire set or media on hover would spend bandwidth before a choice. Existing hashed bundles remain browser-managed. Search is explicit and the selected DSA drawer requires live curriculum controls. The measured list sizes provided no reason for virtualization. The inactive shell stops rebuilding DSA maps on every Theory interval.
- Recovery and normal writes retain server checks. No automatic retries of mutations were introduced. Browser storage denial, stale comparisons, divergent retries, clock skew, two tabs, ambiguous commit outcomes and logout recovery remain in the retained production browser probe. [Recovery evidence](verification/batch-48c/results.json)

## Measurement method

Run the [extension](verification/batch-48c/benchmark.mjs) from each built tree with `B48_MONGO_PORT=<port> node docs/verification/batch-48c/benchmark.mjs <output.json> --profiles=desktop,tablet,slow-phone`. It uses the [48A harness](verification/batch-48a/benchmark.mjs) and generated databases on a verified single-member localhost replica. Use `--profiles=slow-phone` for the isolated baseline repeat. Add `--rows-only` for the supplementary first and repeat table measurements. No credentials, private content or raw production records are included.

Node 22.24.0, Chrome 159.0.8154.107, Darwin arm64, MongoDB 8.2.6 and Vite 7.3.8. Desktop was 1366×900, tablet 820×1024 and emulated slow phone 390×844 with 150 ms latency, 200,000 B/s down, 96,000 B/s up and 4× CPU slowdown. All used reduced motion, fresh browser contexts and 938 seeded problems with zero initial activity. Each signed-in cold reload cleared browser assets first. The following warm reload retained the asset cache and reopened the authenticated app. The sign-in action includes login and excludes the preceding anonymous status check.

Times below are median / nearest-rank p95 in milliseconds, before → after. At five or seven samples p95 is the maximum. Playwright selector polling includes scheduling and polling delay. The first DSA selector is the search box. The supplementary rows probe waits for the populated table after login and again after visiting Home. The detail action begins only when a matching row is available. Repeat DSA means the Back to list action. Repeat workspace means returning through a later route in the longer session. The separate rows probe isolates actual cold and warm list access.

| Journey | Desktop · 7 | Tablet · 5 | Slow phone · 5 |
| --- | ---: | ---: | ---: |
| cold-sign-in-page | 54.3 / 62.5 → 57.8 / 61.8 | 57.5 / 62.7 → 53.9 / 58.5 | 2481.2 / 2513.9 → 2475.5 / 2476.6 |
| sign-in-to-today | 115.8 / 119.7 → 94.4 / 102.8 | 109.5 / 122.1 → 93.4 / 103.8 | 1821.1 / 2348.3 → 2312.5 / 2317.4 |
| signed-in-cold | 111.6 / 113.2 → 109.4 / 111.9 | 110.8 / 111.4 → 101.8 / 111.8 | 3990.6 / 3998.6 → 3985.1 / 4002.7 |
| signed-in-refresh | 108.6 / 110.6 → 105.8 / 109.6 | 107.5 / 109.1 → 91.8 / 110.6 | 980.9 / 990.8 → 980.9 / 989.9 |
| today-to-dsa | 92.8 / 96.4 → 68.7 / 77.7 | 93.8 / 110.1 → 59.6 / 79.4 | 167.7 / 187.6 → 92.2 / 101.7 |
| problem-detail | 58 / 64.6 → 59.4 / 69.3 | 60.9 / 62.7 → 45.2 / 62.6 | 262.3 / 284.8 → 264.2 / 272.5 |
| repeat-dsa | 74.3 / 74.8 → 68.6 / 76.2 | 72.7 / 76.4 → 46.4 / 78.6 | 92.6 / 99.3 → 97.3 / 105.8 |
| repeat-detail | 63.5 / 67.1 → 61.1 / 68 | 63.6 / 80.2 → 60 / 62.5 | 220.5 / 221.3 → 227 / 231.6 |
| problem-restored-refresh | 113 / 120.3 → 64.4 / 112.4 | 112.3 / 113.6 → 53.1 / 108.1 | 3481 / 3496.1 → 1474.1 / 1481 |
| theory-first | 796 / 797.8 → 795.9 / 803.5 | 795.9 / 798.1 → 791.5 / 797.6 | 792.8 / 794.3 → 793.3 / 797 |
| java-objective-first | 799.6 / 803.9 → 790.1 / 802.1 | 797.2 / 804.5 → 784.7 / 799 | 4305.5 / 4307.3 → 4306 / 4307.6 |
| film-first | 792.7 / 803.7 → 789.6 / 802.1 | 794.3 / 799.2 → 781.7 / 792.4 | 790.4 / 792.5 → 791.2 / 792.3 |
| tutor-first | 827.3 / 838.7 → 110.5 / 127.5 | 833 / 837 → 110 / 815.7 | 825.7 / 831.1 → 820.7 / 838.7 |
| tutor-preference | 33.4 / 35.8 → 32.3 / 34.4 | 33.9 / 34.6 → 18.1 / 35.7 | 170.1 / 172.7 → 171 / 173.5 |
| tutor-refresh | 108.3 / 110.2 → 107.1 / 109.5 | 109.2 / 114.9 → 46.1 / 106.9 | 1481.2 / 1504 → 1472.6 / 1482 |
| assessment-first | 800.2 / 807.2 → 803.6 / 808.5 | 803.3 / 804 → 787.8 / 791.7 | 800.8 / 803.9 → 799.5 / 801 |
| investigation-first | 797.5 / 801.9 → 798.2 / 800.4 | 796.8 / 799.1 → 786.3 / 798.7 | 821.8 / 829.3 → 822.9 / 830.7 |
| dsa-interview-first | 805.9 / 814.9 → 801.1 / 809.4 | 805.7 / 810.6 → 797.8 / 807 | 811.4 / 814 → 807.1 / 815.1 |
| career-mission-first | 792.9 / 799 → 791.6 / 794 | 791.3 / 793.5 → 786 / 793.1 | 1290.2 / 1293.9 → 1288.6 / 1291.1 |
| notes-first | 35 / 35.2 → 20.4 / 23 | 33 / 33.6 → 9.5 / 21.5 | 57.1 / 65.9 → 24.7 / 28.1 |
| analytics | 36.5 / 48.2 → 27.8 / 44.4 | 42.9 / 48.8 → 27 / 42.7 | 49.7 / 56.5 → 51.3 / 63.6 |
| command-search-first | 805 / 807.1 → 810.6 / 813.2 | 804.8 / 805.8 → 790 / 804.5 | 1582.9 / 1591.3 → 1583.4 / 1606.7 |
| repeat-workspace | 45.7 / 46.5 → 44.3 / 45.6 | 44.2 / 44.5 → 28.1 / 42.9 | 79.3 / 88.4 → 81.3 / 118.1 |
| return-to-theory | 797 / 798.4 → 795.3 / 801.7 | 796.1 / 797.1 → 790.7 / 795.5 | 796.2 / 797.9 → 797.5 / 805 |
| return-to-today | 33.9 / 84.4 → 42.2 / 84.8 | 34.6 / 85 → 30.8 / 38.7 | 197.9 / 204.1 → 196.4 / 199.3 |
| return-to-tutor | 116.7 / 125.1 → 115.1 / 125.3 | 121.8 / 131.6 → 108.2 / 117.2 | 320.3 / 322.5 → 314.7 / 329.2 |
| first-rows | 86.8 / 93.4 → 119.1 / 134.1 | 89.7 / 92.3 → 112 / 130.6 | 155.5 / 161.1 → 2431.5 / 2836.5 |
| repeat-rows | 86.7 / 92.8 → 83.3 / 92 | 83.1 / 88.9 → 75 / 84.7 | 117.6 / 119 → 111.7 / 118.2 |

| Measured work | Desktop | Tablet | Slow phone |
| --- | ---: | ---: | ---: |
| sign-in-to-today · apiCount | 7 → 4 | 7 → 4 | 7 → 4 |
| sign-in-to-today · apiTransfer | 427,735 → 2,053 | 427,735 → 2,053 | 427,735 → 2,053 |
| sign-in-to-today · bodyBytes | 425,635 → 853 | 425,635 → 853 | 425,635 → 853 |
| sign-in-to-today · taskMs | 50.2 → 39.4 | 48.5 → 39.3 | 145.3 → 114.2 |
| sign-in-to-today · scriptMs | 18.1 → 13.5 | 18.2 → 13.8 | 58.5 → 44.3 |
| today-to-dsa · taskMs | 72.5 → 75.3 | 71.2 → 47.7 | 150 → 228.5 |
| today-to-dsa · apiTransfer | 635 → 414,941 | 635 → 414,941 | 635 → 414,941 |
| recordedWindows · apiCount | 57 → 51 | 57 → 51 | 57 → 51 |
| recordedWindows · apiTransfer | 2,446,949 → 1,159,514 | 2,446,949 → 1,159,514 | 2,446,949 → 1,159,514 |
| recordedWindows · transfer | 4,789,289 → 3,511,994 | 4,789,289 → 3,511,994 | 4,789,289 → 3,511,994 |

Resource Timing transfer sizes include the browser’s response header accounting. Body bytes sum encoded API response bodies in this uncompressed local server. Hard-navigation CDP CPU counters can reset. Interpret same-document task and script deltas separately from page readiness. The recorded-window total sums the 26 measured actions per completed run including repeated document loads. It excludes idle and memory probes and gaps such as entering a search and switching to Revision before Analytics. It samples the measured multi-workspace journeys. [Before](verification/batch-48c/before.json) · [After](verification/batch-48c/after.json) · [Distributions](verification/batch-48c/summary.json)

### Impact and missed targets

- The 99.52% Today API transfer reduction exceeds the projected range for this fixture. Signed-in cold and warm reloads each transferred 427,792 → 2,110 API bytes. Across the 26 recorded windows, API transfer fell 52.61%. The repeated navigation fixture took both builds through DSA. This sample includes multiple reloads and is sensitive to how often a real session crosses a document boundary.
- The first DSA table missed the no-material-regression target. Its previous baseline already paid for the set while viewing Today. Now the first visit transfers 414,941 API bytes including the list, topic and activity dependencies. On the slow phone the table wait rose by 2,276 ms. The search field is usable sooner, and the direct warm return made zero API calls on all three profiles, down from two. The next actionable dependency is a smaller first-page representation with correct search, revision, counts and occurrence identity. Speculative loading would restore the Today cost.
- Throttled restoration of a saved problem improved from 3,481 to 1,474.1 ms because the exact detail no longer waits for the bulk list. The list still finishes for Previous and Next. Ordinary first and repeat details continue to read the server. Theory and the first Java objective were nearly flat on phone. The first desktop Tutor locator changed sharply. Locator polling, async module boundaries and the tablet spread make that a poor estimate of Tutor computation.
- Slow-phone sign-in locator median increased 491.4 ms. The median final API completion in that window moved from 3,940.2 to 1,815.9 ms. The median Home GET finished at roughly 1,779 versus 1,816 ms. The difference between locator and response timing prompted a separate DOM measurement. Five additional slow-phone runs per build used `--profiles=slow-phone --observe-home` with Mongo command monitoring. A MutationObserver from form submit to Home insertion measured 1,770.4 / 1,799.2 → 1,784.0 / 1,801.4 ms. The second animation frame arrived at 1,793.6 / 1,810.7 → 1,809.7 / 1,812.4 ms. The 13.6 ms median DOM increase is much smaller than the locator change. No phone first-content acceleration is established. The protected data GETs after login used 29 → 17 observed Mongo commands every run, including session lookups. [Direct observations](verification/batch-48c/home-commit.json)
- Total web JavaScript grew from 2,501,317 to 2,506,484 bytes across 69 files, an increase of 5,167 bytes raw and 1,759 bytes with per-file gzip level 6. CSS stayed at 224,163 bytes across 26 files. The 13 post-GC observations after five-route cycles ran from 7,708,244 to 8,290,228 heap bytes before and 7,940,848 to 8,564,840 after. Final retained heap was 274,612 bytes higher. DOM nodes ended at 634 both times. Listeners went from 238 to 241 and held steady within each run. These short samples cannot rule out a long-session leak.
- Some verification processes ran alongside the candidate timing pass. Treat small time changes as descriptive. Request and byte counts are more stable than wall time here. The latency figures apply to this machine, loopback topology, fixture and emulated conditions only.

## Verification and remaining risks

All 797 prior test names matched including multiplicity. The five additions cover scoped calendar projection, shared request ownership and query separation, expiry and eviction, late responses after invalidation and final-reader cancellation. [Verification results](verification/batch-48c/results.json)

| Command in the isolated copy | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run build`, `npm run theory:build` | Passed strict lint, browser and API TypeScript projects, API compile and both production builds. |
| `npm run content:check` | 239 objective routes, 938 placements, 23 mixed and ten DSA packs. All 59 matrix IDs retained in order. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | Passed both private-artifact scans and the deliberately forbidden import control. |
| `DSA_TEST_MONGO_PORT=<port> npm test` | 802 passed, zero failed, skipped or cancelled. |
| `B48_MONGO_PORT=<port> node docs/verification/batch-48b/recovery-browser.mjs` | Zero automatic writes. Five clock variants retained solved. Retired snapshot returned 428, stale command and retry returned 409, absent occurrence returned 404. Explicit revisit, interrupted replay, storage denial and archive preservation passed. |
| `node tests/workspace-loading-browser.mjs` | Passed direct, hidden, visible and resumed reads, warm list and search reuse, gated auth, saved status, interrupted detail, reconnect, late cancellation and history. |
| `node tests/workflows.mjs`, `node tests/context-navigation-browser.mjs`, `node tests/tutor-browser.mjs`, `node tests/product-browser.mjs` | Passed the original workflows, protected routes, desktop, tablet and mobile navigation, Tutor resume, device plans and scoped accessibility checks. |
| `node tests/planner-recovery-browser.mjs`, `node tests/legacy-launcher.mjs` | Passed planner recovery and mobile v5 export, historical Set 4, protocol mismatch and offline draft restoration after a deliberate compiler outage. |

Browser runs used `TZ=UTC`, `DSA_TEST_MONGO_PORT=<port>`, `LEGACY_BROWSER=1` and `DSA_AXE_PATH=$PWD/node_modules/axe-core/axe.min.js`. Harnesses that use memory set their own isolated bindings. The focused browser test initially passed through Finder, then failed during the added clock fixture’s setup. Its corrected rerun passed all assertions.

The initial baseline completed desktop and tablet. Its mobile subset experienced five timeouts with elapsed readings of 575–981 seconds across unrelated selectors and a later Search problems fill timeout. These elapsed readings crossed a session interruption and greatly exceeded the configured 18 seconds. The complete isolated repeat supplies the matched mobile baseline. The initial timeout records are retained in the baseline evidence. No captured failed request identified the cause of the historical Batch 48A “Failed to fetch.” Keep it open. A controlled failed detail GET, delayed auth and deferred list now exercise actual retry and reconnect. A separate early Java practice timeout cleared on rerun. The controlled polling test initially tried to add a second page to a single-page browser context. The fixture now creates an explicit context.

## Files and release decision

The shell, session and UI changes are in `src/App.tsx`, `src/Workspace.tsx`, `src/components/AppSidebar.tsx`, `src/components/PersonalPractice.tsx` and `src/hooks/useStudyPreferences.ts`. The request and server changes are in `src/utils/storageUtils.ts`, `src/utils/workspaceReads.ts`, `src/api/index.ts` and `src/api/workspaceProtocol.ts`. The focused and supporting fixtures are `tests/api.test.ts`, `tests/workspaceReads.test.ts`, `tests/workspace-loading-browser.mjs` and `tests/legacy-launcher.mjs`. Documentation includes this report, the permanent matrix, roadmap and Batch 48C evidence directory.

Keep the [release gates](sprint-batch-46-release-closure.md#production-gates-and-rollback) open. Verify paired builds, the calendar route, private response headers, cold starts, real device behavior, hosted Tutor routing, authorized CI, rollback and off-device recovery in the approved environment. A rollback must retain the Batch 48B write safeguard. The disposable replica shut down cleanly. No original Atlas, protected backup, deployment or Git history changes were involved.

For **48D**, use Codex with high reasoning effort on measured query and payload work. Prioritize bounded activity windows, narrow evidence reads and repeated Home/Career database work. Measure command counts and serialization on seeded and grown histories before deciding on an index. Include the calendar’s active-history scaling. Keep conditional writes and revision semantics. **48E** is conditional on a reproducible residual client CPU, memory, hosted pool or cost issue after those measurements. Neither follow-up was started.
