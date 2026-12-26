// Private, immutable edition. Decision indices are durable journal data.
// Only the projection in defense.ts may disclose an active scenario.
import type { Lab } from "../engineering/contract.js";
type Branch = [
  choice: string,
  rationale: string,
  follow: string,
  hint: string,
  comparison: string,
];
export type Case = {
  area: string;
  stem: string;
  hint: string;
  branches: [Branch, Branch, Branch];
  miss: number;
  repair: string;
  lab?: Lab;
  discussion?: boolean;
};

export const cases: Record<string, Case> = {
  "java:atomicity": {
    area: "Java & Spring Boot",
    lab: "counter",
    stem: "A singleton Spring service has one Java counter shared by two request threads in one JVM. Each accepted request must return a distinct next integer. Start at 7 and ignore overflow. Which change would you ship? Trace two overlapping calls.",
    hint: "Separate visibility from the read, addition and write. Identify the one instant each caller takes its number.",
    miss: 1,
    branches: [
      [
        "AtomicInteger.incrementAndGet on the shared counter",
        "A single atomic increment assigns 8 and 9 in some order. Response delivery can still be reversed.",
        "A dashboard now needs the returned number and a matching last-caller ID. Can a separate volatile ID preserve that pair? Give an interleaving and a repair.",
        "Pause one thread between its two writes.",
        "A increments to 8, B to 9, B writes its ID, then A writes its ID. The pair (9,A) is wrong. Publish one immutable pair with a CAS loop or lock all reads and writes together. CAS retries must avoid side effects.",
      ],
      [
        "Make the int volatile and return ++count",
        "Both callers can read 7, compute 8 and publish 8. Visibility alone leaves the increment split.",
        "A teammate replaces ++count with get followed by set on an AtomicInteger. Construct the smallest failing trace and specify the necessary atomic operation.",
        "Two individually safe operations may interleave.",
        "Both gets return 7 and both sets store 8. Use incrementAndGet or a lock covering the whole update. An atomic read followed by an atomic write still has a gap.",
      ],
      [
        "Synchronize the whole increment on this shared service",
        "One shared monitor serializes the increment. A slow operation inside it would also block other callers.",
        "A second JVM now serves the same sequence. Can both services still return 8? Give a shared allocator and discuss what happens on a retry.",
        "Identify the scope of the monitor.",
        "Each JVM owns a different monitor and can issue 8. A database sequence gives distinct numbers but can leave gaps. For stable retries persist the request identity and allocated result together.",
      ],
    ],
    repair:
      "Draw two caller timelines and circle the operation that assigns a unique number.",
  },
  "db:conditional-update": {
    area: "SQL & transactions",
    lab: "replay",
    stem: "One committed row has available = 1. Two transactions want one seat each. Assume locking READ COMMITTED, fresh predicate checks after waiting, and no other writers. Which protocol prevents overselling? Explain what each caller observes before reporting success.",
    hint: "Which statement decides who won? Trace the waiter after the first commit.",
    miss: 2,
    branches: [
      [
        "UPDATE with available > 0, decrement and check affected rows",
        "The first update affects one row. After it commits the other predicate fails and affects zero. Report a win only after commit.",
        "Each booking now needs one seat on each of two legs. The first decrement succeeds and the second affects zero. What must happen before replying?",
        "State the transaction boundary and the order of row acquisition.",
        "Roll back both decrements in one transaction on any zero count. Acquire legs in stable order to reduce deadlock risk and retry a deadlock victim as a whole.",
      ],
      [
        "SELECT FOR UPDATE, check and decrement in the same transaction",
        "A locking read holds the row. After commit the waiter sees zero and declines. This adds a read and can lengthen contention.",
        "The client times out after commit and repeats the booking when stock has been replenished. Does the lock identify the retry?",
        "Separate serial execution from duplicate detection.",
        "The second transaction can acquire the lock and book again. A unique request key and stored result in the booking transaction let retries return the same outcome. Reject the same key with different intent.",
      ],
      [
        "Read without locking, then write the computed value if the read was positive",
        "Both transactions can read one and independently write zero. The final count hides two reported bookings.",
        "The count now has a CHECK constraint requiring a nonnegative value. Does it catch the stale absolute write? Show the final row and explain an alternative.",
        "Both transactions can write a legal value.",
        "Both writes store zero so the constraint passes. Guard the update with a version predicate and verify the row count or hold a row lock across the read and write.",
      ],
    ],
    repair:
      "Trace read, wait, update count and commit for two transactions. Write down the losing response.",
  },
  "net:timeouts": {
    area: "CS fundamentals · networks",
    lab: "replay",
    stem: "A client posts a loan request. The connection closes before an HTTP response arrives. Duplicate loans are possible, and the service supports lookup by client request ID and atomic deduplication for 24 hours. Pick a next step and explain two possible server histories.",
    hint: "A missing reply is evidence about what the client observed. What might already be durable?",
    miss: 0,
    branches: [
      [
        "Assume rollback and retry with a fresh request ID",
        "The original may have committed before the reply was lost. A fresh ID permits a second loan.",
        "TCP acknowledged the request bytes before the disconnect. Does that prove either outcome? Explain where each acknowledgement originates.",
        "Separate the transport endpoint from the storage engine.",
        "TCP acknowledgement covers byte receipt by the peer stack. The process may fail before commit or lose a reply afterwards. Resolve by the original request ID.",
      ],
      [
        "Check the original ID and keep unresolved work pending",
        "Lookup can confirm a committed result. A missing record can also mean work is still in flight.",
        "Lookup uses a lagging read replica and returns missing. How can you give the user an honest status and converge?",
        "A stale read cannot exclude a newer write.",
        "Show pending, reconcile against the writer or poll with bounded backoff. A same-ID retry is safe only while the stated atomic deduplication guarantee applies.",
      ],
      [
        "Retry the identical request with the original ID inside the window",
        "The contract allows an identical replay within 24 hours. Bound attempts and reconcile an in-flight result.",
        "The client comes back online after 30 hours. Which guarantee disappeared and what should the workflow do?",
        "Compare elapsed time with retention.",
        "The key may have expired. Check durable business records or escalate an unresolved result for review before issuing anything new. Longer retention trades storage for a larger retry window.",
      ],
    ],
    repair:
      "Sketch failure before commit and loss after commit. Give a recovery action valid in both traces.",
  },
  "dsa:paths": {
    area: "DSA · shortest paths",
    stem: "Directed edges are S→A (5), S→B (1), B→A (1), A→T (1), B→T (9). You need minimum cost from S to T. How will you solve it? Trace the winning path and defend the invariant and running time.",
    hint: "Compare the fewest edges to the least total weight. Check whether a topological order exists.",
    miss: 1,
    branches: [
      [
        "Dijkstra with a minimum priority queue",
        "Nonnegative costs justify finalizing a minimum-distance vertex. S→B→A→T costs 3. With an indexed binary heap the bound is O((V+E) log V).",
        "Change S→A to 0 and B→A to −3. Which finalized distance can now be wrong? Give a correct algorithm and cost.",
        "Trace A before processing B and compare a later relaxation.",
        "A may be finalized at 0 before B improves it to −2. The optimal T costs −1. The graph is still a DAG so topological relaxation takes O(V+E). Bellman–Ford also works in O(VE).",
      ],
      [
        "BFS with permanent marking on discovery",
        "BFS minimizes hops. The two-edge paths cost 6 and 10, both worse than the three-edge path costing 3.",
        "Weights now belong to {0,1}. Explain why permanent marking still fails and how a deque changes the invariant.",
        "Use a direct edge of weight one and two zero edges.",
        "S→A (1), S→B (0), B→A (0) defeats marking A on discovery. Relax improving distances, push zero-cost improvements to the front and unit-cost ones to the back. Process in distance order for O(V+E).",
      ],
      [
        "Relax edges in topological order",
        "S,B,A,T is a valid order. All predecessors contribute before a vertex is processed. The result is 3 in O(V+E).",
        "Add T→B with cost 1. Which proof fails? Explain why a different algorithm still returns a finite result.",
        "Check both acyclicity and edge signs.",
        "B→A→T→B is a cycle, invalidating topological order. All costs remain positive so Dijkstra applies. No shortest path benefits from traversing this cycle and T remains at 3.",
      ],
    ],
    repair:
      "Compare a two-hop route with a cheaper three-hop route, then change one weight and recheck the proof.",
  },
  "hld:queues": {
    area: "System design · delivery",
    lab: "relay",
    stem: "A queue delivers at least once. A worker adds a credit to a SQL account. It can crash between commit and acknowledgement. Choose a design for one durable credit per stable event ID without losing accepted work. Defend a failure timeline.",
    hint: "Put the crash immediately before and after commit. Which state survives with the credit?",
    miss: 2,
    branches: [
      [
        "Insert a unique inbox ID and update the balance in one transaction, then acknowledge",
        "The unique insert gates the credit. Redelivery after commit observes a duplicate and skips the update. Rollback discards both.",
        "The worker must now email a receipt. Can it send inside that transaction and preserve the guarantee?",
        "Identify which system participates in rollback.",
        "A sent email survives database rollback. Commit a receipt intent in an outbox with the credit. Retry delivery separately and use recipient-side deduplication if available. Do not promise exactly one email without it.",
      ],
      [
        "Store each credit as one immutable ledger row keyed by event ID and sum the ledger",
        "Uniqueness makes replay harmless for identical events. Acknowledgement follows commit. Summing on demand may cost more.",
        "Reads now require a fast balance projection. How do you prevent double counting when projection updates retry?",
        "Choose a single boundary for projection state and the event checkpoint.",
        "Maintain balance only for a newly inserted ledger row in that transaction, or atomically record applied IDs with asynchronous projection updates. The latter allows lag and needs reconciliation.",
      ],
      [
        "Acknowledge before updating the account to suppress duplicates",
        "A crash after acknowledgement and before commit can lose the credit permanently.",
        "Move acknowledgement to just after commit, with no duplicate check. What can still go wrong and how would you test the fix?",
        "Inject a crash between those two steps.",
        "The broker may redeliver a committed event. Persist a unique ID atomically with the credit. Replay twice across the injected crash and assert a single balance change plus eventual acknowledgement.",
      ],
    ],
    repair:
      "Build a crash table for receive, durable change and acknowledgement. State what a retry sees.",
  },
  "project:incident": {
    area: "Project · debugging",
    lab: "merge",
    discussion: true,
    stem: "A clean merge is followed by a failing integration test. You must explain your contribution without overstating causality. Choose an opening and give a concrete investigation in English. Use a fictional example if needed.",
    hint: "Separate observations, hypotheses, your actions and the check that could disprove your claim.",
    miss: 1,
    branches: [
      [
        "Reproduce the failure and compare both parents under the same fixture",
        "A controlled comparison can isolate an interaction. State your own action and any remaining confounder.",
        "Both parents pass and the merge fails only in CI. Which variable would you hold fixed first and how would you report uncertainty?",
        "Name one environment difference and its control.",
        "For example, pin the CI runtime and dependencies, then replay each revision on that image. A changed outcome narrows the cause. Report the observation separately from attribution.",
      ],
      [
        "Treat a clean textual merge as proof that integration is safe",
        "A clean text merge says nothing about semantic compatibility. A caller and a changed contract can combine incorrectly.",
        "Give an example of two green branches that fail together and propose the smallest regression check.",
        "Change an interface on one branch and add a client on the other.",
        "One branch changes a method signature and all existing calls. Another adds a new call using the old signature. Compile the merge and test the changed contract. Attribute only work you actually performed.",
      ],
      [
        "Start from the failing assertion and trace the changed contract",
        "A failing assertion gives a concrete starting point. Testing the proposed mechanism matters more than claiming credit.",
        "The fix changes the test expectation and production behavior together. How would you show the test can detect a real regression?",
        "Use a known failing version and an agreed requirement.",
        "Establish the expected contract independently. Run the same regression against the old and corrected code and explain the observed difference. Report what that check does not cover.",
      ],
    ],
    repair:
      "Give a one-minute explanation with one observation, one action of yours, a control and a remaining limitation.",
  },
  "behavior:conflict": {
    area: "Behavior · technical disagreement",
    lab: "rollout",
    discussion: true,
    stem: "A teammate wants an immediate schema change. Old readers may still be running. You have one minute to explain your response in English. Choose a starting point and describe the disagreement, your action and evidence you would seek.",
    hint: "State the other person's constraint fairly and name a result that would change your position.",
    miss: 0,
    branches: [
      [
        "Approve immediately because the newest client passed",
        "The stated evidence leaves older readers untested. Explain how you would acknowledge urgency while checking compatibility.",
        "An old reader now fails in staging. What do you tell the release lead and what specific condition would reopen the release?",
        "Separate the known failure from the possible impact.",
        "Describe the failing reader and input, propose holding the incompatible change or shipping a compatible form, identify the decision owner and agree on a passing mixed-version test.",
      ],
      [
        "Propose a mixed-version test and agree on a release gate",
        "This turns a disagreement into a testable decision. Acknowledge the delivery deadline and specify who decides.",
        "The test passes but some readers are unaccounted for. What evidence is still missing and how would you negotiate scope?",
        "Distinguish the sample from fleet coverage.",
        "Explain the coverage gap, check an inventory or telemetry, and propose a staged compatible change with a rollback owner. State residual uncertainty.",
      ],
      [
        "Offer a backward-compatible transition with an agreed retirement date",
        "A staged option balances urgency and compatibility. Retirement must depend on observed migration as well as time.",
        "The date arrives and one team cannot migrate. Explain a trade-off and escalation without assigning blame.",
        "Name a concrete cost of extension and the risk of removal.",
        "Describe support cost, affected readers and the consequence of removal. Negotiate a bounded extension or isolation plan with named responsibilities and a new evidence check.",
      ],
    ],
    repair:
      "Rehearse the competing priority, a decision criterion, your own action and what you would do if the evidence changed.",
  },
  "spring:transactions": {
    "area": "Spring \u00b7 transaction boundaries",
    "stem": "A proxied Spring bean has a nontransactional import method calling its own annotated save method. Each row needs a distinct transaction, even inside an outer transaction. Choose a boundary.",
    "hint": "Draw the caller and interceptor for one row.",
    "repair": "Sketch two rows, one failed commit and the outer rollback.",
    "miss": 1,
    "branches": [
      [
        "Call a separate proxied bean with REQUIRES_NEW",
        "The interceptor suspends any existing transaction for each call.",
        "What if every worker holds an outer connection and the pool is full?",
        "Count available leases.",
        "Workers can starve waiting for inner connections. Remove the outer scope if possible or budget spare capacity and bound concurrency."
      ],
      [
        "Keep the self-call and add REQUIRES_NEW",
        "The direct call bypasses the proxy, so the propagation rule never runs.",
        "Why did a transactional test still roll back both rows?",
        "Inspect the test boundary.",
        "Both joined the test transaction. Test through the proxy without the test wrapper and verify committed rows from a fresh transaction."
      ],
      [
        "Execute each row with a REQUIRES_NEW TransactionTemplate",
        "An explicit template creates the boundary even without proxied self-invocation.",
        "The callback catches an invalid row after its first insert. How do you prevent partial commit?",
        "Check how the callback exits.",
        "Mark rollback-only or propagate a runtime exception and handle it outside the template. Verify no partial row remains."
      ]
    ]
  },
  "lld:reservation": {
    "area": "Low-level design \u00b7 reservations",
    "stem": "Two callers race to hold the same seat in one process. A hold must have exactly one owner. Choose a design and trace both callers.",
    "hint": "Find the instant ownership changes.",
    "repair": "Draw the hold, expiry and release transitions with ownership checks.",
    "miss": 1,
    "branches": [
      [
        "Serialize commands through one seat actor",
        "A single mailbox orders transitions if handlers finish the state change before yielding.",
        "A delayed release arrives after a new hold. What must the command carry?",
        "Seat identity can outlive a hold.",
        "Compare a unique hold token with the current token before release. Ignore a stale release."
      ],
      [
        "Read availability then set the owner in separate synchronized methods",
        "Both reads can observe free before either write.",
        "Can a volatile owner alone fix that trace?",
        "Separate visibility and atomicity.",
        "Visibility cannot combine two calls. Check and install the hold under one lock."
      ],
      [
        "Use compare-and-set from free to an immutable hold",
        "Only one transition from the same free state succeeds.",
        "Two adjacent seats must now be acquired together. What changes?",
        "Consider an observer between two updates.",
        "Use one aggregate state transition or lock both seats in stable order before checking and updating either."
      ]
    ]
  },
  "os:deadlock": {
    "area": "Operating systems \u00b7 deadlock",
    "stem": "Two workers need both mutexes A and B. One takes A first, the other takes B first. Prevent circular wait and explain why.",
    "hint": "Draw a wait-for cycle.",
    "repair": "Trace the two acquisitions, cancellation path and release order.",
    "miss": 1,
    "branches": [
      [
        "Require ascending lock IDs everywhere",
        "Every wait edge between held and requested locks increases in rank.",
        "What if two resources have equal ranks?",
        "Check the tie rule.",
        "Use a stable unique tie-breaker shared by all callers. A local argument order can restore the cycle."
      ],
      [
        "Sleep briefly before taking the second lock",
        "Timing changes do not rule out both workers holding their first lock.",
        "Would priority scheduling remove the cycle?",
        "Can the highest priority worker run while blocked?",
        "Neither blocked worker can release its lock simply by gaining priority. Break circular wait with a global order."
      ],
      [
        "Use try-lock for the second and release the first on failure",
        "No worker blocks while retaining its first lock waiting for the second.",
        "Both workers retry in sync forever. Name the failure and a mitigation.",
        "They are running but not finishing.",
        "This is livelock. Jitter can help but gives no hard guarantee. A fair coordinator can serialize acquisition."
      ]
    ]
  },
  "frontend:focus": {
    "area": "Frontend · Returning keyboard focus",
    "stem": "A shipping dialog can close by Escape or by confirming. The customer navigates only by keyboard. Choose how to move focus and demonstrate the result.",
    "miss": 1,
    "hint": "The action has not completed.",
    "repair": "Record the focus sequence before and after keyboard dismissal and restore a stable target.",
    "branches": [
      [
        "Use a modal dialog and restore its trigger",
        "The user can continue where they opened it.",
        "The trigger disappears after confirmation. Where should focus go?",
        "Choose a surviving logical neighbor.",
        "Move to the updated order heading or the next useful action and announce the result."
      ],
      [
        "Hide the dialog and let the document find focus",
        "The next Tab may restart at the page header.",
        "Tab starts over after every save. How can you reproduce it?",
        "Follow the active element.",
        "Record the focus sequence before and after keyboard dismissal and restore a stable target."
      ],
      [
        "Track a return target and the next workflow action",
        "An explicit destination handles destructive changes.",
        "Validation rejects the form. Should you return focus?",
        "The action has not completed.",
        "Keep the dialog open and direct focus to the invalid field with an associated explanation."
      ]
    ]
  },
  "frontend:testing": {
    "area": "Frontend · Regression tests",
    "stem": "A reconnect can duplicate feed events. The initial request sometimes fails. Which test would you choose to guard the customer workflow?",
    "miss": 0,
    "hint": "Hold the failure response.",
    "repair": "Reconnect and deliver one event, then assert one increment and one announcement.",
    "branches": [
      [
        "Snapshot a successful first render",
        "The component can leak listeners while producing that snapshot.",
        "Which user action exposes the leak?",
        "Change the connection first.",
        "Reconnect and deliver one event, then assert one increment and one announcement."
      ],
      [
        "Drive retry, reconnect and delivery through accessible controls",
        "Observable transitions cover both the failure and cleanup paths.",
        "How could a test pass despite a broken retry?",
        "Hold the failure response.",
        "Require the error state before retrying and verify the subsequent success comes from a new request."
      ],
      [
        "Test unmount and remount with a controlled feed",
        "A deterministic event distinguishes live from detached subscriptions.",
        "The first completion arrives late. What should remain visible?",
        "Use the newest generation.",
        "Assert that a late failure cannot replace fresh data and that a single listener remains active."
      ]
    ]
  },
  "frontend:performance": {
    "area": "Frontend · List render cost",
    "stem": "Typing a note causes a 600-row list to render again. The list also receives price updates. Choose an optimization and a measurement that preserves correctness.",
    "miss": 2,
    "hint": "Follow the context consumer.",
    "repair": "Refresh the prices and verify visible values alongside render counts. Reject a speedup that drops updates.",
    "branches": [
      [
        "Keep the note state in a sibling",
        "The list owner no longer rerenders for draft edits.",
        "A currency change must update every price. Which work should remain?",
        "Follow the context consumer.",
        "Keep context updates that change visible prices and compare list calls with equivalent note edits."
      ],
      [
        "Memoize stable row inputs",
        "Stable props can skip work while the revision is unchanged.",
        "Each parent render creates a new object. What changes?",
        "Check reference equality.",
        "Pass stable primitives or memoize the object and measure again including the cost of comparisons."
      ],
      [
        "Always return true from the prop comparator",
        "Price changes disappear with unnecessary renders.",
        "How would you expose the stale list to an interviewer?",
        "Trigger a real revision change.",
        "Refresh the prices and verify visible values alongside render counts. Reject a speedup that drops updates."
      ]
    ]
  },
  "frontend:races": {
    "area": "Frontend \u00b7 stale replies",
    "stem": "Search A starts before B but returns last. Only the latest request may update results. Choose a render policy and trace the two completions.",
    "hint": "Compare request identity at publication time.",
    "repair": "Rehearse A, B, A with a late error from the first request.",
    "miss": 1,
    "branches": [
      [
        "Check a monotonically increasing request ID before committing",
        "Only the current generation publishes.",
        "An older rejection clears the spinner in finally. How do you repair it?",
        "Inspect every state write.",
        "Guard error and loading changes by generation too, including cleanup in finally."
      ],
      [
        "Commit every successful reply",
        "A late success can replace the newer results.",
        "Would comparing the query text suffice for A, B, A?",
        "The two identical strings may have different results.",
        "The first A can overwrite the last A. Track distinct request generations."
      ],
      [
        "Invalidate the previous request with a per-request flag checked before publishing",
        "Each new request disables its predecessor before launching.",
        "The component unmounts without another search. What changes?",
        "Identify the final cleanup owner.",
        "Invalidate on unmount too. Abort pending work where supported and still check validity after awaits."
      ]
    ]
  },
  "devops:build": {
    "area": "DevOps \u00b7 release provenance",
    "stem": "Production must run the exact artifact tested in staging. Select a promotion strategy and identify the verification point.",
    "hint": "Separate source revision from artifact identity.",
    "repair": "Trace a release and rollback with artifact and configuration identities.",
    "miss": 1,
    "branches": [
      [
        "Promote a verified content digest",
        "A digest identifies bytes independently of mutable names.",
        "The registry deletes the previous digest. Can you still roll back?",
        "Identity does not imply availability.",
        "Retain the previous artifact under a retention policy, verify retrieval and test rollback before promotion."
      ],
      [
        "Rebuild the same branch for production",
        "The branch can move and build inputs may drift.",
        "Does pinning only the commit guarantee identical output?",
        "Consider dependencies and timestamps.",
        "Toolchain, dependencies and timestamps can differ. Verify the resulting digest against the tested artifact or promote those bytes directly."
      ],
      [
        "Copy the tested archive and verify its checksum against a trusted release record",
        "Matching a trusted digest checks artifact continuity.",
        "The archive and checksum are replaced together. Which trust boundary matters?",
        "Locate the trusted comparison value.",
        "Verify a signed release manifest with an independently trusted key and check the archive against that manifest."
      ]
    ]
  },
  "project:tradeoff": {
    area:"Receipt defense · Architecture", discussion:true, miss:1,
    stem:"Walk an interviewer from an authenticated receipt request to a delivered event. Defend your Java framework, API response, database keys and transaction boundary against one alternative. Which constraint changes first at ten times traffic?",
    hint:"Separate the point of acceptance from completion of delivery.",
    branches:[
      ["One relational write boundary with asynchronous delivery","A local commit can persist intent and receipt together.","A tenant generates half of all writes and retries during timeouts. What do you measure before partitioning?","Distinguish lock wait from relay lag.","Measure key skew, pool wait and oldest undelivered age. Bound admission before moving data. Pehle dekho rukawat database mein hai ya relay mein."],
      ["Send to the provider inside the database transaction for atomicity","A remote effect can survive local rollback.","The provider accepted a call but the database rolled back. How do you recover without duplicating delivery?","What does the provider remember?","Reconcile by stable provider identity before retrying. Commit intent locally and deduplicate delivery. Database rollback se bheja hua message wapas nahi aata."],
      ["A durable command queue with a status resource","Acceptance needs a durable identifier and a queryable result.","Clients now require immediate read after acceptance. Defend or revise your design.","Name the first visible state.","Persist a pending resource before acknowledgement or change the contract to polling. Queue mein jaana aur receipt milna alag baatein hain."]
    ],repair:"Draw the write path and mark every durable acknowledgement and retry owner."
  },
  "project:ownership": {
    area:"Receipt defense · Customer briefing", discussion:true, miss:2,
    stem:"A retailer says customers were billed twice after a rollout. Clarify what they saw, what your team owns and what remains unknown. Give a plain English first update with a checkpoint. Which action do you take first?",
    hint:"Distinguish payment, receipt and notification identifiers.",
    branches:[
      ["Reconcile payment and delivery records","Use a bounded sample and protect customer information.","One payment and two emails are confirmed. The customer now needs a daily exception report. Agree on scope.","Who can view it and what counts as an exception?","Say we found duplicate emails in the sample and are checking other orders. Agree on time zone, recipients and redaction. Do emails ka matlab do payments nahi hai."],
      ["Pause affected notifications while investigating","A reversible pause trades delay for fewer duplicate sends.","The store needs urgent receipts within five minutes. Negotiate a safer fallback.","Separate urgent and routine work.","Offer a verified lookup for urgent orders, track backlog and give a timed update. Zaroori receipt abhi dikhao, baaki bhejne ka waqt batao."],
      ["Promise automatic refunds immediately","Billing impact is still unknown.","A manager asks for a public all-clear while reconciliation is incomplete. Give a correction.","State evidence limits and the next decision time.","Withdraw the refund promise. Explain the affected sample, containment and next update without claiming resolution. Jitna pakka hai utna bolo, agli khabar ka waqt do."]
    ],repair:"Record a thirty-second update covering impact, uncertainty, owner and next checkpoint."
  },
};
