import type { GeneralNote } from "./types.js";

type DemoPractice = {
  topic: string;
  title: string;
  solvedDaysAgo: number;
  reviews?: number[];
  revisitDaysAgo?: number;
  rating?: number;
  pinned?: boolean;
  shortNote?: string;
  longNote?: string;
  codeSnippet?: string;
  mistakeLog?: string;
};

export const demoPractice: DemoPractice[] = [
  {
    topic: "arrays", title: "Two Sum", solvedDaysAgo: 150,
    reviews: [149, 146, 139, 125, 95, 35], rating: 9, pinned: true,
    shortNote: "Look up the complement before inserting the current index.",
    longNote: "Maintain a map of the values before index i. A complement found in that map gives a distinct index. Average O(n) time and O(n) space.",
    codeSnippet: "unordered_map<int, int> seen;\nfor (int i = 0; i < nums.size(); ++i) {\n  auto it = seen.find(target - nums[i]);\n  if (it != seen.end()) return {it->second, i};\n  seen[nums[i]] = i;\n}\nreturn {};",
  },
  { topic: "foundation", title: "Climbing Stairs", solvedDaysAgo: 61, reviews: [60, 57, 50], rating: 8 },
  { topic: "arrays", title: "Binary Search", solvedDaysAgo: 46, reviews: [45, 42, 35], rating: 8 },
  {
    topic: "arrays", title: "Longest Substring Without Repeating Characters", solvedDaysAgo: 38,
    reviews: [37, 34], revisitDaysAgo: 2, rating: 5, pinned: true,
    shortNote: "Move the left boundary forward only.",
    mistakeLog: "On `abba`, assigning left directly can move the window backward. Take max(left, lastSeen[c] + 1).",
  },
  { topic: "arrays", title: "Maximum Subarray", solvedDaysAgo: 29, reviews: [28, 25, 18], rating: 7 },
  { topic: "arrays", title: "Merge Intervals", solvedDaysAgo: 24, reviews: [23, 20, 13], rating: 8 },
  {
    topic: "arrays", title: "Minimum Window Substring", solvedDaysAgo: 21, reviews: [20, 17],
    revisitDaysAgo: 1, rating: 4, pinned: true,
    shortNote: "Count satisfied character requirements and shrink only while all are met.",
  },
  { topic: "linked-list", title: "Reverse Linked List", solvedDaysAgo: 19, reviews: [18, 15, 8], rating: 8 },
  { topic: "linked-list", title: "Merge Two Sorted Lists", solvedDaysAgo: 16, reviews: [15, 12, 5], rating: 8 },
  { topic: "stack", title: "Valid Parentheses", solvedDaysAgo: 13, reviews: [12, 9, 2], rating: 9 },
  { topic: "stack", title: "Daily Temperatures", solvedDaysAgo: 11, reviews: [10, 7, 0], rating: 7 },
  {
    topic: "binary-search", title: "Aggressive Cows", solvedDaysAgo: 32,
    reviews: [31, 28, 21, 7], rating: 7,
    shortNote: "A greedy placement check is monotone in the proposed minimum distance.",
  },
  { topic: "trees", title: "Burning Tree", solvedDaysAgo: 12, reviews: [11, 8, 1], rating: 6 },
  {
    topic: "graph", title: "Number of Islands", solvedDaysAgo: 9, reviews: [8, 5],
    revisitDaysAgo: 2, rating: 6, pinned: true,
    shortNote: "Mark cells when enqueuing them so a neighbor cannot enqueue them again.",
  },
  {
    topic: "graph", title: "Course Schedule", solvedDaysAgo: 7, reviews: [6, 3], rating: 6,
    shortNote: "Kahn’s algorithm succeeds if all courses leave the queue.",
    longNote: "Build edges from prerequisites to dependent courses. Start with indegree-zero courses and check the processed count at the end.",
  },
  { topic: "backtracking", title: "Subsets", solvedDaysAgo: 5, reviews: [4, 1], rating: 7 },
  { topic: "dynamic-programming", title: "House Robber", solvedDaysAgo: 3, reviews: [2], rating: 7 },
  {
    topic: "dynamic-programming", title: "Coin Change", solvedDaysAgo: 2, reviews: [1],
    revisitDaysAgo: 0, rating: 5, pinned: true,
    shortNote: "Define dp[x] as the fewest coins needed for amount x.",
    mistakeLog: "An unreachable predecessor must stay unreachable. Check the sentinel before adding a coin.",
  },
  { topic: "sliding-window", title: "Sliding Window Maximum", solvedDaysAgo: 0, rating: 6 },
  { topic: "set2-two-pointers", title: "Two Sum", solvedDaysAgo: 62, reviews: [61, 58, 51], rating: 8 },
  { topic: "set2-two-pointers", title: "Trapping Rain Water", solvedDaysAgo: 29, reviews: [28, 25], rating: 5, revisitDaysAgo: 2 },
  { topic: "set2-linked-list", title: "Reverse Linked List", solvedDaysAgo: 14, reviews: [13, 10, 3], rating: 8 },
  { topic: "set2-linked-list", title: "Merge Two Sorted Lists", solvedDaysAgo: 4, reviews: [3, 0], rating: 7 },
  { topic: "set2-strings", title: "Longest Substring Without Repeating Characters", solvedDaysAgo: 3, reviews: [2], rating: 7 },
  { topic: "set2-stack", title: "Largest Rectangle in Histogram", solvedDaysAgo: 2, reviews: [1], rating: 5, pinned: true },
  { topic: "set2-stack", title: "Valid Parentheses", solvedDaysAgo: 0, rating: 8 },
  { topic: "set3-recursion", title: "Climbing Stairs", solvedDaysAgo: 63, reviews: [62, 59, 52], rating: 9 },
  { topic: "set3-graphs", title: "Strongly Connected Components", solvedDaysAgo: 28, reviews: [27, 24], rating: 5, revisitDaysAgo: 1, pinned: true },
  { topic: "set3-linked-list", title: "Reverse Linked List", solvedDaysAgo: 14, reviews: [13, 10, 3], rating: 8 },
  { topic: "set3-strings", title: "Longest Substring Without Repeating Characters", solvedDaysAgo: 5, reviews: [4, 1], rating: 7 },
  { topic: "set3-graphs", title: "Number of Islands", solvedDaysAgo: 3, reviews: [2], rating: 7 },
  { topic: "set3-stack", title: "Largest Rectangle in Histogram", solvedDaysAgo: 2, reviews: [1], rating: 5 },
  { topic: "set3-dynamic-programming", title: "House Robber", solvedDaysAgo: 0, rating: 7 },
];

export const demoNotes: GeneralNote[] = [
  {
    _id: "demo-note:graph-review",
    title: "Graph review checklist",
    category: "Algorithmic Patterns",
    summary: "Choose a traversal, define the visited state, and test a disconnected input.",
    content: "For Number of Islands, scan each cell and launch a traversal only from unvisited land. For Course Schedule, count processed vertices to detect a cycle.",
    keyTakeaways: ["Mark vertices on enqueue.", "A single traversal may not cover a disconnected graph."],
    tags: ["Graphs", "BFS", "Topological sort"],
    importance: "Essential",
    isPinned: true,
  },
  {
    _id: "demo-note:dp-correction",
    title: "Coin Change mistake log",
    category: "Mistakes & Anti-Patterns",
    summary: "Treat unreachable subproblems explicitly.",
    content: "Use dp[0] = 0. Try each coin against reachable predecessors. Test [2] with amount 3 before moving on to larger examples.",
    tags: ["Dynamic programming", "Edge cases"],
    importance: "Important",
    isPinned: false,
  },
];
