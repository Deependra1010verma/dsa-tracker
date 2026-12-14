// Server-only v1. IDs 9 onwards are permanent in recognition, transfer, delayed triples.
import type { Question } from "./mixedFeedback.js";
export const guides = [
  {
    family: "Arrays and hashing",
    lesson:
      "When records can repeat, decide what makes two keys equivalent. Comparing every pair is quadratic. Index the processed prefix by that key and store exactly the count or position future matches need.",
    example:
      "The log reads red, blue, red, green, blue. Which key appeared first among the keys that occur only once?",
    answer:
      "Green. Count occurrences in one pass, then scan the original order for the first count of one. A set of seen keys would discard frequency.",
    interview:
      "Explain the key, what a collision means, and expected versus worst-case lookup time.",
  },
  {
    family: "Two pointers",
    lesson:
      "When sorted order rules out many partners at once, prove which endpoint can move. Trying all pairs costs quadratic time. Maintain that every unexamined feasible pair still lies between the cursors.",
    example:
      "For target 9 on 1,3,6,7 the outer sum is 8. Which index can you discard?",
    answer:
      "The 1. Even the largest partner falls short. The next sum 10 removes 7 and leaves 3 with 6.",
    interview: "Give a counterexample to the same discard on unsorted data.",
  },
  {
    family: "Linked lists",
    lesson:
      "When links can change in place, reason about node identity and reachability. Copying nodes costs linear memory. Before overwriting a link, save the only route into the unprocessed suffix.",
    example:
      "Reverse A→B→C. After detaching A, where are the two partial chains?",
    answer:
      "A ends at null and B still reaches C. Save C before pointing B to A. Finish with C as head.",
    interview:
      "Draw the old head, new head and untouched suffix after one update. Explain the empty case.",
  },
  {
    family: "Stack and monotonic stack",
    lesson:
      "Nested work needs the most recent unresolved item first. For nearest-greater questions a decreasing stack stores indices still waiting for a witness. Repeated suffix searches cost quadratic time but each waiting index can pop once.",
    example:
      "A parser reads ([ ] ). Which opening symbol should the first closer match?",
    answer:
      "The square bracket was the last opening. Remove it before matching the round pair. Counting openings alone would also accept ([ ) ].",
    interview:
      "Explain whether ties pop, and charge every removal to one insertion.",
  },
  {
    family: "Queues and deques",
    lesson:
      "Arrival order matters when the oldest job must leave first. Repeated front deletion from a flat array shifts the suffix. A deque can evict expired fronts and dominated tails without shifting.",
    example:
      "In a queue with capacity three, append A,B,C, take A and append D. What comes out next?",
    answer:
      "B. A physical wrap to slot zero changes neither the oldest surviving item nor the count.",
    interview:
      "Explain front, capacity and size invariants. When may a newer candidate permanently dominate an older one?",
  },
  {
    family: "Heaps and priority queues",
    lesson:
      "When the next decision needs only the current extreme, sorting the full collection after every update wastes work. Keep the extreme at the root and repair just its ancestor path after a change.",
    example:
      "A queue prioritizes the earliest expiry. Items expire in 8,2,5 minutes. After dispatching one, an item with one minute left arrives. Which two items leave first?",
    answer:
      "First dispatch 2, then 1. Replace the removed root, restore order downward and bubble the new urgency upward. Sorting once cannot handle the insertion.",
    interview:
      "Contrast storing every arrival with keeping k candidates. What changes if deletions are allowed?",
  },
  {
    family: "Backtracking",
    lesson:
      "Use a partial assignment when a violated constraint cannot be repaired by later choices. Generating complete permutations and filtering wastes dead branches. Restore every change before trying a sibling.",
    example:
      "Place two nonattacking rooks in different rows of a two-column board. After trying column zero in row one, what must be undone?",
    answer:
      "Release column zero on return. Otherwise the alternative first placement cannot use it in row two. There are two placements.",
    interview:
      "Name the branch state and the exact condition that makes pruning safe.",
  },
  {
    family: "Intervals",
    lesson:
      "Specify endpoint ownership before sorting ranges. Comparing every pair is quadratic. A union scan keeps the rightmost covered point. A concurrency sweep keeps the number currently active.",
    example:
      "For half-open rentals [1,3) and [3,4), how much time is covered and how many rooms are needed?",
    answer:
      "Three units of coverage, one room. Hand the room back before processing a simultaneous start. Union length and peak overlap answer different questions.",
    interview:
      "Give the tie rule for closed versus half-open ranges, then explain why your running state suffices.",
  },
  {
    family: "Tries",
    lesson:
      "A long shared prefix can serve many queries. Scanning every word repeatedly costs the whole dictionary. One edge consumes one symbol, and only a terminal proves an exact word.",
    example: "Insert car and cart. Is ca a word? What about car?",
    answer:
      "The path to ca exists but has no terminal. The terminal at car can also have children.",
    interview:
      "Account for memory by distinct prefixes and explain how alphabet size affects child storage.",
  },
  {
    family: "Bit manipulation",
    lesson:
      "When independent flags fit in one word, treat each position as a set membership bit. Testing every flag individually is avoidable for intersection or parity. Choose width before shifting.",
    example: "For masks 1100 and 1010 what is shared and what differs?",
    answer:
      "AND gives 1000 and XOR gives 0110. Repeating the same toggle cancels. Addition would carry between independent flags.",
    interview:
      "Describe signedness, legal shift counts and the effect of repeated updates.",
  },
  {
    family: "Sliding window",
    lesson:
      "A moving boundary works when removing items can restore feasibility and discarded starts cannot become useful again. Enumerating all spans is quadratic. Keep only the state needed to add and remove one element.",
    example:
      "With budget 4 on costs 2,1,3 the third cost breaks the cap. Where does the valid suffix begin?",
    answer:
      "At 1, after removing 2. Nonnegative costs justify dropping that start permanently. A later refund could invalidate the argument.",
    interview:
      "Give the shrink condition, a monotonicity proof and a signed counterexample.",
  },
  {
    family: "Binary search",
    lesson:
      "An ordered decision boundary can be searched even without a sorted array of answers. Testing every capacity wastes work. Maintain a region containing the first feasible answer and discard a half only after a monotonicity proof.",
    example:
      "A diagnostic returns false, false, true, true at four consecutive one-based positions. A probe at three succeeds. Can three be discarded?",
    answer:
      "No. Keep three as the upper candidate for the first success. A failing probe at two then settles it.",
    interview:
      "Give loop invariants for first success and last success, and show progress on two candidates.",
  },
  {
    family: "Trees and BSTs",
    lesson:
      "Use subtree summaries when a parent depends on child results. Recomputing height at every node can be quadratic. For ordered trees carry ancestor bounds because a locally valid child can violate a distant constraint.",
    example:
      "Root 8 has left child 4 whose right child is 10. Is this a strict search tree?",
    answer:
      "No. The left branch inherits an upper bound of 8 even below node 4. Inorder would also expose the inversion.",
    interview:
      "Explain exactly what crosses a parent edge and how empty subtrees behave.",
  },
  {
    family: "Greedy decisions",
    lesson:
      "A local choice needs a proof that an optimum can start with it. Enumerating every subset is expensive. Exchange the first differing choice or maintain a best feasible frontier, and check what happens when rewards change.",
    example:
      "Choose the most talks from [0,5), [1,2), [2,3). Why discard the long one?",
    answer:
      "The earlier finish leaves room for two talks. Swapping the first selected talk for an earlier finish cannot block its successors. Rewards could break this proof.",
    interview:
      "State the exchange and name a changed objective for which the exchange fails.",
  },
  {
    family: "Graph traversal",
    lesson:
      "When links describe reachability, trace the frontier and why each state enters it. Repeating a search for every start can revisit the same region. Mark cells when discovered and choose layers only when equal steps measure cost.",
    example:
      "Edges A→B and C→B exist. How many vertices can A reach including itself?",
    answer:
      "Two. The edge from C cannot be followed backward. A search on the reversed graph answers a different question.",
    interview:
      "Specify directedness, state identity and whether a shortest distance is needed.",
  },
  {
    family: "Topological ordering",
    lesson:
      "In a prerequisite graph, a vertex becomes available when every predecessor has finished. Testing permutations is factorial. Maintain the count of unmet incoming edges and consume only ready vertices.",
    example: "Dependencies A→C and B→C. After A finishes can C begin?",
    answer:
      "No. C still has one unmet edge. A and B may run together. Remaining blocked work after all ready work is exhausted signals a cycle.",
    interview:
      "Explain how to separate uniqueness, feasibility and elapsed time.",
  },
  {
    family: "Union-find",
    lesson:
      "Undirected groups that only merge can share a representative. A fresh connectivity search after each update repeats old work. Link roots by size and shorten paths. A redundant join never decreases the component count.",
    example:
      "Join A–B, B–C and C–A among four vertices. How many groups survive?",
    answer:
      "Two. The third edge is internal and D remains isolated. Root identity is an implementation detail.",
    interview:
      "Explain why this representation cannot by itself give path length or support arbitrary deletions.",
  },
  {
    family: "Shortest paths",
    lesson:
      "Track the best known cost to each state. Counting hops ignores unequal prices. A smallest tentative cost becomes final on extraction for nonnegative edges. If future choices depend on history, the vertex alone may not be a state.",
    example:
      "Routes A→B cost 7, A→C cost 2 and C→B cost 1. Is B final when discovered?",
    answer:
      "No. The offer through C improves B to three before its final extraction. A stale larger offer can be skipped.",
    interview:
      "Explain how the proof depends on weight signs, the objective and the exact state.",
  },
  {
    family: "Dynamic programming",
    lesson:
      "When different decisions lead to the same future, cache that future. A state is valid only when all histories merged into it allow the same continuations. Start from exhaustive choices, then retain the smallest sufficient history.",
    example:
      "Cover distance four with ordered steps of one or two. What is the value at distance zero?",
    answer:
      "One empty sequence. The next counts are 1,2,3,5 by separating sequences on the final step. Starting at zero ways erases every path.",
    interview:
      "Define state, base case, transition and evaluation order before discussing rolling memory.",
  },
  {
    family: "Knapsack",
    lesson:
      "With an exact resource budget, a subset decision depends on remaining capacity and item availability. Enumerating every subset is exponential. A one-row table must read the right generation of values.",
    example: "One pass offers a single tile of weight 2. Can it fill weight 4?",
    answer:
      "No. Descending updates prevent a tile from using its own new state. Ascending updates would permit reuse.",
    interview:
      "Distinguish exact fill from capacity, and counts of combinations from counts of orders.",
  },
];
export const rotationCases: Question[] = [
  {
    prompt:
      "A kiosk logs badge IDs 4,2,4,4,2,7. Count unordered pairs of different positions with identical IDs. Up to 200000 events, one pass.",
    expected: "4",
    choices: [
      "Add the updated frequency on every arrival",
      "Add the previous frequency then increment it",
      "Count distinct IDs that repeat",
    ],
    valid: [1],
    worked:
      "The three fours contribute three pairs and the two twos add one. The later position owns each pair.",
    repair:
      "Trace a singleton. Counting it as its own partner adds a spurious pair.",
    complexity:
      "Expected O(n) time and O(u) space for u keys. Use a wide total.",
  },
  {
    prompt:
      "A locker accepts two different packages weighing exactly 10 together. Count index pairs for 1,9,5,5,5,9. Up to 200000 positive weights. Allow O(n log n).",
    expected: "5",
    choices: [
      "Sort and multiply opposing run sizes, choosing pairs within a single equal run",
      "Deduplicate weights before pairing",
      "Count previously seen complementary weights",
    ],
    valid: [2, 0],
    worked:
      "Two nines can use the one. Three equal fives give three further pairs. Test the single-run case before multiplying.",
    repair:
      "A pair of equal packages is legal but one package cannot serve twice.",
    complexity:
      "Expected O(n) time with O(u) counts or O(n log n) sorting with O(log n) stack.",
  },
  {
    prompt:
      "Up to 200000 device reports each contain three unordered port numbers. Repeats within one report matter. How many configurations occur at least twice among 112,121,122,212,221,111? Each digit denotes one port.",
    expected: "2",
    choices: [
      "Ignore multiplicity within a triple",
      "Key each report by its original position order",
      "Use the sorted triple as a key and count each key on reaching two",
    ],
    valid: [2],
    worked:
      "112 and 121 share a key. The three permutations of 122 share another. 111 occurs once.",
    repair: "Compare 112 with 122. A set erases the only difference.",
    complexity: "Expected O(n) time and O(u) space for u canonical triples.",
  },
  {
    prompt:
      "Sorted lengths 1,2,4,5,7. Count pairs of indices with sum at most 7. Need linear time for 200000 lengths.",
    expected: "5",
    choices: [
      "If extremes exceed the limit discard the smaller",
      "If extremes fit, count all partners of the left then advance it. Otherwise retreat the right",
      "Count just the fitting extremes and move both",
    ],
    valid: [1],
    worked:
      "Discard 7. The 1 pairs with 2,4,5 and 2 pairs with 4,5. Every counted pair has a different smaller index or partner.",
    repair: "On 1,1,1 with limit 2 all three pairs count.",
    complexity: "O(n) time and O(1) space with a wide count.",
  },
  {
    prompt:
      "Two sorted appointment feeds 1,4,5,10 and 2,3,6,9. Match as many cross-feed pairs as possible within one minute inclusive. No reuse. Need linear time.",
    expected: "4",
    choices: [
      "Discard both fronts when their gap exceeds one",
      "Pair compatible fronts, otherwise discard the earlier front",
      "For each front keep only an exact match",
    ],
    valid: [1],
    worked:
      "Pair 1–2, 4–3, 5–6 and 10–9. An earlier incompatible front cannot match any later time. Crossing matches can be uncrossed without widening the tolerance.",
    repair: "Try 2,3 against 1,2. Closest-first for 2 can strand 3.",
    complexity: "O(n+m) time and O(1) additional space.",
  },
  {
    prompt:
      "Sorted readings −8,−3,−3,1,3,8,9 arrive in a random-access buffer. Count distinct absolute values in linear time with constant scratch memory, including possible minimum signed integers.",
    expected: "4",
    choices: [
      "Compare only positive values with zero",
      "Count adjacent changes of magnitude in original order",
      "Consume all copies of the larger endpoint magnitude at both ends using wide arithmetic",
    ],
    valid: [2],
    worked:
      "Process 9 then both eights, every three and finally one. Equal magnitudes can lie on opposite sides of zero.",
    repair:
      "Widen before taking magnitude. Adjacent comparisons miss separated duplicates.",
    complexity: "O(n) time and O(1) space.",
  },
  {
    prompt:
      "Reverse a singly linked queue segment in place at positions 2 through 5 inclusive in 8→2→4→6→1→9. Which value immediately follows 1 afterward? Use constant extra space, no value changes.",
    expected: "6",
    choices: [
      "Save each successor, reverse the segment and reconnect both boundaries",
      "Reverse from position two to the end",
      "Copy values into an array then overwrite nodes",
    ],
    valid: [0],
    worked: "The queue becomes 8→1→6→4→2→9. Old first 2 must reconnect to 9.",
    repair:
      "A segment beginning at head needs a sentinel or explicit head update.",
    complexity: "O(n) time and O(1) extra space.",
  },
  {
    prompt:
      "A process follows successor records from ID 1. Links are 1→2→3→4→5→6→4. Return the first ID on the eventual loop, or −1 on termination. Constant memory and linear time, read only.",
    expected: "4",
    choices: [
      "Meet at speeds one and two, reset one runner to start, then advance equally",
      "Return the first collision without resetting",
      "Remember every visited ID",
    ],
    valid: [0],
    worked:
      "The initial collision can be 4 here by coincidence. At collision the fast runner gained a whole number of circuits. The reset aligns the distances to the entrance.",
    repair:
      "Try a tail of length one entering a cycle of length three. The first collision need not be the entry.",
    complexity:
      "O(tail + cycle) time and O(1) space. Check both fast links for termination.",
  },
  {
    prompt:
      "A circular chain starting at 7 reads 7→3→9→2→5→7. Cut it into two consecutive circles, first receiving the extra node for odd size. Which value links directly back to 7? At least two nodes. No allocation or stored length.",
    expected: "9",
    choices: [
      "Advance one runner twice as fast until just before wrapping, then close both tails accounting for parity",
      "Break after floor of half the nodes for every size",
      "Close the first circle before saving the second head and discard the suffix",
    ],
    valid: [0],
    worked:
      "First circle is 7,3,9. Stop when the next or second next fast link reaches head. For even length move fast once more to reach the tail.",
    repair:
      "Draw two nodes and three nodes. Only one link should return to each new head.",
    complexity: "O(n) time and O(1) space.",
  },
  {
    prompt:
      "For daily prices 8,4,4,6,9 report the sum of waiting days to the first strictly higher later price for each day. Missing waits count zero. Need linear time.",
    expected: "8",
    choices: [
      "Keep unresolved indices and resolve smaller prices on each arrival",
      "Use distance to the global maximum for every day",
      "Resolve lower or equal prices immediately",
    ],
    valid: [0],
    worked: "Waits are 4,2,1,1,0. The second 4 leaves the first unresolved.",
    repair: "Use a flat price series to detect accidental equality pops.",
    complexity: "O(n) time and O(n) storage.",
  },
  {
    prompt:
      "Find the largest rectangular area under adjacent unit-width supports of heights 2,1,4,5,1,3. The rectangle height cannot exceed any covered support. Need linear time.",
    expected: "8",
    choices: [
      "Use only the longest strictly rising run’s minimum",
      "Compute maximum height times total width",
      "Maintain increasing heights with earliest starts and close taller spans on a drop, flushing the tail",
    ],
    valid: [2],
    worked:
      "Heights 4 and 5 support width two at height four. A shorter bar seals the right boundary. Carry the earliest popped start forward.",
    repair: "A strictly increasing suffix needs an explicit flush.",
    complexity: "O(n) time and O(n) space.",
  },
  {
    prompt:
      "One CPU runs nested calls. Events at integer boundaries are A start 0, B start 2, C start 4, C end 5, B end 7, A end 10. Intervals exclude the end. How many units belong exclusively to A? Allow recursion and linear time.",
    expected: "5",
    choices: [
      "Subtract every descendant duration from the outer duration",
      "Assign gaps to the most recently started call even after it returns",
      "Charge elapsed time to the current top before changing the call stack",
    ],
    valid: [2],
    worked:
      "A runs on [0,2) and [7,10). Subtracting both B and C counts C twice.",
    repair:
      "Use two nested calls with the same name. Track frames even if totals aggregate names.",
    complexity: "O(events) time and O(depth + distinct names) memory.",
  },
  {
    prompt:
      "Packets arrive at increasing times 1,3,4,8,9,10. After each arrival count all timestamps in [now−4,now]. Sum the six counts. Require amortized constant time using only live timestamps.",
    expected: "13",
    choices: [
      "Pop front timestamps strictly below the cutoff then append",
      "Expire timestamps equal to the cutoff as well",
      "Discard the most recent packet on expiry",
    ],
    valid: [0],
    worked: "Counts are 1,2,3,2,2,3. At 8 the packet at 4 remains in range.",
    repair:
      "Check exactly four seconds apart. Every timestamp enters once and expires at most once.",
    complexity: "O(n) total time and O(live arrivals) space.",
  },
  {
    prompt:
      "For loads 4,2,2,5,1,3 find the sum of maxima over all consecutive groups of three. Need linear time and space proportional to group length.",
    expected: "19",
    choices: [
      "Maintain decreasing candidate indices, evict expired fronts and discard no-larger tails",
      "Sort every full group",
      "Only keep a running maximum until it expires, then set it to the newest item",
    ],
    valid: [0],
    worked:
      "Maxima are 4,5,5,5. Later equal loads expire later and dominate earlier equals.",
    repair: "Try 9,8,1,2. Losing the 8 gives a wrong answer after 9 expires.",
    complexity: "O(n) time and O(k) space.",
  },
  {
    prompt:
      "A printer cycles jobs with page counts 2,1,3. It prints one page then moves unfinished jobs to the back. At which one-based print does the first job finish? Need O(number of jobs) even for huge counts.",
    expected: "4",
    choices: [
      "Cap earlier and target contributions by target demand and later contributions by one less",
      "Sum every job in full",
      "Count only jobs strictly shorter than the target",
    ],
    valid: [0],
    worked:
      "The target receives two turns. Jobs behind it get at most one, giving 2+1+1. In general earlier jobs can also take the target’s final round.",
    repair: "An item behind a one-page target contributes nothing.",
    complexity:
      "O(n) time and O(1) extra space. Direct rotation can be proportional to all pages.",
  },
  {
    prompt:
      "Read 6,2,9,6,1,8 once. Report the third largest observation, counting repetitions, with memory proportional to rank k even for very long streams.",
    expected: "6",
    choices: [
      "Keep all samples and sort a copy",
      "Keep k largest items with the smallest retained value accessible",
      "Keep k largest distinct values",
    ],
    valid: [1],
    worked:
      "The retained multiset ends at 9,8,6. The cutoff never decreases after filling.",
    repair:
      "On 9,9,8,1 the third observation by rank is 8. Dropping repeats changes rank.",
    complexity: "O(n log(k+1)) time and O(k) space.",
  },
  {
    prompt:
      "Merge k nondecreasing sensor feeds, each accessible only at its front, stopping after the fifth report. Feeds are (1,10), (2,2,7), (3,9). What is its timestamp? Require O(k) memory and logarithmic work per output after setup.",
    expected: "7",
    choices: [
      "Finish the feed with the smallest first timestamp before opening another",
      "Read all streams into a sorted set",
      "Keep the next unread head of every live feed, replacing just the extracted head",
    ],
    valid: [2],
    worked:
      "The merged prefix is 1,2,2,3,7. Every unseen item has a representative no larger at its head.",
    repair:
      "Test an exhausted feed and equal timestamps. Replace one head at a time.",
    complexity: "O(k+r log(k+1)) time through rank r and O(k) space.",
  },
  {
    prompt:
      "A live dashboard needs the lower median after every arrival in 7,1,4,8,2. Sum those five displayed values. Require logarithmic updates and constant-time reads.",
    expected: "20",
    choices: [
      "Average the two central values on even prefixes",
      "Balance ordered lower and upper halves with the extra element in the lower half",
      "Keep only the latest median and incoming item",
    ],
    valid: [1],
    worked:
      "The lower medians are 7,1,4,4,4. A maximum at the lower boundary is the desired rank.",
    repair:
      "Compare 1,9. The displayed lower median is 1, even though the mean is 5.",
    complexity: "Two heaps take O(n log n) total time and O(n) space.",
  },
  {
    prompt:
      "Fill four seats in a line with A,B,C,D once each. A cannot sit beside B. How many orders work? Generalize to at most nine guests with arbitrary forbidden neighbor pairs.",
    expected: "12",
    choices: [
      "Select an unordered set of compatible guests",
      "Always take the first legal unused guest",
      "Extend an order with each unused legal neighbor, undoing the choice afterward",
    ],
    valid: [2],
    worked:
      "There are 24 orders. Treating AB or BA as a block excludes 12. A rejected adjacent pair can never be separated by appending.",
    repair:
      "On three guests the orders ACB and BCA differ. Restore both the last guest and availability.",
    complexity:
      "O(n·n!) upper time with O(n) path state besides the constraints.",
  },
  {
    prompt:
      "A badge uses denominations 2,2,3,5,7 at most once each. Count distinct value multisets totaling 7. Up to 18 positive pieces.",
    expected: "3",
    choices: [
      "Sort, advance beyond each used position and skip equal siblings only at the current depth",
      "Treat the two 2s as different results even when resulting values coincide",
      "Collapse every denomination to one copy before exploring",
    ],
    valid: [0],
    worked:
      "The three are 7, 2+5 and 2+2+3. Keep the second 2 available deeper in the recursion.",
    repair:
      "With two 2s and target 4 a global duplicate ban loses the only solution.",
    complexity: "O(n·2ⁿ) time and O(n) stack after sorting.",
  },
  {
    prompt:
      "A board reads AB above BA. Start anywhere and spell ABA by moving orthogonally without revisiting a cell. Count ordered coordinate paths. At most 16 cells.",
    expected: "4",
    choices: [
      "Mark visited cells for this path only and undo on return",
      "Mark each visited cell permanently for all starts",
      "Allow a step back to the immediately previous cell",
    ],
    valid: [0],
    worked:
      "Either A can start, followed by either adjacent B. The last move must reach the other A.",
    repair:
      "A one-row AB cannot spell ABA. Two prefixes reaching the same B may have different remaining cells.",
    complexity:
      "For board size n and word length L, O(n·4^L) time and O(L) stack if marking in place.",
  },
  {
    prompt:
      "Sensors are active on [1,4), [2,6), [6,8), [10,12). Count time covered by at least one sensor. Up to 200000 real-axis intervals with integer endpoints.",
    expected: "9",
    choices: [
      "Add all individual lengths",
      "Sort by start and extend each merged end by the maximum seen",
      "Sweep grouped endpoints and accrue width whenever active count is positive",
    ],
    valid: [1, 2],
    worked:
      "The first three cover [1,8) continuously. The last adds two. Overlap contributes its length only once.",
    repair:
      "Try [1,9) and [2,3). Replacing the current end by the latest end loses coverage.",
    complexity:
      "O(n log n) time. A sweep uses O(n) storage. A sorted scan needs O(1) extra after sorting.",
  },
  {
    prompt:
      "A biologist chooses the fewest observation instants to hit all closed windows [1,4], [2,3], [3,6], [7,9]. An endpoint counts. Find the minimum for up to 200000 windows.",
    expected: "2",
    choices: [
      "Choose the earliest remaining finish and discard windows containing it",
      "Choose the latest finish of all overlapping windows before testing coverage",
      "Merge overlapping windows and count connected regions",
    ],
    valid: [0],
    worked:
      "At 3 the first three are visible and 9 covers the last. A feasible point hitting the earliest finish window can move right to that finish without losing a remaining window it hit.",
    repair:
      "A chain [1,2],[2,3],[3,4] has one connected component but needs two observations.",
    complexity: "O(n log n) time and O(1) extra after sorting.",
  },
  {
    prompt:
      "Jobs occupy [0,2), [1,4), [2,5), [4,6), [4,7). What minimum number of identical machines allows every job to run without waiting? Up to 200000 jobs.",
    expected: "3",
    choices: [
      "Count simultaneous active jobs, processing finishes before equal starts",
      "Reuse the earliest available machine or open a new one if none is free",
      "Process starts before finishes at a tie and record the peak",
    ],
    valid: [0, 1],
    worked:
      "At 4 the job ending there releases its machine. Three others run together. The peak is necessary and earliest reuse reaches it.",
    repair: "Try two adjacent intervals. They need only one machine.",
    complexity:
      "O(n log n) time and O(n) storage for endpoints or machine release times.",
  },
  {
    prompt:
      "A dictionary contains ‘an’, ‘ant’, ‘and’, ‘art’, ‘as’, ‘bee’. Count complete words starting with an, including the prefix itself if stored. Support many queries in time proportional to prefix length, excluding dictionary construction.",
    expected: "3",
    choices: [
      "Test only whether the prefix itself is a stored word",
      "Store the number of terminal descendants including self at each prefix node",
      "Scan all stored words on every query",
    ],
    valid: [1],
    worked:
      "The node for ‘an’ covers ‘an’, ‘ant’ and ‘and’. Its subtree count is three.",
    repair:
      "Insert an identical word twice under set semantics. Increment counts only on first insertion.",
    complexity:
      "O(total characters) setup and space for a fixed alphabet. O(prefix length) per query.",
  },
  {
    prompt:
      "After indexing the distinct words cat, cot, coat, cut, car, how many match c?t where each ? consumes exactly one character? Queries can have several wildcards. Follow only compatible prefixes.",
    expected: "3",
    choices: [
      "Branch on each available edge for a wildcard, require a terminal at pattern end",
      "Treat every path at depth three as a complete matching word",
      "Let a wildcard consume any number of characters",
    ],
    valid: [0],
    worked:
      "cat, cot and cut end after three compatible letters. coat is longer. The path coa is no complete word.",
    repair: "For a dictionary containing only cats, c?t has no match.",
    complexity:
      "O(visited nodes) query time, possibly the whole index. O(pattern length) recursion beyond index space.",
  },
  {
    prompt:
      "A router stores unsigned four-bit IDs 1,4,9,10. For query 6 report the largest possible XOR value with one ID. Generalize to many b-bit queries in O(b) each after indexing.",
    expected: "15",
    choices: [
      "Choose opposite low bits first",
      "Choose the opposite query bit from high to low whenever that branch exists",
      "Choose the numerically largest stored ID",
    ],
    valid: [1],
    worked:
      "With 9 the result is binary 1111. A higher set bit outweighs all lower bits together.",
    repair: "Compare query 7 against 8 and 9. The larger operand need not win.",
    complexity: "O(nb) construction time and space, O(b) query time.",
  },
  {
    prompt:
      "An unsigned 32-bit register begins at zero. Requests toggle flag indices 1,3,1,4,3,2,4,0 with bit zero worth one. What unsigned value remains? Support a long stream and constant memory for 32 flags.",
    expected: "5",
    choices: [
      "XOR an unsigned one shifted to each requested position",
      "Add the value of each requested bit",
      "OR every requested bit into the register",
    ],
    valid: [0],
    worked:
      "Only flags 2 and 0 were toggled an odd number of times. They contribute four and one.",
    repair:
      "Toggle bit 31 twice using unsigned arithmetic. The register must return to its prior value.",
    complexity: "O(events) time and O(1) space for a fixed word.",
  },
  {
    prompt:
      "All badge IDs except two occur exactly twice. The stream is 5,1,5,7,2,1. Report the sum of the two singletons. Use constant extra words and two linear passes, with IDs in 0..65535.",
    expected: "9",
    choices: [
      "Partition on the lowest bit of every number regardless of the accumulated result",
      "Return the XOR of all IDs as their sum",
      "XOR all IDs, partition by one set bit of the result, then XOR each group",
    ],
    valid: [2],
    worked:
      "The missing partners are 7 and 2. Their XOR is 5. Any set bit of 5 separates the two while pairs stay together.",
    repair:
      "For singles 2 and 6 the lowest bit separates neither. Choose a differing bit from the XOR.",
    complexity: "O(n) time and O(1) word space.",
  },
  {
    prompt:
      "A permissions audit keeps only flags enabled in every integer mask from 26 through 31 inclusive. Return the resulting value. Endpoints are unsigned 32-bit and iterating the full range is infeasible.",
    expected: "24",
    choices: [
      "OR the endpoints and erase only the lowest bit",
      "Shift both endpoints until they agree and restore the common high part with low bits zero",
      "AND just the two endpoints",
    ],
    valid: [1],
    worked:
      "Binary 11010 through 11111 share 11 followed by three variable bits. All positions below the first difference become zero somewhere in the interval.",
    repair:
      "For 5 through 7 both endpoints have the low bit set but 6 clears it. Handle shifts by a full word safely.",
    complexity: "O(word bits) time and O(1) space.",
  },
  {
    prompt:
      "A radio records A B A C C B B. Find the longest uninterrupted span using at most two channels. Up to 200000 symbols, linear time.",
    expected: "4",
    choices: [
      "Restart at each third channel, discarding the whole span",
      "Count frequencies and advance the start while more than two keys remain",
      "Choose the two globally most frequent symbols and add their counts",
    ],
    valid: [1],
    worked:
      "C C B B has length four. Removing one symbol does not necessarily remove its key until its last occurrence leaves.",
    repair: "Trace A B B C. A full restart loses both Bs.",
    complexity: "O(n) expected time and O(1) space for the bounded key count.",
  },
  {
    prompt:
      "An inspector needs the shortest consecutive sequence containing at least two As and at least one B. Log B C A D B A C. Report its length. Support any nonempty request multiset and a long stream stored in memory in linear time.",
    expected: "4",
    choices: [
      "Stop after finding the first valid end",
      "Count distinct requested symbols present",
      "Track missing occurrences, shrink while covered and update the minimum before removing each left event",
    ],
    valid: [2],
    worked:
      "A D B A at positions 3–6 covers both copies. Removing the earlier B still leaves enough Bs.",
    repair:
      "A B is insufficient. Use a deficit per required key, allowing surplus copies.",
    complexity: "O(n+m) expected time and O(request alphabet) storage.",
  },
  {
    prompt:
      "Daily energy arrivals 1,0,2,1,0. How many nonempty consecutive spans total exactly 2? Generalize to nonnegative integers and targets, processing 200000 days in linear time.",
    expected: "2",
    choices: [
      "Subtract counts for limits target and target minus one, defining negative limits as zero",
      "On reaching target, count just one possible start per end",
      "Count every earlier prefix exactly target below the current total",
    ],
    valid: [0, 2],
    worked:
      "The single 2 and 0,2 both end at the same position. At-most counts include all permissible starts. Prefix multiplicities also preserve them.",
    repair:
      "For two zeroes and target zero there are three spans. Test equality without assuming strictly increasing sums.",
    complexity:
      "O(n) time and O(1) extra for two scans, or expected O(n) time and O(n) space with a map.",
  },
  {
    prompt:
      "A sequence of jobs with durations 3,1,4,2,2 must keep its order and occupy at most three nonempty consecutive shifts. Minimize the longest shift total. Durations are positive. Up to 200000 jobs.",
    expected: "4",
    choices: [
      "Sort jobs then pair large and small",
      "Divide the total by three and always round up",
      "Test a proposed limit by filling each shift maximally, then locate the smallest feasible limit",
    ],
    valid: [2],
    worked:
      "Groups 3+1, 4, 2+2 reach four. No limit below the largest job works. Larger caps cannot require more shifts.",
    repair:
      "Try 2,2,2 with two shifts. The average bound of 3 is insufficient.",
    complexity: "O(n log(total+1)) time and O(1) space. Use a wide total.",
  },
  {
    prompt:
      "Pick three of the positions 1,2,8,12,17 for antennas. Maximize the minimum pairwise gap. What is the gap? Generalize to 200000 sites and arbitrary requested counts from two through n.",
    expected: "7",
    choices: [
      "Use the average gap of the extremes rounded down as the guaranteed answer",
      "For each gap test earliest possible placements and find the greatest feasible gap",
      "Choose the first three after sorting",
    ],
    valid: [1],
    worked:
      "1,8,17 achieves seven. At eight the earliest second site is 12, leaving no third. Moving a feasible pick earlier never reduces later room.",
    repair:
      "At a feasible midpoint keep the upper search direction and guarantee progress on two values.",
    complexity: "O(n log n+n log(range+1)) time, O(log n) sorting stack.",
  },
  {
    prompt:
      "A sorted row is 1,2,2,2,5,9. Count entries in the closed range [2,5]. Many queries must run in logarithmic time even when all values tie.",
    expected: "4",
    choices: [
      "Find one 2 and scan equal neighbors",
      "Subtract two first-at-least positions without adjusting the upper comparison",
      "Subtract the first position at least the lower limit from the first position strictly above the upper limit",
    ],
    valid: [2],
    worked:
      "Zero-based boundaries 1 and 5 enclose four entries. The upper sentinel may equal the row length.",
    repair:
      "For [2,2] keep all three ties. Avoid adding one to a maximum integer endpoint.",
    complexity: "O(log n) time and O(1) space per query.",
  },
  {
    prompt:
      "A hierarchy has edges A–B, A–C, B–D, D–E, C–F. Find the greatest number of edges on a simple path between any two nodes. Require linear time for a tree.",
    expected: "5",
    choices: [
      "Return only the deepest level below A",
      "Walk from any node to a farthest node, then measure the greatest distance from there",
      "Return the longest downward arm and test the sum of the two best arms at each vertex",
    ],
    valid: [2, 1],
    worked:
      "E–D–B–A–C–F spans five edges. A child can export only one arm, but a path may join two. Two sweeps also work in an unweighted tree.",
    repair:
      "Check a singleton and a longest path entirely below the chosen root.",
    complexity:
      "O(n) time, O(height) stack on rooted input or O(n) extra for traversals.",
  },
  {
    prompt:
      "A strict ordered index has root 10. Its left child 6 has children 2 and 12. Its right child is 15. Return the size of the largest complete descendant subtree that satisfies strict search order. Include its root and all descendants. Need linear time.",
    expected: "3",
    choices: [
      "Count a longest increasing path from root",
      "Return validity, extrema and size from both children before admitting a parent",
      "Check only immediate child comparisons",
    ],
    valid: [1],
    worked:
      "The subtree at 6 contains 2,6,12 and is valid. The 12 in the left subtree disqualifies root 10, even though its immediate children fit.",
    repair: "Use explicit empty flags when keys may equal machine limits.",
    complexity: "O(n) time and O(height) recursion space.",
  },
  {
    prompt:
      "A family register stores a strict search tree with preorder 8,3,1,6,4,7,10,14. What is the fourth smallest key? Given the built tree, stop in O(height + rank) time without changing links.",
    expected: "6",
    choices: [
      "Always descend left exactly rank steps",
      "Read the fourth preorder item directly",
      "Expand a left spine and visit nodes in inorder until rank is reached",
    ],
    valid: [2],
    worked:
      "The sorted prefix is 1,3,4,6. After popping 3, first explore the left spine of its right branch.",
    repair: "Try a right-only chain. Rank counts visits, not depth.",
    complexity: "O(h+k) time and O(h) stack for rank k.",
  },
  {
    prompt:
      "A lift carries at most two passengers and at most 10 units of weight. Weights are 2,3,4,6,7,8. Find the minimum trips for this list and a scalable rule for 200000 passengers, each within capacity.",
    expected: "3",
    choices: [
      "Divide total weight by capacity and round up for every instance",
      "Pair the heaviest with the lightest if possible, otherwise send the heaviest alone",
      "Pack the two lightest together whenever possible",
    ],
    valid: [1],
    worked:
      "Pairs 8+2, 7+3 and 6+4 fill three trips. If any partner fits the heaviest, the lightest fits and a partner swap preserves feasibility.",
    repair: "Try four riders of weight six. Weight alone underestimates trips.",
    complexity: "O(n log n) time and O(log n) sorting stack.",
  },
  {
    prompt:
      "A single machine has optional tasks (duration, latest finish) of (3,3),(2,4),(2,4),(1,5). No releases, equal reward, no splitting. Maximize completed tasks in O(n log n).",
    expected: "3",
    choices: [
      "Take shortest first with no allowance for reordering",
      "Visit deadlines in order, removing a longest selected task whenever the deadline is exceeded",
      "Commit to the earliest deadline even if it crowds out more tasks",
    ],
    valid: [1],
    worked:
      "Replace duration 3 with 2 when total reaches five at deadline four. The remaining 2,2,1 fit. Removing the longest frees the most time while preserving count.",
    repair:
      "At an overflow compare removing the last job with removing the longest. Only the latter minimizes retained workload.",
    complexity: "O(n log n) time and O(n) heap storage.",
  },
  {
    prompt:
      "A ferry follows consecutive fuel changes −2,1,−1,3,−1 on a cycle. Starting empty just before one change, never go negative. Return the smallest zero-based start that completes the tour, or −1. Require linear time.",
    expected: "1",
    choices: [
      "When a running segment sum becomes negative, eliminate every start in it and restart after it. Check the overall sum",
      "Try only the position with the largest positive change",
      "Accept index zero whenever the total is nonnegative",
    ],
    valid: [0],
    worked:
      "Start zero fails. From one the running totals are 1,0,3,2,0. Earlier prefixes of a failed segment were nonnegative so deleting them cannot repair its deficit.",
    repair:
      "Negative total rules out any circuit. A zero running balance is still feasible.",
    complexity: "O(n) time and O(1) auxiliary space.",
  },
  {
    prompt:
      "A binary field has rows 1100,0101,1011. Only side-touching ones connect. Return the number of regions for a field of up to 200000 cells.",
    expected: "3",
    choices: [
      "Treat corner contact as a connection too",
      "Join adjacent one cells and count the resulting land groups",
      "Start a fresh search at each unmarked one, marking every reachable side neighbor",
    ],
    valid: [2, 1],
    worked:
      "The upper-left three form one group, the lower-left cell stands alone and three cells join at right. A diagonal across the second row must not bridge groups.",
    repair: "Test a diagonal pair in a two-by-two field.",
    complexity:
      "O(cells) time and storage for traversal. Disjoint sets add an inverse-Ackermann factor.",
  },
  {
    prompt:
      "Two transmitters at positions 0 and 6 start simultaneously. Adjacent positions on a line 0 through 8 communicate both ways in one tick except the link 3–4 is absent. How many ticks until every position receives the signal? Use linear time on arbitrary unit-link networks and report −1 if unreachable.",
    expected: "3",
    choices: [
      "Run a single depth-first walk from position zero and use its maximum depth",
      "Initialize both transmitters at distance zero and process unseen neighbors in layers",
      "Compute distance to the farther transmitter for every receiver",
    ],
    valid: [1],
    worked:
      "Position 3 waits three ticks. Positions 4 and 8 wait two. Each first visit is from a nearest source because every initial source starts in layer zero.",
    repair:
      "Remove a link that isolates an unseeded node. A finite maximum over reached nodes alone is insufficient.",
    complexity: "O(V+E) time and O(V) extra space given adjacency lists.",
  },
  {
    prompt:
      "Reports flow along A→C, B→C, C→D, E→B, D→F, G→F. Count vertices that can reach D, including D itself. Need one linear traversal after building an index.",
    expected: "5",
    choices: [
      "Follow outgoing edges from D",
      "Traverse incoming edges from D and mark once",
      "Count every vertex in D’s undirected component",
    ],
    valid: [1],
    worked: "The reverse search visits D,C,A,B,E. F and G cannot report to D.",
    repair:
      "A common destination does not make its senders mutually reachable.",
    complexity: "O(V+E) time and space including reversed edges.",
  },
  {
    prompt:
      "One worker must process A,B,C,D,E,F once each. Prerequisites are A→B, B→C, C→B, C→D, E→F. How many jobs can finish even if others are blocked forever? Need linear time.",
    expected: "3",
    choices: [
      "Subtract only jobs that lie on cycles from the total",
      "Run a traversal from every job without prerequisites and count all reachable jobs",
      "Repeatedly remove zero-incoming jobs and count removals",
    ],
    valid: [2],
    worked:
      "A,E,F finish. B and C wait for each other. D also waits even though it lies outside their cycle.",
    repair: "Draw an acyclic tail leaving a cycle. It remains blocked as well.",
    complexity: "O(V+E) time and O(V) extra space given adjacency lists.",
  },
  {
    prompt:
      "A build has unlimited workers. Durations A=4, B=2, C=3, D=5, E=1. Dependencies A→C, B→C, B→D, C→E, D→E. Find earliest completion on a DAG in linear time.",
    expected: "8",
    choices: [
      "In dependency order add each duration to the latest finish among predecessors",
      "Count dependency layers",
      "Add all predecessor durations even when their work overlaps",
    ],
    valid: [0],
    worked:
      "C and D both finish at seven. E then finishes at eight. The longest chain bounds the finish and starting every ready job reaches it.",
    repair:
      "A short branch can still contain more vertices. Compare duration sums, not hop counts.",
    complexity: "O(V+E) time and O(V) extra space.",
  },
  {
    prompt:
      "An archive claims the only legal serial order is A,B,C,D. Constraints A before B, A before C, B before D, C before D. Return 1 if exactly one order exists and 0 otherwise. Need linear time even with disconnected records.",
    expected: "0",
    choices: [
      "Require a single initial source only",
      "Require exactly one ready vertex at each step and verify all records finish",
      "Choose alphabetically first each time and compare with the claim",
    ],
    valid: [1],
    worked:
      "After A, both B and C can lead a valid continuation. Lexical tie breaking conceals the second order.",
    repair:
      "A cycle has no valid order. Count removals before declaring uniqueness.",
    complexity: "O(V+E) time and O(V) additional storage.",
  },
  {
    prompt:
      "Seven machines begin isolated. Cable arrivals 1–2, 3–4, 2–4, 1–3, 6–7. Return the number of groups after the last arrival with a near-constant amortized update and constant-time group count after each insertion.",
    expected: "3",
    choices: [
      "Link different roots by size with path compression and decrement only on successful joins",
      "Decrement for every cable",
      "Recompute every connected component after each arrival",
    ],
    valid: [0],
    worked:
      "Four joins succeed. The fourth cable already lies inside {1,2,3,4}. The remaining groups are {5} and {6,7}.",
    repair: "Duplicate edges and self links must change nothing.",
    complexity: "O(V+E α(V)) total time and O(V) storage.",
  },
  {
    prompt:
      "A 2 by 3 ocean activates land at coordinates (0,0),(0,2),(1,1),(0,1),(0,1) in order. Count side-connected islands after each activation and sum those counts. Support up to 200000 updates without rescanning the field.",
    expected: "8",
    choices: [
      "Activate once and merge with every distinct live neighbor component",
      "Connect all four potential neighbors even while they are water",
      "Subtract one for each adjacent cell regardless of its root",
    ],
    valid: [0],
    worked:
      "Counts 1,2,3,1,1 sum to eight. The center top joins three separate groups. The repeated request is inert.",
    repair:
      "Activate the last corner of a nearly full square. Two neighbors may already share a root.",
    complexity: "O(cells + updates·α(cells)) time and O(cells) storage.",
  },
  {
    prompt:
      "Roads AB 2, BC 5, AC 8, CD 5 are undirected. A query allows only roads strictly cheaper than its budget. How many queries succeed among (A,C,5),(A,D,6),(A,B,2),(B,D,8)? Process many arbitrary queries offline in near sorting time.",
    expected: "2",
    choices: [
      "Insert roads priced exactly at the budget too",
      "Sort budgets and insert eligible roads in weight order, excluding ties before answering",
      "Compare the sum of road prices along a shortest route to the budget",
    ],
    valid: [1],
    worked:
      "Only A to D at 6 and B to D at 8 work. The budget caps each edge individually. At 5 the BC edge is unavailable.",
    repair:
      "For equal weights decide whether the query occurs before or after their insertion.",
    complexity: "O(E log E + Q log Q + (E+Q)α(V) + V) time and O(V+E+Q) space.",
  },
  {
    prompt:
      "Directed delivery quotes AB 8, AC 2, CB 1, BD 3, CD 9. Find the least total from A to D. Nonnegative weights, sparse network with up to 200000 roads. Need near-linear time up to logarithms.",
    expected: "6",
    choices: [
      "Mark a vertex final on first discovery",
      "Extract the least tentative distance, relax outgoing edges and skip stale offers",
      "Use the route with fewest edges",
    ],
    valid: [1],
    worked: "A→C→B→D costs 2+1+3. The earlier offer of 8 to B is stale.",
    repair:
      "Compare discovery with settlement. A direct quote can lose to two cheaper legs.",
    complexity: "Binary heap time O((V+E) log(V+E+1)) and O(V+E) space.",
  },
  {
    prompt:
      "A permit allows at most two directed flights. Fares AB 1, BC 1, AC 6, CD 1, BD 9. Find the cheapest A to D fare. Generalize to a small limit k using O(k(V+E)) time.",
    expected: "7",
    choices: [
      "Update costs in place in edge order k times without restricting paths inside a pass",
      "Keep a single cheapest price at each airport with no leg count",
      "Relax from a frozen previous layer once per permitted flight, retaining shorter itineraries too",
    ],
    valid: [2],
    worked:
      "A→C→D costs seven. The cheaper arrival at C through B already spent both legs. Only a previous-layer source may fund a flight.",
    repair:
      "Reorder edges and trace a three-edge chain through one in-place pass.",
    complexity: "O(k(V+E)) time and O(V) extra space using two layers.",
  },
  {
    prompt:
      "A trail’s discomfort is its largest single climb. Undirected climbs AB 4, BD 4, AC 1, CD 6, BC 3. Minimize discomfort between A and D on a large sparse network.",
    expected: "4",
    choices: [
      "Choose the path with smallest sum of climbs",
      "Sort climbs and join endpoints until A and D first connect",
      "Extract the smallest current bottleneck and extend using the larger of it and the new climb",
    ],
    valid: [2, 1],
    worked:
      "A–B–D has peak four and D cannot be reached below four. The lower sum via C has peak six.",
    repair:
      "A threshold of three separates D. Draw reachable sets below and at four.",
    complexity:
      "O((V+E) log(V+E+1)) time and O(V+E) storage with either method.",
  },
  {
    prompt:
      "An editor can type one symbol at cost 2 or a block of three identical symbols at cost 4. What minimum cost prints exactly eight copies of A? Solve for targets up to 200000 in linear time.",
    expected: "12",
    choices: [
      "Initialize every length to zero and minimize costs against that value",
      "Store minimum cost per exact length using reachable predecessors one and three back",
      "Use as many length-three blocks as fit then pay for singles",
    ],
    valid: [1, 2],
    worked:
      "Two triples and two singles cost twelve. Here each triple beats three singles by exactly two so the exchange is safe too.",
    repair:
      "Try length two. A negative predecessor must never fund a partial block.",
    complexity:
      "O(n) time and O(1) rolling space for the recurrence. The exchange formula takes O(1) time and space.",
  },
  {
    prompt:
      "A stock desk may hold one share, starting and ending empty. Prices are 1,2,3,0,2. One action per day and the day after selling forbids buying. What maximum realized profit is possible in linear time?",
    expected: "3",
    choices: [
      "Track separate held, sold-today and eligible resting values from the previous day",
      "Keep only the largest single trade",
      "Sum every positive consecutive difference",
    ],
    valid: [0],
    worked:
      "Buy at 1, sell at 2, rest, buy at 0 and sell at 2. Two empty portfolios can have different buying eligibility tomorrow.",
    repair:
      "Make a sale on day three. A purchase the next morning is illegal even with enough cash.",
    complexity:
      "O(n) time and O(1) space. Initialize impossible states below every feasible profit.",
  },
  {
    prompt:
      "A cutter must split a strip from 0 to 10 at 2,4,7. Each cut costs the current piece length. Find the least total over all orders. There may be 100 required cuts.",
    expected: "20",
    choices: [
      "Sort boundaries and try each possible first internal cut, combining both remaining interval costs",
      "Charge only each cut’s distance to its nearest original endpoint",
      "Cut in increasing coordinate order",
    ],
    valid: [0],
    worked:
      "Cut at 4 first for 10. Left and right require 4 and 6. Starting at 2 or 7 leaves a more expensive nested cut.",
    repair:
      "An interval with no interior cut costs zero, even when its length is positive.",
    complexity: "O(k³) time and O(k²) space for k cut points.",
  },
  {
    prompt:
      "A courier may take each parcel at most once. Weight and value pairs are (2,5),(3,7),(4,8). Capacity six. What maximum value fits? Integer capacity, allow time proportional to item count times capacity.",
    expected: "13",
    choices: [
      "For each parcel update capacities downward, adding its value to the previous smaller-capacity state",
      "Update the same row upward to allow another copy immediately",
      "Always take the highest value-to-weight ratio first",
    ],
    valid: [0],
    worked:
      "Weights two and four give thirteen. Taking two then three gives twelve. Descending order leaves the predecessor untouched this pass.",
    repair:
      "A single weight-two item cannot fill a capacity of six three times.",
    complexity: "O(nC) time and O(C) space.",
  },
  {
    prompt:
      "A print shop has unlimited packs of 2,3,5 labels. Count distinct multisets filling exactly ten labels. Order is irrelevant. Generalize to target T with distinct positive sizes and O(types·T) time.",
    expected: "4",
    choices: [
      "Process each size once with decreasing totals",
      "Count all ordered sequences by extending each total with every type",
      "Start with one empty fill, process types outside and totals in increasing order",
    ],
    valid: [2],
    worked:
      "The fills are five twos, two twos plus two threes, one each and two fives. A type can be used again but cannot be reordered into a new fill.",
    repair:
      "At total five, 2+3 and 3+2 are one fill. Preserve the empty base for target zero.",
    complexity:
      "O(types·T) additions and O(T) counts, using sufficiently wide integers.",
  },
  {
    prompt:
      "A robot may install each module once. Resource costs (power, slots) are (2,1),(1,2),(2,2),(1,1). Budgets are four power and four slots. Maximize module count. Require O(n·power·slots) time for positive integer costs.",
    expected: "3",
    choices: [
      "Combine both budgets into one total and ignore their individual caps",
      "Update both axes upward and reuse a module in its own pass",
      "Track both remaining capacities and update both axes downward per module",
    ],
    valid: [2],
    worked:
      "The first, second and fourth spend exactly four of each. All four exceed both caps.",
    repair:
      "Two modules needing mostly power can exceed power even when the combined total fits.",
    complexity: "O(nPS) time and O(PS) space for power P and slots S.",
  },
];
