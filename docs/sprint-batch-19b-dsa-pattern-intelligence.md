# CareerOS Batch 19B · DSA pattern intelligence

13 December 2026 · Local engineering verification · Owner learning review pending

**Owner review.** Run `npm run dev:workspace` from the repository root. Use the printed origin if its port differs. To try an uncued case, open [Mixed practice](http://localhost:5173/#dsa/mixed) before reading the family table. Predict, save and compare. The first save locks the response. Use real work only in the personal workspace. All automated verification here used disposable data.

| Route | What to check |
| --- | --- |
| [DSA Intelligence](http://localhost:5173/#dsa) → Pattern knowledge map | Expand Minimum spanning trees, Shortest paths and Unverified. Inspect a rationale, compare two sets sharing a destination and open the intended occurrence. |
| [Mixed practice](http://localhost:5173/#dsa/mixed) | Try three recognition cases, then three changed situations. Check that an interrupted draft resumes and review preserves the first wording. |
| [Study Tutor](http://localhost:5173/#tutor) | After a miss, select Show recorded difficulties. Explain why the suggested repair applies. Resume unfinished work or review a completed response. |
| [Revision](http://localhost:5173/#revision) | Look for the separate return date after the sixth comparison. Try a fresh case after seven days and compare your explanation with the original. |
| [Timed DSA interview](http://localhost:5173/#dsa/interview) | Existing optional rehearsal. Use the provider for implementation and judge feedback. |

## Classification failure and repair

The previous matcher in `insights.ts` concatenated topic name, roadmap section, pattern and tags. A regex for spanning tree, Kruskal, Prim or MST matched **any** part of that text. The same weak evidence fed the family count and the drill-down. The immutable seed reproduction gave 34 placements at 29 addresses under MST. A row could gain a false label from a neighboring lesson even with correct individual metadata.

| Seed reproduction | Evidence used now |
| --- | --- |
| Bus Routes, Set 1, “MST & Advanced” | Minimize boardings. A stop-to-route index supports visiting reachable routes in layers. Shortest paths plus Graph traversal. [Problem](https://leetcode.com/problems/bus-routes/) · [Unit-edge BFS](https://cp-algorithms.com/graph/breadth-first-search.html) |
| Dijkstra’s Algorithm, Set 3, “Shortest Path & Minimum Spanning Tree” | Links to Network Delay Time. The slowest shortest arrival from one source determines the answer under nonnegative travel times. [Public description](https://neetcode.io/solutions/network-delay-time) · [Dijkstra](https://cp-algorithms.com/graph/dijkstra.html) |
| Bellman-Ford Algorithm, same Set 3 section and its separate Set 1 placement | Repeated relaxation from one source permits negative edges. Preserve the reachable negative-cycle distinction. [Bellman-Ford](https://cp-algorithms.com/graph/bellman_ford.html) |
| Min Cost to Connect All Points, Prim’s Algorithm and Kruskal’s Algorithm | Three independently editable placements share [one point-connection exercise](https://leetcode.com/problems/min-cost-to-connect-all-points/). Along with the water-supply exercise and [GFG MST](https://www.geeksforgeeks.org/problems/minimum-spanning-tree/1) these are the **five placements at three addresses** remaining under MST. |
| Strongly Connected Components, Set 3 | The actual link asks for [critical connections](https://leetcode.com/problems/critical-connections-in-a-network/). Show undirected bridges and retain the original title. Removing one edge and testing disconnection differs from mutual directed reachability. [Bridges](https://cp-algorithms.com/graph/bridge-searching.html) · [SCC](https://cp-algorithms.com/graph/strongly-connected-components.html) |

[Address normalization](../src/api/webUrl.ts) retains provider and path, strips tracking and normalizes LeetCode problem tabs. The [address-v1 catalog](../src/api/dsaChallenge/catalogV1.ts) supplies ordered family codes to the [classifier](../src/api/dsaChallenge/classification.ts). The first code identifies a teaching focus. Additional codes denote useful approaches or component techniques. A suggested foundation comes from the family, with technique, condition, insight, structure and alternative recorded separately for reviewed addresses. This is a pedagogical prerequisite, never a gate. The original curriculum section remains visible in the inventory. Titles, editable tags, private notes and section names have no vote at lookup time. Unsupported destinations stay unverified. A reviewed destination can still have a misleading local title.

The map and summary share this lookup. [Protected exercise anchors](../src/api/dsaPilot.ts) still use occurrence identity. A matching URL grants no grade. The Problems table, provider links and learner fields retain their prior meanings. No migration, learner document rewrite or cross-provider equivalence claim is part of this change.

## Exact review inventory

[Download the placement ledger](verification/batch-19b-placements.csv). Filter by review status and group by provider address for every pending decision. The key column is the seed topic/title slug used for this audit, independent of Mongo IDs. `npm run content:check` checks the saved inventory against all three seed sets. After adjudicating changes, `node --import tsx scripts/audit-patterns.ts --write` regenerates it offline.

| Status | Addresses | Placements | Evidence threshold |
| --- | ---: | ---: | --- |
| Reviewed | 221 | 305 | Individual technical adjudication from the linked task, seed material, established algorithmic reasoning and selected public references. Includes rationale, constraints, structure and an alternative. |
| Inferred | 350 | 458 | Provisional authoring from existing exercise-specific seed teaching notes. Missing details remain empty. |
| Unverified | 150 | 175 | Insufficient reliable evidence, destination uncertainty or inadequate taxonomy fit. Explicit unknown with no assigned family. |
| Total | **721** | **938** | All placements have a disposition. **500 addresses and 633 placements** still need individual substantive review. |

The review is an engineering assessment. There has been no independent expert sign-off, exhaustive live statement audit or cross-provider canonical identity count. All 938 audit keys are distinct. 173 addresses occur repeatedly and 75 groups vary in normalized title. Four GFG groups differ between Easy and Medium across placements, covering leaf count, heap height, binary-tree size and the doubly linked list introduction also titled Circular Doubly Linked List. The review flags these conflicts without selecting a new difficulty. The earlier 85 unmatched placements measured a different rule. Rejecting weak evidence increases the explicit unknown pool.

**Graph distinctions.** Static islands use component traversal. [GFG’s activation version](https://www.geeksforgeeks.org/problems/number-of-islands/1) uses online component merges. Multi-source BFS starts at all initial sources. Unit travel, bounded edge counts, minimax paths and all-pairs distance need different states or relaxation orders. Directed back edges, undirected non-parent edges, [DAG order](https://cp-algorithms.com/graph/topological-sort.html), DSU connectivity, SCC and bridge tests have different invariants. [Floyd-Warshall](https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html) allows successively more intermediate vertices. Two Set 3 paths ending in `rotten-oranges/1` and `steps-by-knight/1` remain unresolved. A similar provider slug is insufficient to establish the destination.

**State distinctions.** Coin Change II permits reuse, while equal partition consumes each position once. The direction of in-place updates matters for [knapsack](https://cp-algorithms.com/dynamic_programming/knapsack.html). Edit distance indexes two prefixes. Circular nonadjacent selection separates endpoint choices. [Regex](https://leetcode.com/problems/regular-expression-matching/) repeats a preceding token while a [glob star](https://leetcode.com/problems/wildcard-matching/) can match arbitrary text. [Circular maximum subarray](https://leetcode.com/problems/maximum-sum-circular-subarray/) cannot choose an empty complement. A [contiguous palindrome](https://leetcode.com/problems/longest-palindromic-substring/) need not involve subsequences.

**Other families.** The catalog distinguishes a complement lookup from ordered cursors, a monotonic deque from a FIFO queue, a boundary stack from a monotonic stack, pointer rewiring from value copying, traversal from BST order, heap selection from a binary search on feasible answers, and backtracking with undo from a greedy exchange. These are selected examples. The table below exposes the remaining provisional coverage.

## Learning coverage by family

Counts show **placements / distinct addresses / individually reviewed addresses**. Primary and secondary membership overlap. Unknowns are outside the family counts. All eight graph and DP family rows have individual reviews for their assigned addresses. This says nothing about unassigned tasks in those sections.

Columns in order are recognition, blind entry, invariant, constraints, brute-force baseline, optimization, complexity, misconception, transfer, repair, delayed revision, interview explanation and technical verification. Cells describe dedicated assessment support. Ordinary links, notes, solved flags and the four separate timed cases receive no pack credit.

- **Y** means explicit support in the new two-stage flow. Fixed checks cover the result and approach. **P** means written or spoken prompt with reference guidance and human self-review. **F** means a different authored context with a locked first response.
- **C** means contextual support through a named exercise, choices, hints or explanation. **R** means partial reference guidance, with no separate elicitation. **T** means a held-out changed-constraint check under the existing anchor. Its three seeds do not count as three unfamiliar exercises. **A** means scheduled self-rated recall on that occurrence.
- **V** means fixed C++17 verification for this pack. **—** means no dedicated mechanism credited. A row with all dashes still has normal external practice and revision.

| Family | Counts | Rec | Blind | Inv | Limits | Brute | Opt | Cost | Error | Transfer | Repair | Delay | Explain | Verify |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Arrays and hashing | 98 / 71 / 21 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Two pointers | 64 / 41 / 11 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Sliding window | 33 / 31 / 5 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Prefix sums | 14 / 11 / 5 | Y | Y | P | Y | P | P | P | Y | F | Y | F | P | V |
| Binary search | 62 / 44 / 8 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Linked lists | 71 / 49 / 3 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Stack and monotonic stack | 51 / 35 / 7 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Queues and deques | 34 / 24 / 8 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Trees and BSTs | 115 / 81 / 14 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Heaps and priority queues | 35 / 28 / 11 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Backtracking | 42 / 33 / 7 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Greedy decisions | 60 / 48 / 10 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Graph traversal | 71 / 54 / 54 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Topological ordering | 14 / 10 / 10 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Union-find | 23 / 18 / 18 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Shortest paths | 28 / 24 / 24 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Minimum spanning trees | 5 / 3 / 3 | Y | Y | P | Y | P | P | P | Y | F | Y | F | P | V |
| Dynamic programming | 115 / 90 / 90 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Knapsack | 15 / 11 / 11 | C | — | R | C | — | R | R | C | T | C | A | — | V |
| Subsequences | 13 / 12 / 12 | Y | Y | P | Y | P | P | P | Y | F | Y | F | P | V |
| Intervals | 13 / 13 / 5 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Tries | 16 / 14 / 3 | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Bit manipulation | 33 / 32 / 10 | — | — | — | — | — | — | — | — | — | — | — | — | — |

**Completion ledger.** 13 of 23 families now have dedicated material. Ten retain the [earlier contextual packs](sprint-batch-08.md). Three have neutral entry, distinct transfer and fresh delayed work. Ten lack a dedicated pack. Twenty families still lack the new uncued sequence. Repeated exposure, self-reported help and familiarity outside CareerOS limit interpretation even for the new cases.

## Three new packs and technical basis

MST addressed the confirmed route-versus-network error. Subsequences filled a DP gap where a state that gets the length right can lose the objective. Prefix sums provide a foundational counterexample to applying a window on signed data. Each pack has one case per phase. The following describes the review method without publishing inputs, expected numbers or option keys.

| Family | Material change across the three cases | Independent check |
| --- | --- | --- |
| Minimum spanning trees | One-time shared infrastructure costs, choice of supply and a changed payment rule. The repair uses cuts, connectivity and a counterexample to paying for shortest routes. | [Princeton cut property](https://algs4.cs.princeton.edu/43mst/) and [Kruskal](https://cp-algorithms.com/graph/mst_kruskal.html). Model optional suppliers as priced links to one extra vertex. A free link leaves two paid components in a spanning tree. Compare all connected subsets with greedy joins, including ties and disconnection. |
| Subsequences | Strict order with duplicates, a score that competes with length and order shared by two streams. The interview asks which history a compressed state loses. | [Minimum tails and endpoint recurrence](https://cp-algorithms.com/sequences/longest_increasing_subsequence.html) and [MIT sequence DP](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2008/1986024fc785732d48dc2e8d3780df1b_lec20.pdf). Enumerate subsequences, compare weighted endpoint DP and check order in a second stream independently. |
| Prefix sums | Counting signed blocks, maximizing a balanced span and accumulating inclusive updates. The learner distinguishes multiplicity, extremal position and endpoint effects. | [Prefix differences](https://usaco.guide/silver/prefix-sums) and [Competitive Programmer’s Handbook, difference arrays](https://classesarchive.usaco.guide/CPH.pdf#page=103). Scan every subarray against cumulative lookups. Compare literal daily additions with reconstructed totals. |

[Fixed C++17 oracles](../scripts/mixed-cases.cpp) reproduced all nine numeric outputs. The cross-checks enumerate 729 four-vertex graphs with each edge absent or at one of two prices, both with and without the payment change. They also check all 729 length-six ternary sequences for span queries and weighted chains. This bounds the tested inputs. It does not prove every implementation or every valid alternative. The [application tests](../tests/dsa-patterns.test.ts) check all 27 choice decisions, including questions with two valid selections. Existing ten reference programs passed 52 sample and boundary fixtures. No learner code is executed.

## Independent responses and private assessment material

1. [Mixed practice](../src/components/MixedPractice.tsx) opens outside the topic sidebar, with no family name, filter, answer options or hint. The server shuffles each three-case phase. The first active response contains only revision, completed count, phase, stage and prompt. The learner cannot choose a future case ID.
2. Before seeing choices the learner saves an integer and a plan covering a simple baseline, limiting constraint, invariant or recurrence, structure, competitor, cost and edge case. Confidence and assistance are recorded separately. Draft recovery uses the local workspace and revision. Server writes check the expected revision and operation fingerprint. The first prediction remains locked when the learner compares strategies.
3. After the comparison the server returns that case’s recognized strategies, worked reasoning, cost, common error, repair and interview prompt. Review reads a completed case. It cannot generate a new first response. A retry of the same accepted operation preserves its result. An outdated or changed save cannot replace the first response.
4. Three transfer cases follow the recognition round. Three more open 168 hours after the sixth comparison. Recognition, transfer and delayed totals exclude reported help from independent matches. Fixed grading checks the integer and selected approach only. Original reasoning stays available for comparison. The single nine-case edition is finite. Prior outside exposure and inference from previously seen cases cannot be ruled out.

The [server state machine](../src/api/dsaChallenge/deck.ts) and authored feedback are excluded by the [private module guard](../scripts/private-assessments.ts). Development source and raw feedback requests returned 403. An unfinished review returned 404. A race on the same Mongo revision produced one 200 and one 409. No exercise order, authored key or private reasoning appears in the general theory listing. The owner’s private recovery export necessarily contains the saved order and responses. Treat it as private. No answer bank is embedded in the recovery record.

## Mistakes, Tutor and revision

The existing 16 enhanced Set 1 occurrences keep optional quick reflection. [Attempt categories](../src/api/attempt.ts) preserve every existing label and add unsuitable algorithm, incorrect state definition, incorrect transition, time complexity, space complexity and premature exposure. Pattern recognition, constraints, invariant, boundaries, implementation, time management and hint use remain distinct. A confirmed label provides a concrete follow-up. A verdict alone creates no diagnosis. Declaring early exposure excludes an otherwise independent report from the independent tally. Corrections use the existing edit history.

The [Tutor](../src/api/tutor/engine.ts) uses reviewed conditions where available. A recurring confirmed error across separate attempts can trigger a focused repair when evidence still warrants practice. Two transition labels on Edit Distance suggested House Robber. One did not, and a similarly named occurrence in another topic was skipped. A repeated traversal error offered Number of Islands. Historical solved and shaky flags retain their meaning. A legacy due date survives without any modern attempt. Missing evidence supplies no negative grade.

Mixed work has its own continuation, last-miss review and delayed reminder in Tutor, DSA Intelligence and Revision. Viewing feedback, checking off a plan or marking confidence cannot establish mastery. The mixed checks leave ordinary schedules, challenge history, solved flags and provider achievements alone. The new reminders use a fixed interval. Tutor ranking and the selected budget still affect which card appears first.

## Reproduction and verification

All results below are local. Browser checks used authenticated synthetic accounts in Chrome 158 on macOS. The mixed run used a 1366 × 900 light viewport and a 390 × 844 dark touch viewport with reduced motion. The latter is mobile emulation. The wait was simulated by shifting timestamps eight days in the isolated memory fixture. A separate fixed-clock test rejected entry one millisecond early and accepted it at seven days.

| Check | Observed result |
| --- | --- |
| `npm test` with disposable MongoDB 8.2.6 replica | **251 passed, zero failed or skipped**, 50.59 seconds. Includes the 240 baseline and 11 additional tests, plus extended recovery fixtures. |
| `npm run lint`, `npm run typecheck`, `npm run content:check`, `npm run verify:dsa` | Passed. Both TS configurations, 215 objective routes, exact CSV comparison, 10 existing packs and three new packs. |
| `npm run build`, `npm run theory:build`, `git diff --check` | API TypeScript compilation, workspace production build, standalone production build and tracked whitespace checks passed. |
| `node --import tsx docs/verification/batch-13-artifacts.mjs` | 84 workspace files and 15 standalone files scanned. Nine mixed prompts, choices, worked explanations, complexity and repair strings withheld. Eight private Java cases and 223 protected rubric checks passed. Deliberate private import rejected before emission. |
| [Mixed browser](../tests/dsa-mixed-browser.mjs) | Both widths passed five MST placements, excluded false positives, shortest path details, misleading SCC and unverified drill-downs. Tested neutral payload, keyboard, reload, aborted save, retry, locked first response, incorrect and accepted choices, assisted case, Tutor review, delayed Revision link, nine checks and final saved review. No uncaught page errors. |
| Accessibility | Automated axe checks returned zero violations in the tested map and mixed regions at both widths, including prediction, comparison, feedback and waiting. No page overflow detected. Keyboard submission worked. Screen reader and physical-device evaluation remain open. |
| [DSA evidence](../tests/dsa-evidence-browser.mjs) and [Problems](../tests/problems-browser.mjs) | Desktop and mobile Quick Log, practice evidence, retry, refresh, conflict, session loss, follow-up and both existing challenge flows passed. Three automated input actions for Quick Log. Desktop, tablet and mobile Problems checks passed with combined filters, stars, editor and offline note recovery across Chrome restart. No personal timing claim. |
| [Tutor browser](../tests/tutor-browser.mjs) | First run reached the correct Java route and timed out on a caption belonging to the prior visual preview. The test now verifies that exact visible caption before leaving Tutor and checks the selected concept, visible film SVG, cart question and active code after navigation. Two consecutive reruns passed with unchanged timeout, including the delayed read, 503 and retry. This separate stale assertion leaves the original Batch 15 timeout unexplained. |
| [Development launcher](../tests/legacy-launcher.mjs) | Two starts and shutdowns on a temporary checkout passed. Version 3 handshake, persistent authenticated login, forced compiler failure and recovery, Set 4, historical confidence, unresolved activity, note edit, competing predictions, backup inclusion and restart persistence passed. |

### Actual Chrome captures

These element screenshots omit unrevealed answers and personal data.

| View | Desktop | Mobile |
| --- | --- | --- |
| Corrected MST drill-down | [1366 px](images/sprint-batch-19b/mst-1366.png) | [390 px](images/sprint-batch-19b/mst-390.png) |
| Neutral entry | [1366 px](images/sprint-batch-19b/start-1366.png) | [390 px](images/sprint-batch-19b/start-390.png) |
| Waiting for delayed practice | [1366 px](images/sprint-batch-19b/progress-1366.png) | [390 px](images/sprint-batch-19b/progress-390.png) |

![Desktop pattern drill-down](images/sprint-batch-19b/mst-1366.png)

![Mobile neutral entry](images/sprint-batch-19b/start-390.png)

## Data preservation and release scope

Classification reads only curriculum metadata. No Atlas mutation test, migration, original recovery artifact change, deployment or push was performed. The previously reported 1,288 records across eleven collections are inherited evidence. This batch made no fresh comparison to live Atlas. The temporary loopback replica shut down cleanly.

Mixed practice stores one bounded `dsa.mixed@1` record in the existing versioned assessment collection alongside theory progress. General theory writes reject the edition. Backup v5 requires `dsa-mixed-v1` when this record exists. Use the current or a compatible newer reader. [Recovery tests](../tests/legacy-recovery.test.ts) restored synthetic historical data together with a Java pilot and a mixed response at 3,799,999, 3,800,000 and 8,000,000 bytes, including rollback on a late collision and zero additions on a second apply. Malformed orders, early delayed responses and a missing feature marker were rejected. Large recovery stays on the existing direct path. No new dependency, subscription, provider scraping, submission connector or in-product judge was introduced.

## Remaining decisions and next DSA brief

The [59-requirement register](careeros-original-requirements-matrix.md) records previous status, change, verification, limits and owner gate. The [sequence update](careeros-remaining-completion-roadmap.md) assigns 19B to independent DSA work and defers the originally numbered Core Java packets. The [four 19A lessons](sprint-batch-19a-visual-learning-pilot.md) still await owner feedback. No broader visual rollout occurred. Retain the Git merge regression, limited company provenance, short-budget interview deadline defect and historical mobile timeout.

**Next bounded assignment · remaining 22A plus 22B.1.** Verify the unresolved graph destinations and four difficulty conflicts from the ledger. Then review the outstanding Arrays and hashing and Two pointers addresses with source-level rationale, sharing a single decision for repeated links. Keep ambiguous destinations unknown. Add uncued lookup and endpoint cases beside Prefix sums. Require evidence for why endpoint movement is valid, a counterexample when a sign assumption fails, a genuinely changed transfer problem and a separate delayed case. Reuse the server disclosure boundary and external solve workflow. Verify against small exhaustive C++17 oracles, conflicting saves, protected builds, disposable restore and two browser widths. Ask the owner to explain the invariant before choices, return from an external solve and repeat on a fresh case after a week. Report actual results and missing observations separately.
