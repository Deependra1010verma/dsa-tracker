import { currentMistakes, type Attempt, type MistakeCategory } from "./attempt.js";

export type PracticeDigest = {
  reports: number;
  reportedOutcomes: Partial<Record<Attempt["outcome"], number>>;
  mistakes: { category: MistakeCategory; attempts: number; lastAt: string; lastAttemptId: string }[];
};
export type PilotPractice = PracticeDigest & {
  id: string;
  title: string;
  topic: string;
};

const compareText = (a: string, b: string) => a < b ? -1 : a === b ? 0 : 1;

export function summarizePractice(attempts: readonly Attempt[] = []): PracticeDigest {
  const reportedOutcomes: PracticeDigest["reportedOutcomes"] = {};
  const mistakes = new Map<MistakeCategory, PracticeDigest["mistakes"][number]>();
  let reports = 0;
  for (const attempt of attempts) {
    if (attempt.report?.source !== "learner") continue;
    reports++;
    reportedOutcomes[attempt.outcome] = (reportedOutcomes[attempt.outcome] ?? 0) + 1;
    const latest = currentMistakes(attempt);
    if (latest?.source !== "learner") continue;
    for (const category of latest.categories) {
      const previous = mistakes.get(category);
      const isLatest = !previous || latest.at > previous.lastAt ||
        (latest.at === previous.lastAt && compareText(attempt.id, previous.lastAttemptId) < 0);
      mistakes.set(category, { category, attempts: (previous?.attempts ?? 0) + 1,
        lastAt: isLatest ? latest.at : previous.lastAt, lastAttemptId: isLatest ? attempt.id : previous.lastAttemptId });
    }
  }
  return { reports, reportedOutcomes, mistakes: [...mistakes.values()].sort((a, b) =>
    b.attempts - a.attempts || compareText(a.category, b.category)) };
}
