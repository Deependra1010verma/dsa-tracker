# Batch 47 · Contextual workspaces and Study Tutor reliability

## Local review

Run `npm run dev:demo` from the project directory, open the printed loopback URL and choose **Open Demo Workspace**. The demo gives you synthetic data. Use `npm run dev:workspace` for your normal private workspace. On desktop, select a workspace on the icon rail and use **Hide sidebar** to reclaim the secondary column. On tablet or phone, use **Open menu** to browse each workspace and **DSA** for direct access to Problems. Press Command-K or Control-K to search learning material or navigate to a workspace destination. The workspace actions menu contains Settings, Backup and restore, destination pins, and Sign out.

## Study Tutor failure and fix

On the Batch 46 production build, the signed-in browser opened Tutor and initially sent a GET without explicit session settings. The Vercel rewrite matches `/api/:path*` and forwards the unused capture into the query. With a replay of `path=tutor` on the real request, the backend returned HTTP 400 and “Choose valid time and study preferences.” Clicking **Reload tutor** repeated the request and the error. Explicit settings suffered the same problem. The extra query key made the five-field settings validator reject the object. [Vercel routing utility](https://github.com/vercel/vercel/blob/main/packages/routing-utils/src/superstatic.ts#L545-L562).

The fix removes only the single exact `path=tutor` routing value on Vercel before the existing validation runs. A wrong route value, duplicate path parameter, incomplete settings, unknown setting or out-of-range duration still fails. Browser requests, POST commands and the workspace protocol remain compatible. The old client can use the corrected API, and deployment must include the API fix for the hosted symptom to clear.

Stored study preferences are versioned separately from Tutor session settings. The initial GET derives time from the synced session-size preference only when session history and explicit settings are absent. A saved short preference produced 10 minutes and an empty workspace produced the normal 20-minute default. Active settings retained precedence across cold worker restart. The legacy preference migration, conflict and retry checks ran through the existing workflow. No preference deletion or schema migration was needed.

The production bundle passed a local HTTPS replay with Vercel preview settings and a disposable database. The browser observed `200 default → 200 for 45 minutes → 503 during a reload → 200 after Reload tutor`. The synthetic stored preference document matched field-for-field afterward. The handler regression separately exercised an active session, explicit adjustment and invalid queries after a fresh worker start. This evidence covers the reproduced rewrite mechanism and synthetic runtime. The live hosted request and the historical Batch 15 timeout were outside the verification.

## Navigation map

Each destination uses the existing workspace component and data contract. Routes beginning with `#` are fragments on the existing application origin. Labels for nested workflows remain in their parent module.

| Workspace | Destination | Route and existing behavior |
| --- | --- | --- |
| Today | Home | `#home` for daily overview, next activity, continuation and preparation notes. The signed-in root retains the previous workspace through the existing scoped view state. |
| Today | Study Tutor | `#tutor` for time and preferences, week guidance, pending activities, session and return links. Global Tutor opens this route. |
| Today | Study planner | `#career/planner` and `?task=…` for availability, daily and weekly blocks, gap links and confirmed starts. |
| Today | Due revision | `#revision` retains the due queue, activity and analytics tabs. |
| Today | Activity | `#activity` opens the existing revision activity tab, including unresolved historical activity. |
| Today | Study notes | `#notes` opens existing private reference notes. |
| DSA | Problems & roadmap | `#dsa/problems` opens the existing Problems table, set picker, historical Set 4 when present, and expandable roadmap topics. Topic filters and occurrence details use the original study workspace. |
| DSA | DSA overview | `#dsa` retains the overview bookmark and opens existing aggregate evidence before the table. |
| DSA | Pattern Intelligence | `#dsa/patterns` shows existing DSA insights and pattern challenge controls. `#tutor/challenge/<id>` keeps the original targeted launch route. |
| DSA | Mixed practice & transfer | `#dsa/mixed` and `?review=…` retain existing protected attempts and transfer. The shell now stays available. |
| DSA | Mistake Intelligence | `#dsa/mistakes` shows existing confirmed mistake categories, affected attempts and suggested practice. |
| DSA | Revision | `#dsa/revision` opens the same revision queue while keeping the DSA workspace active. |
| DSA | Bookmarks | `#dsa/bookmarks` opens the existing problem library filtered to bookmarked occurrences. |
| DSA | Collections & targets | `#dsa/collections` opens the existing monthly target and named collection panel. Per-set storage and opt-in backup remain the same. |
| Theory | Theory Studio and Curriculum | `#theory` retains continue, Watch & Learn, Explore and Quick Revision. `#theory/curriculum` indexes all 239 objectives from 11 subjects. |
| Theory | Knowledge map | `#knowledge`, `#knowledge/<concept>` and existing query filters, including linked recall and protected transfer. |
| Theory | Java Collections and Core Java | `#learn/collections` and `#learn/java` open the existing native Java paths. Learn, Visual, Practice, Review and Java interview transitions keep their original state contracts. |
| Practice | Interview Lab | `#career/interviews` includes existing written and spoken rounds, protected questions, and the OA and machine-coding rehearsals under External coding rehearsal. `#career/interviews/practice/<question>` retains direct question lookup. |
| Practice | DSA interviews | `#dsa/interview` keeps the existing timed DSA rounds and return paths. |
| Practice | Company Assessment Lab | `#engineering?path=investigation` opens the existing guided assessment library. |
| Practice | Engineering Lab | `#engineering` and `?path=production` retain the engineering library and filters. `#engineering/<case>` and `/return` retain protected case entry and return. |
| Practice | Assessment sessions | `#career/assessments` retains rehearsal setup, active session and debrief. |
| Career | Mission control and Career Center | `#career/mission` retains goals, applications and the embedded Center. The Center shortcut opens `#career/mission/review`. Existing child routes include goal, company, application, referrals, feedback, achievement, review, record IDs and new/edit contexts. |
| Career | Project Studio | `#career/projects`, `/new/…` and `/<project>/<stage>` keep existing project, milestone and repair flows. Open **Documentation & portfolio** on a project for its `/docs` route, document versions, portfolio and résumé preparation. |
| Global | Search, settings, backup and account | Search keeps discovery results, protected references and keyboard behavior, with workspace commands added. `#settings` keeps study preferences. Backup and Sign out stay in the workspace actions menu. Theme, sidebar collapse and up to four optional pins are device-scoped. |

Existing Theory fragments still cover Java and OOP through `#theory/java/<objective>`, plus DB, Hibernate, OS, networks, Spring, LLD, HLD, DevOps and frontend by subject and objective. Episode fragments retain JVM, indexes, last ticket, isolation, journey, locks, Spring, LLD, HLD and DevOps with their supported watch/quick modes. Recall fragments retain diagram, transfer, interview and the supported delayed workflow. Protected links still delegate loading and disclosure to their owning modules. No new assessment or dashboard engine was introduced.

## Screenshots

Captures use a signed-in synthetic workspace in Chrome. The baseline shows the flat navigation on Today. The replacement shows the DSA context, where the previous layout had to expose the full application menu and all roadmap topics.

| Viewport | Batch 46 | Batch 47 |
| --- | --- | --- |
| Desktop · 1366 × 900, light | [Flat sidebar](images/sprint-batch-47/before-desktop.png) | [Rail and DSA sidebar](images/sprint-batch-47/after-desktop.png) · [Collapsed sidebar](images/sprint-batch-47/after-desktop-collapsed.png) |
| Tablet · 820 × 1024, light | [Flat drawer](images/sprint-batch-47/before-tablet.png) | [Workspace drawer](images/sprint-batch-47/after-tablet.png) · [Closed drawer](images/sprint-batch-47/after-tablet-closed.png) |
| Phone · 390 × 844, dark | [Flat drawer](images/sprint-batch-47/before-mobile.png) | [Workspace drawer](images/sprint-batch-47/after-mobile.png) · [Closed drawer](images/sprint-batch-47/after-mobile-closed.png) |

## Checkpoint ledger

1. Started from master and matching local origin/master and origin/HEAD at `3565096` after `33b7aca`, `c9d5984` and `40fed9b`. Index and worktree were clean. Built the Batch 46 checkout in a separate directory without dotenv, inventoried routes and captured the signed-in baseline before editing. Reproduced the Tutor 400 twice. The first tablet capture caught the drawer opening. The published captures wait for it to be fully visible.
2. Applied the request-boundary correction, reused existing routing and browser storage, and implemented the contextual shell. Updated the existing browser journeys to navigate through their relevant workspace. Replica passed all 793 tests. Follow-up browser checks exposed a drawer landmark restriction and an old Theory layout rule that turned off the application grid. Corrected both so the drawer traps focus and the rail stays available without covering lessons. Kept the existing action menu behavior used for export and backup.
3. Verified production behavior with temporary TLS on loopback. The first plain-HTTP probe was rejected by hosted same-origin checks. The HTTPS replay passed with the real Secure cookie path. Pointed Company Assessment Lab at the existing investigation library and kept Assessment sessions separate. Rebuilt for final browser, build and baseline checks.

4. Full theory rerun passed 239 objective routes, 29 Watch/Explore entries, 239 visual revisions, 239 interview prompts and 546 internal link instances. An earlier sweep timed out while waiting for a concept selector. The rerun logged each objective and retained its assertions. The final build also passed the three-width navigation and product journeys after the route labels and Bookmarks filter behavior were finalized. Temporary MongoDB stopped cleanly. The worktree and isolated candidate match across 575 non-document files with SHA-256 `7dcf940ce92a53d9b4a0bd7e7cc4e650f4e7d464ab6c11f9d3acf6508b4745fc`. To reproduce the digest, sort nonempty paths from `git ls-files -co --exclude-standard -z` outside docs and feed each path, NUL and raw SHA-256 of its file bytes into one SHA-256 stream. Index and refs remain unchanged. Final worktree has 29 modified tracked files and 14 new files, including the report and nine screenshots. `git diff --check` passed.

## Verification and performance

Local macOS, Chrome 159.0.8154.107, Node 22.24.0, UTC and a single verified loopback primary. Browser scripts used isolated profiles, synthetic memory data or uniquely named disposable databases. The 59 matrix IDs and the 239-row objective ledger are unchanged. The ledger SHA-256 is `beab55c6c70cfdf56865aafdd8b6f051bb300caadb9ca1ccef37add19e58c840`.

| Check | Result |
| --- | --- |
| Locked install and strict checks | Clean offline npm install, lint, both TypeScript projects, API compilation, workspace build and standalone Theory build passed. |
| Replica `npm test` | **793 passed**, zero failed, skipped, cancelled or todo in 60.664 s. Compared all 793 names including multiplicity to Batch 46, with zero missing or added. Expanded the existing hosted-worker case. |
| Memory `npm test` | 779 passed, 14 replica-only skips, zero failures, cancellations or todos in 14.053 s. |
| `npm run content:check` | 239 objective routes, 938 unique DSA keys, 173 duplicate address groups, 23 mixed packs and ten contextual packs. Curriculum, occurrence and recovery inputs were untouched. |
| Protected artifacts | 100 web and 15 theory files scanned. Zero matches for known protected material from 478 cases, 69 mixed cases, 70 engineering cases and 247 rubric values. The private import positive control was rejected. |
| Navigation harness | Desktop rail, secondary collapse and width recovery, 820/390 drawer, resize, keyboard and focus trap, Escape, pins across reload, back/forward, direct protected link, command search, scoped axe and horizontal overflow. The same harness has been added to CI. |
| Existing browser journeys | Workflows, product, Tutor, adaptive Tutor, DSA evidence, seven Java journeys, core foundations, written interviews, Engineering Lab, external coding, defense, career, Planner recovery, Knowledge Map, Project Studio and legacy launcher. Confirmed offline drafts after API compile failure, actual restoration into disposable storage, active-session and lost-reply recovery, notes and Set 4. Existing tests changed their sidebar entry actions and kept the downstream assertions. |

Run `node tests/context-navigation-browser.mjs` after the production build, with `DSA_AXE_PATH=node_modules/axe-core/axe.min.js` for accessibility scans. Set `DSA_NAV_SCREENSHOTS` to a temporary directory for captures. Other locally verified browser commands use the existing test scripts. Replica browser harnesses use `node --import ./tests/fixtures/test-environment.mjs --import tsx tests/NAME.mjs` with the verified `DSA_TEST_MONGO_PORT`. The legacy launcher uses `LEGACY_BROWSER=1` and Engineering Lab author fixtures use a Java 21 executable.

The same warm Chrome journey measured the time from the Today interaction through the Problems search box becoming visible. Six clicks per viewport, median of the last five. It includes Playwright interaction and the Batch 46 drawer opening where required. Local workloads overlapped, and timings include action polling. The old menu measured 1,732 px tall on desktop and 1,731 px at tablet and phone widths. The new DSA destinations and set picker fit within the viewport at all three review sizes with the topic list folded. Hiding the desktop secondary column returns 216 CSS px.

| Today to Problems | Batch 46 | Batch 47 |
| --- | ---: | ---: |
| Desktop | 38 ms | 69 ms |
| Tablet | 148 ms | 58 ms |
| Phone | 156 ms | 71 ms |

The desktop sample increased by 31 ms. The tablet and phone samples improved by 90 and 85 ms and reduced the path to a single direct action. These are local measurements.

| Asset | Batch 46 bytes raw / gzip | Batch 47 bytes raw / gzip |
| --- | ---: | ---: |
| Entry JS | 212,815 / 68,037 | 212,815 / 68,038 |
| Signed-in Workspace JS | 224,699 / 67,791 | 226,348 / 69,161 |
| Workspace CSS | 4,010 / 1,362 | 7,539 / 2,228 |
| Lazy Finder JS | 3,332 / 1,545 | 3,506 / 1,617 |

Gzip used level 6 with zero timestamp. Signed-in JS and CSS increase by 2,236 gzip bytes combined. The Finder adds 72 gzip bytes when requested. The production Home journey still deferred Theory and assessment content.

## Review boundary

Review the new workspace choices on a real phone and laptop and judge whether the rail, drawer and focus mode make repeat study faster. The local fixture verifies the known Tutor failure mechanism and recovery. Actual hosted routing, physical devices, assistive technology and learner outcomes remain open. Keep the Batch 46 production and rollback gates. The original Atlas workspace and private recovery artifacts were left alone. No commit, push or deployment was performed.
