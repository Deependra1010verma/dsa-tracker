# Independent engineering and product audit

6 December 2026 · Isolated local verification

This pass used the original brief, repository instructions, working Git diff, earlier reports and screenshots, and fresh checks of the current source and browser. Scores below use the application immediately before this pass as the comparison baseline. The release is a candidate for an approved Vercel Preview. Production promotion awaits hosted smoke testing and backup verification.

## Original brief completion matrix

**IMPLEMENTED** means the behavior exists and has direct evidence. **PARTIALLY IMPLEMENTED** reflects incomplete scope or verification. **MISSING** describes an absent capability. **FAILED** identifies a reproduced problem that remains open. **NOT APPLICABLE** covers functionality outside this private product's hosting model. Section numbers refer to the original master prompt.

| Brief | Requirement | Status | Implementation and verification |
| --- | --- | --- | --- |
| 1 | Inspect frontend, API, authentication, models, storage, deployment and workflows | IMPLEMENTED | Traced startup, request validation and UI state into Mongoose. Independent tests reproduced calendar, session and revision issues. |
| 1 | Identify dead code, inefficiencies and learner tradeoffs | PARTIALLY IMPLEMENTED | Measured brief list and search and found repeated topic metadata. The large workspace module and some fallback routines remain. |
| 2 | Hierarchy, typography, spacing, controls and data visualization | IMPLEMENTED | Fresh desktop and small-screen review covered dashboard, list, study, revision and notes. Today's plan now keeps review and practice together. Activity backs the charts. |
| 2 | Navigation, responsiveness, themes and motion | IMPLEMENTED | Chrome inspected 390, 768 and 1366 CSS px in both themes. Sidebar collapses into a labeled menu on smaller screens. |
| 2 | Loading, empty states, errors, success and accessibility | PARTIALLY IMPLEMENTED | Delayed list and failed-note retry in the Chrome workflow. Empty search and keyboard controls inspected. Assistive-technology and device coverage remain limited. |
| 3 | Counts, repetitions, topics, sections, patterns and levels | IMPLEMENTED | Generated source coverage across all three sets. The duplicate test maintains separate progress. |
| 3 | Verify external metadata and fill gaps | PARTIALLY IMPLEMENTED | Two new items were verified at LeetCode. Representative external comparisons and four remaining shared-link conflicts are documented. Full external link and metadata verification remains open. |
| 3 | Product-interview learning progression and preserve IDs | IMPLEMENTED | Graph/DP order, prerequisites and workload documented. Startup preserves existing entries. Cold-start tests retained the exact legacy fixture records. |
| 4 | Personal dashboard, daily recommendations and customizable targets | IMPLEMENTED | Two daily actions, weekly target, topic focus and optional interview date. The selector is deterministic and has unit tests. |
| 4 | Monthly goals and custom collections | MISSING | The three curricula can be focused by topic. No collections or monthly goal editor exists. |
| 4 | Topic/difficulty progress, heatmap, current and longest streaks, weekly performance | IMPLEMENTED | Uses recorded activity. Tests cover Monday boundaries, activity deduplication and real review progress. |
| 4 | Spaced repetition, recall confidence and smart queue | IMPLEMENTED | Three cadences, snooze, ranked queue and confidence saved separately from generic rating. Marking for revisit preserves the recorded review count. |
| 4 | Weak topics, pattern-based learning and roadmap | PARTIALLY IMPLEMENTED | Analytics prioritizes low confidence and revisit evidence. Pattern metadata, related problems and documented sequences guide practice. No topic prerequisite graph or per-pattern mastery score. |
| 4 | Bookmarks, importance, notes, solution approaches and filters | IMPLEMENTED | Browser workflow exercises bookmarks, drafts and notes. UI offers status, difficulty, rating, text and pattern filtering. |
| 4 | Attempts, time spent and achievements | PARTIALLY IMPLEMENTED | Activity records solve, review and revisit. Targets and streaks mark consistency. No timer, failed-attempt log or achievement history. |
| 4 | Export and import integrity | PARTIALLY IMPLEMENTED | The browser workflow inspects the exported problem, confidence, review activity and notes. Export follows server cursors. A safe import or restore flow is absent. |
| 5 | Data-backed recommendations, trends, progress and goal distance | IMPLEMENTED | Today, weekly goals, topic progress and history derive from actual records. Deadline shows remaining time without estimating interview readiness. |
| 6 | Component reuse, state, routing, type safety and dependency restraint | PARTIALLY IMPLEMENTED | Lazy authenticated workspace, typed confidence, and shared calendar and validation. The workspace is large and deep-link routes are limited. |
| 6 | Rendering, bundle, caching, layout shifts and slow networks | PARTIALLY IMPLEMENTED | Brief responses omit repeated descriptions. Browser checks exercised slow reads and failed writes. Long-task and field performance evidence remain limited. |
| 7 | Review endpoints, validate inputs, enforce access | IMPLEMENTED | Auth, health, topics, problems, stats, revision, activity and notes were traced. Tests cover authorization, types, IDs, origins, time zones and stored data. |
| 7 | Indexing, pagination, efficient requests and diagnostics | PARTIALLY IMPLEMENTED | Activity reads have cursor pagination and indexed bounded lookups. The set list remains a full-set sorted read. Diagnostics remain coarse. |
| 7 | Concurrency, write consistency and safe evolution | PARTIALLY IMPLEMENTED | Versioned problem writes and deletes, daily activity identity, and additive confidence. Problem and history writes still use separate operations. |
| 8 | Secrets, cookie protection, access, CORS, dependency review | PARTIALLY IMPLEMENTED | Scoped cookie signing, expiry and scheme/host checks tested. Rate limits remain process-local. Copies of a session can remain valid until expiry in a given scope. |
| 8 | Multi-account resource isolation and cross-origin users | NOT APPLICABLE | The supported model is a private single-owner workspace served on one origin. |
| 9 | Load, API latency, query, rendering and mobile performance | PARTIALLY IMPLEMENTED | Fresh Chrome loopback checks, bundle output and fixture queries. Hosted latency, physical hardware and field Core Web Vitals lack measurements. |
| 10 | Local workflow tests, lint, types, build and browser snapshots | IMPLEMENTED | Isolated backend tests add scope, expiry, duplicate and zone cases. Chrome covers real editing and export. Both themes and three widths captured. |
| 10 | Import, migration and hosted verification | PARTIALLY IMPLEMENTED | Legacy restart compatibility and export verified. Import is absent and actual Vercel routing and settings are unverified. |
| 11 | Hosting, env, build, logs, dependencies and documentation | PARTIALLY IMPLEMENTED | Vercel build/handler, safe env example, demo and runbook checked locally. Live routing, backup and restore remain to be exercised. |
| 11 | Branding and public SEO | NOT APPLICABLE | App branding and favicon are present. Public search indexing is outside the private workspace. |
| 12 | Prioritized implementation and preservation | IMPLEMENTED | Correctness first, study workflow second, verification last. Application state used disposable MongoDB or memory. |
| 13 | Audit, evidence, scores, limitations and operation | IMPLEMENTED | This report, curriculum audit/tables and deployment runbook document the work. |

## Findings and implementation

| Priority | Baseline defect | Change |
| --- | --- | --- |
| P0 | Preview and Production used identical signing inputs when credentials matched. | Signatures bind to deployment scope. Scheme and host must match on browser writes. Verified expired sessions, cross-scheme requests and identical credentials across deployments. |
| P0 | UTC server dates merged Kolkata activity before and after local midnight. | Browser sends its validated IANA zone. Activity and repeat-revision guards compare the selected local day. Older callers without the header use the server zone. |
| P0 | Reviewing an unsolved exercise could silently mark it solved. A repeated solve could reuse an older timestamp. | Inactive review requests return 409. Solve and revisit transitions set event timestamps and preserve explicit compatible history fields. |
| P0 | Some populated legacy archive references were missed. Concurrent edits could race deletion. | Recognize both scalar and populated topic IDs. Compare the document version after archiving before deleting. |
| P0 | Orphan Mongo activities could leak null entries. Filtering a page could end an export early. | Protect the response and carry through the last scanned cursor. Configured storage failures return 503 when detected. |
| P1 | The first due item hid new practice. Queue priority favored higher legacy ratings and newer overdue items. Revisit reset progress. | Show a review plus a new exercise. Prioritize due status, overdue age, explicit confidence, revisit and bookmark. Preserve review count when reopening a schedule. |
| P1 | Two specific Graph and DP representations were missing from a large catalog. | Add one counted-shortest-path exercise and one compressed-state set-cover exercise. [Curriculum report](curriculum-audit.md) |
| P2 | The overview emphasized a single action and repeated topic descriptions on every brief row. | Compact daily plan, grouped focus/date settings and leaner topic projections. |

The main remaining data-consistency risk is the appearance of an atomic solve or review. MongoDB saves the problem and the activity separately. A failure of the second write can leave progress without the history event. Shared-note edits across devices lack conflict detection. Export can be inspected and retained. It cannot yet restore the tracker. These are remaining product gaps.

## Browser review

Linear's compact grouping and GitHub's keyboard conventions made useful reference points. The current tracker keeps its own study layout. The overview now gives a clear order of work. Topic rows retain their grouped structure and visible focus. The problem workspace provides a quick confidence choice. The full edit form still has dense fields. The mobile sidebar uses a labeled menu. Revision tabs separate due work, activity and diagnosis. Notes retain the delayed-failure retry path. [Linear display options](https://linear.app/docs/display-options) · [GitHub keyboard shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts)

### Before and after

| Screen | Before this pass | After this pass |
| --- | --- | --- |
| Desktop study overview | ![Earlier dashboard with one daily action](images/independent-overview-before.webp) | ![Dashboard with review and new practice](images/independent-overview-after.webp) |
| Tablet revision queue | ![Former tablet layout with cramped title columns](images/independent-revision-tablet-before.webp) | ![Revised tablet layout with readable review titles](images/independent-revision-tablet-after.webp) |

[Dark mobile overview](images/independent-overview-mobile-dark.webp) · [Dark desktop recall control](images/independent-confidence-desktop.webp)

The pass captured 66 baseline and 66 final screenshots covering 11 screens or states at 390, 768 and 1366 CSS px in light and dark. None showed page-level horizontal overflow. Visual inspection still exposed a narrow-tablet title problem. The queue now stacks its lanes on tablets, and actions wrap below the title. A separate touch check verified that the mobile sticky header no longer covers the problem dialog's close control. It also exercised focus and deadline changes, note preview and Escape. The initial light-theme axe check caught contrast issues in revision pills and secondary controls. After the fix, the sampled tablet queue and mobile overview had zero axe violations across both themes under the selected A/AA rules.

## Scores

The before column refers to the start of this independent pass. Scores are engineering judgments out of ten for the supported private-workspace scope.

| Dimension | Before | After | Basis |
| --- | ---: | ---: | --- |
| UI design | 7 | 8 | Clearer daily hierarchy and tighter treatment of primary actions. |
| User experience | 7 | 8 | Two daily paths, focus selection, deadline and explicit recall step. |
| Feature completeness | 7 | 7 | Confidence and focus close gaps. Import, attempts and collections remain missing. |
| DSA preparation effectiveness | 7 | 8 | Verified additions, guided Graph/DP work and understandable review signals. |
| Code quality | 7 | 7 | More targeted tests and helpers. Workspace and API remain large. |
| Architecture | 7 | 7 | Deployment scope is clearer. Progress and activity writes are separate. |
| Performance | 7 | 7 | List payload falls with a slightly larger signed-in bundle. Field evidence remains absent. |
| Security | 6 | 7 | Confirmed scope and origin gaps closed. Per-instance rate limits and stateless revocation remain. |
| Accessibility | 7 | 7 | Real Chrome checks and native controls. Broader assistive-technology evidence remains absent. |
| Mobile responsiveness | 7 | 7 | 390 px Chrome checks across both themes. Physical devices are unverified. |
| Production readiness | 6 | 7 | Local restart compatibility and fail-closed hosted settings verified. Preview and restore checks still pending. |

## Release checklist

- [x] Production build, lint and type checks run with local synthetic data.
- [x] Optional confidence and added seed records require no manual migration.
- [x] Preview and Production reject demo auth and missing storage. Users sign in again after the session change.
- [ ] Confirm existing Vercel environment scopes and verify deployment using an approved HTTPS Preview with disposable storage.
- [ ] Confirm a recoverable production backup and complete a restore rehearsal outside Production.
- [ ] Compare approved read-only production IDs, notes, dates and activity after promotion.
- [ ] Review the open risks from separate activity writes, unavailable in-app restore and per-instance throttling. [Environment, rollout and rollback](production-deployment.md)

## Verification details

- **Chrome workflow:** Passed ordinary credentialed sign-in, curriculum switching, creating a problem, draft recovery, autosave, recall confidence, solve/bookmark/review, weekly target persistence, note-save failure and retry, JSON export and sign-out. The exported problem retained its revision count and confidence along with its event and note.

- **Backend:** All 18 Node tests passed with a UTC process and disposable MongoDB. Cases included Kolkata midnight, replay against Preview with the same identity, expiry, cross-origin writes, concurrent revisions, duplicate problem independence, invalid input, an unreachable configured database, cold starts and legacy archives. The fixture preserved existing record content across collections. The default Asia/Kolkata run passed 17 of 18 with the Mongo-only case skipped. The configured outage returned 503 without a new session.
- **Coverage:** Node instrumentation measured 83.13% line and 59.66% branch coverage in the main API module. Authentication measured 98.11% line and 94.44% branch coverage, and validation measured 91.25% line and 75.38% branch coverage. The 97.32% aggregate includes large static seed modules and omits most browser-only code. It is not an application-wide coverage estimate.
- **Build and dependencies:** Lint, both TypeScript checks, the Vercel build and whitespace checks passed. npm's live registry audit reported zero advisories for the current lockfile. That result describes the advisory database and does not establish application security.
- **Boundaries:** No managed Mongo service or production secrets were used. The local Vercel handler was exercised over HTTPS. Field Web Vitals, actual Vercel proxy behavior, serverless concurrency limits, physical touch devices, Firefox, Safari and screen-reader use remain open.
- **Product limits:** Goals, focus and interview dates are device-local. Activity analytics use up to 5,000 recent events per set. Historical deduplication uses the viewer's calendar. Timezone changes can affect how older work is grouped. The API records calendar days consistently for an individual browser zone, but maintains no server-side study-zone preference.

## Performance

| Measure | Before | After |
| --- | ---: | ---: |
| Set 1 brief list, median | 2.9 ms | 2.7 ms |
| Set 1 substring search for graph, median | 0.8 ms | 0.8 ms |
| Set 1 brief list body | 433,522 bytes | 373,297 bytes |
| Set 1 substring search for graph, response body | 59,048 bytes | 51,657 bytes |
| Initial JavaScript, gzip | 67.44 kB | 67.48 kB |
| Authenticated workspace chunk, gzip | 32.45 kB | 33.79 kB |
| Total JavaScript after sign-in, gzip | 99.89 kB | 101.27 kB |

Chrome used isolated memory-backed production builds. It consumed each response. Timings use one warm-up and 21 serial samples per path. The small latency change is within local run variation. The list bodies are uncompressed. The improvement is a 13.9% smaller full-list response despite two extra rows. The initial workspace still issues topics, brief problems, activity and notes reads.

A direct Mongo query on the same set filter and sort examined 542 documents and 543 keys for 542 rows in 7 ms. It retained a blocking sort. A title-only substring variant examined 542 documents and 543 keys for 11 rows in 3 ms. This query plan is a synthetic local observation. The API's broader field search and hosted latency are separate. The application retains its bounded grouped list rather than adding speculative indexes or virtualization.

## Code map

The main changes are in [session authentication](../src/api/auth.ts), [study-day handling](../src/api/studyCalendar.ts), [API persistence and paging](../src/api/index.ts), [the study plan](../src/components/StudyPlan.tsx), [recall confidence in the problem workspace](../src/components/ProblemWorkspaceView.tsx), [workspace styles](../src/workspace.css), and [coverage generation](../scripts/curriculum-coverage.ts). Tests live under [tests](../tests). Existing environment names and the private single-owner architecture carry forward.
