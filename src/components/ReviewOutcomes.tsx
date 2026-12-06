import { useEffect, useId, useState } from "react";
import type { Problem } from "../appTypes";
import {
  isReviewOutcome,
  recallOutcomeLabels,
  type ReviewOutcome,
  type ReviewOutcomeSubmission,
} from "../api/reviewOutcome";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";

type Props = {
  problem: Problem;
  canReview: boolean;
  saving: boolean;
  onCompleteRevision: (problem: Problem, submission: ReviewOutcomeSubmission) => Promise<boolean>;
};

export function ReviewOutcomes({ problem, canReview, saving, onCompleteRevision }: Props) {
  const slot = draftSlot("review-outcome:" + problem._id);
  const selectId = useId();
  const [choice, setChoice] = useState<ReviewOutcome | "">("");
  const [pending, setPending] = useState(() => readLocal<ReviewOutcomeSubmission>(slot));
  const recorded = problem.reviewOutcomes;
  const confirmed = pending && recorded?.some((entry) => entry.operationId === pending.operationId);
  const unconfirmed = confirmed ? undefined : pending;
  const latest = recorded?.at(-1);

  useEffect(() => {
    if (confirmed) {
      writeLocal(slot);
      setPending(undefined);
      setChoice("");
    }
  }, [confirmed, slot]);

  async function submit() {
    if (saving) return;
    const submission = unconfirmed ?? (choice && canReview ? {
      operationId: crypto.randomUUID(),
      outcome: choice,
      expectedRevisionCount: problem.revisionCount ?? 0,
      expectedLastRevisionAt: problem.lastRevisionAt || null,
    } : undefined);
    if (!submission) return;

    writeLocal(slot, submission);
    setPending(submission);
    if (await onCompleteRevision(problem, submission)) {
      writeLocal(slot);
      setPending(undefined);
      setChoice("");
    }
  }

  if (!canReview && !unconfirmed && !latest) return null;

  return (
    <section className="review-outcomes" aria-label="Review outcomes">
      {(canReview || unconfirmed) && (
        <form className="review-outcome-form" onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}>
          <div className="review-outcome-choice">
            <label htmlFor={selectId}>Recall outcome</label>
            <select id={selectId} value={unconfirmed?.outcome ?? choice} disabled={saving || Boolean(unconfirmed)}
              onChange={({ target }) => setChoice(isReviewOutcome(target.value) ? target.value : "")}>
              <option value="">Select an outcome</option>
              {Object.entries(recallOutcomeLabels).map(([value, label]) =>
                <option key={value} value={value}>{label}</option>
              )}
            </select>
          </div>
          <button className="secondary-btn" type="submit" disabled={saving || !(unconfirmed || choice)}>
            {saving ? "Saving review…" : unconfirmed ? "Retry review save" : "Complete with outcome"}
          </button>
          {unconfirmed && !saving && (
            <button className="ghost-btn" type="button" onClick={() => {
              writeLocal(slot);
              setPending(undefined);
              setChoice("");
            }}>
              Clear pending submission
            </button>
          )}
        </form>
      )}
      <div role="status">
        {unconfirmed
          ? saving ? "Saving recall outcome…" : "Recall outcome awaiting confirmation."
          : latest && <>Last recorded outcome · {recallOutcomeLabels[latest.outcome]}</>}
      </div>
      {Boolean(recorded?.length) && (
        <details>
          <summary>Recorded recall outcomes ({recorded?.length})</summary>
          <ul>
            {recorded?.slice().reverse().map(({ operationId, outcome, reviewedAt }) =>
              <li key={operationId}>
                <time dateTime={reviewedAt}>{new Date(reviewedAt).toLocaleString()}</time>
                {" · "}{recallOutcomeLabels[outcome]}
              </li>
            )}
          </ul>
        </details>
      )}
    </section>
  );
}
