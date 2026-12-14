import { useState } from "react";
import { currentMistakes, mistakeCategories, mistakeEditLimit, type Attempt, type MistakeCategory, type MistakeInput } from "../api/attempt";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api, ApiError } from "../utils/storageUtils";

type Draft = Pick<MistakeInput, "revision" | "categories" | "note"> & { pending?: MistakeInput };
const labels = Object.keys(mistakeCategories) as MistakeCategory[];

export function AttemptMistakes({ attempt, problemId, onUpdate }: {
  attempt: Attempt; problemId: string; onUpdate: (attempt: Attempt) => void;
}) {
  const slot = draftSlot("mistakes:" + problemId + ":" + attempt.id);
  const [draft, setDraft] = useState(() => readLocal<Draft>(slot));
  const [open, setOpen] = useState(Boolean(draft));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [storageIssue, setStorageIssue] = useState(false);
  const [comparison, setComparison] = useState(false);
  const latest = currentMistakes(attempt);
  const revision = attempt.mistakeEdits?.length ?? 0;
  const fields = draft ?? { revision, categories: latest?.categories ?? [], note: latest?.note ?? "" };
  const originalOperation = draft?.pending && attempt.mistakeEdits?.some((edit) => edit.operationId === draft.pending?.operationId);
  const stale = conflict || (!!draft && draft.revision !== revision && !originalOperation);
  const base = "/api/problems/" + encodeURIComponent(problemId);
  function store(next?: Draft) {
    setDraft(next);
    setStorageIssue(!writeLocal(slot, next));
  }
  function edit(next?: Draft) {
    setMessage("");
    setError("");
    store(next);
  }
  async function save(clear = false) {
    if (saving || stale) return;
    const input = draft?.pending ?? {
      operationId: crypto.randomUUID(), revision: fields.revision,
      categories: clear ? [] : fields.categories, note: clear ? "" : fields.note,
    };
    store({ revision: input.revision, categories: input.categories, note: input.note, pending: input });
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ attempt: Attempt }>(base + "/attempts/" + attempt.id + "/mistakes", {
        method: "PATCH", body: JSON.stringify(input),
      });
      onUpdate(result.attempt);
      if (currentMistakes(result.attempt)?.operationId === input.operationId) {
        store();
        setMessage(input.categories.length ? "Mistake labels saved." : "Mistake labels dismissed.");
      } else {
        setConflict(true);
        setError("This edit was confirmed earlier. A newer edit is saved. Your draft is still available.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save mistake labels.");
      if (cause instanceof ApiError && cause.status === 409) setConflict(true);
    } finally {
      setSaving(false);
    }
  }
  async function compare() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const { problem } = await api<{ problem: { attempts?: Attempt[] } }>(base);
      const serverAttempt = problem.attempts?.find((row) => row.id === attempt.id);
      if (!serverAttempt) throw new Error("The attempt is no longer available.");
      onUpdate(serverAttempt);
      setComparison(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load saved labels.");
    } finally {
      setSaving(false);
    }
  }
  return <details className="attempt-mistakes" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>Mistake labels{latest?.categories.length ? " (" + latest.categories.length + ")" : ""}</summary>
    <p className="attempt-meta">Learner-confirmed · {latest ? new Date(latest.at).toLocaleString() : "No labels confirmed"}</p>
    {latest?.categories.length ? <p>{latest.categories.map((category) => mistakeCategories[category][0]).join(" · ")}</p> : null}
    {latest?.categories.map(category=><p className="attempt-meta" key={category}>{mistakeCategories[category][1]}</p>)}
    {latest?.note && <p className="attempt-reflection">{latest.note}</p>}
    {revision >= mistakeEditLimit && !draft?.pending ? <p>This attempt has reached its label edit limit.</p> :
      <fieldset disabled={saving || stale || !!draft?.pending} className="mistake-fieldset">
        <legend>Confirm what happened</legend>
        <div className="mistake-options">
          {labels.map((category) => <label key={category}>
            <input type="checkbox" checked={fields.categories.includes(category)}
              onChange={(event) => edit({ ...fields, categories: event.target.checked ? [...fields.categories, category] : fields.categories.filter((label) => label !== category) })} />
            {mistakeCategories[category][0]}
          </label>)}
        </div>
        <label>Evidence note (optional)
          <textarea rows={2} maxLength={2000} value={fields.note} onChange={(event) => edit({ ...fields, note: event.target.value })} />
        </label>
      </fieldset>}
    <div className="notebook-tools">
      {saving ? <span role="status">Saving or loading mistake labels…</span> : !stale && (
        <>
          {draft?.pending ? <button type="button" onClick={() => void save()}>Retry mistake save</button> :
            <button type="button" disabled={!draft || (!draft.categories.length && !latest?.categories.length) || revision >= mistakeEditLimit} onClick={() => void save(!draft?.categories.length)}>Save mistake labels</button>}
          {latest?.categories.length && !draft?.pending && revision < mistakeEditLimit ?
            <button type="button" onClick={() => void save(true)}>Dismiss mistake labels</button> : null}
        </>
      )}
      {stale && <button type="button" disabled={saving} onClick={() => void compare()}>Compare saved mistake labels</button>}
    </div>
    {stale && <p role="alert">Saved labels changed. Your draft is available for comparison.</p>}
    {comparison && stale && <div>
      <p>Latest saved labels appear above. Your draft contains {fields.categories.length ? fields.categories.map((category) => mistakeCategories[category][0]).join(" · ") : "no labels"}.</p>
      {fields.note && <p className="attempt-reflection">{fields.note}</p>}
      <div className="notebook-tools">
        <button type="button" disabled={revision >= mistakeEditLimit} onClick={() => {
          edit({ revision, categories: fields.categories, note: fields.note });
          setConflict(false);
          setComparison(false);
        }}>Keep my mistake draft</button>
        <button type="button" onClick={() => {
          edit();
          setConflict(false);
          setComparison(false);
        }}>Use saved labels</button>
      </div>
    </div>}
    {draft && !draft.pending && !stale && <p role="status">Unsaved mistake draft</p>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {storageIssue && <p role="alert">Browser storage is unavailable. Keep this page open to retain your draft.</p>}
  </details>;
}
