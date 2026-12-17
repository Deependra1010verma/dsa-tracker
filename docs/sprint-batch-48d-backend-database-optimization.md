# Batch 48D · Backend, database and DSA loading

## Executive summary

Batch 48D progressively loads the existing DSA workspace. Its first list response carries the exact applicable occurrence set in a compact format. The table, counts, search and filters can use it immediately while the activity panel and topic controls finish separate reads. The detail route still loads the complete problem on demand. Today keeps its own small calendar and receives no problem list during sign-in.

**Local implementation and verification are complete.** Throttled mobile moved from 2,430.4 to 853.1 ms for the table and from 2,634.2 to 915.6 ms for an actual problem row after opening its topic. The latter p95 is 937.5 ms. This meets the approximately one-second target on this fixture. The broader journey trades two extra reads for 59.7% less API transfer. Warm phone table rendering and some desktop filter actions were slightly slower.

## Checkpoint ledger

| Checkpoint | Evidence and disposition |
| --- | --- |
| Starting checkout | `master` at `d237c7cf417e841f310493c98677eef3cdf2416e`, local `origin/master` at the same revision. The preceding commits were `3565096`, `33b7aca` and `c9d5984`. The working tree already contained unstaged and untracked Batch 48A–48C changes. The baseline includes those changes. |
| Reproduce | The retained 48C rows harness reproduced a 2,430.4 ms phone table wait and 414,941 transferred API bytes. The table awaited the brief problem list, topics and the activity page together. All three owner-accepted curriculum sets and the sparse historical-set fixture use the same list path. |
| Prioritize | The Set 1 list was 406,134 serialized bytes. The activity read was 1,410,970 bytes at 12,000 events. Home and Career each requested the same journal twice. The retained tests and same-database comparison cover these dependencies. |
| Implement | Compact list and activity read models, independent request completion, request-scoped Career state, narrower challenge projection and two measured activity indexes. |
| Verify | Matched local loopback browser and API evidence, a synthetic growth fixture, retained recovery and browser journeys, content and artifact checks. See the results below. |
| Release | Keep the Batch 46 production gates open. The original intermittent restoration failure remains unclassified. |

## DSA architecture and API contracts

`GET /api/problems?brief=1&set=<set>&view=list` adds a version 1 envelope with a topic dictionary and occurrence rows referring to it by index. Each row retains its ID, key, search text from the prior brief, status, tags, confidence, bookmark, rating, schedule, revision token and practice summary. Hydration checks the envelope and topic indexes. The list uses stable occurrence IDs and a final server-side ID tie-breaker. Legacy clients still receive `{ problems }` without the view. The new client also accepts that older response when a previous API ignores the view.

| Resource | Loading and ownership |
| --- | --- |
| Today | Home, preferences and study calendar. Expanding practice explicitly requests its existing list dependency. |
| DSA table | One compact applicable-set response. No work is needed on Today to populate it. |
| Topics | Reads alongside the table and renders the existing contextual scope, counts and historical-set control. |
| Study and revision queue | Reads a scoped activity window separately. The table remains usable while activity is pending. |
| Heatmap and analytics | Request their existing latest-5,000 history page when selected. A notice identifies that limit when more records exist. |
| Detail and resume | Exact-ID detail request with the existing route and journal semantics. The prior and next controls become available when the applicable list completes. |

The existing local row limit still reveals more rows from the same exact set. Search, ordering, filters, topic group counts and bookmarks operate over that set including positions outside the visible rows. There is no server-side DSA page or search cursor to invalidate, and typing creates no API requests. The brief still omits the long detail fields it omitted in Batch 48C. The unchanged full endpoint supports authorized raw export. A set switch clears prior scoped rows, and older responses are aborted or discarded by generation and set identity. Confirmed newer versions win during refresh. The same signed-in workspace retains the current list and activity for up to 30 seconds. Sign-out clears its ownership. There is no intent prefetch or cache in persistent browser storage.

A compact projection delivered the complete sortable dataset within the constrained test path, so server pagination would add a search contract, extra round trips and concurrency semantics to every filter. A separate versioned static catalog would have to reconcile custom problems, repeated occurrences, sparse Set 4 records and mutable titles or tags. A compression-only change would have retained repeated topic data and the activity wait. The selected design combines a compact complete list, separate detail, independent reads and negotiated gzip. It leaves the existing table and controls in place.

## Activity, evidence and request-level work

`view=study` reads a 15-day time window. This covers both calendar weeks used in Study Plan and the shorter recommendation and revision windows. When a current streak can cross the cut-off, the server groups earlier active dates and sends the contiguous date range. The client can extend it using newly confirmed activity. Archive rows remain available in the history view and complete export. The history view uses a stable descending `(occurredAt, _id)` cursor with bounded page parameters and one look-ahead record. Equal timestamps cannot cause duplicate traversal. Live additions ahead of a cursor appear on a fresh first page. The existing database-snapshot backup remains the point-in-time export.

Both activity views deduplicate repeated problem and topic records in transit. The original activity cursor and authorized raw export retain their full fields. The 12,000-row test follows the whole cursor chain and includes an unavailable parent and equal timestamps. The browser backup limits remain in effect. A 36,000-event browser backup produces the same HTTP 413 response as before.

The evidence summary and pattern member response negotiate gzip with authenticated `private, no-store` responses. The DSA evidence loader reads only the challenge event fields needed for existing evidence outputs. Full written explanations and operation IDs remain available through their existing detail and recovery paths. The existing recommendation, assessment and learning algorithms use the same evidence. The same-database comparison covers Home, Career, the plan, Tutor, Knowledge Map, summary, pattern membership, calendar and DSA list on 12,001 events with one confirmed solve.

Home, Career and Planner use one journal fetch and replay per request. Home also scans the session history once for the latest session and uses a session ID lookup for blocks. The weekly evidence query uses the indexed date range and projects only the fields needed by the existing kind and occurrence filter. Evidence queries use bounded 1,000-row Mongo batches without limiting the result. The latest dated event per occurrence remains available to planning and Knowledge Map. No cross-request cache was introduced for recommendations or journals.

| Fixture / route | Serialized bytes | Encoded body bytes | Median ms / p95 ms |
| --- | ---: | ---: | ---: |
| 0 events / Study window | 61 → 66 | 61 → 66 | 1.2 → 1.3 / 1.6 → 2.4 |
| 0 events / History page | 61 → 66 | 61 → 66 | 1.1 → 1.2 / 1.2 → 1.9 |
| 2,000 events / Study window | 564,253 → 69,002 | 564,253 → 15,039 | 15 → 8.9 / 17.6 → 10.9 |
| 2,000 events / History page | 564,253 → 207,463 | 564,253 → 34,545 | 14.7 → 17.1 / 18.9 → 18.6 |
| 12,000 events / Study window | 1,410,970 → 69,002 | 1,410,970 → 15,041 | 34.8 → 15 / 41.1 → 15.9 |
| 12,000 events / History page | 1,410,970 → 421,648 | 1,410,970 → 60,996 | 35.6 → 34.8 / 39.3 → 36.7 |
| 36,000 events / Study window | 1,410,970 → 69,002 | 1,410,970 → 15,040 | 43.6 → 30.4 / 48.4 → 31.7 |
| 36,000 events / History page | 1,410,970 → 421,648 | 1,410,970 → 60,996 | 43.9 → 36.8 / 47.5 → 44.1 |
| Set 1 list | 406,134 → 355,131 | 406,134 → 59,878 | 10.7 → 14.5 / 11.2 → 16.9 |
| DSA summary | 10,729 → 10,729 | 10,729 → 2,467 | 9 → 10.2 / 10.4 → 11.5 |
| Binary Search pattern | 52,454 → 52,454 | 52,454 → 8,438 | 5.8 → 7.2 / 6.6 → 8 |

Each row has 11 sequential samples per build. Every interactive sample returned 200. See the raw timing, encoding and command profiles. [Before](verification/batch-48d/api-before.json) · [After](verification/batch-48d/api-after.json)

| Fixture / route | DB commands | Sum of DB command durations, median ms | HTTP median ms / p95 ms |
| --- | ---: | ---: | ---: |
| Seeded / Home | 13 → 11 | 7 → 6 | 9.4 → 10.8 / 27.3 → 28.6 |
| Seeded / Career | 13 → 11 | 8 → 7 | 12.4 → 14.3 / 14.1 → 16 |
| 12,000 events / Home | 15 → 11 | 12 → 8 | 14.8 → 16.4 / 15.9 → 16.8 |
| 12,000 events / Career | 15 → 11 | 11 → 7 | 17.4 → 19.2 / 22.6 → 20 |
| 36,000 events / Home | 15 → 11 | 12 → 9 | 14.8 → 15.1 / 15.9 → 15.5 |
| 36,000 events / Career | 15 → 11 | 13 → 8 | 17.1 → 17.8 / 20.9 → 26 |

Command duration sums include overlapping operations and driver scheduling. They are distinct from elapsed request time and Mongo explain execution time. Home and Career sent fewer commands and the summed Mongo durations fell. Elapsed HTTP medians moved up slightly in the final measured pass. The data supports reduced database work and does not establish a route latency improvement. The final server retains complete latest-activity evidence. Cursor batch sizes are capped per Mongo response and do not cap the query result.

The final schema’s actual 5,000-row explain examined 5,000 records in 5 ms, compared with 36,000 in 22 ms at baseline. The recent window still examined 361 records. The latest-activity lookup used a covered distinct scan, returning 542 dates from 542 index entries and reading zero documents. [Trial and alternate shapes](verification/batch-48d/index-trial.json)

## Database plans and index decision

The retained `occurredAt` range examined and returned 361 documents against 36,000 events. The previous history-page plan scanned 36,000 matching records and sorted them in memory to return 5,001 rows including the look-ahead. The disposable index trial on `{ occurredAt: -1, _id: -1 }` examined 5,001 keys and records and removed the blocking sort. The measured explain time was 17 ms for the prior topic-index hint and 1 ms with the ordered hint. The optimizer still chose the topic index for a single-topic 101-row request. Forcing the new index there examined 5,964 rows versus 603. The trial used 950,272 bytes at 36,000 records and adds one maintained index entry per activity.

The latest-activity query also replaces an all-history maximum aggregation with an equivalent descending date sort and first record per occurrence. At 36,000 events the disposable plan used a covered distinct scan over 542 keys and examined zero documents. The additional index used 466,944 bytes in the trial.

The final schema declares the ordered index in place of the standalone date declaration and adds the per-problem date index. Each adds one maintained index entry per activity. Existing databases can retain the old date index. The application never drops it. An approved preview should observe index build time, space, write impact, broad and narrow topic plans and cache warmup before considering separately authorized removal of any redundant legacy index. The prior API can read the database with the added index. Rollback of the paired build is independent of index cleanup. Complete the builds in the authorized preview before measuring first requests and retain the previous paired release for rollback.

The older-day grouping still reads prior dates when a continuous streak reaches the interactive window edge. The response carries only the contiguous date range. There is no extra history write model. The main list does not wait for the activity read.

## Matched browser measurements

| Journey | Desktop, ms | Tablet, ms | Throttled mobile, ms |
| --- | ---: | ---: | ---: |
| First table including topic groups | 116.7 → 109.1 / 119.2 → 113.9 | 112.6 → 108.5 / 115.1 → 111.3 | 2,430.4 → 853.1 / 2,439.3 → 872.1 |
| First actual problem row, including topic open | 159.4 → 158.8 / 177.3 → 167.5 | 143.9 → 155.7 / 147.9 → 167.2 | 2,634.2 → 915.6 / 2,922.2 → 937.5 |
| Search to verified result | 14.9 → 22.8 / 17.9 → 25.2 | 13.6 → 24.8 / 16.4 → 25.2 | 57.5 → 54.5 / 71.1 → 55.7 |
| Filter out and restore verified result | 14.6 → 30.4 / 17.7 → 33 | 15 → 31.9 / 15.5 → 32.5 | 60.2 → 50.8 / 75.2 → 56.6 |
| Sort controls and render | 58.5 → 87.6 / 77.1 → 103.2 | 53.4 → 78.1 / 70.6 → 82.9 | 203.5 → 180.3 / 207.1 → 204.9 |
| Topic switch and render | 84.3 → 107.3 / 101.2 → 110.1 | 145.5 → 156.2 / 157.8 → 160.3 | 308.3 → 275.4 / 373.6 → 296.8 |
| Short warm table return | 81.5 → 56.5 / 87.5 → 62.9 | 81.5 → 56.5 / 84.4 → 59.9 | 108.4 → 133.7 / 117.8 → 136.9 |
| First problem detail | 59 → 57 / 64.1 → 69.5 | 51.7 → 46.9 / 60.6 → 57.5 | 274 → 271.2 / 286.9 → 274.4 |
| Direct problem refresh | 64.4 → 49.2 / 115.1 → 107.8 | 63.6 → 64 / 64.4 → 102.7 | 1,473.3 → 1,483.8 / 1,477.7 → 1,498.4 |
| Sign-in to Today | 103.8 → 98.4 / 118.3 → 107.3 | 91 → 91.7 / 105 → 99.7 | 2,311.3 → 2,326.3 / 2,319.1 → 2,369.2 |
| Cold signed-in startup | 111 → 102.6 / 113.2 → 112.7 | 93.3 → 41.1 / 112.2 → 106 | 3,983.5 → 3,996 / 3,991.9 → 4,068.5 |
| Warm signed-in refresh | 104.6 → 95.7 / 108.7 → 106.4 | 57.1 → 39.9 / 108.2 → 97.9 | 978.3 → 996.6 / 981.1 → 3,001 |

Cells show before → after median / before → after p95. Each build completed seven desktop, five tablet and five throttled phone journeys per probe. There were zero failed final browser journeys. [Per-journey distributions](verification/batch-48d/summary.json)

The first DSA entry falls from 414,941 to 68,699 API transfer bytes with five requests in both builds. The compact set is available when the table appears. The controls probe measures actual search and filter actions from that point, including the DOM result. Today sign-in transfers 2,053 API bytes in four requests. Signed-in cold and warm paths use 2,110 bytes in four requests each. Visible idle Theory makes one preferences request in 31 simulated seconds. The hidden Theory interval makes zero. Short warm DSA returns remain zero API requests.

Across the 26 measured multi-workspace windows per journey, median API transfer is 1,159,514 → 467,742 bytes (−59.7%). Total resource transfer is 3,512,188 → 2,825,987 bytes. API requests increase from 51 to 53 because the activity history is fetched on first analytics use and the study window refreshes when returning to the list after analytics. The sum of measured windows is 7,888.2 → 8,165.8 ms desktop, 8,214.5 → 8,019.8 ms tablet and 26,638.0 → 27,036.8 ms phone. The five-sample phone warm-refresh p95 includes one 3,001 ms sample. [Multi-workspace distributions](verification/batch-48d/multi-workspace.json)

The full browser journey ran before the final database-only changes to cursor batching and evidence query planning. The list, browser assets, authorization, route lifecycle and wire payloads are identical. Review server timing deltas using the final isolated API pass.

The retained Chrome profile uses 390 × 844, 150 ms latency, 200,000 bytes/s download, 96,000 bytes/s upload and 4× CPU throttling. Desktop is 1366 × 900 and tablet 820 × 1024. In the default collapsed view a topic heading renders before an individual problem row. The focused probe opens the first topic to measure an actual row. It also applies search, filters, sort and topic controls to the complete set. Browser transfer measurements include response headers. The API tables distinguish serialized bytes from encoded body bytes. Separate capture windows avoid summing overlapping probes. Laptop load, locator polling and Chrome scheduling can move short timing comparisons. These results describe disposable loopback fixtures and emulation.

The web bundle contains 69 JavaScript files totaling 2,506,484 → 2,509,213 raw bytes and 846,830 → 847,820 bytes with per-file gzip level 6. The 26 CSS files total 224,163 raw bytes and 56,035 gzip bytes in both builds.

The retained 13-cycle exercise ended at 8,576,520 → 8,698,172 post-GC heap bytes (+121,652), with 634 nodes and 241 listeners in both runs. The 30-cycle probe starts from a different focused route and ended at 8,037,924 → 8,106,112 bytes (+68,188). It held at 829 nodes and 261 listeners. Both 30-cycle runs accumulated about 0.92 MB inside the pass. This probe does not establish a leak or indefinite stability. The current client retains one scoped set and one scoped activity projection. [13-cycle samples](verification/batch-48d/candidate.json) · [30-cycle samples](verification/batch-48d/controls-after.json)

## Verification and protections

| Command or fixture | Result |
| --- | --- |
| `DSA_TEST_MONGO_PORT=<disposable port> npm test` | 805 passed, zero failed, skipped or cancelled. All 802 previous test names match with multiplicity. Three tests cover lossless compact list expansion, a 12,000-row activity window and cursor chain, and civil-day streaks. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `npm run theory:build` | Strict lint, both TypeScript projects, API compile and both production builds passed. |
| `npm run content:check` | 239 objectives, 938 placements, 23 mixed packs and ten challenges. The ordered 59 requirement IDs match the baseline. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | Both protected-artifact scans and the forbidden import positive control passed. |
| `node tests/workspace-loading-browser.mjs`, `node tests/context-navigation-browser.mjs`, `node tests/workflows.mjs` | Passed first list interruption and retry, search and filter while activity is pending, row-limit expansion, late read across sign-out, direct routes, return history, idle, visible and hidden reads, and desktop, tablet and mobile navigation. |
| `node tests/tutor-browser.mjs`, `node tests/planner-recovery-browser.mjs`, `node tests/product-browser.mjs`, `node tests/dsa-evidence-browser.mjs` | Passed Tutor resume and preference flow, planner backup, cross-workspace study, assessment and Theory flows, pattern selection, practice and evidence recovery. |
| `node tests/problems-browser.mjs` | Desktop, tablet and mobile passed. Closed and restarted Chrome while an offline note was pending and confirmed the recovered note on the same occurrence. |
| `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/legacy-launcher.mjs` | Set 4, older process and protocol mismatch, draft survival during API interruption, restart and production-build recovery passed. |
| `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/defense-browser.mjs 390` | Mobile assessment draft, lost response, identical retry and persisted recovery passed. The Investigation Lab view is also in the matched browser benchmark. |
| `B48_MONGO_PORT=<disposable port> node docs/verification/batch-48b/recovery-browser.mjs` | Full retained safety results, including scoped mobile accessibility and disabled-storage checks. |
| `B48_MONGO_PORT=<disposable port> node docs/verification/batch-48d/parity.mjs <48C checkout> <output>` | Nine paired response comparisons passed. Only volatile `serverNow` was excluded, and DSA rows were compared after expansion by occurrence ID. |

Inputs were synthetic. Node 22, Chrome and the retained loopback replica were used with UTC, the installed Axe fixture where supported, and temporary screenshot paths. Recovery checks clear inherited database bindings. The first browser invocation used a preloader that stripped the dedicated synthetic child credentials. A rerun used the harness’s original entry point. Problems then hit an ambiguous Practice selector shared with the rail. The scoped selector passed on all three widths. The focused benchmark’s first generated script had a line-escape error. Its next draft switched topics before asserting the restored problem. That superseded run was stopped. The corrected probe completed all 17 matched samples per build. [Verification results](verification/batch-48d/results.json) · [Same-record parity](verification/batch-48d/parity.json)

The Batch 48B safeguards remain active. No automatic legacy progress write occurred. Retired snapshots returned 428, stale commands and exact retries after conflict returned 409, and absent occurrences returned 404. Explicit revisit, interrupted replay, wrong-scope isolation, draft preservation and blocked browser storage passed. The build gate still uses workspace protocol 30 because the wire changes add optional projections with old-response fallback. The historical Set 4 route and invalid protocol behavior passed their retained checks.

The original intermittent “Failed to fetch” condition remains unexplained. Controlled failure, reconnect, retry, navigation during detail fetch and sign-out with a pending read exercise recovery paths. The browser suite uses a single configured owner account, with separate login sessions during the sign-out test. Physical devices, hosted routing and live Atlas behavior still require independent acceptance.

## Files and release handoff

Application changes are in `src/Workspace.tsx`, `src/api/index.ts`, `src/api/models.ts`, `src/api/career/routes.ts`, `src/api/activityView.ts`, `src/api/problemList.ts` and `src/api/privateJson.ts`. The targeted tests are in `tests/api.test.ts` and `tests/workspace-loading-browser.mjs`. The workflow and Problems fixtures target the current optional list view and the Practice control within its own workspace. Performance, parity and verification artifacts are in [verification/batch-48d](verification/batch-48d/).

Use `npm run dev:demo` for local owner review, or an explicitly configured disposable private fixture for legacy and account checks. Review the DSA table, a result outside the first visible rows, Revision analytics, Home and direct problem refresh. Approve hosted gates separately. Follow the [Batch 46 production gates and rollback](sprint-batch-46-release-closure.md#production-gates-and-rollback). Roll back to a matched API and web build that retains the 48B conditional-write safeguards. Keep pending drafts and recovery artifacts available. The disposable replica shut down cleanly. Original Atlas data and protected recovery artifacts were preserved. No commits, pushes or deployments were performed.

**The local client measurements support moving directly to Batch 48F when authorized.** The residual heap difference is modest and the two navigation profiles show similar within-run growth. Use Codex with high reasoning effort for Batch 48F release verification if authorized. Prioritize the known network-restoration uncertainty, physical-device behavior and hosted database performance. Reopen optimization only when repeatable evidence shows a release-relevant bottleneck. Neither batch was started.
