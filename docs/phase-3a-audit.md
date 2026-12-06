# Phase 3A release audit

**Decision, 6 December 2026.** Phase 3A passed the local acceptance checks and is ready for a hosted Preview. Production sign-off still requires an operator to check the deployed configuration, sign in against the intended database, and verify infrastructure recovery. [Deployment runbook](production-deployment.md)

## What the checks establish

| Workflow | Verified behavior |
| --- | --- |
| Progress and activity | After an injected activity-write failure, replay recorded the committed solve once. The recovery test passed on both standalone MongoDB and a replica set. |
| Problem and notebook edits | Concurrent edits to different study fields survived. Stale edits to the same field raised a conflict. Chrome exercised draft recovery, a failed note save and retry, independent editors, and session expiry. Prior note and code versions remained available. |
| Practice and planning | A finished attempt can be retried with the same ID without adding a second entry. Practice history stays with its curriculum occurrence. Chrome exercised attempts, bookmarks, reviews, weekly goals and the interview-focus filter. |
| Backup and restore | The replica-set rehearsal compared all five collections after exact-ID restoration. An induced late insert failure rolled back the transaction. A separate fixture preserved absent fields on sparse legacy documents. |
| Curriculum | The coverage generator reproduced the checked-in tables. The catalog audit counted 938 entries, 721 distinct links, 173 repeated links and four difficulty disagreements. [Coverage tables](curriculum-coverage.md) |

The reliability guide describes draft retention, conflict handling and the 3.8 MB snapshot limit. The architecture record defines the learning evidence captured by an attempt and the responsibilities of each module. [Reliability guide](data-reliability.md) · [Architecture record](careeros-architecture.md)

## Verification results

| Check | Result |
| --- | --- |
| Lint, TypeScript and production build | Passed |
| Default test suite | 24 passed, four Mongo-specific checks skipped |
| Standalone MongoDB suite | 25 passed, three transaction-dependent checks skipped |
| Replica-set suite | All 28 passed, including Preview database isolation and production cold-start preservation in local deployment fixtures |
| Chrome against the built app | Passed end to end with a fresh browser context and disposable memory store |
| Dependency audit | npm reported zero known vulnerabilities at the time of the check |

Node coverage on the replica-set run measured 84.31% of lines and 66.73% of branches in the main API module. The backup module reached 94.21% of lines and 79.01% of branches. The Chrome suite exercises browser behavior separately. [API tests](../tests/api.test.ts) · [Deployment and restore tests](../tests/deployment.test.ts) · [Browser workflows](../tests/workflows.mjs)

## Interface review

The desktop note editor keeps Markdown entry and preview controls together and folds the optional structured fields below them. The mobile problem workspace wraps navigation and save actions below the problem title. [Desktop editor before](images/phase3-light-1366-note-editor-before.webp) · [After](images/phase3-light-1366-note-editor-after.webp) · [Mobile workspace before](images/phase3-dark-390-workspace-before.webp) · [After](images/phase3-dark-390-workspace-after.webp)

The earlier automated accessibility pass recorded zero axe violations in six mobile Chrome states covering attempt entry, note preview and backup in light and dark themes. Screen-reader use and physical-device testing remain unverified.

## Feature inventory and residual risk

This inventory covers the single-owner application. “Verified” refers to the evidence in the last column. All hosted judgments assume the same-origin Vercel routing and server login boundary. Unverified environments and accessibility limits apply across the inventory.

| Screen or workflow | Status | User value, persistence and verification |
| --- | --- | --- |
| Login, session renewal and logout | Fully implemented and verified | Local demo works with an empty environment. Sign-out and session expiry return to login. API and Vercel-handler tests cover expiry, secure cookies, cross-origin writes, Preview scope and missing configuration. Failed hosted login never starts in-memory storage. Per-instance throttling and revocation by key rotation remain operational limits. |
| Overview, weekly targets and interview date | Improved and verified | Short sessions surface one priority. The usual plan balances due review with new practice. Weekly sessions use actual solves and reviews. Chrome exercised device-local preferences and the Graph/DP focus. Longitudinal study effectiveness remains unmeasured. |
| Curriculum, sections, sorting and filtering | Improved and verified | Stable occurrence IDs preserve cross-set progress. Grouped rows limit initial rendering. Topic, difficulty, importance, status, bookmark and editorial filters combine with search. Chrome exercised the 542-entry primary set, alternate curriculum, a filter explanation and an empty result. Sorting follows the existing comparators. |
| Search scope | Partially implemented | The notebook searches body text and snippets. The library reliably searches summary fields available in the brief list. Deep problem text and code can become available after detail hydration. A uniform cross-record full-text index is a Phase 3B candidate. |
| Interview focus and bookmarks | Improved and verified | The table uses its old bookmark column for inspectable editorial guidance. Bookmarking still changes the existing problem field in the workspace. API, Chrome and backup checks cover persistence. |
| Custom problems and full editor | Improved and verified | New forms retain their creation ID and recoverable content. Topic selection determines curriculum membership. The full editor compares the loaded version, disables field editing during submission, and waits for the server. A conflicting full-form edit may require manually reconciling its fields. |
| Problem status and progress | Improved and verified | Solved, revisit, skipped and unsolved statuses remain separate from attempt outcomes. Concurrent patch, failed projection and replay tests inspect the resulting database. |
| Practice workspace, external links and navigation | Improved and verified | Focus mode supports Escape. Previous/next, external practice, prerequisites and related problems remain accessible. Separate record scopes prevent draft leakage on rapid switching. Chrome exercised the workspace and returned to a previous draft. Code is editable and highlighted. Execution takes place on the external platform. |
| Notebook, code templates, mistakes and solution notes | Improved and verified | Quick Markdown, optional structured fields and the outline support both a short observation and a detailed solution. C++ is the default fence language. Existing structured snippets and errors remain readable. The text renderer provides headings, bullets, emphasis, inline code and fenced code. Raw HTML is text. The populated preview is shown below. |
| Saving, drafts, conflict and history | Improved and verified | Local edits persist during typing. Server acknowledgement controls save feedback. Long notes survived a session interruption, an offline write, reload and concurrent editing in Chrome. Earlier text and code were checked through the API. Five earlier versions per record and browser storage capacity bound recovery. |
| Timer, attempts and confidence | Improved and verified | Elapsed time derives from timestamps, and retry reuses the attempt ID. Outcome, hints and optional lesson belong to one occurrence. Confidence stays independently editable. An attempt never retroactively certifies mastery. API and Chrome checks include retry and exact-ID backup. |
| Revision queue, snooze and presets | Improved and verified | Completion guards use the study calendar. Concurrent completions yield a single review. The UI sends the expected due date on snooze. Preset updates can be retried after an interruption. A preset change is a series of per-problem writes. |
| Activity, heatmap and streak | Improved and verified | The activity view reconciles outstanding committed intents before returning Mongo history. Tests cover concurrent repair, pagination and Kolkata midnight. Browser captures cover heatmap and revision views. Changing study timezone can change historical grouping. |
| Analytics and weak topics | Fully implemented and verified within the existing event window | Counts and weak-topic signals derive from recorded activity, status and confidence. UI captures verified chart rendering. The interactive view reads up to 5,000 recent activities per set, so it can omit earlier history. Workspace backups read the underlying records. |
| Settings and themes | Partially implemented | Session size, goal, deadline, theme and cadence are available. Study settings and active timers live on the device. A v1 backup can transfer eligible settings. Cross-device preference sync and server-owned private career goals remain deferred. |
| Archive, restore and data export | Improved and verified | Soft-deleted notes and archived problems are recoverable. The full Mongo restore preserves IDs and rejects divergent content. The replica-set rehearsal inspected all five collections. Single-set JSON remains a recovery reference for older browser data. |
| Responsive navigation, keyboard, loading and error states | Improved and verified | The browser sweep covered login, overview, topic, drawer, workspace, notebook, note editor, revision, activity, analytics and empty results in two themes at 390, 768 and 1,366 px. The 66 captures showed zero horizontal page overflow. Delayed and failed API writes, touch navigation and focus-mode Escape received interaction checks. Physical devices and screen readers remain open. |
| Custom collections, internal judging, multi-user permissions and future career modules | Intentionally deferred | The current app supports three curricula and private custom problems. The architecture record identifies the next real domain and the authorization work needed for multiple owners. |

### Editorial classification

The rules examine the supplied pattern, section, topic, tags and title. **Foundations** covers core structures and implementation fluency. **Pattern transfer** covers reusable methods such as sliding windows and graph traversal. **Advanced reasoning** covers specialized techniques such as topological ordering or state compression. A row can match several rules. Expanding it shows the matching text and the rationale. An exercise without evidence displays *Unclassified*. The rules make no company-frequency or hiring claims. Their main weakness is keyword coverage, especially for custom exercises with sparse metadata. [Classification implementation](../src/utils/interviewFocus.ts)

![Notebook preview of an observation, edge cases and highlighted C++](images/phase3-markdown-preview.webp)

## Measurements and quality assessment

On the local demo, the Set 1 brief response remained 373,297 bytes and its median was 2.7 ms across 21 warmed requests. The graph search remained 51,657 bytes and 0.8 ms. One login-to-visible-list sample took 856 ms. Hardware, browser state and network conditions affect that sample. The initial JavaScript bundle was 67.90 kB gzip and the lazy workspace was 38.65 kB gzip, compared with 67.48 and 33.79 kB at Phase 2. The added editor and recovery workflows cost about 5.3 kB combined gzip. These are local build and loopback measurements, with no hosted Web Vitals claim.

Scores use a ten-point engineering rubric. Five denotes an everyday workflow with a material failure gap. Eight requires direct success and failure evidence in the target workflow. Higher scores would require field or longitudinal evidence. Baseline scores below reflect the specific Phase 3A acceptance criteria.

| Dimension | Phase 2 | Phase 3A | Basis and ceiling |
| --- | ---: | ---: | --- |
| Progress and history integrity | 5 | 8 | Durable intent, concurrent replay, cold starts and exact-ID checks. Bulk preset changes can still partially apply until retried. |
| Editor and recovery | 4 | 8 | Version-aware saves, five earlier snapshots and real offline/two-tab recovery. Browser drafts can be evicted. |
| Backup and restoration | 3 | 8 | Insert-only merge, dry run, rollback under failure and exact restoration. Transport size and supported Mongo topologies limit coverage. |
| Practice and learning value | 6 | 7 | Attempt evidence, a short-session plan and explained interview focus. No observed link to interview outcomes. |
| Interface and accessibility | 7 | 8 | Both themes, three widths, keyboard and touch checks, and six sampled accessibility scans. No screen-reader or physical-device evaluation. |
| Performance | 7 | 7 | Measured list and search stayed stable. The signed-in client gained bundle weight and the catalog still uses full-set reads. |
| Security and operational readiness | 7 | 7 | Existing auth boundaries and hosted configuration pass local tests. Provider recovery, hosted limits and operational monitoring require live checks. |

## Release decision and Phase 3B

The local release gates pass. An approved Preview is the next verification environment. Production promotion remains conditional on the existing environment scopes, a transaction-capable MongoDB for the complete backup workflow, successful hosted smoke tests and a recoverable infrastructure backup. Existing Production environment names and credentials remain sufficient when already configured. A Preview needs its separate database binding. The optional recovery flag is for an isolated empty destination.

Phase 3B priorities are cross-device private settings, larger snapshot transport and conflict reconciliation, followed by evidence-based revision outcomes, a cross-notebook search and a real-device accessibility pass. The [architecture backlog](careeros-architecture.md) gives the sequence for additional CareerOS domains. The [data reliability guide](data-reliability.md) records the remaining consistency and recovery boundaries.
