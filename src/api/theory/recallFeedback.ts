import { indexRef, jvmRef, networkRef, type EpisodeRef } from "./contract.js";
import { indexFeedback } from "./indexFeedback.js";
import { jvmFeedback } from "./jvmFeedback.js";
import { visualFeedback } from "./visualFeedback.js";
import type { Activity, RecallAttempt } from "./visualRecall.js";
const feedback = {
  [indexRef]: indexFeedback,
  [jvmRef]: jvmFeedback,
  [networkRef]: visualFeedback,
};
export function recallFeedback(
  episode: EpisodeRef,
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
) {
  return episode in feedback
    ? feedback[episode as keyof typeof feedback](task, attempt, replay)
    : {};
}
