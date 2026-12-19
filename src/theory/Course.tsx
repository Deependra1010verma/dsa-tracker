import { useEffect, useRef, useState, type ReactNode } from "react";
import { journey } from "../api/learning/catalog";
import { applicationLabels, deviceState, hashMap, type Step, type Subject, type Topic } from "../api/learning/journey";
import type { TopicProgress } from "../api/learning/progress";
import { useDialog } from "../hooks/useDialog";
import { localKey, readLocal, writeLocal } from "../utils/drafts";
import { courseTopic, lessonPosition, remember } from "./continuation";
import { readConceptVisits, useConceptVisit } from "./conceptVisits";
import { useProgress, type Summary } from "./TopicGuide";
import { currentStep, outcomes, recommendation, resolveTopic, resumeTarget, sectionFor,
  standing, startTopic, statusLabel, stepLink, subjectLink } from "./courseModel";
import "./course.css";

const { subjects, topics } = journey;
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

function Library({rows}: {rows?:Rows}) {
  const cursor = resumeTarget();
  const active = cursor && resolveTopic(cursor.hash);
  const next = subjects.map(s => standing(s,rows ?? {})).find(r => r.next)?.next;
  const due = [...topics.values()].find(t => rows?.[t.id]?.revisionDue);
  const t = active ?? due ?? topics.get(next ?? subjects[0].entry)!;
  const row = rows?.[t.id];
  const step = active && currentStep(active, cursor!.hash);
  const action = recommendation(t,row);
  const [query,setQuery] = useState("");
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = [...topics.values()].filter(t => {
    const s = subjectOf(t.subject)!;
    const text = [t.title,t.id,s.title,moduleOf(s,t).title,t.id === hashMap ? "hash keys" : ""].join(" ").toLowerCase();
    return words.every(w => text.includes(w));
  });
  const native = cursor && !active;
  const subject = subjectOf(t.subject)!;
  const showNext = cursor && !native && (row?.complete || row?.revisionDue || row?.practiced) && action.href !== cursor.hash;
  return <div className="course-library">
    <section className="course-lead" aria-label="Recommended learning">
      <div>
        <p className="course-eyebrow">{native ? "Written lesson" : subject.title + " / " + moduleName(moduleOf(subject,t).title)}</p>
        <h1 tabIndex={-1}>{native ? cursor.title : t.title}</h1>
        <p>{cursor ? (native ? "Return to your saved position" : (step?.title ?? "Review the topic")) + " on this device."
          : row?.revisionDue || row?.practiced ? action.why + " · " + action.label : t.id === subjects[0].entry ?
          "Start here to see how Java stores values and what changes when you copy a reference." : "Pick up the first unfinished topic in your syllabus."}</p>
        <div className="course-start">
          <a className="course-primary" href={cursor?.hash ?? action.href}>{cursor ? "Continue learning" : row?.revisionDue ? "Start revision" : "Start learning"} <span aria-hidden="true">→</span></a>
          <span>About {step?.exercise || step?.kind === "assessment" ? 10 : 5} min</span>
        </div>
        {showNext && <p className="course-suggestion">{action.why} · <a href={action.href}>{action.label}</a></p>}
      </div>
      <Book />
    </section>
    <div className="course-library-tools">
      <h2>Subjects</h2>
      <input type="search" aria-label="Find a topic" placeholder="Find a topic" value={query} onChange={e=>setQuery(e.target.value)}/>
    </div>
    {words.length ? <>
      <p role="status">{results.length ? results.length + " matching topics" : "No matching topic. Try a subject name or a shorter search."}</p>
      <ul className="course-list">{results.map(item => <li key={item.id}>
        <a href={startTopic(item.id)}>{item.title}<small>{subjectOf(item.subject)?.title}</small></a>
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
    <ol>{prereqs.map(id => <li key={id}><a href={startTopic(id)+"/reference"}>{topics.get(id)!.title}</a>{rows?.[id]?.complete && " · Complete"}</li>)}</ol>
  </details>;
}

function Syllabus({subject, rows, current, module, compact=false, close}: {
  subject:Subject; rows?:Rows; current:Topic; module?:string; compact?:boolean; close?:()=>void;
}) {
  const opened = new Set(readConceptVisits()?.opened);
  const cursor = resumeTarget();
  const [preview, setPreview] = useState(false);
  const reference = preview || location.hash.endsWith("/reference");
  return <div className={"course-syllabus" + (compact ? " compact" : "")}>
    {cursor && !location.hash.endsWith("/reference") && <label className="course-preview-toggle">
      <input type="checkbox" checked={preview} onChange={e=>setPreview(e.target.checked)}/> Preview without changing my place
    </label>}
    {subject.modules.map((m,i) => <details key={m.id} open={m.id === (module ?? current.module)}>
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

function SubjectPage({subject, rows, module}: {subject:Subject; rows?:Rows; module?:string}) {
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
      <p><span className="course-eyebrow">{resume ? "On this device" : action.why}</span>
        <strong>{resume ? current.title : action.label}</strong></p>
      <a className="course-primary" href={resume ? cursor!.hash : action.href}>{resume ? "Continue learning" : progress.complete ? "Continue" : "Start here"} →</a>
    </section>
    {current.prereqs.length>0 && <Prerequisites topic={current} rows={rows}/>}
    {current.next && !progress.complete && <p className="course-note">Next topic · <a href={startTopic(current.next)}>{topics.get(current.next)?.title}</a></p>}
    <h2>Syllabus</h2>
    <p className="course-note">Complete each topic’s required practice and pass an independent check. Revision tracks retention separately.</p>
    <Syllabus subject={subject} rows={rows} current={current} module={module}/>
    {next && <p>Next subject · <a href={subjectLink(next.id)}>{next.title}</a></p>}
    {subject.id === "java" && <p>Written lessons · <a href="#learn/java">Core Java</a> · <a href="#learn/collections">Collections lab</a></p>}
  </div>;
}

function StepList({topic,row,current,reference}: {topic:Topic; row?:TopicProgress; current?:Step; reference?:boolean}) {
  return <ol className="course-steps">{topic.steps.map(s => {
    const locked = s.id === "delayed" && (!row || row.delayed === "pending" && row.reviewStep !== "delayed");
    return <li key={s.id}>
      {locked ? <span>Follow-up opens seven days after the first check</span> :
        <a href={stepLink(topic,s,reference)} aria-current={current?.id === s.id ? "step" : undefined}>{s.title}</a>}
      <small>{s.criterion === "optional" ? "Optional" : row && !row.remaining.includes(s.id) ? "Done" : "Required"}
        {s.id === "apply" && topic.application && " · " + applicationLabels[topic.application.relationship]}</small>
    </li>;
  })}</ol>;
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
  const practice = required.find(s=>row?.remaining.includes(s.id)) ?? required[0];
  const revision = first(row?.reviewStep ?? "quick")!;
  const visual = first("watch") ?? first("trace")!;
  const primary = section === "Learn" && step?.id === "concept" ? visual : undefined;
  const next = topic.next && topics.get(topic.next);
  const after = row && recommendation(topic,row);
  const remaining = row?.remaining.length;
  const native = lessonPosition(hash);
  const view = step?.id;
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
      {ref && cursor && <p className="course-return">Optional reference · <a href={cursor.hash}>Return to {cursor.title}</a> · <a href={hash.replace(/\/reference$/,"")}>Study this topic</a></p>}
      {!ref && section === "Notes" && cursor && resolveTopic(cursor.hash) === topic &&
        <p className="course-return"><a href={cursor.hash}>Return to {currentStep(topic,cursor.hash)?.title ?? topic.title}</a></p>}
      <p className="course-eyebrow">Topic {group.topics.indexOf(topic)+1} of {group.topics.length} · {topic.level}</p>
      <h1 tabIndex={-1}>{topic.title}</h1>
      <div className="course-info">
        <span>{row ? (row.practiced ? statusLabel(row) : device) + " · " + (row.complete ? "Required work complete" : remaining + " required " + (remaining === 1 ? "step" : "steps") + " left") : device + " on this device"}</span>
        {row?.revisionDue && <a href={href(revision)}>Revision due</a>}
        <Prerequisites topic={topic} rows={rows}/>
      </div>
      <nav className="course-sections" aria-label="Topic sections">
        {([["Learn",topic.steps[0]],["Practice",practice],["Revision",revision]] as const).map(([title,s]) =>
          <a key={title} aria-current={section===title ? "page" : undefined} href={href(s)}>{title}</a>)}
        {topic.id === hashMap && <a aria-current={section==="Notes" ? "page" : undefined}
          href={courseTopic(topic.id)+"/Notes"+(ref ? "/reference" : "")}>Notes</a>}
      </nav>
      <nav className="course-activities" aria-label="Current section">
        {section === "Learn" ? <>
          {link("concept","Explanation")}{link("watch","Watch")}{link("explore","Experiment")}{link("trace","Trace")}
          {link("identity","Example")}
        </> : section === "Practice" ? <>
          {topic.id === hashMap && link("compare-identity","Exercises")}{link("interview","Interview")}
          {link("check","Independent check")}{link("apply",topic.application?.relationship === "transfer" ? "Transfer lab" : "Apply")}
        </> : section === "Revision" ? <>
          {link("quick","Quick revision")}{link("review","Review attempts")}
          {row && (row.reviewStep === "delayed" || row.delayed !== "pending") && link("delayed","Follow-up")}
        </> : null}
      </nav>
      {view === "concept" && topic.id === hashMap && <p className="course-lede">Two requests can refer to the same invoice. How does a map find the right entry when distinct keys share a hash?</p>}
      <div className="course-content">{children}</div>
      {view === "explore" && <a className="course-next-step" href={href(practice)}>Continue to practice →</a>}
      {view === "quick" && row?.complete && next && !ref && <a className="course-primary" href={go(next.id)}>Continue to {next.title} →</a>}
      {primary && <a className="course-primary" href={href(primary)}>{primary.id === "watch" ? "Watch the example" : "Trace a prediction"} →</a>}
      {view === "interview" && <p>{link("question","Write an interview answer")}{topic.id === hashMap && <> · {link("bank","Timed Collections interview")}</>}</p>}
      {native?.section === "Practice" && row && step && !row.remaining.includes(step.id) && after &&
        <p className="course-suggestion">{after.why} · <a href={ref ? href(practice) : after.href}>{after.label}</a></p>}
      {view === "check" && row && row.initial !== "pending" && <p className="course-suggestion">
        {row.complete ? "Required work complete." : row.initial === "assisted" ? "Help counts as practice. Try the changed case when it opens." : "Review the feedback before moving on."}
        {" "}<a href={href(revision)}>Go to revision</a></p>}
      <details className="course-plan"><summary>All steps and related practice</summary>
        <StepList topic={topic} row={row} current={step} reference={ref}/>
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
  const [,kind,id,module] = hash.split("/");
  const topic = kind === "topic" ? topics.get(id) : undefined;
  const subject = subjectOf(topic?.subject ?? id);
  const state = useProgress(subject?.id ?? "all", true,refresh);
  const rows = state && state !== "unavailable" ? state.summaries : undefined;
  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    window.scrollTo(0,0);
    root.current?.querySelector("h1")?.focus({preventScroll:true});
    if (topic) remember(hash,topic.title);
  },[hash,topic]);
  return <div className="course" ref={root}>
    {state === "unavailable" && <p role="status">Progress unavailable. You can still study. Use Refresh data to retry.</p>}
    {topic ? <TopicPage key={topic.id} hash={hash} topic={topic} rows={rows}>
      <div key={hash}>{children}</div>
    </TopicPage> : subject && kind === "subject" ?
      <SubjectPage key={hash} subject={subject} rows={rows} module={module ? id+"/"+module : undefined}/> :
      <Library rows={rows}/>}
  </div>;
}
