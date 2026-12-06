import { useState, useEffect } from "react";
import { outcomes, type Attempt } from "../api/attempt";
import type { StudyEvidence } from "../api/studyEvidence";
import type { Problem } from "../appTypes";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api } from "../utils/storageUtils";

export function AttemptPanel({ problem, onStudyEvidence }: {
  problem: Problem;
  onStudyEvidence: (problemId: string, evidence: StudyEvidence) => void;
}) {
  const key = draftSlot("attempt:" + problem._id);
  const [draft, setDraft] = useState(() => readLocal<Attempt>(key));
  const [history, setHistory] = useState(problem.attempts ?? []);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!draft || draft.finishedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [draft?.id, draft?.finishedAt]);
  function edit(next: Attempt) {
    setDraft(next);
    setError(
      writeLocal(key, next)
        ? ""
        : "Local timer storage unavailable. Keep this page open.",
    );
  }
  async function finish() {
    if (!draft) return;
    const attempt = {
      ...draft,
      finishedAt: draft.finishedAt || new Date().toISOString(),
    };
    edit(attempt);
    setSaving(true);
    try {
      const { studyEvidence } = await api<{ studyEvidence?: StudyEvidence }>("/api/problems/" + problem._id + "/attempts", {
        method: "POST",
        body: JSON.stringify(attempt),
      });
      if (studyEvidence) onStudyEvidence(problem._id, studyEvidence);
      setHistory((prev) => [
        ...prev.filter((a) => a.id !== attempt.id),
        attempt,
      ]);
      writeLocal(key);
      setDraft(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record attempt.");
    } finally {
      setSaving(false);
    }
  }
  const seconds = draft
    ? Math.max(
        0,
        Math.floor(
          ((Date.parse(draft.finishedAt) || now) -
            Date.parse(draft.startedAt)) /
            1000,
        ),
      )
    : 0;
  return (
    <section className="practice-strip" aria-label="Practice attempts">
      <div className="notebook-tools">
        <strong>Practice attempt</strong>
        {!draft ? (
          <button
            onClick={() =>
              edit({
                id: crypto.randomUUID(),
                startedAt: new Date().toISOString(),
                finishedAt: "",
                hints: 0,
                lesson: "",
                outcome: "Unsuccessful",
              })
            }
          >
            Start attempt
          </button>
        ) : (
          <time>
            {Math.floor(seconds / 60)}m {seconds % 60}s
          </time>
        )}
      </div>
      {draft && (
        <fieldset disabled={saving} className="attempt-fields">
          <label>
            Outcome
            <select
              aria-label="Outcome"
              value={draft.outcome}
              onChange={(e) =>
                edit({
                  ...draft,
                  outcome: e.target.value as Attempt["outcome"],
                })
              }
            >
              {outcomes.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label>
            Hints used
            <input
              type="number"
              min="0"
              max="100"
              value={draft.hints}
              onChange={(e) =>
                edit({ ...draft, hints: Number(e.target.value) })
              }
            />
          </label>
          <label>
            Lesson (optional)
            <input
              value={draft.lesson}
              onChange={(e) => edit({ ...draft, lesson: e.target.value })}
            />
          </label>
          <button onClick={() => void finish()}>
            {saving
              ? "Recording…"
              : draft.finishedAt
                ? "Retry recording"
                : "Record outcome"}
          </button>
        </fieldset>
      )}
      {!!history.length && (
        <details>
          <summary>Attempt history ({history.length})</summary>
          <ol>
            {history
              .slice()
              .reverse()
              .map((a) => (
                <li key={a.id}>
                  {new Date(a.finishedAt).toLocaleString()} · {a.outcome} ·{" "}
                  {Math.round(
                    (Date.parse(a.finishedAt) - Date.parse(a.startedAt)) /
                      60000,
                  )}{" "}
                  min · {a.hints} hints{a.lesson && <p>{a.lesson}</p>}
                </li>
              ))}
          </ol>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
