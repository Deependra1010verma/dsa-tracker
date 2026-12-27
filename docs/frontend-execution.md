# Frontend execution · 49L.3.2

From Learn → Frontend → Practice, open a browser lab. Predict a failure, edit the files, preview, test interactions and then submit. Use **Unlock guided repair** to load a faulty example. Help is recorded. Timed Interview Lab scenarios lock help for optimistic updates, keyboard focus, regression testing and list performance. Open Project Studio → Receipts → Rehearse release and recovery → Connect the React client for connected work.

## Local setup

Use the [private local launcher](java-execution.md#start-a-private-local-session) with Node 24, loopback MongoDB, a stable private receipt key and Docker Desktop already running. Keep the existing owner, database and key. For connected assignments also configure the [Spring and PostgreSQL images](spring-execution.md#local-setup).

```sh
npm ci
npm run build
docker build -t careeros-browser:2 scripts/browser-worker
docker image inspect --format '{{.Id}}' careeros-browser:2
```

After verifying the image, set `CAREER_BROWSER_IMAGE` to the printed `sha256:…` ID in `$HOME/.careeros-java-local` and run `npm run start:java`. The version 2 worker adds the session protocol and prebuilt fixtures. Repin after rebuilding, keeping the same receipt key. Avoid duplicate keys. Missing execution dependencies leave the editor and saved work available. Execution never falls back to a host compiler.

## What counts

The [matrix](frontend-execution-coverage.json) maps the 14 original `ui-…@1/write` and `/debug` pairs to 14 shared contracts. The original reference examples and authored question IDs remain intact. All 125 earlier questions remain. Three timed application scenarios bring this to 128 questions in 66 families. There are 52 executable assignments over 24 objectives. A linked exercise may check just one part of an objective. New assignments share the topic or practice entry. The [curriculum inventory](frontend-coverage.json) separates lesson material from execution.

| Original contract suffixes | What a learner demonstrates |
|---|---|
| forms, responsive, focus | Amount validation, responsive grid, modal focus and keyboard return |
| closures, promises, unions | Combobox navigation, debounced out-of-order search, partial failure and retry |
| architecture, keys, state | Filtering and sorting a table, nested comments, cart transitions |
| effects, races, storage | Repeated deliveries, optimistic rollback, a recoverable multi-step form |
| http-cache, performance | Paged infinite scroll with retry, stable summary DOM on unrelated edits |

The other 24 in the original batch cover 11 targeted repairs, five UI builds (tasks, tabs, explorer, countdown/progress, theme), four changed or delayed variants for forms and quantities, and four connected assignments.

49L.3.2 adds 14 assignments. Two test the learner’s ability to catch defects, one profiles a large list, two use exported Next.js pages, one handles overlapping requests and eight form new transfer and delayed pairs.

Implementation, assistance, changed scope and retention use the existing signed submission history. A build checks the bundle and TypeScript diagnostics. Preview only displays a frame. Public interactions and protected behavior use fresh browsers or contexts and do not require a matching source string. Submission uses transpilation and observable behavior, so run Compile separately to check static types. Visual quality, architecture and explanations need human review. A reference or hint affects independence. Keep the changed assignment independent to unlock the seven-day follow-up.

| First | Changed | Delayed |
|---|---|---|
| Amount validation | Merchant cap | Ticket capacity |
| Cart quantities | Bundle discount | Parts counter |
| Inventory reservation | Minimum safety stock | Returns with a stock ceiling |
| Modal focus | Keyboard shipping choice | Action menu and focus return |
| Queued state | Undo only pending batches | Coalesce and flush notifications |
| Unknown response | Narrow a tagged result | Reject unsafe totals |
| Session and receipts | Lost acknowledgement | Abort and reconcile a committed operation |

## From browser to database

1. Implement typed session and receipt reads in `ui-ledger`. Handle paging, invalid amounts, create and edit, then clear private rows on expiry. The synthetic servlet session stays in the gateway. The desktop journey observed 204, pages 0 and 1, 422, 201, a 200 edit and a 401 after logout. The independent database check found R1 at revision 1 under team-a.
2. Filter inventory and reserve units in `ui-receipts`. The phone journey encountered a forced stale revision (409), refreshed, committed (201) and retried with the same key (200). PostgreSQL held 28 units at revision 2 and one receipt.
3. Implement the buffer in `ui-reserve` and handle 422 separately from stale updates. Later reverse the operation in `ui-return`. Explain to a customer how the system resolves a lost acknowledgement without duplicating a reservation.

4. For the acknowledgement change, reserve two units, lose the reply after HTTP 201, restore the optimistic display and retry with R1. HTTP 200 replay left 28 units at revision 1 with one receipt. For delayed recovery, abort the in-flight fetch and check that the late acknowledgement leaves the outcome unknown. Reconciliation read the committed quantity without a second POST. The controller observes Chromium’s aborted request independently of the UI.
5. In Slow receipt page, load First and Second quickly. Delay delivery of the first HTTP response. Keep the newer receipt while retrying a failed summary separately. Compare the request log, selected ID and PostgreSQL count.

Only the seven connected assignments start isolated Spring Boot and PostgreSQL for preview or behavior checks. The browser supplies method and path through a bounded bridge. The gateway allows specific session, receipt and stock operations, owns the synthetic identity and verifies committed state independently. The service is supplied by the exercise. Learners edit the client. Each run resets all three environments.

## Live preview

Start Preview once. The app sends saved changes after a 250 ms debounce. CSS changes swap the stylesheet in place. Source edits rebundle and reload the page, so component state resets. Select a viewport or use Update frame to inspect a timer. Send clicks, scroll, text and keyboard commands including reverse Tab. Expand Text preview and controls to inspect the accessibility tree. A frame is a snapshot, so later asynchronous changes need another update.

An authenticated exercise holds one short-lived container lease. Each action sends a delta scoped to that workspace, exercise and random session. New previews, release, cancellation and queued work reclaim the lease. The worker stops after 12 seconds idle, 72 frames or 24 seconds total, whichever comes first. Restart always uses fresh data. A stale or expired session cannot replay a write automatically. Submissions use separate workers and contexts. Normal reading and editing need no open browser worker.

## Testing and profiling

- Open Testing frontend behavior → Practice. In `Checks.json` write up to 20 Playwright steps using the vocabulary in the brief. Compile validates the plan. Run my tests compares a healthy fixture with one defective version. Submit evaluates four faults. The form covers a limit prop, numeric validation, Enter and accessible announcements. The feed covers loading, a rejected request, retry, reconnection and duplicate listeners. The controller interprets bounded JSON outside the page and supplies the React fixture independently. This verifies test design within the supported vocabulary. Arbitrary test-runner plugins and Node test scripts are excluded.
- In Performance, compare four Note edits plus Refresh with the same 600 rows. The supplied list records function calls and element creation through browser performance marks. A measured pair went from six renders to two and 1.30 to 0.40 ms creating elements. The browser action sequence took 93.9 and 86.5 ms. Changing the pricing context added one necessary render and kept the draft. Another pair took 271.6 and 315.6 ms. The effect on elapsed time varies. Grading checks row count, revision and updated data alongside instrumentation. These measurements are local diagnostics, not a production performance guarantee or tamper-resistant telemetry.
- The Next.js 16.5.3 build runs once in a separate image stage. A shared layout and `generateStaticParams` produce product HTML. The worker serves allowlisted exported pages without framework scripts. The learner’s React island consumes the SKU and handles navigation, pending, failure, retry and stale price refresh. This exercises a real static export. Request-time server components, streaming, framework hydration, server actions, ISR and server tag invalidation remain conceptual. Client-side refresh gives no server-cache evidence.

## Execution boundary

The image pins Node 22, Chromium headless shell, React 19.2.7, esbuild 0.28.1, TypeScript 5.9.3 and Playwright Core 1.65.2. Build dependencies are installed from the worker lockfile. Keep a verified local image since old Debian package revisions can leave the index. Jobs install nothing. A browser job consumes both local scheduling slots. Each disposable worker runs as UID 65532 with no network, ports, host mounts, application credentials or added capabilities. It has a read-only root, 96 MiB scratch, 1 CPU, 640 MiB memory, 128 processes and a 24 s worker timeout with a 27 s host cutoff per invocation.

The page runs at https://exercise.invalid in a fresh top-level context under a restrictive response CSP with sandbox directives and service workers blocked. HTML, CSS and the bundle are served by interception. The trusted Playwright controller runs outside the page inside the worker. CareerOS receives JPEG frames, bounded diagnostics and request summaries. No learner script runs in the application origin. Docker supplies the isolation boundary. Chromium's inner sandbox is disabled by the automation launcher. A local owner with checkout or Docker access can inspect graders. Public hostile multi-tenant execution remains out of scope.

## Reproduction and observations

Use disposable loopback MongoDB and synthetic credentials. With the local image variables exported, run `FRONT_TEST=1 node tests/hibernate-browser.mjs` to submit faulty or incomplete work and an accepted implementation for every assignment. Add `H_UI=1` for the workspace journey (set `DSA_AXE_PATH` to axe.min.js), also set `CONNECTED_CLIENT=1` for the project journey, or use `H_RECOVERY=1` separately for restoration. The harness signs aged synthetic records to test eligibility. This does not measure real retention. Regenerate the inventory with `node --import tsx scripts/frontend-coverage.ts`.

| Local observation | Elapsed or usage |
|---|---|
| First opened editor, desktop / phone | 1.32 / 0.82 s. No editor chunk or code API request before opening in Project Studio |
| First preview, desktop / tablet / phone | 2.34 / 1.82 / 1.83 s with images installed |
| CSS edit rebuild / three warm interaction replays | 2.33 s / 5.97 s total |
| Connected preview including service initialization, desktop / phone | 4.35 / 3.86 s |
| Standalone protected submission, 34 contracts | 1.29 s median in the final sweep |
| Connected protected submit, receipts / stock | 9.19 / 7.38 s in the project journey |
| Local browser image / leftover exercise containers | 1.22 GB reported image size / 0 matching worker names after all runs |
| Worker memory samples | 151–203 MiB observed, not a peak guarantee |

The 1366, 820 and 390 px journeys covered file selection on reload, history restoration, offline conflicts, stale submissions, syntax and runtime locations, and cancellation followed by retry. The tablet workspace passed the automated axe scan. With the browser image setting removed, saving still worked and preview returned 503. Restoring the setting allowed a separate two-module implementation to compile and pass while preserving its assistance flag. A restored backup in a different workspace recovered source without transferring signed credit.

The table above records the 49L.3 baseline. The 49L.3.2 measurements below use installed images. Prior evidence and screenshots remain available.

## Refinement verification

The final fixed image passed 52 authenticated assignments including the original 38. Every faulty or incomplete starter failed. The 14 new assignments also passed alternate solutions or test plans. Examples include memoizing the list, custom radio behavior, cancelling an older receipt read and reordered request parameters. All seven chains rejected early access and accepted eligible signed submissions after synthetic aging. The 355 existing backend assignments ran against the isolated baseline build copy alongside frontend work.

| Measurement | 49L.3.2 observation |
|---|---|
| First preview on desktop / tablet / phone | 2.43 / 2.33 / 2.32 s during concurrent verification |
| Three warm UI actions | 638 ms total, down from 5.97 s. Direct authenticated Tab, text and Enter calls took 84, 87 and 98 ms |
| Two CSS swaps / two code refreshes | 108 and 90 ms / 190 and 259 ms at the API, excluding autosave and debounce |
| Editor opening on desktop / phone | 814 / 818 ms. No lab chunk or code API read on the initial Project Studio route |
| Connected cold preview on desktop / phone | 4.85 / 4.34 s. Reached 12.21 / 8.36 s during competing suites. Initial service startup remains expensive |
| Connected warm Tab and Enter | 394 ms total including browser input and frame transfer |
| Protected submission | 1.57 s median across 45 standalone tasks. Connected receipt and stock runs took 9.73 and 8.83 s |
| Resources | 248.5 MiB resident worker sample, 640 MiB limit, 1.22 GB image. Idle session reclaimed after 12 s. No matching exercise containers remained after verification |

With the same disposable setup, combine `H_UI=1` with one of `FRONT_ACCESS=1`, `BROWSER_LIFECYCLE=1` or `FRONT_VARIANTS=1`. The first exercises the direct Practice link, keyboard focus restoration, long files, reduced motion, touch input and accessible output. The second verifies CSS state preservation, lease isolation, preemption, idle expiry and restart. The third submits alternatives. `node tests/frontend-renderer-fault.mjs` uses the pinned image to induce a renderer crash in a separate offline container. No grade or frame was returned from the crash. A replacement rendered cleanly. Keep the pinned image available for the entire run.

The 1366, 820 and 390 px layouts passed the workspace checks. The dark editor gutter contrast was corrected and rescanned. Native Chrome zoom shortcuts left the device pixel ratio unchanged, so the 683 × 480 check is reflow evidence only.

[Desktop editor](images/batch-49l32/desktop-editor.png) · [Desktop tests](images/batch-49l32/desktop-tests.png) · [Tablet](images/batch-49l32/tablet-preview.png) · [Mobile text preview](images/batch-49l32/mobile-tree.png) · [Connected inventory](images/batch-49l32/mobile-service.png)

## Remaining acceptance

Verify native browser zoom, assistive technology and a second browser engine manually. Keep the outstanding Next.js server topics, broader individual transfer and elapsed retention evidence, remote isolation and [backend production requirements](backend-closure.md#remaining-requirements) open. The synthetic incidents are available to 49M.1 for customer clarification, recovery and handoff practice.

## Stable sort grading edition 2

The table-architecture assignment grades the full row order after sorting in both directions, including equal values. The disposable worker accepted the reference and a different stable implementation and rejected reversed ties. Keep the existing pinned-build workflow and rebuild the browser worker image before grading this edition. The capability label `careeros.stable-sort=1` identifies the newer grader. Other assignments still support their existing worker images.

The frontend review ran reference submissions for 45 standalone and seven connected browser contracts. The latter used disposable Spring and PostgreSQL. The two separate support-desk assessments retain the runtime evidence recorded in the FDE closure. Next.js hosted behavior and release accessibility on a second browser remain open.
