import { devopsRef, lldRef, hldRef, springRef, locksRef, isolationRef, indexRef, jvmRef, networkRef, type EpisodeRef } from "./contract.js";
import { indexFeedback } from "./indexFeedback.js";
import { jvmFeedback } from "./jvmFeedback.js";
import { visualFeedback } from "./visualFeedback.js";
import type { Activity, RecallAttempt } from "./visualRecall.js";
import { isolationFeedback } from "./isolationFeedback.js";
import { locksFeedback } from "./locksFeedback.js";
import { springFeedback } from "./springFeedback.js";
import { subjectFeedback } from "./subjectFeedback.js";
const feedback = {
  [devopsRef]: (...args: Parameters<typeof springFeedback>) => subjectFeedback("devops", ...args),
  [lldRef]: (...args: Parameters<typeof springFeedback>) => subjectFeedback("lld", ...args),
  [hldRef]: (...args: Parameters<typeof springFeedback>) => subjectFeedback("hld", ...args),
  [springRef]: springFeedback,
  [locksRef]: locksFeedback,
  [isolationRef]: isolationFeedback,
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
