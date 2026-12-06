# DSA Tracker engineering audit and implementation report

[The independent review](independent-audit.md) records the latest release findings.

6 December 2026 · Private, single-user workspace · Local verification

Phase 2 details appear in the [environment and Vercel deployment runbook](production-deployment.md).

The upgrade addressed two release risks first. A predictable signing fallback weakened authentication, and startup reconciliation could discard or overwrite saved work. The revised app requires a configured hosted login and database, preserves existing problem records during startup, and gives the learner one actionable recommendation on opening the workspace. The checks below used synthetic data in isolated local stores. Production infrastructure and user data were outside the test run.

## Project audit and priorities

| Priority | Original weakness and root cause | Impact | Implementation |
| --- | --- | --- | --- |
| Critical | The API accepted browser-held bearer credentials and the signer had a hard-coded fallback. The client relied on stored authentication state. | A misconfigured private instance could expose the entire workspace. Script-readable tokens also increased the impact of a browser compromise. | Remove the default key, use expiring HTTP-only cookies, verify sessions server-side and reject access when hosted credentials are absent. |
| Critical | Startup treated seed definitions as authoritative over existing records and reconciled duplicates destructively. | A restart could lose notes, schedules or IDs. A previously removed exercise could return. | Add missing seed entries, recognize legacy IDs and titles, honor archived deletions and preserve existing problem content. Verify across two MongoDB restarts. |
| High | A database connection failure could redirect operations to process memory. | A successful save could disappear on restart or be invisible on another instance. | Surface unavailable storage, retry initialization and reserve in-memory storage for local use without a database URI. |
| High | UI activity and server activity could both record an action. Several writes lacked conflict or failure handling. | Counts could inflate, revisions could advance twice, and failed saves could appear complete. | Use server-confirmed status, daily activity IDs, optimistic concurrency for problem writes and visible failure/retry states. |
| High | Access configuration, request validation, login throttling and dependency maintenance were uneven. | A malformed write, untrusted link or vulnerable dependency increased exposure. | Remove reflected CORS, restrict write origins, validate input and links, throttle failed logins and update dependencies. |
| Medium | The overview emphasized totals without a clear next action. Some labels implied unsupported employer associations. | Beginners had to choose a starting point themselves. Experienced users could misread what a metric meant. | Prioritize due work and roadmap order, show explicit goal arithmetic and remove guessed employer labels. |
| Medium | Problem summaries repeatedly searched the seed catalog and loaded study details. The signed-out screen loaded the workspace bundle. | Opening the tracker cost bandwidth and CPU before the user could study. | Index seed lookups in memory, trim the brief response and lazy-load the authenticated workspace. |
| Medium | Shared problem links disagreed on difficulty, and the link checker could rewrite seed files. | A verification run could modify the curriculum and learners could see conflicting classifications. | Make catalog inspection read-only and apply source-checked corrections individually. |
| Medium | Navigation, dialogs, themes and smaller layouts used inconsistent visual and keyboard cues. CI primarily checked the build. | Some controls were difficult to find or use, and regressions could ship unnoticed. | Redesign main views, add keyboard and focus behavior, and run lint, type checks, API tests and a real browser workflow in CI. |

## Implementation

### Daily study and navigation

The overview opens the earliest item in the due queue. When that queue is empty it offers the next unsolved exercise by topic and roadmap order. A learner can open the relevant problem in one action. The weekly goal counts distinct solves and completed reviews per problem, kind and local calendar day, shows the previous full week and displays the number remaining. Marking a problem for another visit contributes to the activity streak. It does not earn weekly review credit.

The topic library retains roadmap sections, search, bookmarks and status filters. Activity, difficulty breakdowns and topic progress use recorded data. The topic-focus list ranks started topics by explicit revisit marks and then completion. These signals help a learner choose practice. They do not predict interview outcomes. The problem workspace retains notes, code and recall prompts, recovers pending edits in the same tab and gives failed general-note saves a retry path. Revision presets, snoozing and date arithmetic share a scheduling implementation.

The sign-in screen, sidebar, overview, topic rows, study workspace and notes views now share light and dark surfaces, spacing and focus cues. Modals support keyboard focus management, Escape and focus return. Smaller layouts expose navigation through a menu. The four captures below show the original overview and the redesigned workspace with synthetic data.

| Original desktop | Redesigned desktop |
| --- | --- |
| ![Original overview](images/overview-before.webp) | ![Redesigned overview](images/overview-desktop.webp) |

[Mobile overview](images/overview-mobile.webp) · [Dark theme overview](images/overview-dark.webp)

### Architecture, data and API

React 19 and TypeScript run in a Vite frontend. Express 5 serves the API, Mongoose 8 persists the workspace, and the standalone server serves the built frontend. Vercel uses the existing serverless entry point. The authenticated workspace is a separate JavaScript chunk. The API owns authentication, writes and scheduling outcomes. Study drafts and interface preferences use browser storage.

| Endpoint group | Data and behavior reviewed |
| --- | --- |
| Auth status, login, check and logout | Public configuration status and login, server session check, cookie clearing, failed-login limits and uniform credential errors. |
| Health | Public readiness reports storage availability. Configured database failures return service unavailable. |
| Topics, problem list/detail and stats | Authenticated single-workspace reads. Topic-derived set membership, literal search, brief versus detail responses and scoped counts. |
| Create, edit and delete problem | Validate editable fields, external URL schemes and relationships. Existing identifiers survive startup. Explicit removal archives the problem before deleting it. |
| Revision, snooze and reschedule | Validate schedules, respect the selected cadence and handle stale concurrent writes. Snoozing an overdue problem starts from today. |
| Activity | Check the target problem and event kind. New same-day repeats share an ID. Paginated reads support full-history export. |
| General notes | Authenticated CRUD with field validation, error feedback and retry. Seed default notes only on fresh initialization. |

MongoDB collections represent topics, problems, activity, shared notes and archived problem deletions. Existing topic references and per-occurrence problem IDs remain meaningful even if two entries link to the same exercise. Startup adds missing problems with deterministic seed IDs, recognizes legacy records and avoids overwriting edited difficulties or notes. No manual migration or production database operation is required. Existing databases retain their own recorded difficulty values. For old device-only progress, the app reconciles stable-ID records and includes ambiguous title-only records in the JSON recovery export.

### Security review

All study endpoints require the workspace session. The data model has one workspace owner. A valid session can read or edit any problem in that workspace. Hosted cookies use Secure, HttpOnly, SameSite=Strict and a host-only cookie prefix. Sessions expire after 12 hours. Rotating credentials or the signing secret invalidates outstanding sessions. API responses disable shared caching, writes with a different browser origin host are rejected, and failed logins have a per-process limit of eight per ten minutes.

Request validation covers editable types, allowed links, literal search and malformed requests. Study text is rendered as text in the reviewed surfaces. Unexpected API errors give the client a generic response. A targeted search of working source files found no obvious embedded credential markers, and only the example dotenv file is tracked. The review did not inspect private dotenv contents, perform a historical secret scan, or independently certify the application against all injection or XSS scenarios. The registry audit moved from ten affected dependencies to zero reported advisories on the tested lockfile.

### Curriculum and preparation coverage

| Catalog measure | Before | After |
| --- | ---: | ---: |
| Entries in sets 1 / 2 / 3 | 538 / 183 / 213 | 540 / 183 / 213 |
| Distinct platform URL strings | 717 | 719 |
| URL strings shared by multiple records | 173 | 173 |
| Shared URLs with conflicting difficulties | 64 | 4 |

The 936 entries cover 51 topic paths across three sets. Fresh seeds contain 265 Easy, 540 Medium and 131 Hard entries. The broad first set has 67 graph problems, 73 dynamic programming problems, 52 tree problems plus 25 BST problems, 22 backtracking, 31 binary search, 27 greedy and 19 sliding window. The second set emphasizes recursion with 33 exercises and has no dedicated graph or DP topic. The third offers a shorter path with 29 graph, 25 DP and 13 recursion exercises. Beginners can follow the existing topic and section order. For advanced preparation the most valuable gaps identified were specific techniques within covered topics.

Two additions fill those gaps in set one. House Robber IV practices a monotone feasibility test inside binary search. Maximum Profit in Job Scheduling combines ordered intervals, predecessor search and dynamic programming. Both have source-checked links and difficulties. [House Robber IV](https://leetcode.com/problems/house-robber-iv/) · [Maximum Profit in Job Scheduling](https://leetcode.com/problems/maximum-profit-in-job-scheduling/)

Across existing seeds, 66 individual difficulty values were corrected using platform evidence. Shared links were retained because different placements can hold different notes, schedules and progress. Four conflicts remain. Two GeeksforGeeks tree problems have upstream difficulty Basic, outside the app's three-value scale. Introduction to Doubly Linked List also appears under a circular-list title, and the available evidence for that mapping and Height of Heap was insufficient for an automatic correction. External verification focused on disagreements and additions. A bulk LeetCode request returned 403, and the exact-string duplicate scan cannot identify every alias or confirm every URL is live. No employer-frequency claims were added. [3Sum](https://leetcode.com/problems/3sum/) · [Articulation Point](https://www.geeksforgeeks.org/problems/articulation-point-1/1) · [Size of Binary Tree](https://www.geeksforgeeks.org/problems/size-of-binary-tree/1) · [Count Leaves](https://www.geeksforgeeks.org/problems/count-leaves-in-binary-tree/1)

## Before and after assessment

Scores are engineering judgments on a ten-point scale. A five represents a usable workflow with material gaps. An eight represents a well-supported workflow with direct local verification. Scores leave room for field evidence, broader accessibility testing and hosted operations.

| Dimension | Before | After | Evidence and ceiling |
| --- | ---: | ---: | --- |
| UI design | 5 | 8 | The desktop comparison shows clearer grouping, hierarchy and compact controls. Both themes had browser review. |
| User experience | 5 | 8 | One action starts today's work, goals explain the gap, drafts recover after navigation and failed note writes can be retried. No longitudinal learner study. |
| Feature completeness | 6 | 7 | A weekly target, guided practice and full-history export join the existing editor, revision and activity tools. Import and cross-device goals remain open. |
| DSA preparation effectiveness | 7 | 8 | Broad topic coverage, two targeted exercises, 66 corrections and interpretable review signals. Transfer to interview performance has not been measured. |
| Code quality | 5 | 7 | Shared scheduling, narrower auth and validation modules and automated negative-path coverage. Large workspace and API modules remain. |
| Architecture | 6 | 7 | A clear signed-out boundary and explicit persistent-storage behavior improve isolation. The system still assumes one owner. |
| Performance | 5 | 7 | Initial JavaScript and measured brief-list latency fell. CSS grew, and the full-set Mongo query still sorts results. |
| Security | 3 | 7 | Removed the predictable signing fallback, added cookie sessions and hosted fail-closed behavior, and resolved reported dependency advisories. Fleet-wide throttling and individual session revocation remain open. |
| Accessibility | 4 | 7 | Native controls, modal focus handling and contrast fixes passed the sampled axe scans. Assistive-technology testing is outstanding. |
| Mobile responsiveness | 5 | 7 | Nine screens at a 390 px viewport had zero horizontal page overflow. Touch devices and mobile Safari remain unverified. |
| Production readiness | 4 | 7 | Local Chrome, MongoDB, build and recovery checks pass, and CI now exercises workflows. Hosted smoke testing, backup restoration and operational monitoring remain unverified. |

## Verification and measurements

| Check | Result |
| --- | --- |
| Static and build | Lint with warnings treated as errors, frontend and backend type checks, production build and whitespace checks passed. |
| Unit and API | All eight tests passed in memory and all eight passed against a disposable local MongoDB 8.2.6 instance. Covered authentication, input validation, CRUD, duplicate requests, calendar boundaries, weekly counts and missing hosted configuration. Concurrent revisions produced one success and one conflict. |
| Startup preservation | Two consecutive MongoDB startups retained original IDs, duplicate-title rows with different notes, rating, revision progress and an existing deletion archive. This was a synthetic fixture. |
| Browser workflows | Real Chrome exercised sign-in, set switching, creating a problem, draft recovery, autosave, solve, bookmark, revision, activity, goal persistence, reload, study notes, export contents and sign-out. The repeatable in-memory browser suite also delayed a list request and failed a note write before retry. A separate workflow exercised Mongo-backed persistence. |
| Responsive visual check | Inspected 27 captures across 390, 768 and 1366 px. Each width included overview, study workspace, topic library, problem drawer, revision, activity, analytics, notes and note editor. All had zero page-level horizontal overflow. Sign-in, mobile navigation, dark theme and empty states received additional checks. |
| Accessibility | The first axe scan found contrast and labeling issues. After corrections, a second Chrome scan reported zero automated violations on 16 sampled screens and states under the selected A/AA rules. Keyboard and focus behavior received local checks. |
| Dependencies and catalog | npm audit reported 2 critical, 6 high and 2 moderate affected packages before the upgrade and zero afterward, including development dependencies. The read-only catalog command reproduces entry and disagreement counts. |

| Performance measure | Before | After | Method |
| --- | ---: | ---: | --- |
| Initial JavaScript, gzip | 97.51 kB | 67.40 kB | Vite production output. The authenticated workspace adds a lazy 32.41 kB. |
| Initial CSS, gzip | 17.29 kB | 21.00 kB | Vite production output. The lazy stylesheet adds 0.44 kB. |
| Set-one brief list, median | 33.4 ms | 2.5 ms | Production-built local APIs in development memory mode. Chrome fetched and consumed each response. One warm-up and 21 serial samples per version. |
| Set-one brief list, body | 444,687 bytes for 538 entries | 428,312 bytes for 540 entries | Uncompressed response bodies from the benchmark builds during implementation. Final metadata corrections may change exact byte counts. |
| MongoDB full-set list query | No baseline collected | 540 returned, 540 documents and 540 index keys examined, 5 ms | Local synthetic set, Mongo execution statistics. The query plan retained a blocking sort. |

The login path now ships about 31% less compressed JavaScript. Opening the full authenticated workspace loads 99.81 kB in total, slightly above the original 97.51 kB. Browser refresh work omits an extra request and skips hidden-tab polling. The list benchmark isolates server serialization and loopback transfer. It does not establish hosted latency, Core Web Vitals, slow-device frame rates or concurrent-user capacity.

## Known limitations and remaining opportunities

| Status | Current behavior | Follow-up |
| --- | --- | --- |
| Implemented | Deterministic next action, weekly targets, topic/difficulty progress, bookmarks, notes and code, revision, activity history, heatmap and JSON export. | Evaluate with learners before adding more dashboard indicators. |
| Partial | Export includes the selected set's full history and shared notes. There is no validated import or restore flow. Device-only title matches are exported for recovery. | Add a previewable import with stable-ID matching, conflict choices and a backup/restore rehearsal. |
| Partial | Topics use observed revisit marks and completion. Activity analytics use the latest 5,000 events in the selected set. Server and browser day boundaries may differ across time zones. Weekly targets and theme are device-local. | Add timezone-aware aggregation and durable preferences if longer histories or multiple devices warrant it. |
| Partial | Concurrent problem writes are checked. Problem and activity persistence use separate operations, and simultaneous shared-note edits can overwrite one another. | Add a recoverable activity write and version checks for notes. Exercise interruption and multi-device edits. |
| Partial | Hosted cookies protect a private workspace. Logout clears the browser cookie. A copied session can remain valid until expiry. The limiter is process-local and may group clients behind a proxy. | Validate trusted proxy configuration on the host, then consider shared throttling and per-session revocation. Multi-user support would also require ownership enforcement on every resource. |
| Partial | Four curriculum conflicts remain and upstream sources were spot-checked. Records with shared links keep independent progress. | Resolve source ambiguities manually before offering cross-curriculum deduplication or a canonical exercise model. |
| Future | The workspace component and stylesheet remain large. The database list reads a full set. | Split along study workflows and measure a real hosted query before adding a compound index or virtualizing rows. |
| Future | There is no validated interview-readiness score or comprehensive timer and attempt log. Daily/monthly targets and custom collections were deferred. | Prioritize user-recorded attempts and time only if learners want to use them. Keep metrics explicit. |
| Unverified | Hosted HTTPS sessions, Railway and Vercel routing, Atlas latency, production backups, field Web Vitals, physical mobile devices, Safari, Firefox and screen readers. | Run staging smoke and restore checks with the deployment owner's authorization. |

## Change map and operation

| Area | Important files |
| --- | --- |
| Authentication, persistence and validation | `src/api/auth.ts`, `src/api/index.ts`, `src/api/models.ts`, `src/api/validation.ts`, `src/api/webUrl.ts` |
| Application and study workflows | `src/App.tsx`, `src/Workspace.tsx`, `src/components/StudyPlan.tsx`, `src/components/AnalyticsDashboard.tsx`, `src/hooks/useDialog.ts`, `src/utils/workspaceDraft.ts`, `src/revision.ts` |
| Interface | `src/workspace.css`, sidebar, sign-in, problem and note components, `public/favicon.svg`, `index.html` |
| Curriculum | `src/api/seed.ts`, `seed2.ts`, `seed3.ts`, `scripts/audit-catalog.ts`, `verify_links.cjs` |
| Tooling and configuration | `tests/`, `.github/workflows/ci.yml`, `.env.example`, `vite.config.ts`, `package.json`, `package-lock.json`, `README.md` |

Oxlint and playwright-core are new development dependencies for static checks and installed-Chrome workflows. Production dependency updates used compatible versions. The lockfile already contained uncommitted edits and npm updated it in place. The build retains the existing Express, Railway and Vercel entry points. No new service or paid integration is required.

For a persistent local workspace, use Node 22.12 or newer, run `npm ci`, copy `.env.example` to `.env` if needed, configure MongoDB and login credentials, and run `npm run dev`. Existing hosted users sign in once after upgrading. Use `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run audit:catalog` to repeat the repository checks. The README includes the isolated demo command, Mongo test switch, legacy variable aliases, and production build and start commands. [Setup and verification instructions](../README.md)
