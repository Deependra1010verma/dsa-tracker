import { withDetour } from "../continuation";

const path = [
  ["lld:requirements", "Name the inventory invariant", "Model one hold, its owner and expiry. Use a small class and one guarded state transition while there is one process."],
  ["db:locks", "Protect the invariant in storage", "Two service instances no longer share a lock. Guard the transition with a database constraint, conditional update or transaction and race two claims."],
  ["spring:idempotency", "Make retry outcomes recoverable", "Distinguish a refused command from a lost response. Persist the stable request key, request fingerprint and outcome with the receipt."],
  ["hld:estimation", "Make a capacity estimate", "Calculate peak demand and database writes before adding replicas. Keep the authoritative claim on its owner and put read caching behind a freshness promise."],
  ["devops:release", "Promote and observe one release", "Check the tested artifact and data compatibility. Compare candidate and baseline errors, probe results and queue age before advancing traffic."],
  ["devops:incident", "Reconcile after a failure", "Find the request, committed row and delivery record. Confirm service and backlog recovery at expected traffic before closing the incident."],
] as const;

export default function EngineeringJourney() {
  return <details>
    <summary>From a local hold to an operated service</summary>
    <ol>{path.map(([topic, title, detail])=>
      <li key={topic}><a href={withDetour("#learn/topic/"+topic+"/overview")}>{title}</a><p>{detail}</p></li>
    )}</ol>
    <p><a href="#career/projects/receipts">Receipt project milestones</a></p>
  </details>;
}
