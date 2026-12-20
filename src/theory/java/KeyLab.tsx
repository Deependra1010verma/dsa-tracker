import { useEffect, useRef, useState } from "react";
import { keyTasks,keyTask,labPath,executionFor,labQuestion,type KeyInput,type KeyView,type TaskId } from "../../api/learning/keyLab";
import { api,ApiError } from "../../utils/storageUtils";
import { draftSlot,readLocal,writeLocal } from "../../utils/drafts";
import { DraftAlternatives } from "../../components/DraftAlternatives";
import { withDetour,courseTopic } from "../continuation";
import "./key-lab.css";

type Draft=Partial<Pick<KeyInput,"text"|"result"|"choice"|"reason"|"help"|"log">>;
type Request={expected:number;input:KeyInput};
const topic=courseTopic("java:equality");
const labels={hint:"Hint used",revealed:"Solution viewed",reported:"Learner report",miss:"First response · revisit",assisted:"With help · practice only",repeat:"Repeat · practice only",independent:"Independent match"};

export default function KeyLab({id}:{id:TaskId}) {
  const path="/api/learning/java-equality@1/lab/"+id;
  const [slot]=useState(()=>draftSlot(labQuestion(id)));
  const [outbox]=useState(()=>draftSlot(labQuestion(id)+"/request"));
  const [draft,set]=useState<Draft>(()=>readLocal<Draft>(slot)??{});
  const [pending,queue]=useState(()=>readLocal<Request>(outbox));
  const [view,load]=useState<KeyView>();
  const result=useRef<HTMLElement>(null);
  const [busy,lock]=useState(false);
  const [error,fail]=useState("");
  const [volatile,warn]=useState(false);
  const [editing,reopen]=useState(false);
  const form=useRef<HTMLFormElement>(null);
  const [retry,refresh]=useState(0);
  const [,title,,,level]=keyTask(id)!;
  const build=id==="build" || id==="solo" ? executionFor(id):undefined;
  useEffect(()=>{
    const controller=new AbortController();
    api<KeyView>(path,{signal:controller.signal}).then(data=>{
      if (controller.signal.aborted) return;
      load(data);fail("");
      const request=readLocal<Request>(outbox);
      const receipt=data.history.find(e=>e.operationId===request?.input.operationId);
      if (receipt) {
        writeLocal(outbox);queue(undefined);
        if (receipt.kind==="answer" || receipt.kind==="report") {writeLocal(slot);set({});}
      }
    }).catch(()=>{if(!controller.signal.aborted) fail("Unable to load this case. Reconnect and retry.");});
    return ()=>controller.abort();
  },[path,slot,outbox,retry]);
  function edit(change:Draft) {
    const next={...draft,...change};
    set(next);warn(!writeLocal(slot,next));
  }
  async function submit(kind:KeyInput["kind"]) {
    if (!view || busy) return;
    const input:KeyInput={id,kind,operationId:crypto.randomUUID()};
    if (kind==="answer" || kind==="report") Object.assign(input,{help:false,...draft});
    const request=pending??{expected:view.version,input};
    lock(true);fail("");queue(request);
    if (!writeLocal(outbox,request)) warn(true);
    try {
      const data=await api<KeyView>(path,{method:"POST",body:JSON.stringify(request)});
      load(data);queue(undefined);writeLocal(outbox);
      reopen(false);
      if (kind!=="hint") requestAnimationFrame(()=>{
        result.current?.focus({preventScroll:true});
        result.current?.scrollIntoView({block:"center"});
      });
      if (kind==="answer" || kind==="report") {writeLocal(slot);set({});}
      window.dispatchEvent(new Event("learning-progress"));
    } catch(e) {
      if(e instanceof ApiError && [400,409].includes(e.status)) {
        queue(undefined);writeLocal(outbox);
        fail(e.message+" Your draft is still here.");
      } else fail("Save unconfirmed. Retry the same action after reconnecting.");
    } finally {lock(false);}
  }
  const last=view?.history.filter(e=>e.kind!=="hint").at(-1);
  const answered=!!last;
  const practiceOnly=!!view?.history.length || draft.help;
  const feedback=view?.feedback;
  const next=view?.next;
  const disabled=busy || !!pending;
  const assessment=keyTask(id)![3]==="assessment";
  const retrying=editing || Object.keys(draft).length>0;
  function retryWork() {
    if(build && last?.text && !draft.text) edit({text:last.text});
    reopen(true);
    requestAnimationFrame(()=>form.current?.querySelector<HTMLElement>("input,textarea")?.focus());
  }
  return <section className="key-lab" aria-label="Key lab">
    <label className="key-select">Activity
      <select value={id} onChange={e=>location.hash=withDetour(labPath+e.target.value)}>
        {(["Build and design","Map behavior","Key identity","Independent checks"] as const).map((group,i)=>
          <optgroup key={group} label={group}>{keyTasks.filter(([,,family,kind])=>
            (kind==="assessment"?3:["build","choice"].includes(family)?0:["absence","iteration","cost"].includes(family)?1:2)===i
          ).map(([value,name])=><option key={value} value={value}>{name}</option>)}</optgroup>)}
      </select>
    </label>
    <p className="course-eyebrow">{level} · {build?"Java 21 · run locally":assessment?"Independent check":"Applied practice"}</p>
    <h2>{title}</h2>
    {error && <p role="alert">{error} <button onClick={()=>refresh(n=>n+1)}>Check saved work</button></p>}
    {!view && !error && <p role="status">Loading saved attempts…</p>}
    {view?.locked && <p>{view.locked} <a href={withDetour(topic+"/transfer")}>Review the independent check</a></p>}
    {view && !view.locked && <>
      <p>{view.prompt}</p>
      {build && <>
        {id==="build" && <details open><summary>Faulty implementation</summary>
          <pre><code>{view.defect}</code></pre>
        </details>}
        <details><summary>Acceptance checks and Java starter</summary>
          <ol>{build.tests.map(test=><li key={test}>{test}</li>)}</ol>
          <p>Complete <code>{build.entry}</code> and run <code>{build.command}</code> locally using JDK 21. Keep the checks intact. A failing check stops at the first error.</p>
          <pre><code>{view.code}</code></pre>
        </details>
      </>}
      {!build && view.code && <pre><code>{view.code}</code></pre>}
      {(!answered || retrying) && <form ref={form} onSubmit={e=>{e.preventDefault();void submit(build?"report":"answer");}}>
        <fieldset disabled={disabled}>
          {!build && ([["choice","What would you expect?",view.options],["reason","Why?",view.reasons]] as const).map(([name,label,values])=>
            <fieldset key={name}><legend>{label}</legend>{values?.map((v,i)=><label className="key-option" key={v}>
              <input type="radio" required name={name} checked={draft[name]===i} onChange={()=>edit({[name]:i})}/>{v}</label>)}</fieldset>)}
          <label>{build?"Your Java implementation":"Defend your reasoning"}
            <textarea required rows={build?7:3} maxLength={8000} value={draft.text??""} onChange={e=>edit({text:e.target.value})}/>
          </label>
          {build && <>
            <label>Local test result
              <select required value={draft.result??""} onChange={e=>edit({result:e.target.value as Draft["result"]})}>
                <option value="">Choose a result</option><option value="passed">All checks passed locally</option><option value="failed">A check failed</option><option value="not-run">Not run</option>
              </select>
            </label>
            <label>{id==="build"?"Diagnosis and run output":"Migration decision and run output"}
              <textarea rows={3} required maxLength={1500} value={draft.log??""} onChange={e=>edit({log:e.target.value})}/>
            </label>
            <small>CareerOS saves your report. It does not compile, run or verify your code.</small>
          </>}
          <label className="key-option"><input type="checkbox" checked={draft.help??false} onChange={e=>edit({help:e.target.checked})}/>I used help or knew this solution</label>
          {!answered && <div className="key-help">
            {view.hints.length<2 && <button type="button" onClick={()=>void submit("hint")}>Hint {view.hints.length+1} of 2</button>}
            {!assessment && <button type="button" onClick={()=>void submit("reveal")}>Reveal solution</button>}
            <small>Using help records this case as practice.</small>
          </div>}
          {view.hints.map(h=><p className="course-note" key={h}>{h}</p>)}
          {!build && <small>{practiceOnly ? "Practice only. This case can no longer earn independent credit." : "Only the first unaided choice and reason are scored. Your written explanation is for review."}</small>}
          <button className="course-primary" disabled={!draft.text?.trim() || !!build && !draft.log?.trim()} type="submit">{build?"Save local report":answered?"Save practice retry":"Check response"}</button>
        </fieldset>
      </form>}
      {pending && !busy && <button className="secondary-btn" onClick={()=>void submit(pending.input.kind)}>Retry unconfirmed save</button>}
      <small role="status">{busy?"Saving…":volatile?"Keep this page open. Device storage is unavailable.":Object.keys(draft).length?"Draft on this device.":""}</small>
      <DraftAlternatives slot={slot} field="text" current={draft.text??""}/>
      {last && feedback && <section className="key-feedback" aria-live="polite" ref={result} tabIndex={-1}>
        <h3>{labels[last.verdict]}{last.matched!==undefined && (last.verdict==="repeat" || last.verdict==="assisted") && (last.matched?" · matched":" · revisit")}</h3>
        {last.result && <p>{last.result==="passed"?"Reported pass":last.result==="failed"?"Reported failure":"Not run"} · unverified</p>}
        {last.result==="failed" && <p>Start with the first failing check. {id==="build" ?
          "For a collision, inspect equals and the hash formula. For a retry or edit, track the first receipt separately from the display name." :
          "Check region and tenant before normalizing the ID. Confirm that leading zeroes survive."} Correct your code and save another run.</p>}
        {view.correction && <p>{view.correction}</p>}
        <p>{feedback}</p>
        {view.solution && <details><summary>Reference solution · Java 21</summary><pre><code>{view.solution}</code></pre></details>}
        {view.prerequisite && <p><a href={courseTopic(view.prerequisite)+"/overview/reference"}>Review the prerequisite</a></p>}
        {view.exhausted && <p>{id==="recall"?"No unused delayed check remains.":"No fresh case remains in this family."} Repeating it is practice only.</p>}
        {view.due && <p>Changed follow-up opens {new Date(view.due).toLocaleDateString()}.</p>}
        {!retrying && (last.result==="failed" ?
          <button className="course-primary" onClick={retryWork}>Revise this implementation</button> :
          next ? <a className="course-primary" href={withDetour(labPath+next)}>{keyTask(next)![1]} →</a> :
          <a className="course-primary" href={withDetour(topic+(assessment?"/quick":"/transfer"))}>{assessment?"Go to revision":"Independent check"} →</a>)}
      </section>}
      {answered && !retrying && last.result!=="failed" && <button className="secondary-btn" onClick={retryWork}>
        {build?"Record another run":"Try again for practice"}</button>}
      {view.history.length>0 && <details><summary>Saved history ({view.history.length})</summary>
        {view.history.slice().reverse().map(e=><div key={e.operationId}><strong>{labels[e.verdict]}</strong> · {new Date(e.at).toLocaleString()}
          {e.help && " · help reported"}{e.result && " · "+e.result}
          {e.choice!==undefined && <p>{view.options?.[e.choice]} · {view.reasons?.[e.reason!]}</p>}
          {e.text && <pre>{e.text}</pre>}{e.log && <p>{e.log}</p>}</div>)}
      </details>}
    </>}
  </section>;
}
