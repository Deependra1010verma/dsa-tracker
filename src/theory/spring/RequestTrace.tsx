import {requestLengths,requestStride} from "../../api/learning/requestTrace";
import {useState} from "react";
import {continuation,rememberChapter} from "../continuation";
import "./request.css";

type Frame=[component:string,code:string,effect:string];
const claim="insert into receipts(tenant,ref,cents,memo) values(?,?,?,?) on conflict(tenant,ref) do nothing";
const lookup="select rr1_0.ref,rr1_0.cents,rr1_0.memo from receipts rr1_0 where rr1_0.tenant=? and rr1_0.ref=?";
const normal:Frame[]=[
  ["HTTP client",'POST /receipts\n{"ref":"A","cents":100}',"A buyer submits a new receipt. No rows yet."],
  ["Embedded Tomcat","POST /receipts → servlet request","Accept the connection and dispatch through the servlet filter chain."],
  ["Security filters",'requestMatchers(POST, "/receipts").hasRole("BUYER")',"Authenticate the buyer and check the write role before MVC."],
  ["DispatcherServlet","@PostMapping → ReceiptApi.post","Select the handler. Run interceptor preHandle callbacks before invoking the handler adapter."],
  ["Argument resolution","@Valid @RequestBody NewReceipt dto","Convert JSON and validate the DTO. The handler body has not run yet."],
  ["Controller","service.create(user.getName(), dto)","Use the authenticated tenant. Pass the command to the injected service proxy."],
  ["Transaction interceptor","@Transactional → begin","Begin the write transaction. This fixture needs a pooled connection. No receipt is durable yet."],
  ["Service · JDBC claim",claim,"Bind buyer, A, 100 and SQL NULL. One row inserted in this transaction."],
  ["Spring Data repository","repo.findByTenantAndRef(tenant, ref)","Derive the predicate and request a DTO projection inside the same transaction."],
  ["Hibernate → PostgreSQL",lookup,"Read the claimed row into ReceiptView(A, 100, null). One Hibernate SELECT."],
  ["Dispatch and commit","insert into pending_dispatch values(?,?)","Write one job. On successful proxy completion both rows commit together. Release the lease."],
  ["Response converter",'201 Created · Location: /receipts/A\n{"ref":"A","cents":100,"memo":null}',"Serialize the DTO. A lost response cannot undo the commit."]
];
type Scenario={name:string;input:string;at:number;tail:Frame[];result:string};
const paths:Scenario[]=[
  {name:"Create",input:"Buyer · new key A · 100 cents",at:12,tail:[],result:"201 · one receipt and one pending job"},
  {name:"Malformed JSON",input:"Buyer · body is a single opening brace",at:4,tail:[
    ["JSON converter","POST /receipts\n{","Parsing fails before a DTO exists. No controller or service call."],
    ["Controller advice","400 · malformed_json","No receipt SQL. Fix the request syntax."]],result:"400 · malformed_json"},
  {name:"Invalid amount",input:"Buyer · A · 0 cents",at:4,tail:[
    ["Bean Validation","@Positive int cents → 0","Conversion succeeds. Validation fails before controller invocation."],
    ["Controller advice","400 · invalid_request","No receipt SQL. Correct the value."]],result:"400 · invalid_request"},
  {name:"Missing dependency",input:"ReceiptService registration removed",at:0,tail:[
    ["ApplicationContext","ReceiptApi(ReceiptService service)","No matching bean. Context refresh fails before normal request serving. Check imports, profiles and scanning."]],result:"Context test · UnsatisfiedDependencyException before serving requests"},
  {name:"Equal replay",input:"Buyer · A already exists at 100 cents",at:7,tail:[
    ["Service · JDBC claim",claim,"The unique key already exists. Zero rows inserted."],
    ["Repository → Hibernate",lookup,"The stored cents and memo match. Skip dispatch."],
    ["Response","200 OK","Return the existing representation. One receipt and one job remain."]],result:"200 · one receipt and one pending job"},
  {name:"Changed replay",input:"Buyer · existing A · retry with 101 cents",at:7,tail:[
    ["Service · JDBC claim",claim,"Zero inserts. The key exists."],
    ["Repository → Hibernate",lookup,"Stored amount 100 differs from 101. Throw ReceiptFailure and roll back."],
    ["Exception handler","409 · receipt_conflict","Preserve the original amount and job."]],result:"409 · receipt_conflict"},
  {name:"Pool exhausted",input:"Two active leases · neither released in time",at:6,tail:[
    ["Transaction interceptor","pool.getConnection()","The acquisition deadline expires before the claim. The service cannot start its write."],
    ["Exception handler","503 · storage_failure","Release both leases. A new request succeeded in the test."]],result:"503 · recovery returned 201"},
  {name:"Dispatch constraint",input:"Database rejects job A",at:10,tail:[
    ["PostgreSQL","insert into pending_dispatch values(?,?)","An injected check constraint rejects the job after the receipt claim."],
    ["Transaction rollback","503 · storage_failure","The unchecked failure crosses the proxy. Roll back the receipt too. A separate connection sees zero receipts."]],result:"503 · zero committed receipts"}
];
const frames=paths.map((path,i)=>{
  const steps=normal.slice(0,path.at).concat(path.tail);
  if(i===1 || i===2 || i===5) steps[0]=["HTTP client","POST /receipts\n"+(i===1?"{":JSON.stringify({ref:"A",cents:i===2?0:101})),path.input];
  if(i===4) steps[0]=["HTTP client",normal[0][1],path.input];
  return steps;
});
if(frames.length!==requestLengths.length || frames.some((steps,i)=>steps.length!==requestLengths[i]))
  throw Error("Request trace chapter contract changed");
export default function RequestTrace(){
  const hash=location.hash;
  const saved=continuation();
  const [chapter,move]=useState(()=>saved?.hash===hash?saved.chapter??0:0);
  const choice=paths[Math.floor(chapter/requestStride)]?Math.floor(chapter/requestStride):0;
  const path=paths[choice],steps=frames[choice],index=Math.min(chapter%requestStride,steps.length-1);
  const [component,code,effect]=steps[index];
  function change(s:number,n:number){
    const value=s*requestStride+n;
    move(value);
    rememberChapter(hash,value);
  }
  return <section className="receipt-trace" aria-label="Receipt request path">
    <label>Request scenario
      <select value={choice} onChange={e=>change(Number(e.target.value),0)}>
        {paths.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}
      </select>
    </label>
    <p>{path.input}</p>
    <div aria-live="polite">
      <small>Illustrative walkthrough · Step {index+1} of {steps.length}</small>
      <h2>{component}</h2>
      <pre>{code}</pre>
      <p>{effect}</p>
    </div>
    <div className="receipt-actions">
      <button disabled={!index} onClick={()=>change(choice,index-1)}>Back</button>
      <button className="primary-btn" disabled={index===steps.length-1} onClick={()=>change(choice,index+1)}>Next step</button>
      <button disabled={!index} onClick={()=>change(choice,0)}>Reset</button>
    </div>
    {choice>0 && <details><summary>Compare with creation</summary>
      <p>Creation · {normal[path.at][0]} — {normal[path.at][2]}</p>
      <p>{path.name} · {path.tail[0][2]}</p>
      <button onClick={()=>change(choice,path.at)}>Go to the difference</button>
    </details>}
    <details><summary>{choice===3?"Author-run context result":"Author-run HTTP result"}</summary>
      <p>{path.result}</p>
      {choice!==3 && <p>Boot 3.5.8 · PostgreSQL 17.12. The test checked the response. The lookup SELECT comes from the successful creation test. Intermediate calls are a teaching model.</p>}
    </details>
  </section>;
}
