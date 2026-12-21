import {Coding} from "./code/Launch";
import { useDialog } from "../hooks/useDialog";
import { AttemptPanel } from "./AttemptPanel";
import { ReviewOutcomes } from "./ReviewOutcomes";
import { ProblemNotebook } from "./ProblemNotebook";
import { getProblemCategories } from "../utils/problemUtils";
import { interviewFocus } from "../utils/interviewFocus";
import { CompanyEditor } from "./ProblemCompanies";
import { useState, useEffect, useCallback } from "react";
import type { RecallConfidence } from "../api/types";
import type { ReviewOutcomeSubmission } from "../api/reviewOutcome";
import type { StudyEvidence } from "../api/studyEvidence";
import type { Problem, ProblemFormState, RevisionState } from "../appTypes";
import { PatternFamilySection, ProblemPrerequisitesSection } from "./PrerequisitesSections";
import { ActiveRecallPanel, SectionBadge } from "./StatCards";
import { EditableCodeBlock } from "./EditableCodeBlock";
import { isRevisionActionable } from "../utils/storageUtils";

const SUPPORTED_LANGUAGES = [
  { value: "cpp", label: "C++" },
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "c", label: "C" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
];

function useRelativeTime(date: Date | null) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!date) { setLabel(""); return; }

    function compute() {
      const secs = Math.floor((Date.now() - date!.getTime()) / 1000);
      if (secs < 5) return "just now";
      if (secs < 60) return `${secs}s ago`;
      const mins = Math.floor(secs / 60);
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      return `${hours}h ago`;
    }

    setLabel(compute());
    const id = setInterval(() => setLabel(compute()), 10_000);
    return () => clearInterval(id);
  }, [date]);

  return label;
}

export type ProblemWorkspaceViewProps = {
  notesOpen: boolean; onNotesOpen: (value:boolean)=>void;
  onSaveCompanies: (tags:string[])=>Promise<void>;
  activeProblem: Problem;
  activeRevisionState: RevisionState | null;
  form: ProblemFormState;
  setForm: React.Dispatch<React.SetStateAction<ProblemFormState>>;
  workspaceSaveState: "idle" | "dirty" | "saving" | "saved" | "error" | "offline" | "conflict";
  lastSavedAt: Date | null;
  activeWorkspaceIndex: number;
  workspaceProblemIds: string[];
  previousWorkspaceProblem: Problem | null;
  nextWorkspaceProblem: Problem | null;
  saving: boolean;
  completingRevisionIds: Set<string>;
  onOpenStudyView: (problem: Problem) => void;
  onBackToList: () => void;
  onOpenProblemLink: (problem: Problem) => void;
  onCompleteRevision: (problem: Problem, submission?: ReviewOutcomeSubmission) => Promise<boolean>;
  evidenceAttemptId?: string;
  onAttemptRecorded: (problemId: string, evidence?: StudyEvidence) => Promise<void>;
  onOpenEditDrawer: (problem: Problem) => void;
  onConfidenceChange: (problem: Problem, confidence: RecallConfidence | null) => Promise<void>;
  comparison:Problem|null; draftFields:string[];onChooseVersion:(keepDraft:boolean)=>void;
  onResolve:()=>void;
  onStatus:(s:Problem["status"])=>void;
  onBookmark: () => void;
  onSaveProblem: () => void;
};

export function ProblemWorkspaceView({
  activeProblem, notesOpen, onNotesOpen, onSaveCompanies,
  activeRevisionState,
  form,
  setForm,
  workspaceSaveState,
  lastSavedAt,
  activeWorkspaceIndex,
  workspaceProblemIds,
  previousWorkspaceProblem,
  nextWorkspaceProblem,
  saving,
  completingRevisionIds,
  onOpenStudyView,
  onBackToList,
  onOpenProblemLink,
  onCompleteRevision,
  evidenceAttemptId,
  onAttemptRecorded,
  onOpenEditDrawer,
  onConfidenceChange,
  comparison,draftFields,onChooseVersion,onResolve,onStatus,onBookmark, onSaveProblem,
}: ProblemWorkspaceViewProps) {
  const [focus,setFocus] = useState(false);
  const focusDialog=useDialog<HTMLElement>(focus,()=>setFocus(false));

  const savedAgoLabel = useRelativeTime(lastSavedAt);
  const [savingConfidence, setSavingConfidence] = useState(false);
  const canReview = Boolean(activeRevisionState?.isScheduled && !activeRevisionState.isComplete &&
    isRevisionActionable(activeProblem, new Date()));

  // Ctrl+D — mark revision done without leaving the keyboard
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "d" && canReview) {
        e.preventDefault();
        if (!completingRevisionIds.has(activeProblem._id)) {
          void onCompleteRevision(activeProblem);
        }
      }
    },
    [activeProblem, canReview, completingRevisionIds, onCompleteRevision]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const saveIndicatorText =
    workspaceSaveState === "dirty"
      ? "Unsaved changes"
      : workspaceSaveState === "saving"
      ? "Saving..."
      : workspaceSaveState === "saved"
      ? `Saved${savedAgoLabel ? ` · ${savedAgoLabel}` : ""}`
      : workspaceSaveState === "offline" ? "Offline · draft retained"
      : workspaceSaveState === "conflict" ? "Conflict · draft retained"
      : workspaceSaveState === "error"
      ? "Save failed"
      : "Autosave on";

  return (
    <section ref={focusDialog} role={focus?"dialog":undefined} aria-modal={focus||undefined} aria-label={focus?"Focused practice":undefined} className={"problem-workspace"+(notesOpen?" notebook-view":"")+(focus?" practice-focus":"")}>
      <div className="problem-workspace-head">
        <div>
          <p className="panel-label">
            <SectionBadge icon="🧩" label={notesOpen?"Problem notes":"Problem workspace"} tone="sky" />
          </p>
          <h3>{activeProblem.title}</h3>{activeProblem.title==="Two Sum"&&activeProblem.platformUrl?.includes("/problems/two-sum")&&<Coding topic="dsa"/>}
          <p className="section-note">
            {activeProblem.topic.name} · {activeProblem.platformName} · {activeProblem.difficulty}
          </p>
          <p role="status" className={`workspace-save-indicator workspace-save-${workspaceSaveState}`}>
            {saveIndicatorText}
          </p>
        </div>

        <div className="problem-workspace-actions">
          {(!notesOpen || workspaceProblemIds.length>1) && <><span className="workspace-nav-meta">
            {activeWorkspaceIndex >= 0 ? `${activeWorkspaceIndex + 1} / ${workspaceProblemIds.length}` : "Workspace"}
          </span>
          <button
            className="secondary-btn"
            disabled={!previousWorkspaceProblem}
            onClick={() => {
              if (previousWorkspaceProblem) {
                onOpenStudyView(previousWorkspaceProblem);
              }
            }}
          >
            Previous
          </button>
          <button
            className="secondary-btn"
            disabled={!nextWorkspaceProblem}
            onClick={() => {
              if (nextWorkspaceProblem) {
                onOpenStudyView(nextWorkspaceProblem);
              }
            }}
          >
            Next
          </button></>}
          <button className="secondary-btn" onClick={onBackToList}>
            Back to list
          </button>
          {!notesOpen && <button className="secondary-btn" onClick={() => onOpenProblemLink(activeProblem)}>
            Practice
          </button>}
          {canReview && !notesOpen ? (
            <button
              className="secondary-btn"
              disabled={completingRevisionIds.has(activeProblem._id)}
              onClick={() => void onCompleteRevision(activeProblem)}
              title="Mark revision complete (Ctrl+D)"
            >
              {completingRevisionIds.has(activeProblem._id) ? "Updating..." : "✓ Revision done"}
              <span style={{ fontSize: "11px", marginLeft: "6px" }}>Ctrl+D</span>
            </button>
          ) : null}
          {!notesOpen && <button className="secondary-btn" onClick={() => onOpenEditDrawer(activeProblem)}>
            Full edit
          </button>}
          <button className="primary-btn" disabled={saving} onClick={onSaveProblem}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      <div className="work-tabs" aria-label="Problem view"><button aria-pressed={!notesOpen} onClick={()=>onNotesOpen(false)}>Workspace</button><button aria-pressed={notesOpen} onClick={()=>onNotesOpen(true)}>Notes</button>
        <button onClick={()=>setFocus(!focus)}>{focus?"Exit focus mode":"Focus mode"}</button></div>
      {!notesOpen && <ReviewOutcomes
        problem={activeProblem}
        canReview={canReview}
        saving={completingRevisionIds.has(activeProblem._id)}
        onCompleteRevision={onCompleteRevision}
      />}
      {!notesOpen && <div className="workspace-outline notebook-tools"><button title="Toggle bookmark" aria-pressed={!!activeProblem.isPinned} onClick={onBookmark}>{activeProblem.isPinned?"Bookmarked":"Bookmark"}</button></div>}
      {["conflict","error"].includes(workspaceSaveState)&&<button className="secondary-btn" onClick={onResolve}>Compare latest server version</button>}
      {comparison&&<section className="practice-strip" aria-label="Compare problem edits"><h4>Compare problem edits</h4>{draftFields.map(k=><details key={k} open><summary>{k}</summary><strong>Server</strong><pre>{String(comparison[k as keyof Problem]??"")}</pre><strong>Your draft</strong><pre>{String(form[k as keyof ProblemFormState]??"")}</pre></details>)}<div className="notebook-tools"><button onClick={()=>onChooseVersion(true)}>Keep my draft for saving</button><button onClick={()=>onChooseVersion(false)}>Use server version</button></div></section>}
      {notesOpen ? <ProblemNotebook problem={activeProblem} form={form} setForm={setForm} onSave={onSaveProblem}/> : <>
      <AttemptPanel key={activeProblem._id} problem={activeProblem} evidenceAttemptId={evidenceAttemptId} onAttemptRecorded={onAttemptRecorded}/>
      <section className="recall-confidence" aria-label="Recall assessment">
        <label>Status<select aria-label="Problem status" value={activeProblem.status} onChange={e=>onStatus(e.target.value as Problem["status"])}>{activeProblem.status==="shaky" && <option disabled value="shaky">Shaky · historical</option>}{["unsolved","solved","revisit","skipped"].map(s=><option key={s}>{s}</option>)}</select></label>
        <label>
          Recall confidence
          <select value={activeProblem.confidence ?? ""} disabled={savingConfidence}
            onChange={async (event) => {
              const confidence = (event.target.value || null) as RecallConfidence | null;
              setSavingConfidence(true);
              try {
                await onConfidenceChange(activeProblem, confidence);
              } finally {
                setSavingConfidence(false);
              }
            }}>
            <option value="">Unrated</option>
            <option value="needs-practice">Needs practice</option>
            <option value="with-hints">Can solve with hints</option>
            <option value="independent">Can solve independently</option>
          </select>
        </label>
        <span>
          {activeProblem.confidence === "independent" && activeProblem.revisionCount >= 2
            ? `Independent confidence · ${activeProblem.revisionCount} recorded reviews`
            : "An honest recall check helps prioritize your revisions."}
        </span>
      </section>
      <div className="problem-workspace-grid">
        <div className="problem-workspace-main">
          <section className="mistake-log-block">
            <p className="panel-label">
              <SectionBadge icon="📝" label="Notes" tone="amber" />
            </p>
            <div className="workspace-editor-grid">
              <label className="workspace-editor-field">
                <span className="study-note-label">Short note</span>
                <input
                  value={form.shortNote}
                  onChange={(event) => setForm((prev) => ({ ...prev, shortNote: event.target.value }))}
                  placeholder="One-line takeaway"
                />
              </label>
              <button className="secondary-btn" onClick={()=>onNotesOpen(true)}>Open problem notes</button>
              <div className="workspace-editor-field" style={{ gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span className="study-note-label" style={{ marginBottom: 0 }}>Code Snippet / Implementation</span>
                  <select
                    aria-label="Solution language" value={form.codeSnippetLang}
                    onChange={(e) => setForm((prev) => ({ ...prev, codeSnippetLang: e.target.value }))}
                    style={{
                      background: "rgba(255,255,255,0.08)",
                      border: "1px solid rgba(255,255,255,0.15)",
                      color: "var(--text)",
                      borderRadius: "6px",
                      padding: "4px 10px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                  </select>
                </div>
                {Boolean(activeProblem.studyVersions?.length) && <details><summary>Solution history</summary>{activeProblem.studyVersions?.slice().reverse().map((v,i)=><details key={v.at+i}><summary>{new Date(v.at).toLocaleString()}</summary><pre>{v.fields.codeSnippet}</pre><button onClick={()=>{if(confirm("Restore this code and language?"))setForm(p=>({...p,codeSnippet:v.fields.codeSnippet??p.codeSnippet,codeSnippetLang:v.fields.codeSnippetLang??p.codeSnippetLang}));}}>Restore solution</button></details>)}</details>}
                <EditableCodeBlock
                  value={form.codeSnippet}
                  onChange={(val) => setForm((prev) => ({ ...prev, codeSnippet: val }))}
                  language={form.codeSnippetLang}
                />
              </div>
            </div>
          </section>

          <section className="mistake-log-block">
            <p className="panel-label">
              <SectionBadge icon="🚧" label="Mistake log" tone="gold" />
            </p>
            <div className="workspace-editor-grid">
              <label className="workspace-editor-field">
                <span className="study-note-label">What went wrong</span>
                <textarea
                  rows={3}
                  value={form.mistakeTrigger}
                  onChange={(event) => setForm((prev) => ({ ...prev, mistakeTrigger: event.target.value }))}
                  placeholder="Where you got stuck or made the mistake"
                />
              </label>
              <label className="workspace-editor-field">
                <span className="study-note-label">Why it happened</span>
                <textarea
                  rows={3}
                  value={form.mistakeReason}
                  onChange={(event) => setForm((prev) => ({ ...prev, mistakeReason: event.target.value }))}
                  placeholder="Wrong assumption, missed condition, or gap in understanding"
                />
              </label>
              <label className="workspace-editor-field">
                <span className="study-note-label">Fix / takeaway</span>
                <textarea
                  rows={3}
                  value={form.mistakeFix}
                  onChange={(event) => setForm((prev) => ({ ...prev, mistakeFix: event.target.value }))}
                  placeholder="What you will do differently next time"
                />
              </label>
            </div>
          </section>
        </div>

        <div className="problem-workspace-side">
          <details className="interview-col"><summary>Study flags and interview focus</summary>
            <p>{getProblemCategories(activeProblem).join(" · ") || "No study flags"}</p>
            {activeProblem.rating ? <p>Importance {activeProblem.rating}/10</p>:null}
            {interviewFocus(activeProblem).map(f=><p key={f.label}><strong>{f.label}</strong> · {f.reason}</p>)}<small>Editorial study guidance</small>
          </details>
          <CompanyEditor key={activeProblem._id} tags={activeProblem.tags} save={onSaveCompanies}/>
          <ActiveRecallPanel problem={activeProblem} />
          <ProblemPrerequisitesSection
            prerequisites={form.prerequisites}
            onChange={(nextPrereqs) => setForm((prev) => ({ ...prev, prerequisites: nextPrereqs }))}
          />
          <PatternFamilySection
            patternFamily={activeProblem.patternFamily}
            pattern={activeProblem.pattern}
          />
        </div>
      </div></>}
    </section>
  );
}
