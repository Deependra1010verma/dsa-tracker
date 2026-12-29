import {SqlLaunch} from "./postgres/Launch";
import {Coding} from "./code/Launch";
import {PlanLink} from "./PlanLink";
import {useEffect,useMemo,useRef,useState} from "react";
import {api} from "../utils/storageUtils";
import {draftSlot,localKey,readLocal,writeLocal} from "../utils/drafts";
import {DraftAlternatives} from "./DraftAlternatives";
import {journey} from "../api/learning/catalog";
import {pickQuestions,sessionLimit,type Command,type Entry,type Hub,type Item,type Mark,type Status,type Summary} from "../api/learning/hub";
import "./practice-hub.css";

type Catalog={items:Item[];extra:{id:string;title:string}[]};
type Query=Record<string,string>;
type Save=(cmd:Command)=>Promise<boolean>;
const views=[["all","All questions"],["due","Due for revision"],["weak","Mistakes and weak areas"],["stars","Bookmarked"],["history","Practice history"],["custom","Custom practice"]];
const types:Query={interview:"Interview",coding:"Coding",theory:"Theory",prediction:"Output prediction",debugging:"Debugging",assessment:"Assessment",application:"Scenario",revision:"Revision",engineering:"Engineering lab"};
const engines:Query={frontend:"Machine coding",delivery:"Delivery labs",architecture:"Architecture",pattern:"Java design",systems:"Systems practice",spring:"Spring Boot",orm:"Hibernate",sql:"PostgreSQL",foundation:"Beginner Java","java-practical":"Advanced Java",lesson:"Java exercise",career:"Interview Lab",engineering:"Engineering Lab",key:"Key lab",transfer:"Transfer",decision:"Decision round",external:"Timed rehearsals",visual:"Visual recall",episode:"Interactive episode",interview:"Timed bank"};
const subjects=journey.subjects;
const modules=subjects.flatMap(s=>s.modules);
const pageSize=20;
const searchable = new WeakMap<Item,string>();
function searchText(item:Item) {
  const previous=searchable.get(item);
  if(previous!==undefined)return previous;
  const t=journey.topics.get(item.topic);
  const text=[item.title,item.id,item.family,item.variation,types[item.kind],engines[item.engine],t?.title,t?.module,t?.subject,item.aliases?.join(" ")].join(" ").toLowerCase();
  searchable.set(item,text);
  return text;
}
const day=(at?:string)=>at?new Date(at).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"";
const topicName=(q:Item)=>journey.topics.get(q.topic)?.title??(q.topic.startsWith("project:")?"Project":"Behavioral");
function query():Query {
  const values=Object.fromEntries(new URLSearchParams(location.hash.split("?")[1]));
  const topic=journey.topics.get(values.topic);
  if(topic) {values.subject=topic.subject; values.module=topic.module;}
  return values;
}
function setURL(values:Query) {
  const params=new URLSearchParams(Object.entries(values).filter(([,value])=>!!value));
  history.replaceState(history.state,"","#practice"+(params.size?"?"+params:""));
}
function scrollKey() {return localKey("practice-scroll:"+location.hash);}
function openSource(route:string) {
  const hubReturn=location.hash;
  try {sessionStorage.setItem(scrollKey(),String(scrollY));} catch { /* Filters stay in the history entry. */ }
  location.hash=route;
  history.replaceState({hubReturn},"");
  scrollTo(0,0);
}
function choices(list:string[]) {
  return [...new Set(list.filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(v=>[v,v]);
}
function Field({name,value,options,change}:{name:string;value?:string;options:string[][];change:(v:string)=>void}) {
  return <label>{name}<select aria-label={name} value={value??""} onChange={e=>change(e.target.value)}>
    <option value="">All</option>{options.map(([v,label])=><option key={v} value={v}>{label}</option>)}
  </select></label>;
}
function History({id}:{id:string}) {
  const [data,show]=useState<Entry[]>();
  const [error,fail]=useState(false);
  const [count,more]=useState(6);
  useEffect(()=>{
    const c=new AbortController();
    api<{history:Entry[]}>("/api/practice?question="+encodeURIComponent(id),{signal:c.signal})
      .then(r=>{if(!c.signal.aborted)show(r.history);}).catch(()=>{if(!c.signal.aborted)fail(true);});
    return ()=>c.abort();
  },[id]);
  if(error) return <p role="alert">History unavailable. Close and reopen the question to retry.</p>;
  if(!data) return <p role="status">Reading saved responses…</p>;
  if(!data.length) return <p>No saved response yet.</p>;
  const latest=data.find(e=>e.response);
  return <div className="hub-history"><h2>Saved work</h2>
    {data.slice(0,count).map((e,i)=><div key={i}>
      <strong>{e.label}</strong>
      <small>{[e.outcome,day(e.at),e.confidence && !e.label.includes(e.confidence)?e.confidence:""].filter(Boolean).join(" · ")}</small>
      {e.response && <details open={latest===e}><summary>Your response</summary><p>{e.response}</p></details>}
      {e.explanation && <details><summary>Review explanation</summary><p>{e.explanation}</p></details>}
    </div>)}
    {count<data.length && <button onClick={()=>more(count+6)}>Earlier records</button>}
  </div>;
}
function Notes({id,mark,save,busy}:{id:string;mark:Mark;save:Save;busy:boolean}) {
  const [slot]=useState(()=>draftSlot("hub:"+id));
  const [draft,edit]=useState(()=>readLocal<Pick<Mark,"note"|"mistake">>(slot));
  const [message,say]=useState("");
  const [open,toggle]=useState(!!draft);
  const value=draft??mark;
  function change(change:Partial<Mark>) {
    const next={note:value.note,mistake:value.mistake,...change};
    edit(next);
    say(writeLocal(slot,next)?"Draft on this device.":"Device storage unavailable. Keep this page open.");
  }
  return <details className="hub-notes" open={open} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>Notes and misconceptions{mark.note||mark.mistake?" · saved":""}</summary>
    {draft && (mark.note||mark.mistake) && <details><summary>Compare saved copy</summary><p>{mark.note}</p><p>{mark.mistake}</p></details>}
    <label>Personal note<textarea maxLength={1500} value={value.note} onChange={e=>change({note:e.target.value})}/></label>
    <label>What did you misunderstand?<textarea maxLength={320} value={value.mistake} onChange={e=>change({mistake:e.target.value})}/></label>
    <button disabled={busy||!draft} onClick={async()=>{
      if(await save({action:"mark",mark:{...mark,...draft}})) {
        writeLocal(slot);edit(undefined);say("Saved.");
      }
    }}>Save notes</button> <span role="status">{message}</span>
    <DraftAlternatives slot={slot} field="note" current={value.note}/>
    <DraftAlternatives slot={slot} field="mistake" current={value.mistake}/>
  </details>;
}
function Question({ready,item,status,mark,save,busy,select,active,reload,refresh}:{ready:boolean;reload:number;refresh:()=>void;item:Item;status?:Status;mark:Mark;save:Save;busy:boolean;select:(id:string)=>void;active:boolean}) {
  const topic=journey.topics.get(item.topic);
  const requires=item.prerequisites??topic?.prereqs??[];
  const timed=item.engine==="interview";
  async function launch(route:string) {
    const origin=location.hash;
    if((active || await save({action:"focus",id:item.id})) && location.hash===origin) openSource(route);
  }
  return <div className="hub-detail">
    <p>{engines[item.engine]} · {item.variation}{item.aliases?.length?" · Also used in the timed interview":""}
      {!item.company && " · Authored practice"}</p>
    {item.company && <p><a href={item.company.url} rel="noopener noreferrer" target="_blank">{item.company.company}</a>
      {" · "+[item.company.relation,item.company.role,day(item.company.published),"Verified "+day(item.company.verifiedAt)].filter(Boolean).join(" · ")}</p>}
    {timed && <p>The interview selects its own set. Individual prompts and solutions stay inside the assessment.</p>}
    {item.engine==="episode" && <p>This question appears inside the episode sequence.</p>}
    {item.engine==="external" && <p>Timed external exercise. Results are learner reports.</p>}
    {status?.exhausted && <p>No unseen repair remains. Replays are practice only. Check scheduled revision for a later opportunity.</p>}
    {status?.lock && <p>{status.lock}</p>}
    {status?.due && <p>Review scheduled for {new Date(status.due).toLocaleString()}</p>}
    <div className="hub-actions">
      {ready && !status?.lock && <button className="hub-primary" disabled={busy} onClick={()=>void launch(status?.resume??item.route)}>
        {status?.resume?"Resume round":timed?"Open interview bank":item.engine==="episode"?"Open episode":status?.count?"Revisit question":"Open question"}</button>}
      {status?.review && <button disabled={busy} onClick={()=>void launch(status.review!)}>Review saved work</button>}
      {status?.fresh && <button onClick={()=>select(status.fresh!)}>Try a fresh case</button>}
      {topic && <a href={"#learn/topic/"+topic.id+"/overview/reference"} onClick={e=>{e.preventDefault();openSource(e.currentTarget.hash);}}>Explanation</a>}
      <a href={"#knowledge/"+item.topic} onClick={e=>{e.preventDefault();openSource(e.currentTarget.hash);}}>Knowledge map</a>
    </div>
    {!!requires.length && <p>Prerequisites · {requires.map(id=><a key={id} href={"#learn/topic/"+id+"/overview/reference"}
      onClick={e=>{e.preventDefault();openSource(e.currentTarget.hash);}}>{journey.topics.get(id)?.title??id} </a>)}</p>}
    {topic && <details><summary>More from this topic</summary>
      <div className="hub-actions">{[["quick","Quick revision"],["interview","Interview rehearsal"]].map(([mode,name])=>
        <a key={mode} href={"#learn/topic/"+topic.id+"/"+mode+"/reference"} onClick={e=>{e.preventDefault();openSource(e.currentTarget.hash);}}>{name}</a>)}</div>
    </details>}
    {ready && <><SqlLaunch question={item.id} onReturn={refresh}/>{(!status?.lock || !/^(jdbc|spring-receipt)@1\//.test(item.id)) && <Coding question={item.id} onReturn={refresh}/>}<History key={reload} id={item.id}/>
    <Notes id={item.id} mark={mark} save={save} busy={busy}/></>}
    <details><summary>Question identity</summary><p>{item.id}</p><p>Family · {item.family}</p>{item.aliases?.map(a=><p key={a}>Exact reuse · {a}</p>)}</details>
  </div>;
}

export default function PracticeHub() {
  const [expandedFilters,toggleFilters]=useState(false);
  const [filters,set]=useState<Query>(query);
  const [catalog,load]=useState<Catalog>();
  const [data,sync]=useState<Summary>();
  const [error,fail]=useState("");
  const [pendingStar,previewStar]=useState<Pick<Mark,"id"|"star">>();
  const [busy,lock]=useState(false);
  const [reload,refresh]=useState(0);
  const restored=useRef(false);
  useEffect(()=>{
    const c=new AbortController();
    const issue=()=>{if(!c.signal.aborted) fail("Practice could not refresh. Saved work is unchanged.");};
    if(!catalog) api<Catalog>("/api/practice/catalog",{signal:c.signal}).then(v=>{if(!c.signal.aborted) load(v);}).catch(issue);
    api<Summary>("/api/practice",{signal:c.signal}).then(v=>{if(!c.signal.aborted) sync(v);}).catch(issue);
    return ()=>c.abort();
  },[reload]);
  const f=filters;
  const tab=views.some(([k])=>k===f.view)?f.view:"all";
  const personal=tab!=="all" || !!(f.confidence||f.done||f.attempt||f.proof);
  const status=data?.status??{};
  const state=data?.state;
  const run=state?.run;
  const current=run?.ids[run.index];
  const marks=useMemo(()=>new Map(state?.marks.map(m=>[m.id,m])),[state]);
  const items=catalog?.items??[];
  const companies=useMemo(()=>choices(items.map(q=>q.company?.company??"")),[items]);
  const byId=useMemo(()=>new Map(items.map(item=>[item.id,item])),[items]);
  const from=/^#learn\/topic\/[a-z]+:[\w-]+\/[\w@/-]+$/.test(f.from)?f.from:"";
  const list=useMemo(()=>{
    if(!catalog || (personal && !data)) return [];
    const terms=(f.q??"").toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches=items.filter(item=>{
      const {id,topic,level,kind}=item;
      const t=journey.topics.get(topic);
      const s=status[id], mark=marks.get(id);
      const due=!!s?.due && Date.parse(s.due)<=data!.now;
      const weak=!!(s?.weak||mark?.mistake);
      if(tab==="due"&&!due || tab==="weak"&&!weak || tab==="stars"&&!mark?.star || tab==="history"&&!s?.seen) return false;
      if(f.subject && f.subject!==(t?.subject??"career") || f.module && t?.module!==f.module || f.topic && topic!==f.topic ||
        f.kind && !(f.kind==="hands" ? kind==="coding"||kind==="debugging" : f.kind===kind) ||
        f.level && level!==f.level || f.time && item.minutes>Number(f.time) || f.role && !item.roles.includes(f.role) ||
        f.company && item.company?.company!==f.company || f.confidence && s?.confidence!==f.confidence || f.done && !data!.complete.includes(topic)) return false;
      if(f.attempt==="new" && s?.count || f.attempt==="tried" && !s?.count || f.attempt==="weak"&&!weak ||
        f.attempt==="incorrect"&&!s?.incorrect || f.attempt==="due"&&!due || f.attempt==="star"&&!mark?.star ||
        f.proof==="independent" && !s?.independent || f.proof==="delayed"&&!s?.held ||
        f.proof==="assisted" && s?.outcome!=="Assisted") return false;
      if(!terms.length) return true;
      const text=searchText(item);
      return terms.every(term=>text.includes(term));
    });
    if(tab==="history" || tab==="weak") matches.sort((a,b)=>(status[b.id]?.last??"").localeCompare(status[a.id]?.last??""));
    if(tab==="due") matches.sort((a,b)=>status[a.id].due!.localeCompare(status[b.id].due!));
    return matches;
  },[catalog,data,filters,marks]);
  const candidates=useMemo(()=>{
    if(!f.mix) return list;
    const seen=new Map<string,number>();
    return list.map(item=>{
      const subject=journey.topics.get(item.topic)?.subject??"career";
      const rank=seen.get(subject)??0;
      seen.set(subject,rank+1);
      return {item,rank};
    }).sort((a,b)=>a.rank-b.rank).map(r=>r.item);
  },[list,f.mix]);
  const available=pickQuestions(candidates,status,Math.min(sessionLimit,Number(f.size||5)),Number(f.budget||30),!!f.repeat);
  const pages=Math.max(1,Math.ceil(list.length/pageSize));
  // Direct links from a lesson or a review may have no page, or an old sort order.
  const selectedIndex=f.id?list.findIndex(item=>item.id===f.id):-1;
  const page=selectedIndex<0?Math.max(1,Math.min(Number(f.page)||1,pages)):1+Math.floor(selectedIndex/pageSize);
  function change(update:Query,reset=false) {
    const next={...(reset?{from}:f),page:"",id:"",exercise:"",...update};
    set(next);setURL(next);
  }
  function select(id:string) {
    const session=tab==="custom" && current;
    const i=session ? -1 : list.findIndex(q=>q.id===id);
    change({id,page:i<0?String(page):String(1+Math.floor(i/pageSize)),...(session?{view:"all"}:{})});
    requestAnimationFrame(()=>document.querySelector<HTMLElement>(".hub-current .hub-title")?.focus());
  }
  useEffect(()=>{
    if((personal && !data)||!catalog||restored.current) return;
    restored.current=true;
    let top=0;
    try {top=Number(sessionStorage.getItem(scrollKey()));} catch { /* No persistent scroll on this device. */ }
    requestAnimationFrame(()=>{
      if(top) scrollTo(0,top);
      else if(f.id) document.querySelector(".hub-current")?.scrollIntoView({block:"start"});
      else scrollTo(0,0);
    });
  },[data,catalog,personal]);
  async function save(command:Command) {
    if(busy || !data) return false;
    lock(true);fail("");
    try {
      const next=await api<Hub>("/api/practice",{method:"POST",body:JSON.stringify({expected:state?.version??null,command})});
      sync(old=>old && {...old,state:next});
      return true;
    } catch(e) {fail((e as Error).message+" Local note drafts are preserved.");return false;}
    finally {previewStar(undefined);lock(false);}
  }
  const notice=error && <p role="alert">{error} <button onClick={()=>{fail("");refresh(n=>n+1);}}>Reload saved work</button></p>;
  if(!catalog || (personal && !data)) return <section className="hub">{notice||<p role="status">Opening your question bank…</p>}</section>;
  const outside=f.id && !list.some(q=>q.id===f.id) && byId.get(f.id);
  const subjectOptions=[...subjects.map(s=>[s.id,s.title]),["career","Project and behavioral"]];
  const moduleOptions=modules.filter(m=>!f.subject || m.topics[0].subject===f.subject).map(m=>[m.id,m.title]);
  const topicOptions=[...modules.filter(m=>(!f.subject || m.topics[0].subject===f.subject) && (!f.module||m.id===f.module)).flatMap(m=>m.topics),...(!f.subject&&!f.module||f.subject==="career"?catalog.extra:[])];
  const confidences=choices(Object.values(status).map(s=>s.confidence??""));
  const custom=tab==="custom";
  const focus=state?.focus && byId.get(state.focus);
  function row(item:Item,expanded=false) {
    const {id,title,kind,minutes,level}=item;
    const mark=marks.get(id)??{id,note:"",mistake:"",star:false};
    const s=status[id];
    const starred=pendingStar?.id===id?pendingStar.star:mark.star;
    const open=expanded || id===f.id;
    const nextDue=tab==="due" && selectedIndex>=0 ? list[selectedIndex+1] : undefined;
    return <li key={id} className={open?"hub-current":""}>
      <div className="hub-line">
        <button className="hub-title" aria-expanded={expanded?undefined:open} onClick={()=>{
          if(expanded) return select(id);
          change({id:open?"":id,page:String(page)});
          if(!open && matchMedia("(max-width: 760px)").matches) {
            toggleFilters(false);
            requestAnimationFrame(()=>document.querySelector(".hub-current")?.scrollIntoView({block:"start"}));
          }
        }}>
          <small>{topicName(item)} · {types[kind]} · {level} · ~{minutes} min</small>
          <strong>{title}</strong>
          {s?.count ? <small>{s.count} {s.count===1?"attempt":"attempts"} · {s.outcome} · {day(s.last)}{s.held?" · Delayed match":""}</small>:null}
          {s?.lock && <small>{s.lock}</small>}
          {s?.due && <small>{Date.parse(s.due)<=data!.now?"Due":"Review"} · {day(s.due)}</small>}
          {mark.mistake && <small>Reported · {mark.mistake}</small>}
        </button>
        <button className="hub-star" disabled={busy||!data} aria-busy={pendingStar?.id===id} aria-pressed={data?starred:undefined} aria-label={"Bookmark "+title+(item.engine==="transfer"?" · "+topicName(item):"")}
          onClick={()=>{
            previewStar({id,star:!mark.star});
            void save({action:"mark",mark:{...mark,star:!mark.star}});
          }}>{!data?"…":starred?"★":"☆"}</button>
      </div>
      {open && <Question ready={!!data} reload={reload} refresh={()=>refresh(x=>x+1)} item={item} active={state?.focus===id} status={s} mark={mark} save={save} busy={busy} select={select}/>}
      {open && nextDue && <button onClick={()=>select(nextDue.id)}>Next due question →</button>}
    </li>;
  }
  const start=async()=>{
    if(await save({action:"start",ids:available.chosen.map(q=>q.id)})) change({view:"custom"});
  };
  const move=async(action:"pause"|"resume"|"next"|"skip")=>{
    if(await save({action})) change({view:"custom"});
  };
  const advanced=!!(f.attempt||f.time||f.role||f.company||f.proof||f.confidence||f.done);
  return <section className="hub" aria-label="Practice Hub"><PlanLink/>
    <div className="hub-links">
      {from && <a href={from}>← Return to topic</a>}
      <a href="#dsa/revision">DSA revision</a>
      <a href="#dsa/problems">DSA problems</a>
    </div>
    <nav aria-label="Question lists">{views.map(([id,title])=><button key={id} aria-current={tab===id?"page":undefined}
      onClick={()=>change({view:id})}>{title}</button>)}</nav>
    {notice}
    {!data && !error && <p role="status">Checking saved work and eligibility…</p>}
    {current && !custom ? <p className="hub-recent"><button onClick={()=>change({view:"custom"})}>Continue session · {run!.index+1} of {run!.ids.length}</button></p> :
      !custom && focus && !f.id && tab==="all" && <p className="hub-recent"><button onClick={()=>select(focus.id)}>Resume · {focus.title}</button></p>}
    {custom && current && run ? <div className="hub-session">
      <h2>{run.paused?"Paused · ":""}Question {run.index+1} of {run.ids.length}</h2>
      {run.paused?<button className="hub-primary" disabled={busy} onClick={()=>void move("resume")}>Resume session</button>:<>
        <ul>{row(byId.get(current)!,true)}</ul>
        <div className="hub-actions">
          <button disabled={busy} onClick={()=>void move("next")}>{run.index===run.ids.length-1?"Finish session":"Next question"}</button>
          <button disabled={busy} onClick={()=>void move("skip")}>Skip</button>
          <button disabled={busy} onClick={()=>void move("pause")}>Pause session</button>
        </div>
        <small>Moving ahead records your place only. Submit inside the activity to save evidence.</small>
      </>}
    </div>:<>
    {custom && run && <p className="hub-recent">Session complete · {run.ids.length-run.skipped.length} advanced · {run.skipped.length} skipped · {run.ids.filter(id=>(status[id]?.last??"")>=run.start).length} with saved attempts since starting</p>}
    <div className="hub-search">
      <input aria-label="Search questions" type="search" placeholder="Search questions, topics or IDs" maxLength={120} value={f.q??""} onChange={e=>change({q:e.target.value})}/>
      <button onClick={()=>change({view:tab},true)}>Clear all</button>
    </div>
    <button className="hub-toggle" aria-controls="hub-filters" aria-expanded={expandedFilters} onClick={()=>toggleFilters(!expandedFilters)}>
      {expandedFilters?"Hide filters":"Filters"}{f.topic?" · "+(topicOptions.find(t=>t.id===f.topic)?.title??f.topic):f.subject?" · "+subjectOptions.find(([id])=>id===f.subject)?.[1]:""}{advanced||f.kind||f.level||f.module&&!f.topic?" · active":""}
    </button>
    <div id="hub-filters" className={expandedFilters?"":"hub-collapsed"}>
    <div className="hub-fields">
      <Field name="Subject" value={f.subject} options={subjectOptions} change={subject=>change({subject,module:"",topic:""})}/>
      <Field name="Module" value={f.module} options={moduleOptions} change={module=>change({module,topic:""})}/>
      <Field name="Topic" value={f.topic} options={topicOptions.map(t=>[t.id,t.title])} change={topic=>change({topic})}/>
      <Field name="Question type" value={f.kind} options={[...Object.entries(types),["hands","Coding and debugging"]]} change={kind=>change({kind})}/>
      <Field name="Difficulty" value={f.level} options={choices(["foundation","practical","advanced"])} change={level=>change({level})}/>
    </div>
    <details className="hub-more" open={advanced||undefined}><summary>More filters</summary><div className="hub-fields">
      <Field name="Attempt status" value={f.attempt} options={[["new","Unattempted"],["tried","Attempted"],["incorrect","Incorrect"],["weak","Weak areas"],["due","Due"],["star","Bookmarked"]]} change={attempt=>change({attempt})}/>
      {!!confidences.length && <Field name="Confidence" value={f.confidence} options={confidences} change={confidence=>change({confidence})}/>}
      <Field name="Evidence" value={f.proof} options={[["independent","Independent match"],["delayed","Delayed match"],["assisted","Last assisted"]]} change={proof=>change({proof})}/>
      <Field name="Minutes per item" value={f.time} options={choices(["5","10","15","30","45"])} change={time=>change({time})}/>
      <Field name="Interview role" value={f.role} options={choices(items.flatMap(q=>q.roles))} change={role=>change({role})}/>
      {!!companies.length && <Field name="Verified company" value={f.company} options={companies} change={company=>change({company})}/>}
      <label className="hub-check"><input type="checkbox" checked={!!f.done} onChange={e=>change({done:e.target.checked?"1":""})}/>Completed topics only</label>
    </div></details>
    </div>
    {expandedFilters && <button className="hub-toggle" onClick={()=>{
      toggleFilters(false);
      requestAnimationFrame(()=>document.querySelector<HTMLElement>(".hub-count")?.focus());
    }}>Show results ({list.length})</button>}
    {custom && <div className="hub-session">
      <h2>Build a session</h2>
      <div className="hub-actions">{[["size","Questions",5,sessionLimit],["budget","Total minutes",30,180]].map(([key,label,n,max])=>
        <label key={key}>{label}<input type="number" min={1} max={max} value={f[key]??n} onChange={e=>change({[key]:e.target.value})}/></label>)}
        {!f.subject&&!f.module&&!f.topic && <label className="hub-check"><input type="checkbox" checked={!!f.mix} onChange={e=>change({mix:e.target.checked?"1":""})}/>Mix subjects</label>}
        <label className="hub-check"><input type="checkbox" checked={!!f.repeat} onChange={e=>change({repeat:e.target.checked?"1":""})}/>Allow family variants</label>
      </div>
      <p>{available.chosen.length} of {f.size||5} requested · about {available.minutes} min. Scheduled locks, episode sequences and bank-selected interview sets are excluded.</p>
      <button className="hub-primary" disabled={busy||!available.chosen.length || !Number.isInteger(Number(f.size??5)) || Number(f.size??5)<1 || Number(f.size)>sessionLimit || !Number.isInteger(Number(f.budget??30)) || Number(f.budget??30)<1 || Number(f.budget)>180} onClick={()=>void start()}>Start session</button>
    </div>}
    <p className="hub-count" tabIndex={-1} role="status">{tab==="due" && list.length>1 && "Oldest due first · "}{list.length} {list.length===1?"question":"questions"}{pages>1?" · Page "+page+" of "+pages:""}</p>
    {outside && <><p>Your current question no longer matches these filters.</p><ul>{row(outside)}</ul></>}
    {!list.length && !outside && <p>{tab==="stars"?"Use the star beside a question to save it.":tab==="due"?"No scheduled questions are due in this selection.":"No matching questions. Clear filters or try another list."}</p>}
    <ul>{list.slice((page-1)*pageSize,page*pageSize).map(item=>row(item))}</ul>
    {pages>1 && <div className="hub-actions">{[-1,1].map(delta=><button key={delta} disabled={page+delta<1||page+delta>pages}
      onClick={()=>{change({page:String(page+delta)});const count=document.querySelector<HTMLElement>(".hub-count");count?.focus();count?.scrollIntoView({block:"start"});}}>{delta<0?"Previous page":"Next page"}</button>)}</div>}
    </>}
    <p><a href="#career/projects/fde">Customer discovery, incident and handover practice</a></p>
    <details className="hub-more"><summary>Coverage and evidence</summary>
      <p>Interviews share exact lesson items. Each submission stays with its source. A visit, review or reported code run cannot prove mastery. Times are estimates.{!companies.length && " No verified company attribution is available."}</p>
      <p>DSA exercises · <a href="#dsa/mixed">Mixed practice</a> · <a href="#career/interviews/external/dsa:prefix">Prefix assessment</a> · <a href="#career/interviews/external/dsa:intervals">Intervals assessment</a> · <a href="#career/interviews/decision/dsa:paths">Paths decision</a></p>
      {data && <p>{data.unmapped} unmatched question IDs in indexed records. Broader Tutor and legacy activity stays at its source. DSA has its own queue.</p>}
    </details>
  </section>;
}
