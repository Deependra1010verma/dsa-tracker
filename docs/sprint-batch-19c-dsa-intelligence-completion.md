# CareerOS Batch 19C · DSA learning and evidence

14 December 2026 · Local engineering verification complete · Owner learning review open

**Start here.** From the repository root run `npm run dev:workspace`. Use the origin printed by Vite if the port changes. For an uncued trial open [Mixed practice](http://localhost:5173/#dsa/mixed) before reading the technical tables. Choose **Open full rotation**. Save a genuine prediction and plan, compare approaches, explain your decision aloud and stop when your time is up. Each first save is permanent. Existing short rounds can expand after a comparison, at the waiting screen or on completion.

| Owner route | What to try |
| --- | --- |
| [DSA Intelligence](http://localhost:5173/#dsa) → Pattern knowledge map | Open Guided practice for a family, make a prediction, expand the trace and explain the invariant. Browse its placements and inspect the evidence and uncertainty. |
| Selected occurrence → Practice | Solve on the provider in another tab. Return to this occurrence for Quick log or start the timer before leaving. Save notes and code in the existing workspace. Use Revisit to schedule a problem review. |
| [Study Tutor](http://localhost:5173/#tutor) | Select DSA. Inspect a return or repair suggestion and its evidence. The mixed link opens a neutral route. |
| [Revision](http://localhost:5173/#revision) | Check the separate mixed return time. Try a fresh delayed case and compare the reasoning after feedback. |
| [Timed interview](http://localhost:5173/#dsa/interview) | The four existing timed cases remain a separate rehearsal. |

## Completion ledger

| Checkpoint | Engineering result | Still open |
| --- | --- | --- |
| A · Classification and identity | Reconciled [all 938 placements](verification/batch-19c-placements.csv) against [19B](verification/batch-19b-placements.csv). 409 more address decisions supported. | 91 withheld, 27 identity warnings including seven withheld. |
| B · Ten missing packs | Ten guided traces and 30 original protected cases, with feedback, repair and interview prompts. | Human review of explanations and solving. |
| C · Thirteen existing packs | Ten linked packs kept contextual, 30 additional uncued cases for those families, three earlier mixed packs retained with separate guides. | One fresh case per family per phase. No infinite unseen bank. |
| D · Practice and mistakes | Optional 69-case rotation, recovery, immutable responses, optional retries, Quick log and targeted remediation. | Measure real provider returns and reflection effort. |
| E · Tutor and revision | Due, unfinished, assisted and missed work, repeated labels and short session estimates. | Evaluate actual pacing. Keep 24B and 24C separate. |
| F · Verification | 260 passing tests, C++17, content audits, builds, Chrome, accessibility checks and isolated MongoDB restore. | Independent release audit and learner outcomes. |

The [59-requirement matrix](careeros-original-requirements-matrix.md) and [completion roadmap](careeros-remaining-completion-roadmap.md) preserve earlier status gates. Background is in the [18 audit](sprint-batch-18-original-vision-audit.md) and [19B report](sprint-batch-19b-dsa-pattern-intelligence.md).

## Catalog and review evidence

The [audit](../scripts/audit-patterns.ts) reads immutable seeds only. Set 1 has 542 placements, Set 2 has 183 and Set 3 has 213. All 938 placement keys are distinct. They normalize to 721 provider addresses, including 173 repeated groups, 75 groups with title variations and four with conflicting difficulty. An address identifies the linked exercise for teaching. Each occurrence retains its own history.

| 19B to address v2 | Addresses | Placements |
| --- | ---: | ---: |
| Earlier individual review retained | 221 | 305 |
| Provisional to curriculum-supported review | 346 | 453 |
| Provisional to withheld | 4 | 5 |
| Unverified to public provider-supported review | 63 | 78 |
| Unverified and still withheld | 87 | 97 |
| **Total** | **721** | **938** |

**630 individually assessed addresses cover 836 placements. Zero remain provisional. 91 addresses covering 102 placements remain explicitly unverified.** Of these, 64 addresses and 72 placements need destination or requirement confirmation. Another 27 addresses and 30 placements lack a defensible fit in the existing taxonomy, including specialized range structures, string matching and arithmetic. The four former provisional decisions withdrawn are GFG doubly linked list introduction, matrix rotation and LintCode 919 and 920. No family credit is awarded for withheld rows.

[Address decisions](../src/api/dsaChallenge/catalogV2.ts) and the [classifier](../src/api/dsaChallenge/classification.ts) stay separate from learner documents. Each supported row records the primary strategy, secondary options where applicable, foundation, technique, relevant condition, invariant or rationale, alternative, time and auxiliary space, support and uncertainty. Costs refer to the specified approach. Variables such as h, k and u denote height, the task parameter and distinct keys respectively. Expected hashing costs depend on the key distribution. Provider identity comes from the normalized URL. Shared titles and syllabus positions carry no matching authority.

The 346 decisions use exercise-specific seed explanations and algorithm analysis. The 221 earlier decisions retain their prior evidence. Neither group received a fresh external statement confirmation in this batch. The 63 public-source rows cover 47 GeeksforGeeks and 16 LeetCode addresses. The CSV gives the exact provider URL, seed location or earlier inventory. Publicly indexed statements and examples can lag a provider change. An article on a similar task alone cannot establish what a different practice URL requires. No restricted statements, submissions or editorial code were imported.

### Owner decision list

The 27 address-level warnings span 53 placements. Twenty reviewed destinations have 44 placements, seven withheld destinations have nine. The warning travels with all placements at that address, including correctly named duplicates. A warning is a prompt to check the intended task. It does not prove which lesson the author meant. **No link, title, problem ID or saved work was migrated.** Before changing an item, compare its saved code, notes and intended output. Preserve the existing key and history. When two different tasks are wanted, propose a separate occurrence and leave the old one intact.

| Address or placement | Interpretation and proposed decision |
| --- | --- |
| Sort by Second Value → [Sort an Array](https://leetcode.com/problems/sort-an-array/) | Relabel the destination as integer sorting if that was intended. Keep pair-key sorting separate. |
| Count Vowels → [Vowels of All Substrings](https://leetcode.com/problems/vowels-of-all-substrings/) | Specify the substring contribution objective or propose a different single-pass counting exercise. |
| Sum at Odd Levels → Even Odd Tree | Label the parity and ordering check. Preserve level sums separately. |
| Strongly Connected Components → Critical Connections | Label the linked undirected bridge problem. A directed SCC lesson needs its own verified link. |
| Pair in STL → Two Sum, circular matching → Valid Palindrome | Keep index retrieval and normalized palindrome checking as provider labels. Split language basics and rotation matching if intended. |
| Euler Circuit → Reconstruct Itinerary, 0/1 Knapsack → Target Sum | Identify the lexical trail and signed assignment count. Preserve circuit and generic subset teaching as separate goals. |
| Flatten BST → Flatten Binary Tree to Linked List, K Largest Elements → Kth Largest | Confirm preorder versus sorted order, and one rank versus a collection, before approving a label. |
| BST Traversals → BST Iterator, Morris Traversal → Binary Tree Inorder Traversal | Name the required interface or output. Keep implementation techniques as teaching aliases. |
| Kruskal and Prim → Min Cost to Connect All Points, Dijkstra → Network Delay Time | Retain independently editable placements. Display the common objective alongside the technique alias. |
| LeetCode and GFG Number of Islands | Keep static components and online activations distinct. Label the update model in each placement. |
| [Children Sum Parent](https://www.geeksforgeeks.org/problems/children-sum-parent/1), [Circular Linked List](https://www.geeksforgeeks.org/problems/circular-linked-list/1) | Use check-only labels. Changing tree values or exchanging list endpoints requires separate references. |
| [Next Greater](https://www.geeksforgeeks.org/problems/next-greater-element/1), minimum and maximum in an array | Add circular semantics to the former. Confirm whether the latter needs both extrema before changing the minimum-only title. |
| [Sum of first n terms](https://www.geeksforgeeks.org/problems/sum-of-first-n-terms5843/1), factorials up to n | Confirm the cube series versus integer sum, and a list versus a single factorial. Retain both as unknown. |
| Doubly linked list introduction, deletion and reversal, matrix rotation | Confirm circularity, whether deletion is required and the rotation distance. Hold all three. |
| Rotten Oranges and Steps by Knight | Check the [different suffixed practice URL](https://www.geeksforgeeks.org/problems/rotten-oranges2536/1) and [knight article](https://www.geeksforgeeks.org/dsa/minimum-steps-reach-target-knight/) against the original exercises. No redirect equivalence established. |

The four Easy/Medium disagreements affect [leaf count](https://www.geeksforgeeks.org/problems/count-leaves-in-binary-tree/1), [tree size](https://www.geeksforgeeks.org/problems/size-of-binary-tree/1), heap height and doubly linked list introduction. Retain the local difficulty of each placement until the owner decides whether it represents course difficulty or a provider rating.

## Learning coverage by mechanism

Counts include secondary membership, so columns overlap across families. Guided means a worked example with intuition, a simple baseline, optimization and an oral prompt. Provider practice opens a reviewed primary occurrence without an identity warning. Linked means an original named contextual challenge. Each of the final three columns counts a different protected case. The named checks and their three wording seeds add no uncued cases.

| Family | Placements / addresses | Guide | Provider | Linked | Recognition | Transfer | Delayed |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| Arrays and hashing | 105 / 77 | 1 | yes | 0 | 1 | 1 | 1 |
| Two pointers | 71 / 47 | 1 | yes | 0 | 1 | 1 | 1 |
| Sliding window | 34 / 32 | 1 | yes | 1 | 1 | 1 | 1 |
| Prefix sums | 18 / 15 | 1 | yes | 0 | 1 | 1 | 1 |
| Binary search | 66 / 48 | 1 | yes | 1 | 1 | 1 | 1 |
| Linked lists | 76 / 53 | 1 | yes | 0 | 1 | 1 | 1 |
| Stack and monotonic stack | 66 / 48 | 1 | yes | 0 | 1 | 1 | 1 |
| Queues and deques | 47 / 33 | 1 | yes | 0 | 1 | 1 | 1 |
| Trees and BSTs | 144 / 103 | 1 | yes | 1 | 1 | 1 | 1 |
| Heaps and priority queues | 41 / 33 | 1 | yes | 0 | 1 | 1 | 1 |
| Backtracking | 43 / 34 | 1 | yes | 0 | 1 | 1 | 1 |
| Greedy decisions | 63 / 51 | 1 | yes | 1 | 1 | 1 | 1 |
| Graph traversal | 71 / 54 | 1 | yes | 1 | 1 | 1 | 1 |
| Topological ordering | 14 / 10 | 1 | yes | 1 | 1 | 1 | 1 |
| Union-find | 23 / 18 | 1 | yes | 1 | 1 | 1 | 1 |
| Shortest paths | 28 / 24 | 1 | yes | 1 | 1 | 1 | 1 |
| Minimum spanning trees | 5 / 3 | 1 | yes | 0 | 1 | 1 | 1 |
| Dynamic programming | 116 / 91 | 1 | yes | 1 | 1 | 1 | 1 |
| Knapsack | 16 / 12 | 1 | yes | 1 | 1 | 1 | 1 |
| Subsequences | 13 / 12 | 1 | yes | 0 | 1 | 1 | 1 |
| Intervals | 11 / 11 | 1 | yes | 0 | 1 | 1 | 1 |
| Tries | 16 / 14 | 1 | yes | 0 | 1 | 1 | 1 |
| Bit manipulation | 36 / 35 | 1 | yes | 0 | 1 | 1 | 1 |

The first ten rows of the technical table below were the missing packs. The other ten already had a named exercise. The linked problem title, choices and topic can guide the learner, so those checks now explicitly say contextual and stay out of the Tutor independent-check total. Their existing transfer variants, solutions, events and eligibility survive. The original nine [19B mixed cases](../src/api/dsaChallenge/mixedFeedback.ts) remain on their fixed identities. Minimum spanning trees uses a cut argument and connectivity constraints, Subsequences separates ordering, score and ties, and Prefix sums changes the query and update model. All three now have separate worked guides. Their earlier numeric and option checks ran again.

### How a session progresses

1. In [guided practice](../src/components/PatternGuide.tsx) predict a small trace, reveal the explanation, then open a reviewed occurrence or practice explaining the invariant. No grade is issued for reading. A decision made with outside help must be reported as assisted.
2. The [mixed route](../src/components/MixedPractice.tsx) starts with a neutral heading and a prompt. Record an integer, baseline, bottleneck, decisive condition, invariant, rival approach, time, space and breaking input in the plan. Only nonempty reasoning is enforced. The initial confidence and help flags are locked with that save.
3. Compare three strategies only after saving. Asking for a hint records assistance before disclosing the lesson. A submitted comparison releases the trace, valid options, complexity, targeted repair and an interview prompt. The integer and selected strategy are the two fixed checks. The explanation and code require separate review.
4. [Scheduling](../src/api/dsaChallenge/deck.ts) persists the current draw. A matched unassisted decision normally leaves two intervening checks before transfer. Help or a miss normally leaves five. The gap is a preference when other work is available. A delayed case has a hard seven-day gate from its transfer. Due cases take priority at a new draw. The nine-case edition retains the original six-check group gate. Expanding preserves first responses, comparisons in progress and prior exposure.
5. Confidence alone cannot advance the schedule. A replay cannot replace the first result. Up to five optional follow-ups per checked case retain confidence and optionally a revised number and explanation. A retry with reasoning clears the immediate Tutor reconstruction prompt without awarding a new independent pass. Availability is separate from every existing problem revision date.

The [Tutor](../src/api/tutor/engine.ts) respects session time and subject filtering. It can suggest a five-minute review or pending comparison, a ten-minute mixed decision or a fifteen-minute targeted repair. It considers due recalls, solved and historical shaky status, recent practice and prior attempts. Missing new evidence does not reset older progress. The latest missed or assisted mixed decision points back to its own feedback. A due case or pending comparison can take precedence. There is no general difficulty estimate for the learner.

### Mistakes and provider practice

The [22 optional categories](../src/api/attempt.ts) remain learner-confirmed. Each latest label edit counts once per attempt. Two or more occurrences of the same label on separate attempts can generate a stronger Tutor repair while the weakness remains current. Repair receives a six-point ranking adjustment. One isolated label retains its local explanation. Dismissal removes the current label from recurrence. A wrong verdict creates no diagnosis.

[Family prompts](../src/api/dsaChallenge/repair.ts) ask for a lost window boundary, a two-candidate search trace, a greedy counterexample, a graph direction, or the difference between a route and a connection cost. State definition, transition and base-case labels ask different questions. Complexity repairs include the catalog bound when supported. Identity warnings take priority over address-specific cues. Confirmed early solution exposure excludes the attempt from unassisted counts. The tests compare repeated, single and absent labels and exercise prerequisite recommendations.

Quick log is untimed. Start attempt retains the timer and existing lesson field outside the pilot. For compatible timed outcomes use **Add external report**. Optional evidence includes verdict, hint count, confidence, approach, implementation, edge cases and reflection. Manual verdicts have learner provenance. Saving a report does not set solved status, infer a mistake, schedule a review or produce an external achievement. Use the ordinary problem status and notebook controls for those separate actions. No learner code runner, judge, scraping or paid integration was added.

## Technical evidence for each new case

Author-only [C++17 checks](../scripts/rotation-cases.cpp) compare independent numeric calculations to the [server-only authored material](../src/api/dsaChallenge/rotationFeedback.ts) in fixed triples. Each cell below identifies the oracle for one case. The last column records the main condition or counterexample to review. The authored entries contain each prompt, choices, accepted alternatives, derivation, bounds and repair. Keep this table and source out of an uncued learner session.

| Family | Recognition oracle | Transfer oracle | Delayed oracle | Key assumption or check |
| --- | --- | --- | --- | --- |
| Arrays and hashing | Enumerate equal index pairs | Enumerate complementary pairs | Compare permutations directly | Count repeated positions and preserve multiplicity. |
| Two pointers | Test all length pairs | Exhaust legal matchings including skips | Insert magnitudes into a set | Monotone inputs, inclusive tolerance, widen before absolute value. |
| Linked lists | Reverse vector subrange | Walk until repeated identity | Index the split directly | Reconnect both ends, distinguish entrance from collision and handle odd length. |
| Stack and monotonic stack | Scan each suffix | Enumerate bars over every width | Paint nested execution intervals | Strict ties, minimum height and ownership of elapsed time. |
| Queues and deques | Count all timestamp pairs | Scan every fixed-width group | Simulate individual print turns | Include lower boundary, evict expired indices, stop on target turn. |
| Heaps and priority queues | Sort all observations | Flatten and sort feeds | Re-sort each prefix | Equal ranks survive, exhaust feeds, use lower median. |
| Backtracking | All permutations | Subset masks deduplicated by values | Enumerate coordinate triples | Restore resources across siblings, skip equivalent branches, forbid cell reuse. |
| Intervals | Count occupied unit cells | Exhaust subsets of integer instants | Peak occupancy by cell | Half-open versus closed bounds. For integer endpoints a hit can slide to the earliest ending covered window. |
| Tries | Filter dictionary by prefix | Filter by exact length and fixed positions | Try every stored ID | Terminal versus prefix, one-symbol wildcard, high bits dominate. |
| Bit manipulation | Count parity per flag | Count singleton frequencies | AND every integer in range | Unsigned shifts, a separating bit and common high prefix. |
| Sliding window | All spans with a bounded alphabet | All spans meeting multiplicities | Sum each nonempty span | Counts matter, signed inputs can break a shrinking rule, test zeros. |
| Binary search | All permitted partition cuts | All site triples | Direct closed-range count | Preserve order, reverse feasibility direction for spacing, retain ties. |
| Trees and BSTs | All-pairs distances | Check each rooted inorder sequence | Sort all keys | Edges versus nodes, ancestor range and one-based rank. |
| Greedy decisions | All passenger orders | Exhaust task order prefixes | Simulate every starting index | Two-person cap, equal rewards without releases, zero balance is allowed. |
| Graph traversal | Recursive flood fill | Distances to both seeds | Count incoming reachability via closure | Orthogonal neighbors, missing link, directed reachability. |
| Topological ordering | Exhaust feasible serial prefixes | Enumerate dependency path durations | Count valid orders | Blocked descendants, parallel predecessors and simultaneous ready tasks. |
| Union-find | Count reachability classes | Recount after every activation | Filter roads afresh per budget | Redundant joins, duplicate activation and strict thresholds. |
| Shortest paths | All-pairs additive closure | Enumerate permitted itineraries | Minimax closure | Nonnegative costs, layer isolation and maximum edge versus sum. |
| Dynamic programming | Enumerate block counts | Exhaust legal daily actions | All cut permutations | Exact length, cooldown and cost of the current piece. |
| Knapsack | Enumerate subsets | Enumerate denomination counts | Enumerate dual-budget subsets | Single use, unlimited combinations and independent budgets. |

Eight new cases accept two strategies. Additional executable comparisons cover frequency versus run counting, union and capacity sweeps, exact sums across all 243 five-element arrays over 0–2 and targets 0–10, diameter, component counting, bottleneck connectivity and block exchange versus recurrence for lengths 1–200. The [19B oracle](../scripts/mixed-cases.cpp) checks the earlier nine results. All 207 offered choices were exercised against their declared acceptance sets. That tests grading consistency. Small-instance oracles do not prove every asymptotic bound or establish that an open-ended explanation is correct.

Reference checks for the teaching arguments include [ordered endpoints](https://usaco.guide/silver/two-pointers), [minimum queues](https://cp-algorithms.com/data_structures/stack_queue_modification.html), [cycle entrance](https://cp-algorithms.com/others/tortoise_and_hare.html), [binary boundaries](https://cp-algorithms.com/num_methods/binary_search.html), [union length](https://cp-algorithms.com/geometry/length-of-segments-union.html), [disjoint sets](https://cp-algorithms.com/data_structures/disjoint_set_union.html), [breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html), [topological order](https://cp-algorithms.com/graph/topological-sort.html), [nonnegative shortest paths](https://cp-algorithms.com/graph/dijkstra.html), [bit operations](https://cp-algorithms.com/algebra/bit-manipulation.html) and [knapsack update order](https://cp-algorithms.com/dynamic_programming/knapsack.html).

## Evidence protection and data integrity

* The [API](../src/api/dsaChallenge/mixedRoutes.ts) authenticates reads and writes and sets private, no-store caching. An unseen full-rotation response has only revision, completed count, total, phase, prompt and stage. No case ID, topic, answer, candidates or complexity travels with it. Named guides are separate teaching content with no association to the current draw. A premature review is rejected.
* The first save stores reasoning, number, confidence, declared help and timestamp. Hint access is available only afterward. The comparison timestamp records server release of feedback, including when the network loses its response. It cannot prove the learner read the page. First responses and exposure survive a retry. Compare-and-replace uses the prior revision. Two competing submissions produced one success and one conflict. Changed-payload retries, invalid reflection and impossible prerequisite order are rejected.
* Normal grade projections omit author references until feedback. Private files, fixtures, tests, documentation and compiled API output are excluded from the development frontend. Source, raw and URL requests against protected modules were denied. A deliberately private browser dependency failed the build check. A person with checkout or database access can inspect private content. Backups preserve internal order for restoration. They are private operator artifacts, not a learner endpoint for hints.
* Version 5 retains the nine-case marker and adds `dsa-rotation-v1` and `external-report-v1` when needed. Validation rejects missing required markers and checks phase, history and chronology. Existing editions keep their earlier semantics. Use the current reader for new backups. Checksums detect changes but do not authenticate a maliciously rewritten backup.
* Only disposable memory and generated loopback MongoDB 8.2.6 replica databases were used. [Recovery tests](../tests/legacy-recovery.test.ts) combine 14 historical topics, four shaky problems, 24 activities referencing 19 absent IDs, Java transfer, expanded mixed evidence, hint, retry and a manual report. Exact comparison, late duplicate rollback and zero-add repeat restore passed at **3,799,999**, **3,800,000** and **8,000,000** bytes. The largest requires the higher direct limit. Browser and direct recovery checks ran separately in the suite.
* No connection to original Atlas was needed. No mutations or fresh count of the earlier 1,288 learner records were performed. Independent recovery artifacts and seed documents remain untouched. No push or deployment.

## Verification and screenshots

| Gate | Local result |
| --- | --- |
| `npm test` on disposable replica | **260 passed, 0 failed, 0 skipped, 0 cancelled**. 251 baseline plus nine new tests. A new assertion initially omitted the server-generated provenance. Corrected it to require the exact self-reported evidence object. Two complete green runs followed. |
| `npm run lint`, `npm run typecheck`, `npm run content:check` | Passed. Both TypeScript projects, 215 objective routes, both placement snapshots, 23 mixed families and ten contextual packs. |
| `npm run verify:dsa` | Passed C++17 warnings-as-errors compilation, nine earlier and 60 additional numeric checks, plus 52 fixtures across ten linked reference programs. |
| `npm run build`, `npm run theory:build` | API compilation and both production frontends passed. No frontend source maps emitted. |
| [Artifact verification](verification/batch-13-artifacts.mjs) | 85 workspace files and 15 standalone files checked. No matching protected content from 69 mixed cases, eight private Java cases or 223 protected rubrics. |
| [Mixed Chrome](../tests/dsa-mixed-browser.mjs) | 1366 and 390 px, light and dark, reduced motion. Checked five MST placements, shortest paths, conflicting and unknown destinations, 23 guide entries, keyboard start, neutral projections, reload, network abort, retry, help, feedback, revision return and external logging. Scoped axe and horizontal overflow assertions passed. |
| [Evidence Chrome](../tests/dsa-evidence-browser.mjs) | Desktop and mobile passed both linked flows, retry, stale update, session loss and refresh. Three automated Quick log actions reached confirmation in 441 ms on the final run. Human reflection time remains unknown. |
| [Tutor Chrome](../tests/tutor-browser.mjs) | Authenticated desktop and mobile launch, budgets, reorder, pause and resume across devices, retry, expiry, refresh and summary passed. |
| [Problems Chrome](../tests/problems-browser.mjs) | Desktop, mobile and tablet passed bookmark, filter, editor and persistence checks. An interrupted offline note survived browser restart and saved to the same occurrence. |
| [Launcher](../tests/legacy-launcher.mjs) | Two ordinary launches and shutdowns, protocol 4, historical login/navigation, a real compilation failure, automatic restart and offline draft recovery passed. |

The mixed test used Chrome 158.0.8127.109. Each width used the UI for nine legacy cases and the first additional case. The remaining 59 went through authenticated test HTTP requests. Waiting and Revision were checked in the UI after a synthetic clock shift. The 49-of-69 screenshot includes three delayed cases already completed in the original edition. Fresh rotations wait after 46 when completed inside one week. The external popup used a local intercepted response. No provider account, submission or rating was involved. Both widths saved a manual verdict, checked refresh and explicit Revisit scheduling, then saved a timed report with a lesson. These checks cover the portions under CareerOS control. Accessibility coverage is scoped to tested views.

| Synthetic capture | Desktop | Mobile |
| --- | --- | --- |
| mst | [1366 px](images/sprint-batch-19c/mst-1366.png) | [390 px](images/sprint-batch-19c/mst-390.png) |
| guided | [1366 px](images/sprint-batch-19c/guided-1366.png) | [390 px](images/sprint-batch-19c/guided-390.png) |
| start | [1366 px](images/sprint-batch-19c/start-1366.png) | [390 px](images/sprint-batch-19c/start-390.png) |
| progress | [1366 px](images/sprint-batch-19c/progress-1366.png) | [390 px](images/sprint-batch-19c/progress-390.png) |
| rotation | [1366 px](images/sprint-batch-19c/rotation-1366.png) | [390 px](images/sprint-batch-19c/rotation-390.png) |
| return | [1366 px](images/sprint-batch-19c/return-1366.png) | [390 px](images/sprint-batch-19c/return-390.png) |

## Remaining limits and focused next brief

1. Keep the 91 unsupported addresses visible. Start with the seven withheld identity warnings. Require exact public requirements and an owner decision on affected saved work before proposing a curriculum change. Check all four difficulty disagreements. Re-run both inventories and preserve every key.
2. With the owner, observe five genuine external returns, including an ambiguous duplicate and an interrupted attempt. Record friction, ability to select the right occurrence and time to confirm. Compare one first explanation with an unseen delayed response after the actual interval. Do not reset exposures. Human review should examine a counterexample, invariant, complexity and working external implementation.
3. Keep the four 19A lessons awaiting acceptance and the other 211 objectives deferred. Preserve the 21C.1 Git fixture, 23F company evidence work, the 24B near-deadline 20-minute budget dropping a 30-minute interview and the separate unexplained Batch 15 mobile Tutor timeout in 24C. Passing Chrome today provides no historical root cause.

Engineering coverage does not demonstrate mastery, sustained retention or independent coding gains. Final product acceptance and independent release verification remain open.
