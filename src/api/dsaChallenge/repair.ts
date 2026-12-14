import type { MistakeCategory } from "../attempt.js";

// These are suggested exercises after a learner label, never inferred diagnoses.
const practice: Record<string, string> = {
  "Arrays and hashing":
    "Try a duplicate key. Should the lookup store presence, an index or a count?",
  "Two pointers":
    "Prove the discarded endpoint has no better remaining partner.",
  "Sliding window":
    "Write the condition before and after shrinking. Which start cannot be useful again?",
  "Prefix sums":
    "Include the empty prefix and test two different positions with the same total.",
  "Binary search":
    "Trace two adjacent candidates. Mark whether the midpoint stays, then show strict progress.",
  "Linked lists":
    "Name the only pointer into the unprocessed suffix before overwriting a link.",
  "Stack and monotonic stack":
    "Draw the stack before and after a tie. Which position remains unresolved?",
  "Queues and deques":
    "Trace the oldest live element across one expiry and one insertion.",
  "Trees and BSTs":
    "Show the information needed by a parent that a child alone cannot decide.",
  "Heaps and priority queues":
    "Name the root’s meaning and simulate a tie at the cutoff.",
  Backtracking:
    "List everything changed by a branch and restore it before trying a sibling.",
  "Greedy decisions":
    "Exchange the first different choice with an optimum or find a three-item counterexample.",
  "Graph traversal":
    "Draw the vertices, legal transitions and direction. Mark the first discovery of each state.",
  "Topological ordering":
    "Track unfinished prerequisites after removing one ready item. Compare a tie with a cycle.",
  "Union-find":
    "Trace one redundant edge. Why should the group count stay unchanged?",
  "Shortest paths":
    "Compare distances from one source with paying once to connect everybody. Trace a late improvement.",
  "Minimum spanning trees":
    "Compare total construction cost with distances from one source. Certify a cheapest crossing of a cut.",
  "Dynamic programming":
    "Give two histories with the same state. Must their legal futures and best continuation agree?",
  Knapsack:
    "Trace one item twice and check whether an update reads a value from the same pass.",
  Subsequences:
    "Keep the order fixed. Test a tie and show which earlier indices may extend the answer.",
  Intervals:
    "Place two ranges touching at one endpoint. Decide whether that point belongs to both.",
  Tries:
    "Test a word that ends inside a longer word. Compare a prefix with an exact terminal.",
  "Bit manipulation":
    "Choose an unsigned width and trace a repeated bit and the highest bit.",
};
export function repairPrompt(family: string | null, category: MistakeCategory) {
  if (category === "exposure")
    return "Reconstruct the approach tomorrow without reopening the answer.";
  if (category === "base")
    return "Trace the empty input and a singleton before the general case.";
  if (category === "transition")
    return "Trace one transition from a frozen copy of the previous states.";
  return family ? (practice[family] ?? "") : "";
}
