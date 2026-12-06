import type { Problem } from "../appTypes";

const rules = [
  {
    label: "Advanced reasoning",
    match:
      /bitmask|dijkstra|bellman|topological|interval dp|segment tree|disjoint set|union.find|strongly connected|state compression/i,
    reason:
      "Requires reasoning about state, ordering, or a specialized data structure.",
  },
  {
    label: "Pattern transfer",
    match:
      /two.pointer|sliding.window|binary.search|dynamic.programming|backtracking|graph|breadth.first|depth.first|monotonic|prefix.sum|greedy/i,
    reason:
      "Practices an algorithmic pattern reusable across different constraints.",
  },
  {
    label: "Foundations",
    match:
      /basic|foundation|array|string|hash|linked.list|stack|queue|sorting|recursion|traversal/i,
    reason:
      "Builds fluency with a core structure or operation used in interview implementations.",
  },
];
export const focusLabels = rules.map((r) => r.label);
export function interviewFocus(
  p: Pick<Problem, "pattern" | "roadmapSection" | "topic" | "tags" | "title">,
) {
  const evidence = [
    p.pattern,
    p.roadmapSection,
    p.topic.name,
    ...p.tags,
    p.title,
  ];
  return rules.flatMap((rule) => {
    const source = evidence.find((t) => t && rule.match.test(t));
    return source
      ? [
          {
            label: rule.label,
            reason: rule.reason + " Matched “" + source + "”.",
          },
        ]
      : [];
  });
}
