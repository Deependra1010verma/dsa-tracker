import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";

const diagram = ["ledger", "worker y", "invoice", "yes"];
const transfer = ["cobalt", "no"];

export function locksFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  if (!attempt) return {};
  const result: Feedback = {};
  if (attempt.hintAt)
    result.hint =
      "Draw one arrow from each waiting worker to the current owner of the resource.";
  if (attempt.choicesAt)
    result.choices = ["ledger", "invoice", "worker x", "worker y", "yes", "no"];
  if (!attempt.exposedAt || task === "delayed") return result;
  if (task === "diagram") {
    result.sequence = diagram;
    result.reference = [
      "Worker X holds Ledger and wants Invoice. Worker Y holds Invoice and waits for Ledger. The two directed waits make a cycle.",
    ];
  } else if (task === "transfer") {
    result.reference = [
      "X owns Amber and is waiting for Cobalt, which Y owns.",
      "Y cannot proceed under these modeled rules while X holds Amber. A shared total order across these resources would prevent this cycle.",
    ];
  } else {
    result.reference = [
      "Compare the lock owners and the next request for each worker, then look for a circular wait. A worker blocked behind a lock owner that can still complete is an ordinary wait.",
      "Apply the same total acquisition order on every path, or redesign to avoid holding multiple locks together.",
    ];
  }
  const answers = replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (answers && task !== "interview") {
    result.matches = (task === "diagram" ? diagram : transfer).map(
      (expected, i) => answers[i]?.trim().toLowerCase() === expected,
    );
  }
  return result;
}
