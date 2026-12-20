import { reusedKeys } from "../api/learning/keyLab";
import { remember, interviewPosition } from "../theory/continuation";
import {timeLabel,useRemaining} from "./assessmentTime";
import { useEffect, useId, useRef, useState } from "react";
import {
  capstoneRef, dsaInterviewRef, interviewCurricula, interviewAnswerLimit, modes, timeOptions, type FinishInterview, type InterviewMode, type InterviewContent,
  type InterviewSummary, type InterviewView, type SaveAnswer, type StartInterview,
} from "../api/interview/contract";
import type { LearningReference } from "../api/learning/identity";
import { ApiError, api } from "../utils/storageUtils";
import { draftSlot, localKey, readLocal, writeLocal } from "../utils/drafts";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

type Pending = { kind: "answer"; input: SaveAnswer } | { kind: "complete"; input: FinishInterview };
type Draft = { answers: Record<string, { value: string; basedOn: string | null }>; pending?: Pending };
const route = "/api/interviews";
const evidenceLabels = {
  correct: "Correct", incorrect: "Incorrect", unanswered: "Unanswered", "self-assessed": "Self-assessed", ungraded: "Ungraded response",
};
const errorText = (error: unknown) => error instanceof Error ? error.message : "Could not reach the workspace. Try again.";
type OpenLesson = (topic: LearningReference, section: "Practice" | "Review") => void;

function InterviewReflection({ interview, onSaved }: { interview: InterviewView; onSaved:(v:InterviewView)=>void }) {
  const slot=draftSlot("interview-reflection:"+interview.id);
  const [draft,setDraft]=useState(()=>readLocal<{text:string;operationId:string}>(slot));
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const receipt=interview.reflection;
  async function save(){
    if(!draft?.text.trim() || busy)return;
    setBusy(true);setError("");
    try{
      const {interview:next}=await api<{interview:InterviewView}>(route+"/"+interview.id+"/answer",{method:"POST",
        body:JSON.stringify({operationId:draft.operationId,revision:interview.revision,questionId:"reflection",answer:draft.text})});
      writeLocal(slot);setDraft(undefined);onSaved(next);
    }catch(cause){setError(errorText(cause));}finally{setBusy(false);}
  }
  return <div className="java-recap"><h3>Post-session reflection</h3>
    {receipt && <p className="attempt-reflection">{receipt.answer}</p>}
    {(!receipt || (draft && draft.text!==receipt.answer)) && <>
      <label>One thing to try next time<textarea rows={3} value={draft?.text??""} maxLength={interviewAnswerLimit}
        readOnly={busy || !!receipt} onChange={e=>{
          const next={text:e.target.value,operationId:crypto.randomUUID()};
          setDraft(next);setError(writeLocal(slot,next)?"":"Browser storage unavailable. Keep this tab open.");
        }}/></label>
      {receipt ? <p>A different reflection was saved. Your local draft is available to copy.</p> :
        <button disabled={busy || !draft?.text.trim()} onClick={()=>void save()}>{busy?"Saving…":"Save reflection"}</button>}
    </>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

function Results({ interview, onLesson, onReplay, unsaved, onDiscard }: {
  interview: InterviewView; onLesson: OpenLesson; onReplay: () => void;
  unsaved: string[]; onDiscard: () => void;
}) {
  const results = interview.results!;
  const total = results.topics.reduce((sum, topic) => sum + topic.correct + topic.incorrect, 0);
  const correct = results.topics.reduce((sum, topic) => sum + topic.correct, 0);
  const answered = new Map(interview.answers.map((answer) => [answer.questionId, answer.answer]));
  return <section className="java-panel" aria-label="Interview results">
    <p className="java-kicker">Assessment saved</p>
    <h2>Interview results</h2>
    <p>Elapsed {timeLabel(results.completion.elapsedMs)} · Seed {interview.seed} · {interview.content}</p>
    <p role="status">{total ? correct + " of " + total + " scored answers correct." : "No objective answers scored."}
      {" "}Unanswered items, self-ratings and written responses are excluded from the score.</p>
    {!!unsaved.length && <details className="java-details">
      <summary>Recover unsubmitted drafts from this browser</summary>
      <p>The interview is already complete. Copy this text before clearing it.</p>
      {unsaved.map((value, index) => <pre className="java-output" key={index}>{value}</pre>)}
      <button type="button" className="secondary-btn" onClick={onDiscard}>Clear unsubmitted drafts</button>
    </details>}
    {results.suggestion && <div className="java-recap">
      <h3>Suggested follow-up</h3><p>{results.suggestion.label} · {results.suggestion.reason}</p>
      <div className="java-actions">
        <button type="button" className="secondary-btn" onClick={() => onLesson(results.suggestion!.topic, "Practice")}>Open lesson practice</button>
        <button type="button" className="ghost-btn" onClick={() => onLesson(results.suggestion!.topic, "Review")}>Open lesson review</button>
      </div>
    </div>}
    {interview.content===dsaInterviewRef ? <p>Compare your saved reasoning and edge cases with each review prompt. Your code was recorded as text.</p> : <h3>Evidence by topic</h3>}
    <ul className="interview-topic-list">{results.topics.map((topic) =>
      <li key={topic.topic}><strong>{topic.label}</strong><span>{topic.status === "insufficient" ? "Insufficient scored evidence"
        : topic.status === "practice" ? "Practice suggested · 1 incorrect" : "1 correct answer observed"}</span>
        <button type="button" className="ghost-btn" onClick={() => onLesson(topic.topic, "Practice")}>Practice <span className="sr-only">{topic.label}</span></button>
      </li>)}</ul>
    {interview.practiceProblem && <p>Independent follow-up · <a href={interview.practiceProblem.url} target="_blank" rel="noreferrer">{interview.practiceProblem.title}</a></p>}
    <h3>Answer review</h3>
    {results.feedback.map((feedback, index) => {
      const question = interview.questions[index];
      const answer = answered.get(question.id);
      const outcome = results.completion.evaluation[index].evidence;
      const reuse=interview.content===capstoneRef ? reusedKeys[question.id as keyof typeof reusedKeys] : undefined;
      return <details className="java-details" key={question.id}>
        <summary>{index + 1}. {feedback.title} · {evidenceLabels[outcome]}</summary>
        {reuse && <p>Same practice question · <a href={"#learn/topic/java:equality/Practice/"+reuse.exercise+"/"+reuse.seed+"/reference"}>{reuse.label}</a>. Separate attempt, no extra mastery credit.</p>}
        <p>{question.prompt}</p>
        {question.source && <SyntaxCodeBlock language="java" code={question.source} />}
        {answer ? <><p>Your response</p><pre className="java-output">{answer}</pre></> : <p>No saved answer.</p>}
        {interview.firstAnswers?.some(w=>w.questionId===question.id && w.answer!==answer) && <details><summary>Original saved response</summary>
          <pre>{interview.firstAnswers.find(w=>w.questionId===question.id)?.answer}</pre></details>}
        {feedback.expected !== undefined && <><p>Expected answer</p><pre className="java-output">{feedback.expected}</pre></>}
        <p>{feedback.explanation}</p>
        {outcome === "incorrect" && feedback.mistake && <p><strong>Common trap.</strong> {feedback.mistake}</p>}
        {feedback.followUps && <ul>{feedback.followUps.map((followUp) => <li key={followUp}>{followUp}</li>)}</ul>}
        {!!feedback.sources.length && <details className="java-details"><summary>Source references</summary>
          <ul>{feedback.sources.map((source, i) => <li key={source}><a href={source}>Reference {i + 1}</a></li>)}</ul>
        </details>}
      </details>;
    })}
    <div className="java-actions"><button type="button" className="secondary-btn" onClick={onReplay}>Replay these questions</button></div>
  </section>;
}

function Session({ interview, setInterview, reload, onLesson, onReplay }: {
  interview: InterviewView; setInterview: (view: InterviewView) => void; reload: () => Promise<InterviewView | undefined>;
  onLesson: OpenLesson; onReplay: () => void;
}) {
  const slot = draftSlot("interview:" + interview.id);
  const [draft, setDraft] = useState(() => readLocal<Draft>(slot) ?? { answers: {} });
  const [index, setIndex] = useState(() => {
    const position=interviewPosition(location.hash);
    if (position?.id===interview.id && position.index<interview.questions.length) return position.index;
    const savedDraft = draft.pending?.kind === "answer" ? draft.pending.input.questionId : Object.keys(draft.answers)[0];
    const recovered = interview.questions.findIndex(({ id }) => id === savedDraft);
    if (recovered >= 0) return recovered;
    const answerIds = new Set(interview.answers.filter(({ answer }) => answer).map(({ questionId }) => questionId));
    const next = interview.questions.findIndex(({ id }) => !answerIds.has(id));
    return next < 0 ? 0 : next;
  });
  useEffect(()=>{
    if (interview.content===dsaInterviewRef || interview.results) return;
    const hash=["#learn/interview",interview.content,interview.id,index].join("/");
    remember(hash,"Interview · Question "+(index+1));
    window.history.replaceState(window.history.state,"",hash);
  },[index,interview.content,interview.id,interview.results]);
  const question = interview.questions[index];
  const title = useRef<HTMLHeadingElement>(null);
  const navigate = useRef(false);
  const controlId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [persisted, setPersisted] = useState(true);
  const remaining = useRemaining(Date.parse(interview.serverNow),interview.deadline?Date.parse(interview.deadline):undefined,!!interview.results);
  const [checkpoints,setCheckpoints]=useState(false);
  const [confirmed, setConfirmed] = useState("");
  useEffect(() => {
    if (navigate.current) title.current?.focus();
    navigate.current = false;
  }, [index]);
  if (interview.results) {
    const answers = new Map(interview.answers.map(({ questionId, answer }) => [questionId, answer]));
    const unsaved = Object.entries(draft.answers).flatMap(([id, { value }]) =>
      value.trim() && value !== answers.get(id) ? [value] : []);
    return <>{interview.content===dsaInterviewRef && <InterviewReflection interview={interview} onSaved={setInterview}/>}<Results interview={interview} onLesson={onLesson} onReplay={onReplay} unsaved={unsaved} onDiscard={() => store({ answers: {} })} /></>;
  }
  const saved = interview.answers.find(({ questionId }) => questionId === question.id);
  const local = draft.answers[question.id];
  const answer = local?.value ?? saved?.answer ?? "";
  const staleDraft = !!local && local.basedOn !== (saved?.operationId ?? null) && local.value !== saved?.answer;
  const expired = Boolean(interview.deadline && remaining <= 0);
  const dirty = Object.hasOwn(draft.answers, question.id) && answer !== (saved?.answer ?? "");
  const dirtyCount = Object.keys(draft.answers).length;
  function store(next: typeof draft) {
    setPersisted(writeLocal(slot, Object.keys(next.answers).length || next.pending ? next : undefined));
    setDraft(next);
  }
  function edit(value: string) {
    const answers = { ...draft.answers };
    if (value === (saved?.answer ?? "")) delete answers[question.id];
    else answers[question.id] = { value, basedOn: local ? local.basedOn : saved?.operationId ?? null };
    store({ answers });
    setConfirmed(""); setError("");
  }
  async function submit(pending: Pending) {
    if (busy) return;
    store({ ...draft, pending });
    setBusy(true); setError(""); setConfirmed(""); setConflict(false);
    try {
      const { interview: response } = await api<{ interview: InterviewView }>(route + "/" + interview.id + "/" + pending.kind, {
        method: "POST", body: JSON.stringify(pending.input),
      });
      const answers = { ...draft.answers };
      if (pending.kind === "answer") {
        const { questionId, answer: submitted } = pending.input;
        const latest = response.answers.find((entry) => entry.questionId === questionId);
        if (latest?.answer === submitted) {
          delete answers[questionId];
          setConfirmed("Answer saved.");
        } else {
          setConflict(true);
          setError("This write was confirmed earlier. A newer answer is now on the server. Your draft is still available.");
        }
      }
      store({ answers: pending.kind === "complete" ? {} : answers });
      setInterview(response);
      setConfirm(false);
    } catch (cause) {
      setError(errorText(cause));
      if (cause instanceof ApiError && cause.status === 409) setConflict(true);
    } finally { setBusy(false); }
  }
  async function loadSaved() {
    setBusy(true);
    setError("");
    try {
      const latest = await reload();
      if (!latest) return;
      const answers = Object.fromEntries(Object.entries(draft.answers).filter(([id, local]) =>
        !latest.answers.some(({ questionId, answer: persistedAnswer }) => id === questionId && local.value === persistedAnswer)));
      store({ answers });
      setConflict(false);
      setConfirmed("Latest saved state loaded. Review your draft before saving.");
    } finally { setBusy(false); }
  }
  function move(next: number) {
    if (next === index) return;
    navigate.current = true;
    setIndex(next);
    setConfirm(false);
    setConfirmed("");
  }
  const canSave = !busy && !draft.pending && dirty && !expired && !conflict && !staleDraft;
  return <section className="java-panel interview-session" aria-label="Active interview">
    <p className="java-kicker">{interview.blind ? "Blind session" : modes[interview.mode]}</p>
    <div className="interview-session-head">
      <h2 ref={title} tabIndex={-1}>Question {index + 1} of {interview.questions.length}</h2>
      {interview.deadline ? <span className="interview-clock" role="timer" aria-label="Time remaining">{timeLabel(remaining)} remaining</span>
        : <span>Untimed</span>}
    </div>
    {interview.content===dsaInterviewRef && interview.deadline && <div>
      <label><input type="checkbox" checked={checkpoints} onChange={e=>setCheckpoints(e.target.checked)}/> Show timed checkpoints</label>
      {checkpoints && <p>Suggested checkpoint · {["Clarify the requirements","Choose an approach","Bound the cost","Draft code","Test edge cases"][Math.min(4,Math.max(0,Math.floor(5*(1-remaining/(interview.minutes*60000)))))]}. Move at your own pace.</p>}
    </div>}
    <p>{interview.answered} saved · {question.kind === "response" ? "Ungraded written response" : question.kind === "rubric" ? "Self-assessment" : "Objective question"}</p>
    {expired && <p role="status">Time has ended. Finish to score your saved answers.</p>}
    {question.topic && <p>{question.topic}</p>}
    {question.title && <h3>{question.title}</h3>}
    {question.publicPractice && <small>Previously published lesson exercise · Practice</small>}
    <p className="interview-prompt">{question.prompt}</p>
    {question.source && <SyntaxCodeBlock language="java" code={question.source} />}
    {question.options ? <fieldset className="interview-options" disabled={busy || !!draft.pending || expired}>
      <legend>{question.kind === "rubric" ? "Rate your own explanation" : "Select one answer"}</legend>
      {question.options.map((option) => <label key={option}><input type="radio" name={"interview-" + question.id}
        checked={answer === option} onChange={() => edit(option)} /> <span>{option}</span></label>)}
    </fieldset> : <div className="interview-entry">
      <label htmlFor={controlId + "-answer"}>{question.kind === "output" ? "Predicted output" : "Your response"}</label>
      <textarea id={controlId + "-answer"} value={answer} maxLength={interviewAnswerLimit} rows={6}
        readOnly={busy || !!draft.pending || expired} onChange={(event) => edit(event.target.value)} />
    </div>}
    {dirty && saved?.answer && <details className="java-details"><summary>Compare with the saved answer</summary>
      <pre className="java-output">{saved.answer}</pre></details>}
    {staleDraft && !busy && !draft.pending && <div className="java-recap" role="group" aria-label="Resolve newer saved answer">
      <p>A newer answer was saved for this question. Compare it with your draft before choosing.</p>
      <div className="java-actions">
        <button type="button" className="secondary-btn" onClick={() => store({
          answers: { ...draft.answers, [question.id]: { value: local.value, basedOn: saved?.operationId ?? null } },
        })}>Keep my draft for saving</button>
        <button type="button" className="ghost-btn" onClick={() => edit(saved?.answer ?? "")}>Use saved answer</button>
      </div>
    </div>}
    <div className="java-actions">
      <button type="button" className="primary-btn" disabled={!canSave} onClick={() => void submit({
        kind: "answer", input: { questionId: question.id, answer: answer.trim() ? answer : "", operationId: crypto.randomUUID(), revision: interview.revision },
      })}>Save answer</button>
      {(answer || saved?.answer) && !expired && <button className="ghost-btn" type="button"
        disabled={busy || !!draft.pending} onClick={() => edit("")}>Clear answer</button>}
      {draft.pending && !conflict && <button className="secondary-btn" type="button" disabled={busy}
        onClick={() => draft.pending && void submit(draft.pending)}>Retry pending save</button>}
      {(conflict || draft.pending) && <button className="secondary-btn" type="button" disabled={busy}
        onClick={() => void loadSaved()}>Reload saved interview</button>}
    </div>
    <p role="status" className="java-save-status">{busy ? "Awaiting server confirmation." : draft.pending
      ? (persisted ? "Save unconfirmed. A recovery draft is kept on this browser." : "Save unconfirmed. Keep this page open to retry.")
      : dirty ? (persisted ? "Unsaved draft on this browser." : "Unsaved draft in this tab only.") : confirmed || (saved ? "Saved response loaded." : "")}</p>
    {error && <p role="alert" className="java-error">{error}</p>}
    <div className="interview-nav">
      <div className="java-actions">
        <button type="button" className="secondary-btn" disabled={busy || index === 0} onClick={() => move(index - 1)}>Previous question</button>
        <button type="button" className="secondary-btn" disabled={busy || index === interview.questions.length - 1} onClick={() => move(index + 1)}>Next question</button>
      </div>
      <div><label htmlFor={controlId + "-question"}>Go to question</label>{" "}<select id={controlId + "-question"} value={index} disabled={busy} onChange={(event) => move(Number(event.target.value))}>
        {interview.questions.map((entry, position) => {
          const status = draft.answers[entry.id] ? " · Draft" : interview.answers.some(({ questionId, answer }) => questionId === entry.id && answer) ? " · Saved" : "";
          return <option key={entry.id} value={position}>{position + 1}{status}</option>;
        })}
      </select></div>
    </div>
    {confirm ? <div className="java-recap">
      <h3>Finish this interview?</h3>
      <p>{interview.questions.length - interview.answered} unanswered. {dirtyCount ? dirtyCount + " local drafts will be discarded after confirmation. " : ""}Only saved responses count.</p>
      <div className="java-actions">
        <button type="button" className="primary-btn" disabled={busy || !!draft.pending || conflict}
          onClick={() => void submit({ kind: "complete", input: { revision: interview.revision, operationId: crypto.randomUUID() } })}>Complete interview</button>
        <button type="button" className="ghost-btn" onClick={() => setConfirm(false)}>Keep working</button>
      </div>
    </div> : <button className="secondary-btn" type="button" disabled={busy || !!draft.pending || conflict} onClick={() => setConfirm(true)}>Finish interview</button>}
  </section>;
}

export function InterviewLab({ content, onLesson, refreshKey,initialMinutes }: {initialMinutes?:number; content: InterviewContent; onLesson: OpenLesson; refreshKey: number }) {
  const { title, questionCount } = interviewCurricula[content];
  const [active, setActive] = useState<InterviewView>();
  const [history, setHistory] = useState<InterviewSummary[]>([]);
  const [mode, setMode] = useState<InterviewMode>("mixed");
  const [minutes, setMinutes] = useState(initialMinutes??15);
  const [blind, setBlind] = useState(true);
  const [seed, setSeed] = useState("1");
  const slot = draftSlot(content === capstoneRef ? "interview-start" : "interview-start:" + content);
  const activeSlot = localKey(content === capstoneRef ? "interview-active" : "interview-active:" + content);
  const [pending, setPending] = useState(() => readLocal<StartInterview>(slot));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const accept = (view: InterviewView) => setActive((previous) => previous?.id === view.id && previous.revision > view.revision ? previous : view);
  async function load(id?: string) {
    const request = ++requestId.current;
    try {
      setError("");
      if (id) {
        const { interview } = await api<{ interview: InterviewView }>(route + "/" + id);
        if (request !== requestId.current) return;
        if (interview.content !== content) throw new Error("Open this interview from its own curriculum.");
        writeLocal(activeSlot, id);
        accept(interview);
        return interview;
      }
      const { history: rows } = await api<{ history: InterviewSummary[] }>(route + "?content=" + encodeURIComponent(content));
      if (request === requestId.current) setHistory(rows);
    } catch (cause) {
      if (request === requestId.current) {
        if (cause instanceof ApiError && cause.status === 404) writeLocal(activeSlot);
        setError(errorText(cause));
      }
    }
  }
  useEffect(() => {
    const position=interviewPosition(location.hash);
    void load(position?.content===content ? position.id : readLocal<string>(activeSlot));
    return () => { requestId.current++; };
  }, [activeSlot, refreshKey]);
  async function start(input: StartInterview) {
    if (busy) return;
    requestId.current++;
    writeLocal(slot, input);
    setPending(input); setBusy(true); setError("");
    try {
      const { interview } = await api<{ interview: InterviewView }>(route, { method: "POST", body: JSON.stringify({ ...input, content }) });
      writeLocal(activeSlot, interview.id);
      writeLocal(slot);
      setPending(undefined);
      accept(interview);
    } catch (cause) { setError(errorText(cause)); }
    finally { setBusy(false); }
  }
  function returnToList() {
    if (interviewPosition(location.hash)) window.history.replaceState(window.history.state,"","#learn/interview/"+content);
    writeLocal(activeSlot);
    setActive(undefined);
    void load();
  }
  return <section className="java-learning interview-lab" aria-label={title + " interview lab"}>
    {error && <div role="alert" className="banner error">{error} <button type="button" onClick={() => void load(active?.id ?? readLocal<string>(activeSlot))}>Retry loading</button></div>}
    {pending && <aside className="java-recap">
      <p role="status">{busy ? "Starting interview…" : "Interview start unconfirmed. Retrying uses the same session ID."}</p>
      <button className="secondary-btn" type="button" disabled={busy} onClick={() => void start(pending)}>Retry start</button>
      <button className="ghost-btn" type="button" disabled={busy} onClick={() => { writeLocal(slot); setPending(undefined); void load(); }}>Dismiss and check history</button>
    </aside>}
    {active ? <>
      <button type="button" className="ghost-btn interview-back" onClick={returnToList}>Assessment setup and history</button>
      <Session key={active.id} interview={active} setInterview={accept} reload={() => load(active.id)} onLesson={onLesson} onReplay={() => {
        const { id: replay, mode, blind, minutes, seed } = active;
        void start({ id: crypto.randomUUID(), replay, mode, blind, minutes, seed });
      }} />
    </> : <div className="java-lesson-grid interview-setup">
      <aside className="java-lesson-rail" aria-label="Interview history">
        <h2>Recent sessions</h2>
        {history.length ? <ol>{history.map((item) => <li key={item.id}>
          <button type="button" disabled={busy} onClick={() => void load(item.id)}>
            {item.completedAt ? "View results" : "Resume interview"} · {new Date(item.startedAt).toLocaleString()}
          </button><small>{modes[item.mode]} · {item.answered} saved · Seed {item.seed}</small>
        </li>)}</ol> : <p>Your saved sessions will appear here.</p>}
      </aside>
      <form className="java-panel" onSubmit={(event) => {
        event.preventDefault();
        if (/^\d{1,10}$/.test(seed)) void start({ id: crypto.randomUUID(), seed: Number(seed), mode, minutes, blind });
      }}>
        <h2>Set up an interview</h2>
        {content===dsaInterviewRef ? <p>Work through one original case in five checkpoints. Clarify the requirements, explain your approach and cost, draft code and test edge cases. Feedback opens after submission.</p> : <p>Answer {questionCount} questions, one from each {title} lesson. Use a new seed for a retake or replay an exact session from its results.</p>}
        <div className="comparator-controls">
          {content!==dsaInterviewRef && <label>Assessment mode <select value={mode} onChange={(event) => {
            const next = event.target.value as InterviewMode;
            setMode(next);
            setBlind(next === "mixed");
          }}>{Object.entries(modes).map(([key, title]) => <option value={key} key={key}>{title}</option>)}</select></label>}
          <label>Time limit <select value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>
            {timeOptions.map((option) => <option value={option} key={option}>{option ? option + " minutes" : "Untimed"}</option>)}
          </select></label>
          <label>Question seed <input type="number" value={seed} onChange={(event) => setSeed(event.target.value)}
            required min={0} max={2_147_483_647} step={1} /></label>
          {content!==dsaInterviewRef && <label className="interview-check"><input type="checkbox" checked={blind} onChange={(event) => setBlind(event.target.checked)} /> Blind interview</label>}
        </div>
        <p>Save each answer to include it in results. You can resume a saved session. A timed session keeps running when you leave or sign out.</p>
        <button className="primary-btn" type="submit" disabled={busy || !!pending}>Start interview</button>
      </form>
    </div>}
  </section>;
}
