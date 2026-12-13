import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";

const diagram = ["security", "dispatcherservlet", "service", "repository"];
const transfer = ["yes", "409"];

export function springFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  if (!attempt) return {};
  const result: Feedback = {};
  if (attempt.hintAt)
    result.hint =
      task === "transfer"
        ? "Compare the authenticated account and normalized command on both requests."
        : "Trace from the servlet filter chain to the handler and then the transactional persistence operation.";
  if (attempt.choicesAt)
    result.choices = ["repository", "service", "security", "dispatcherservlet"];
  if (!attempt.exposedAt || task === "delayed") return result;
  if (task === "diagram") {
    result.sequence = diagram;
    result.reference = [
      "Security runs before MVC. DispatcherServlet selects the handler and resolves inputs. The service coordinates the transaction, and the repository accesses stored data.",
    ];
  } else if (task === "transfer") {
    result.reference = [
      "The second tenant can create its own shipment because receipt ownership is part of the identity, and they have enough stock.",
      "The original tenant's changed destination conflicts with the completed request receipt. It must receive a conflict rather than an updated or additional shipment.",
    ];
  } else {
    result.reference = [
      "Separate authentication, action authorization and resource ownership. Map request conversion before the controller and business failure inside the service boundary.",
      "Use committed records to distinguish an ambiguous response from a failed operation. Bound retries and verify the behavior with stored rows.",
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
