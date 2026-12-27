import {workFor} from "../api/learning/javaWork";
import { reusedKeys } from "../api/learning/keyLab";
import { DraftAlternatives } from "./DraftAlternatives";
import { continuation, courseLesson, inCourse, withDetour, lessonPosition, lessonRoute, remember } from "../theory/continuation";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaViewsRef, javaIterationRef, javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef, javaConcurrentCollectionsRef, type LearningReference } from "../api/learning/identity";
import { lessons, standardLessonByRef } from "../api/learning/lessons";
import { coreLessonCatalog, coreLessonEntries } from "../api/learning/coreCatalog";
import { StandardLessonTrace } from "./StandardLessonTrace";
import { ComparatorPlayground } from "./ComparatorPlayground";
import { CopyPlayground, IterationPlayground } from "./CollectionExperiment";
import { ReductionPlayground, CollectorLifecyclePlayground } from "./SplitExperiments";
import { AtomicUpdatePlayground, BucketPlayground, CapacityPlayground, ListCostPlayground, QueueHandoffPlayground } from "./CollectionMechanicsExperiments";
import { StreamPlayground, CollectorPlayground } from "./StreamExperiments";
import { TypeSafetyPlayground } from "./TypeSafetyPlayground";
import { HashKeyExperiment } from "./HashKeyExperiment";
import { maxAnswerLength, type AttemptInput, type LearningAttempt, type ReviewInput } from "../api/learning/record";
import { isReviewOutcome, recallOutcomeLabels, type ReviewOutcome } from "../api/reviewOutcome";
import { studyDayKey } from "../api/studyCalendar";
import type { GeneralNote } from "../api/types";
import { useJavaLearning } from "../hooks/useJavaLearning";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

const JavaMicroLesson = lazy(() => import("../theory/film/JavaMicroLesson"));

export type Section = "Learn" | "Visual" | "Practice" | "Notes" | "Review";
const sections: Section[] = ["Learn", "Practice", "Notes", "Review"];
const evidenceLabel = { correct: "Correct", incorrect: "Incorrect", "self-assessed": "Self-assessed", ungraded: "Ungraded response" } as const;
const displayTime = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function WorkedTrace({ example }: { example: typeof lessons[LearningReference]["workedCases"][number] }) {
  const [step, setStep] = useState(0);
  const [description, entries] = example.steps[step];
  return <figure className="java-trace">
    <figcaption><h3>{example.title}</h3><p>{example.brief}</p></figcaption>
    <div className="java-trace-stage" aria-live="polite" aria-atomic="true">
      <div><span className="java-kicker">Step {step + 1} / {example.steps.length}</span><p>{description}</p></div>
      <div className="java-state">
        <span>{example.stateLabel}</span>
        {entries.length ? <ol>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ol> : <p>Empty</p>}
      </div>
    </div>
    <div className="java-actions">
      <button className="secondary-btn" type="button" aria-label={"Previous step in " + example.title} aria-disabled={step === 0}
        onClick={() => setStep(Math.max(0, step - 1))}>Previous</button>
      <button className="secondary-btn" type="button" aria-label={"Next step in " + example.title} aria-disabled={step === example.steps.length - 1}
        onClick={() => setStep(Math.min(example.steps.length - 1, step + 1))}>Next step</button>
    </div>
    <details className="java-details">
      <summary>Java 21 source and verified output</summary>
      <SyntaxCodeBlock language="java" code={example.source} />
      <pre className="java-output">{example.output}</pre>
    </details>
  </figure>;
}

function currentActivity(ref: LearningReference, section: Section) {
  const position = lessonPosition(location.hash);
  if (position?.ref === ref && position.section === section) return position;
}

function useLessonPosition(ref: LearningReference, section: Section, activity?: string) {
  useEffect(() => {
    if (inCourse() || location.hash.endsWith("/reference") || section === "Notes") return;
    const hash = lessonRoute(ref, section, activity);
    remember(hash, lessons[ref].content.title + " · " + section);
    if (section === "Learn" && activity === "0" && ["#learn/java","#learn/collections"].includes(location.hash)) return;
    history.replaceState(history.state, "", hash);
  }, [ref, section, activity]);
}

function Learn({ lessonRef, onPractice, onVisual }: { lessonRef: LearningReference; onPractice: () => void; onVisual?: () => void }) {
  const { content, workedCases } = lessons[lessonRef];
  const standard = standardLessonByRef.get(lessonRef);
  const collections = lessonRef === javaCollectionsRef;
  const equality = lessonRef === javaEqualityRef;
  const ordering = lessonRef === javaOrderingRef;
  const generics = lessonRef === javaGenericsRef;
  const views = lessonRef === javaViewsRef;
  const iteration = lessonRef === javaIterationRef;
  const streams = lessonRef === javaStreamsRef;
  const collectors = lessonRef === javaCollectorsRef;
  const parallel = lessonRef === javaParallelRef;
  const custom = lessonRef === javaCustomCollectorsRef;
  const internals = lessonRef === javaInternalsRef;
  const concurrent = lessonRef === javaConcurrentCollectionsRef;
  const [stage, setStage] = useState(() => {
    const index = Number(currentActivity(lessonRef, "Learn")?.activity);
    return content.stages[index] ? index : 0;
  });
  useLessonPosition(lessonRef, "Learn", String(stage));
  const concept = content.stages[stage];
  const heading = useRef<HTMLHeadingElement>(null);
  const stageChanged = useRef(false);
  useEffect(() => { if (stageChanged.current) heading.current?.focus(); }, [stage]);
  function openStage(next: number) {
    if (inCourse()) location.hash = withDetour(courseLesson(lessonRoute(lessonRef, "Learn", String(next))));
    else { stageChanged.current = true; setStage(next); }
  }
  return <div className="java-lesson-grid">
    <aside className="java-lesson-rail" aria-label="Lesson sequence">
      <h2>Lesson sequence</h2>
      <ol>{content.stages.map(({ title }, index) => <li key={title}>
        <button type="button" aria-current={index === stage ? "step" : undefined} onClick={() => openStage(index)}>{title}</button>
      </li>)}</ol>
      <details className="java-details"><summary>Prerequisites and objectives</summary>
        <p>{content.prerequisites}</p><ul>{content.objectives.map((item) => <li key={item}>{item}</li>)}</ul>
      </details>
      <details className="java-details"><summary>Sources and version</summary>
        <p>Content v{content.version} · {content.license} · Examples checked on Java {content.javaRelease}</p>
        <ul>{content.sources.map(([name, url]) => <li key={name}><a href={url}>{name}</a></li>)}</ul>
      </details>
    </aside>
    <article className="java-panel" aria-labelledby="java-stage-heading">
      <p className="java-kicker">Part {stage + 1} of {content.stages.length}</p>
      <h2 id="java-stage-heading" tabIndex={-1} ref={heading}>{concept.title}</h2>
      <p>{concept.intro}</p>
      {onVisual && <button className="primary-btn" onClick={onVisual}>Open visual lesson</button>}
      <div className="java-concept-pair">
        <section><h3>In practice</h3><p>{concept.example}</p></section>
        <section><h3>Trade-offs</h3><p>{concept.tradeoff}</p></section>
      </div>
      {concept.diagram && <dl className="java-contracts" aria-label={concept.title + " diagram"}>
        {concept.diagram.map(([label, state]) => <div key={label}><dt>{label}</dt><dd>{state}</dd></div>)}
      </dl>}
      {standard && concept.experiment && <StandardLessonTrace key={stage} experiment={concept.experiment} fixtures={standard.fixtures} />}
      {stage === 0 && collections && <dl className="java-contracts">
        <div><dt>List</dt><dd>Index → value</dd></div>
        <div><dt>Set</dt><dd>Value → membership</dd></div>
        <div><dt>Map</dt><dd>Key → value</dd></div>
      </dl>}
      {stage === 0 && equality && <dl className="java-contracts">
        <div><dt>Reference check</dt><dd>left == right → same object?</dd></div>
        <div><dt>Logical check</dt><dd>left.equals(right) → same value?</dd></div>
      </dl>}
      {stage === 1 && equality && <dl className="java-contracts" aria-label="Collision lookup stages">
        <div><dt>1. Hash the probe</dt><dd>Invoice 42 → hash 7</dd></div>
        <div><dt>2. Find candidates</dt><dd>Invoice 11 and Invoice 42 share hash 7</dd></div>
        <div><dt>3. Check equality</dt><dd>Invoice 42 matches only Invoice 42</dd></div>
      </dl>}
      {stage === 1 && workedCases.map((example) => <WorkedTrace key={example.title} example={example} />)}
      {stage === 2 && equality && <HashKeyExperiment />}
      {stage === 1 && ordering && <>
        <dl className="java-contracts" aria-label="Comparator chain decisions">
          <div><dt>1. Compare the primary key</dt><dd>Higher score first</dd></div>
          <div><dt>2. Break ties</dt><dd>Same score → compare names</dd></div>
          <div><dt>3. Keep remaining ties</dt><dd>Same name → retain input order</dd></div>
        </dl>
        <ComparatorPlayground />
      </>}
      {stage === 2 && ordering && <dl className="java-contracts" aria-label="Results when two unequal rows compare as zero">
        <div><dt>Stable list sort</dt><dd>Both jobs remain in input order</dd></div>
        <div><dt>TreeSet.add</dt><dd>Second job is treated as a duplicate</dd></div>
        <div><dt>TreeMap.put</dt><dd>Second value replaces the first</dd></div>
      </dl>}
      {stage === 1 && generics && <TypeSafetyPlayground />}
      {stage === 2 && generics && <dl className="java-contracts" aria-label="Producer and consumer type flow">
        <div><dt>Producer</dt><dd>List&lt;? extends T&gt; → read T</dd></div>
        <div><dt>Transfer</dt><dd>One T connects both sides</dd></div>
        <div><dt>Consumer</dt><dd>write T → List&lt;? super T&gt;</dd></div>
      </dl>}
      {stage === 0 && views && <dl className="java-contracts" aria-label="List storage and element ownership">
        <div><dt>Backed view</dt><dd>Shared slots → shared objects</dd></div>
        <div><dt>Shallow copy</dt><dd>Separate slots → shared objects</dd></div>
        <div><dt>Independent data</dt><dd>Separate slots → immutable values or copied objects</dd></div>
      </dl>}
      {stage === 1 && views && <CopyPlayground />}
      {stage === 0 && iteration && <dl className="java-contracts" aria-label="ListIterator movement from the cursor">
        <div><dt>previous()</dt><dd>← expired</dd></div>
        <div><dt>Cursor</dt><dd>expired | active</dd></div>
        <div><dt>next()</dt><dd>active →</dd></div>
      </dl>}
      {stage === 1 && iteration && <IterationPlayground />}
      {stage === 0 && streams && <dl className="java-contracts" aria-label="An ordered stream pipeline">
        <div><dt>Source</dt><dd>List of event batches</dd></div>
        <div><dt>Intermediate</dt><dd>filter → flatMap → sorted</dd></div>
        <div><dt>Terminal</dt><dd>findFirst → an optional label</dd></div>
      </dl>}
      {stage === 1 && streams && <StreamPlayground />}
      {stage === 0 && collectors && <dl className="java-contracts" aria-label="Collector flow">
        <div><dt>Start and add</dt><dd>Supplier → accumulator</dd></div>
        <div><dt>Merge if split</dt><dd>Combiner → one result state</dd></div>
        <div><dt>Finish</dt><dd>Finisher → report</dd></div>
      </dl>}
      {stage === 1 && collectors && <CollectorPlayground />}
      {stage === 0 && parallel && <dl className="java-contracts" aria-label="Parallel work compared with result order">
        <div><dt>Split</dt><dd>One source → ordered ranges</dd></div>
        <div><dt>Work independently</dt><dd>One subtotal per range</dd></div>
        <div><dt>Merge</dt><dd>Equivalent total under a valid contract</dd></div>
      </dl>}
      {stage === 1 && parallel && <ReductionPlayground />}
      {stage === 0 && custom && <dl className="java-contracts" aria-label="Custom collector lifecycle">
        <div><dt>Supply and accumulate</dt><dd>Fresh buffers → partial reports</dd></div>
        <div><dt>Combine</dt><dd>Merge counts, cents and ordered IDs</dd></div>
        <div><dt>Finish</dt><dd>Copy IDs into the report</dd></div>
      </dl>}
      {stage === 1 && custom && <CollectorLifecyclePlayground />}
      {stage === 0 && internals && <CapacityPlayground />}
      {stage === 1 && internals && <BucketPlayground />}
      {stage === 2 && internals && <ListCostPlayground />}
      {stage === 0 && concurrent && <AtomicUpdatePlayground />}
      {stage === 1 && concurrent && <dl className="java-contracts" aria-label="Three traversal contracts">
        <div><dt>Locked traversal</dt><dd>Hold the wrapper lock through the scan</dd></div>
        <div><dt>Snapshot iterator</dt><dd>Traverse references present at creation</dd></div>
        <div><dt>Weakly consistent iterator</dt><dd>Traverse while updates can happen</dd></div>
      </dl>}
      {stage === 2 && concurrent && <QueueHandoffPlayground />}
      {stage === content.stages.length - 1 && <section className="java-recap"><h3>Interview recap</h3>
        <ul>{content.summary.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>}
      <div className="java-actions java-continue">
        {stage < content.stages.length - 1
          ? <button className="primary-btn" type="button" onClick={() => openStage(stage + 1)}>Continue lesson</button>
          : <button className="primary-btn" type="button" onClick={onPractice}>Start practice</button>}
      </div>
    </article>
  </div>;
}

function AttemptForm({ lessonRef, id, seed, learning }: {
  lessonRef: LearningReference; id: string; seed: number; learning: ReturnType<typeof useJavaLearning>;
}) {
  const question = lessons[lessonRef].exercise(id, seed)!;
  const scenario=workFor(lessonRef,id);
  const coding=scenario && question.mode==="response";
  const follow=scenario && (coding?"change-"+scenario.id:id.startsWith("change-")?"repair-"+scenario.id:null);
  const feedback = learning.feedback?.[id+"/"+seed];
  const solutionSource = feedback?.solutionSource;
  const slot = draftSlot("learning:" + lessonRef + ":" + id + ":" + seed);
  const [draft, setDraft] = useState(() => readLocal<{ answer: string; operationId?: string }>(slot) ?? { answer: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [local, setLocal] = useState(true);
  const [confirmed, setConfirmed] = useState<LearningAttempt>();
  const naming = useId();
  const cursor=continuation();
  const attempts=learning.record?.attempts.filter(a=>a.exerciseId===id && a.seed===seed);
  const saved = attempts?.find(a=>a.operationId===cursor?.attempt) ?? confirmed ?? attempts?.at(-1);
  const pending = draft.operationId && draft.operationId !== saved?.operationId;
  useEffect(() => {
    if (draft.operationId && learning.record?.attempts.some((attempt) => attempt.operationId === draft.operationId)) {
      writeLocal(slot);
      setDraft({ answer: "" });
      setError("");
    }
  }, [draft.operationId, learning.record, slot]);
  const saveDraft = (answer: string) => { setLocal(writeLocal(slot, { answer })); setDraft({ answer }); };
  async function submit() {
    if (busy || !draft.answer.trim()) return;
    const input: AttemptInput = { operationId: draft.operationId ?? crypto.randomUUID(), exerciseId: id, seed, answer: draft.answer };
    setLocal(writeLocal(slot, input));
    setDraft(input);
    setError("");
    setBusy(true);
    try {
      const record = await learning.submit("attempt", input);
      window.dispatchEvent(new Event("learning-progress"));
      const target=continuation();
      if (target && target.hash===location.hash && target.hash.endsWith("/"+id+"/"+seed))
        remember(target.hash,target.title,input.operationId);
      setConfirmed(record.attempts.find((item) => item.operationId === input.operationId));
      writeLocal(slot);
      setDraft({ answer: "" });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this attempt."); }
    finally { setBusy(false); }
  }
  return <div className="java-exercise">
    <p className="java-kicker">{question.mode === "response" ? "Ungraded" : question.mode === "rubric" ? "Self-assessment" : "Objective check"}</p>
    <h2>{question.title}</h2>
    <p>{question.prompt}</p>
    {scenario?.milestones && coding && <details className="java-details"><summary>Milestones and acceptance checks</summary><ol>{scenario.milestones.map(step=><li key={step}>{step}</li>)}</ol></details>}
    {coding && <><p>Java 21 · Write a solution for self-review. Your code is saved without execution.</p>
      <details className="java-details"><summary>Hint 1 · Identify the risk</summary><p>{scenario.hints[0]}</p>
        <details><summary>Hint 2 · Choose an approach</summary><p>{scenario.hints[1]}</p></details>
      </details></>}
    {lessonRef===javaEqualityRef && Object.values(reusedKeys).some(item=>item.exercise===id && item.seed===seed) &&
      <small>This exact variant also appears in the Collections interview bank. Repeat practice carries no independent credit.</small>}
    {question.followUps && (question.mode === "rubric"
      ? <ul>{question.followUps.map((item) => <li key={item}>{item}</li>)}</ul>
      : <ol className="java-followups">{question.followUps.map((item, index) =>
        <li key={item}><details><summary>Follow-up {index + 1}</summary><p>{item}</p></details></li>)}</ol>)}
    {question.source && id !== "remove-bug" && <SyntaxCodeBlock code={question.source} language="java" />}
    <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      {question.options
        ? <fieldset disabled={busy || Boolean(pending)} className="java-options"><legend>{question.mode === "rubric" ? "Your assessment" : "Choose an answer"}</legend>
            {question.options.map((option) => <label key={option}><input type="radio" name={naming} value={option}
              checked={draft.answer === option} onChange={() => saveDraft(option)} />{option}</label>)}
          </fieldset>
        : <div className="java-answer"><label htmlFor={naming}>{question.mode === "output" ? "Predicted output" : coding ? "Your Java solution" : "Your interview response"}</label>
            <textarea id={naming} rows={question.mode === "output" ? 4 : 6} spellCheck={!coding && question.mode !== "output"}
              maxLength={maxAnswerLength} value={draft.answer} onChange={(event) => saveDraft(event.target.value)}
              readOnly={busy || Boolean(pending)} />
          </div>}
      <div className="java-actions">
        <button className="primary-btn" disabled={busy || !draft.answer.trim()} type="submit">
          {busy ? "Saving…" : pending ? "Retry attempt save" : question.mode === "response" ? "Save response" : question.mode === "rubric" ? "Save self-assessment" : "Check answer"}
        </button>
        {pending && !busy && <button type="button" className="ghost-btn" onClick={() => {
          saveDraft(draft.answer); setError("");
        }}>Edit as a new attempt</button>}
      </div>
      <div role="status" className="java-save-status">
        {busy ? "Awaiting server confirmation." : pending ? local ? "Attempt unconfirmed. This browser kept a recovery draft." : "Attempt unconfirmed. Keep this page open to retry." : draft.answer && (local ? "Draft on this device." : "Draft held in this page only.")}
      </div>
      {error && <p role="alert" className="java-error">{error}</p>}
    </form>
    <DraftAlternatives slot={slot} field="answer" current={draft.answer}/>
    {saved && <section className="java-evidence" role="status">
      <h3>{draft.answer ? "Previous result · " + evidenceLabel[saved.evidence] : evidenceLabel[saved.evidence] + " · Saved attempt"}</h3>
      <details><summary>Saved response</summary><pre className="java-output">{saved.answer}</pre></details>
      <p>{feedback?.explanation ?? (saved.evidence === "ungraded" ? "You can compare this response with the interview rubric." : "This is your own assessment against the rubric.")}</p>
      {lessonRef===javaEqualityRef && id==="key-interview" && <details className="java-details">
        <summary>Compare an interview answer and three follow-ups</summary>
        <p>I’d key the receipt by immutable tenant and external request ID. Display name belongs in the value. I’d test retries with separately constructed keys, a rename, two tenants and a deliberate collision.</p>
        <ol>
          <li>Normalize at the boundary under the source’s ID policy. Before switching, reindex old rows and resolve any identities that collapse together.</li>
          <li>A final list reference still points to mutable state. For non-null strings I’d snapshot the list with List.copyOf, or leave it out of identity entirely.</li>
          <li>I’d inspect hash distribution with a single writer, then reproduce the race with concurrent claims. I’d use an atomic per-key operation and avoid relying on a specific tree threshold.</li>
        </ol>
      </details>}
      {follow && <p><a href={lessonRoute(lessonRef,"Practice",follow+"/0")+(location.hash.endsWith("/reference")?"/reference":"")}
        onClick={e=>{e.preventDefault();const state=history.state;location.hash=e.currentTarget.hash;history.replaceState(state,"");}}>{coding?"Try the changed constraint →":"Diagnose a different failure →"}</a></p>}
      {solutionSource && <details className="java-details"><summary>{coding?"Reference solution tested on Java 21":"Verified fix on Java 21"}</summary><SyntaxCodeBlock language="java" code={solutionSource} /></details>}
    </section>}
  </div>;
}

function Practice({ lessonRef, learning, short }: {
  lessonRef: LearningReference; learning: ReturnType<typeof useJavaLearning>; short: boolean;
}) {
  const { content, exercise, exerciseIds, seededExercise } = lessons[lessonRef];
  const idBase = useId();
  const position = currentActivity(lessonRef, "Practice");
  const [id, setId] = useState(() => exerciseIds.find(key => key === position?.activity) ?? exerciseIds[0]);
  const [seed, setSeed] = useState(() => position?.activity === seededExercise ? position.seed : 0);
  function chooseExercise(key: string, variant: number) {
    if (inCourse() || location.hash.endsWith("/reference")) {
      const state=history.state;
      const route=lessonRoute(lessonRef,"Practice",key+"/"+variant);
      location.hash=withDetour(inCourse()?courseLesson(route):route);
      history.replaceState(state,"");
    }
    else { setId(key); setSeed(variant); }
  }
  useLessonPosition(lessonRef, "Practice", id + "/" + (id === seededExercise ? seed : 0));
  const focused=!!workFor(lessonRef,id) && location.hash.endsWith("/reference");
  return <div className={focused?"java-work-focus":"java-lesson-grid"}>
    {!focused && <aside className="java-lesson-rail" aria-label="Practice navigation">
      <h2>Practice</h2>
      <p>{short ? "Short session: try one question and read its feedback." : "Work through the questions, then try the interview follow-ups."}</p>
      <label htmlFor={idBase + "-exercise"}>Exercise</label><select id={idBase + "-exercise"} value={id} onChange={(event) => {
        const next = exerciseIds.find((entry) => entry === event.target.value);
        if (next) chooseExercise(next, next === seededExercise ? seed : 0);
      }}>{exerciseIds.map((entry) => <option key={entry} value={entry}>{inCourse() ? exercise(entry, 0)!.title.split(" · ").at(-1) : exercise(entry, 0)!.title}</option>)}</select>
      {id === seededExercise && <><label htmlFor={idBase + "-seed"}>Exercise seed</label><select id={idBase + "-seed"} value={seed} onChange={(event) => chooseExercise(id, Number(event.target.value))}>
        {[0, 1, 2].map((item) => <option key={item} value={item}>Variant {item + 1} · Seed {item}</option>)}
      </select></>}
      {learning.record?.attempts.length ? <details className="java-details">
        <summary>Saved attempts ({learning.record.attempts.length})</summary>
        <ul className="java-history">{learning.record.attempts.slice().reverse().map((attempt) => <li key={attempt.operationId}>
          <details><summary>{exercise(attempt.exerciseId, attempt.seed)!.title} · {evidenceLabel[attempt.evidence]}</summary>
            <p>{displayTime(attempt.at)} · v{content.version} · Seed {attempt.seed}</p>
            <pre className="java-output">{attempt.answer}</pre>
            <button className="secondary-btn" type="button" onClick={() => {
              const target=lessonRoute(lessonRef,"Practice",attempt.exerciseId+"/"+attempt.seed);
              if (!location.hash.endsWith("/reference")) remember(inCourse()?courseLesson(target):target,content.title,attempt.operationId);
              chooseExercise(attempt.exerciseId, attempt.seed);
            }}>Open same variant</button>
          </details>
        </li>)}</ul>
      </details> : null}
    </aside>}
    <article className="java-panel"><AttemptForm lessonRef={lessonRef} key={id + ":" + (id === seededExercise ? seed : 0)} id={id} seed={id === seededExercise ? seed : 0} learning={learning} /></article>
  </div>;
}

function Review({ lessonRef, learning, now, timeZone, onPractice }: {
  lessonRef: LearningReference; learning: ReturnType<typeof useJavaLearning>; now: Date; timeZone: string; onPractice: () => void;
}) {
  const outcomeId = useId();
  const slot = draftSlot("learning:" + lessonRef + ":review");
  const { content, exercise } = lessons[lessonRef];
  const [pending, setPending] = useState(() => readLocal<ReviewInput>(slot));
  const [outcome, setOutcome] = useState<ReviewOutcome | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [local, setLocal] = useState(true);
  const record = learning.record;
  const anchor = record?.attempts.find((attempt) => attempt.operationId === record.nextReviewAttemptId);
  const question = anchor && exercise(anchor.exerciseId, anchor.seed);
  const last = record?.reviews.at(-1);
  const reviewedToday = last && studyDayKey(new Date(last.at), timeZone) === studyDayKey(now, timeZone);
  useEffect(() => {
    if (pending && record?.reviews.some((entry) => entry.operationId === pending.operationId)) {
      writeLocal(slot); setPending(undefined); setOutcome(""); setError("");
    }
  }, [pending, record, slot]);
  async function submit() {
    const input = pending ?? (anchor && outcome && !reviewedToday ? {
      operationId: crypto.randomUUID(), attemptId: anchor.operationId, outcome,
    } : undefined);
    if (busy || !input) return;
    setLocal(writeLocal(slot, input)); setPending(input); setBusy(true); setError("");
    try { await learning.submit("review", input); window.dispatchEvent(new Event("learning-progress")); writeLocal(slot); setPending(undefined); setOutcome(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this review."); }
    finally { setBusy(false); }
  }
  return <article className="java-panel java-review">
    <p className="java-kicker">Retrieval practice</p><h2>Review {content.title}</h2>
    {record === undefined && !learning.error && <p role="status">Loading saved evidence…</p>}
    {record !== undefined && !anchor && !pending && <><p>Complete an objective exercise or a self-assessment to schedule a review.</p>
      <button className="primary-btn" type="button" onClick={onPractice}>Go to practice</button></>}
    {record?.nextReviewAt && <p>{new Date(record.nextReviewAt) <= now ? "Due since " : "Next review "} <time dateTime={record.nextReviewAt}>{displayTime(record.nextReviewAt)}</time></p>}
    {question && <div className="java-recap">
      <h3>Recall prompt</h3>
      <p>{anchor && learning.feedback?.[anchor.exerciseId+"/"+anchor.seed]?.recallPrompt}</p>
      {standardLessonByRef.has(lessonRef) ? <p>Explain the rule in your own words and give a counterexample to the common misconception.</p> : <>
        <p>Explain your answer, its cost and one case where your choice changes.</p>
        <details className="java-details"><summary>Show a hint</summary><p>Name the required operations first. Think about what determines identity and what must happen to iteration order.</p></details>
      </>}
      <details className="java-details"><summary>Check your reasoning</summary><p>{anchor && learning.feedback?.[anchor.exerciseId+"/"+anchor.seed]?.recallAnswer}</p></details>
    </div>}
    {(pending || (anchor && !reviewedToday)) && <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <label htmlFor={outcomeId}>Recall outcome</label><select id={outcomeId} value={pending?.outcome ?? outcome} disabled={busy || Boolean(pending)}
        onChange={(event) => setOutcome(isReviewOutcome(event.target.value) ? event.target.value : "")}>
        <option value="">Choose an outcome</option>
        {Object.entries(recallOutcomeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <div className="java-actions">
        <button className="primary-btn" disabled={busy || !(pending || outcome)} type="submit">
          {busy ? "Saving review…" : pending ? "Retry review save" : record?.nextReviewAt && new Date(record.nextReviewAt) > now ? "Record early review" : "Record review"}
        </button>
        {pending && !busy && <button className="ghost-btn" type="button" onClick={() => {
          writeLocal(slot); setPending(undefined); setError("");
        }}>Clear pending review</button>}
      </div>
      <p className="java-save-status" role="status">{busy ? "Awaiting server confirmation." : pending && (local ? "Review unconfirmed. This browser kept a recovery draft." : "Review unconfirmed. Keep this page open to retry.")}</p>
      {error && <p role="alert" className="java-error">{error}</p>}
    </form>}
    {last && <p className="java-evidence" role="status">Review saved · {recallOutcomeLabels[last.outcome]} · <time dateTime={last.at}>{displayTime(last.at)}</time></p>}
    {reviewedToday && <p>A review is already recorded for this study day.</p>}
    <details className="java-details"><summary>How the review date is chosen</summary>
      <p>Objective misses and self-assessed practice suggest a review in one day. A correct answer suggests three days. A new attempt can bring the date forward. A recorded recall outcome sets the next review in one, three or seven days, from could not recall to independent recall.</p>
    </details>
    {!!record?.reviews.length && <details className="java-details"><summary>Saved reviews ({record.reviews.length})</summary>
      <ul>{record.reviews.slice().reverse().map((review) => <li key={review.operationId}>{recallOutcomeLabels[review.outcome]} · {displayTime(review.at)}</li>)}</ul>
    </details>}
  </article>;
}

export function JavaLearningView({ lessonRef, onOpenLesson, onOpenInterview, refreshKey, section, setSection, notes, onCreateNote, onEditNote, short, now, timeZone }: {
  onOpenInterview: () => void;
  lessonRef: LearningReference; onOpenLesson: (ref: LearningReference) => void; refreshKey: number; section: Section; setSection: (section: Section) => void; notes: GeneralNote[];
  onCreateNote: () => void; onEditNote: (note: GeneralNote) => void; short: boolean; now: Date; timeZone: string;
}) {
  const { content, heading, description } = lessons[lessonRef];
  const learning = useJavaLearning(lessonRef, refreshKey);
  const standard = standardLessonByRef.get(lessonRef);
  const collectionsCompanions = [
    { ref: javaCollectionsRef, label: "Back to Java Collections" },
    { ref: javaEqualityRef, label: "Open equality and hash-key lab" },
    { ref: javaOrderingRef, label: "Open ordering and comparators lab" },
    { ref: javaGenericsRef, label: "Open generics lab" },
    { ref: javaViewsRef, label: "Open Collection Views and Copies lab" },
    { ref: javaIterationRef, label: "Open Iteration and Mutation lab" },
    { ref: javaStreamsRef, label: "Open Transforming Collections with Streams lab" },
    { ref: javaCollectorsRef, label: "Open Aggregating with Collectors lab" },
    { ref: javaParallelRef, label: "Open Parallel Execution and Safe Reductions lab" },
    { ref: javaCustomCollectorsRef, label: "Open Custom Collectors and Split-and-Combine Testing lab" },
    { ref: javaInternalsRef, label: "Open Collection Internals and Performance lab" },
    { ref: javaConcurrentCollectionsRef, label: "Open Concurrent Collections and Work Handoffs lab" },
  ] as const;
  const companions = standard ? [
    ...coreLessonEntries.map(({ ref, title }) => ({ ref, label: "Open " + title })),
    ...(standard.relatedRefs ?? []).map((ref) => ({ ref, label: "Open " + lessons[ref].content.title })),
  ] : collectionsCompanions;
  const hasVisual = lessonRef === coreLessonCatalog.values.ref || lessonRef === coreLessonCatalog.records.ref;
  useEffect(() => {
    if (inCourse()) return;
    if ((section === "Visual" || section === "Review") && !location.hash.endsWith("/reference")) {
      const hash = lessonRoute(lessonRef, section);
      remember(hash, content.title + " · " + section);
      history.replaceState(history.state, "", hash);
    }
    if (section === "Notes" && !location.hash.endsWith("/reference")) history.replaceState(history.state, "", lessonRoute(lessonRef, section));
  }, [section, lessonRef, content.title]);
  const available: Section[] = hasVisual ? ["Learn", "Visual", "Practice", "Notes", "Review"] : sections;
  const activePanel = useRef<HTMLDivElement>(null);
  const focusOnChange = useRef(false);
  function open(next: Section) {
    if (inCourse()) {
      location.hash = withDetour(courseLesson(lessonRoute(lessonRef, next, next === "Practice" ? "compare-identity/0" : undefined)));
      return;
    }
    if (next !== section) { focusOnChange.current = true; setSection(next); } }
  useEffect(() => { if (focusOnChange.current) activePanel.current?.focus(); }, [section]);
  const detour=location.hash.endsWith("/reference");
  return <section className="java-learning" aria-label={content.title + (lessonRef === javaCollectionsRef ? " learning path" : " learning lab")}>
    {!inCourse() && detour && <details className="java-details">
      <summary>{content.title} · Lesson sections</summary>
      {available.map(item=><a key={item} className="secondary-btn" href={lessonRoute(lessonRef,item,item==="Learn"?"0":item==="Practice"?lessons[lessonRef].exerciseIds[0]+"/0":undefined)+"/reference"}
        onClick={e=>{e.preventDefault(); const state=history.state; location.hash=e.currentTarget.hash;history.replaceState(state,"");}}>{item}</a>)}
    </details>}
    {!inCourse() && !detour && <header className="java-learning-head">
      <div><p className="java-kicker">Java 21 · {standard ? "Core Java" : lessonRef === javaCollectionsRef ? "Learning path" : "Collections lab"}</p><h2>{heading}</h2>
        <p>{description}</p>
        <div className="java-companion-links">{companions.filter(({ ref }) => ref !== lessonRef).map(({ ref, label }) =>
          <button key={ref} type="button" className="secondary-btn" onClick={() => onOpenLesson(ref)}>{label}</button>)}</div>
        <button type="button" className="secondary-btn" onClick={onOpenInterview}>Open {standard ? "Core Java" : "Collections"} interview lab</button>
      </div>
      <nav className="java-nav" aria-label="Java lesson sections">{available.map((item) =>
        <button type="button" key={item} aria-current={item === section ? "page" : undefined} onClick={() => open(item)}>{item}</button>)}</nav>
    </header>}
    {learning.error && <div className="banner error" role="alert">{learning.error} <button onClick={() => void learning.reload()}>Retry loading evidence</button></div>}
    {!inCourse() && lessonRef === javaEqualityRef && <p><a href="#theory/java/java:equality">HashMap study steps</a> · <a href="#theory/java/java:equality/transfer">Independent check</a></p>}
    <div ref={activePanel} tabIndex={-1} role="region" aria-label={section + " " + content.title} className="java-active-section">
      {section === "Learn" && <Learn lessonRef={lessonRef} onPractice={() => open("Practice")} onVisual={hasVisual ? () => open("Visual") : undefined} />}
      {section === "Visual" && hasVisual && <Suspense fallback={<p role="status">Opening the visual lesson…</p>}>
        <JavaMicroLesson lessonRef={lessonRef} onPractice={() => open("Practice")} onInterview={onOpenInterview} />
      </Suspense>}
      {section === "Practice" && <Practice lessonRef={lessonRef} learning={learning} short={short} />}
      {section === "Review" && <Review lessonRef={lessonRef} learning={learning} now={now} timeZone={timeZone} onPractice={() => open("Practice")} />}
      {section === "Notes" && <article className="java-panel java-review">
        <h2>{content.title} notes</h2>
        <p>Record a trade-off, an interview follow-up, or a bug you want to remember. These notes also appear in Study notes.</p>
        <button className="primary-btn" type="button" onClick={onCreateNote}>New lesson note</button>
        {notes.length ? <ul className="java-history">{notes.map((note) => <li key={note._id}>
          <button type="button" className="secondary-btn" onClick={() => onEditNote(note)}>{note.title}</button>
        </li>)}</ul> : <p>No lesson notes yet.</p>}
      </article>}
    </div>
  </section>;
}
