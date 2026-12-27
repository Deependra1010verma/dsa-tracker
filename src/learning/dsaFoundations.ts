export const dsaFoundations = [
  {
    id:"algorithm-trace", title:"Read pseudocode as a sequence of state changes",
    prompt:"For [2, 5, 1], start prefix = 0. For each x: prefix = prefix + x; emit prefix. What is emitted, and what should an empty input do?",
    answer:"The values are 2, 7 and 8. Empty input emits nothing. The invariant after processing i entries is that prefix equals the sum of the first i entries. Initialization covers i = 0, each addition preserves it, and termination covers the full input.",
    transfer:"If the input can be negative, give a counterexample to treating prefix as an increasing sequence. Try [2, -3, 4].",
  },
  {
    id:"growth-cases", title:"Distinguish growth bounds and input cases",
    prompt:"A membership scan stops at the first match. Count comparisons for a hit at index 0, a hit at the last index and a missing value in n items. How would a uniform position assumption change the average?",
    answer:"The counts are 1, n and n for n > 0. O is an asymptotic upper bound, Ω a lower bound, and Θ both. The best count is Θ(1) and the worst is Θ(n). With exactly one uniformly positioned match, the average is (n+1)/2 and also Θ(n). An average needs an explicit input distribution.",
    transfer:"For an empty input the scan performs zero comparisons. Check whether that changes the asymptotic worst-case bound.",
  },
  {
    id:"sums-and-pairs", title:"Count a triangular loop",
    prompt:"For each i from 0 to n−1, visit j from i+1 through n−1. How many visits for n = 5? What changes when ordered pairs and self-pairs are required?",
    answer:"The costs are 4 + 3 + 2 + 1 + 0 = 10. In general n(n−1)/2 counts unordered distinct pairs. Ordered distinct pairs give n(n−1). Allow self-pairs and the ordered count is n². Emitting all pairs requires output space proportional to that count if stored.",
    transfer:"Compare n² with n log₂ n at n = 1024. Doubling n roughly quadruples the quadratic work and slightly more than doubles n log n.",
  },
  {
    id:"amortized-growth", title:"Account for rare costly operations",
    prompt:"A dynamic array doubles capacity from 1 when full. Count copies while appending 9 values. Can a single append take linear time even when overall append cost averages constant per operation?",
    answer:"The resizes copy 1 + 2 + 4 + 8 = 15 entries, plus 9 ordinary writes. Across n appends geometric growth costs Θ(n) total. One resizing append can still take Θ(n). Amortized cost bounds total work across a sequence and needs no probability assumption.",
    transfer:"If capacity grows by exactly one each time, the copies are 1 + 2 + … + (n−1), so total cost becomes Θ(n²).",
  },
  {
    id:"recursion-and-space", title:"Trace a recurrence and its live stack",
    prompt:"A routine handles its base case at size 1. Otherwise it recurses on only one half and does constant local work. For n = 16, list the sizes and derive time and auxiliary stack space without tail-call elimination.",
    answer:"The sizes are 16, 8, 4, 2, 1. The recursion has Θ(log n) levels. With constant work and constant stack state per frame, time and auxiliary space are Θ(log n). Two recursive calls on disjoint halves instead give Θ(n) total work, but only Θ(log n) live depth if processed sequentially with constant state per frame.",
    transfer:"If every recursive call copies its half into a new array, account for array allocations separately from frame depth.",
  },
  {
    id:"invariant-and-counterexample", title:"Prove a search boundary",
    prompt:"Find the first index with value ≥ 4 in [1, 4, 4, 9]. Start with half-open candidates [0,4). After checking the middle, which side stays? What result represents no match?",
    answer:"At mid 2, the value qualifies, so set hi = 2 without discarding the answer boundary. Mid 1 qualifies, so hi = 1. Mid 0 does not, so lo = 1. The result is 1. Keep the first qualifying index between lo and hi inclusive as a boundary, using n as the sentinel when none qualifies.",
    transfer:"Show why returning immediately on equality can produce index 2. Use a sorted array with all entries equal to test termination.",
  },
  {
    id:"baseline-to-data-structure", title:"Choose the structure from the required operations",
    prompt:"A service must report whether each incoming event ID was seen earlier. Trace [a, b, a] using a list scan and then a set. What changes if it needs the first occurrence index?",
    answer:"Both approaches report new, new, seen. Repeated list scans can take Θ(n²) comparisons. A hash set gives expected Θ(n) total under suitable hashing, with Θ(n) auxiliary space. Use a map from ID to first index when the index is needed, and keep the old value on repeats. If deterministic ordering is required, select a structure that provides it.",
    transfer:"For a bounded integer domain, compare a boolean presence array with a hash set. Include the domain size in your space bound.",
  },
  {
    id:"probability-and-boundary", title:"State what a probability model assumes",
    prompt:"A uniform sample chooses one of five positions in [A, A, B, C, C]. What is the chance of choosing A? What changes when you choose a distinct value uniformly?",
    answer:"Two of five positions yield A, so the first probability is 2/5. Among A, B and C each distinct value is equally likely only in the second experiment, giving 1/3. A random choice over positions need not be uniform over values.",
    transfer:"Draw twice without replacement. The chance both picks are A is (2/5) × (1/4) = 1/10.",
  },
] as const;
