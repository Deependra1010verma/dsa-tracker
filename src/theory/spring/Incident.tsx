import {useState} from "react";
import {incidentSteps} from "../../api/learning/incidents";
import {continuation,rememberChapter,withDetour} from "../continuation";
import "./request.css";

type Beat=[string,string,string];
type Incident=[string,string,Beat,Beat,Beat,Beat];
const incidents:Record<string,Incident>={
  "security-filters":["Why was access denied?","jwt",
    ["Credential","GET /api/reviews/buyer/A","The client presents an expired bearer token. Which component can stop it first?"],
    ["Authentication","401 · token expired","The decoder rejects it before the controller runs. What happens with a valid read-only token?"],
    ["Authorization","GET 200 · PUT 403","Read scope admits the lookup. Writing needs a different scope. Can a writer edit another tenant?"],
    ["Method boundary","PUT /api/reviews/other/A → 403","The method checks the authenticated owner before touching the store. The original review stays unchanged."]],
  cache:["Where did the query go?","redis",
    ["Cold cache","4 readers · same owner and ref","Both caches start empty. The single-instance service serializes local fills. Predict the SELECT count."],
    ["Application hit","1 initial SELECT · 0 on a warm read","The cached DTO serves the next call. If only Spring Cache is cleared, must Hibernate query PostgreSQL?"],
    ["Second-level hit","Spring miss · Hibernate L2 hit · 0 SELECTs","A fresh transaction finds cached entity state. Two clients now edit revision 0. Which revision survives?"],
    ["Commit and evict","204 then 412 · revision 1","After commit the old DTO is evicted. The stale precondition fails. Rollback leaves the original cache intact. Redis was tested separately."]],
  events:["One receipt, repeated messages","kafka",
    ["Commit intent","buyer / A · pending_dispatch = 1","Receipt and job commit together. Kafka acknowledges the publication. What if the relay stops before deleting the job?"],
    ["Restart relay","partition 0 · offsets 0 and 1","The job is published again. A consumer inserts one notification, then stops before committing offset 0. What repeats?"],
    ["Replay the effect","INSERT … ON CONFLICT DO NOTHING","On restart both copies hit the original key. One durable notification remains. Offset 2 now contains an invalid reference."],
    ["Quarantine","dead letter acknowledged · next offset 3","The fixture rejects the record twice, confirms the dead-letter write and advances. Partition 1 also has an offset 0. Offsets do not order partitions."]],
  metrics:["The missing SQL span","pool",
    ["Slow request","POST /receipts · no claim yet","Find the first unavailable resource. Is a row lock possible before this request gets a connection?"],
    ["Pool pressure","active 2 / maximum 2","Both leases are held. PostgreSQL has no statement from the waiting request. Which timeout applies?"],
    ["Checkout timeout","600 ms limit · HTTP 503","Acquisition fails before the claim. The configured deadline is a limit, not a latency percentile. What should happen when leases return?"],
    ["Recovery","release both → retry → 201","The same key succeeds after release. Compare active count, hold duration and checkout latency before resizing the pool."]],
  resilience:["The unavailable status service","client",
    ["First attempt","GET /status → 503","The read is repeatable. Predict the next two pauses for exponential backoff starting at 20 ms."],
    ["Transient recovery","20 ms → 503 → 40 ms → 200","The successful read took three calls. The next response is 400. Would a retry repair the command?"],
    ["Open circuit","400 stops · later three 503s open the breaker","A subsequent call returns unavailable without network work. What can re-establish service?"],
    ["Probe and limit","recovery probe 200 · competing request 429","One probe succeeded. In a separate slow-call exercise the one-slot bulkhead rejected the competing request locally."]],
  deployment:["Drain before restart","drain",
    ["Held request","POST /receipts · request admitted","A filter pauses the request. The application context starts closing. Should the server discard this in-flight command?"],
    ["Grace period","shutdown still pending after 150 ms","The drain budget leaves time for the active operation. Release the filter and predict the response."],
    ["Finish the write","201 · one receipt and one job","Add a nullable column and boot again against the same database. The client repeats its command."],
    ["Compatibility check","200 replay · pending jobs = 1","The original binary still reads the expanded schema. Different binaries and orchestrator routing require separate rollout tests."]],
  async:["A full dispatch queue","queue",
    ["Submit","caller transaction active · request ID set","One executor thread starts a job. Does it share the submitting transaction?"],
    ["Hold the worker","worker occupied · one queued task","The worker has its own thread. The only queue slot is full. Predict the third submission."],
    ["Reject work","TaskRejectedException","The third submission fails immediately. The caller cancels the queued future. What does cancellation prove?"],
    ["Release","synthetic-7 · worker transaction false","Only the correlation ID was carried across. The future reports cancellation. That alone cannot prove an external effect stopped."]],
  actuator:["A healthy process refusing traffic","health",
    ["Scope check","read scope → /actuator/metrics","Can a receipt reader inspect management metrics?"],
    ["Operations only","403 · operations scope required","An operator publishes REFUSING_TRAFFIC. Predict readiness and liveness independently."],
    ["Routing signal","readiness 503 · liveness 200","The process remains alive. Restarting it could increase pressure if a dependency failed. What restores admission?"],
    ["Recovery","ACCEPTING_TRAFFIC → readiness 200","An authorized probe sees recovery. This test changed Boot availability directly. Routing propagation was outside the fixture."]]
};
export default function IncidentTrace({topic}:{topic:string}){
  const [title,seed,...steps]=incidents[topic.slice(7)];
  const hash=location.hash;
  const saved=continuation();
  const [index,setIndex]=useState(saved?.hash===hash?saved.chapter??0:0);
  const [name,signal,reason]=steps[index];
  function move(n:number){
    setIndex(n);
    rememberChapter(hash,n);
  }
  return <section className="receipt-trace" aria-label="Incident walkthrough">
    <h2>{title}</h2>
    <small>Guided reconstruction from author tests · no live service</small>
    <div aria-live="polite">
      <h3>{index+1} / {incidentSteps} · {name}</h3>
      <pre>{signal}</pre><p>{reason}</p>
    </div>
    <div className="receipt-actions">
      <button disabled={!index} onClick={()=>move(index-1)}>Back</button>
      {index<steps.length-1?<button className="primary-btn" onClick={()=>move(index+1)}>Next event</button>:
        <a className="course-primary" href={withDetour("#learn/topic/"+topic+"/spring-boot35-ops-"+seed+"-write")}>Practice this incident →</a>}
      <button disabled={!index} onClick={()=>move(0)}>Reset</button>
    </div>
  </section>;
}
