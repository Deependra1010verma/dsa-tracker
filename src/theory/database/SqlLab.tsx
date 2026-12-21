import {SqlLaunch} from "../../components/postgres/Launch";
import {reportForm,completeReport} from "../../api/learning/systemsCases";
import {lazy,Suspense,Fragment,useEffect,useState} from "react";
import {sqlSteps,type SqlCard} from "../../api/learning/sql";
import {api} from "../../utils/storageUtils";
import {draftSlot,readLocal,writeLocal} from "../../utils/drafts";
import {DraftAlternatives} from "../../components/DraftAlternatives";
import "./sql.css";

import {Coding} from "../../components/code/Launch";
const LabGuide=lazy(()=>import("../devops/LabGuide"));
const Canvas=lazy(()=>import("../architecture/Board"));
function ReferenceCode({code}:{code:string}) {
  return <pre>{code.split(/(?=\.)|(?<=[,(=])/).map((part,i)=>
    <Fragment key={i}>{i>0 && <wbr/>}{part}</Fragment>)}</pre>;
}

type Draft={answer:string;operation?:string};
export default function SqlLab({topic,step,reference}:{topic:string;step:string;reference:boolean}) {
  const ui=topic.startsWith("frontend:");
  const ops=topic.startsWith("devops:");
  const architecture=topic.startsWith("hld:");
  const pattern=topic.startsWith("lld:");
  const systems=/^(os|net):/.test(topic);
  const spring=topic.startsWith("spring:");
  const orm=topic.startsWith("hibernate:");
  const steps=sqlSteps(topic);
  const item=steps.find(s=>s.step===step)!;
  const id=item.question;
  const report=systems && item.mode==="debug";
  const slot=draftSlot("sql:"+id);
  const [draft,setDraft]=useState<Draft>(()=>readLocal<Draft>(slot)??{answer:""});
  const [card,setCard]=useState<SqlCard>();
  const [error,fail]=useState("");
  const [busy,wait]=useState(false);
  const [local,stored]=useState(true);
  const [retry,reload]=useState(0);
  const href=(path:string)=>"#learn/topic/"+topic+"/"+path+(reference?"/reference":"");
  const writing=item.mode==="write";
  const ready=report?completeReport(draft.answer):!!draft.answer.trim();
  useEffect(()=>{
    const controller=new AbortController();
    api<SqlCard>("/api/practice/sql?id="+encodeURIComponent(id),{signal:controller.signal})
      .then(v=>{if(!controller.signal.aborted){setCard(v); fail("");}})
      .catch(()=>{if(!controller.signal.aborted)fail("Could not load saved practice.");});
    return ()=>controller.abort();
  },[id,retry]);
  function update(next:Draft) {
    setDraft(next);
    stored(writeLocal(slot,next.answer?next:undefined));
  }
  async function save() {
    if(!card || busy || !ready) return;
    const next={...draft,operation:draft.operation??crypto.randomUUID()};
    update(next);
    wait(true);
    try {
      const result=await api<SqlCard>("/api/practice",{method:"POST",body:JSON.stringify({
        expected:card.version,command:{action:"sql",id,...next}
      })});
      setCard(result);
      update({answer:""});
      fail("");
      window.dispatchEvent(new Event("learning-progress"));
    } catch(e) {
      fail(e instanceof Error?e.message:"Could not save. Your response is still here.");
    } finally {wait(false);}
  }
  const current=card?.attempts.at(-1);
  const notice=error && <p role="alert">{error} <button onClick={()=>reload(n=>n+1)}>Refresh saved work</button></p>;
  if(!card) return notice || <p role="status">Opening practice…</p>;
  if(architecture && writing)return <Suspense fallback={<p>Opening architecture…</p>}><Canvas key={card.attempts.length} topic={topic} card={card} raw={draft.answer} update={answer=>update({answer})} busy={busy} save={save} local={local}/>{notice}</Suspense>;
  return <article className="sql-lab">
    <small>{ui?"React · TypeScript":ops?"Delivery · synthetic":architecture?"System design":pattern?"Java 21 · Design pattern":systems?"Systems · synthetic":spring?"Spring Boot 3.5 · Java 21":orm?"Hibernate 6.6 · Java 21":"PostgreSQL 17"} · {writing?ui?"Implementation":ops?"Lab":pattern?"Implementation":systems?"Worked exercise":spring||orm?"Implementation":"Query writing":"Debugging"} · Self-review</small>
    <h2>{item.label}</h2>
    {ops && <><p>{card.setup}</p><Suspense fallback={null}><LabGuide topic={topic}/></Suspense></>}
    <p>{card.prompt}</p>{(orm||spring)&&<Coding question={id}/>}{topic.startsWith("db:")&&writing&&<SqlLaunch question={id}/> }
    {item.id==="pg17-db-interview-1@1" && writing && <details>
      <summary>Receipt project · Milestones and acceptance checks</summary>
      <ol>
        <li>Start with the <a href="#learn/topic/java:receiptbatch/overview/reference">Java importer</a>. Explain the staging key and tenant identity. Reject null and nonpositive amounts before ranking.</li>
        <li>Within one transaction record the payment and pending dispatch. Roll back an interrupted run. Verify two initial payments survive and no dispatch leaks.</li>
        <li>Commit once. Expect three payments worth 180 cents and just one pending delivery for tenant 1, B. Race two workers for the same key, then replay without increasing either count.</li>
        <li>Compare the composite key lookup with a staging index on (tenant,ref,line) WHERE cents&gt;0 using EXPLAIN ANALYZE on synthetic data. Explain small-table scans. Reconcile conflicts separately.</li>
      </ol>
    </details>}
    {item.id==="boot35-spring-interview@1" && writing && <details>
      <summary>Receipt project · Acceptance checks</summary>
      <ol>
        <li>Reuse <a href="#learn/topic/java:receiptbatch/overview/reference">Java validation</a>, the <a href="#learn/topic/db:db-interview/sql-pg17-db-interview-1-write/reference">SQL claim</a> and <a href="#learn/topic/hibernate:orm-interview/orm-orm66-import-write/reference">Hibernate mapping</a>.</li>
        <li>Reject malformed or invalid requests before service work. Check owner isolation, 201 with Location, equal replay 200 and mismatch 409.</li>
        <li>Race two clients. Count one pending job. Reject the dispatch insert and verify rollback from another connection. Hold both leases and verify recovery after release.</li>
        <li>Compare two list pages and count statements. Keep SQL NULL distinct from the string “NULL”.</li>
      </ol>
      <a href="#learn/topic/spring:spring-interview/request/reference">Walk through the request →</a>
    </details>}
    {item.id==="orm66-import@1" && writing && <details>
      <summary>Receipt project · Milestones and acceptance checks</summary>
      <ol>
        <li>Carry the <a href="#learn/topic/java:receiptbatch/overview/reference">Java validation</a> and <a href="#learn/topic/db:db-interview/sql-pg17-db-interview-1-write/reference">SQL claim</a> forward. Map Input to a tenant-scoped key and keep entities inside the repository.</li>
        <li>Fail after flush. Assert zero new receipts and jobs from another connection. Retry in a fresh transaction and race two workers. Expect one job. Reject amount conflicts.</li>
        <li>Version subsequent edits. Reject stale writes and re-read before retrying. Count report queries and return DTOs before closing the session.</li>
        <li>For Spring, sketch the service transaction boundary and map replay and conflict to distinct API responses.</li>
      </ol>
    </details>}
    {ui && <pre>{card.setup}</pre>}
    {!ui && !ops && <details><summary>{pattern?"Implementation constraints":systems?"Scenario assumptions":spring?"Service contract":orm?"Model and fixture context":"Schema and synthetic rows"}</summary><pre>{card.setup}</pre></details>}
    {card.expected && <details><summary>Expected rows · in order</summary><pre>{card.expected.join("\n")}</pre></details>}
    <label>{writing?ui?"Your implementation and test":ops?"Your investigation and verification":pattern?"Your Java design and test":systems?"Your reasoning and result":spring?"Your design, code and test":orm?"Your Java and reasoning":"Your SQL":"Diagnosis, repair, trade-off and verification"}
      <textarea rows={7} disabled={busy} maxLength={4000} spellCheck={false} value={draft.answer||(report?reportForm:"")}
        onChange={e=>update({answer:e.target.value})}/>
    </label>
    {report && !ready && <p>Keep the headings and add a response below each one.</p>}
    <DraftAlternatives slot={slot} field="answer" current={draft.answer}/>
    <small>{draft.answer?(local?"Draft on this device. ":"Local storage unavailable. Keep this page open. "):""}Saving records your answer without running or grading it.</small>
    <p><button className={current && !draft.answer?"":"primary-btn"} disabled={busy||!ready} onClick={save}>{busy?"Saving…":"Save for comparison"}</button></p>
    {notice}
    {current && <>
      <p role="status">Saved for self-review · {card.attempts.length} {card.attempts.length===1?"attempt":"attempts"}</p>
      <details><summary>Saved answers</summary>{[...card.attempts].reverse().map(a=><pre key={a.operation}>{a.answer}</pre>)}</details>
      <details><summary>{writing?ui?"Reference React component · browser tested":ops||systems||spring?"Reference approach · self-review":pattern||orm?"Reference Java · author-tested excerpt":"Reference SQL · verified on PostgreSQL 17.12":"Compare the diagnosis"}</summary>
        {writing&&!ops&&!spring&&!systems?pattern||orm?<ReferenceCode code={card.reference!}/>:<pre>{card.reference}</pre>:<p>{card.reference}</p>}
        {card.why && <p>{card.why}</p>}
        {card.excerpt && <><strong>Author-tested excerpt · {card.excerpt.file}</strong><ReferenceCode code={card.excerpt.code}/></>}
        {card.observation && <><strong>Measured in the author fixture</strong><pre>{card.observation}</pre></>}
        {item.id==="pg17-query-plan-1@1" && writing && <p>Measured on 10,000 synthetic rows. The sequential scan became a bitmap heap scan using region_live. Both estimated and returned 667 matching rows. Your plan may differ.</p>}
      </details>
      {item.id==="boot35-spring-interview@1" && writing && <p><a href={href("spring-boot35-spring-interview-audit-write")}>Try the independent dispatch audit →</a></p>}
      {item.id==="orm66-import@1" && writing && <p><a href={href("orm-orm66-reconcile-write")}>Audit missing and duplicate dispatches independently →</a></p>}
      {item.id==="pg17-db-interview-1@1" && writing && <p><a href={href(steps.find(s=>s.id==="pg17-db-interview-2@1" && s.mode==="write")!.step)}>Try the independent reconciliation brief →</a></p>}
      <a className="course-next-step" href={href(writing?steps.find(s=>s.id===item.id && s.mode==="debug")!.step:"transfer")}>{writing?"Diagnose a changed requirement":"Take the independent check"} →</a>
    </>}
    {steps.length>2 && <details><summary>More practice in this topic</summary>
      {steps.filter(s=>s.id!==item.id && s.mode==="write").map(s=><p key={s.step}><a href={href(s.step)}>{s.title}</a></p>)}
    </details>}
  </article>;
}
