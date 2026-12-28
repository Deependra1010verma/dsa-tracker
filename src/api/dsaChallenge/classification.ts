import { decisions, withheld } from "./catalogV2.js";
import { problemAddress } from "../webUrl.js";
import { catalogV1, unresolvedNotes } from "./catalogV1.js";

// Stable codes survive display order changes. These are suggested foundations, never eligibility gates.
const taxonomy = {
  A: ["Arrays and hashing", "Foundation"],
  P: ["Two pointers", "Arrays and hashing"],
  W: ["Sliding window", "Two pointers"],
  F: ["Prefix sums", "Arrays and hashing"],
  B: ["Binary search", "Arrays and hashing"],
  L: ["Linked lists", "Foundation"],
  S: ["Stack and monotonic stack", "Arrays and hashing"],
  Q: ["Queues and deques", "Linked lists"],
  N: ["Trees and BSTs", "Stack and monotonic stack"],
  H: ["Heaps and priority queues", "Trees and BSTs"],
  R: ["Backtracking", "Stack and monotonic stack"],
  Y: ["Greedy decisions", "Arrays and hashing"],
  G: ["Graph traversal", "Queues and deques"],
  O: ["Topological ordering", "Graph traversal"],
  U: ["Union-find", "Graph traversal"],
  J: ["Shortest paths", "Graph traversal"],
  M: ["Minimum spanning trees", "Union-find"],
  D: ["Dynamic programming", "Arrays and hashing"],
  K: ["Knapsack", "Dynamic programming"],
  Z: ["Subsequences", "Dynamic programming"],
  I: ["Intervals", "Greedy decisions"],
  T: ["Tries", "Trees and BSTs"],
  X: ["Bit manipulation", "Foundation"],
} as const;
export const patterns = Object.values(taxonomy);
export const familyNames = patterns.map(([name]) => name);
const index = new Map(catalogV1.map((row) => [row[0], row]));
const originalEdition = "address-v1";
export function classifyV1(url: string) {
  const address = problemAddress(url ?? "");
  const row = address && index.get(address);
  if (!row)
    return {
      edition: originalEdition,
      address,
      status: "unverified" as const,
      confidence: "unknown",
      primary: null,
      secondary: [],
      prerequisites: [],
      technique: null,
      structure: null,
      alternative: null,
      constraint: null,
      insight:
        address && unresolvedNotes.has(address)
          ? "No supported family assignment. The curriculum notes need a closer taxonomy or destination review."
          : "No supported family assignment. Verify the destination and requirements first.",
    };
  const [first, ...others] = [...row[1]].map(
    (code) => taxonomy[code as keyof typeof taxonomy],
  );
  const reviewed = row.length === 7;
  return {
    edition: originalEdition,
    address,
    status: reviewed ? ("reviewed" as const) : ("inferred" as const),
    confidence: reviewed ? "supported" : "provisional",
    primary: first[0],
    secondary: others.map((o) => o[0]),
    prerequisites: [first[1]],
    technique: row[2],
    constraint: row[3] ?? null,
    structure: row[5] ?? null,
    alternative: row[6] ?? null,
    insight:
      row[4] ??
      "Provisional match from the original curriculum’s exercise-specific teaching notes. Check the provider statement before relying on this choice.",
  };
}
export const edition = "address-v2";
// Memoize only immutable curriculum metadata for known external destinations.
// Custom links and user records never enter this process-wide lookup.
const reviewed = new Map<string, ReturnType<typeof describe>>();
export function classify(url: string) {
  const address = problemAddress(url ?? "");
  const hit = address && reviewed.get(address);
  if (hit) return hit;
  const result = describe(url);
  if (result.address && decisions[result.address] && reviewed.size < 1024) reviewed.set(result.address, result);
  return result;
}
function describe(url: string) {
  const base = classifyV1(url);
  const key = base.address ?? "";
  const change = decisions[key];
  const pending = withheld[key];
  if (!change) {
    const unknown = classifyV1("");
    return {
      ...unknown,
      edition,
      address: base.address,
      identity: pending?.[0],
      complexity: null,
      evidence: "Externally constrained",
      uncertainty: pending?.[1] ?? "Destination unverified",
    };
  }
  const [
    codes,
    technique,
    constraint,
    insight,
    alternative,
    bounds,
    source,
    identity,
  ] = change;
  const [first, ...others] = [...codes].map(
    (code) => taxonomy[code as keyof typeof taxonomy],
  );
  const [time, space] = bounds.split(/,(?![^()]*\))/);
  const common = {
    edition,
    identity,
    complexity: "Time O(" + time.trim() + ") · space O(" + space.trim() + ")",
    evidence:
      source === "19B"
        ? "19B individual review"
        : source === "provider"
          ? "Public provider statement"
          : "Curriculum explanation and algorithm review",
    uncertainty:
      source === "provider"
        ? "Check for provider changes."
        : "Current external statement not independently revalidated.",
  };
  if (source === "19B") return { ...base, ...common };
  return {
    ...base,
    ...common,
    primary: first[0],
    secondary: others.map((t) => t[0]),
    prerequisites: [first[1]],
    technique,
    constraint,
    insight,
    alternative,
    structure: null,
    status: "reviewed" as const,
    confidence:
      source === "provider" ? "provider supported" : "curriculum supported",
  };
}
export type Classification = ReturnType<typeof classify>;
export function matchesFamily(info: Classification, name: string) {
  return (
    info.primary === name || info.secondary.some((other) => other === name)
  );
}
