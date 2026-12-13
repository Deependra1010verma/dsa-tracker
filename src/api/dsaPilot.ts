// Catalog occurrences, scoped to the original Set 1 topic. Links alone are never identities.
const graphs = [
  ["number-of-islands", "Number of Islands"], ["course-schedule", "Course Schedule"],
  ["course-schedule-ii", "Course Schedule II"], ["redundant-connection", "Redundant Connection"],
  ["network-delay-time", "Network Delay Time"], ["rotting-oranges", "Rotting Oranges"],
];
const dp = [
  ["house-robber", "House Robber"], ["coin-change", "Coin Change"],
  ["partition-equal-subset-sum", "Partition Equal Subset Sum"], ["edit-distance", "Edit Distance"],
  ["unique-paths-ii", "Unique Paths II"],
  ["best-time-to-buy-and-sell-stock-with-cooldown", "Best Time to Buy and Sell Stock with Cooldown"],
];

export const pilotOccurrences = ([["graph", graphs], ["dynamic-programming", dp],
  ["arrays", [["longest-substring-without-repeating-characters", "Longest Substring Without Repeating Characters"]]],
  ["binary-search", [["koko-eating-bananas", "Koko Eating Bananas"]]],
  ["trees", [["binary-tree-level-order-traversal", "Binary Tree Level Order Traversal"]]],
  ["greedy", [["non-overlapping-intervals", "Non-overlapping Intervals"]]]] as const).flatMap(([topic, rows]) =>
  rows.map(([slug, title]) => ({ key: topic + ":" + slug, topic, title, url: "https://leetcode.com/problems/" + slug + "/" })));
const byKey = new Map(pilotOccurrences.map((row) => [row.key, row]));
type ProblemIdentity = {
  problemKey?: string; isSeeded?: boolean; title: string; platformUrl: string;
  topic: { slug?: string } | null;
};

export function pilotOccurrence(problem: ProblemIdentity) {
  if (problem.isSeeded === false) return;
  const topic = problem.topic?.slug;
  const entry = problem.problemKey ? byKey.get(problem.problemKey) : pilotOccurrences.find(
    (row) => row.topic === topic && row.title === problem.title && row.url === problem.platformUrl,
  );
  return entry?.topic === topic ? entry : undefined;
}
