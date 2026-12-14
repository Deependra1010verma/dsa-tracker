import { useEffect, useId, useRef, useState } from "react";
import type { ChallengeAction, ChallengeAnchorView, ChallengeCommand, ChallengeView } from "../api/dsaChallenge/contract";
import { draftSlot, localKey, readLocal, writeLocal } from "../utils/drafts";
import { api, ApiError } from "../utils/storageUtils";

type Location = { problemId: string; id: string };
type Start = Location & { seed: number; attemptId: string };
const route = (problemId: string) => "/api/problems/" + encodeURIComponent(problemId) + "/challenges";
const message = (cause: unknown) => cause instanceof Error ? cause.message : "The workspace could not confirm this action.";
const labels = {
  insufficient: "Insufficient evidence", developing: "Building evidence", "needs-practice": "Needs targeted practice",
  demonstrated: "Meets contextual pilot requirements",
};
const guidance = {
  reattempt: "Independent reattempt", revision: "Targeted revision", blind: "Contextual pattern exercise",
  transfer: "Transfer exercise", maintain: "Scheduled recall",
};

export function DsaChallengeLab({ onOpenProblem, onEvidenceChange, preferred }: { preferred?:string; onEvidenceChange:()=>void; onOpenProblem: (id: string) => void }) {
  const [filter,setFilter]=useState(preferred);
  const pointer = localKey("dsa-challenge-active");
  const startSlot = draftSlot("dsa-challenge-start");
  const [pending, setPending] = useState(() => readLocal<Start>(startSlot));
  const [active, setActive] = useState<{ location: Location; view: ChallengeView }>();
  const [anchors, setAnchors] = useState<ChallengeAnchorView[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);

  async function loadAnchors() {
    const token = ++request.current;
    setError("");
    try {
      const result = await api<{ anchors: ChallengeAnchorView[] }>("/api/dsa-evidence/challenges");
      if (token === request.current) setAnchors(result.anchors);
    } catch (cause) {
      if (token === request.current) setError(message(cause));
    }
  }
  async function open(location: Location) {
    const token = ++request.current;
    setError("");
    setBusy(true);
    try {
      const { challenge } = await api<{ challenge: ChallengeView }>(route(location.problemId) + "/" + location.id);
      if (token === request.current) {
        writeLocal(pointer, location);
        setActive({ location, view: challenge });
      }
    } catch (cause) {
      if (token === request.current) {
        if (cause instanceof ApiError && cause.status === 404) writeLocal(pointer);
        setError(message(cause));
      }
    } finally {
      if (token === request.current) setBusy(false);
    }
  }
  useEffect(() => {
    const saved = readLocal<Location>(pointer);
    if (saved && (!preferred || saved.problemId===preferred)) void open(saved);
    else void loadAnchors();
    return () => { request.current++; };
  }, [pointer,preferred]);

  async function start(input: Start) {
    if (busy) return;
    const token = ++request.current;
    const { problemId, ...payload } = input;
    const retained = writeLocal(startSlot, input);
    setPending(input);
    setError("");
    setBusy(true);
    try {
      const { challenge } = await api<{ challenge: ChallengeView }>(route(problemId), {
        method: "POST", body: JSON.stringify({ ...payload, version: 1 }),
      });
      if (token !== request.current) return;
      const location = { problemId, id: challenge.id };
      writeLocal(pointer, location);
      writeLocal(startSlot);
      setPending(undefined);
      setActive({ location, view: challenge });
    } catch (cause) {
      if (token === request.current) setError(message(cause) + (retained ? "" : " Keep this page open to retain your draft."));
    } finally {
      if (token === request.current) setBusy(false);
    }
  }
  return <section aria-label="Pattern and transfer lab" className="dsa-challenge-lab">
    {error && <p role="alert">{error}</p>}
    {active ? <>
      <button type="button" onClick={() => {
        writeLocal(pointer);
        setActive(undefined);
        void loadAnchors();
      }}>Back to challenge overview</button>
      <ChallengeSessionView key={active.location.problemId + active.location.id} location={active.location} view={active.view}
        refresh={() => open(active.location)} onUpdate={(view) => {onEvidenceChange(); setActive((current) => current?.view.id === view.id &&
          current.view.revision <= view.revision ? { ...current, view } : current); }} />
    </> : <>
      {pending && <div className="notebook-tools">
        <button type="button" disabled={busy} onClick={() => void start(pending)}>Retry challenge start</button>
        <button type="button" disabled={busy} onClick={() => { writeLocal(startSlot); setPending(undefined); void loadAnchors(); }}>Clear pending start</button>
      </div>}
      {!anchors && !error && <p role="status">Loading challenge evidence…</p>}
      {error && <button type="button" disabled={busy} onClick={() => {
        const saved = readLocal<Location>(pointer);
        if (saved && (!preferred || saved.problemId===preferred)) void open(saved); else void loadAnchors();
      }}>Retry challenge overview</button>}
      {filter && <button onClick={()=>setFilter(undefined)}>Show all challenge occurrences</button>}
      {anchors?.filter(a=>!filter || a.id===filter).map((anchor) => <AnchorCard key={anchor.id} anchor={anchor} busy={busy || !!pending}
        onOpenProblem={onOpenProblem} onStart={(seed) => void start({
          problemId: anchor.id, id: crypto.randomUUID(), seed, attemptId: anchor.attempts[0].id,
        })} onResume={(id) => void open({ problemId: anchor.id, id })} />)}
    </>}
  </section>;
}

function AnchorCard({ anchor, busy, onOpenProblem, onStart, onResume }: {
  anchor: ChallengeAnchorView; busy: boolean; onOpenProblem: (id: string) => void;
  onStart: (seed: number) => void; onResume: (id: string) => void;
}) {
  const [seed, setSeed] = useState(0);
  const { assessment: result } = anchor;
  const first = anchor.sessions.find(({ stage }) => stage !== "complete");
  const selected = anchor.sessions.find((session) => session.seed === seed);
  return <article className="java-recap">
    <h3>{anchor.title}</h3>
    <p><strong>{labels[result.state]}</strong> · {guidance[result.next]}</p>
    <p>{result.reason}</p>
    <details>
      <summary>Evidence requirements and sources</summary>
      <ul>{result.requirements.map(({ text, met }) => <li key={text}>{met ? "Met" : "Open"} · {text}</li>)}</ul>
      <p>{result.counts.independent} independent and {result.counts.assisted} assisted learner reports · {result.counts.delayedRecall} qualifying delayed recalls</p>
      <p>{result.counts.observed} activity observations · {result.counts.judgeVerified} provider-verified verdicts · {result.counts.localReported} local runner reports</p>
      <p>Objective challenges check a pattern choice and a fixed scenario. Reference code verification applies to the authored examples.</p>
    </details>
    <div className="notebook-tools">
      <button type="button" onClick={() => onOpenProblem(anchor.id)}>Open {anchor.title} workspace</button>
      {first ? <button type="button" disabled={busy} onClick={() => onResume(first.id)}>Resume {anchor.title} challenge</button> :
        anchor.attempts.length > 0 && <>
          <label>{anchor.title} variant
            <select value={seed} onChange={(event) => setSeed(Number(event.target.value))}>
              {[0, 1, 2].map((variant) => <option key={variant} value={variant}>Variant {variant + 1}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy} onClick={() => selected ? onResume(selected.id) : onStart(seed)}>
            {selected ? "Review" : "Start"} {anchor.title} challenge
          </button>
        </>}
    </div>
    {!anchor.attempts.length && <p>Record an attempt on this occurrence to unlock the challenge.</p>}
  </article>;
}

type AnswerDraft = { preAnswerConfidence?: ChallengeCommand["preAnswerConfidence"]; revision: number; choice: string; output: string; reasoning: string; pending?: ChallengeCommand };
function ChallengeSessionView({ location, view, refresh, onUpdate }: {
  location: Location; view: ChallengeView; refresh: () => Promise<void>; onUpdate: (view: ChallengeView) => void;
}) {
  const slot = draftSlot("dsa-challenge:" + location.problemId + ":" + location.id);
  const [draft, setDraft] = useState(() => readLocal<AnswerDraft>(slot));
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState("");
  const [storageIssue, setStorageIssue] = useState(false);
  const [saved, setSaved] = useState(false);
  const choiceGroup = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = view.stage;
  useEffect(() => { heading.current?.focus(); }, [stage]);
  const values = draft ?? { revision: view.revision, choice: "", output: "", reasoning: "" };
  const stale = conflict || (!!draft && draft.revision !== view.revision && !draft.pending);

  function store(next?: AnswerDraft) {
    setDraft(next);
    setStorageIssue(!writeLocal(slot, next));
  }
  function edit(fields: Partial<AnswerDraft>) { setSaved(false); store({ ...values, ...fields }); }
  async function submit(action: ChallengeAction) {
    if (busy || stale) return;
    const answer = action === "blind-answer" || action === "transfer-answer";
    const cmd = draft?.pending ?? {
      operationId: crypto.randomUUID(), revision: values.revision, action,
      ...(answer ? { choice: values.choice, reasoning: values.reasoning, preAnswerConfidence: values.preAnswerConfidence } : {}),
      ...(action === "transfer-answer" ? { output: values.output.trim() } : {}),
    };
    store({ ...values, pending: cmd });
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const { challenge } = await api<{ challenge: ChallengeView }>(route(location.problemId) + "/" + location.id, {
        method: "POST", body: JSON.stringify(cmd),
      });
      const unchangedStage = challenge.stage === view.stage;
      store(!answer && unchangedStage ? { choice: values.choice, output: values.output, reasoning: values.reasoning, revision: challenge.revision } : undefined);
      onUpdate(challenge);
      setSaved(true);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) setConflict(true);
      setError(message(cause));
    } finally { setBusy(false); }
  }
  const active = stage === "blind" ? view.blind : stage === "transfer" ? view.transfer : undefined;
  const transfer = view.transfer;
  const blocked = busy || !!draft?.pending || stale;
  const label = (choice: string, choices: readonly { id: string; label: string }[]) => choices.find(({ id }) => id === choice)?.label;
  return <section className="java-panel" aria-label="Active DSA challenge">
    <h3 ref={heading} tabIndex={-1}>{stage === "blind" ? "Contextual pattern check" : stage === "ready" ? "Pattern feedback" :
      stage === "transfer" ? "Transfer exercise" : "Challenge results"}</h3>
    {view.practiceOnly && <p>This replay uses a pack whose solution was already shown. It is practice evidence.</p>}
    {view.blind.answer && <details open={stage === "ready" || stage === "complete"}>
      <summary>Pattern feedback</summary>
      <p>{view.blind.answer.correct ? "Correct pattern choice." : "Incorrect pattern choice."} Expected approach · {label(view.blind.answer.expectedChoice, view.blind.choices)}</p>
      <p>{view.blind.answer.explanation}</p>
      {view.blind.answer.reasoning && <p className="attempt-reflection">Your reasoning · {view.blind.answer.reasoning}</p>}
      {view.blind.answer.assisted && <p>A hint was used.</p>}
    </details>}
    {stage === "ready" && <button type="button" disabled={blocked} onClick={() => void submit("open-transfer")}>Open transfer exercise</button>}
    {active && <>
      <p>{active.prompt}</p>
      {stage === "transfer" && <><p>Scenario input</p><pre tabIndex={0} aria-label="Scenario input">{transfer?.input}</pre></>}
      {active.hint && <p role="status">Hint · {active.hint}</p>}
      <fieldset disabled={blocked}>
        <legend>{stage === "blind" ? "Choose an approach" : "Choose the invariant that applies"}</legend>
        {active.choices.map(({ id, label: text }) => <label key={id} className="dsa-challenge-choice">
          <input type="radio" name={choiceGroup} checked={values.choice === id} onChange={() => edit({ choice: id })} />
          {text}
        </label>)}
      </fieldset>
      <label>Confidence before feedback (optional)
        <select disabled={blocked} value={values.preAnswerConfidence ?? ""} onChange={(event) => edit({ preAnswerConfidence: event.target.value as AnswerDraft["preAnswerConfidence"] || undefined })}>
          <option value="">Skip rating</option><option value="confident">Confident</option><option value="uncertain">Uncertain</option>
        </select>
      </label>
      <label>Your reasoning (optional, ungraded)
        <textarea rows={2} maxLength={1200} disabled={blocked} value={values.reasoning} onChange={(event) => edit({ reasoning: event.target.value })} />
      </label>
      {stage === "transfer" && <label>Predicted integer output
        <input inputMode="numeric" disabled={blocked} value={values.output} onChange={(event) => edit({ output: event.target.value })} />
      </label>}
      <div className="notebook-tools">
        {!active.hint && <button type="button" disabled={blocked} onClick={() => void submit(stage === "blind" ? "blind-hint" : "transfer-hint")}>Request hint</button>}
        {stage === "transfer" && !transfer?.solution &&
          <button type="button" disabled={blocked} onClick={() => void submit("show-solution")}>Reveal solution for practice</button>}
        <button type="button" disabled={blocked || !values.choice || (stage === "transfer" && !/^-?(0|[1-9]\d{0,8})$/.test(values.output.trim()))}
          onClick={() => void submit(stage === "blind" ? "blind-answer" : "transfer-answer")}>Submit {stage === "blind" ? "pattern" : "transfer"} answer</button>
      </div>
    </>}
    {transfer?.answer && <p>{transfer.answer.correct ? "Transfer check correct." : "Transfer check incorrect."}
      {" "}{transfer.answer.heldOut ? "Held-out objective evidence. This variant still follows a named problem." : "Practice evidence."}</p>}
    {transfer?.answer?.assisted && <p>The transfer used a hint or an exposed solution.</p>}
    {transfer?.answer?.reasoning && <p className="attempt-reflection">Your reasoning · {transfer.answer.reasoning}</p>}
    {transfer?.solution && <details>
      <summary>C++ reference and edge cases</summary>
      <p>Expected output · {transfer.solution.expected}</p>
      <p>{transfer.solution.explanation}</p><p>{transfer.solution.complexity}</p>
      <pre tabIndex={0} aria-label="C++ reference">{transfer.solution.source}</pre>
      {transfer.solution.edgeCases.map(({ input, output }) => <p key={input}><code>{input.replaceAll("\n", " / ")}</code> → <code>{output}</code></p>)}
    </details>}
    {busy && <p role="status">Saving challenge…</p>}
    {saved && <p role="status">Challenge saved.</p>}
    {error && <p role="alert">{error}</p>}
    {storageIssue && <p role="alert">Browser storage is unavailable. Keep this page open to retain your draft.</p>}
    {draft?.pending && !stale && <button type="button" disabled={busy} onClick={() => void submit(draft.pending!.action)}>Retry challenge save</button>}
    {stale && <div>
      <p role="status">A newer revision is available. Your unsaved response is kept below.</p>
      <p>{[values.choice && label(values.choice, active?.choices ?? view.blind.choices), values.output, values.reasoning].filter(Boolean).join(" · ")}</p>
      <button type="button" onClick={() => void refresh()}>Load saved challenge</button>
      <button type="button" onClick={() => { store(); setConflict(false); setError(""); }}>Discard local challenge draft</button>
    </div>}
  </section>;
}
