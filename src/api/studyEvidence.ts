import type { Attempt } from "./attempt.js";
import type { RecordedReviewOutcome } from "./reviewOutcome.js";
import type { Prerequisite } from "./types.js";

type Recall = Pick<RecordedReviewOutcome, "outcome" | "reviewedAt">;
type PracticeAttempt = Pick<Attempt, "outcome" | "finishedAt">;
export type StudyEvidence = {
  recalls?: Recall[];
  attempt?: PracticeAttempt;
  prerequisites?: Pick<Prerequisite, "title" | "platformUrl">[];
};

type EvidenceSource = {
  reviewOutcomes?: RecordedReviewOutcome<Date | string>[];
  attempts?: Pick<Attempt, "id" | "outcome" | "finishedAt">[];
  prerequisites?: Prerequisite[];
};

function recent<T>(rows: readonly T[], date: (row: T) => Date | string, id: (row: T) => string, now: Date, limit: number) {
  return rows.map((row) => ({ row, time: new Date(date(row)).getTime(), id: id(row) }))
    .filter(({ time }) => Number.isFinite(time) && time <= +now)
    .sort((a, b) => b.time - a.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, limit);
}

// Keep the list payload bounded by the signals used in ranking.
export function summarizeStudyEvidence(source: EvidenceSource, now: Date): StudyEvidence | undefined {
  const latest = recent(source.reviewOutcomes ?? [], (row) => row.reviewedAt, (row) => row.operationId, now, 2);
  const recalls = latest.map(({ row, time }) => ({ outcome: row.outcome, reviewedAt: new Date(time).toISOString() }));
  const { row: attempt } = recent((source.attempts ?? []).filter(({ outcome }) => outcome !== "Unreported"), (row) => row.finishedAt, (row) => row.id, now, 1)[0] ?? {};
  const prerequisites = source.prerequisites
    ?.filter(({ kind }) => kind !== "warmup" && kind !== "stepping_stone")
    .map(({ title, platformUrl }) => ({ title, platformUrl }));
  if (!recalls.length && !attempt && !prerequisites?.length) return;
  return {
    recalls: recalls.length ? recalls : undefined,
    attempt: attempt && { outcome: attempt.outcome, finishedAt: attempt.finishedAt },
    prerequisites: prerequisites?.length ? prerequisites : undefined,
  };
}
