// Edition 1. Never import this fixture module in a browser bundle.
export type Client = {
  title: string;
  brief: string;
  owner: string;
  data: string;
  api: string;
  target: string;
  tension: string;
  change: string;
  trace: string;
  check: string;
  transfer: string;
  labs?: string[];
  sql?: string;
};
export const clients: Record<string, Client> = {
 dispatch:{
 title:"Support escalation desk",brief:"Our agents repeat urgent requests and nobody knows which ones were handled. Make the desk dependable.",
 owner:"An agent escalates a ticket. A supervisor checks the durable outcome before paging the specialist.",
 data:"ticket,tenant,legacy_key,state\nT7,team-a,A,Open\nT9,team-b,C,Private",
 api:"GET /api/ticket and POST /api/escalate?n=N. Urgency is an integer from 1 to 3. T7 belongs to the current agent. Ticket history must survive a retry.",
 target:"One escalation per ticket. Reject unauthorized writes, keep a failed ticket open and show confirmation within two seconds under normal load.",
 tension:"Operations wants a single shift pilot. Security will not allow ticket disclosure across teams. No external messaging provider is available.",
 trace:"An agent sees an error just as the event store rejects a write. Use your own HTTP and database evidence to establish whether the case changed. Explain safe retry.",
 change:"Supervisors need automatic queue assignment without breaking existing escalation clients. Open the changed delivery for the contract.",
 check:"Compare the old service read with the latest committed ticket. A rolled back transaction alone cannot establish application compatibility.",
 transfer:"A second team now takes over escalations at shift change. Define authorization and replay tests for a transfer in flight."
 },
  inventory: {
    title: "Store stock reconciliation",
    brief:
      "The shop shows stock that the warehouse cannot ship. Can we trust the reserve button?",
    owner:
      "Warehouse lead compares the nightly supplier sheet with committed holds before dispatch.",
    data: "sku,available,revision\nA,30,0\n A ,30,0\nB,,4",
    api: "GET /stock?page=0 → {items,next}. POST /holds {sku,qty,revision,key} → 201 or 409. Retry the same intent after an unknown result.",
    target:
      "From two oversells per shift to zero. One hold per intent. Blank stock needs review. Show conflicts within 2 s.",
    tension:
      "Sales wants instant holds. Warehouse blocks stale writes. Pilot one depot by Friday with one engineer.",
    change:
      "A competing picker updates stock between read and reserve. The supplier also repeats the confirmation after a timeout. Keep old clients working.",
    trace:
      "10:01 GET A v0 30 • picker adjusts v1 • POST v0 409 • refresh • POST v1 key p9 201 response lost • retry key p10 201 • two holds",
    check:
      "Re-read on conflict and confirm new intent. Preserve the same key across an uncertain retry. Count holds and compare committed stock, then reconcile both receipts before releasing one.",
    transfer:
      "A theatre holds numbered seats for five minutes. Payment arrives just after expiry while a second customer reserves. Define the winner, refund and audit trail.",
    sql: "reserve",
    labs: ["desk-kit", "orm-stock", "web-checkout", "ui-receipts"],
  },
  receipts: {
    title: "Payment reconciliation",
    brief:
      "Finance sees more receipts than bank settlements. Help us close the day.",
    owner:
      "Cashier enters receipts. Finance joins the settlement export by merchant and external reference.",
    data: "merchant,ref,cents\nA,R1,1200\nA,R1,1200\nB,R1,800\nA,,500",
    api: "GET /receipts?page=0 → {items,next}. POST /receipts {ref,cents,key} → 201, 422 or 401. Session fixes the merchant.",
    target:
      "Reduce close from 40 to 10 minutes. A and B must each retain R1. No double credit. Quarantine unidentified money.",
    tension:
      "Finance wants every row today. Privacy forbids cross-merchant lookups. One sprint, no new vendor.",
    change:
      "The bank acknowledges late. A cashier may retry after losing a response or signing in again. Never expose the previous session’s rows.",
    trace:
      "17:20 POST A R1 key 7 committed • gateway 504 • POST A R1 key 8 committed • settlement A R1 once • B R1 once",
    check:
      "Find two credits within A only. Reconcile by scoped business reference, retain the retry key and verify a compensating entry. Clear rows on 401.",
    transfer:
      "Two clinics share invoice numbers. A partial refund arrives before its charge. Design an auditable pending queue and reconciliation test.",
    sql: "ledger",
    labs: ["desk-pay", "orm-import", "web-transactions", "ui-ledger"],
  },
  operations: {
    title: "Operations dashboard",
    brief:
      "Our shift supervisor says the totals jump. Give the team a dependable view.",
    owner:
      "Shift support pages through team receipts and sends a daily count to the regional lead.",
    data: '[{"id":"q1","cents":30},{"id":"q2","cents":"?"},{"id":"q1","cents":30}]',
    api: "GET /queue?cursor=X → {items,next}. 60 reads/minute. 429 includes Retry-After seconds. Only supervisors may export.",
    target:
      "Under 2 s per page at p95. Count each valid ID once, report rejects separately and never export partial totals as final.",
    tension:
      "Support wants all rows now. Ops permits only one read worker and a read-only pilot this week.",
    change:
      "Version 2 wraps items under data. Existing clients must keep reading v1. The export can no longer wait overnight.",
    trace:
      "09:00 v1 items=2 next=x • 09:01 v2 data.items=3 next=null • UI default [] • export marked complete with 2",
    check:
      "Validate both envelopes before advancing. Distinguish empty from invalid. Compare the export to distinct committed IDs and replay a mixed page sequence.",
    transfer:
      "Combine hourly sensor readings across time zones during a clock change. Specify the stable identity and a missing-page alarm.",
    sql: "ledger",
    labs: [
      "desk-pay",
      "orm-reconcile",
      "web-pagination",
      "ui-guard",
      "ui-ledger",
    ],
  },
  logistics: {
    title: "Shipment tracking",
    brief: "Delivered parcels sometimes go back on the truck.",
    owner: "Dispatch merges carrier webhooks into the tracking timeline.",
    data: "parcel,seq,state\nP7,4,delivered\nP7,3,transit",
    api: "POST /events {parcel,seq,state} → 202. Delivery order varies.",
    target: "No backward scan. Surface gaps in five minutes.",
    tension: "Carrier charges per poll. Dispatch needs freshness by Monday.",
    change: "Carrier restarts sequence numbers each day.",
    trace:
      "queue oldest=900s • delivered #4 then delayed transit #3 • UI transit",
    check:
      "Compare source day and sequence before applying. Backfill gaps, monitor queue age and replay in reverse.",
    transfer: "Handle a return trip using the same tracking code.",
  },
  support: {
    title: "Support triage",
    brief: "Can we answer policy tickets faster?",
    owner: "Agents search approved tenant articles before replying.",
    data: "ticket,team,query\nT1,A,refund\nT2,B,refund",
    api: "POST /draft {ticket,team} → {citation,reply}. POST /send requires agent approval.",
    target: "Cut draft time from 4 to 2 minutes. Zero unauthorized sends.",
    tension:
      "Support wants auto-send. Legal requires review within current staffing.",
    change: "One customer withdraws document consent.",
    trace:
      "A document removed • index hit A:7 • citation lookup 403 • draft ready",
    check:
      "Recheck permission before display and send. Remove index entries, route to an agent and test revocation.",
    transfer: "Triage multilingual tickets without exposing private notes.",
  },
  migration: {
    title: "Enterprise import",
    brief: "Move our accounts without losing history.",
    owner: "IT imports legacy IDs and finance verifies the balance.",
    data: "legacy,balance\n001,15\n1,4\n,7",
    api: "PUT /accounts/{legacy} {balance} → 200. IDs are opaque.",
    target: "Reconcile every cent, record rejects, rerun without drift.",
    tension: "Two-hour cutover. Finance vetoes destructive edits.",
    change: "Legacy writes continue during backfill.",
    trace: "read 001 and 1 • cast integer • upsert 1 twice • sum 4",
    check:
      "Preserve raw IDs, stage with a watermark and reconcile deltas before switching reads.",
    transfer: "Merge two branches that reuse employee IDs.",
  },
  billing: {
    title: "Subscription analytics",
    brief: "Renewal revenue disagrees with the ledger.",
    owner: "Analyst groups captured payments by local billing period.",
    data: "acct,utc,cents\nC,23:59,90\nC,00:01,-30",
    api: "GET /charges?after=X → {rows,next}. UTC timestamps, signed amounts.",
    target: "Monthly report within 60 s, including credits.",
    tension: "CFO needs local close. Platform cannot pause ingest.",
    change: "A region adopts a half-hour offset.",
    trace:
      "report 92 s • full scan 8M rows • date(created_at) filter • credits excluded",
    check:
      "Translate boundaries to UTC once. Compare range plans and include credits in signed totals.",
    transfer: "Backdate a prorated cancellation across two periods.",
  },
  search: {
    title: "Document assistance",
    brief: "Policy answers look plausible but disagree.",
    owner: "Editors publish versioned policies to a searchable index.",
    data: "doc,rev,days\nD,1,30\nD,2,14",
    api: "GET /search?q=X → {doc,rev,excerpt}[] within caller scope.",
    target: "Cite latest approved policy or abstain in under 3 s.",
    tension: "Editors need fast correction. No budget for complete reindexing.",
    change: "Different policies now apply by region.",
    trace: "publish rev2 • cache hit D rev1 age=8h • answer 30 days",
    check:
      "Scope cache by policy version and region. Invalidate on publication and verify citations against origin.",
    transfer: "Serve archived policy as of a historical purchase.",
  },
  orders: {
    title: "Order incident",
    brief: "Paid orders disappear at peak.",
    owner: "Fulfilment matches accepted payments to dispatch jobs.",
    data: "order,paid,job\nO1,Y,\nO2,Y,J2",
    api: "POST /jobs {order} → 202. GET /jobs/{order} → 404 or 200.",
    target: "Find every orphan within 5 minutes. One dispatch each.",
    tension:
      "Warehouse cannot stop shipping during repairs. Peak starts in one hour.",
    change: "Courier becomes unavailable for 30 minutes.",
    trace: "payment commit O1 • jobs 503 • no retry record • dashboard healthy",
    check:
      "Keep durable pending work, reconcile before replay, alert on oldest paid order without a job.",
    transfer: "Recover a missing cancellation during split shipment.",
  },
  sync: {
    title: "Partner synchronization",
    brief: "The CRM and warehouse disagree about pickups.",
    owner: "Integration owner mirrors partner changes into CRM.",
    data: "cursor,id,status\nx,P,ready\ny,Q,held",
    api: "GET /updates?cursor=x → {rows,next}. PUT /crm/{id} → 204 or 403.",
    target: "Under 10 minutes lag with a trace for every row.",
    tension:
      "Partner caps reads at ten per minute. Sales needs same-day launch.",
    change: "Write permission splits by location.",
    trace: "cursor y stored • PUT Q 403 • restart from y • Q missing",
    check:
      "Persist unresolved rows before cursor advance. Restore narrow grants and replay only unresolved updates.",
    transfer:
      "Resolve simultaneous edits in both systems without losing history.",
  },
};
