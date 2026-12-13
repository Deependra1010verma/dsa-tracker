import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";

const sequence = ["24", "24", "19", "19"];
const transfer = ["paid", "no"];
const explanation = {
  diagram: [
    "The first Read Committed SELECT sees the committed quantity 24.",
    "The writer's pending value 19 is still invisible to the other session.",
    "A SELECT issued after commit takes a fresh statement snapshot and sees 19.",
    "Starting a fresh transaction after the commit also sees 19.",
  ],
  transfer: [
    "The Repeatable Read transaction executed BEGIN but had no data statement before the writer committed. Its first snapshot includes PAID.",
    "A separate uncommitted CANCELLED version is invisible to other sessions and rollback keeps it from becoming committed.",
  ],
  interview: [
    "Read Committed ordinary SELECTs use a fresh statement snapshot. Committed changes can appear between reads.",
    "Repeatable Read keeps the snapshot acquired by its first non-transaction-control statement. Neither level sees another session's uncommitted change in this trace.",
  ],
};

export function isolationFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  if (!attempt) return {};
  const result: Feedback = {};
  if (attempt.hintAt)
    result.hint =
      task === "transfer"
        ? "Locate the reader's first data statement. Then compare it with the writer's transaction outcome."
        : "Mark when the reader starts its statement and when the writer publishes the new version.";
  if (attempt.choicesAt) result.choices = ["24", "19", "0"];
  if (!attempt.exposedAt || task === "delayed") return result;
  if (task === "diagram") result.sequence = sequence;
  result.reference = explanation[task];
  const answers = replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (answers && task !== "interview") {
    const expected = task === "diagram" ? sequence : transfer;
    result.matches = expected.map(
      (value, index) => answers[index]?.trim().toLowerCase() === value,
    );
  }
  return result;
}
