// Server-only engineering decisions. Freeze the first selection with its written rationale.
// The outcomes below are authored counterexamples, never executable submission evidence.
import type { Case } from "./defenses.js";
import { branchAt } from "./interviewClock.js";
type Decision = Pick<Case, "stem" | "branches">;
const exercises: Record<string, Decision> = {
  inventory: {
    stem: "A and padded A identify the same bin. How should a snapshot importer handle this file?",
    branches: [
      [
        "Sum available by trimmed SKU",
        "A would appear to have 60 units.",
        "Two files cover the same depot. Which stock value should the picker see?",
        "Group by source revision.",
        "Two observations of the same stock are not deliveries.",
      ],
      [
        "Keep one trimmed SKU per revision and quarantine blanks",
        "A has 30 units. B is unknown.",
        "What if the same revision arrives with 31 units?",
        "Separate duplicates from conflicts.",
        "Flag unequal values at one revision instead of relying on arrival order.",
      ],
      [
        "Use each raw SKU as a separate bin",
        "Two bins appear for one location.",
        "Which bin would get a return?",
        "Check whitespace.",
        "Normalise before checking uniqueness. Preserve the raw source.",
      ],
    ],
  },
  receipts: {
    stem: "Which staging rule should finance pilot for this extract?",
    branches: [
      [
        "Unique reference across the export",
        "B loses 800 cents.",
        "Who owns the rejected payment?",
        "Inspect both merchants.",
        "A reference is not globally unique.",
      ],
      [
        "Insert every row with a positive amount",
        "The file credits 3,700 cents including unknown money.",
        "How would you undo an unidentified payment?",
        "Separate unidentified money.",
        "Positive amounts can be duplicates.",
      ],
      [
        "Unique merchant and reference, quarantine blank keys",
        "Two accepted credits total 2,000 cents. One row repeats and 500 cents await review.",
        "What if the repeated amount differs?",
        "Compare payloads.",
        "Flag the conflict. Never silently replace an accepted financial record.",
      ],
    ],
  },
  operations: {
    stem: "Which import should drive the count on the supervisor screen?",
    branches: [
      [
        "Keep one valid amount per ID and count rejected rows separately",
        "One valid item worth 30 cents and one reject.",
        "Can we mark the shift final when a page is missing?",
        "Check the continuation token.",
        "The valid count is provisional until every page is reconciled.",
      ],
      [
        "Coerce invalid amounts to zero and count distinct IDs",
        "The dashboard would count two valid items.",
        "How can finance distinguish missing values from real zeroes?",
        "Preserve validation status.",
        "Zero would hide the rejected amount.",
      ],
      [
        "Drop invalid amounts and sum all remaining rows",
        "The report would show 60 cents.",
        "Can the operator trace the second 30 cents?",
        "Compare stable IDs.",
        "Validate before aggregation and deduplicate across pages.",
      ],
    ],
  },
};
export function checkView(id: string, n: number, choice?: number) {
  const item = exercises[id];
  if (!item || n < 3) return;
  const branch = branchAt(item.branches, choice);
  return {
    prompt: item.stem,
    options: item.branches.map((b) => b[0]),
    selected: branch?.[0],
    outcome: branch?.[1],
    follow: branch?.[2],
    comparison: n >= 5 ? branch?.[4] : undefined,
  };
}
export function objection(
  first: number,
  c: { owner: string; target: string; tension: string },
) {
  if (first === 0 || first === 3)
    return (
      "Sponsor · " +
      c.tension +
      " Which part of the current process can safely wait?"
    );
  if (first === 1 || first === 5)
    return (
      "Operator · " +
      c.owner +
      " How will I notice a rejected row before I act on it?"
    );
  return (
    "Customer · " +
    c.target +
    " What evidence can you show me without exporting private data?"
  );
}
