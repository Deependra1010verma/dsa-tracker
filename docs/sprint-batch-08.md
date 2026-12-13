# Batch 08 · DSA Intelligence

**Locally verified on 12 December 2026.** Open the [DSA Intelligence overview](http://127.0.0.1:4193/#dsa) or [timed DSA interview](http://127.0.0.1:4193/#dsa/interview) and select **Open Demo Workspace**. This preview uses disposable memory. To recreate it from the repository root, run:

```sh
npm run build
env -i PATH="$PATH" NODE_ENV=development DSA_DEMO=1 DOTENV_CONFIG_PATH=/dev/null PORT=4193 npm start
```

## Daily use and evidence

| Area | Existing capability | Batch 08 result |
| --- | --- | --- |
| Study overview | Daily and short-session planning, revision queue, activity, problem status and difficulty | The existing overview opens an on-demand DSA Intelligence panel across all three sets. The seeded preview returned 938 tracked occurrences and 27 marked solved. Independent and assisted problem counts can overlap. Recent attempts and assisted-to-independent changes link to the original record. |
| Knowledge map | Topics, tags, roadmap sections and pattern metadata | 23 catalog families have prerequisite guidance, occurrence counts, recorded practice counts and a browsable list of original problems by set. Metadata can place a problem in several families. An attempt on that problem does not establish mastery of each family. Empty evidence remains visible. |
| Mistake review | Versioned learner-confirmed labels, optional notes, corrected or dismissed annotations and recurrence | Six additional labels cover constraints, off-by-one errors, invariants, overflow, recursion and time management. Sixteen categories are available on sixteen reviewed Set 1 occurrences. The latest confirmed labels count toward recurrence. Repeated evidence can surface a specific problem and a next action. |
| External practice | External links, attempt timer, three-action Quick log on supported occurrences, optional hints and reflection, notebook and solution history | Paste a problem URL, choose the matching set and open the original workspace. LeetCode description URLs resolve to the problem. Selection and lookup do not create an attempt. Other occurrences retain ordinary attempt logging. |
| Calibration | Optional retrospective confidence and independent challenge grading | The two optional pre-answer ratings commit with the answer before feedback. The four counts compare ratings with server-graded recognition and transfer. Only fresh unassisted answers qualify. Unrated historical checks remain ungraded for calibration. Fewer than three rated answers display insufficient evidence for a trend. This threshold controls the message, not a statistical claim. |
| Recognition and transfer | Two protected challenge packs, exposed-solution and hint tracking, deterministic replays, evidence-based recommendations | Ten versioned packs attach to original occurrences. Recommendations reuse the existing mastery assessment and direct the learner to a workspace or challenge. An objective check measures a particular pattern decision and predicted output. |
| Interview | Shared seeded interview engine, server timer, authenticated reads and writes, conflict handling and recoverable browser drafts | Four original cases cover relay coverage, rest periods, booking selection and incident windows. Each has five linked checkpoints: requirements, approach, complexity, code and edge cases. Timers range from 5 to 60 minutes, with an untimed option. Suggested timed checkpoints are optional. Completion exposes review guidance, the original response, and a related catalog problem. One optional post-session reflection is saved separately. Written reasoning and code drafts are ungraded. |
| Theory and tutor interface | Existing Theory Studio and protected evidence contracts | Map links open the equality, collection-selection and comparator lessons. Authenticated GET /api/dsa-evidence/summary returns a version 1 read-only projection with counts, topics, patterns, recent practice, observed changes and assessment reasons. It excludes private notes, code, raw answers and grading keys. Family drill-down and URL lookup are separate read-only requests. |
| Recovery | Backup v5, transactional merge, CLI recovery, original IDs and legacy readers | The existing problem and interview documents carry the new evidence. This batch requires no migration, extra secret or paid service. Readers predating these packs, fields or interview identity can reject newer backups. Use this release or a compatible later reader to restore them. |

The displayed revision backlog counts explicit outstanding scheduled dates through the learner's study day. The existing revision queue also calculates fallback dates for legacy records. The learning dashboard does not write schedules, solved flags or activity. A weak-pattern follow-up requires both a current needs-practice assessment and repeated evidence on the occurrence. The improvement list describes a change in reported outcomes and makes no prediction about interview readiness.

## Recognition and transfer coverage

Each row has three reproducible blind prompts, a changed-constraint transfer with three input variants, and a compiled C++17 reference. The first unexposed, unassisted transfer is eligible for held-out evidence. Later seeds are practice. Written justification remains available for personal review.

| Family | Original practice anchor | What changes in the transfer |
| --- | --- | --- |
| Topological ordering · existing | Course Schedule | Batch prerequisites into minimum parallel rounds and detect an impossible schedule |
| 0/1 knapsack · existing | Partition Equal Subset Sum | Maximize benefit under a budget with single-use items |
| Sliding window | Longest Substring Without Repeating Characters | Bound distinct channels in a consecutive interval |
| Binary search on answer | Koko Eating Bananas | Preserve job order while minimizing capacity over a fixed number of days |
| Tree traversal | Binary Tree Level Order Traversal | Find the widest generation below a selected subtree root |
| Graph traversal | Number of Islands | Remove a station before measuring the largest remaining component |
| Union-find | Redundant Connection | Accumulate component counts across online link reports including redundant ones |
| Shortest paths | Network Delay Time | Dispatch from two depots and count destinations within a budget |
| DP state identification | House Robber | Extend the exclusion distance to two slots and derive the compatible prefix |
| Greedy decisions | Non-overlapping Intervals | Account for a mandatory reset between fixed bookings |

The remaining catalog families have browseable practice and occurrence counts. Dedicated blind and transfer evidence exists only for the ten pairs above. General graph expertise, unrestricted code correctness and sustained real-world retention cannot be inferred from these fixtures.

## Integration decisions

**Browser integration.** Manual URL lookup is the shipped path. It discards query strings and fragments before lookup, presents duplicate curriculum matches separately and makes no platform request. LeetCode explicitly restricts scraping. Chrome's user-invoked activeTab permission grants a browser capability, and the materials reviewed provided insufficient authorization for live external-tab collection. Pairing, outbox delivery and provider-authorized verdicts remain future gates. No extension was distributed. [LeetCode terms](https://leetcode.com/terms/) · [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [Chrome Web Store policies](https://developer.chrome.com/docs/webstore/program-policies/policies) · [Provenance design](dsa-evidence-ingestion.md)

**Local C++.** The verifier compiles reviewed reference programs in temporary directories and checks pinned outputs. The Mac has Apple clang 21.0.0 and a Docker CLI. The standard local Docker sockets were absent; an execution environment with proven filesystem, process, memory and network isolation for arbitrary learner code was unavailable. Learners can continue using their own local tools or external judges and label outcomes as learner reports. Workspace sessions cannot mint runner or verified judge receipts.

## Verification

| Gate | Local result |
| --- | --- |
| Application regressions | 179 passed, zero failed or skipped, in 32.67 s using disposable MongoDB 8.2.6. Parameterized API cases covered all sixteen enhanced logging occurrences and all ten protected challenge anchors, same-operation retries, competing answers, original-problem isolation and unchanged schedule fields. |
| Authentication and privacy | Anonymous summary, lookup, family and interview requests rejected. Existing isolated hosted configuration tests checked session and database separation. This remains a single-owner workspace per configured deployment. Separate browser tabs with the same account intentionally share records. |
| C++ and content | 52 sample and boundary executions passed across ten independently compiled reference programs. All ten packs passed structural validation. The manifest and prerequisite checks passed for all 215 Theory Studio objective routes. |
| Interview and evidence | Tests covered deterministic replay, recent-case avoidance, deadline expiry, first responses, ungraded answers, conflicting submissions, duplicate completions, one post-session reflection and all four calibration buckets. Hints, exposed transfers, repeats and missing confidence cannot count as fresh calibration. |
| Restore | Rehearsed at 3,799,999, 3,800,000 and 8,000,000 bytes. V5 re-exported the same records, including original problem and attempt IDs, challenge histories for ten packs, pre-answer confidence, DSA interview responses and reflection, 22 Java lessons, both Java interview curricula, theory progress, notes, preferences and schedules. The suite also checked older import compatibility, repeated application and rollback after a late failure. |
| Browser | Chrome 158.0.8127.109, desktop light 1280×880 and touch-emulated mobile dark 390×844. Passed URL matching, family browsing, pre-answer rating, refresh, failed save and retry, session loss, two-tab mistake conflicts, protected transfer, timed checkpoints, and reading saved reflection after refresh. A third browser challenge exercised the new binary-search transfer. Quick log took three input actions and 460 ms in automation. |
| Accessibility and build | axe reported zero violations in the tested regions. Keyboard interaction and horizontal reflow checks passed. Lint, TypeScript, API and web production builds, standalone Theory Studio production build and Git whitespace checks passed. |
| Local footprint | The 938-occurrence demo returned an 11,025-byte uncompressed summary. The lazy overview was 3.86 kB gzip, challenge UI 3.81 kB and shared interview UI 6.12 kB. Summary reads currently scan projected metadata and evidence on demand. Production-scale histories and physical-device assistive technology were outside this rehearsal. |

[Desktop overview](images/sprint-batch-08/intelligence-desktop.png) · [Mobile overview](images/sprint-batch-08/intelligence-mobile.png) · [Desktop interview](images/sprint-batch-08/interview-desktop.png) · [Mobile interview](images/sprint-batch-08/interview-mobile.png) · [Protected transfer](images/sprint-batch-08/challenge-dp-mobile.png)

## Batch 09 implementation prompt

> Implement a local personalized tutor and adaptive revision view over the existing daily planner, due queues and versioned DSA, Java and Theory evidence. Return one explainable next action for the learner's available time and link directly to that practice or review. Distinguish missing, assisted, contradictory, delayed and held-out evidence. Preserve first responses, provenance, schedules and protected answers. Make schedule changes explicit and learner-confirmed. Verify empty and mixed histories, stable ranking, refresh, session expiry, authorization, v5 recovery and desktop/mobile use with disposable data. Keep runtime AI optional and all new work local.
