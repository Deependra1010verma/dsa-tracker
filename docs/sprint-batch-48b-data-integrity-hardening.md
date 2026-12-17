# Batch 48B · Legacy progress recovery and synchronization

## Verdict

**48A-R01 is resolved for the local Batch 48B candidate.** In the unchanged Batch 48A production build, the original fault probe observed an automatic PATCH that returned 200 and changed persisted progress from `solved` to `revisit`. In the rebuilt candidate, sign-in and refresh sent zero progress writes, the same retired payload returned 428, and all five confirmed records stayed `solved`. The owner can still intentionally move between `solved` and `revisit`. Hosted release, owner acceptance and physical-device verification remain open. [Batch 48A audit](sprint-batch-48a-production-optimization-audit.md) · [Evidence](verification/batch-48b/results.json)

## Cause and changed paths

- At checkpoint `d237c7cf`, `src/utils/storageUtils.ts:56–104` read the origin-wide legacy map. `src/Workspace.tsx:504–545` compared the browser’s saved `updatedAt` with the server document timestamp. A larger browser timestamp applied a local overlay and sent a full progress PATCH. An equal or older timestamp deleted the local entry. A successful PATCH deleted the entry even if another tab had changed its contents.
- The confirmation handler at `src/Workspace.tsx:654–666` could overlay the same legacy state after a newer explicit mutation. The save and delete callbacks also deleted the legacy entry. The per-set export included unbound device progress and activity. Silent refresh now displays confirmed list results and rejects older responses by revision when both revisions are present. Its reconciliation path does not read or write old progress. Per-set export includes the device archive only after the claim and checks the same workspace scope on all of its server reads. [Workspace](../src/Workspace.tsx)
- At the checkpoint, `src/api/index.ts:1914–1922` accepted missing `expectedVersion`, `expectedUpdatedAt` and field comparisons. Mongoose optimistic concurrency checked the document loaded for the current request. It had no connection to the pre-version device snapshot. The normal PATCH now requires a valid numeric revision for bulk progress snapshots. The retired payload always sent both `nextRevisionAt` and `revisionCompletedAt`, including nulls. Existing scalar edits retain their contracts. Modern explicit status actions submit a revision and timestamp. On 409 the UI reads current state and lets the learner decide whether to act again. [Legacy snapshot validation](../src/api/legacyProgress.ts) · [Problem routes](../src/api/index.ts)

## Authority and recovery

| State | Behavior |
| --- | --- |
| Confirmed server state | Hydration, refresh and normal navigation use the server result. A client timestamp cannot authorize a write. |
| Legacy device snapshot | Settings requests explicit ownership of the original, unbound device data. The private workspace scope is checked by the authenticated server. Ownership and raw bytes are saved together under a browser lock. A different scope and demo mode cannot use the archive. |
| Explicit pending recovery | Select the exact occurrence, compare the saved values with the current server values, then approve the fields shown. A per-occurrence lock persists the exact revision and command before sending. Browser scope, occurrence ID and durable storage are required. |
| Confirmed or matching fields | The server acknowledges a committed mutation or observes the requested fields already matching. A matching retry writes no additional problem revision and can settle an outstanding activity intent. The raw device copy stays available. |
| Conflict or uncertain outcome | A divergent stale revision returns 409. The original snapshot and exact pending command remain available after refresh or sign-out. Retry sends the original command. A fresh comparison followed by explicit apply authorizes a changed base. |
| Missing fields or occurrence | A present sparse record can receive supplied progress fields. An absent occurrence returns 404. A title key, malformed value, historical `shaky` status or activity-only record remains recoverable in the raw archive. Use the existing authorized restore procedure if the occurrence itself needs to be recovered. |
| Explicit workspace restore | Existing v5 preview, destination validation and atomic apply are unchanged. Raw browser progress and activity stay in the standalone device download or the scoped per-set export. |

The recovery API accepts the exact occurrence, revision number, server-issued update instant and supported progress fields. Mongo checks the stored version and timestamp in the same majority-acknowledged update, including sparse records without revision metadata. Only affected progress and schedule fields change. Status transitions use the existing scheduler with its defaults when the archive omits schedule fields, and reuse the activity intent, and existing projection deduplicates the event. There is no migration table, per-retry receipt or index addition. A matching replay reflects the fields observed at the time of the read. A retry after intervening divergence still conflicts. Independent devices use the database precondition even if they share no browser storage. [API](../src/api/index.ts) · [Browser archive and lock](../src/utils/legacyRecovery.ts) · [Data contract](data-reliability.md)

Device archives depend on origin, workspace identity, writable browser storage and Web Locks. Browser clearance, eviction and profile access carry the existing local draft risks. Ownership depends on the learner’s confirmation because the old snapshot carries no identity. A site already running the old client can still run its old local cleanup code. Before upgrade, preserve any needed browser originals, shut old tabs and use a compatible browser profile. Current builds refuse unsafe writes on the API even when an old browser tab remains open.

## Adjacent reliability findings

- **Storage denial.** The baseline threw during obsolete token cleanup before the first auth request. Fixing cleanup alone let authentication start, then the signed-in shell threw while reading the older SRS preset key. Both entry paths now tolerate unavailable local and session storage. The production probe opened authenticated Home and Settings with one auth status request and no error boundary. Recovery still requires durable browser storage. [Storage cleanup](../src/utils/storageUtils.ts) · [Workspace startup](../src/Workspace.tsx)
- **Slow-network restoration.** Batch 48A observed one failure on the third initial slow-phone run and five successful repeats with diagnostics. The failed request identity was unavailable. The legacy sync branch sent an independent PATCH, while opening and restoring a problem has its own detail GET and retry path. The earlier evidence does not establish a shared cause. The candidate completed five more throttled runs with no failure. Retain the original failure and capture request type, status or abort reason, timing, route and request sequence on recurrence. No transport, cache or timeout tuning is included.

## Verification ledger

1. Started on `master`, HEAD and both local tracking refs at `d237c7cf417e841f310493c98677eef3cdf2416e`, with empty index and tracked diff. The latest four commits were `d237c7c`, `3565096`, `33b7aca` and `c9d5984`. The Batch 48A report and its verification directory were present as untracked work and retained.
2. Built the untouched checkpoint independently from a clean archive with an offline locked install. Ran the retained fault probe against a uniquely named single-member loopback replica. Reproduced the 200 and final persisted `revisit`, zero auth requests on localStorage denial, and the existing Theory refresh requests. See the original [fault probe](verification/batch-48a/legacy-probe.mjs) and [comparative results](verification/batch-48b/results.json).
3. Implemented the read-only hydration, scoped recovery and revision checks. Verified the original conditions on the new build with the production [browser probe](verification/batch-48b/recovery-browser.mjs). This includes five clock cases, replay rejection, missing ID, two tabs, 409 through reload, failed network before commit, lost response after commit, the original archive download, a late response after navigation, a different scope, sign-out and login, and local browser storage denial. The API regressions check persistence, five invalid or absent legacy revision variants, scope checks, both status directions, sparse records, an atomic competing save, activity deduplication, and sub-second date precision.
4. Ran final release checks on synthetic data. Original Atlas and protected BSON and v5 recovery artifacts were untouched. Hosted CI, external security validation and owner acceptance are pending. The disposable replica supervisor shut down cleanly. The local index remains empty and no commit, push or deployment was made. All 59 permanent IDs matched in order. The 578 non-document paths had SHA-256 digest `cd765982903c7a393923ffb638135c06c7b47e773ebedb2ee0a8598d59d4ad61` under the Batch 46 fingerprint method.

### Commands and results

| Command | Result |
| --- | --- |
| Baseline `B48_MONGO_PORT=<loopback-port> node docs/verification/batch-48a/legacy-probe.mjs` | Reproduced the 200 unsafe write and final `revisit`. |
| Candidate `B48_MONGO_PORT=<loopback-port> node docs/verification/batch-48b/recovery-browser.mjs` | 0 automatic progress writes, 428 retired wire shape, 409 stale recovery, 404 missing occurrence, successful explicit apply and replay. Seven anonymous reads returned 401 and no-store. Mobile recovery axe reported zero violations. |
| `DSA_TEST_MONGO_PORT=<loopback-port> npm test` | 797 passing, 0 failed, 0 skipped. All 793 baseline names retained, plus four focused tests. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `npm run theory:build` | Passed. Both TypeScript projects and the API compilation passed. |
| `npm run content:check` | 239 theory routes, 938 DSA occurrences, 23 mixed packs and 10 DSA challenge packs. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | Both builds passed the protected artifact scan and the rejection positive control. |
| `node tests/workflows.mjs`, `node tests/tutor-browser.mjs` | Passed study settings, draft and expiry workflows, Tutor recovery and cross-device progress. |
| `DSA_AXE_PATH=node_modules/axe-core/axe.min.js node tests/context-navigation-browser.mjs` | Final desktop, tablet and mobile run passed, including protected navigation. The first mobile run timed out waiting for Project Studio's `.ps` after the hash changed. A clean rerun passed all three widths. |
| `DSA_TEST_MONGO_PORT=<loopback-port> node tests/planner-recovery-browser.mjs` | Passed stale desktop rejection, planner recovery and mobile v5 download. |
| `DSA_TEST_MONGO_PORT=<loopback-port> LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` | Passed historical clone launch, durable login, protocol mismatch, backend failure and restart, scoped offline draft recovery and retained Set 4 history. |

## Performance

Ran the unmodified [Batch 48A benchmark](verification/batch-48a/benchmark.mjs) against both local production builds with Node 22.24.0, Vite 7.3.8, Chrome 159.0.8154.107 and MongoDB 8.2.6. Each desktop profile completed seven fresh contexts with 938 seeded occurrences and zero initial activity rows. The baseline used `--profiles=desktop`. The candidate used `--profiles=desktop,slow-phone`. Times are elapsed locator-ready milliseconds. With seven observations, nearest-rank p95 is the maximum.

| Desktop journey | Before median / p95 | After median / p95 | Median requests, before / after |
| --- | ---: | ---: | ---: |
| Cold sign-in page | 58.0 / 63.5 | 54.2 / 62.5 | 6 / 6 |
| Sign-in to Today | 101.3 / 115.0 | 101.9 / 116.2 | 9 / 9 |
| Signed-in refresh | 108.8 / 112.3 | 105.9 / 111.6 | 14 / 14 |
| Today to DSA | 91.3 / 96.8 | 94.5 / 107.6 | 3 / 3 |
| Problem detail | 49.4 / 61.9 | 60.4 / 64.4 | 2 / 2 |
| Restored problem after refresh | 108.6 / 113.8 | 108.5 / 112.4 | 16 / 16 |

Median signed-in JavaScript transfer increased by 7,679 bytes on the uncompressed loopback server. The Workspace chunk increased by 7.68 kB raw and 2.29 kB gzip. The entry chunk decreased by 1.30 kB raw and 0.30 kB gzip. The desktop sample shows a modest increase for problem detail and stable initialization and resume. These small local samples do not establish production latency or quantify concurrent workload effects. Full timing, counts and byte samples are retained in the [performance evidence](verification/batch-48b/performance.json).

The throttled phone used a 390 px viewport, 150 ms network latency, 200,000 bytes/s download, 96,000 bytes/s upload and 4× CPU slowdown. Five complete candidate journeys produced zero failure events. Restored problem median and p95 were 3,481.9 and 3,485.9 ms, compared with 3,477.9 and 3,484.8 ms in the five successful Batch 48A repeat runs.

## Compatibility and release hold

Advance the paired local build to protocol 29. The production API returns 428 for the retired unversioned progress shape even outside the workspace development protocol guard. A new recovery UI against an older API cannot complete the dedicated mutation. Verify the API safeguard before exposing a paired client in an authorized preview. Use the [Batch 46 production gates](sprint-batch-46-release-closure.md#production-gates-and-rollback) and [Batch 47 Tutor check](sprint-batch-47-contextual-workspaces.md). If rollback would remove the wire safeguard, first halt affected writes or retain the guarded API. Preserve browser copies and pending recovery commands during rollback. If an old build already overwrote data, compare recovery copies and use the isolated preview and restore workflow before any promotion.

For an owner rehearsal, open Settings in a private disposable workspace with a synthetic legacy entry, verify the server status, review the device copy and either leave it pending or explicitly apply it. Repeat with a second tab editing the same occurrence. Take the original-device download and v5 export separately. The standard demo deliberately cannot claim an unbound private archive.

## Files changed

- `src/Workspace.tsx`, `src/App.tsx`, `src/appTypes.ts`, `src/utils/storageUtils.ts` and `src/utils/legacyRecovery.ts` cover confirmed hydration, signed-in scope, export, storage and recovery.
- `src/components/LegacyRecovery.tsx`, `src/components/LearningHome.tsx` and `src/components/learning-home.css` expose the recovery review in Settings.
- `src/api/index.ts`, `src/api/auth.ts`, `src/api/legacyProgress.ts` and `src/api/workspaceProtocol.ts` cover validation, scope, atomic persistence and runtime compatibility.
- `tests/api.test.ts`, `tests/legacy-launcher.mjs` and `docs/verification/batch-48b/` retain focused and historical verification. The [data contract](data-reliability.md), [permanent matrix](careeros-original-requirements-matrix.md) and [roadmap](careeros-remaining-completion-roadmap.md) link the updated behavior.

## Batch 48C recommendation

Use Codex with high reasoning effort for the measured workspace fetch and refresh problem, then review the result against this recovery baseline. Bound the work to route-owned reads, duplicate request reduction and explicit freshness after mutations. Keep sensitive reads uncached and leave timed assessments, auth and recovery semantics intact. Reuse throttled diagnostics to attribute the unresolved fetch failure before changing retries. Batch 48C has not started.
