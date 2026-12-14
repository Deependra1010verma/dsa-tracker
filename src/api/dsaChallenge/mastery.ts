import type { Attempt } from "../attempt.js";
import { summarizePractice } from "../practiceEvidence.js";
import type { RecordedReviewOutcome } from "../reviewOutcome.js";
import type { MasteryAssessment } from "./contract.js";
import { viewChallenge, type ChallengeSession } from "./session.js";

const dayMs = 86_400_000;

export function assessMastery(
  attempts: readonly Attempt[] = [],
  recalls: readonly RecordedReviewOutcome<string | Date>[] = [],
  sessions: readonly ChallengeSession[] = [],
  now: Date,
): MasteryAssessment {
  const reports = attempts.filter((row) => row.report?.source === "learner" && Date.parse(row.finishedAt) <= +now);
  const exposed = (attempt:Attempt)=>attempt.mistakeEdits?.at(-1)?.categories.includes("exposure");
  const independent = reports.filter(a=>a.outcome==="Solved independently"&&!exposed(a));
  const dependent = reports.filter(a=>exposed(a)||a.outcome==="Solved with hints"||a.outcome==="Solved after explanation");
  const attemptsAt = (rows: Attempt[]) => rows.map(({ finishedAt }) => Date.parse(finishedAt));
  const liveRecalls = recalls.filter(({ reviewedAt }) => +new Date(reviewedAt) <= +now);
  const latestRecall = liveRecalls.reduce<RecordedReviewOutcome<string | Date> | undefined>(
    (latest, next) => !latest || +new Date(next.reviewedAt) >= +new Date(latest.reviewedAt) ? next : latest, undefined);
  const repeat = summarizePractice(reports).mistakes.filter(({ attempts: count }) => count >= 2);
  const observations = attempts.flatMap(({ evidence }) => evidence ?? []).filter(({ recordedAt }) => Date.parse(recordedAt) <= +now);
  const checks = sessions.map((session) => ({ session, view: viewChallenge(session) }));
  const eventAt = (session: ChallengeSession, action: string) => {
    const entry = session.events.find((item) => item.action === action);
    const time = entry ? Date.parse(entry.at) : -Infinity;
    return time <= +now ? time : -Infinity;
  };
  const adverseRecall = latestRecall && latestRecall.outcome !== "independent" ? +new Date(latestRecall.reviewedAt) : -Infinity;
  const adverseAttempt = Math.max(-Infinity, ...attemptsAt([...dependent, ...reports.filter(({ outcome }) => outcome === "Unsuccessful")]));
  const adverseMistake = Math.max(-Infinity, ...repeat.map(({ lastAt }) => Date.parse(lastAt)));
  const latestCheck = (kind: "blind" | "transfer") => checks.flatMap(({ session, view }) => {
    const answer = kind === "blind" ? view.blind.answer : view.transfer?.answer;
    const at = eventAt(session, kind === "blind" ? "blind-answer" : "transfer-answer");
    return answer && Number.isFinite(at) ? [{ correct: answer.correct, at }] : [];
  }).sort((a, b) => b.at - a.at || Number(a.correct) - Number(b.correct))[0];
  const lastBlind = latestCheck("blind");
  const lastTransfer = latestCheck("transfer");
  const adverseCheck = Math.max(lastBlind?.correct === false ? lastBlind.at : -Infinity,
    lastTransfer?.correct === false ? lastTransfer.at : -Infinity);
  const cutoff = Math.max(adverseRecall, adverseAttempt, adverseMistake, adverseCheck);
  const independentTimes = attemptsAt(independent).filter((time) => time > cutoff).sort((a, b) => a - b);
  const first = independentTimes[0] ?? Infinity;
  const spacedAttempts = independentTimes.length >= 2 && independentTimes.at(-1)! - first >= dayMs;
  const delayed = liveRecalls.filter(({ reviewedAt, outcome }) => outcome === "independent" && +new Date(reviewedAt) - first >= dayMs);
  const recognized = lastBlind?.correct === false ? [] : checks.filter(({ session, view }) => !view.practiceOnly && view.blind.answer?.correct &&
    !view.blind.answer.assisted && Number.isFinite(eventAt(session, "blind-answer")));
  const transferred = lastTransfer?.correct === false ? [] : checks.filter(({ session, view }) => view.transfer?.answer?.correct &&
    view.transfer.answer.heldOut && Number.isFinite(eventAt(session, "transfer-answer")));
  const counts = { independent: independent.length, assisted: dependent.length, delayedRecall: delayed.length,
    blind: recognized.length, transfer: transferred.length, repeatedLabels: repeat.length,
    observed: observations.filter(({ source }) => source === "workspace" || source === "browser-extension").length,
    judgeVerified: observations.filter(({ assurance }) => assurance === "provider-verified").length,
    localReported: observations.filter(({ assurance }) => assurance === "local-reported").length,
  };
  const requirements = [
    { text: "Two reported independent attempts at least 24 hours apart", met: spacedAttempts },
    { text: "Independent scheduled recall at least 24 hours after a qualifying attempt", met: !!delayed.length },
    { text: "Correct initial contextual choice without a hint", met: !!recognized.length },
    { text: "Correct linked transfer check without hints or prior solution exposure", met: !!transferred.length },
  ];
  const result = (state: MasteryAssessment["state"], next: MasteryAssessment["next"], reason: string): MasteryAssessment =>
    ({ counts, requirements, state, next, reason });
  if (requirements.every(({ met }) => met)) {
    return result("demonstrated", "maintain", "The current evidence meets all four contextual pilot requirements. Continue with scheduled recall.");
  }
  if (Number.isFinite(cutoff) && !independentTimes.length) {
    if (cutoff === adverseRecall) return result("needs-practice", "revision", "The latest qualifying recall needed help or was unsuccessful. Trace the core invariant before another attempt.");
    if (cutoff === adverseMistake) return result("needs-practice", "reattempt", "A mistake label recurred on separate attempts. Reproduce the failure and try again independently.");
    if (cutoff === adverseCheck) {
      const transferMiss = checks.some(({ session, view }) => view.transfer?.answer?.correct === false &&
        eventAt(session, "transfer-answer") === cutoff);
      return result("needs-practice", transferMiss ? "transfer" : "blind", "A newer objective check missed. Review its explanation and practice again.");
    }
    return result("needs-practice", "reattempt", "A newer learner report recorded assistance or an unsuccessful attempt. Try an independent reattempt.");
  }
  if (!reports.length && !recognized.length && !transferred.length && !liveRecalls.length)
    return result("insufficient", "reattempt", "Record an attempt to begin collecting evidence. Activity and verdicts alone do not establish independent recall.");
  if (!spacedAttempts) return result("developing", "reattempt", "Record an independent attempt at least 24 hours after the earlier qualifying attempt.");
  if (!delayed.length) return result("developing", "revision", "Use a scheduled recall after the required delay.");
  if (!recognized.length) return result("developing", "blind", checks.some(({ view }) => view.blind.answer)
    ? "Review the pattern. Try mixed practice for an unseen decision after this explanation."
    : "Try the contextual check before opening hints or its explanation.");
  return result("developing", "transfer", checks.some(({ view }) => view.transfer?.solution)
    ? "Practice this pack again. A fresh held-out exercise is needed after solution exposure."
    : "Try an unfamiliar application before revealing its solution.");
}
