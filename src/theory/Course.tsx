import { splitView, allowPreload } from "../utils/splitView";
import { foundationCheckpoints, foundationPractice, foundationSteps, type FoundationTopic } from "../api/learning/javaFoundations";
import {advancedJavaCheckpoints, advancedJavaPilots} from "../api/learning/advancedJavaPractice";
import {Coding} from "../components/code/Launch";
import {PlanLink} from "../components/PlanLink";
import {RecoveryBar,trailFor} from "./Recovery";
import {courseOrder} from "../api/learning/courseOrder";
import { keyTask, labPath } from "../api/learning/keyLab";
import { followSideActivity } from "./PositionNotice";
import { usePositionChanges } from "./positionSync";
import {  Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { journey } from "../api/learning/catalog";
import { applicationLabels, deviceState, hashMap, type Step, type Subject, type Topic } from "../api/learning/journey";
import type { TopicProgress } from "../api/learning/progress";
import { useDialog } from "../hooks/useDialog";
import { localKey, readLocal, writeLocal } from "../utils/drafts";
import { previewResult, courseTopic, lessonPosition, remember } from "./continuation";
import { readConceptVisits, useConceptVisit } from "./conceptVisits";
import { useProgress, type Summary } from "./TopicGuide";
import { currentStep, outcomes, recommendation, resolveTopic, resumeTarget, sectionFor,
  standing, startTopic, statusLabel, stepLink, subjectLink } from "./courseModel";
import "./course.css";

const { subjects, topics } = journey;
const AdvancedLesson=splitView(()=>import("./java/AdvancedLesson"));
const FoundationLesson=splitView(()=>import("./java/FoundationLesson"));
const BrowserLab=splitView(()=>import("./frontend/Simulation"));
const FrontendLibrary=splitView(()=>import("./frontend/Guide").then(m=>({default:m.Library})));
const DeliveryLibrary=splitView(()=>import("./devops/Guide").then(m=>({default:m.Library})));
const HldLibrary=splitView(()=>import("./architecture/Library"));
const DesignLibrary=splitView(()=>import("./design/DesignPractice").then(m=>({default:m.DesignLibrary})));
const Walkthrough=splitView(()=>import("./design/Walkthrough"));
const Simulation=splitView(()=>import("./systems/Simulation"));
const IncidentTrace=splitView(()=>import("./spring/Incident"));
const RequestTrace=splitView(()=>import("./spring/RequestTrace"));
const SqlLab=splitView(()=>import("./database/SqlLab"));
const KeyLab=splitView(()=>import("./java/KeyLab"));
const HashGuide=splitView(()=>import("./java/HashGuide"));
// Warm the public renderer, never the exercise, answer, or learner record.
function prepareLesson(event: React.SyntheticEvent) {
  const href = event.target instanceof Element ? event.target.closest("a")?.getAttribute("href") : null;
  if (!href?.startsWith("#learn/topic/") || !allowPreload()) return;
  const [, , id, view] = href.split("/");
  const topic = topics.get(id);
  if (!topic) return;
  const renderer = view === "simulate" ? (topic.subject === "frontend" ? BrowserLab : Simulation)
    : view === "request" ? RequestTrace : view === "incident" ? IncidentTrace
    : view === "design" ? Walkthrough
    : view && /^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(view) ? SqlLab
    : view?.startsWith("lab-") && keyTask(view.slice(4)) ? KeyLab
    : topic.id === hashMap && (!view || view === "concept") ? HashGuide
    : foundationSteps[id as FoundationTopic] && (!view || view === "concept" || view.startsWith("begin-"))
      ? FoundationLesson : undefined;
  void renderer?.preload().catch(() => {});
}
const number = (n:number) => String(n).padStart(2,"0");
const subjectOf = (id?:string) => subjects.find(s => s.id === id);
type Rows = Summary["summaries"];
const moduleOf = (s:Subject, t:Topic) => s.modules.find(m => m.id === t.module)!;
const moduleName = (title:string) => title === "Collections and functional data flow" ? "Collections" : title;

function CourseTools() {
  return <details className="course-tools">
    <summary>Study tools</summary>
    <nav aria-label="Study tools">
      <a href="#theory">Theory Studio</a><a href="#theory/curriculum">Curriculum</a>
      <a href="#knowledge">Knowledge map</a><a href="#learn/java">Core Java</a>
      <a href="#learn/collections">Java Collections</a>
    </nav>
  </details>;
}

function ProgressText({subject, rows}: {subject:Subject; rows?:Rows}) {
  const {count,done,due} = standing(subject, rows ?? {});
  return <span className="course-count">{rows ? <>
    <span>{done} of {count} complete{due.length > 0 && " · " + due.length + " due"}</span>
    <progress value={done} max={count} aria-label={subject.title + " topics complete"} />
  </> : count + " topics"}</span>;
}

function Book() {
  return <svg className="course-book" aria-hidden="true" viewBox="0 0 300 175" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    <ellipse cx="146" cy="105" rx="131" ry="53" strokeDasharray="3 6" opacity=".36" />
    <path fill="currentColor" d="m36 99 88 46 14-2 103-53-90-37z"/>
    <path fill="var(--panel)" d="m38 87 89 38v14L38 96zm89 38 102-50 8 13-110 51z"/>
    <path fill="var(--tint)" d="M32 82q59 0 95 46L222 70q-51-48-98-26z"/>
    <path fill="var(--panel)" d="m45 74 82-44q42-1 69 48l-69 50Q92 84 45 74Z"/>
    <path fill="var(--panel)" d="M127 128q24-59 103-74l7 29q-65 10-110 45Z"/>
    <path d="M127 128q32-48 105-65m-105 65q48-45 107-56M60 77l67-36m-56 40 64-34M83 87l61-33m-49 39 58-33m-47 41 29-17" opacity=".58"/>
    <path fill="currentColor" d="m170 105 15-7 1 33-8-4-7 12z"/>
    <path d="M221 13v24m-12-12h24m22 17v14m-7-7h14M41 38v13m-6-7h13"/>
  </svg>;
}

function Library({rows,focus,diagnostic}: {rows?:Rows;focus?:string;diagnostic?:boolean}) {
  const cursor = resumeTarget();
  const active = cursor && resolveTopic(cursor.hash);
  const done=new Set(Object.keys(rows??{}).filter(id=>rows?.[id]?.conceptual || rows?.[id]?.complete));
  const next=courseOrder(focus??"backend",done).find(t=>!done.has(t.id)&&t.prereqs.every(p=>done.has(p)))?.id;
  const due = [...topics.values()].find(t => rows?.[t.id]?.revisionDue);
  const t = active ?? due ?? topics.get(next ?? subjects[0].entry)!;
  const row = rows?.[t.id];
  const step = active && currentStep(active, cursor!.hash);
  const action = diagnostic&&!cursor&&(!row||row.initial==="pending")?{href:stepLink(t,t.steps.find(s=>s.id==="check")!),why:"Diagnostic placement",label:"Independent check"}:recommendation(t,row);
  const [query,setQuery] = useState<string>(()=>history.state?.learnQuery ?? "");
  useEffect(()=>{
    if (location.hash==="#learn") history.replaceState({...history.state,learnQuery:query},"");
  },[query]);
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = !query.trim() ? [] : [...topics.values()].filter(t => {
    const s = subjectOf(t.subject)!;
    const text = [t.title,t.id,s.title,...t.steps.filter(step=>/^(begin|foundation|sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(step.id) || step.id==="concept").map(step=>step.title),moduleOf(s,t).title,t.id === hashMap ? "hash keys" : ""].join(" ").toLowerCase();
    return words.every(w => text.includes(w));
  });
  const native = cursor && !active;
  const subject = subjectOf(t.subject)!;
  const showNext = cursor && !native && (row?.complete || row?.revisionDue || row?.practiced) && action.href !== cursor.hash;
  return <div className="course-library">
    <section className="course-lead" aria-label="Recommended learning">
      <div>
        <p className="course-eyebrow">{native ? cursor.hash.startsWith("#learn/interview/") ? "Interview practice" : "Written lesson" : subject.title + " / " + moduleName(moduleOf(subject,t).title)}</p>
        <h1 tabIndex={-1}>{native ? cursor.title : t.title}</h1>
        <p>{cursor ? (native ? "Return to your saved position" : (step?.title ?? "Review the topic")) + "."
          : diagnostic || row?.revisionDue || row?.practiced ? action.why + " · " + action.label : t.id === subjects[0].entry ?
          "Start by running a Java program. Then work through input, loops, methods, arrays, text and objects." : "Pick up the first unfinished topic in your syllabus."}</p>
        <div className="course-start">
          <a className="course-primary" href={cursor?.hash ?? action.href}>{cursor ? "Continue learning" : row?.revisionDue ? "Start revision" : "Start learning"} <span aria-hidden="true">→</span></a>
          <span>About {step?.exercise || step?.kind === "assessment" ? 10 : 5} min</span>
        </div>
        {showNext && <p className="course-suggestion">{action.why} · <a href={action.href}>{action.label}</a></p>}
      </div>
      <Book />
    </section>
    <PlanLink/><div className="course-library-tools">
      <h2>Subjects</h2>
      <input type="search" aria-label="Find a topic" placeholder="Find a topic" value={query} onChange={e=>setQuery(e.target.value)}/>
    </div>
    {words.length ? <>
      <p role="status">{results.length ? results.length + " matching topics" : "No matching topic. Try a subject name or a shorter search."}</p>
      <ul className="course-list">{results.map(item => <li key={item.id}>
        <a href={previewResult(startTopic(item.id))}>{item.title}<small>{subjectOf(item.subject)?.title}</small></a>
      </li>)}</ul>
    </> : <ol className="course-list course-subjects">
      {subjects.map((s,i) => {
        const prep = topics.get(s.entry)!.prereqs.filter(id=>!rows?.[id]?.complete);
        return <li key={s.id}>
          <a href={subjectLink(s.id)}>
            <span className="course-number">{number(i+1)}</span>
            <span><strong>{s.title}</strong><small>{outcomes[s.id]}</small>
              {prep.length > 0 && <small>Review first · {prep.map(id=>topics.get(id)!.title).join(", ")}</small>}
            </span>
            <ProgressText subject={s} rows={rows} /><span className="course-arrow" aria-hidden="true">›</span>
          </a>
        </li>;
      })}
    </ol>}
    <details className="course-tools"><summary>Complete roadmap</summary>
      {subjects.map(s => <details key={s.id}><summary>{s.title}</summary>
        {s.modules.map(m => <section key={m.id}><h3>{m.title}</h3><ol>
          {m.topics.map(t => <li key={t.id}><a href={startTopic(t.id)}>{t.title}</a></li>)}
        </ol></section>)}
      </details>)}
    </details>
    <CourseTools />
  </div>;
}

function Prerequisites({topic,rows}: {topic:Topic; rows?:Rows}) {
  const prereqs = journey.path(topic.prereqs);
  if (!prereqs.length) return <p className="course-note">Start here. No earlier topics required.</p>;
  return <details className="course-prep">
    <summary>Prerequisites · {prereqs.length}{rows && prereqs.every(id => rows[id]?.complete) && " complete"}</summary>
    <p>Review any unfamiliar topics. Your main position stays saved.</p>
    <ol>{prereqs.map(id => <li key={id}><a href={startTopic(id)+"/reference"}>{topics.get(id)!.title}</a>{rows?.[id]?.complete ? " · Complete" : rows?.[id]?.conceptual ? " · Concept matched" : ""}</li>)}</ol>
  </details>;
}

function Syllabus({subject, rows, current, module, compact=false, close}: {
  subject:Subject; rows?:Rows; current:Topic; module?:string; compact?:boolean; close?:()=>void;
}) {
  const opened = new Set(readConceptVisits()?.opened);
  const cursor = resumeTarget();
  const [preview, setPreview] = useState(false);
  const [expanded] = useState<Record<string,boolean>>(()=>compact ? {} : history.state?.learnModules ?? {});
  const reference = preview || location.hash.endsWith("/reference");
  return <div className={"course-syllabus" + (compact ? " compact" : "")}>
    {cursor && !location.hash.endsWith("/reference") && <label className="course-preview-toggle">
      <input type="checkbox" checked={preview} onChange={e=>setPreview(e.target.checked)}/> Preview without changing my place
    </label>}
    {subject.modules.map((m,i) => <details key={m.id} open={expanded[m.id] ?? m.id === (module ?? current.module)}
      onToggle={e=>{
        if (compact || !location.hash.startsWith(subjectLink(subject.id))) return;
        history.replaceState({...history.state,learnModules:{...history.state?.learnModules,[m.id]:e.currentTarget.open}},"");
      }}>
      <summary><span className="course-number">{number(i+1)}</span><span>{moduleName(m.title)}</span>
        {!compact && <small>{rows ? m.topics.filter(t=>rows[t.id]?.complete).length + " / " + m.topics.length : m.topics.length + " topics"}</small>}
      </summary>
      <ol>{m.topics.map((t,index) => {
        const status = rows?.[t.id];
        const active = current.id === t.id;
        const href = reference ? startTopic(t.id) + "/reference" : resolveTopic(cursor?.hash ?? "") === t ? cursor!.hash : startTopic(t.id);
        return <li key={t.id} className={active ? "here" : undefined}>
          <a href={href} aria-current={active ? "location" : undefined} onClick={close}>
            <span className="course-ordinal" aria-hidden="true">{status?.complete ? "✓" : number(index+1)}</span>
            <span>{t.title}{!compact && <small>{rows ? (status?.complete ? "Complete · " : "") + statusLabel(status,opened.has(t.id)) : t.level}
              {status?.revisionDue && " · Revision due"}</small>}</span>
            {compact && status?.revisionDue && <small>Due</small>}
          </a>
          {!compact && <details className="course-preview"><summary>Steps</summary>
            <StepList topic={t} row={status} reference={reference} />
          </details>}
        </li>;
      })}</ol>
    </details>)}
  </div>;
}

function DesignSyllabus() {
  const subject=subjectOf("oop")!;
  const state=useProgress(subject.id,true);
  const rows=state && state!=="unavailable"?state.summaries:undefined;
  const first=standing(subject,rows??{}).next??subject.entry;
  return <>
    <p className="course-note">{outcomes.oop} <a href={subjectLink("oop")}>Open OOP syllabus</a></p>
    <Syllabus subject={subject} rows={rows} current={topics.get(first)!}/>
  </>;
}

function SubjectPage({subject, rows, module}: {subject:Subject; rows?:Rows; module?:string}) {
  const [showDesign,expandDesign]=useState(false);
  const progress = standing(subject, rows ?? {});
  const cursor = resumeTarget();
  const active = cursor && resolveTopic(cursor.hash);
  const next = subjectOf(subject.nextSubject);
  const current = active?.subject === subject.id && !rows?.[active.id]?.complete
    ? active : progress.due[0] ?? topics.get(progress.next ?? subject.modules.at(-1)!.topics.at(-1)!.id)!;
  const action = recommendation(current,rows?.[current.id]);
  const resume = active === current && !rows?.[current.id]?.complete && !rows?.[current.id]?.revisionDue;
  return <div className="course-subject">
    <nav aria-label="Breadcrumb"><a href="#learn">Learn</a> / Subject {number(subjects.indexOf(subject)+1)}</nav>
    <div className="course-intro">
      <h1 tabIndex={-1}>{subject.title}</h1><p>{outcomes[subject.id]}</p>
      <ProgressText subject={subject} rows={rows}/>
    </div>
    <section className="course-recommend">
      <p><span className="course-eyebrow">{resume ? "Your place" : action.why}</span>
        <strong>{resume ? current.title : action.label}</strong></p>
      <a className="course-primary" href={resume ? cursor!.hash : action.href}>{resume ? "Continue learning" : progress.complete ? "Continue" : "Start here"} →</a>
    </section>
    {current.prereqs.length>0 && <Prerequisites topic={current} rows={rows}/>}
    {current.next && !progress.complete && <p className="course-note">Next topic · <a href={startTopic(current.next)}>{topics.get(current.next)?.title}</a></p>}
    {subject.id==="frontend" && <Suspense fallback={null}><FrontendLibrary/></Suspense>}
    {subject.id==="devops" && <Suspense fallback={null}><DeliveryLibrary/></Suspense>}
    {subject.id==="hld" && <Suspense fallback={null}><HldLibrary/></Suspense>}
    {subject.id==="lld" && <Suspense fallback={null}><DesignLibrary/></Suspense>}
    <h2>Syllabus</h2>
    <p className="course-note">Complete the required practice and match two independent checks. A delayed match shows what you retained. Coding results are tracked separately.</p>
    <Syllabus subject={subject} rows={rows} current={current} module={module}/>
    {subject.id==="java" ? <details className="course-plan" onToggle={e=>expandDesign(e.currentTarget.open)}>
      <summary>Continue with object-oriented design · 15 topics</summary>
      {showDesign && <DesignSyllabus/>}
    </details> : next && <p>Next subject · <a href={subjectLink(next.id)}>{next.title}</a></p>}
  </div>;
}

function StepList({topic,row,current,reference}: {topic:Topic; row?:TopicProgress; current?:Step; reference?:boolean}) {
  return <ol className="course-steps">{topic.steps.filter(s=>(!s.id.startsWith("lab-") || ["lab-build","lab-solo"].includes(s.id)) && (!/^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(s.id) || s.id.endsWith("-write") || current===s)).map(s => {
    if(s.id==="reassessment" && row?.nextCheck!==s.id && (!row || row.reassessment==="pending")) return null;
    if(s.id==="retention" && row?.nextCheck!==s.id && (!row || row.retention==="pending")) return null;
    if(s.id==="repair" && !row?.freshCheck && !row?.retry) return null;
    const locked = s.id === "delayed" && (!row || row.delayed === "pending" && row.reviewStep !== "delayed");
    return <li key={s.id}>
      {locked ? <span>Follow-up opens seven days after the first check</span> :
        <a href={stepLink(topic,s,reference)} aria-current={current?.id === s.id ? "step" : undefined}>{s.title}</a>}
      <small>{s.criterion === "optional" ? "Optional" : row && !row.remaining.includes(s.id) ? "Done" : "Required"}
        {s.id === "apply" && topic.application && " · " + applicationLabels[topic.application.relationship]}</small>
    </li>;
  })}{["java","oop"].includes(topic.subject) && <li>
    <a href={"#practice?topic="+encodeURIComponent(topic.id)+"&from="+encodeURIComponent(startTopic(topic.id))}>Topic exercises and interview cases</a>
    <small>Optional</small>
  </li>}</ol>;
}

function Outline({topic, subject, rows, open, close}: {
  topic:Topic; subject:Subject; rows?:Rows; open:boolean; close:()=>void;
}) {
  const dialog = useDialog<HTMLDivElement>(open, close);
  const list = <><div className="course-outline-head"><strong>{subject.title}</strong>
    <button onClick={close} aria-label="Close syllabus">×</button></div>
    <Syllabus compact subject={subject} rows={rows} current={topic} close={open ? close : undefined}/>
    <a href={subjectLink(subject.id)}>Full syllabus</a></>;
  return open ? <>
    <div className="sidebar-backdrop" onClick={close}/>
    <div className="course-drawer" ref={dialog} aria-modal="true" role="dialog" aria-label="Course syllabus">{list}</div>
  </> : <aside className="course-outline" aria-label="Course syllabus">{list}</aside>;
}

function TopicPage({topic, hash, rows, children}: {topic:Topic; hash:string; rows?:Rows; children:ReactNode}) {
  useConceptVisit(topic.id, topic.title);
  const subject = subjectOf(topic.subject)!;
  const group = moduleOf(subject,topic);
  const [drawer,setDrawer] = useState(false);
  const [expanded,setExpanded] = useState(()=>readLocal<boolean>(localKey("course-outline")) !== false);
  function expand(value:boolean) {
    setExpanded(value);
    writeLocal(localKey("course-outline"),value);
  }
  const row = rows?.[topic.id];
  const step = currentStep(topic,hash);
  const section = step ? sectionFor(step) : "Notes";
  const ref = hash.endsWith("/reference");
  const cursor = resumeTarget();
  const first = (id:string) => topic.steps.find(s=>s.id===id);
  const href = (s:Step) => stepLink(topic,s,ref);
  const required = topic.steps.filter(s=>s.criterion !== "optional");
  const sql=topic.steps.find(s=>/^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(s.id));
  const practice = (row?.freshCheck?first("repair"):undefined) ?? (row?.initial==="pending"?sql:undefined) ?? first("lab-"+row?.repairTask) ?? required.find(s=>row?.remaining.includes(s.id)) ?? required[0];
  const revision = first(row?.reviewStep ?? "quick")!;
  const visual = first("design") ?? first("simulate") ?? first("incident") ?? first("request") ?? first("watch") ?? first("trace")!;
  const foundation = foundationSteps[topic.id as FoundationTopic];
  const chapterIndex = foundation?.findIndex(([id],i)=>step?.id===(i ? "begin-"+id : "concept")) ?? -1;
  const chapter = foundation?.[chapterIndex];
  const nextChapter = chapter && foundation?.[chapterIndex+1];
  const nextLesson = nextChapter && first("begin-"+nextChapter[0]);
  const chapterPractice = chapter ? (foundationPractice[chapter[0]] ?? []).filter(code=>first(code)) : [];
  const codeStep = step && /^(foundation|java)-/.test(step.id) ? step : undefined;
  const advancedCode = advancedJavaPilots.find(([id])=>id===codeStep?.id);
  const advancedTraining = advancedJavaPilots.filter(([,id])=>id===topic.id);
  const sectionPractice = codeStep ?? first(chapterPractice[0]) ?? practice;
  const checkpoint = codeStep && foundationCheckpoints[codeStep.id];
  const afterCode = codeStep && foundation?.findIndex(([id]) =>
    (foundationPractice[id] as readonly string[] | undefined)?.includes(codeStep.id));
  const afterCodeChapter = typeof afterCode === "number" && afterCode>=0 ? foundation?.[afterCode+1] : undefined;
  const primary = !chapter && section === "Learn" && step?.id === "concept" ? visual : undefined;
  const next = topic.next && topics.get(topic.next);
  const after = row && recommendation(topic,row);
  const remaining = row?.remaining.length;
  const native = lessonPosition(hash);
  const view = step?.id;
  const task=keyTask(view?.replace(/^lab-/,""));
  const concern=row?.concerns?.find(c=>c.group===step?.exercise);
  const device = deviceState(true,!ref && view !== "concept");
  const link = (id:string,label:string) => {
    const s = first(id);
    return s && <a href={href(s)} aria-current={view === id || id === "compare-identity" && native?.section === "Practice" || id === "identity" && native?.section === "Learn" ? "step" : undefined}>{label}</a>;
  };
  const go = (id:string) => startTopic(id)+(ref ? "/reference" : "");
  return <div className={"course-study" + (expanded ? "" : " narrow")}>
    {(expanded || drawer) && <Outline topic={topic} subject={subject} rows={rows} open={drawer}
      close={()=>drawer ? setDrawer(false) : expand(false)} />}
    <div className="course-reader">
      <div className="course-location">
        <button className="course-mobile-outline" onClick={()=>setDrawer(true)} aria-expanded={drawer}>☰ Syllabus</button>
        {!expanded && <button className="course-desktop-outline" onClick={()=>expand(true)}>☰ Syllabus</button>}
        <nav aria-label="Breadcrumb"><a href="#learn">Learn</a> / <a href={subjectLink(subject.id)}>{subject.title}</a> / <a href={subjectLink(group.id)}>{moduleName(group.title)}</a></nav>
      </div>
      {ref&&<RecoveryBar key={hash} hash={hash}/>}
      {ref && !trailFor(hash) && cursor && !history.state?.hubReturn && <p className="course-return">Optional reference · <a href={cursor.hash}>Return to {cursor.title}</a> · <a href={hash.replace(/\/reference$/,"")}>Study this topic</a></p>}
      {!ref && section === "Notes" && cursor && resolveTopic(cursor.hash) === topic &&
        <p className="course-return"><a href={cursor.hash}>Return to {currentStep(topic,cursor.hash)?.title ?? topic.title}</a></p>}
      <p className="course-eyebrow">Topic {group.topics.indexOf(topic)+1} of {group.topics.length} · {topic.level}</p>
      <h1 tabIndex={-1}>{topic.id==="db:db-interview" && view && /^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(view)?"Database design interview":chapter?.[1] ?? topic.title}</h1>
      <div className="course-info">
        <span>{row ? (row.practiced ? statusLabel(row) : device) + " · " + (row.complete ? "Concept checks complete" : row.conceptual && !remaining ? "Further evidence pending" : remaining + " required " + (remaining === 1 ? "step" : "steps") + " left") : device + " on this device"}</span>
        {row?.revisionDue && (!row.nextCheck || section!=="Revision") && <a href={href(revision)}>{row.nextCheck ? revision.title : "Revision due"}</a>}
        {row?.nextRecoveryAt && !row.nextCheck && <small>Fresh check opens {new Date(row.nextRecoveryAt).toLocaleDateString()}</small>}
        <Prerequisites topic={topic} rows={rows}/>
      </div>
      {row?.independentImplementation && <p className="course-note">Independent implementation verified for {row.implementationEvidence.length} linked {row.implementationEvidence.length===1?"exercise":"exercises"}.</p>}
      <nav className="course-sections" aria-label="Topic sections">
        {([["Learn",topic.steps[0]],["Practice",sectionPractice],["Revision",revision]] as const).map(([title,s]) =>
          <a key={title} aria-current={section===title ? "page" : undefined} href={href(s)}>{title}</a>)}
        {topic.id === hashMap && <a aria-current={section==="Notes" ? "page" : undefined}
          href={courseTopic(topic.id)+"/Notes"+(ref ? "/reference" : "")}>Notes</a>}
      </nav>
      <nav className="course-activities" aria-label="Current section">
        {section === "Learn" ? <>
          {!foundation && link("concept","Explanation")}{foundation?.map(([id,title],i)=><span key={id}>{link(i ? "begin-"+id : "concept",title)}</span>)}{link("request","Request path")}{link("design","Java calls")}{link("simulate","Simulate")}{link("incident","Incident")}{link("watch","Watch")}{link("explore","Experiment")}{!foundation && link("trace","Trace")}
          {link("identity","Example")}
        </> : section === "Practice" ? <>
          {sql && link(view && /^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(view)?view:sql.id,sql.id.startsWith("ui-")?"Machine coding":sql.id.startsWith("ops-")?"Delivery lab":sql.id.startsWith("arch-")?"Architecture":sql.id.startsWith("pattern-")?"Pattern practice":sql.id.startsWith("systems-")?"Systems practice":topic.subject==="spring"?"Spring practice":topic.subject==="hibernate"?"ORM practice":"SQL practice")}
          {advancedTraining.map(([id,,,label])=><span key={id}>{link(id,label)}</span>)}
          {topic.id === hashMap && <>{link("compare-identity","Exercises")}
            <a aria-current={task?"step":undefined} href={href(first("lab-build")!)}>Key lab</a></>}{link("interview","Interview")}
          {link("check","Independent check")}{(row?.freshCheck||row?.retry) && link("repair","Fresh case")}{link("apply",topic.application?.relationship === "transfer" ? "Transfer lab" : "Apply")}
        </> : section === "Revision" ? <>
          {link("quick","Quick revision")}{link("review","Review attempts")}
          {row?.historyComplete && !row.complete && <p>Earlier checkpoint completion recorded. Current evidence is still limited.</p>}
          {row && (row.nextCheck==="reassessment" || row.reassessment!=="pending") && link("reassessment","Fresh reassessment")}
          {row && (row.nextCheck==="retention" || row.retention!=="pending") && link("retention","Reassessment follow-up")}
          {row && (row.reviewStep === "delayed" || row.delayed !== "pending") && link("delayed","Follow-up")}
        </> : null}
      </nav>
      {view==="concept" && ["java:receiptbatch","db:db-interview","hibernate:orm-interview","spring:spring-interview"].includes(topic.id) &&
        <p><a href="#career/projects/receipts">Receipt service · Project roadmap →</a> · <a href="#career/projects/fde">Customer engagements</a></p>}
      {view==="trace" && topic.id==="java:scope" && <p className="course-note">This trace uses fields and method parameters. <a href={startTopic("oop:classes")+"/reference"}>Review objects first</a>.</p>}
      {view === "concept" && topic.id === hashMap && <p className="course-lede">Two requests can refer to the same invoice. How does a map find the right entry when distinct keys share a hash?</p>}
      {section==="Practice"&&!codeStep&&(!foundation || view==="interview")&&!view?.startsWith("orm-")&&!view?.startsWith("spring-")&&<Coding topic={topic.id} only={view?.startsWith("pattern-")?view.slice(8).replace(/-(write|debug)$/,""):undefined}/>}<div className="course-content">{chapter ? <Suspense fallback={<p>Opening lesson…</p>}><FoundationLesson key={chapter[0]} id={chapter[0]} title={chapter[1]}/></Suspense> :
        codeStep ? <section><h2>{codeStep.title}</h2><p>Run the example, then submit for boundary checks. Your work is saved in the Java workspace.</p><Coding key={codeStep.id} only={codeStep.id}/>
          {advancedCode && <details className="foundation-disclosure"><summary>Change the requirement after your submission</summary>
            <p>{advancedJavaCheckpoints[advancedCode[0]]}</p>
          </details>}
          {checkpoint && <details className="foundation-disclosure"><summary>After your first submission · changed requirement</summary>
            <p>{checkpoint.change}</p><p>{checkpoint.test}</p>
            <p>Use custom runs or a separate copy to check the changed behavior. Submit still grades the original brief.</p>
          </details>}</section> : view==="design"?<Suspense fallback={<p>Opening design…</p>}><Walkthrough topic={topic.id} key={topic.id}/></Suspense>:view==="simulate"?<Suspense fallback={<p>Opening simulation…</p>}>{topic.subject==="frontend"?<BrowserLab topic={topic.id} key={topic.id}/>:<Simulation topic={topic.id} key={topic.id}/>}</Suspense>:view==="incident"?<Suspense fallback={<p>Opening incident…</p>}><IncidentTrace topic={topic.id} key={topic.id}/></Suspense>:view==="request"?<Suspense fallback={<p>Opening request path…</p>}><RequestTrace key={topic.id}/></Suspense>:view && /^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(view) ? <Suspense fallback={<p role="status">Opening practice…</p>}><SqlLab key={view} topic={topic.id} step={view} reference={ref}/></Suspense> : task ?
        <Suspense fallback={<p role="status">Opening key lab…</p>}><KeyLab key={task[0]} id={task[0]}/></Suspense> : children}</div>
      {view==="concept" && ["java","oop"].includes(topic.subject) &&
        (!foundation || ["oop:constructors","oop:encapsulation"].includes(topic.id)) &&
        <Suspense fallback={null}><AdvancedLesson topic={topic.id}/></Suspense>}
      {chapter && <>
        <a className="course-primary" href={href(first(chapterPractice[0]) ?? nextLesson ?? first("check")!)}>
          {chapterPractice.length ? "Try the coding exercise" : nextLesson ? "Continue to "+nextLesson.title : "Take the independent check"} →
        </a>
        {(chapterPractice.length>1 || chapterPractice.length && nextLesson || chapter[0]==="encapsulation" && topic.subject==="java") ? <p className="course-suggestion">
          {nextLesson && <a href={href(nextLesson)}>Next lesson · {nextLesson.title}</a>}
          {chapterPractice.slice(1).map(code=><span key={code}> · <a href={href(first(code)!)}>{first(code)!.title}</a></span>)}
          {chapter[0]==="encapsulation" && topic.subject==="java" && <> · <a href={startTopic("oop:encapsulation").replace(/overview$/,"foundation-account")+"/reference"}>Try the account checkpoint</a></>}
        </p> : null}
      </>}
      {codeStep && <a className="course-next-step" href={href(first(afterCodeChapter ? "begin-"+afterCodeChapter[0] : "check")!)}>
        {afterCodeChapter ? "Continue to "+afterCodeChapter[1] : "Continue to the concept check"} →
      </a>}
      {view==="concept" && topic.id===hashMap && <Suspense fallback={null}><HashGuide/></Suspense>}
      {view === "explore" && <a className="course-next-step" href={href(practice)}>Continue to practice →</a>}
      {view === "quick" && row?.complete && next && !ref && <a className="course-primary" href={go(next.id)}>Continue to {next.title} →</a>}
      {primary && <a className="course-primary" href={href(primary)}>{primary.id==="design"?"Inspect Java calls":primary.id==="simulate"?"Run a simulation":primary.id==="incident"?"Investigate an incident":primary.id==="request"?"Follow a receipt request":primary.id === "watch" ? "Watch the example" : "Trace a prediction"} →</a>}
      {view === "interview" && <p>{link("question","Write an interview answer")}{topic.id === hashMap && <> · {link("bank","Timed Collections interview")}</>}</p>}
      {native?.section==="Practice" && concern ? <p className="course-suggestion">
        {concern.next ? <a href={href(first("lab-"+concern.next)!)}>Try a changed case · {keyTask(concern.next)![1]} →</a> :
          "No fresh case remains for this mistake. Repeats are practice only."}
      </p> : native?.section === "Practice" && row && step && !row.remaining.includes(step.id) && after &&
        <p className="course-suggestion">{after.why} · <a href={ref ? href(practice) : after.href}>{after.label}</a></p>}
      {(view==="check" || view==="repair" && row?.retry || view==="delayed" && row?.delayed!=="pending") && row && row.initial!=="pending" && (row.freshCheck ?
        <p className="course-suggestion"><a href={href(first("repair")!)}>Try a fresh case independently →</a></p> : row.repairTask ?
        <p className="course-suggestion">Review the explanation, then try a different constraint. <a href={href(first("lab-"+row.repairTask)!)}>{keyTask(row.repairTask)![1]} →</a></p> :
        row.repairExhausted ? <p>Evidence is still insufficient. Review the trace and any listed prerequisite. Revision shows a fresh check when one is available.</p> :
        <p className="course-suggestion">
        {row.complete ? "Required work complete." : row.initial === "assisted" ? "Help counts as practice. Try the changed case when it opens." : "Review the feedback before moving on."}
        {" "}<a href={href(revision)}>Go to revision</a></p>)}
      <p className="course-suggestion"><a href={"#practice?topic="+encodeURIComponent(topic.id)+"&from="+encodeURIComponent(hash)}>All practice for this topic →</a></p>
      <details className="course-plan"><summary>All steps and related practice</summary>
        <StepList topic={topic} row={row} current={step} reference={ref}/>
        {row?.concerns?.map(c=><p key={c.group}>Review · {c.group.replaceAll("-"," ")} · {c.next ?
          <a href={labPath+c.next+(ref?"/reference":"")}>{keyTask(c.next)![1]}</a> : "No fresh case remains"}</p>)}
        {topic.related.map(id=><p key={id}><a href={startTopic(id)+"/reference"}>{topics.get(id)!.title}</a></p>)}
        {topic.id === hashMap && <p>Delivery is an advanced extension on durable messaging. It assesses outbox and streaming skills separately.</p>}
        <a href={"#knowledge/" + topic.id}>Knowledge map</a> · <a href={topic.route+"/reference"}>Open in Theory Studio</a>
      </details>
      <nav className="course-turn" aria-label="Topic navigation">
        {topic.previous && <a href={go(topic.previous)}><small>← Previous</small>{topics.get(topic.previous)?.title}</a>}
        {view === "quick" && row?.complete && next && !ref ? null : ref && cursor ? <a href={cursor.hash}>Return to lesson →</a> :
          next ? <a href={go(next.id)}><small>{row?.complete ? "Recommended next" : "Next topic"} →</small>{next.title}</a> :
            <a href={subjectLink(subject.id)}>Review syllabus →</a>}
      </nav>
    </div>
  </div>;
}

export default function Course({hash,refresh,children}: {hash:string;refresh:number;children:ReactNode}) {
  usePositionChanges();
  const [,kind,id,module] = hash.split("/");
  const topic = kind === "topic" ? topics.get(id) : undefined;
  const subject = subjectOf(topic?.subject ?? id);
  const state = useProgress(subject?.id ?? "all", true,refresh);
  const rows = state && state !== "unavailable" ? state.summaries : undefined;
  const position=lessonPosition(hash);
  const requested = topic && currentStep(topic,hash);
  const unsupported = kind==="topic" && (!topic ||
    requested?.id==="concept" && ![courseTopic(id),startTopic(id)].includes(hash.replace(/\/reference$/,"")) ||
    position?.section==="Practice" && (!requested || position.seed>0 && position.activity!=="collision-invoices"));
  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    window.scrollTo(0,topic ? 0 : history.state?.learnScroll ?? 0);
    root.current?.querySelector("h1")?.focus({preventScroll:true});
    if (topic && !unsupported) remember(hash,topic.title);
  },[hash,topic,unsupported]);
  if (unsupported) return <p role="alert">This learning step is unavailable. <a href="#learn">Return to Learn</a></p>;
  return <div className="course" ref={root} onMouseOver={prepareLesson} onPointerDown={prepareLesson} onFocus={prepareLesson} onClick={followSideActivity} onClickCapture={event=>{
    if (!topic && (event.target as Element).closest("a")) history.replaceState({...history.state,learnScroll:window.scrollY},"");
  }}>
    {state === "unavailable" && <p role="status">Progress unavailable. You can still study. Use Refresh data to retry.</p>}
    {topic ? <TopicPage key={topic.id} hash={hash} topic={topic} rows={rows}>
      <div key={hash}>{children}</div>
    </TopicPage> : subject && kind === "subject" ?
      <SubjectPage key={hash} subject={subject} rows={rows} module={module ? id+"/"+module : undefined}/> :
      <Library rows={rows} focus={state&&state!=="unavailable"?state.focus:undefined} diagnostic={state&&state!=="unavailable"?state.diagnostic:undefined}/>}
  </div>;
}
