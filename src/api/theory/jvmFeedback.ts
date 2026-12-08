import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";
const key = ["1", "latest", "yes", "no"];
const explanations = [
  "Two local names can point to one job identity. Assignment copies a reference.",
  "The live registry’s latest field retains the job, which retains its buffer.",
  "After the last root path disappears the isolated pair is eligible, even with a cycle.",
  "Eligibility does not tell you whether or when storage has been reclaimed.",
];
export function jvmFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  const result: Feedback = {};
  if (!attempt) return result;
  if (attempt.hintAt)
    result.hint =
      task === "transfer"
        ? "Start at the live scheduler and follow only arrows that still exist."
        : "Cross out the removed arrows, then walk from every surviving root.";
  if (attempt.choicesAt)
    result.choices = ["yes", "2", "request", "no", "latest", "1", "alias"];
  if (!attempt.exposedAt) return result;
  if (task === "diagram") result.sequence = key;
  result.reference =
    task === "diagram"
      ? explanations
      : task === "interview"
        ? [
            "A reference is a value that can lead to an object. Setting one variable to null clears that path. Look for other live locals or long-lived owners, then follow their fields.",
            "A cycle without any path from a root is eligible in the strong-only model. GC timing is separate. A useful diagnosis names the path and the lifetime that should end it.",
          ]
        : [
            "The pending field retains the callback after cancellation. The callback captures the batch, so clearing the worker’s local variable cannot release it.",
            "No. If the scheduler unlinks the callback and no other root reaches the batch, the batch and its pages can form a wholly unreachable cycle. Verify the unlink at cancellation.",
          ];
  const answers = replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (answers && task !== "interview")
    result.matches = (task === "diagram" ? key : ["pending", "no"]).map(
      (answer, i) => answers[i]?.trim().toLowerCase() === answer,
    );
  return result;
}
