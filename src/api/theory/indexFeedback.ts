import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";

const route = ["root", "leaf", "right", "no"];
const diagram = [
  "Start at the root. Its separators guide the search to a child interval.",
  "Inspect the selected leaf to find a matching key. A separator match alone returns no row.",
  "Follow the right leaf link to continue an ascending range.",
  "A missing point key returns no row after inspection of its candidate leaf.",
];
const interview = [
  "Explain how internal separators route to a leaf and how linked leaves extend a range without restarting at the root.",
  "Separate logical visits from physical reads. Index writes also maintain extra pages. A query matching much of the table can favor scanning because following the index may still require many scattered row reads.",
];
const transfer = [
  "The time index helps identify matches, but the dispatch job projects payloads from nearly all orders. The ordered index could send the plan to many scattered table pages.",
  "The import can take more work. The index also tracks newly inserted order entries. Check the actual plan and buffer statistics before attributing the slowdown to storage or the cache.",
];
export function indexFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  const answer: Feedback = {};
  if (!attempt) return answer;
  if (attempt.hintAt)
    answer.hint =
      task === "transfer"
        ? "Read the selected columns and the match fraction. Consider where the payload is stored."
        : "Separate routing, matching and moving to an adjacent page.";
  if (attempt.choicesAt)
    answer.choices = ["leaf", "left", "yes", "root", "right", "no"];
  if (!attempt.exposedAt) return answer;
  if (task === "diagram") answer.sequence = route;
  answer.reference =
    task === "diagram" ? diagram : task === "transfer" ? transfer : interview;
  const responses =
    replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (responses && task !== "interview") {
    const expected = task === "diagram" ? route : ["table", "yes"];
    answer.matches = expected.map((value, i) => {
      const actual = responses[i]?.trim().toLowerCase();
      return (
        actual === value ||
        (task === "diagram" && i === 0 && actual === "i0") ||
        (task === "transfer" && i === 0 && actual === "heap")
      );
    });
  }
  return answer;
}
