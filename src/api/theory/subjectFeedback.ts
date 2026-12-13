import type { Activity, Feedback, RecallAttempt } from "./visualRecall.js";

const keys = {
  devops: {
    steps: ["commit", "test", "digest", "promote"],
    transfer: ["no", "yes"],
    choices: ["digest", "promote", "test", "commit"],
    hint: "Check whether old readers can interpret the committed schema before restoring traffic.",
    diagram: "Identify the source commit, verify it with tests, record the immutable image digest and promote those same bytes under the target configuration.",
    resolution: [
      "Route reversal alone cannot make the old invoice binary succeed. The committed migration removed a field it still reads.",
      "Yes, pause and verify a compatibility repair or a corrected forward release. The later action still needs a smoke test under representative traffic.",
    ],
    interview: [
      "Begin with a versioned build and an additive schema migration. Keep both readers working during the rollout, gate expansion on cohort data and maintain scoped runtime credentials.",
      "If customer errors rise, pause exposure, verify old-reader compatibility and recover using user-facing success signals and queued work.",
    ],
  },
  lld: {
    steps: ["availability", "claim", "loan", "response"],
    transfer: ["no", "8"],
    choices: ["loan", "response", "availability", "claim"],
    hint: "Separate the state owner, the transition and what the caller sees.",
    diagram: "The availability check and exclusive claim share a boundary. The persisted loan binds the borrower and tool before the caller receives the response.",
    resolution: [
      "Desk B cannot obtain a loan while loan 7 owns the camera.",
      "The repeated close checks loan 7 and leaves loan 8 active. Separate desks can enforce this with a transaction and one database constraint on active tool ownership.",
    ],
    interview: [
      "Define a loan state machine with a distinct loan identity. Make the active-loan constraint hold across every entrance to the workflow.",
      "For a second desk, move shared guarantees to storage. Exercise simultaneous checkouts and a delayed close of a superseded loan.",
    ],
  },
  hld: {
    steps: ["outbox", "queue", "worker", "ack"],
    transfer: ["1", "no"],
    choices: ["queue", "ack", "worker", "outbox"],
    hint: "Count stored outcomes separately from deliveries. Trace work through each owner.",
    diagram: "Persist the outbox intent with the original change. Publish to a queue. The worker handles the message and acknowledges after it records the outcome.",
    resolution: [
      "Only one export result is committed for E8 because its receipt is stored atomically with the effect. The broker delivered it twice.",
      "Moving E9 to dead letter records a failure for investigation. It is not a successful export.",
    ],
    interview: [
      "Model peak export admission and completed-report reads separately. Bound queue size, choose an owner for each report and capture a durable worker result.",
      "For a lost acknowledgement, use stable identity and transactional receipt. Measure user-facing delay and the rate of reports completing within the stated deadline.",
    ],
  },
} as const;

export function subjectFeedback(area: keyof typeof keys, task: Activity, attempt?: RecallAttempt, replay?: string[]): Feedback {
  if (!attempt) return {};
  const key = keys[area];
  const feedback: Feedback = {};
  if (attempt.hintAt) feedback.hint = key.hint;
  if (task === "diagram" && attempt.choicesAt) feedback.choices = [...key.choices];
  if (!attempt.exposedAt) return feedback;
  const answers = replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (task === "diagram") {
    feedback.reference = [key.diagram];
    feedback.sequence = [...key.steps];
    if (answers) feedback.matches = key.steps.map((step,i) => {
      const answer = answers[i]?.trim().toLowerCase();
      return answer === step || (step === "queue" && answer === "broker");
    });
  }
  if (task === "transfer") {
    feedback.reference = [...key.resolution];
    if (answers) feedback.matches = key.transfer.map((expected,i) => answers[i]?.trim().toLowerCase() === expected);
  }
  if (task === "interview") feedback.reference = [...key.interview];
  return feedback;
}
