# Batch 50 · Daily performance

**Use `npm run start:workspace` after `npm run build`.** It uses the original workspace configuration, preflight and lock and serves the built application at localhost port 5173. Keep the same browser and origin for device drafts. [Daily operation](daily-startup.md) covers recovery and the separate local execution account.

## What was slow

On the 49P checkout, opening a new section frequently took 300–400 ms even when layout needed only a few milliseconds. For example, Planner took 401 ms with 11 ms of main-thread work, 2 ms of style/layout and a longest completed API request of 52 ms. React's fallback timing held back already downloaded screens. The retained Playwright locator harness sometimes recorded around 800 ms because it polled past the actual paint. Frame-based checks reproduced the delay independently.

- Split views now display on module resolution, share one pending import, ignore completion after unmount and offer retry. Pointer or keyboard intent warms selected public navigation chunks. Hidden tabs, offline mode, data saving and known slow connections skip this. No assessment or progress requests are prefetched.
- Practice reused almost none of its 1.09 MB catalog between visits. The server now serializes and compresses public metadata once. A bounded session cache reuses it for five minutes and coalesces reads. Logout and session changes clear it. Status, eligibility, execution history, answers and signed results still require the server. Practice search text is computed once per item, finder indexing is memoized and an empty Learn search skips building the search list. Existing pagination remains.
- Local built assets use precompressed Brotli variants and immutable caching for fingerprinted files. HTML still revalidates. The 126 compressed variants matched the final built bytes exactly. This reduces transfer without removing curriculum. The main Workspace chunk remained about 303 kB uncompressed.
- Knowledge Map reads problem notes and evidence together, eliminating an extra scan and population. Reviewed DSA metadata and civil-date formatters have bounded caches. Study days and mastery are recalculated. The hidden Planner recommendation waits for disclosure. Obsolete career reads are cancelled.
- CodeMirror and SQL load on demand. Authorized editors request work first and check infrastructure separately. An availability reply can change only readiness. Run and submit still verify the worker and grading conditions. No grade, container or workspace is pooled.

## Launchers and cold startup

Measured on this Mac with temporary HOME, synthetic credentials and a disposable local replica. Single launch observations in ms include npm and server start up to the listener. Login page and sign-in are separate browser steps. Refresh is p50 / p95. Owner network latency and real account history remain unmeasured.

| Workflow | Listener | Login page | Sign-in to Today | Signed-in refresh |
|---|---:|---:|---:|---:|
| Production before | 299 | 54 | 156 | 108 / 125 |
| Production after | 288 | 56 | 141 | 68 / 74 |
| start:java before | 372 | 57 | 163 | 109 / 124 |
| start:java after | 262 | 49 | 129 | 82 / 95 |
| dev:workspace baseline with import-order fix | 867 | 244 | 409 | 139 / 143 |
| dev:workspace after | 1123 | 425 | 443 | 130 / 140 |
| New start:workspace | 294 | 56 | 111 | 65 first refresh |

The original Vite workflow failed after authentication with an uninitialized lazy import. The comparison copy moved the React import above its first use. Current source loads the split-view helper first. Vite still transforms many development modules and is slower cold. The new launcher reached a usable signed-in screen in about 461 ms across the measured phases, excluding typing and build time. Existing-workspace preflight is included. Docker-enabled editor probes are separately timed below.

## Workspace measurements

Chrome 159, Node 24, 1366 × 900, synthetic database with 938 problems, 12,000 activities, 80 added notes, 64 scheduled revisions, 48 submitted conceptual attempts, 20 bookmarks and all 2,612 Hub items. No fabricated signed credit. Baseline d71d4b4 and optimized production used the same generated data shape and ordered actions. [Profiles](verification/50/profiles.json) include request counts, bytes, longest completed API latency, main-thread task time, style/layout, heap and launcher measurements.

Each cell is **p50 / p95 ms** by nearest rank. Fresh route means first visit after a reload with HTTP cache available, four repeated samples per build. Warm means five revisits in the same document. The first pass is recorded separately. Direct route changes, button activation and keyboard input end on the first frame observing the required content or editable field. This measures a visible destination, excludes spinners and does not wait for every secondary request. Module measures disclosure with a syllabus link visible. Question measures expanded controls, excluding secondary history. Backup measures opening the dialog. Small-sample p95 is often the maximum.

| Screen | Fresh before | Fresh after | Warm before | Warm after |
|---|---:|---:|---:|---:|
| Learn | 15 / 17 | 15 / 16 | 10 / 11 | 9 / 10 |
| Java | 6 / 11 | 6 / 7 | 8 / 11 | 8 / 23 |
| module | 2 / 7 | 2 / 2 | 4 / 8 | 6 / 8 |
| lesson | 305 / 310 | 18 / 19 | 8 / 11 | 7 / 7 |
| simulation | 14 / 15 | 15 / 17 | 5 / 8 | 7 / 9 |
| Practice | 29 / 30 | 15 / 16 | 24 / 29 | 13 / 25 |
| question | 5 / 7 | 4 / 5 | 5 / 5 | 4 / 4 |
| next question | 4 / 4 | 4 / 5 | 4 / 4 | 5 / 6 |
| DSA | 39 / 42 | 30 / 34 | 16 / 17 | 11 / 16 |
| revision | 316 / 323 | 27 / 31 | 40 / 41 | 37 / 40 |
| analytics | 64 / 65 | 48 / 64 | 49 / 64 | 50 / 63 |
| Knowledge | 330 / 331 | 31 / 32 | 28 / 30 | 29 / 30 |
| Tutor | 65 / 65 | 33 / 33 | 65 / 66 | 32 / 34 |
| Planner | 401 / 417 | 64 / 65 | 99 / 117 | 66 / 66 |
| search | 317 / 330 | 35 / 42 | 11 / 13 | 9 / 10 |
| notes | 35 / 36 | 28 / 34 | 13 / 24 | 21 / 25 |
| Interview | 358 / 375 | 41 / 50 | 81 / 103 | 41 / 42 |
| Engineering | 312 / 313 | 14 / 15 | 15 / 16 | 16 / 16 |
| Projects | 365 / 373 | 46 / 49 | 65 / 66 | 49 / 49 |
| FDE | 315 / 316 | 4 / 4 | 3 / 4 | 2 / 3 |
| Java task | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| Java editor | 311 / 312 | 22 / 23 | 8 / 22 | 8 / 22 |
| SQL task | 20 / 22 | 10 / 23 | 22 / 24 | 8 / 10 |
| SQL editor | 314 / 316 | 12 / 15 | 14 / 15 | 13 / 13 |
| Hibernate task | 24 / 29 | 12 / 24 | 25 / 26 | 11 / 12 |
| Hibernate editor | 14 / 16 | 15 / 24 | 15 / 16 | 22 / 23 |
| Spring task | 18 / 20 | 19 / 23 | 18 / 19 | 22 / 22 |
| Spring editor | 11 / 15 | 12 / 15 | 15 / 22 | 15 / 16 |
| frontend task | 18 / 23 | 20 / 20 | 19 / 20 | 19 / 20 |
| frontend editor | 14 / 15 | 13 / 15 | 15 / 21 | 15 / 15 |
| Today | 54 / 70 | 37 / 39 | 55 / 70 | 37 / 37 |
| settings | 3 / 4 | 2 / 3 | 3 / 3 | 2 / 3 |
| backup | 310 / 311 | 3 / 4 | 2 / 3 | 2 / 3 |
| return | 4 / 5 | 4 / 4 | 4 / 4 | 4 / 4 |
The last row measures returning from Settings. Today above it is a return across workspaces. The slowest repeated destinations were Planner, analytics and projects. Spring and Hibernate include two separate steps for task and editor. Increases of a few milliseconds on some warm screens remain visible. The first six-round baseline and candidate recorded every primary step before a second-tab harness error. A corrected context subsequently verified multiple tasks.

## Cold network and slow phone

The retained 48F/49P harness ran 312 observations on each side, zero failed journeys, seven desktop and five throttled phone passes. This comparison preceded the final date-formatter change. The workspace table above includes that change. Browser cache was cleared for signed-in cold. Desktop cold JS transfer fell from 516,891 to 153,518 bytes, total from 668,510 to 187,348. Loader and locator boundaries differ from the frame-based table.

| Journey | Desktop before → after | Slow phone before → after |
|---|---|---|
| Sign-in page | 56 / 62 → 56 / 61 | 2476 / 2482 → 1474 / 1480 |
| Sign-in to Today | 98 / 121 → 102 / 121 | 2317 / 2321 → 1310 / 1372 |
| Signed-in cold | 110 / 113 → 106 / 116 | 4500 / 4513 → 1993 / 1998 |
| Refresh | 108 / 110 → 106 / 110 | 970 / 982 → 1007 / 1018 |
| Return to Today | 90 / 95 → 87 / 94 | 210 / 296 → 210 / 216 |
| First command search | 811 / 819 → 41 / 62 | 1585 / 1596 → 1081 / 1095 |
| Theory Studio | 796 / 805 → 38 / 41 | 792 / 794 → 796 / 804 |

The original 48F desktop Today median was 31 ms. The current matched result still exceeds it. Throttled phone refresh, return and first search miss local desktop targets. Network round trips to validate authentication and fetch current evidence remain required. The phone cold result has little margin against two seconds. No general sub-100 ms guarantee is supported.

## API and database

Instrumented 48F growth fixture with 85 total notes. In a separate unloaded repeat, full home fell from 28 / 57 to 16 / 18 ms, Tutor 30 / 62 to 23 / 25, career 27 / 42 to 18 / 22 and Knowledge 14 / 21 to 11 / 14. Knowledge dropped from 16 to 13 database commands. Notes rose from 7 / 8 to 8 / 9 ms with compression but browser transfer fell from 626,395 to 8,424 bytes for repetitive synthetic text. Practice fell from 1,093,326 to 83,072 bytes on fresh open and about 7.7 kB on revisit. Real compression ratios vary.

The existing activity-by-problem index yielded DISTINCT_SCAN for the live sorted first-row aggregation. The legacy max-only diagnostic scans 12,000 rows. Problem sets, recent activity and discovery already used indexes. The 85-row all-notes scan took under a millisecond at driver resolution. No new indexes or connections were needed. The profiles retain both an overlapping-load run and an unloaded repeat. Summed Mongo command times include parallel operations. Resource Timing can include late completions from an earlier step or omit unfinished transfers.

## Editors, resources and checks

| Editor | Enabled before → after, first open ms | Additional probe wait | Missing socket, editable | During container work, editable |
|---|---:|---:|---:|---:|
| Java | 650 → 35 | 247 | 34 | 49 |
| SQL | 482 → 12 | 114 | 12 | 15 |
| Hibernate | 150 → 21 | 148 | 22 | 15 |
| Spring | 142 → 15 | 146 | 16 | 15 |
| Frontend | 43 → 15 | 32 | 15 | 26 |

The enabled comparison used pinned local images and a synthetic worker token. A temporary Docker context with an absent Unix socket exercised the unavailable path. Docker Desktop stayed running for Mongo. A literal Desktop stop and restart was not tested. The preview journey measured 1308 / 1322 / 1317 ms desktop, mobile and tablet respectively. Warm stylesheet rebuild was 204 ms and three live steps 635 ms. Fresh grading remains seconds long. Five reference submissions passed and five defective submissions returned wrong across the five engines. [Per-engine journals](verification/50/) record timings and fingerprints. No shared grading or isolation rules changed.

The 20-round built-launcher run sampled 320 MiB process-group RSS at idle, 328 at revision and 410 in the first editor. It settled around 560 MiB and reached 573 with a second tab. Sampled process CPU was 0.9%, 15.6% and 71.7% at the first three checkpoints. Docker samples showed Java up to 149 MiB and 98% of a core, PostgreSQL 61 MiB and the synthetic replica about 1 GiB. These are snapshots, not peak budgets. Six-round production RSS was 738 MiB before and 544 after. Browser task time at six rounds fell from 2468 to 2218 ms.

The benchmark originally retained DOM handles for settings and search. Boolean checks removed that measurement artifact. Twelve further rounds stabilized at 937 nodes and 15 MiB page heap. A separate 45-cycle study test finished with no pending API calls, no hidden polling, two recovered offline edits and no page errors. The second-tab sample covers process usage and first-tab heap only.

The full Asia/Kolkata run passed **925 tests with zero skips**. The prior UTC run passed 924 before the new readiness test was added. Typecheck, lint, production and theory builds, the protected-inventory and compressed-byte checks, two legacy launcher restarts, Chromium desktop/tablet/mobile navigation, WebKit desktop/mobile, adaptive recovery, eligibility, revision, backup and continuation journeys passed. Native zoom shortcuts did not change the viewport. Physical device and owner acceptance remain separate.

## Repeat the daily gate

With a disposable single-member replica bound to 127.0.0.1 and a built checkout, substitute the actual test port below.

```sh
DSA_TEST_MONGO_PORT=37185 STEADY=1 GATE=1 PASSES=6 node tests/performance-50.mjs /tmp/study-speed.json start:workspace
```

Use `start`, `dev:workspace` or `start:java` for other launchers. Omit STEADY for reload rounds. RUNTIME=local and RUNTIME=absent use temporary Docker contexts and installed images. The gate checks median interaction budgets and one catalog load per steady document. It writes timing and resource data only. In profiles.json, pre and reload cover first visits after reload, steady0 and final cover same-document revisits, fixed covers the corrected DOM benchmark, and before-full and after-full are the matched network runs. The isolated key holds the unloaded API repeat.
