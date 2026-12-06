# DSA curriculum audit and preparation plan

## Catalog and coverage

The catalog contains 938 seed entries and 721 distinct normalized external links. Set 1 contains 542 entries, Set 2 contains 183, and Set 3 contains 213. The difficulty distribution is 265 Easy, 541 Medium, and 132 Hard. The repeated-link distribution includes 137 pairs, 31 triples, three groups of four, one group of five, and one group of six. Six groups repeat within a single set and 167 span multiple sets.

Treat 721 as a reproducible proxy for distinct problems. Some different websites publish equivalent exercises and some different links refer to the same exercise. Conversely, a roadmap entry can use a tutorial link alongside another entry with its own exercise intent. Repeated records were retained so each occurrence keeps its own status, notes, and revisions. [Complete topic, subsection, difficulty, and pattern counts](curriculum-coverage.md)

The tables come from `node --import tsx scripts/curriculum-coverage.ts`. Patterns use the explicit pattern field. Case and surrounding whitespace are normalized. Synonyms remain visible and unlabeled entries have their own row. Pattern counts therefore describe the catalog's labeling coverage. They support targeted inspection of techniques and omit classification guesses for sparse records.

| Set | Strengths | Gaps relevant to this learner |
| --- | --- | --- |
| 1 | Main roadmap with 68 graph and 74 DP entries alongside arrays, binary search, greedy, trees and backtracking. Graph sections cover traversal, topo, union-find, shortest paths and advanced graph work. DP progresses through 1D, knapsack, LIS, LCS, grids, stock, tree/bitmask and advanced sections. | Graph advanced section mixes several difficulty bands and techniques. Some advanced theory and premium references reduce the value of a linear completion target. |
| 2 | Faster structured refresher in binary search, two pointers, core structures and 33 recursion entries. | Lacks dedicated Graph and DP sections. Useful for targeted prerequisite practice before switching to Set 1 or Set 3. |
| 3 | Compact bridge with 29 Graph and 25 DP entries. Good mix of traversal, ordering, paths and grid/subsequence DP. | DP state compression, advanced counting and interval optimization are less explicit than in Set 1. Several subsections are broad. |

## Reference comparisons

| Reference | Representative comparisons and implications |
| --- | --- |
| Striver A2Z | Its broad topic progression is closest to Set 1. Our graph traversal, cycle checks, shortest paths, MST and articulation sections cover corresponding classes of work. Trees, binary search on the answer and DP by state families are present. A weakness is the labeling of advanced items with several techniques under a single section. |
| NeetCode 150 | Use its progression from interfaces and core patterns through graphs, advanced graphs, 1-D and 2-D DP as a sequencing check. The tracker has Number of Islands, Pacific Atlantic, Course Schedule, Redundant Connection, Network Delay Time, Cheapest Flights, House Robber, Coin Change and Interleaving String. Set 2 alone leaves large gaps against this progression. |
| Blind 75 | The compact list is a breadth and retention check. Representative coverage includes Two Sum, Valid Anagram, Longest Substring Without Repeating Characters, Merge Intervals, Number of Islands, Course Schedule, House Robber, Coin Change and Longest Increasing Subsequence. Their presence was checked in the catalog and the narrower track below is an independent selection. |
| LeetCode Top Interview 150 | Common interview fundamentals such as binary search, heaps, trees, graphs and DP provide a breadth benchmark. Representative entries include Evaluate Reverse Polish Notation, Merge k Sorted Lists, Course Schedule, Word Ladder and Edit Distance. The public study-plan page exposes the plan summary. This is a representative mapping without a claimed exact overlap denominator. |

[Striver A2Z](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet) · [NeetCode 150](https://neetcode.io/practice/practice/neetcode150) · [Blind 75 author and list](https://www.techinterviewhandbook.org/best-practice-questions/) · [LeetCode Top Interview 150](https://leetcode.com/studyplan/top-interview-150/)

## Gaps and changes

- **Foundations.** No missing representative core item was found among the spot checks listed above. The practical gap is navigation across repeated entries and the ability to identify prerequisites by topic. Start with traversal, topo, shortest paths and 1D state transitions before the larger advanced groups.
- **Intermediate Graphs.** Added *Number of Ways to Arrive at Destination* (Medium). It isolates equal-distance relaxations and counting, which is a distinct exercise from finding a distance in Network Delay Time or imposing an edge limit in Cheapest Flights. [LeetCode 1976](https://leetcode.com/problems/number-of-ways-to-arrive-at-destination/)
- **Advanced DP.** Added *Smallest Sufficient Team* (Hard). It adds coverage-state compression plus reconstruction of a minimizing set. This complements existing TSP-style visited masks and bitmask BFS. [LeetCode 1125](https://leetcode.com/problems/smallest-sufficient-team/)
- **Remaining.** DAG critical-path scheduling in an explicit exercise, digit-state DP, and applied interval splitting remain candidate extensions after the core pathway. Minimum Cost to Cut a Stick is one verified adjacent interval example. Burst Balloons already exercises interval splitting, which makes a second hard interval exercise lower priority for this learner. [LeetCode 1547](https://leetcode.com/problems/minimum-cost-to-cut-a-stick/)
- **Metadata scope.** Both new canonical links, titles and difficulties were checked at the publishing platform. Prior corrections were reviewed through the earlier audit and the read-only duplicate report. Cross-platform equivalence, each live destination and paid access were outside the representative new check. The catalog had four outstanding shared-link difficulty conflicts at the baseline. [Earlier catalog evidence](engineering-audit.md)

## Suggested practice order

Use Set 1 as the main track with the **Graphs and dynamic programming** study focus. Use Set 3 for a second implementation after the lesson, or Set 2 for prerequisite refresh. For each problem, state the invariant or recurrence, provide time and space bounds, and write a test case that falsifies a tempting incorrect approach. Mark recall confidence after an unaided attempt. Practice at least one due review before starting a new problem on days with backlog.

| Sequence | Focus | Representative exercises |
| ---: | --- | --- |
| 1 | Graph traversal, visited invariants and graph representation | Number of Islands → Rotting Oranges → Graph Valid Tree → Pacific Atlantic Water Flow |
| 2 | Topological ordering, cycle detection and disjoint sets | Course Schedule → Course Schedule II → Redundant Connection → Accounts Merge |
| 3 | Weighted distances, counting and constraints | Network Delay Time → Number of Ways to Arrive at Destination → Cheapest Flights Within K Stops → Min Cost to Connect All Points |
| 4 | DP state and transition discipline | Climbing Stairs → House Robber → Decode Ways → Coin Change → Partition Equal Subset Sum |
| 5 | Grid, subsequence and string DP | Unique Paths → Longest Increasing Subsequence → Longest Common Subsequence → Edit Distance → Interleaving String |
| 6 | Optimization and compressed state | Best Time to Buy and Sell Stock with Cooldown → Maximum Profit in Job Scheduling → Burst Balloons → Smallest Sufficient Team |

The sequence develops transferable patterns for product-company interviews. It does not estimate employer-specific frequency or a hiring outcome. Alternate a new Graph and DP exercise when you can explain both prerequisites. Revisit multiple formulations only when they reveal a different failure mode.

## Workload estimates

Days below are rounded up and assume the stated number of **new exercises** per practice day. Reviews, retakes, rest days, reading, and mock interviews add time. A daily total of two sessions split between one new exercise and one review belongs in the one-new-exercise column.

| Scope | New exercises | 1/day | 2/day | 3/day | 5/day |
| --- | ---: | ---: | ---: | ---: | ---: |
| Focused sequence above | 26 | 26 | 13 | 9 | 6 |
| Set 1 Graph + DP | 142 | 142 | 71 | 48 | 29 |
| All normalized links | 721 | 721 | 361 | 241 | 145 |
| All catalog entries | 938 | 938 | 469 | 313 | 188 |
