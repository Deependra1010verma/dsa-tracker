import { seedRank } from "./bank.js";
import type { Exercise } from "../learning/javaCollections.js";

// A seed chooses one coherent case. Every phase stays on the same problem.
const scenarios = [
  {
    id: "relay",
    title: "Relay coverage",
    practice: "Network Delay Time",
    brief:
      "A station sends a bulletin across directed relays with nonnegative delays. Given a start station and deadline, return every station reached by that time. There may be duplicate links and isolated stations.",
    invariant:
      "The earliest settled arrival cannot be improved through an unsettled station with nonnegative edge delays.",
    cases:
      "Include zero-delay links, disconnected stations, repeated edges and arrival exactly at the deadline.",
  },
  {
    id: "shifts",
    title: "Rest periods",
    practice: "House Robber",
    brief:
      "A technician can accept jobs in a fixed sequence. Each job pays a nonnegative amount and blocks the next job if accepted. Return a maximum-pay selection, including the chosen job indices. Any optimal selection is acceptable.",
    invariant:
      "An optimal prefix either skips its last job or takes it alongside an optimal compatible prefix. Store enough information to reconstruct the choices.",
    cases:
      "Try empty input, one job, all zeroes and a tie between one large job and two smaller jobs.",
  },
  {
    id: "rooms",
    title: "Shared recording booth",
    practice: "Non-overlapping Intervals",
    brief:
      "Reserve one booth for the greatest number of equally valuable recording slots. Each request has an ID and a fixed start strictly before its end. Touching slots are compatible. Return the IDs you accept.",
    invariant:
      "Replacing the first compatible slot with one finishing earlier cannot invalidate any later reservation.",
    cases:
      "Try identical finish times, nested slots, touching endpoints and an empty list.",
  },
  {
    id: "stream",
    title: "Incident window",
    practice: "Longest Substring Without Repeating Characters",
    brief:
      "An ordered stream contains incident codes. Return the earliest longest consecutive slice containing at most K distinct codes. Give half-open indices; K can be zero. The complete input fits in memory.",
    invariant:
      "After shrinking a window to at most K distinct codes, it is the longest valid suffix for its right endpoint.",
    cases:
      "Test zero budget, all equal codes, distinct codes, and two equally long windows.",
  },
] as const;
const costs: Record<string,string> = {
  relay: "Define V stations and E directed links. Adjacency lists take O(V+E) space. In a heap implementation that reinserts improved arrivals, up to O(E+1) queue entries can be live and the heap work is O((E+1) log(E+2)). Add the graph and result traversal separately.",
  shifts: "The recurrence processes n jobs in O(n) time. Pay alone can use O(1) working state. Reconstructing chosen indices typically keeps O(n) predecessor decisions, plus the returned indices.",
  rooms: "Sorting by finish takes O(n log n) comparisons and the greedy scan O(n). Report auxiliary sorting and output storage separately for the implementation chosen.",
  stream: "Each index enters and leaves the window at most once, so expected time is O(n) with expected constant-time frequency updates. Auxiliary storage depends on live keys. Return indices without copying a slice.",
};
const phases = [
  [
    "clarify",
    "Clarify requirements",
    "What would you ask before coding? State assumptions about boundaries, ties and the required output.",
  ],
  [
    "approach",
    "Design an approach",
    "Describe a baseline and your improved approach. State the invariant and why it solves the problem.",
  ],
  [
    "cost",
    "Analyze complexity",
    "Define the input sizes. Bound worst-case time and auxiliary storage, including any output-dependent cost.",
  ],
  [
    "code",
    "Draft the implementation",
    "Write your independent implementation or precise pseudocode. Code is saved as text.",
  ],
  [
    "cases",
    "Review edge cases",
    "Give two adversarial inputs with expected results. Walk through one using your code.",
  ],
] as const;
export function dsaQuestions(seed: number, avoid: readonly string[]) {
  const recent = new Set(avoid);
  const ordered = [...scenarios].sort(
    (a, b) =>
      Number(recent.has(a.id + "-code")) - Number(recent.has(b.id + "-code")) ||
      seedRank(seed, a.id) - seedRank(seed, b.id) ||
      a.id.localeCompare(b.id),
  );
  return phases.map(([phase]) => ordered[0].id + "-" + phase);
}
type Item = Exercise & {
  id: string;
  sourceUrls: string[];
  mistake?: string;
  practice: string;
};
export const dsaBank = new Map(
  scenarios.flatMap((s) =>
    phases.map(([id, title, instruction]) => {
      const key = s.id + "-" + id;
      const question: Item = {
        id: key,
        title,
        mode: "response",
        prompt: s.brief + "\n\n" + instruction,
        practice: s.practice,
        explanation:
          id === "cases"
            ? s.cases
            : id === "cost"
              ? costs[s.id]
              : s.invariant,
        followUps: [
          s.cases,
          "Compare your approach with the catalog problem “" +
            s.practice +
            "”.",
        ],
        sourceUrls: [],
      };
      return [key, question] as const;
    }),
  ),
);
