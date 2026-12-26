import {newProfile,newSpec,type Spec,type Milestone} from "./studio.js";

export const receiptProfile=()=>({
  ...newProfile(),name:"Receipt service",
  objective:"Accept a payment record once and show the right receipt to its owner, even after retries.",
  users:"Two merchants, their support desk and an operations engineer",
  stack:"Java 21 · PostgreSQL · Hibernate · Spring Boot · Kafka",
  problem:"A client times out after submitting A for 100 cents. Support cannot tell a lost response from a lost payment or a delayed notification.",
  requirements:"Use synthetic records only. Carry the same owner and reference through intake, storage, API and dispatch. Document your own results separately from the reference fixtures.",
  skills:["java:receiptbatch","db:constraints","hibernate:orm-interview","spring:spring-interview"]
});

type Row=[name:string,goal:string,deliverable:string,criterion:string,verify:string,task:string,topic:string,step:string,lab?:Spec["labs"][number]];
export const receiptRoadmap:Row[]=[
  ["Agree on business rules","Separate accepting a receipt from charging a card or sending an email.","Decision table for buyer and other",
    "A at 100 cents is accepted for each owner. A repeat by buyer changes nothing. A at 101 for buyer is a conflict.",
    "Ask the merchant how long retries remain valid and what support may disclose. Record the assumptions.",
    "Trace new, replay, conflict and invalid input.","spring:idempotency","concept"],
  ["Implement Java intake","Turn ordered lines into valid commands before claiming any key.","Parser, sender port and fake",
    "A,0 then A,100 accepts the second line. Preserve input order with two workers even if completion reverses.",
    "Run the bounded batch and conflicting replay exercises. Explain the difference between the first batch ID and the later tenant-scoped identity.",
    "Test malformed rows, duplicates and sender failure.","java:receiptbatch","concept"],
  ["Design the database migration","Move duplicate prevention from process memory into the database.","Migration and rollback plan",
    "A unique owner and ref pair protects each receipt. Reject nonpositive cents and orphan jobs. Both writes roll back together.",
    "Apply the schema to an empty database. Run the SQL import twice, then inspect rows from a second connection.",
    "Map the numeric staging tenants to authenticated owners explicitly.","db:db-interview","sql-pg17-db-interview-1-write"],
  ["Map the repository","Keep entity lifecycle inside a transaction and return a projection.","Mapping and query budget",
    "Reload in a fresh session. The tenant key selects only its own row. A list needs no query per row.",
    "Compare the ORM lab’s embedded key with the service’s IdClass. Count statements during serialization.",
    "Model ownership and reproduce an N+1 read.","hibernate:orm-interview","orm-orm66-import-write","report"],
  ["Publish a REST contract","Connect the controller to the repository through one service boundary.","Request and response examples",
    "POST /receipts returns 201 and Location. GET /receipts/A returns a DTO. A filtered list uses stable tenant-local ordering.",
    "Replay with identical data for 200. Assert 409 on an altered amount. Check two page boundaries.",
    "Specify fields, status codes and compatibility rules.","spring:spring-interview","request"],
  ["Reject bad requests","Distinguish unreadable input, invalid values and domain conflicts.","Error matrix and MVC slice",
    "Malformed JSON and zero cents produce different 400 codes. Neither invokes the service.",
    "Check missing ref, invalid characters, valid positive cents and a missing receipt. Keep internals out of responses.",
    "Define the HTTP subset of the batch format, including reference length and casing.","spring:validation","concept"],
  ["Enforce ownership","Derive identity from the authenticated request before reading cached or persisted data.","Authorization matrix",
    "Missing credentials fail. A reader cannot edit. Another tenant cannot inspect buyer’s receipt or review.",
    "Warm the cache as buyer then retry as other. Check denial and unchanged rows. Test session CSRF separately.",
    "Compare the session and bearer request paths.","spring:security-filters","incident","access"],
  ["Race the writers","Make creation and dispatch intent atomic across concurrent requests.","Two-session test and failure timeline",
    "Two equal requests return 201 and 200 with one receipt and one job. A failed outbox insert rolls back creation. Later broker failure leaves the job pending.",
    "Pause a worker before commit. Race a retry and repeat after rollback. Check what a different connection can see.",
    "Show why a successful flush can still end in a failed commit.","spring:transactions","explore","rollback"],
  ["Protect cached reviews","Allow versioned edits without changing the original creation fingerprint.","Cache and precondition tests",
    "Two If-Match edits at revision 0 produce one 204 and one 412. The next read shows revision 1.",
    "Measure cold, warm and second-level reads. Rehearse a rollback and a late cache fill.",
    "Document eviction timing and the single-node limitation.","spring:cache","incident"],
  ["Deliver one notification","Recover interrupted delivery without losing the receipt.","Outbox, consumer and reconciliation record",
    "A repeated event leaves one durable notification. A malformed event reaches quarantine before the checkpoint advances.",
    "Stop after publish and again before committing the offset. Compare pending, delivered and unexplained keys.",
    "Identify where an external email could still repeat.","spring:events","incident","relay"],
  ["Test across boundaries","Separate pure policy tests, MVC rejection and database-backed assertions.","Repeatable test report",
    "A fresh database passes creation, tenant denial, concurrent retries and rollback. Run twice without state leakage.",
    "Record commands, synthetic seed, observed statuses and stored rows. Distinguish a skipped test from a passing one.",
    "Compare the fake sender with a full HTTP and SQL test.","spring:integration-tests","concept","replay"],
  ["Investigate production incidents","Explain a failure from evidence before choosing a repair.","Incident reports and customer update",
    "For each investigation record diagnosis, evidence, correction, trade-off and a failing-then-passing regression check.",
    "Compare checkout time with SQL duration and downstream spans. Give support a confirmed fact, uncertainty and next update.",
    "Work through the incident list and identify one assumption to reverse.","spring:metrics","incident","surge"],
  ["Rehearse release and recovery","Demonstrate a reversible rollout without deploying a service.","Runbook, rollback conditions and handover",
    "A held creation finishes during drain. Replay after an additive migration returns the original result with no new job.",
    "List old-reader and old-writer checks, readiness, cleanup budget and stop conditions. Defend a decision and its alternative.",
    "Separate same-binary restart evidence from an untested multi-version rollout.","spring:deployment","incident","rollout"]
];
export function receiptStages(){
  const ids=receiptRoadmap.map(()=>crypto.randomUUID());
  return receiptRoadmap.map(([name,objective,deliverable,criterion,verify,task,topic,,lab],i)=>({
    id:ids[i],spec:{...newSpec(),name,objective,deliverable,criterion,verify,
      outcome:"Hand off the "+deliverable.toLowerCase()+" with one unresolved risk.",
      prerequisites:i?receiptRoadmap[i-1][0]:"Use the synthetic buyer and other accounts. No customer data.",
      skills:[topic],labs:lab?[lab]:[],depends:i?[ids[i-1]]:[],
      tasks:[task,"Record the expected and observed result in a private artifact."].map(title=>({id:crypto.randomUUID(),title,done:false}))}
  }));
}
export function receiptIndex(m:Milestone){
  const source=m.edits[0]?.value;
  return receiptRoadmap.findIndex(r=>r[0]===source?.name && r[1]===source.objective);
}
export const investigations=[
  ["Duplicate request","A mobile timeout is followed by two success responses. Count committed jobs before calling this a double charge.","spring:idempotency/explore"],
  ["Slow endpoint","The list is fast for one receipt but becomes 101 SELECTs for 100 rows. Is the serializer traversing a collection?","hibernate:n-plus-one/concept"],
  ["Pool exhaustion","The API returns 503 after 600 ms. No claim statement appears for the waiting request.","spring:metrics/incident"],
  ["Stale cache","A delayed read publishes revision 0 after the editor confirmed revision 1.","spring:cache/incident"],
  ["Rollback failure","A service throws but a stock change survives. Trace the caller and proxy.","spring:transactions/explore"],
  ["Concurrent inventory","Two operators reserve the final unit. Both saw one available before writing.","db:conditional-update/concept"],
  ["Unavailable provider","Repeated 503 responses consume the request budget and slow unrelated calls.","spring:resilience/incident"],
  ["Duplicate delivery","A relay stops after broker acknowledgement. A customer sees two messages for A.","spring:events/incident"],
  ["Failed replay","The consumer cannot process offset 2. A later event for the same key is waiting.","spring:events/spring-boot35-ops-poison-debug"],
  ["Failed rollout","The new schema works on a fresh install. Old writers now fail after rollback.","spring:deployment/incident"],
  ["Pending publication","Checkout returned 201. A pending event remains after a 503 and the broker lists its ID once.","spring:events/incident"],
  ["Queue backlog","Two workers are busy. Waiting jobs grow even though database reads stay fast.","spring:async/incident"],
  ["Partial outage","Stock reads work. Quotes still come from fallback after the provider recovers.","spring:resilience/incident"],
  ["Unexpected permission","After team-a opens a receipt, team-b can read the same response.","spring:security-testing/spring-boot35-ops-owner-debug"],
  ["Missing notification","Three orders are paid. Only two notification keys exist after replay.","spring:events/incident"]
] as const;


// Append in the historical order. Existing saved reports use stable incident indexes.
export const incidentPractice=[
 ["bug-idempotency","Same key ka committed effect gino.","Compare the original receipt and pending jobs before retrying.","We are checking whether the repeated confirmation represents another charge.","Group by tenant and request key. Two responses with one debit indicate replay. If both committed, enforce uniqueness in the debit transaction and race the retries."],
 ["bug-fanout","Rows badha kar SELECT count dekho.","Can a fetch plan change the query slope without changing page size?","We are measuring why larger lists take longer.","Trace statements by parent ID. Repeated child loads indicate N+1. Fetch children for a bounded page of IDs and assert query counts and page size together."],
 ["bug-pool","Checkout wait ko query time se alag rakho.","Compare active leases with queued work before increasing capacity.","Some requests could not start. We are checking available connections.","Check active leases and acquisition waits. If all leases span remote calls, move those calls outside transactions. Saturate again and confirm the pool drains."],
 ["bug-redis","Commit aur refill ka order dekho.","Which revision was cached after the write?","A displayed value may be old. We are comparing it with the saved value.","Compare commit and fill revisions. A late reader can repopulate an evicted key. Reject older revisions atomically and rerun with the delayed reader."],
 ["bug-transactions","Response aur commit ko alag check karo.","Did the exception cross the transaction boundary?","We are checking whether a failed request changed your balance.","Check transaction boundaries and exception handling. A caught failure may commit. Propagate it or mark rollback and assert both stock and outbox are unchanged."],
 ["bug-edits","Dono writes ek hi revision pe the kya?","Which database condition admits just one winner?","We are reconciling reservations against available units.","Check affected rows. Separate reads can admit two writers. Guard the decrement by available stock and race the last unit again."],
 ["bug-client","Timeout ke baad remote result unknown hai.","Which retry can amplify an outage?","The provider is slow. Please check order status before retrying.","Trace call duration and retry count. Nested retries amplify a timeout. Bound the total deadline and verify other requests still complete under delay."],
 ["bug-kafka","Offset alag ho sakta hai, business ID same.","Which durable key survives a consumer restart?","We are checking repeated messages against completed orders.","Compare event IDs across offsets. A lost acknowledgement permits redelivery. Commit the effect and unique event key together before acknowledging and replay twice."],
 ["bug-poison","Bad record ko isolate karo.","When can the consumer safely advance its checkpoint?","A delayed update is being reviewed before replay.","Inspect the failed payload and partition. A permanent error can block progress. Quarantine durably after bounded attempts and verify later records and ordering policy."],
 ["bug-drain","Old aur new client ka result compare karo.","Can the previous version still read a new write?","We are checking compatibility before restoring traffic.","Rehearse an old insert against the new schema. A required field can break older writers. Expand with a compatible default and verify rollback before contraction."],
 ["bug-events","Send aur acknowledgement ka gap dekho.","Which keys can a relay safely republish?","The order was recorded. Confirmation may be delayed.","Match the broker ID against pending rows. A lost send acknowledgement leaves work pending. Retry with the same key and verify one effect after two deliveries."],
 ["bug-queue","Arrival aur completion rate compare karo.","What happens at the admission limit?","Some requests are waiting. We are reducing new background work.","Compare admissions, completions and pending count. Sustained overload grows the queue. Bound admission and verify rejection plus recovery when workers resume."],
 ["bug-resilience","Probe ka result normal traffic se alag dekho.","Which half-open request can safely restore service?","Quotes are temporarily using backup data.","Inspect breaker state and probe outcomes. Fallback alone can hide recovery. Allow a bounded half-open probe and verify normal traffic resumes on success."],
 ["bug-owner","Identity aur cache key dono check karo.","How do you deny access on a cache hit?","We are investigating an access discrepancy and checking its scope.","Repeat with cold and warm keys. A shared key can bypass an owner check. Authorize before lookup and verify tenant isolation on both paths."],
 ["web-checkout","Paid aur notified IDs ka difference nikalo.","Can replay reach a missing ID without repeating earlier effects?","We are reconciling missing confirmations against saved receipts.","Join paid IDs to outbox and notification keys. An early checkpoint can skip a failed write. Reconcile missing IDs through an idempotent consumer and repeat the sweep."]
] as const;
