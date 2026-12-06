export const recallOutcomeLabels = {
  independent: "Recalled independently",
  "with-hint": "Recalled with a hint",
  "could-not-recall": "Could not recall",
} as const;

export type ReviewOutcome = keyof typeof recallOutcomeLabels;

export type RecordedReviewOutcome<TDate = string> = {
  operationId: string;
  outcome: ReviewOutcome;
  reviewedAt: TDate;
};

export type ReviewOutcomeSubmission = {
  operationId: string;
  outcome: ReviewOutcome;
  expectedRevisionCount: number;
  expectedLastRevisionAt: string | null;
};

export function isReviewOutcome(value: unknown): value is ReviewOutcome {
  return typeof value === "string" && Object.hasOwn(recallOutcomeLabels, value);
}

export function isReviewOperationId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}
