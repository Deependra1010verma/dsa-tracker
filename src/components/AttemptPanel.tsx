import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { outcomes, reportedOutcomes, reportOptions, type Attempt, type PracticeReport } from "../api/attempt";
import { evidenceKinds } from "../api/attemptEvidence";
import { AttemptPracticeLink } from "./AttemptPracticeLink";
import { summarizePractice } from "../api/practiceEvidence";
import { recallOutcomeLabels } from "../api/reviewOutcome";
import type { StudyEvidence } from "../api/studyEvidence";
import type { Problem } from "../appTypes";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api } from "../utils/storageUtils";
const AttemptMistakes = lazy(() => import("./AttemptMistakes").then(({ AttemptMistakes }) => ({ default: AttemptMistakes })));

const evidenceFields = [
  ["verdict","External verdict (self-reported)"],
  ["pattern", "Pattern identification"], ["implementation", "Implementation difficulty"],
  ["edgeCases", "Edge-case handling"], ["confidence", "Attempt confidence"],
] as const;
const duration = (ms: number) => Math.floor(ms / 60000) + "m " + Math.floor((ms % 60000) / 1000) + "s";

export function AttemptPanel({ problem, onStudyEvidence, evidenceAttemptId }: {
  problem: Problem;
  evidenceAttemptId?: string;
  onStudyEvidence: (problemId: string, evidence: StudyEvidence) => void;
}) {
  const key = draftSlot("attempt:" + problem._id);
  const pilot = !!problem.evidencePilot;
  const evidenceTarget = useRef<HTMLLIElement>(null);
  const [draft, setDraft] = useState(() => readLocal<Attempt>(key));
  const [history, setHistory] = useState(problem.attempts ?? []);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState("");
  const [storageIssue, setStorageIssue] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const evidence = pilot || history.some(a=>a.report) ? summarizePractice(history) : null;
  const lastRecall = problem.reviewOutcomes?.at(-1);

  useEffect(() => {
    if (!evidenceAttemptId || !evidenceTarget.current) return;
    evidenceTarget.current.focus();
    evidenceTarget.current.scrollIntoView({ block: "center" });
  }, [evidenceAttemptId]);

  useEffect(() => {
    if (!draft || draft.finishedAt || draft.report?.timing === "unrecorded") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [draft?.id, draft?.finishedAt, draft?.report?.timing]);

  function edit(next?: Attempt) {
    setDraft(next);
    setConfirmed(false);
    setError("");
    setStorageIssue(!writeLocal(key, next));
  }
  function updateAttempt(attempt: Attempt) {
    setHistory((prev) => prev.some(({ id }) => id === attempt.id)
      ? prev.map((row) => {
        if (row.id !== attempt.id) return row;
        return {
          ...attempt,
          evidence: (row.evidence?.length ?? 0) > (attempt.evidence?.length ?? 0) ? row.evidence : attempt.evidence,
          mistakeEdits: (row.mistakeEdits?.length ?? 0) > (attempt.mistakeEdits?.length ?? 0) ? row.mistakeEdits : attempt.mistakeEdits,
        };
      }) : [...prev, attempt]);
  }
  function start(quick = false) {
    const now = Date.now();
    setNow(now);
    edit({
      id: crypto.randomUUID(), startedAt: new Date(now).toISOString(), finishedAt: "", hints: 0, lesson: "",
      outcome: pilot||quick ? "Incomplete" : "Unsuccessful",
      ...(pilot||quick ? { report: { source: "learner", ...(!pilot?{scope:"external" as const}:{}), ...(quick ? { timing: "unrecorded" } : {}) } } : {}),
    });
  }
  async function finish() {
    if (!draft || saving) return;
    const finishedAt = draft.finishedAt || new Date().toISOString();
    const attempt = { ...draft, finishedAt, ...(draft.report?.timing === "unrecorded" ? { startedAt: finishedAt } : {}) };
    edit(attempt);
    setSaving(true);
    try {
      const result = await api<{ attempt: Attempt; studyEvidence?: StudyEvidence }>("/api/problems/" + problem._id + "/attempts", {
        method: "POST", body: JSON.stringify(attempt.report ? { version: 1, attempt } : attempt),
      });
      if (result.studyEvidence) onStudyEvidence(problem._id, result.studyEvidence);
      updateAttempt(result.attempt);
      edit();
      setConfirmed(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not record attempt.");
    } finally {
      setSaving(false);
    }
  }
  const outcomeOptions = draft?.report ? reportedOutcomes : outcomes;
  function report(next: PracticeReport) {
    if (draft) edit({ ...draft, report: next, hints: next.hintCount ?? 0 });
  }
  const inconsistentHints = draft?.report?.hintCount !== undefined && (
    (draft.outcome === "Solved independently" && draft.report.hintCount > 0) ||
    (draft.outcome === "Solved with hints" && draft.report.hintCount === 0)
  );
  return <section className="practice-strip" aria-label="Practice attempts">
    <div className="notebook-tools">
      <strong>Practice attempt</strong>
      {!draft ? <div className="notebook-tools">
        <button type="button" onClick={() => start(true)}>Quick log</button>
        <button type="button" onClick={() => start()}>Start attempt</button>
      </div> : draft.report?.timing === "unrecorded" ? <span>Quick log · untimed</span> :
        <time>{duration(Math.max(0, (Date.parse(draft.finishedAt) || now) - Date.parse(draft.startedAt)))}</time>}
    </div>
    {draft && <>
      <fieldset disabled={saving || !!draft.finishedAt} className="attempt-fields" aria-label="Attempt outcome">
        <label>Outcome
          <select aria-label="Outcome" value={draft.outcome} onChange={(event) => edit({ ...draft, outcome: event.target.value as Attempt["outcome"] })}>
            {outcomeOptions.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        {!draft.report && <>
          <label>Hints used
            <input type="number" min="0" max="100" step="1" value={draft.hints}
              onChange={(event) => edit({ ...draft, hints: Number(event.target.value) })} />
          </label>
          <label>Lesson (optional)
            <input maxLength={10000} value={draft.lesson} onChange={(event) => edit({ ...draft, lesson: event.target.value })} />
          </label>
          {!pilot && (reportedOutcomes as readonly string[]).includes(draft.outcome) &&
            <button type="button" onClick={() => report({source:"learner", scope:"external",
              ...(draft.hints ? {hintCount:draft.hints} : {})})}>Add external report</button>}
        </>}
        {draft.report && <details className="optional-attempt-evidence">
          <summary>Add optional evidence</summary>
          <label>Hints used
            <input type="number" min="0" max="100" step="1" placeholder="Unknown"
              value={draft.report.hintCount ?? ""} onChange={(event) => report({
                ...draft.report!, hintCount: event.target.value === "" ? undefined : Number(event.target.value),
              })} />
          </label>
          {evidenceFields.map(([field, label]) => <label key={field}>{label}
            <select value={draft.report?.[field] ?? ""} onChange={(event) =>
              report({ ...draft.report!, [field]: event.target.value || undefined })}>
              <option value="">Unrecorded</option>
              {reportOptions[field].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>)}
          <label>Pattern you chose (optional)
            <input maxLength={100} value={draft.report.patternName ?? ""}
              onChange={(event) => report({ ...draft.report!, patternName: event.target.value || undefined })} />
          </label>
          <label>Reflection (optional)
            <textarea rows={2} maxLength={2000} value={draft.report.reflection ?? ""}
              onChange={(event) => report({ ...draft.report!, reflection: event.target.value || undefined })} />
          </label>
        </details>}
      </fieldset>
      {inconsistentHints && <p role="status">Choose an outcome that matches the hint count or leave the count unknown.</p>}
      <div className="notebook-tools">
        <button type="button" disabled={saving || inconsistentHints || !Number.isSafeInteger(draft.hints) || draft.hints < 0 || draft.hints > 100}
          onClick={() => void finish()}>{saving ? "Recording…" : draft.finishedAt ? "Retry recording" : "Record outcome"}</button>
        <button type="button" disabled={saving} onClick={() => edit()}>Discard attempt draft</button>
      </div>
    </>}
    {confirmed && <p role="status">Attempt recorded.</p>}
    {evidence && <div className="attempt-evidence-summary" aria-label="Practice evidence summary">
      <p>{evidence.reports ? `${evidence.reports} learner-reported ${evidence.reports === 1 ? "attempt" : "attempts"} · ${history.filter(a=>a.report && a.outcome==="Solved independently" && !a.mistakeEdits?.at(-1)?.categories.includes("exposure")).length} independent`
        : "Insufficient attempt evidence · no learner reports yet."}</p>
      {!!evidence.mistakes.some(({ attempts }) => attempts >= 2) && <p>Repeated confirmed labels are listed with their original attempts below.</p>}
      {lastRecall && <p>Scheduled recall · learner reported · {recallOutcomeLabels[lastRecall.outcome]} · {new Date(lastRecall.reviewedAt).toLocaleDateString()}</p>}
    </div>}
    {!!history.length && <details open={evidenceAttemptId ? true : undefined}>
      <summary>Attempt history ({history.length})</summary>
      <ol className="attempt-history">
        {history.slice().reverse().map((attempt) => <li key={attempt.id}
          ref={attempt.id === evidenceAttemptId ? evidenceTarget : undefined} tabIndex={attempt.id === evidenceAttemptId ? -1 : undefined}>
          <strong>{attempt.outcome}</strong>
          <p className="attempt-meta">{new Date(attempt.finishedAt).toLocaleString()} · {attempt.report?.timing === "unrecorded" || attempt.outcome === "Unreported"
            ? "Duration unrecorded" : duration(Date.parse(attempt.finishedAt) - Date.parse(attempt.startedAt))}
            {attempt.report ? " · Learner reported · " + (attempt.report.hintCount === undefined ? "Hint count unknown" : attempt.report.hintCount + " hints")
              : attempt.outcome === "Unreported" ? " · Outcome unreported"
                : pilot ? " · Earlier log · ungraded for this pilot" : " · " + attempt.hints + " hints"}</p>
          {attempt.evidence?.some(({ kind }) => kind !== "learner-report") && <ul>
            {attempt.evidence.filter(({ kind }) => kind !== "learner-report").map(({ operationId, kind, result, recordedAt }) =>
              <li key={operationId}>{evidenceKinds[kind].label}{result ? " · " + result : ""} · {new Date(recordedAt).toLocaleString()}</li>)}
          </ul>}
          {attempt.lesson && <p className="attempt-reflection">{attempt.lesson}</p>}
          {attempt.report && <>
            {evidenceFields.some(([field]) => attempt.report?.[field]) && <ul>{evidenceFields.map(([field, label]) =>
              attempt.report?.[field] ? <li key={field}>{label} · {attempt.report[field]}</li> : null)}</ul>}
            {attempt.report.patternName && <p>Reported pattern · {attempt.report.patternName}</p>}
            {attempt.report.reflection && <p className="attempt-reflection">{attempt.report.reflection}</p>}
            {(pilot||attempt.report.scope==="external") && <AttemptPracticeLink problemId={problem._id} attempt={attempt} url={problem.platformUrl} onUpdate={updateAttempt} />}
            {(pilot||attempt.report.scope==="external") && <Suspense fallback={<p role="status">Opening mistake labels…</p>}>
              <AttemptMistakes attempt={attempt} problemId={problem._id} onUpdate={updateAttempt} />
            </Suspense>}
          </>}
        </li>)}
      </ol>
    </details>}
    {error && <p role="alert">{error}</p>}
    {storageIssue && <p role="alert">Browser storage is unavailable. Keep this page open to retain your draft.</p>}
  </section>;
}
