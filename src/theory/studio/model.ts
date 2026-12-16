import {
  changeCache,
  coldCache,
  estimateLinks,
  routeTraffic,
  takeToken,
  resolveLink,
} from "../design/models";
import {
  buildLayers,
  containerStep,
  newContainer,
  orderInContainer,
  runPipeline,
  usageCost,
  reconcilePods,
  traceRelease,
} from "../devops/models";
import { tcpAck } from "../systems/models";
import type { StudioRef } from "../../api/theory/javaPilot";
type Control = [string, ...string[]];
type Setup = { ask: string; controls: Control[]; boundary: string };
export const trials: Record<StudioRef, Setup> = {
  "flow.optional@1": {
    ask: "Can a cache hit still take checkout down?",
    controls: [
      ["Cache", "80", "Empty"],
      ["Fallback", "orElse", "orElseGet"],
      ["Pricing API", "Returns 95", "Throws"],
    ],
    boundary:
      "Assume creating the lambda succeeds. With orElseGet, only the lambda body calls the service. With orElse, the argument is a direct call.",
  },
  "flow.streams@1": {
    ask: "Which orders could stop this search?",
    controls: [
      ["Minimum", "5", "2", "8", "10"],
      ["Input", "All", "limit(1) first"],
      ["Demand", "findFirst", "No terminal"],
    ],
    boundary:
      "Follow a possible ordered sequential evaluation over 2, 7, 9. Only the result is promised. Never depend on predicate side effects or parallel visit counts.",
  },
  "flow.creation@1": {
    ask: "Can failed construction wipe the parcel already in p?",
    controls: [
      ["Requested units", "0", "3", "−1"],
      ["Prior p", "Parcel(6)", "null"],
    ],
    boundary:
      "Trace p = new Parcel(n) inside a try block. Catch the validation exception. No constructor publishes this or changes p.",
  },
  "flow.balance@1": {
    ask: "Can either payment put the wallet in an illegal state?",
    controls: [
      ["Interface", "spend(n)", "setBalance(balance − n)"],
      ["First", "3", "8", "−2"],
      ["Second", "3", "5", "0"],
    ],
    boundary:
      "Start at five. Payments must be positive and cannot create debt. These are sequential calls. Real concurrent updates need an atomic guard.",
  },
  "flow.nulls@1": {
    ask: "Which orders get a reminder?",
    controls: [
      [
        "WHERE",
        "NOT paid",
        "paid IS NOT TRUE",
        "paid",
        "paid = NULL",
        "paid IS NULL",
      ],
      ["Order C", "NULL", "TRUE", "FALSE"],
    ],
    boundary:
      "PostgreSQL default settings. A is paid and B unpaid. Decide whether an unconfirmed payment should drive a real reminder.",
  },
  "flow.groups@1": {
    ask: "Will either shop meet its target?",
    controls: [
      ["WHERE amount ≥", "0", "5", "8", "10"],
      ["HAVING SUM(amount) ≥", "10", "9", "6"],
    ],
    boundary:
      "Sales are A(4,6) and B(9). Logical query order explains the result. A shop with no input rows forms no group here.",
  },
  "flow.context@1": {
    ask: "Which reference could change what the next handler sees?",
    controls: [
      ["After a = find(7)", "Keep", "Clear"],
      ["b = find", "7", "8"],
      ["Before c = find(7)", "Keep", "Clear"],
    ],
    boundary:
      "Clean session, ordinary find calls, both rows exist, no other caches, proxies or joins. Count one SELECT per miss in this mapping. Compare object identity, not equals().",
  },
  "flow.flush@1": {
    ask: "When can customer support see the packed order?",
    controls: [
      ["After draft → packed", "Flush", "No explicit flush"],
      ["Finish", "Rollback", "Commit"],
    ],
    boundary:
      "One writable transaction. No intervening queries or other writers. Hibernate AUTO, separate PostgreSQL READ COMMITTED statements. Discard the session after rollback.",
  },
  "flow.copies@1": {
    ask: "Which stock value changes on a write?",
    controls: [
      ["Buffer", "Alias", "Clone"],
      ["Operation", "Increment cell", "Replace local"],
    ],
    boundary:
      "The saved primitive increments separately. A clone copies primitive cells. Ask what would change for an array of mutable objects.",
  },
  "flow.block@1": {
    ask: "Can a diagnostic outlive its local name?",
    controls: [
      ["Update", "Parameter", "Field"],
      ["Retention", "Keep note", "Drop note"],
    ],
    boundary:
      "One fresh job, one call. Separate name lookup from paths still reachable after return. No prediction of collection time.",
  },
  "flow.calls@1": {
    ask: "Which orders will ship?",
    controls: [
      ["Caller", "Discard", "Assign"],
      ["Minimum exclusive", "5", "9", "0"],
    ],
    boundary:
      "The filter builds a result without updating its input. Would mutating the input change the answer?",
  },
  "flow.unbox@1": {
    ask: "Does a missing quota mean the same as null?",
    controls: [
      ["Partner", "Mapped null", "Absent", "Zero"],
      ["Read", "Unbox", "Guard"],
    ],
    boundary:
      "Missing means five, a null mapping means pending, zero denies requests. HashMap allows null values. Locate the conversion to int.",
  },
  "flow.text@1": {
    ask: "Would a literal test catch a broken response check?",
    controls: [
      ["Reply", "Fresh OK", "Literal OK", "Lowercase", "Missing"],
      ["Check", "==", "equals"],
    ],
    boundary:
      "The protocol requires exact uppercase OK. A fresh object models one possible decoded response. Compare identity with content.",
  },
  "flow.publishText@1": {
    ask: "When does a log become a snapshot?",
    controls: [
      ["Publish", "Live builder", "String snapshot"],
      ["Next edit", "Append", "Clear", "Overwrite"],
    ],
    boundary:
      "Single thread. Consume only after the edit. What must cross the handoff if the original message has to survive reuse?",
  },
  "flow.causes@1": {
    ask: "Could an outage look like an empty invoice?",
    controls: [
      ["Adapter", "Preserve cause", "Mask as empty", "Drop cause"],
      ["Storage", "Offline", "Empty", "One byte"],
    ],
    boundary:
      "Compare the public result with private diagnostic evidence. Never expose raw exception details to clients.",
  },
  "flow.cleanup@1": {
    ask: "Which message reaches the caller?",
    controls: [
      ["Body", "Fails", "Succeeds"],
      ["Close failures", "Both", "Input", "Output", "Neither"],
    ],
    boundary:
      "Assume both resources opened. Close output first. In a real adapter log the primary and suppressed exceptions privately.",
  },
  "flow.bounds@1": {
    ask: "Which operation will javac accept?",
    controls: [
      ["Handle", "extends Number", "super Integer"],
      ["Operation", "Add Integer", "Read Number", "Read Object"],
    ],
    boundary:
      "Both handles point at a mutable integer list. Reason from the declared handle type. Predict whether each fixed excerpt compiles before trying the other bound.",
  },
  "flow.containers@1": {
    ask: "What is lost when we collapse a delivery stream?",
    controls: [
      ["Representation", "List", "LinkedHashSet", "Counts by ID"],
      ["Last ID", "B", "C", "A"],
    ],
    boundary:
      "Show encounter order, membership or frequency. No collection can infer why a customer ID was repeated.",
  },
  "flow.keys@1": {
    ask: "Can two invoices share one hash?",
    controls: [
      ["Second ID", "9", "4"],
      ["Probe", "4", "9", "7"],
    ],
    boundary:
      "Every key hashes to seven. Equality uses the ID. Predict size and retrieved value independently of table order.",
  },
  "flow.ordering@1": {
    ask: "Does every ticket survive the ordering rule?",
    controls: [
      ["Ordering", "Day only", "Day then ID"],
      ["Day of job 1", "6", "5", "7"],
    ],
    boundary:
      "TreeSet uses comparator equivalence for membership. The day-only ordering is deliberately inconsistent with record equality.",
  },
  "flow.sharing@1": {
    ask: "Which part of the receipt survives a cart edit?",
    controls: [
      ["Capture", "Live view", "List.copyOf", "Strings"],
      ["Change", "Add line", "Edit element", "Both"],
    ],
    boundary:
      "Each capture begins with one builder containing A. Change the backing list or its existing element through the original owner.",
  },
  "flow.cursor@1": {
    ask: "When is removal legal?",
    controls: [
      ["Iterator", "ArrayList", "List.of"],
      [
        "Action",
        "One removal",
        "Before next",
        "Twice after next",
        "Skip first, remove second",
      ],
    ],
    boundary:
      "Use one iterator on JDK 21. Keep track of the last returned element. Unsupported operations and invalid call order are different failures.",
  },
  "flow.capture@1": {
    ask: "When is the count measured?",
    controls: [
      ["Save", "List reference", "Current size"],
      ["Before delivery", "Add one", "Clear", "Leave alone"],
    ],
    boundary:
      "A single thread schedules and then invokes a supplier. An effectively final local can still lead to changing data.",
  },
  "flow.collect@1": {
    ask: "Which state should a tracking page show?",
    controls: [
      ["Policy", "Group", "Reject duplicate", "Highest version"],
      ["Later arrival", "Older", "Newer", "Tied, different state"],
    ],
    boundary:
      "Two events for P in encounter order. The highest-version policy rejects conflicting states at equal versions for this pair. Grouping keeps arrival history.",
  },
  "flow.init@1": {
    ask: "When does plugin startup run?",
    controls: [
      ["Access", "Constant", "Class literal", "Nonconstant field"],
      ["Initializer", "Throws", "Succeeds"],
    ],
    boundary:
      "Each configuration models a fresh plugin class, accessed twice in a single thread. Loading can precede initialization. Observe the initializer counter, not class loader timing.",
  },
  "flow.roots@1": {
    ask: "Can the completed export still be reached?",
    controls: [
      ["Registry", "Keep", "Evict"],
      ["Retry queue", "Keep", "Clear"],
      ["Job", "Hold buffer", "Detach buffer"],
    ],
    boundary:
      "Model two live roots and one job. Follow application references after the handler returns. The model excludes other paths and never predicts when memory is reclaimed.",
  },
  "flow.future@1": {
    ask: "Where will a worker failure surface?",
    controls: [
      ["Task", "Throw", "Return 12"],
      ["Caller", "Read future", "Discard handle"],
    ],
    boundary:
      "This caller owns the executor. Closing it waits for termination. The submit path stores task failures in the future. Assume no interruption or rejection.",
  },
  "flow.cancel@1": {
    ask: "What survives a successful cancellation?",
    controls: [
      ["Stop point", "After acceptance", "Before start"],
      ["Task response", "Exit on interrupt", "Finish local step"],
    ],
    boundary:
      "A gated FutureTask makes this schedule reproducible. A counter models accepted remote work. The second counter tracks a later local step. The author fixture waits for actual worker exit.",
  },
  "flow.instances@1": {
    ask: "Who moves when the scanner writes?",
    controls: [
      ["Scan", "A again", "B"],
      ["State storage", "Per parcel", "Static"],
    ],
    boundary:
      "One loaded class, sequential operations, one send of A followed by an arrival scan. A static status deliberately breaks independent tracking.",
  },
  "flow.promise@1": {
    ask: "Can this caller safely release funds?",
    controls: [
      ["Decision", "Any ticket", "Require confirmation"],
      ["Carrier", "Pending", "Rejected", "Confirmed"],
    ],
    boundary:
      "The queue accepted every request. A payment release requires separate carrier confirmation. A string-shaped test double alone cannot certify behavior.",
  },
  "flow.decorate@1": {
    ask: "What does a single trace mean?",
    controls: [
      ["Trace", "Around retry", "Around transport"],
      ["Transport", "Fails once", "Always succeeds", "Always fails"],
    ],
    boundary:
      "Model at most two safe attempts. Tracing counts invocations and preserves the delegated boolean. No real transport runs.",
  },
  "flow.subtype@1": {
    ask: "Which input exposes the contract violation?",
    controls: [
      ["Route", "Bike", "Standard"],
      ["Load", "15", "10", "20", "21"],
    ],
    boundary:
      "Positive weights through twenty must be accepted. An input outside the promise cannot by itself establish this violation.",
  },
  "flow.dispatch@1": {
    ask: "Who chooses the signature and who runs the body?",
    controls: [
      ["Argument type", "Object", "String"],
      ["Receiver", "Email", "Sender"],
      ["Value", "Text", "null"],
    ],
    boundary:
      "The receiver variable has type Sender. Use typed arguments, including a typed null. Neither method dereferences its argument.",
  },
  "flow.lifecycle@1": {
    ask: "Who guarantees cleanup?",
    controls: [
      ["Contract", "Managed base", "Plain capability"],
      ["Step", "Success", "Write fails", "Open fails"],
    ],
    boundary:
      "A managed connection has open and close hooks. The independent sender needs neither hook. An open failure here happens before acquiring anything.",
  },
  "flow.states@1": {
    ask: "Will the reader preserve a paid invoice?",
    controls: [
      ["Representation", "Ordinal 1", "Stable P", "Unknown X"],
      ["Reader", "New", "Old"],
    ],
    boundary:
      "The original order was NEW, PAID. Insert REVIEW between them. Translate text codes explicitly and preserve unknown input for review.",
  },
  "flow.variants@1": {
    ask: "Does knowing every variant validate its data?",
    controls: [
      ["Result", "Retry −1", "Retry 5", "Sent"],
      ["Constructor", "Unchecked", "Validate delay"],
    ],
    boundary:
      "A Java 21 sealed family limits the possible implementations. The record constructor still owns the delay invariant.",
  },
  "flow.identity@1": {
    ask: "Which tenant owns number seven?",
    controls: [
      ["Key", "Tenant and number", "Number alone"],
      ["Read", "Shop A", "Shop B"],
    ],
    boundary:
      "Store A7 as ready, B7 as held, then advance A7 to sent. A bare shipment number is deliberately unsafe across tenants.",
  },
  "flow.ports@1": {
    ask: "Should this quote qualify for free shipping?",
    controls: [
      ["Adapter", "Exact cents", "Truncate dollars"],
      ["USD", "1.75", "1.50", "1.501"],
    ],
    boundary:
      "Policy accepts up to 150 cents. Reject fractional cents. The wrong adapter deliberately returns whole dollars where cents are required.",
  },
  "flow.metrics@1": {
    ask: "Did instrumentation change the business outcome?",
    controls: [
      ["Boundary", "Isolated", "Retry entire block"],
      ["Transport", "Success", "Failure"],
      ["Telemetry", "Offline", "Available"],
    ],
    boundary:
      "Send always behaves the same on a retry. A metric failure must never resend a receipt. Track attempts and whether the original failure survives.",
  },
  "flow.duplicates@1": {
    ask: "What should the courier do with a second request?",
    controls: [
      ["Provider", "Remembers keys", "No lookup"],
      ["Request", "Same key and address", "Changed address", "New key"],
    ],
    boundary:
      "A controlled single-thread provider model starts with one accepted shipment whose response was lost. Without provider support, pause for reconciliation. No real request is sent.",
  },
  "flow.members@1": {
    ask: "Can the proposed key distinguish both visits?",
    controls: [
      ["Group by", "Staff + team", "Include start"],
      ["Return", "July", "Same May date", "New team"],
    ],
    boundary:
      "A collision group exposes duplicate key values. Distinct starts can still hide overlapping intervals.",
  },
  "flow.guard@1": {
    ask: "Would this candidate satisfy the price rules?",
    controls: [
      ["Price", "Missing", "Zero", "12"],
      ["Rule", "Positive check", "Add NOT NULL"],
    ],
    boundary:
      "The predicate models admission for this column alone. A separate key constraint may still fail.",
  },
  "flow.outer@1": {
    ask: "Which teams appear and how many workers contribute?",
    controls: [
      ["Active predicate", "WHERE", "ON", "None"],
      ["Count", "Staff IDs", "Rows"],
    ],
    boundary:
      "A padded row has no worker ID. A WHERE filter cannot create replacement rows.",
  },
  "flow.anti@1": {
    ask: "Which team IDs survive the exclusion?",
    controls: [
      ["Strategy", "NOT IN", "NOT EXISTS", "Remove NULL first"],
      ["Second worker", "Unassigned", "Team 2"],
    ],
    boundary:
      "Team IDs are non-null. Revisit null semantics if the outer key can be missing.",
  },
  "flow.reporting@1": {
    ask: "Which count reaches the dashboard after the next commit?",
    controls: [
      ["Read", "Live statement", "Saved result"],
      ["Action", "Insert 3", "Delete 2", "Insert and refresh"],
    ],
    boundary:
      "Two explicit snapshots model reads after commit. This query illustrates a stored result, without predicting planner materialization.",
  },
  "flow.frames@1": {
    ask: "Which payments enter each running sum?",
    controls: [
      ["Frame", "Peer groups", "Individual rows"],
      ["Second minute", "9", "10", "11"],
    ],
    boundary:
      "Minute alone defines peers. The row-by-row version uses ID to settle ties. The result is displayed in time and ID order.",
  },
  "flow.facts@1": {
    ask: "Which badges change after the rename?",
    controls: [
      ["Read", "Staff copies", "Join directory"],
      ["Edited copies", "One", "Both", "Neither"],
    ],
    boundary:
      "The directory has already changed to Teal. The copies are current labels, not historical invoice snapshots.",
  },
  "flow.atomic@1": {
    ask: "Which orders remain after checkout?",
    controls: [
      ["Stock", "Empty", "One"],
      ["On zero rows", "Rollback", "Commit anyway"],
    ],
    boundary:
      "One checkout with a single stock row. The application chooses the transaction outcome after checking RETURNING.",
  },
  "flow.claim@1": {
    ask: "Who owns seat seven after both transactions finish?",
    controls: [
      ["A ends with", "Commit", "Rollback"],
      ["B write", "Guarded", "Unconditional"],
    ],
    boundary:
      "Read Committed. B starts its update while A holds the row lock. No timeout or other contenders.",
  },
  "flow.snapshotRead@1": {
    ask: "What does the second read return?",
    controls: [
      ["Isolation", "Read Committed", "Repeatable Read"],
      ["Writer commits", "Between reads", "Before both", "After both"],
    ],
    boundary:
      "PostgreSQL ordinary SELECTs on one primary. Read-only reporting transaction with no earlier queries.",
  },
  "flow.cycle@1": {
    ask: "Can both transfers finish without aborting?",
    controls: [
      ["B locks first", "Account 2", "Account 1"],
      ["B response", "Wait", "NOWAIT"],
    ],
    boundary:
      "A locks 1 first and then requests 2. B needs both. No timeout, third worker or additional resource. A cycle has no predetermined victim.",
  },
  "flow.versions@1": {
    ask: "Which committed or private version is visible at inspection?",
    controls: [
      ["Inspect as", "Report", "Writer", "Fresh reader"],
      ["Writer", "Still open", "Committed", "Rolled back"],
    ],
    boundary:
      "The report holds its original Repeatable Read snapshot. After ending a write, the writer inspects in a fresh transaction. This models visibility, not physical reclamation.",
  },
  "flow.redo@1": {
    ask: "Which total survives recovery?",
    controls: [
      ["Durable WAL through", "Change 42", "Commit 43"],
      ["Page on disk", "Old 70", "Updated 90"],
    ],
    boundary:
      "Crash model with valid WAL, no other sales and an earlier checkpoint. The page can contain an uncommitted version.",
  },
  "flow.scan@1": {
    ask: "How many data pages does this serial scan visit?",
    controls: [
      ["Stop", "All matches", "First match"],
      ["Failures", "Job 3", "Jobs 3 and 6", "Job 6"],
    ],
    boundary:
      "Model of a forward sequential scan starting at page one with two rows per page. SQL without ORDER BY does not promise this order.",
  },
  "flow.seek@1": {
    ask: "What requires a heap visit?",
    controls: [
      ["Request", "ID 42", "Address 42", "ID 43"],
      ["Page", "All visible", "Visibility uncertain"],
    ],
    boundary:
      "Model of a chosen B-tree path. Only ID is indexed. There is one live entry for 42 and none for 43.",
  },
  "flow.interval@1": {
    ask: "Which event keys enter the export?",
    controls: [
      ["Upper test", "Exclusive", "Inclusive"],
      ["Boundary", "10", "12", "5"],
    ],
    boundary:
      "Ordered leaf model. Scanning a boundary entry does not mean it passes the predicate.",
  },
  "flow.prefix@1": {
    ask: "How many separate runs of matching entries are there?",
    controls: [
      ["Prefix", "Shop 2", "Shops 2 and 3", "All shops"],
      ["Time", "From 3", "From 1"],
    ],
    boundary:
      "Three shops with ticks one through four. Count contiguous runs in key order. Actual planner scan choices can differ.",
  },
  "flow.loops@1": {
    ask: "How much output crosses the inner node?",
    controls: [
      ["Outer rows", "100", "10"],
      ["Inner limit", "3", "1", "5"],
    ],
    boundary:
      "Modeled lateral lookup with enough events per key. Every loop fills its limit. Plan averages elsewhere may be rounded.",
  },
  "flow.workload@1": {
    ask: "How much of the queue matches and what does the next import maintain?",
    controls: [
      ["Filter", "Failed", "Successful"],
      ["Extra indexes", "None", "One", "Three"],
    ],
    boundary:
      "One million rows with twelve failures before import. Count only additional nonpartial index entries for 500 new rows. This is a workload model, not a time estimate.",
  },
  "flow.paging@1": {
    ask: "Which IDs appear next?",
    controls: [
      ["Continuation", "Offset", "Pair", "Time alone"],
      ["Between pages", "Insert earlier", "Insert tied ID 6", "Delete ID 1"],
    ],
    boundary:
      "Initial (tick,id) pairs (10,1), (20,3), (20,4), (30,5). Ascending non-null keys, fresh snapshots.",
  },
  "flow.restore@1": {
    ask: "Can we recover the deleted tickets?",
    controls: [
      ["Target", "Before deletion", "After deletion"],
      ["Archive", "Complete", "Missing required B"],
    ],
    boundary:
      "Timeline model. One valid base, no other log source. Both targets need B.",
  },
  "flow.standby@1": {
    ask: "Which state does a fresh query return?",
    controls: [
      ["Read from", "Standby", "Primary"],
      ["Standby", "Behind", "Received only", "Applied"],
    ],
    boundary:
      "Single timeline model. Primary committed at 80. No later changes.",
  },
  "flow.receipt@1": {
    ask: "Can a retry rely on this hold?",
    controls: [
      ["Retry", "Seat 7", "Seat 8"],
      ["Time", "10:04", "10:05", "10:06"],
    ],
    boundary:
      "Policy model. Receipt K records seat 7 for this account. No other changes. Expiry is exclusive. Retry never renews.",
  },
  "flow.generated@1": {
    ask: "When is the generated row present?",
    controls: [
      ["Mapping", "Sequence", "Identity"],
      ["Inspect", "After persist", "After flush"],
    ],
    boundary:
      "Active Hibernate transaction, unpooled sequence, wrapper ID. Inspect with JDBC on this connection to avoid auto-flush.",
  },
  "flow.detached@1": {
    ask: "Which status survives a fresh read?",
    controls: [
      ["Edit after merge", "Original", "Returned instance", "Both"],
      ["Detached input", "Paid", "Held"],
    ],
    boundary: "Existing detached purchase, current version, one writer.",
  },
  "flow.reversal@1": {
    ask: "Which status does each observer see?",
    controls: [
      ["Outcome", "Rollback", "Commit"],
      ["Synchronize", "Explicit flush", "At commit only"],
    ],
    boundary:
      "Managed draft in AUTO mode, no intervening writer query. Fresh statement on separate connection.",
  },
  "flow.owning@1": {
    ask: "Which box owns the parcel after reload?",
    controls: [
      ["Change", "Lists only", "Owner only", "Both"],
      ["Destination", "B", "C"],
    ],
    boundary:
      "Initialized lists. Parcel.box writes the key. No orphan removal or automatic bidirectional enhancement.",
  },
  "flow.orphan@1": {
    ask: "What remains after removing a link?",
    controls: [
      ["Relationship", "Private line", "Shared label"],
      ["Decision", "Commit", "Rollback"],
    ],
    boundary:
      "One managed orphan-removal line. Two purchases share one label without REMOVE cascade. Count the selected target and all label links in this pair.",
  },
  "flow.lazy@1": {
    ask: "Can the response writer count two lines?",
    controls: [
      ["Load", "Untouched lazy", "Fetch join", "Initialize inside"],
      ["Traverse", "After close", "Before close"],
    ],
    boundary:
      "Hibernate lazy collection with no temporary session or shared cache. One purchase with two lines.",
  },
  "flow.fanout@1": {
    ask: "How many selects and SQL rows cross the connection?",
    controls: [
      ["Strategy", "Separate loads", "Join fetch"],
      ["Parents", "Three", "One", "Two"],
    ],
    boundary:
      "Cold context, no batching or shared cache. First three purchases have 2, 1 and 3 lines. Traverse every selected list once.",
  },
  "flow.parentPage@1": {
    ask: "How many distinct purchases and lines survive?",
    controls: [
      ["Limit", "Flat SQL rows", "Parent IDs first"],
      ["Size", "Two", "Three", "One"],
    ],
    boundary:
      "Three tied parents in ID order, with 2, 1 and 3 lines. Compare flat SQL limits with two-stage loading in one stable snapshot.",
  },
  "flow.tuples@1": {
    ask: "What does editing the first result change?",
    controls: [
      ["Projection", "Scalar status", "Entity in tuple"],
      ["Purchase", "No lines", "Two lines"],
    ],
    boundary:
      "Initial status draft. Left join, ordinary managed results and a successful commit. Read the database independently afterward.",
  },
  "flow.stale@1": {
    ask: "Will the second edit survive?",
    controls: [
      ["B reads", "Before A commits", "After A commits"],
      ["B changes", "Note", "Status"],
    ],
    boundary:
      "A marks a version-zero draft paid. B writes gate or sent on the same versioned row. No retries. Successful writes here illustrate concurrency only.",
  },
  "flow.chunks@1": {
    ask: "How many imported rows survive?",
    controls: [
      ["Chunk order", "Flush then clear", "Clear then flush", "Flush only"],
      ["Size", "Two", "Three"],
    ],
    boundary:
      "Five assigned IDs, one transaction, no intervening queries. Process the tail using the same policy. Count tracked purchases before each boundary.",
  },
  "flow.layers@1": {
    ask: "Which value returns after another writer commits paid?",
    controls: [
      ["Second lookup", "Find", "Entity query", "Clear and find"],
      ["Shared cache", "Off", "Assume stale L2 hit"],
    ],
    boundary:
      "Read Committed, initial draft. Query cache off. Stale shared-cache branch explicitly simulates a region unaware of external SQL. No refresh.",
  },
  "flow.defense@1": {
    ask: "Which incident does each change address?",
    controls: [
      ["Read plan", "Traverse lists", "Grouped counts"],
      ["Write policy", "ID only", "Original version"],
    ],
    boundary:
      "Cold three-parent fixture with 2, 1 and 3 lines. Compare explicit SQL writes after A committed paid at version one. Unguarded SQL is a counterexample, never a recommended save path.",
  },
  "flow.forked@1": {
    ask: "What does the parent see after waiting?",
    controls: [
      ["Child file", "Inherited", "Reopened"],
      ["Child reads", "Two bytes", "One byte"],
    ],
    boundary:
      "Simulation · Single thread forks with private count 7 and file ABC at zero. Child writes 9.",
  },
  "flow.stacks@1": {
    ask: "What count does B observe after A finishes?",
    controls: [
      ["A changes", "Shared list", "New local list"],
      ["Operation", "Append", "Clear"],
    ],
    boundary:
      "Simulation · List starts with two items. A is the only writer. B joins A before reading.",
  },
  "flow.kernel@1": {
    ask: "How does an empty pipe respond?",
    controls: [
      ["Mode", "Blocking", "Nonblocking"],
      ["Writer", "Open", "Closed"],
    ],
    boundary:
      "Simulation · Positive length, no signals. Observe before any new data arrives.",
  },
  "flow.quantum@1": {
    ask: "How long until B first runs?",
    controls: [
      ["Policy", "FCFS", "Two-unit slices"],
      ["Arrival", "1", "3"],
    ],
    boundary:
      "Simulation · A needs 6 units from zero, B needs one. Ignore switch cost. Only queued work competes at each boundary.",
  },
  "flow.resume@1": {
    ask: "How many changes of running thread occur?",
    controls: [
      ["At interrupt", "Resume A", "Run B then A"],
      ["Earlier call", "Fast return", "No call"],
    ],
    boundary:
      "Simulation · Two runnable threads in one process. Count task handoffs separately from mode changes.",
  },
  "flow.spaces@1": {
    ask: "Can B change the byte A sees?",
    controls: [
      ["Mapping", "Separate frames", "Shared frame"],
      ["B permission", "Writable", "Read only"],
    ],
    boundary:
      "Simulation · Ordinary coherent mappings with ordered access and no copy on write. A starts at 4. B attempts 8.",
  },
  "flow.offset@1": {
    ask: "Where does this request land?",
    controls: [
      ["Address", "13", "15", "16"],
      ["Translation cache", "Hit", "Miss"],
    ],
    boundary:
      "Simulation · Four-byte pages. Resident mappings 3→6 and 4→2. Ordinary allowed reads.",
  },
  "flow.repair@1": {
    ask: "What supplies the missing page?",
    controls: [
      ["Backing", "Anonymous", "File"],
      ["Access", "Allowed", "Forbidden"],
    ],
    boundary:
      "Simulation · First touch with free frames and a cold ordinary file. No earlier data in anonymous storage.",
  },
  "flow.mapping@1": {
    ask: "Which byte changes in the file view?",
    controls: [
      ["Mapping", "Private", "Shared"],
      ["Index", "Zero", "One"],
    ],
    boundary:
      "Simulation · File ABC, writable mapping, one writer replaces a byte with X. Inspect after synchronization.",
  },
  "flow.handles@1": {
    ask: "Where does the original descriptor read?",
    controls: [
      ["Other handle", "Duplicate", "Independent open"],
      ["Consume", "One byte", "Two bytes"],
    ],
    boundary:
      "Simulation · Seekable ABC at position zero. Close the other handle before reading the original.",
  },
  "flow.pathname@1": {
    ask: "Which content reaches the reader?",
    controls: [
      ["Read via", "Existing descriptor", "Fresh lookup"],
      ["Replacement", "Create new", "Leave absent"],
    ],
    boundary:
      "Simulation · POSIX regular file OLD unlinked after opening. Optional replacement NEW at same path.",
  },
  "flow.permit@1": {
    ask: "Can the next upload enter?",
    controls: [
      ["Failed worker", "Returns permit", "Leaks permit"],
      ["Second worker", "Still running", "Finished"],
    ],
    boundary:
      "Simulation · Two permits initially consumed. A finished second worker returns its permit.",
  },
  "flow.predicate@1": {
    ask: "What happens to the second consumer?",
    controls: [
      ["Guard", "While loop", "Single if"],
      ["Items", "One", "Two"],
    ],
    boundary:
      "Simulation · Both waited and reacquire in order A then B after a broadcast. An unchecked empty dequeue fails here.",
  },
  "flow.orderLocks@1": {
    ask: "Is a circular wait forced here?",
    controls: [
      ["B order", "R then L", "L then R"],
      ["B starts", "Before A gets R", "After A releases"],
    ],
    boundary:
      "Simulation · A takes L first. Blocking exclusive locks held through both acquisitions. No timeouts.",
  },
  "flow.framing@1": {
    ask: "When can a frame be emitted?",
    controls: [
      ["First chunk", "3:a", "3:abc"],
      ["Tail", "Complete", "New header only"],
    ],
    boundary:
      "Simulation · One-digit ASCII length. Tail finishes any pending first payload then supplies 1:z or just 1:.",
  },
  "flow.ready@1": {
    ask: "What does B read after readiness?",
    controls: [
      ["A action", "Consumes X", "Leaves X"],
      ["Peer", "Open", "Closed after X"],
    ],
    boundary:
      "Simulation · Nonblocking byte stream, no errors, one pending byte. B requests one byte.",
  },
  "flow.reap@1": {
    ask: "What remains after a shutdown request?",
    controls: [
      ["Child", "Exited", "Still draining"],
      ["Parent", "Checks with nonblocking wait", "Has not waited"],
    ],
    boundary:
      "Simulation · One Unix child with normal status retention. No automatic reaping. Ignore other state changes.",
  },
  "flow.quota@1": {
    ask: "When can this CPU budget run out?",
    controls: [
      ["Workers", "One", "Two"],
      ["Budget", "50 ms", "100 ms"],
    ],
    boundary:
      "Simulation · Ideal 100 ms period, no burst credit, one continuously available core per worker. Actual Linux scheduling varies.",
  },
  "flow.sample@1": {
    ask: "What can the host average conceal?",
    controls: [
      ["Distribution", "Concentrated", "Even"],
      ["Capacity", "Four cores", "Eight cores"],
    ],
    boundary:
      "Simulation · One core-second of work in one second. No quotas. Percentages normalized to total capacity.",
  },
  "flow.workers@1": {
    ask: "What changes when the remote wait leaves the lock?",
    controls: [
      ["Remote work", "Inside", "Outside"],
      ["Wait", "120 ms", "40 ms"],
    ],
    boundary:
      "Simulation · A takes lock at zero for 10 ms of protected work. B arrives at 5. Outside work needs no lock until after B enters.",
  },
  "flow.envelope@1": {
    ask: "What does the final Ethernet frame name?",
    controls: [
      ["Path", "Same link", "One router"],
      ["Destination", "Server B", "Server C"],
    ],
    boundary:
      "Simulation · Routed Ethernet with no NAT, no tunnels, initial TTL 64 and a direct final link.",
  },
  "flow.origin@1": {
    ask: "Does this destination share the original origin?",
    controls: [
      ["Port", "443", "8443"],
      ["Change", "Fragment only", "Query to coffee"],
    ],
    boundary:
      "Simulation · Compare with https://menu.example/items?q=tea#top using ordinary HTTPS URL parsing. Target means origin-form if sent.",
  },
  "flow.resolver@1": {
    ask: "How many upstream questions does the resolver send?",
    controls: [
      ["Answer", "Expired", "Fresh"],
      ["Delegation", "Cold", "Authority known"],
    ],
    boundary:
      "Simulation · Fictional delegated zone, reachable nameservers, no aliases, retries or validation subqueries. Exclude stub request.",
  },
  "flow.negative@1": {
    ask: "Will the new A lookup reach the authority?",
    controls: [
      ["Prior AAAA result", "NXDOMAIN", "NODATA"],
      ["Time", "20 seconds", "31 seconds"],
    ],
    boundary:
      "Simulation · Same name and class, no aliases. Negative TTL 30. A published at second 10. No other caches or serve-stale.",
  },
  "flow.route@1": {
    ask: "Which next hop wins?",
    controls: [
      ["Destination", "192.0.2.42", "192.0.3.42", "198.51.100.1"],
      ["Narrow route", "Installed", "Removed"],
    ],
    boundary:
      "Simulation · Installed eligible prefixes, one table, no policy routing or equal-cost ties.",
  },
  "flow.bits@1": {
    ask: "Does the candidate belong with .77?",
    controls: [
      ["Candidate", "127", "128", "78"],
      ["Prefix", "26", "31"],
    ],
    boundary:
      "Simulation · IPv4 192.0.2.x. Membership only. Point-to-point assignment is a separate rule.",
  },
  "flow.neighbor@1": {
    ask: "Who receives the first frame?",
    controls: [
      ["Peer", "Local", "Remote"],
      ["Neighbor cache", "Cold", "Warm"],
    ],
    boundary:
      "Simulation · Direct IPv4 subnet plus default gateway. Ordinary Ethernet, no proxy ARP. Count data frame destination after resolution.",
  },
  "flow.translate@1": {
    ask: "Which laptop receives the reply?",
    controls: [
      ["Public port", "40000", "40001"],
      ["Second entry", "Live", "Expired"],
    ],
    boundary:
      "Simulation · Two same-protocol flows to the same service. No mapping reuse. Unmatched replies are discarded in this model.",
  },
  "flow.deliveryMode@1": {
    ask: "What can one receive call return here?",
    controls: [
      ["Channel", "Byte stream", "Datagrams"],
      ["Read capacity", "Three bytes", "One byte"],
    ],
    boundary:
      "Simulation · AB then C already queued in order. Stream fills the chosen capacity in this example. Ordinary datagram read discards a truncated tail.",
  },
  "flow.halfClose@1": {
    ask: "Which cumulative ACK follows the client data?",
    controls: [
      ["Client ending", "Keep open", "Send FIN"],
      ["Payload", "Three bytes", "Zero bytes"],
    ],
    boundary:
      "Simulation · Client SYN 100 already acknowledged. All following bytes and flags arrive in order, no reset.",
  },
  "flow.gap@1": {
    ask: "How far can acknowledgement and new sending advance?",
    controls: [
      ["Gap", "Missing", "Filled"],
      ["Receiver window", "150", "500"],
    ],
    boundary:
      "Simulation · Later bytes 201–300 buffered. Separately evaluate a sender snapshot with congestion window 300 and 100 bytes outstanding. Ignore recovery exceptions.",
  },
  "flow.peer@1": {
    ask: "Do the certificate checks pass?",
    controls: [
      ["Name", "menu.example", "shop.example"],
      ["Trust path", "Trusted", "Unknown issuer"],
    ],
    boundary:
      "Simulation · Request menu.example. One exact DNS SAN, valid dates, ordinary fresh certificate handshake. Other checks assumed successful.",
  },
  "flow.session@1": {
    ask: "Does this request reach the signed-in account?",
    controls: [
      ["Transport", "Reused", "New"],
      ["Session", "Active", "Expired", "Cookie absent"],
    ],
    boundary:
      "Simulation · Synthetic same-origin request. Only cookie-based authentication. This endpoint returns 401 for an absent or invalid session.",
  },
  "flow.validate@1": {
    ask: "Which response supplies the body?",
    controls: [
      ["Language", "English", "Hindi"],
      ["English copy", "Fresh", "Stale unchanged", "Stale changed"],
    ],
    boundary:
      "Simulation · Only English cached. Vary on language. No forced reload or stale reuse. Hindi miss returns 200.",
  },
  "flow.multiplex@1": {
    ask: "Must B wait for this missing transport data?",
    controls: [
      ["Protocol", "HTTP 2", "HTTP 3"],
      ["Missing bytes", "Earlier A", "Earlier B"],
    ],
    boundary:
      "Simulation · A single connection, complete later B bytes, independent headers, no application dependency. Only ordering constraints are modeled.",
  },
  "flow.hop@1": {
    ask: "Where did this request's 503 originate?",
    controls: [
      [
        "Edge record",
        "Generated before dispatch",
        "Relayed from origin",
        "Status only",
      ],
      ["Extra log", "Unrelated success", "No other log"],
    ],
    boundary:
      "Simulation · One reverse proxy and one origin. Extra log belongs to request Z. Diagnose K only.",
  },
  "flow.balanceLoad@1": {
    ask: "How are ten new requests assigned?",
    controls: [
      ["Unit", "Connection", "Request"],
      ["Eligible", "A and B", "A only"],
    ],
    boundary:
      "Simulation · Two new connections with 8 and 2 requests. Start round robin at A. No prior traffic or affinity.",
  },
  "flow.events@1": {
    ask: "Can this ordered event feed resume safely?",
    controls: [
      ["Last applied", "40", "41"],
      ["Oldest retained", "41", "42"],
    ],
    boundary:
      "Simulation · Contiguous event IDs required through 42. Replay after the applied ID. A gap requires a fresh snapshot under this policy.",
  },
  "flow.deadline@1": {
    ask: "Is another attempt eligible?",
    controls: [
      ["Write", "Unprotected", "Replay-safe by contract"],
      ["Backoff", "20 ms", "50 ms"],
    ],
    boundary:
      "Simulation · 500 ms deadline, 380 spent, minimum new attempt 80 ms. Retry eligibility only. No guarantee of success.",
  },
  "flow.boundaryTrace@1": {
    ask: "Where is the earliest supported failure?",
    controls: [
      ["Trace", "Name error", "Certificate mismatch", "Unavailable response"],
      ["Evidence", "Full", "Deadline only"],
    ],
    boundary:
      "Simulation · Fresh isolated navigation with no fallback. Hiding phase records also hides the final response. Use only displayed evidence.",
  },
  "flow.springBoot@1": {
    ask: "Can the catalog serve its first request?",
    boundary:
      "Simulation · Normal Boot startup with one synchronous loader. Observe immediately after successful refresh starts the runner.",
    controls: [
      ["Loader", "Running", "Finished"],
      ["Router", "Port check", "Readiness check"],
    ],
  },
  "flow.springDi@1": {
    ask: "Which gateway reaches checkout?",
    boundary:
      "Simulation · Single parameter g. Distinct bean names, no primary or priority. Only card has the card qualifier.",
    controls: [
      ["Adapters", "Bank only", "Bank and card"],
      ["Parameter", "Plain", "Card qualifier"],
    ],
  },
  "flow.springBeans@1": {
    ask: "Do two calls share a buffer?",
    boundary:
      "Simulation · Unproxied bean in one context. Field resolved once or provider queried per call.",
    controls: [
      ["Scope", "Singleton", "Prototype"],
      ["Access", "Field", "Provider"],
    ],
  },
  "flow.springAutoconfig@1": {
    ask: "Who supplies the exporter?",
    boundary:
      "Simulation · Independent custom exporter. Default requires SDK and absence of any Exporter after user registration.",
    controls: [
      ["Custom", "Outside scan", "Registered"],
      ["SDK", "Absent", "Present"],
    ],
  },
  "flow.springConfiguration@1": {
    ask: "Will binding produce a usable limit?",
    boundary:
      "Simulation · Packaged limit 8. CLI enabled. Validated integer minimum 1. No other sources.",
    controls: [
      ["CLI", "Absent", "Present"],
      ["Candidate", "2", "0"],
    ],
  },
  "flow.springProfiles@1": {
    ask: "Can dispatch resolve one sink?",
    boundary:
      "Simulation · File requires local, queue requires prod. No primary or other candidates.",
    controls: [
      ["Local", "Off", "On"],
      ["Prod", "Inactive", "Active"],
    ],
  },
  "flow.springMvc@1": {
    ask: "How far does a create request get?",
    boundary:
      "Simulation · Mapped POST consumes JSON only. Default MVC handling, valid credentials and no business failure.",
    controls: [
      ["Content type", "JSON", "Plain text"],
      ["Body", "Valid JSON", "Broken JSON"],
    ],
  },
  "flow.springValidation@1": {
    ask: "Does the handler run?",
    boundary:
      "Simulation · Standard MVC body conversion, no BindingResult. Quantity zero if readable. Only body validation can reject zero here.",
    controls: [
      ["Payload", "Readable", "Malformed"],
      ["Validation", "Disabled", "Enabled"],
    ],
  },
  "flow.springErrors@1": {
    ask: "Who translates the failure?",
    boundary:
      "Simulation · Configured MVC advice handles SoldOut as 409 and unknown errors as safe 500. Earlier filter owns its own errors.",
    controls: [
      ["Origin", "MVC", "Filter"],
      ["Failure", "SoldOut", "Unexpected"],
    ],
  },
  "flow.springService@1": {
    ask: "Can an invalid import reach storage?",
    boundary:
      "Simulation · Zero units. Controller always validates web input. Import calls service directly. Observe attempted writes.",
    controls: [
      ["Caller", "Web", "Import"],
      ["Rule", "Web only", "Also service"],
    ],
  },
  "flow.springTransactions@1": {
    ask: "Will the inserted row survive?",
    boundary:
      "Simulation · One successful JDBC insert, no outer transaction, auto-commit outside advice. Escaping exception and default rollback rules.",
    controls: [
      ["Call", "Proxy", "Self"],
      ["Exception", "Runtime", "Checked"],
    ],
  },
  "flow.springPropagation@1": {
    ask: "Which rows survive?",
    boundary:
      "Simulation · Outer order and successful proxied audit use separate tables. Enough connections. Outer failure forces rollback.",
    controls: [
      ["Audit", "REQUIRED", "REQUIRES_NEW"],
      ["Outer", "Commit", "Rollback"],
    ],
  },
  "flow.springRepositories@1": {
    ask: "Where does the new finder fail?",
    boundary:
      "Simulation · Eager derived query, entity property region. Schema validation disabled. Region column needed by valid query.",
    controls: [
      ["Finder", "Region", "Regoin typo"],
      ["Column", "Present", "Missing"],
    ],
  },
  "flow.springPagination@1": {
    ask: "What is on page two?",
    boundary:
      "Simulation · Descending IDs 8,7,6,5. Page size two, fresh read. Cursor is strictly below 7.",
    controls: [
      ["Paging", "Offset", "Cursor"],
      ["Change", "None", "Insert 9"],
    ],
  },
  "flow.springSecurityBoundary@1": {
    ask: "What can the caller learn?",
    boundary:
      "Simulation · Protected read, buyer role if signed in. Conceal foreign orders. No anonymous access.",
    controls: [
      ["Identity", "Anonymous", "Buyer A"],
      ["Order", "Owned by A", "Owned by B"],
    ],
  },
  "flow.springSecurityFilters@1": {
    ask: "Which configured chain applies?",
    boundary:
      "Simulation · First matching chain. Fallback denies all. Specific matcher is API only or includes reports.",
    controls: [
      ["Matcher", "API only", "API plus reports"],
      ["Path", "Orders API", "Reports"],
    ],
  },
  "flow.springCors@1": {
    ask: "Does the actual request leave the browser?",
    boundary:
      "Simulation · Cross-origin fetch. No preflight cache. Policy controls CORS headers only. Exclude other blockers.",
    controls: [
      ["Request", "Simple", "Custom header"],
      ["Origin", "Allowed", "Denied"],
    ],
  },
  "flow.springCsrf@1": {
    ask: "Does the CSRF gate pass?",
    boundary:
      "Simulation · Default protected POST, safe GET. Valid session and no other checks modeled.",
    controls: [
      ["Method", "GET", "POST"],
      ["Token", "Missing", "Matches"],
    ],
  },
  "flow.springTesting@1": {
    ask: "How many service calls occur?",
    boundary:
      "Simulation · Controller delegates unconditionally. MVC applies @Valid minimum one. Direct calls have no interceptors.",
    controls: [
      ["Path", "Direct", "MVC"],
      ["Quantity", "Zero", "One"],
    ],
  },
  "flow.springIntegrationTests@1": {
    ask: "What survives test rollback?",
    boundary:
      "Simulation · One isolated write. Direct REQUIRED joins test. HTTP worker commits independently. Cleanup after rollback removes fixture rows.",
    controls: [
      ["Execution", "Direct", "HTTP worker"],
      ["Cleanup", "None", "Explicit"],
    ],
  },
  "flow.springActuator@1": {
    ask: "Should the orchestrator restart this pod?",
    boundary:
      "Simulation · Thresholds crossed. Readiness needs local progress and DB. Liveness uses local progress only.",
    controls: [
      ["Process", "Healthy", "Stuck"],
      ["DB", "Reachable", "Down"],
    ],
  },
  "flow.springMetrics@1": {
    ask: "How many nonempty label combinations exist?",
    boundary:
      "Simulation · Ten distinct orders per outcome, disjoint IDs. One route template. Count label sets before histogram buckets.",
    controls: [
      ["Tag", "Template", "Raw ID"],
      ["Outcomes", "One", "Two"],
    ],
  },
  "flow.springAsync@1": {
    ask: "Where is failure observed?",
    boundary:
      "Simulation · External proxy with abort policy. Accepted task fails later. No other observers.",
    controls: [
      ["Pool", "Accept", "Reject"],
      ["Caller", "Ignores future", "Joins future"],
    ],
  },
  "flow.springEvents@1": {
    ask: "Will an unsent intent survive a crash?",
    boundary:
      "Simulation · Failure immediately after transaction completion before any callback. Only outbox has recovery polling.",
    controls: [
      ["Delivery", "Callback", "Outbox"],
      ["Finish", "Commit", "Rollback"],
    ],
  },
  "flow.springCache@1": {
    ask: "What will the next reader see?",
    boundary:
      "Simulation · Store now 12. Evicted cache retains version floor 2 for guarded puts. Miss reads store.",
    controls: [
      ["Fill", "Old 10 v1", "New 12 v2"],
      ["Policy", "Blind", "Atomic guard"],
    ],
  },
  "flow.springResilience@1": {
    ask: "Is another attempt eligible?",
    boundary:
      "Simulation · 500 ms total. Reserve 50 for reply. Delay 40 and attempt 120. Ambiguous writes require replay protection.",
    controls: [
      ["Elapsed", "200 ms", "320 ms"],
      ["Write", "Protected", "Unprotected"],
    ],
  },
  "flow.springIdempotency@1": {
    ask: "Can the retry create an order?",
    boundary:
      "Simulation · Existing committed K for buyer A only. Equal payload means equal fingerprint. Fresh claims succeed.",
    controls: [
      ["Caller", "Buyer A", "Buyer B"],
      ["Payload", "Same", "Changed"],
    ],
  },
  "flow.springDeployment@1": {
    ask: "Can a twelve-second export finish?",
    boundary:
      "Simulation · Single shutdown phase, constant remaining work, immediate drain, no extra overhead. Use the earlier limit.",
    controls: [
      ["Phase", "10 s", "20 s"],
      ["Platform", "8 s", "30 s"],
    ],
  },
  "flow.springSecurityTesting@1": {
    ask: "Which denial did this regression exercise?",
    boundary:
      "Simulation · Authenticated POST, valid body, token filter before owner check. Explicit 403 for foreign access.",
    controls: [
      ["Token", "Missing", "Valid"],
      ["Order", "Own", "Foreign"],
    ],
  },
  "flow.springSpringInterview@1": {
    ask: "Which conclusion does the incident support?",
    boundary:
      "Simulation · Atomic order and receipt, one attempt. Primary evidence or statement log only. Delivery can fail independently.",
    controls: [
      ["Evidence", "Insert log", "Committed receipt"],
      ["Reply", "Timed out", "Encoding failed"],
    ],
  },
  "flow.lldRequirements@1": {
    ask: "May B claim the last seat?",
    boundary:
      "Simulation · A holds until time 10 unless confirmed earlier. Single atomic decision. Confirmed bookings stay sold.",
    controls: [
      ["State", "Held", "Confirmed"],
      ["Time", "9", "10"],
    ],
  },
  "flow.lldResponsibilities@1": {
    ask: "Does a reprint match the original 105?",
    boundary:
      "Simulation · Base 100, original tax 5. Reprint reads a snapshot or recalculates.",
    controls: [
      ["Source", "Snapshot", "Live policy"],
      ["Current tax", "5", "8"],
    ],
  },
  "flow.lldValueObjects@1": {
    ask: "How many distinct keys remain?",
    boundary:
      "Simulation · Two orders with different IDs and 100 cents each. Immutable Money record or stable order ID.",
    controls: [
      ["Key", "Money", "Order ID"],
      ["Currency", "Both USD", "USD and EUR"],
    ],
  },
  "flow.lldBoundaries@1": {
    ask: "Does this substitute preserve the capacity contract?",
    boundary:
      "Simulation · One unit. Sequential claims without replenishment. Fake that always grants versus guarded decrement.",
    controls: [
      ["Adapter", "Always grant", "Guarded"],
      ["Claims", "One", "Two"],
    ],
  },
  "flow.lldUml@1": {
    ask: "What link remains after inspection?",
    boundary:
      "Simulation · Gate starts empty. Retaining gate records every inspection including denials. Ticket lives independently.",
    controls: [
      ["Storage", "Parameter only", "Keep field"],
      ["Ticket", "Active", "Expired"],
    ],
  },
  "flow.lldStrategy@1": {
    ask: "Can checkout release goods?",
    boundary:
      "Simulation · This shop ships only after settled payment. Legacy policy treats acceptance as payment. Honest policy distinguishes pending.",
    controls: [
      ["Policy", "Legacy", "Explicit"],
      ["Result", "Settled", "Submitted only"],
    ],
  },
  "flow.lldFactory@1": {
    ask: "Whose token does B send?",
    boundary:
      "Simulation · One region, A calls before B. Bound client retains first token. Stateless client receives token per call.",
    controls: [
      ["Lifetime", "Reuse", "Fresh"],
      ["Credentials", "Captured", "Per call"],
    ],
  },
  "flow.lldAdapter@1": {
    ask: "What amount does the legacy gateway receive?",
    boundary:
      "Simulation · USD cents to decimal dollars. Compare exact scaling with truncating Java integer division.",
    controls: [
      ["Conversion", "Scale two", "Divide integers"],
      ["Cents", "1200", "1250"],
    ],
  },
  "flow.lldDecorator@1": {
    ask: "How many invocations reach the meter?",
    boundary:
      "Simulation · One logical send, at most one safe retry, second attempt succeeds.",
    controls: [
      ["Meter", "Outer", "Inside retry"],
      ["First attempt", "Success", "Transient failure"],
    ],
  },
  "flow.lldObserver@1": {
    ask: "Who receives the event?",
    boundary:
      "Simulation · Ordered synchronous callbacks A then B. B succeeds. Isolation records each failure and continues.",
    controls: [
      ["Loop", "Fail fast", "Isolate"],
      ["A", "Returns", "Throws"],
    ],
  },
  "flow.lldState@1": {
    ask: "How many new refund intents result?",
    boundary:
      "Simulation · Serialized cancellations, paid refunds once, unpaid holds only release. Cancelled is terminal.",
    controls: [
      ["Initial", "Held", "Paid"],
      ["Calls", "Once", "Twice"],
    ],
  },
  "flow.lldCommands@1": {
    ask: "Does undo erase a later edit?",
    boundary:
      "Simulation · Original command wrote Oak at v5 from Elm. A collaborator may write Ash at v6.",
    controls: [
      ["Undo", "Blind", "Check v5"],
      ["Current", "Oak v5", "Ash v6"],
    ],
  },
  "flow.lldRepository@1": {
    ask: "What total appears above A's page?",
    boundary:
      "Simulation · Static five-row dataset. List always owner scoped. Compare a global count with matching predicate.",
    controls: [
      ["Count", "All rows", "Scoped"],
      ["Owner A", "Two rows", "Four rows"],
    ],
  },
  "flow.lldErrors@1": {
    ask: "Can the UI safely offer a new booking?",
    boundary:
      "Simulation · A confirmed refusal guarantees no allocation. Timeout is after submission. No duplicate protection across new bookings.",
    controls: [
      ["Signal", "Refusal", "Timeout"],
      ["UI", "Offer alternative", "Check status"],
    ],
  },
  "flow.lldConcurrency@1": {
    ask: "How many tickets are issued?",
    boundary:
      "Simulation · One shared unit. Split claims blindly write zero after a positive read. Atomic claims test and change together.",
    controls: [
      ["Claim", "Split", "Atomic"],
      ["Order", "Serial", "Overlapping reads"],
    ],
  },
  "flow.lldTesting@1": {
    ask: "Is the discount valid?",
    boundary:
      "Simulation · Fixed instant relative to expiry. Compare strict before with inclusive through.",
    controls: [
      ["Policy", "Exclusive", "Inclusive"],
      ["Clock", "1 ms before", "At expiry"],
    ],
  },
  "flow.lldReservation@1": {
    ask: "Does the occupied bay remain consistent?",
    boundary:
      "Simulation · Space seven is occupied under T2. One exit arrives. Free count increases only on a successful release.",
    controls: [
      ["Release", "Space only", "Ticket checked"],
      ["Event", "T1 stale", "T2 current"],
    ],
  },
  "flow.lldScheduler@1": {
    ask: "How many of four jobs are rejected?",
    boundary:
      "Simulation · Idle fixed workers, immediate dispatch before queueing, no completions during burst. Reject overflow.",
    controls: [
      ["Workers", "One", "Two"],
      ["Waiting slots", "One slot", "Two slots"],
    ],
  },
  "flow.lldRefactoring@1": {
    ask: "What discount is applied in cents?",
    boundary:
      "Simulation · Ten percent discount, positive half-up rounding to cents. Two equal lines.",
    controls: [
      ["Rounding", "Per line", "On total"],
      ["Each line", "5 cents", "10 cents"],
    ],
  },
  "flow.lldLldInterview@1": {
    ask: "Does the design guarantee one sale?",
    boundary:
      "Simulation · One permanent seat, concurrent buyers, no failures. Local maps are independent per replica. Shared uniqueness checked at commit.",
    controls: [
      ["Authority", "Local monitor", "Shared unique key"],
      ["Deployment", "One replica", "Two replicas"],
    ],
  },
  "flow.hldRequirements@1": {
    ask: "Does the window meet its latency promise?",
    boundary:
      "Simulation · Exactly 100 eligible requests. All successes except the indicated late responses.",
    controls: [
      ["Target", "95 percent", "99 percent"],
      ["Late", "One", "Four"],
    ],
  },
  "flow.hldEstimation@1": {
    ask: "How many workers cover peak plus one loss?",
    boundary:
      "Simulation · 150 reads per second per worker. Uniform cost, no shared bottleneck. One extra worker required.",
    controls: [
      ["Daily reads", "8.64 million", "17.28 million"],
      ["Peak factor", "Twice", "Four times"],
    ],
  },
  "flow.hldApis@1": {
    ask: "Can the old reader decode this receipt?",
    boundary:
      "Simulation · Old decoder requires numeric id. New shape either adds currency or replaces id with ref.",
    controls: [
      ["Decoder", "Strict", "Tolerant"],
      ["Shape", "Add field", "Replace id"],
    ],
  },
  "flow.hldOwnership@1": {
    ask: "How many grants are issued for one unit?",
    boundary:
      "Simulation · Both carts read before acting. Shared authority uses guarded decrement. Local authorities trust separate snapshots.",
    controls: [
      ["Authority", "Per cart", "Inventory"],
      ["Buyers", "One", "Two"],
    ],
  },
  "flow.hldBalancing@1": {
    ask: "Which worker receives the most requests?",
    boundary:
      "Simulation · Ten equal-cost calls on two connections pinned to A and B or alternated per request starting at A.",
    controls: [
      ["Unit", "Connection", "Request"],
      ["Split", "Nine to one", "Six to four"],
    ],
  },
  "flow.hldScaling@1": {
    ask: "How many reads finish each second?",
    boundary:
      "Simulation · 300 offered, 100 per app, database limit 150. No waiting or retries. Cache hits bypass storage.",
    controls: [
      ["Workers", "Two", "Three"],
      ["Cache", "Cold", "Half hit"],
    ],
  },
  "flow.hldCache@1": {
    ask: "Whose receipt does B receive?",
    boundary:
      "Simulation · Authorized callers with separate accounts. Empty cache, two reads. Scoped keys use trusted identity, fixed permissions.",
    controls: [
      ["Key", "Path only", "Buyer and path"],
      ["First reader", "A", "B"],
    ],
  },
  "flow.hldInvalidation@1": {
    ask: "What does a burst of four readers see?",
    boundary:
      "Simulation · Warm price 10. Write 11 before expiry. Readers arrive together immediately afterward. Coalescing per key.",
    controls: [
      ["On write", "Keep", "Evict"],
      ["Miss handling", "Separate", "Coalesced"],
    ],
  },
  "flow.hldCdn@1": {
    ask: "Which image bytes arrive?",
    boundary:
      "Simulation · One public edge holds fresh v1 under old path. Origin serves v2 under both paths. No browser cache.",
    controls: [
      ["URL", "Old path", "New path"],
      ["Edge", "Retain", "Purge old"],
    ],
  },
  "flow.hldPartitioning@1": {
    ask: "Does any shard exceed sixty reads per second?",
    boundary:
      "Simulation · Two shards each start at ten. Ninety additional requests either stay on A or split by item.",
    controls: [
      ["Partition", "Tenant", "Item"],
      ["Demand", "Even split", "80 on one item"],
    ],
  },
  "flow.hldReplication@1": {
    ask: "Can the local follower serve this session now?",
    boundary:
      "Simulation · Leader committed v9. No fallback. A guarded read refuses versions below nine.",
    controls: [
      ["Follower", "Version 8", "Version 9"],
      ["Contract", "Any local", "Minimum 9"],
    ],
  },
  "flow.hldMultiRegion@1": {
    ask: "May West accept writes under the stated rule?",
    boundary:
      "Simulation · Promotion requires enforced old-writer fencing and all seven acknowledged events. No alternate recovery source during this decision.",
    controls: [
      ["East", "Unknown", "Fenced"],
      ["West", "Through 6", "Through 7"],
    ],
  },
  "flow.hldQueues@1": {
    ask: "How many local effects commit?",
    boundary:
      "Simulation · One successful processing, one additional delivery only on lost acknowledgement. Unique receipt and effect share one transaction.",
    controls: [
      ["Consumer", "Blind", "Receipt guard"],
      ["ACK", "Observed", "Lost"],
    ],
  },
  "flow.hldStreaming@1": {
    ask: "What survives a crash between the two commits?",
    boundary:
      "Simulation · Single record at offset 42. Crash after first operation. On restart process any pending record once. Guard covers local effects only.",
    controls: [
      ["First commit", "Effect", "Cursor"],
      ["Consumer", "Blind", "Guarded"],
    ],
  },
  "flow.hldOutbox@1": {
    ask: "How many publications reach the broker?",
    boundary:
      "Simulation · Sale commits. One crash at the selected boundary. Only the outbox is recovered. Each send succeeds and the replacement completes.",
    controls: [
      ["Publisher", "Direct", "Outbox"],
      ["Crash", "Before send", "After send before mark"],
    ],
  },
  "flow.hldSagas@1": {
    ask: "Can this saga close now?",
    boundary:
      "Simulation · Room held. Policy reconciles unknown charges first. Definite decline requires observed release. Retry worker available.",
    controls: [
      ["Charge", "Declined", "Unknown"],
      ["Release", "Confirmed", "Unconfirmed"],
    ],
  },
  "flow.hldRateLimit@1": {
    ask: "How many calls pass in the next burst?",
    boundary:
      "Simulation · Initially empty. Capacity three, refill one token per second. All calls arrive after idle time with no interval.",
    controls: [
      ["Idle", "1 second", "5 seconds"],
      ["Burst", "Two calls", "Four calls"],
    ],
  },
  "flow.hldOverload@1": {
    ask: "How much work is left after five seconds?",
    boundary:
      "Simulation · Initial backlog 100, service 100 per second, constant new arrivals. Retries add 40 per second and never cancel prior work.",
    controls: [
      ["Fresh traffic", "80 per second", "120 per second"],
      ["Retries", "None", "40 per second"],
    ],
  },
  "flow.hldReliability@1": {
    ask: "Does the fixed window pass?",
    boundary:
      "Simulation · 10000 known-code attempts. Allow ten bad results. Known failures and timeouts are disjoint. Expected unknown codes outside population.",
    controls: [
      ["Failed redirects", "Four", "Eight"],
      ["Timeouts", "Two", "Five"],
    ],
  },
  "flow.hldObservability@1": {
    ask: "How much of K is still unexplained?",
    boundary:
      "Simulation · Root K lasts 900 ms. SQL K takes 40 ms. Acquisition is disjoint if correlated. Ignore the other trace.",
    controls: [
      ["Acquisition", "20 ms", "780 ms"],
      ["Correlation", "K", "Other request"],
    ],
  },
  "flow.hldDisasterRecovery@1": {
    ask: "Which recovery targets are met?",
    boundary:
      "Simulation · Data gap target at most five minutes. Restore target at most fifteen minutes from outage through validation.",
    controls: [
      ["Recovery point", "18 min gap", "1 min gap"],
      ["Validated service", "12 min", "20 min"],
    ],
  },
  "flow.hldFeed@1": {
    ask: "Where is the extra work paid?",
    boundary:
      "Simulation · One post, 1000 followers. Count inbox writes or read-time merges once per active follower. Ignore the common post write.",
    controls: [
      ["Mode", "Push", "Pull"],
      ["Readers", "100 active", "900 active"],
    ],
  },
  "flow.hldStorage@1": {
    ask: "Can the catalog publish the requested version?",
    boundary:
      "Simulation · Only v1 passed independent review. Require trusted size and digest match for publication. No other gates.",
    controls: [
      ["Target", "Version 1", "Version 2"],
      ["Metadata", "Match", "Mismatch"],
    ],
  },
  "flow.hldNotifications@1": {
    ask: "What is the strongest supported status?",
    boundary:
      "Simulation · One accepted submission. Only a verified matching delivery event advances state. Late acceptance cannot undo delivery.",
    controls: [
      ["Evidence", "No delivery event", "Delivery event"],
      ["Later notice", "None", "Old acceptance"],
    ],
  },
  "flow.hldHldInterview@1": {
    ask: "Can this resolver distinguish absence from outage?",
    boundary:
      "Simulation · Cold cache and temporary redirects. The origin alone can confirm existence. No alternate source.",
    controls: [
      ["Code", "Absent", "Exists"],
      ["Origin", "Up", "Down"],
    ],
  },
  "flow.devopsGit@1": {
    ask: "Does this clean text merge parse?",
    boundary:
      "Simulation · Separate module-level const bindings far apart. Each branch renames a different binding. No other declarations.",
    controls: [
      ["First name", "shared", "primary"],
      ["Second name", "shared", "secondary"],
    ],
  },
  "flow.devopsBuild@1": {
    ask: "Will the two archives be byte-identical?",
    boundary:
      "Simulation · Same fixed packager, ordering and metadata except the indicated entry timestamp. Changed payload has different bytes.",
    controls: [
      ["Payload", "Same", "Changed"],
      ["Timestamp", "Fixed", "Different"],
    ],
  },
  "flow.devopsCi@1": {
    ask: "Which stage stops this run?",
    boundary:
      "Simulation · All stages except the selected integration gate succeed. Manual release policy, approval cannot skip tests. Model only.",
    controls: [
      ["Integration", "Pass", "Fail"],
      ["Approval", "Pending", "Granted"],
    ],
  },
  "flow.devopsDeployment@1": {
    ask: "What release evidence is missing?",
    boundary:
      "Simulation · Staging approved A. Production requires the same digest and valid runtime settings. No rollout health inferred.",
    controls: [
      ["Running", "A", "B"],
      ["Config", "Valid", "Invalid"],
    ],
  },
  "flow.devopsContainers@1": {
    ask: "Can the next process read order 17?",
    boundary:
      "Simulation · Same named volume retained and reattached. No image changes, deletion or external backups. Local layer belongs to one container.",
    controls: [
      ["Data", "Local layer", "Volume"],
      ["Action", "Stop and start", "Replace"],
    ],
  },
  "flow.devopsImageSecurity@1": {
    ask: "How many layers must rebuild?",
    boundary:
      "Simulation · Four sequential cached layers in the existing simplified model. Base or source input changes. No independent stages here.",
    controls: [
      ["Change", "Base", "Source"],
      ["Fleet", "Old digest", "New digest"],
    ],
  },
  "flow.devopsNetworking@1": {
    ask: "Does ingress reach the service listener?",
    boundary:
      "Simulation · Separate namespaces. Gateway connects to service address on correct port. No other failure. Application authorization excluded.",
    controls: [
      ["Binding", "Loopback", "Service address"],
      ["Route", "Available", "Missing"],
    ],
  },
  "flow.devopsConfig@1": {
    ask: "Does this process accept the order?",
    boundary:
      "Simulation · Limit read at launch. Desired limit changed from 9 to 5. Valid quantities are positive and at most the active limit.",
    controls: [
      ["Process", "Original", "Replacement"],
      ["Quantity", "5", "7"],
    ],
  },
  "flow.devopsIam@1": {
    ask: "Which request is allowed?",
    boundary:
      "Simulation · Synthetic allow list for a valid worker. Only read input and create output are granted. Everything else denied.",
    controls: [
      ["Resource", "Input", "Output"],
      ["Action", "Read", "Create"],
    ],
  },
  "flow.devopsStorage@1": {
    ask: "How many KiB must this client write?",
    boundary:
      "Simulation · Idealized payload only. Mounted file supports aligned 4 KiB updates. Object API only accepts whole replacements. Ignore internal amplification.",
    controls: [
      ["API", "Block-backed file", "Whole object"],
      ["Object size", "64 KiB", "1024 KiB"],
    ],
  },
  "flow.devopsCompute@1": {
    ask: "How many requests must wait at arrival?",
    boundary:
      "Simulation · Two simultaneous slots per already warm instance. No completion or new startup during the instant observed.",
    controls: [
      ["Warm instances", "Zero", "Two"],
      ["Burst", "Four", "Eight"],
    ],
  },
  "flow.devopsOrchestration@1": {
    ask: "How many ready targets does this Service select?",
    boundary:
      "Simulation · Three desired, one deleted, replacement starting or ready. Ordinary readiness rules after propagation. Selector matches all or none.",
    controls: [
      ["Replacement", "Starting", "Ready"],
      ["Selector", "Matches", "Misses"],
    ],
  },
  "flow.devopsProbes@1": {
    ask: "What happens at the failure threshold?",
    boundary:
      "Simulation · One running pod. Startup succeeded. Three consecutive failures required. Observe the modeled trigger before recovery, other probes healthy.",
    controls: [
      ["Probe", "Readiness", "Liveness"],
      ["Failures", "Two", "Three"],
    ],
  },
  "flow.devopsRelease@1": {
    ask: "At what weight does the rollout stop?",
    boundary:
      "Simulation · Existing canary model with exact rates, sufficient samples, stable at 1 percent, candidate at 30 percent, threshold 5. Schema affects reversal only.",
    controls: [
      ["Gate", "Overall", "Candidate"],
      ["Schema", "Compatible", "Incompatible"],
    ],
  },
  "flow.devopsIac@1": {
    ask: "Does the original add-one plan still describe the change?",
    boundary:
      "Simulation · Initial desired three and observed two. Compare refreshed counts only, no real infrastructure operations. Any changed input requires review.",
    controls: [
      ["Desired", "Three", "Four"],
      ["Observed", "Two", "Four"],
    ],
  },
  "flow.devopsObservability@1": {
    ask: "What does the checkout metric say?",
    boundary:
      "Simulation · 100 eligible orders. Four process probes pass. Candidate handles 50, stable serves 50 successfully. Goal at least 95 percent.",
    controls: [
      ["Candidate successes", "20", "49"],
      ["Telemetry", "Probes only", "Order counts"],
    ],
  },
  "flow.devopsIncident@1": {
    ask: "Can the incident be closed under this policy?",
    boundary:
      "Simulation · Queue is empty. Policy requires representative traffic and three consecutive healthy intervals. Reduced intake hides rejected demand.",
    controls: [
      ["Intake", "Capped", "Normal"],
      ["Healthy intervals", "One", "Three"],
    ],
  },
  "flow.devopsBackup@1": {
    ask: "Is this restore candidate eligible?",
    boundary:
      "Simulation · Trusted snapshot has two records owned by A. Target count always two. Integrity and owner links both required. No live writes.",
    controls: [
      ["Checksum", "Matches", "Fails"],
      ["References", "Both A", "One missing owner"],
    ],
  },
  "flow.devopsCost@1": {
    ask: "What is the combined modeled charge?",
    boundary:
      "Simulation · Toy credits only. Two credits per instance-hour and per billed GB. No discounts, storage or request charges.",
    controls: [
      ["Compute", "20 hours", "40 hours"],
      ["Egress", "10 GB", "50 GB"],
    ],
  },
  "flow.devopsDevopsInterview@1": {
    ask: "What response fits the release gate?",
    boundary:
      "Simulation · Candidate errors exceed threshold. Routing back requires healthy stable instances and compatible stored data. Otherwise contain and repair.",
    controls: [
      ["Stable", "Healthy", "Unhealthy"],
      ["Data", "Compatible", "Incompatible"],
    ],
  },
  "flow.frontendForms@1": {
    ask: "Does Enter produce a request?",
    boundary:
      "Simulation · One constrained input. Default native validation and no custom key handling. The alternative is a standalone styled div with a pointer-only handler.",
    controls: [
      ["Control", "Native form", "Click only"],
      ["Value", "Valid", "Invalid"],
    ],
  },
  "flow.frontendResponsive@1": {
    ask: "Does this track set fit?",
    boundary:
      "Simulation · Idealized two tracks. Needs at least 480 px with automatic minima. Zero minima plus wrapping fit the container.",
    controls: [
      ["Minimum", "Automatic", "Zero plus wrap"],
      ["Width", "320 px", "640 px"],
    ],
  },
  "flow.frontendFocus@1": {
    ask: "Where does the learner land after close?",
    boundary:
      "Simulation · Explicit focus policy. On close prefer the original enabled trigger. Otherwise focus list heading.",
    controls: [
      ["Trigger", "Present", "Removed"],
      ["Policy", "Restore", "No fallback"],
    ],
  },
  "flow.frontendClosures@1": {
    ask: "Which book ID will be logged?",
    boundary:
      "Simulation · Callback created while selection is A. A snapshot copies the primitive ID. The callback runs after the chosen action.",
    controls: [
      ["Read", "Live binding", "Snapshot"],
      ["Action", "Keep A", "Switch B"],
    ],
  },
  "flow.frontendEventLoop@1": {
    ask: "What is the first callback after synchronous work?",
    boundary:
      "Simulation · One specified callback, plus a timer queued first. No other jobs. Promise is already settled.",
    controls: [
      ["Callback", "Promise reaction", "Second timer"],
      ["Script log", "One line", "Two lines"],
    ],
  },
  "flow.frontendPromises@1": {
    ask: "What happens to B after A rejects?",
    boundary:
      "Simulation · A always rejects first. B is pending, observes an abort if requested before completion, otherwise finishes.",
    controls: [
      ["Policy", "No abort", "Signal abort"],
      ["B", "Supports abort", "Ignores abort"],
    ],
  },
  "flow.frontendNarrowing@1": {
    ask: "What does qty plus one produce?",
    boundary:
      'Simulation · Payload has qty 2 or text "2". Guard accepts numeric properties only. Type assertion emits no conversion.',
    controls: [
      ["Boundary", "Assertion", "Guard"],
      ["Value", "Number", "Text"],
    ],
  },
  "flow.frontendUnions@1": {
    ask: "Which state can reach the receipt branch?",
    boundary:
      "Simulation · Discriminated result with done and failed. Only a correct discriminant check selects done.",
    controls: [
      ["Input", "Done", "Failed"],
      ["UI", "Check kind", "Assume done"],
    ],
  },
  "flow.frontendRendering@1": {
    ask: "How many modeled geometry flushes occur?",
    boundary:
      "Simulation · Four dirtying writes. Geometry reads force pending layout. Reads need only a final measurement, absent other observers.",
    controls: [
      ["Schedule", "Alternating", "Batched"],
      ["Read", "Current bounds", "No read"],
    ],
  },
  "flow.frontendHttpCache@1": {
    ask: "Does the browser need new response bytes?",
    boundary:
      "Simulation · Normal cache use. One public stored v1. If stale, validation is supported and no other cache intervenes.",
    controls: [
      ["Age", "Fresh", "Stale"],
      ["Origin", "Still v1", "Now v2"],
    ],
  },
  "flow.frontendStorage@1": {
    ask: "Where is the draft visible?",
    boundary:
      "Simulation · Same origin and account. Normal storage available. New tab independently opened without an opener.",
    controls: [
      ["Store", "Session", "Local"],
      ["Return", "Reload same tab", "New tab"],
    ],
  },
  "flow.frontendState@1": {
    ask: "What count appears after this event?",
    boundary:
      "Simulation · Initial 0. All updates from one event. No mixed replacements and updater functions.",
    controls: [
      ["Update", "Replacement", "Functional"],
      ["Calls", "Two", "Three"],
    ],
  },
  "flow.frontendEffects@1": {
    ask: "Which subscriptions remain after switching rooms?",
    boundary:
      "Simulation · A to B. Observe after ordinary update effects finish, outside the Strict Mode test cycle.",
    controls: [
      ["Dependency", "Room", "Empty list"],
      ["Cleanup", "Disconnect", "Absent"],
    ],
  },
  "flow.frontendKeys@1": {
    ask: "Does B inherit A's draft?",
    boundary:
      "Simulation · A and B with local editor state. Remove A or append C. Same component type. No external draft store.",
    controls: [
      ["Key", "Index", "Record ID"],
      ["Change", "Remove A", "Append C"],
    ],
  },
  "flow.frontendArchitecture@1": {
    ask: "What filter is shown after Back or a deep link?",
    boundary:
      "Simulation · Applied value starts open. Navigation sets all. The mirrored value has no synchronization after initial mount.",
    controls: [
      ["Source", "URL", "Duplicate local"],
      ["Navigation", "Back", "Fresh URL entry"],
    ],
  },
  "flow.frontendRaces@1": {
    ask: "What result is visible after both replies?",
    boundary:
      "Simulation · A issued before B. Guard compares the completion's ID with the active B ID. No errors or cancellation.",
    controls: [
      ["Policy", "Arrival wins", "Latest request"],
      ["Last reply", "A", "B"],
    ],
  },
  "flow.frontendNextRendering@1": {
    ask: "Can a click run the React handler now?",
    boundary:
      "Simulation · Initial HTML is already visible. No progressive form handler. Matching initial render, successful client script if loaded.",
    controls: [
      ["Module", "Not hydrated", "Hydrated"],
      ["Page", "Prerendered", "Request rendered"],
    ],
  },
  "flow.frontendNextCache@1": {
    ask: "What price does the next server render use?",
    boundary:
      "Simulation · Next.js 16 production, Cache Components disabled. This route renders per request. Explicit server fetch policy, warm cache at 10, origin 12. No later CDN or client cache.",
    controls: [
      ["Fetch", "Force cache", "No store"],
      ["Entry", "Retained", "Invalidated"],
    ],
  },
  "flow.frontendNextRouting@1": {
    ask: "Does the layout's local toggle survive?",
    boundary:
      "Simulation · One internal link between sibling routes under the same root layout or a full document reload. No durable toggle store.",
    controls: [
      ["Navigation", "Client link", "Reload"],
      ["State owner", "Shared layout", "Leaving page"],
    ],
  },
  "flow.frontendPerformance@1": {
    ask: "How long must input wait before handling?",
    boundary:
      "Simulation · Idealized one uninterrupted task. Input arrives at t=15 ms. After task completion this input runs immediately. Ignore all later stages.",
    controls: [
      ["Task length", "10 ms", "90 ms"],
      ["Input", "At 15 ms", "At 5 ms"],
    ],
  },
  "flow.frontendSecurity@1": {
    ask: "What does the user see?",
    boundary:
      "Simulation · Benign label string either plain or containing bold markup. Compare text presentation with a modeled rich rendering path. Protected requests always server checked.",
    controls: [
      ["Input", "Title", "Tagged title"],
      ["Sink", "Text", "Rich rendering"],
    ],
  },
  "flow.frontendTesting@1": {
    ask: "Which observation can this test establish?",
    boundary:
      "Simulation · Decoder unit test has no DOM or HTTP. Browser fixture controls a delayed response and observes the accessible view.",
    controls: [
      ["Boundary", "Decoder unit", "Browser"],
      ["Check", "Validate receipt", "Pending before reply"],
    ],
  },
  "flow.frontendApiRecovery@1": {
    ask: "What should the client show after exact replay?",
    boundary:
      "Simulation · An API that checks saved operation receipts before revision rules. K and body identical. Current revision is already 5.",
    controls: [
      ["Receipt", "K saved", "K absent"],
      ["Client", "Exact retry", "Change only key"],
    ],
  },
  "flow.frontendDebugging@1": {
    ask: "Which boundary does the evidence support?",
    boundary:
      "Simulation · UI shows 2 after two saves. K1 response arrives last. A correlated primary read either shows 3 or is unavailable.",
    controls: [
      ["Read", "Shows 3", "Unavailable"],
      ["Trace", "Old response wrote UI", "No UI commit log"],
    ],
  },
};
export function simulate(id: StudioRef, [a, b, c]: number[]): string[] {
  switch (id) {
    case "flow.springBoot@1":
      return [
        ["Prices incomplete", "Prices installed"][a],
        [
          "Port admits too early",
          "Readiness holds traffic",
          "Port admits loaded catalog",
          "Readiness permits traffic",
        ][2 * a + b],
      ];
    case "flow.springDi@1":
      return [
        ["Only bank exists", "Two type matches"][a],
        [
          "Bank injected",
          "No card candidate",
          "Ambiguous dependency",
          "Card injected",
        ][2 * a + b],
      ];
    case "flow.springBeans@1":
      return [
        ["Context caches instance", "Each lookup constructs"][a],
        [
          "Same field",
          "Same cached bean",
          "Same captured job",
          "Distinct jobs",
        ][2 * a + b],
      ];
    case "flow.springAutoconfig@1":
      return [
        ["No custom definition", "User definition wins"][a],
        [
          "No exporter",
          "Default exporter",
          "Custom exporter alone",
          "Default backs off",
        ][2 * a + b],
      ];
    case "flow.springConfiguration@1":
      return [
        ["Use packaged value", "Bind CLI integer"][a],
        ["Limit 8", "Unused zero, limit 8", "Limit 2", "Validation fails"][
          2 * a + b
        ],
      ];
    case "flow.springProfiles@1": {
      const names = [...(a ? ["file"] : []), ...(b ? ["queue"] : [])];
      return [
        a ? "File enabled" : "File absent",
        b ? "Queue enabled" : "Queue absent",
        names.length === 1
          ? "Inject " + names[0]
          : names.length
            ? "Ambiguous"
            : "No candidate",
      ];
    }
    case "flow.springMvc@1":
      return [
        ["JSON route matches", "Consumes condition rejects"][a],
        [
          "Controller called",
          "400 before handler call",
          "415 unsupported type",
          "415 before parsing",
        ][2 * a + b],
      ];
    case "flow.springValidation@1":
      return [
        ["Object built", "Cannot construct body"][a],
        [
          "Handler receives zero",
          "Minimum rejects zero",
          "Conversion fails",
          "Never reaches validation",
        ][2 * a + b],
      ];
    case "flow.springErrors@1":
      return [
        ["MVC resolver sees exception", "No dispatch occurred"][a],
        [
          "409 SOLD_OUT",
          "500 INTERNAL",
          "Filter must translate conflict",
          "Filter must handle fault",
        ][2 * a + b],
      ];
    case "flow.springService@1":
      return [
        ["Web rejects zero", "Import bypasses controller"][a],
        [
          "No write",
          "Stops at web layer",
          "Write attempted",
          "Service rejects zero",
        ][2 * a + b],
      ];
    case "flow.springTransactions@1": {
      return [
        a ? "Self call skips advice" : "Proxy starts transaction",
        a ? "JDBC auto-commit" : "Insert pending",
        b ? "Checked exception" : "Runtime exception",
        a || b ? "Row survives" : "Rolled back",
      ];
    }
    case "flow.springPropagation@1": {
      return [
        a ? "Separate audit commit" : "Audit joins order",
        b ? "Outer rollback" : "Outer commit",
        "Orders " + (1 - b) + " · audits " + (a || !b ? 1 : 0),
      ];
    }
    case "flow.springRepositories@1":
      return [
        ["Property resolves", "Java property missing"][a],
        [
          "Query can execute",
          "SQL references missing column",
          "Repository creation fails",
          "Typo fails before SQL",
        ][2 * a + b],
      ];
    case "flow.springPagination@1": {
      const rows = b ? [9, 8, 7, 6, 5] : [8, 7, 6, 5];
      const rest = a ? rows.filter((id) => id < 7) : rows.slice(2);
      return [
        "Now " + rows.join(", "),
        a ? "Seek below 7" : "Skip " + rows.slice(0, 2).join(", "),
        "Page " + rest.slice(0, 2).join(", "),
      ];
    }
    case "flow.springSecurityBoundary@1":
      return [
        ["Authentication required", "Apply owner scope"][a],
        [
          "401 login required",
          "401 before owner lookup",
          "200 with own data",
          "404 concealed",
        ][2 * a + b],
      ];
    case "flow.springSecurityFilters@1":
      return [
        ["Only API matches first", "Reports also covered"][a],
        [
          "API chain",
          "Fallback denies",
          "Specific chain handles API",
          "Specific chain handles reports",
        ][2 * a + b],
      ];
    case "flow.springCors@1":
      return [
        ["No preflight required", "Browser asks permission"][a],
        [
          "Sent and readable",
          "Sent but response hidden",
          "Sent after preflight",
          "Blocked before actual call",
        ][2 * a + b],
      ];
    case "flow.springCsrf@1":
      return [
        ["Safe read exempt", "Write requires proof"][a],
        [
          "Continue without token",
          "Continue on GET",
          "403 before transfer",
          "Continue to authorization",
        ][2 * a + b],
      ];
    case "flow.springTesting@1":
      return [
        ["No argument resolver", "MVC checks minimum"][a],
        [
          "One invalid delegation",
          "One valid delegation",
          "Zero calls",
          "One validated call",
        ][2 * a + b],
      ];
    case "flow.springIntegrationTests@1":
      return [
        ["Joined test transaction", "Server transaction commits"][a],
        ["No row", "Still empty", "One leaked row", "Fixture removed"][
          2 * a + b
        ],
      ];
    case "flow.springActuator@1":
      return [
        ["Liveness passes", "Liveness fails"][a],
        [
          "Serve normally",
          "Remove traffic only",
          "Restart instance",
          "Restart for local failure",
        ][2 * a + b],
      ];
    case "flow.springMetrics@1": {
      const keys = (a ? 10 : 1) * (b + 1);
      return [
        a ? "10 unique values per outcome" : "One template per outcome",
        1 + b + " outcomes",
        "Label sets " + keys,
      ];
    }
    case "flow.springAsync@1":
      return [
        ["Task queued", "Submission throws"][a],
        [
          "Caller misses failure",
          "Join reports failure",
          "Immediate rejection",
          "No future to join",
        ][2 * a + b],
      ];
    case "flow.springEvents@1":
      return [
        ["No durable intent", "Intent written with order"][a],
        [
          "Callback lost",
          "No committed order",
          "Pending row survives",
          "Intent rolled back",
        ][2 * a + b],
      ];
    case "flow.springCache@1":
      return [
        ["Delayed old read", "Current read"][a],
        [
          "Hit stale 10",
          "Reject then load 12",
          "Hit fresh 12",
          "Version accepted at 12",
        ][2 * a + b],
      ];
    case "flow.springResilience@1": {
      const remaining = 500 - (a ? 320 : 200) - 50;
      return [
        remaining + " ms available",
        "Need 40 + 120 = 160 ms",
        b
          ? "Unsafe to repeat"
          : remaining < 160
            ? "Too little time"
            : "Eligible for retry",
      ];
    }
    case "flow.springIdempotency@1":
      return [
        ["Receipt found", "Different owner scope"][a],
        [
          "Replay order 17",
          "Conflict, no write",
          "New B order",
          "New claim for B",
        ][2 * a + b],
      ];
    case "flow.springDeployment@1": {
      const limit = Math.min(a ? 20 : 10, b ? 30 : 8);
      return [
        "Phase " + (a ? 20 : 10) + " s",
        "Earlier limit " + limit + " s",
        limit < 12 ? "Export interrupted" : "Export completes",
      ];
    }
    case "flow.springSecurityTesting@1":
      return [
        ["Stopped by token filter", "Ownership evaluated"][a],
        [
          "403 before own check",
          "403 without ownership evidence",
          "Write succeeds",
          "403 at owner policy",
        ][2 * a + b],
      ];
    case "flow.springSpringInterview@1":
      return [
        ["Statement success only", "Durable outcome observed"][a],
        [
          "Timeout leaves commit unknown",
          "Encoding error alone cannot prove commit",
          "Order survived timeout",
          "Order survived response error",
        ][2 * a + b],
      ];
    case "flow.lldRequirements@1":
      return [
        ["Evaluate live hold", "Confirmed seat consumed"][a],
        ["Wait for expiry", "Claim now", "Already sold", "Still sold"][
          2 * a + b
        ],
      ];
    case "flow.lldResponsibilities@1":
      return [
        ["Use stored total", "Recompute tax"][a],
        [
          "105 preserved",
          "Still 105",
          "105 by coincidence",
          "108 contradicts payment",
        ][2 * a + b],
      ];
    case "flow.lldValueObjects@1": {
      const values = a ? ["41", "42"] : ["100 USD", b ? "100 EUR" : "100 USD"];
      return [
        a ? "Order IDs" : "Money components",
        values.join(" vs "),
        "Distinct " + new Set(values).size,
      ];
    }
    case "flow.lldBoundaries@1":
      return [
        ["No stock mutation", "Decrement on success"][a],
        [
          "One win hides bug",
          "Two wins violate capacity",
          "One valid win",
          "One win then refusal",
        ][2 * a + b],
      ];
    case "flow.lldUml@1":
      return [
        ["No field assigned", "Gate retains ticket"][a],
        [
          "Open, no link",
          "Deny, no link",
          "Open with reference",
          "Deny with reference",
        ][2 * a + b],
      ];
    case "flow.lldStrategy@1":
      return [
        ["Acceptance counts as paid", "Check settlement"][a],
        [
          "Ship paid order",
          "Premature shipment",
          "Ship after settlement",
          "Hold pending order",
        ][2 * a + b],
      ];
    case "flow.lldFactory@1":
      return [
        ["Reuse first client", "Construct B client"][a],
        ["Wrong token A", "Explicit token B", "Captured B", "Per-call B"][
          2 * a + b
        ],
      ];
    case "flow.lldAdapter@1": {
      const cents = b ? 1250 : 1200;
      return [
        a ? "Discard " + (cents % 100) + " cents" : "Scale by 100",
        "USD " + (a ? Math.trunc(cents / 100) : cents / 100).toFixed(2),
      ];
    }
    case "flow.lldDecorator@1":
      return [
        ["Count logical sends", "Count delegate attempts"][a],
        ["1 operation", "1 operation after retry", "1 attempt", "2 attempts"][
          2 * a + b
        ],
      ];
    case "flow.lldObserver@1":
      return [
        ["Propagate first exception", "Catch per callback"][a],
        [
          "A and B succeed",
          "B skipped",
          "Both complete",
          "A fails and B completes",
        ][2 * a + b],
      ];
    case "flow.lldState@1": {
      let paid = Boolean(a),
        intents = 0;
      const steps = [paid ? "Paid" : "Held"];
      for (let n = 0; n <= b; n++) {
        if (paid) intents++;
        steps.push(
          n
            ? "Already cancelled"
            : paid
              ? "Cancel and queue refund"
              : "Release unpaid hold",
        );
        paid = false;
      }
      return [...steps, "Refund intents " + intents];
    }
    case "flow.lldCommands@1":
      return [
        ["Always restore Elm", "Compare version first"][a],
        [
          "Restores Elm",
          "Loses Ash",
          "Accept inverse change",
          "Conflict preserves Ash",
        ][2 * a + b],
      ];
    case "flow.lldRepository@1":
      return [
        ["Ignore owner in total", "Reuse visibility predicate"][a],
        ["5 leaks three", "5 leaks one", "2 accurate", "4 accurate"][2 * a + b],
      ];
    case "flow.lldErrors@1":
      return [
        ["Known negative result", "Allocation unresolved"][a],
        [
          "Safe alternative",
          "Optional confirmation",
          "Risk double booking",
          "Reconcile first",
        ][2 * a + b],
      ];
    case "flow.lldConcurrency@1": {
      const first = 1,
        after = first - 1,
        second = b && !a ? first : after;
      return [
        a ? "Guard at update" : "Read then write",
        "A takes one",
        "B decides on " + second,
        "Tickets " + (1 + second),
      ];
    }
    case "flow.lldTesting@1":
      return [
        ["Require earlier instant", "Allow equality"][a],
        [
          "Valid before",
          "Expired at equality",
          "Valid before deadline",
          "Valid at equality",
        ][2 * a + b],
      ];
    case "flow.lldReservation@1":
      return [
        ["Match bay regardless of ticket", "Match current occupancy"][a],
        [
          "Incorrectly frees B",
          "Correctly frees B",
          "Preserves B",
          "Releases B once",
        ][2 * a + b],
      ];
    case "flow.lldScheduler@1": {
      const running = a + 1,
        waiting = Math.min(b + 1, 4 - running);
      return [
        "Running " + running,
        "Waiting " + waiting,
        "Rejected " + (4 - running - waiting),
      ];
    }
    case "flow.lldRefactoring@1": {
      const line = b ? 10 : 5;
      const units = a ? 2 * line : line;
      const rounded = Math.round(units / 10);
      return [
        a ? "Combine " + units + " cents" : "Each line " + units + " cents",
        units / 10 + " rounds to " + rounded,
        "Discount " + (a ? rounded : 2 * rounded) + " cents",
      ];
    }
    case "flow.lldLldInterview@1":
      return [
        ["Lock scope is one replica", "All writers share constraint"][a],
        [
          "One winner locally",
          "Both can sell",
          "One committed winner",
          "One winner across replicas",
        ][2 * a + b],
      ];
    case "flow.hldRequirements@1": {
      const late = b ? 4 : 1,
        goal = a ? 99 : 95;
      return [
        "Require " + goal,
        "On time " + (100 - late),
        100 - late >= goal ? "Meets target" : "Misses target",
      ];
    }
    case "flow.hldEstimation@1": {
      const peak = estimateLinks(
        0,
        8640000 * (a + 1),
        1,
        0,
        b ? 4 : 2,
      ).resolvePeak;
      return [
        "Mean " + 100 * (a + 1) + " per second",
        "Peak " + peak,
        "Install " + (Math.ceil(peak / 150) + 1),
      ];
    }
    case "flow.hldApis@1": {
      return [
        a ? "Unknown keys ignored" : "Unknown keys forbidden",
        b ? "Required id missing" : a ? "Read id 7" : "Reject currency",
      ];
    }
    case "flow.hldOwnership@1": {
      const wins = a ? 1 : b + 1;
      return [
        a ? "One guarded counter" : "Cart snapshots decide",
        "Grants " + wins,
        wins > 1 ? "Oversold" : "Within capacity",
      ];
    }
    case "flow.hldBalancing@1": {
      const x = a ? 5 : b ? 6 : 9;
      return [
        a ? "Alternate calls" : "Preserve sockets",
        "A " + x + " · B " + (10 - x),
        x === 5 ? "Tie" : "A busiest",
      ];
    }
    case "flow.hldScaling@1": {
      const x = routeTraffic({
        offered: 300,
        instances: a + 2,
        hitPercent: b * 50,
        dbLimit: 150,
        failure: "none",
      });
      return [
        "Admitted " + (300 - x.rejectedAtApp),
        "Database offered " + x.dbOffered,
        "Completed " + x.completed,
      ];
    }
    case "flow.hldCache@1": {
      const hit = !a || b;
      return [
        a ? "Scope includes buyer" : "Shared lookup",
        hit ? "Cache hit" : "Fetch for B",
        !a && !b ? "Leak A" : "Receipt B",
      ];
    }
    case "flow.hldInvalidation@1": {
      const warm = changeCache(coldCache, "read", 30, false, false).state;
      const write = changeCache(warm, "write", 30, !!a, false);
      const read = changeCache(write.state, "burst", 30, false, !!b);
      return [write.message, read.message, "Origin reads " + read.dbReads];
    }
    case "flow.hldCdn@1": {
      return [
        a ? "New key absent" : b ? "Old entry removed" : "Old entry eligible",
        !a && !b ? "Edge returns v1" : "Origin returns v2",
      ];
    }
    case "flow.hldPartitioning@1": {
      const x = a ? (b ? 80 : 45) : 90;
      return [
        a ? "Route by item" : "All tenant traffic to A",
        "A " + (10 + x) + " · B " + (100 - x),
        10 + x > 60 ? "Over capacity" : "Fits",
      ];
    }
    case "flow.hldReplication@1": {
      return [
        "Local version " + (8 + a),
        !a && b ? "Wait or refuse" : "Return v" + (8 + a),
      ];
    }
    case "flow.hldMultiRegion@1": {
      return [
        a ? "Exclusive authority" : "Overlap possible",
        b ? "No event gap" : "Missing event 7",
        a && b ? "Promote" : "Keep writes paused",
      ];
    }
    case "flow.hldQueues@1": {
      return [
        a ? "Check unique message key" : "Always apply",
        "Deliveries " + (1 + b),
        "Effects " + (1 + (!a ? b : 0)),
      ];
    }
    case "flow.hldStreaming@1": {
      return [
        a ? "Resume at 43" : "Replay 42",
        b ? "Check event identity" : "Unconditional increment",
        "Effects " + (a ? 0 : b ? 1 : 2),
      ];
    }
    case "flow.hldOutbox@1": {
      return [
        a ? "Pending intent survives" : "No recovery record",
        b ? "First send completed" : "First send absent",
        "Publications " + (a + b),
      ];
    }
    case "flow.hldSagas@1": {
      return [
        a ? "Reconcile payment" : "Payment refused",
        b ? "Hold status unresolved" : "Room released",
        a ? "Investigate charge" : b ? "Retry release" : "Close saga",
      ];
    }
    case "flow.hldRateLimit@1": {
      let bucket = { time: 0, tokens: 0 },
        accepted = 0;
      const time = a ? 5 : 1;
      for (let n = 0; n < 2 + 2 * b; n++) {
        const r = takeToken(bucket, time, 3, 1);
        bucket = r.bucket;
        accepted += Number(r.allowed);
      }
      return [
        "Start with " + Math.min(3, time),
        "Accepted " + accepted,
        "Denied " + (2 + 2 * b - accepted),
      ];
    }
    case "flow.hldOverload@1": {
      const incoming = 80 + 40 * (a + b);
      return [
        "Admit " + incoming + " per second",
        "Net per second " + (incoming - 100),
        "Backlog " + Math.max(0, 100 + 5 * (incoming - 100)),
      ];
    }
    case "flow.hldReliability@1": {
      const bad = 4 + 4 * a + 2 + 3 * b;
      return [
        "Server failures " + (4 + 4 * a),
        "Total bad " + bad,
        bad <= 10 ? "Pass" : "Breach",
      ];
    }
    case "flow.hldObservability@1": {
      const wait = a ? 780 : 20;
      return [
        "K SQL 40",
        b ? "Discard unrelated wait" : "K wait " + wait,
        "Unexplained " + (860 - (b ? 0 : wait)) + " ms",
      ];
    }
    case "flow.hldDisasterRecovery@1": {
      return [
        a ? "Data gap within five" : "Too much history lost",
        b ? "Recovery took too long" : "Service restored in budget",
        "Targets met " + (a + 1 - b),
      ];
    }
    case "flow.hldFeed@1": {
      return [
        a ? "Read-time merge" : "Precompute inboxes",
        "Active " + (b ? 900 : 100),
        "Writes " + (a ? 0 : 1000) + " · merges " + (a ? (b ? 900 : 100) : 0),
      ];
    }
    case "flow.hldStorage@1": {
      return [
        a ? "Review covers another version" : "Review applies",
        b ? "Metadata disagrees" : "Metadata matches",
        a || b ? "Hold publication" : "Publish v1",
      ];
    }
    case "flow.hldNotifications@1": {
      return [
        a ? "Delivery confirmed" : "Submission only",
        b ? "Ignore older notice" : "No new notice",
        a ? "Delivered" : "Accepted",
      ];
    }
    case "flow.hldHldInterview@1": {
      const result = resolveLink(!!a, false, !b, false);
      return [
        a ? "Fixture has mapping" : "Fixture lacks mapping",
        result.path,
        "HTTP " + result.status,
      ];
    }
    case "flow.devopsGit@1": {
      return [
        a ? "First binds primary" : "First binds shared",
        b ? "Second binds secondary" : "Second binds shared",
        !a && !b ? "Duplicate binding" : "Parses",
      ];
    }
    case "flow.devopsBuild@1": {
      return [
        a ? "Class bytes differ" : "Class bytes match",
        b ? "Entry times differ" : "Entry times fixed",
        a || b ? "Distinct archives" : "Identical archives",
      ];
    }
    case "flow.devopsCi@1": {
      const p = runPipeline(a ? "integration" : "none", false, !!b);
      return [
        "Integration " + p.steps[3].state,
        p.image ? "Image built" : "No image",
        "Deployment " + p.steps.at(-1)!.state,
      ];
    }
    case "flow.devopsDeployment@1": {
      return [
        a ? "Untested digest" : "Tested digest",
        b ? "Runtime invalid" : "Settings valid",
        "Gates missing " + (a + b),
      ];
    }
    case "flow.devopsContainers@1": {
      const written = containerStep(newContainer, "write", !!a);
      const next = containerStep(written, b ? "replace" : "stop-start", !!a);
      return [
        a ? "Use mounted volume" : "Use local layer",
        b ? "Fresh container" : "Same container",
        orderInContainer(next, !!a) ?? "Missing",
      ];
    }
    case "flow.devopsImageSecurity@1": {
      const rebuilt = buildLayers(a ? "source" : "base").filter(
        (row) => row.rebuilt,
      );
      return [
        "First changed " + rebuilt[0].name,
        "Rebuild " + rebuilt.length,
        b ? "New image running" : "Old image still running",
      ];
    }
    case "flow.devopsNetworking@1": {
      return [
        a ? "Listener on service address" : "Listener limited to loopback",
        b ? "No route" : "Route exists",
        a && !b ? "Connected" : "No connection",
      ];
    }
    case "flow.devopsConfig@1": {
      const limit = a ? 5 : 9;
      return [
        "Active limit " + limit,
        "Quantity " + (5 + 2 * b),
        5 + 2 * b <= limit ? "Accept" : "Refuse",
      ];
    }
    case "flow.devopsIam@1": {
      return [
        a ? "Output allows create" : "Input allows read",
        b ? "Requests creation" : "Requests reading",
        a === b ? "Allowed" : "Denied",
      ];
    }
    case "flow.devopsStorage@1": {
      return [
        a ? "Replace full payload" : "Write one block",
        "Source size " + (b ? 1024 : 64),
        "Client KiB " + (a ? (b ? 1024 : 64) : 4),
      ];
    }
    case "flow.devopsCompute@1": {
      const slots = a * 4,
        n = 4 * (1 + b);
      return [
        "Warm slots " + slots,
        "Incoming " + n,
        "Wait " + Math.max(0, n - slots),
      ];
    }
    case "flow.devopsOrchestration@1": {
      const p = reconcilePods(3, "deleted")[a ? 3 : 2].pods;
      const ready = p.filter((x) => x.state === "Ready").length;
      return [
        "Present " + p.length,
        "Ready " + ready,
        "Selected " + (b ? 0 : ready),
      ];
    }
    case "flow.devopsProbes@1": {
      const mode = a ? "liveness" : "readiness";
      const pod = reconcilePods(1, mode)[b].pods[0];
      return ["Checking " + mode, pod.state, "Restarts " + pod.restarts];
    }
    case "flow.devopsRelease@1": {
      const r = traceRelease(
        "canary",
        "errors",
        a ? "candidate" : "overall",
        b ? "incompatible" : "compatible",
      );
      return [
        a ? "Inspect candidate" : "Inspect fleet",
        "Stop at " + r.weight + "%",
        r.canRollback
          ? "Traffic reversal allowed"
          : "Resolve compatibility first",
      ];
    }
    case "flow.devopsIac@1": {
      const delta = 3 + a - (2 + 2 * b);
      return [
        "Target " + (3 + a),
        "Refreshed delta " + delta,
        a || b ? "New review required" : "Original inputs match",
      ];
    }
    case "flow.devopsObservability@1": {
      const good = a ? 99 : 70;
      return [
        "Candidate input " + (good - 50),
        b ? "Observed good " + good : "Order series unavailable",
        b
          ? good >= 95
            ? "Meets goal"
            : "Below goal"
          : "Probe data insufficient",
      ];
    }
    case "flow.devopsIncident@1": {
      return [
        a ? "Normal demand" : "Load still suppressed",
        b ? "Stable window" : "Window too short",
        a && b ? "Close under policy" : "Continue observation",
      ];
    }
    case "flow.devopsBackup@1": {
      return [
        a ? "Byte verification fails" : "Bytes verified",
        b ? "Orphan found" : "Owners resolve",
        a || b ? "Do not promote" : "Pass modeled checks",
      ];
    }
    case "flow.devopsCost@1": {
      const hours = 20 * (a + 1),
        gb = 10 + 40 * b;
      return [
        "Compute " + hours * 2,
        "Egress " + gb * 2,
        "Credits " + usageCost(hours, gb, 2, 2),
      ];
    }
    case "flow.devopsDevopsInterview@1": {
      return [
        a ? "No healthy fallback" : "Stable healthy",
        b ? "Old reader blocked" : "Old reader compatible",
        a || b ? "Contain and repair" : "Return traffic and verify",
      ];
    }
    case "flow.frontendForms@1": {
      return [
        a ? "No native submit" : "Form owns Enter",
        b ? "Invalid quantity" : "Valid quantity",
        a || b ? "No request" : "Submit once",
      ];
    }
    case "flow.frontendResponsive@1": {
      const width = b ? 640 : 320;
      return [
        "Container " + width,
        "Intrinsic floor " + (a ? 0 : 480),
        !a && !b ? "Overflow 160" : "Fits",
      ];
    }
    case "flow.frontendFocus@1": {
      return [
        a ? "Trigger absent" : "Trigger connected",
        b
          ? "Application lost focus context"
          : a
            ? "Focus list heading"
            : "Focus trigger",
      ];
    }
    case "flow.frontendClosures@1": {
      return [
        a ? "Copy ID at scheduling" : "Read at invocation",
        b ? "Selection B" : "Selection A",
        !a && b ? "Logs B" : "Logs A",
      ];
    }
    case "flow.frontendEventLoop@1": {
      return [
        b ? "Sync A, B" : "Sync A",
        a ? "Two timer registrations" : "Microtask pending",
        a ? "First timer" : "Promise reaction",
      ];
    }
    case "flow.frontendPromises@1": {
      return [
        "Wrapper rejected",
        a ? "Abort requested" : "No cancellation requested",
        a && !b ? "B stopped locally" : "B completes",
      ];
    }
    case "flow.frontendNarrowing@1": {
      return [
        a ? "Check property type" : "Trust annotation",
        b ? (a ? "Reject payload" : "Result 21") : "Result 3",
      ];
    }
    case "flow.frontendUnions@1": {
      return [
        a ? "Error data" : "Receipt present",
        a ? (b ? "Invalid access" : "Retry branch") : "Show receipt",
      ];
    }
    case "flow.frontendRendering@1": {
      return [
        a ? "Group all writes" : "Alternate operations",
        b
          ? "Layout may wait for rendering"
          : a
            ? "One synchronous flush"
            : "Four synchronous flushes",
      ];
    }
    case "flow.frontendHttpCache@1": {
      return [
        a ? "Contact origin with validator" : "No origin request",
        !a ? "Reuse fresh v1" : b ? "200 with v2" : "304 uses v1",
      ];
    }
    case "flow.frontendStorage@1": {
      return [
        a ? "Origin-wide area" : "Tab session area",
        !a && b ? "No draft in independent tab" : "Draft available",
      ];
    }
    case "flow.frontendState@1": {
      return [
        a ? "Compose increments" : "Same snapshot every call",
        "Count " + (a ? 2 + b : 1),
      ];
    }
    case "flow.frontendEffects@1": {
      return [
        a ? "No new setup" : "Setup B",
        a ? "Only A remains" : b ? "A and B active" : "Only B remains",
      ];
    }
    case "flow.frontendKeys@1": {
      return [
        a ? "Match by entity" : "Match by position",
        !a && !b ? "B inherits A draft" : "B retains own state",
      ];
    }
    case "flow.frontendArchitecture@1": {
      return [
        a ? "Local initialized once" : "Read current URL",
        a && !b ? "Stale open filter" : "Filter all",
      ];
    }
    case "flow.frontendRaces@1": {
      return [
        b ? "A then B" : "B then A",
        !a && !b ? "Stale A visible" : "B visible",
      ];
    }
    case "flow.frontendNextRendering@1": {
      return [
        b ? "HTML produced for request" : "HTML prepared earlier",
        a ? "Click handler attached" : "Visible without React handler",
      ];
    }
    case "flow.frontendNextCache@1": {
      return [
        a ? "Request origin" : b ? "Cache miss" : "Cache hit",
        !a && !b ? "Price 10" : "Price 12",
      ];
    }
    case "flow.frontendNextRouting@1": {
      return [
        a ? "New document" : "Same root layout",
        a || b ? "Toggle resets" : "Toggle stays",
      ];
    }
    case "flow.frontendPerformance@1": {
      const wait = Math.max(0, (a ? 90 : 10) - (b ? 5 : 15));
      return ["No preemption", "Input delay " + wait + " ms"];
    }
    case "flow.frontendSecurity@1": {
      return [
        b ? "Rich presentation" : "Text presentation",
        a ? (b ? "Bold title" : "Literal brackets") : "Plain title",
      ];
    }
    case "flow.frontendTesting@1": {
      return [
        a ? "Rendered behavior in harness" : "Pure data boundary",
        !a && b
          ? "Phase unobserved"
          : b
            ? "Pending state observable"
            : "Receipt handling checkable",
      ];
    }
    case "flow.frontendApiRecovery@1": {
      return [
        b ? "New command lacks receipt" : "Expected revision r4 retained",
        !a && !b ? "Replay confirmed receipt" : "Compare stale revision",
      ];
    }
    case "flow.frontendDebugging@1": {
      return [
        a ? "Durability unobserved" : "Server still stores 3",
        a || b
          ? "Need more correlated evidence"
          : "Stale client reconciliation",
      ];
    }
    case "flow.multiplex@1":
      return [
        a ? "Separate ordered streams" : "One ordered byte stream",
        b ? "B has its own gap" : "Only A has a gap",
        a && !b ? "B may proceed" : "B waits",
      ];
    case "flow.hop@1":
      return [
        b ? "Only K observed" : "Discard unrelated Z",
        ["Edge", "Origin", "Insufficient evidence"][a],
      ];
    case "flow.balanceLoad@1":
      return [
        a ? "Alternate individual requests" : "Keep streams together",
        b ? "A 10 · B 0" : a ? "A 5 · B 5" : "A 8 · B 2",
      ];
    case "flow.events@1":
      return [
        "Need " + (41 + a),
        b > a ? "Resnapshot" : a ? "Replay 42" : "Replay 41,42",
      ];
    case "flow.deadline@1": {
      const left = b ? 70 : 100;
      return [
        "After backoff " + left + " ms",
        a ? "Replay allowed" : "Outcome uncertain",
        !a ? "Reconcile" : left >= 80 ? "Eligible" : "Too late",
      ];
    }
    case "flow.boundaryTrace@1":
      return [
        b
          ? "No stage records"
          : [
              "No address",
              "Address and transport succeeded",
              "Identity succeeded",
            ][a],
        b ? "Unknown stage" : ["Resolution", "Identity", "Response layer"][a],
      ];
    case "flow.translate@1":
      return [
        a ? "Check second mapping" : "Check first mapping",
        a && b ? "No match" : "To 10.0.0." + (7 + a) + ":5000",
      ];
    case "flow.deliveryMode@1":
      return [
        a ? "First message AB" : "Queued bytes ABC",
        b && a ? "B discarded" : "No truncated datagram",
        "First " + (b ? "A" : a ? "AB" : "ABC"),
      ];
    case "flow.halfClose@1":
      return [
        "Payload starts at 101",
        a ? "FIN consumes one" : "No closing position",
        "ACK " + tcpAck(101, b ? 0 : 3, a ? "fin" : "plain"),
      ];
    case "flow.gap@1":
      return [
        "ACK " + (a ? 301 : 101),
        "Limiting window " + (b ? 300 : 150),
        "New budget " + (b ? 200 : 50),
      ];
    case "flow.peer@1":
      return [
        b ? "Untrusted chain" : "Trusted chain",
        a ? "Name mismatch" : "Name matches",
        a || b ? "Reject" : "Pass",
      ];
    case "flow.session@1":
      return [
        a ? "Fresh connection" : "Connection reused",
        ["Cookie and record match", "Server record expired", "No cookie sent"][
          b
        ],
        b ? "401" : "200",
      ];
    case "flow.validate@1":
      return [
        a ? "Variant miss" : "Matching English variant",
        a
          ? "200 Hindi"
          : b === 0
            ? "Local English"
            : b === 1
              ? "304 plus stored body"
              : "200 new English",
      ];
    case "flow.envelope@1":
      return [
        a ? "Replace first frame at router" : "No router crossed",
        "TTL " + (64 - a),
        "Frame " + (a ? "R2" : "A") + " → " + (b ? "C" : "B"),
      ];
    case "flow.origin@1":
      return [
        a ? "Different origin" : "Same origin",
        "Target /items?q=" + (b ? "coffee" : "tea"),
      ];
    case "flow.resolver@1":
      return [
        a
          ? "Return cached address"
          : b
            ? "Use cached authority"
            : "Root → parent → authority",
        "Questions " + (a ? 0 : b ? 1 : 3),
      ];
    case "flow.negative@1":
      return [
        a ? "Only AAAA absence cached" : "Name absence cached",
        b ? "Expired" : "Within TTL",
        a || b ? "Query authority" : "Use negative entry",
      ];
    case "flow.route@1":
      return [
        a === 2 ? "Only default fits" : "First 16 bits match",
        "Hop " + (a === 2 ? "A" : a || b ? "B" : "C"),
      ];
    case "flow.bits@1": {
      const k = [127, 128, 78][a],
        size = b ? 2 : 64,
        lo = Math.floor(77 / size) * size;
      return [
        "Block " + lo + "–" + (lo + size - 1),
        k >= lo && k < lo + size ? "Inside" : "Outside",
      ];
    }
    case "flow.neighbor@1":
      return [
        b ? "Use cached entry" : "Resolve " + (a ? "gateway" : "peer"),
        a ? "Gateway MAC" : "Peer MAC",
      ];
    case "flow.framing@1":
      return [
        a ? "First frame ready" : "Wait for two bytes",
        b ? "Retain 1:" : "Second frame ready",
        "Emitted " + (b ? 1 : 2),
      ];
    case "flow.ready@1":
      return [
        a ? "X still queued" : "Queue drained",
        a ? "X" : b ? "EOF" : "Would block",
      ];
    case "flow.reap@1":
      return [
        a ? "Shutdown pending" : "Execution ended",
        a ? "Live child" : b ? "Zombie" : "Reaped",
      ];
    case "flow.quota@1": {
      const ms = (50 + 50 * b) / (1 + a);
      return [
        "Group rate " + (1 + a) + " CPU-ms per ms",
        "Exhaust at " + ms,
        "Wait " + (100 - ms),
      ];
    }
    case "flow.sample@1": {
      const avg = b ? 12.5 : 25;
      return ["Mean " + avg + "%", "Peak " + (a ? avg : 100) + "%"];
    }
    case "flow.workers@1": {
      const held = 10 + (a ? 0 : b ? 40 : 120);
      return ["A releases at " + held, "B waits " + (held - 5) + " ms"];
    }
    case "flow.repair@1":
      return [
        b
          ? "Policy rejects access"
          : a
            ? "Need file bytes"
            : "Need initial zeroes",
        b ? "Denied" : a ? "Read storage" : "Zero fill",
      ];
    case "flow.mapping@1":
      return [
        "Writer sees " + (b ? "AXC" : "XBC"),
        a ? "Shared backing" : "Private copy",
        "File " + (a ? (b ? "AXC" : "XBC") : "ABC"),
      ];
    case "flow.handles@1":
      return [
        a ? "Two cursors" : "One cursor",
        "Original reads " + (a ? "A" : b ? "C" : "B"),
      ];
    case "flow.pathname@1":
      return [
        b ? "Path absent" : "Path points to NEW",
        a ? (b ? "Missing" : "NEW") : "OLD",
      ];
    case "flow.permit@1":
      return [
        a ? "One permit stranded" : "First permit restored",
        "Available " + (1 - a + b),
        a && !b ? "Wait" : "Enter",
      ];
    case "flow.predicate@1":
      return [
        "A takes one",
        "Remaining " + b,
        b ? "B consumes" : a ? "Empty dequeue" : "B waits again",
      ];
    case "flow.orderLocks@1":
      return [
        b ? "A already finished" : a ? "B holds nothing" : "B owns R",
        a || b ? "Can progress" : "Deadlock",
      ];
    case "flow.forked@1":
      return [
        "Parent count 7",
        a ? "Independent offset" : "Shared offset advances",
        "Next " + (a ? "A" : b ? "B" : "C"),
      ];
    case "flow.stacks@1":
      return [
        a ? "A targets a fresh list" : "A uses B’s target",
        "B sees " + (a ? 2 : b ? 0 : 3),
      ];
    case "flow.kernel@1":
      return [
        b ? "No writers" : "Future bytes possible",
        b ? "EOF" : a ? "EAGAIN" : "Wait",
      ];
    case "flow.quantum@1": {
      const start = a ? (b ? 4 : 2) : 6;
      return ["B starts at " + start, "Response " + (start - (b ? 3 : 1))];
    }
    case "flow.resume@1":
      return [
        b ? "No earlier service" : "Earlier service stays on A",
        a ? "A → B → A" : "A continues",
        "Switches " + (a ? 2 : 0),
      ];
    case "flow.spaces@1":
      return [
        a ? "Same backing" : "Distinct backing",
        b ? "Write denied" : "Write allowed",
        "A reads " + (a && !b ? 8 : 4),
      ];
    case "flow.offset@1": {
      const x = [13, 15, 16][a],
        f = a === 2 ? 2 : 6;
      return [
        b ? "Walk table" : "Use cached entry",
        "Frame " + f + " offset " + (x % 4),
        "Physical " + (f * 4 + (x % 4)),
      ];
    }
    case "flow.defense@1":
      return [
        a ? "One grouped select" : "Four selects with traversal",
        "Counts 2, 1, 3",
        b ? "Stale edit rejected" : "Stale edit overwrites paid",
        "Selects " + (a ? 1 : 4) + ", status " + (b ? "paid" : "void"),
      ];
    case "flow.lazy@1":
      return [
        a ? "Lines available before traversal" : "Uninitialized list",
        b ? "Open session" : "Detached purchase",
        !a && !b ? "LazyInitializationException" : "Lines 2",
      ];
    case "flow.fanout@1": {
      const n = [3, 1, 2][b],
        l = [6, 2, 3][b];
      return [
        n + " roots, " + l + " lines",
        a ? "Repeated parent columns" : "One secondary query per list",
        "Selects " + (a ? 1 : n + 1) + ", rows " + (a ? l : n + l),
      ];
    }
    case "flow.parentPage@1":
      return [
        a ? "Limit parent IDs" : "Limit joined rows",
        "Page size " + [2, 3, 1][b],
        "Parents " +
          (a ? [2, 3, 1] : [1, 2, 1])[b] +
          ", lines " +
          (a ? [3, 6, 2] : [2, 3, 1])[b],
      ];
    case "flow.tuples@1":
      return [
        b ? "Count 2" : "Count 0",
        a ? "Setter on managed entity" : "Only array slot changed",
        "Stored " + (a ? "paid" : "draft"),
      ];
    case "flow.stale@1":
      return [
        "A commits paid at version 1",
        a ? "B holds version 1" : "B holds stale version 0",
        a
          ? b
            ? "sent / empty / v2"
            : "paid / gate / v2"
          : "paid / empty / v1",
      ];
    case "flow.chunks@1":
      return [
        b ? "Chunks 3 + 2" : "Chunks 2 + 2 + 1",
        "Peak managed " + (a === 2 ? 5 : b ? 3 : 2),
        "Inserted " + (a === 1 ? 0 : 5),
      ];
    case "flow.layers@1":
      return [
        a === 1
          ? "JPQL runs SQL"
          : a === 2
            ? b
              ? "Simulated stale L2 hit"
              : "Read from database"
            : "Reuse managed instance",
        a === 2 ? "New instance" : "Same managed instance",
        "Status " + (a === 2 && !b ? "paid" : "draft"),
      ];
    case "flow.generated@1":
      return [
        a ? "Insert returns the key" : "Sequence returns the key",
        b ? "Explicit flush" : "No explicit flush",
        "Rows " + Number(!!a || !!b),
      ];
    case "flow.detached@1":
      return [
        "Copy " + (b ? "held" : "paid"),
        a ? "Managed value becomes sent" : "Detached field becomes void",
        "Row " + (a ? "sent" : b ? "held" : "paid"),
      ];
    case "flow.reversal@1":
      return [
        b ? "Setter changes memory" : "Update sent before decision",
        "Separate reader before outcome · draft",
        "Field paid, database " + (a ? "paid" : "draft"),
      ];
    case "flow.owning@1": {
      const to = b ? "C" : "B";
      return [
        "List shows " + (a === 1 ? "A" : to),
        "Reference points to " + (a ? to : "A"),
        "Stored " + (a ? to : "A"),
      ];
    }
    case "flow.orphan@1":
      return [
        a ? "Unlink one owner" : "Delete orphan",
        b ? "Undo changes" : "Make durable",
        "Targets " + Number(!!a || !!b) + ", links " + (a && !b ? 1 : 2),
      ];
    case "flow.paging@1":
      return [
        b === 2
          ? "Rows shift left"
          : b
            ? "Another peer after 3"
            : "Rows shift right",
        ["Count from start", "Compare both columns", "Discard tick-20 peers"][
          a
        ],
        "IDs " +
          [
            ["3,4", "4,6", "5"],
            ["4,5", "4,6", "4,5"],
            ["5", "5", "5"],
          ][a][b],
      ];
    case "flow.restore@1":
      return [
        b ? "Required path broken" : "Replay can reach target",
        a ? "Target includes delete" : "Target precedes delete",
        b ? "Unreachable" : a ? "Deleted" : "Tickets present",
      ];
    case "flow.standby@1":
      return [
        "Primary paid at 80",
        [
          "Receipt and replay lag",
          "Receipt alone is insufficient",
          "Replay includes commit",
        ][b],
        "Status " + (a || b === 2 ? "paid" : "pending"),
      ];
    case "flow.receipt@1":
      return [
        a ? "Payload changed" : "Same scoped request",
        b ? "Original hold expired" : "Original hold still valid",
        a ? "Reject reuse" : b ? "Historical only" : "Active receipt",
      ];
    case "flow.redo@1":
      return [
        b ? "Page already has change 42" : "Redo change 42",
        a ? "Commit survives" : "Ignore uncommitted version",
        "Visible " + (a ? 90 : 70),
      ];
    case "flow.scan@1":
      return [
        b === 2 ? "Pass two clean pages" : "First match on page 2",
        a
          ? "Stop at first hit"
          : b === 1
            ? "Return jobs 3 and 6"
            : "Finish the table",
        "Pages " + (a && b !== 2 ? 2 : 3),
      ];
    case "flow.seek@1":
      return [
        "Take right branch",
        a === 2
          ? "No entry"
          : a
            ? "Address absent from index"
            : b
              ? "Visibility check needed"
              : "ID covered and page all-visible",
        "Heap visits " + Number(a === 1 || (a === 0 && !!b)),
      ];
    case "flow.interval@1": {
      const h = [10, 12, 5][b];
      return [
        "Seek 4 → first candidate 5",
        a ? "Include equality" : "Stop before equality",
        "Keys " +
          [5, 7, 9, 10, 12].filter((x) => x < h || (a && x === h)).join(","),
      ];
    }
    case "flow.prefix@1":
      return [
        a + 1 + " shop partitions",
        (a + 1) * (b ? 4 : 2) + " matching keys",
        "Runs " + (b ? 1 : a + 1),
      ];
    case "flow.loops@1":
      return [
        (a ? 10 : 100) + " executions",
        [3, 1, 5][b] + " returned each time",
        "Rows " + (a ? 10 : 100) * [3, 1, 5][b],
      ];
    case "flow.workload@1":
      return [
        a
          ? "Broad read · compare sequential scan"
          : "Rare read · compare indexed access",
        "Extra logical entries " + 500 * [0, 1, 3][b],
        "Matches " + (a ? 999988 : 12),
      ];
    case "flow.frames@1":
      return [
        b === 0
          ? "IDs 1 and 2 tie"
          : b === 1
            ? "IDs 2 and 3 tie"
            : "ID 3 precedes ID 2",
        a ? "Advance one row per receipt" : "Include the whole current minute",
        "Kept " +
          (b === 2
            ? "2, 6, 11"
            : a
              ? "2, 7, 11"
              : b
                ? "2, 11, 11"
                : "7, 7, 11"),
      ];
    case "flow.facts@1":
      return [
        "One team, two staff",
        a ? "Both look up the new name" : "Read each copy independently",
        "Kept " +
          (a || b === 1 ? "Teal, Teal" : b ? "Blue, Blue" : "Teal, Blue"),
      ];
    case "flow.atomic@1":
      return [
        "Insert order 71",
        a ? "One unit reserved" : "No reservation",
        a || b ? "Commit checkout" : "Undo pending insert",
        a || b ? "Kept 71" : "Kept none",
      ];
    case "flow.claim@1":
      return [
        "B waits on A",
        a
          ? "Free version survives"
          : b
            ? "No availability check"
            : "Recheck fails on A’s row",
        "Owner " + (a || b ? "B" : "A"),
      ];
    case "flow.snapshotRead@1":
      return [
        "First read " + (b === 1 ? 12 : 7),
        a ? "Reuse first snapshot" : "Take new snapshot",
        "Second read " + (b === 1 || (!a && !b) ? 12 : 7),
      ];
    case "flow.cycle@1":
      return [
        a ? "B requests 1 before holding 2" : "A waits for B on 2",
        b
          ? "B refuses to wait on 1"
          : a
            ? "A can lock 2 and finish"
            : "B waits for A on 1",
        b
          ? "B fails 55P03"
          : a
            ? "Both finish in sequence"
            : "Cycle · one abort 40P01",
      ];
    case "flow.versions@1":
      return [
        [
          "Hold report snapshot",
          "Inspect from updating connection",
          "Start fresh query",
        ][a],
        ["Write uncommitted", "New version committed", "Write discarded"][b],
        "Price " + (a === 0 || b === 2 || (!b && a === 2) ? 40 : 55),
      ];
    case "flow.members@1": {
      const duplicate = !b ? !a : b === 1;
      return [
        b === 2
          ? "Different teams separate the visits"
          : b === 1
            ? "Both dates match"
            : "Different dates on the same pair",
        a ? "Group on all three columns" : "Discard start before grouping",
        duplicate ? "Kept 2" : "Kept none",
      ];
    }
    case "flow.guard@1":
      return [
        ["NULL > 0 is unknown", "0 > 0 is false", "12 > 0 is true"][a],
        b ? "Missing values are forbidden" : "Only false fails CHECK",
        "Kept " + (a === 2 || (!a && !b) ? "admit" : "reject"),
      ];
    case "flow.outer@1":
      return [
        a === 1
          ? "B and C each need padding"
          : "B has one real match and C needs padding",
        a ? "All three teams remain" : "Drop inactive and unknown rows",
        "Kept A:2" + (a ? ", B:" + Number(!!b || a === 2) + ", C:" + b : ""),
      ];
    case "flow.anti@1":
      return [
        b ? "Both references known" : "One reference missing",
        !a && !b
          ? "No match still leaves an unknown comparison"
          : "Team 3 has no matching worker",
        "Kept " + (b ? "3" : a ? "2, 3" : "none"),
      ];
    case "flow.reporting@1":
      return [
        "Two orders at capture",
        b === 1 ? "Delete one order" : "Insert one order",
        a && b !== 2 ? "No refresh" : "Read current rows",
        "Kept " + (a && b !== 2 ? 2 : b === 1 ? 1 : 3),
      ];
    case "flow.lifecycle@1":
      return [
        a
          ? "Standalone sender owns no connection"
          : "Managed sender controls the lifecycle",
        a
          ? b === 1
            ? "write failed"
            : "write"
          : b === 2
            ? "open failed"
            : b
              ? "open write failed close"
              : "open write close",
      ];
    case "flow.states@1":
      return [
        a ? "Look up explicit code" : "Use historical position 1",
        a === 2 ? "quarantine" : a || b ? "PAID" : "REVIEW",
      ];
    case "flow.variants@1":
      return [
        a === 2
          ? "Receipt variant"
          : b
            ? "Check delay before constructing"
            : "No validation",
        a === 2 ? "receipt R" : a ? "wait 5" : b ? "reject" : "wait -1",
      ];
    case "flow.identity@1":
      return [
        a ? "Both shops use key 7" : "Two distinct keys",
        "Advance only A7",
        a ? "1 / sent" : "2 / " + (b ? "held" : "sent"),
      ];
    case "flow.ports@1":
      return [
        a
          ? "Adapter discards fractional dollars"
          : "Scale by one hundred exactly",
        a ? "1 free" : b === 2 ? "reject" : b ? "150 free" : "175 paid",
      ];
    case "flow.metrics@1":
      return [
        a ? "Retry covers both operations" : "Measurement isolated",
        b ? "Transport fails" : c ? "Metric recorded" : "Metric failed",
        !a
          ? "1 / " + (b ? "original" : "success")
          : b
            ? "2 / replacement"
            : c
              ? "1 / success"
              : "2 / success",
      ];
    case "flow.duplicates@1":
      return [
        "First effect committed",
        a
          ? "No trustworthy replay contract"
          : b === 2
            ? "New idempotency key"
            : "Look up K",
        a
          ? "reconcile / 1"
          : b === 0
            ? "replay / 1"
            : b === 1
              ? "conflict / 1"
              : "created / 2",
      ];
    case "flow.instances@1":
      return [
        "A sent, counter becomes 1",
        b
          ? "One shared state slot"
          : a
            ? "Scanner targets B"
            : "Scanner targets A",
        "A=" +
          (b || !a ? "arrived" : "sent") +
          ", B=" +
          (b || a ? "arrived" : "ready") +
          ", sends=1",
      ];
    case "flow.promise@1":
      return [
        "Ticket received",
        ["Still pending", "Rejected after acceptance", "Carrier confirmed"][b],
        b === 2 ? "release" : a ? "hold" : "premature release",
      ];
    case "flow.decorate@1": {
      const n = b === 1 ? 1 : 2;
      return [
        a
          ? "Each wire call increments trace"
          : "One policy call increments trace",
        n === 1 ? "First attempt succeeds" : "Retry required",
        "traces=" + (a ? n : 1) + ", calls=" + n + ", success=" + (b !== 2),
      ];
    }
    case "flow.subtype@1": {
      const kg = [15, 10, 20, 21][b];
      return [
        "Promised range 1 to 20",
        "Limit " + (a ? 20 : 10) + " kg",
        kg > 20
          ? "outside contract"
          : a || kg <= 10
            ? "accepted"
            : "broken promise",
      ];
    }
    case "flow.dispatch@1":
      return [
        "Expression type " +
          (a ? "String" : "Object") +
          (c ? ", null value" : ", text value"),
        a
          ? "String overload inherited by Email"
          : b
            ? "Sender body"
            : "Email override",
        a ? "S" : b ? "O" : "mail",
      ];
    case "flow.capture@1": {
      const size = [2, 0, 1][b];
      return [
        a ? "Evaluate size before scheduling" : "Capture the reference",
        "List now contains " + size + " IDs",
        "reported=" + (a ? 1 : size),
      ];
    }
    case "flow.collect@1": {
      const v = [3, 5, 4][b];
      return [
        "P receives sent@4 then packed@" + v,
        [
          "Keep both arrivals",
          "Second P collides",
          "Compare " + v + " against 4",
        ][a],
        a === 0
          ? "[sent, packed]"
          : a === 1
            ? "duplicate"
            : b === 2
              ? "conflict"
              : b === 1
                ? "packed"
                : "sent",
      ];
    }
    case "flow.init@1": {
      const live = a === 2;
      return [
        a === 0
          ? "PORT folded into caller"
          : a === 1
            ? "Class token only"
            : "Read timeout twice",
        live
          ? b
            ? "Startup completes once"
            : "First use fails. Class remains erroneous"
          : "No active use",
        !live
          ? a
            ? "class class / 0"
            : "80 80 / 0"
          : b
            ? "9 9 / 1"
            : "ExceptionInInitializerError NoClassDefFoundError / 1",
      ];
    }
    case "flow.roots@1": {
      const job = !a || !b;
      return [
        a ? "Registry cleared" : "Registry → job",
        b ? "Queue cleared" : "Queue → job",
        c ? "Buffer detached" : "Job → buffer",
        "job=" + job + ", buffer=" + (job && !c),
      ];
    }
    case "flow.future@1":
      return [
        "Submission creates a future",
        a ? "Task returns 12" : "Task fails inside worker",
        b
          ? "unobserved"
          : a
            ? "12"
            : "ExecutionException / IllegalStateException",
      ];
    case "flow.cancel@1":
      return [
        a ? "Cancel before run" : "Acceptance precedes cancellation",
        a
          ? "Task never started"
          : b
            ? "Worker notices signal and finishes local step"
            : "Worker exits wait and skips local step",
        "cancelled=true, remote=" +
          (a ? 0 : 1) +
          ", local=" +
          (!a && b ? 1 : 0),
      ];
    case "flow.cleanup@1": {
      const failures = [
        ...(a ? [] : ["row"]),
        ...(b === 0 || b === 2 ? ["output"] : []),
        ...(b === 0 || b === 1 ? ["input"] : []),
      ];
      return [
        a ? "Body returns" : "Body fails first",
        "Close output then input",
        failures.length
          ? failures[0] + " / [" + failures.slice(1).join(", ") + "]"
          : "success",
      ];
    }
    case "flow.bounds@1":
      return [
        a
          ? "Consumer can accept Integer, reads as Object"
          : "Producer can supply Number, exact type unknown",
        b === 2 || !!a === (b === 0) ? "compiles" : "compile error",
      ];
    case "flow.containers@1":
      return [
        "Receive B, A, " + ["B", "C", "A"][b],
        [
          "Preserve every arrival",
          "Keep first occurrences",
          "Increment per-key counts",
        ][a],
        [
          "[B, A, " + ["B", "C", "A"][b] + "]",
          b === 1 ? "[B, A, C]" : "[B, A]",
          ["{B=2, A=1}", "{B=1, A=1, C=1}", "{B=1, A=2}"][b],
        ][a],
      ];
    case "flow.keys@1":
      return [
        "Hash 7 for every key",
        a ? "ID matches, replace" : "ID differs, retain both",
        (a ? "1" : "2") +
          " / " +
          (b === 0 ? (a ? "gold" : "red") : b === 1 && !a ? "gold" : "null"),
      ];
    case "flow.ordering@1":
      return [
        "First insert job 2",
        b
          ? "Different day decides"
          : a
            ? "ID resolves the tie"
            : "Comparator returns zero",
        b === 2 ? "[2, 1]" : a || b ? "[1, 2]" : "[2]",
      ];
    case "flow.sharing@1":
      return [
        a === 2
          ? "Copy text values"
          : a
            ? "Copy element references"
            : "Keep a live wrapper",
        b === 0
          ? "Append B"
          : b === 1
            ? "Change line A"
            : "Append B and change A",
        "[A" + (b && a !== 2 ? "!" : "") + (!a && b !== 1 ? ", B" : "") + "]",
      ];
    case "flow.cursor@1":
      return [
        b === 1
          ? "No last element"
          : b === 3
            ? "Last returned 2"
            : "Last returned 1",
        a
          ? "Removal unsupported"
          : b === 1 || b === 2
            ? "No eligible target at final removal"
            : "Removal succeeds",
        (a
          ? "UnsupportedOperationException"
          : b === 1 || b === 2
            ? "IllegalStateException"
            : "ok") +
          " / " +
          (a || b === 1 ? "[1, 2, 3]" : b === 3 ? "[1, 3]" : "[2, 3]"),
      ];
    case "flow.copies@1":
      return [
        "count stays 2, saved becomes 3",
        a ? "view gets a separate array" : "view points to bins",
        b
          ? "view now points to a new array"
          : "Write 3 into the selected array",
        "bins=" + (!a && !b ? 3 : 2) + ", view=" + (b ? 9 : 3),
      ];
    case "flow.block@1":
      return [
        a ? "Write to the receiver" : "Write to the parameter",
        b
          ? "The local name expires without saving the note"
          : "The receiver retains the note after return",
        "field=" +
          (a ? 5 : 4) +
          ", parameter=" +
          (a ? 1 : 2) +
          ", retained=" +
          !b,
      ];
    case "flow.calls@1": {
      const found = [4, 9].filter((n) => n > [5, 9, 0][b]);
      return [
        "Input [4, 9]",
        "Return [" + found.join(", ") + "]",
        a ? "Caller saves result" : "Caller discards result",
        "ship=[" + (a ? found : [4, 9]).join(", ") + "]",
      ];
    }
    case "flow.unbox@1":
      return [
        ["Key maps to null", "No entry so use 5", "Zero is present"][a],
        b ? "Check for null before conversion" : "Conversion requires a number",
        a === 0
          ? b
            ? "pending"
            : "NullPointerException"
          : a === 1
            ? "5"
            : "0",
      ];
    case "flow.text@1":
      return [
        [
          "Fresh identity, equal text",
          "Same literal",
          "Different case",
          "No reply",
        ][a],
        b ? "Compare content from the known value" : "Compare references",
        "accepted=" + (a === 1 || (!a && !!b)),
      ];
    case "flow.publishText@1":
      return [
        a ? "Capture A now" : "Save a path to the builder",
        "Builder now holds " + ["AB", "empty text", "X"][b],
        "seen=[" + (a ? "A" : ["AB", "", "X"][b]) + "]",
      ];
    case "flow.causes@1":
      return [
        b ? "Read completes" : "Checked IOException",
        b
          ? "Catch block skipped"
          : [
              "Translate and chain",
              "Failure converted into data",
              "Translate without linking",
            ][a],
        b
          ? "bytes=" + (b - 1)
          : ["unavailable / IOException", "bytes=0", "unavailable / no cause"][
              a
            ],
      ];
    case "flow.optional@1": {
      const call = a || !b;
      return [
        a ? "Cache miss" : "Cache hit",
        b ? "Supply a lambda" : "Evaluate the argument",
        call ? "1 pricing call" : "0 pricing calls",
        call && c ? "Exception before billing" : a ? "Bill 95" : "Bill 80",
      ];
    }
    case "flow.streams@1": {
      if (c)
        return ["Pipeline assembled", "No traversal", "No result requested"];
      const min = [5, 2, 8, 10][a],
        out = [];
      for (const n of b ? [2] : [2, 7, 9]) {
        if (n >= min) return [...out, n + " qualifies", "First = " + n];
        out.push(n + " rejected");
      }
      return [...out, "Empty result"];
    }
    case "flow.creation@1": {
      const n = [0, 3, -1][a];
      return [
        "New field defaults to 0",
        "Check " + n + " > 0",
        ...(n > 0
          ? ["Set final units to " + n, "p → Parcel(" + n + ")"]
          : [
              "IllegalArgumentException",
              "p stays " + (b ? "null" : "Parcel(6)"),
            ]),
      ];
    }
    case "flow.balance@1": {
      let balance = 5;
      return [[3, 8, -2][b], [3, 5, 0][c]].map((n) => {
        const valid = n > 0 && n <= balance;
        if (a || valid) balance -= n;
        return (
          n +
          " → " +
          (valid ? "paid" : a ? "invalid write" : "rejected") +
          " · balance " +
          balance
        );
      });
    }
    case "flow.nulls@1": {
      const keep: string[] = [];
      const rows = [true, false, [null, true, false][b]].map((flag, i) => {
        const value = [
            flag === null ? null : !flag,
            flag !== true,
            flag,
            null,
            flag === null,
          ][a],
          name = "ABC"[i];
        if (value) keep.push(name);
        return name + " → " + (value === null ? "unknown" : String(value));
      });
      return [...rows, "Kept " + (keep.join(", ") || "none")];
    }
    case "flow.groups@1": {
      const keep: string[] = [];
      const rows = [[4, 6], [9]].map((values, i) => {
        const shop = "AB"[i],
          remaining = values.filter((n) => n >= [0, 5, 8, 10][a]);
        if (!remaining.length) return shop + " · no group";
        const sum = remaining.reduce((s, n) => s + n);
        if (sum >= [10, 9, 6][b]) keep.push(shop);
        return shop + " · " + remaining.join(" + ") + " → " + sum;
      });
      return [...rows, "Kept " + (keep.join(", ") || "none")];
    }
    case "flow.context@1": {
      const session = new Map<number, string>();
      let reads = 0;
      function find(key: number) {
        if (!session.has(key)) session.set(key, "PQR"[reads++]);
        return session.get(key);
      }
      const x = find(7);
      if (a) session.clear();
      const y = find(7 + b);
      if (c) session.clear();
      const z = find(7);
      return [
        "a → " + x,
        "b → " + y,
        "c → " + z,
        reads + " SELECT" + (reads === 1 ? "" : "s"),
        x === z ? "a == c" : y === z ? "b == c" : "c is distinct",
      ];
    }
    case "flow.flush@1":
      return [
        "Object packed",
        a ? "No SQL yet · writer row draft" : "UPDATE · writer row packed",
        "Other reader still sees draft",
        b
          ? a
            ? "Commit flushes UPDATE"
            : "Commit existing UPDATE"
          : "Rollback",
        b ? "Fresh read packed" : "Fresh read draft",
      ];
  }
}

// Render fixed excerpts. These strings never go to an execution service.
export function excerpt(id: StudioRef, choice: number[]) {
  const [a, b, c] = choice;
  function value(n: number) {
    return trials[id].controls[n][choice[n] + 1];
  }
  switch (id) {
    case "flow.springBoot@1":
      return `load = ${value(0)}, admission = ${value(1)}`;
    case "flow.springDi@1":
      return `Checkout(g) · ${value(0)} · ${value(1)}`;
    case "flow.springBeans@1":
      return `@Scope("${value(0)}") · two calls via ${value(1)}`;
    case "flow.springAutoconfig@1":
      return `Exporter · ${value(0)} · SDK ${value(1)}`;
    case "flow.springConfiguration@1":
      return `file=8 · argument ${value(0)} · candidate ${value(1)}`;
    case "flow.springProfiles@1":
      return `local ${value(0)} · prod ${value(1)}`;
    case "flow.springMvc@1":
      return `POST /orders · ${value(0)} · ${value(1)}`;
    case "flow.springValidation@1":
      return `qty=0 · ${value(0)} · @Valid ${value(1)}`;
    case "flow.springErrors@1":
      return `throw ${value(1)} inside ${value(0)}`;
    case "flow.springService@1":
      return `${value(0)} → reserve(0) · ${value(1)}`;
    case "flow.springTransactions@1":
      return `${value(0)} → insert → throw ${value(1)}`;
    case "flow.springPropagation@1":
      return `audit = ${value(0)} · outer = ${value(1)}`;
    case "flow.springRepositories@1":
      return `findBy${value(0)} · region ${value(1)}`;
    case "flow.springPagination@1":
      return `${value(0)} page 2 · ${value(1)}`;
    case "flow.springSecurityBoundary@1":
      return `GET order · ${value(0)} · ${value(1)}`;
    case "flow.springSecurityFilters@1":
      return `first = ${value(0)} · request = ${value(1)}`;
    case "flow.springCors@1":
      return `fetch · ${value(0)} · ${value(1)}`;
    case "flow.springCsrf@1":
      return `${value(0)} · CSRF ${value(1)}`;
    case "flow.springTesting@1":
      return `${value(0)} create · quantity ${value(1)}`;
    case "flow.springIntegrationTests@1":
      return `${value(0)} insert · rollback test · cleanup ${value(1)}`;
    case "flow.springActuator@1":
      return `local ${value(0)} · DB ${value(1)}`;
    case "flow.springMetrics@1":
      return `ten IDs per outcome · ${value(0)} · ${value(1)}`;
    case "flow.springAsync@1":
      return `submit → ${value(0)} · ${value(1)}`;
    case "flow.springEvents@1":
      return `${value(0)} · ${value(1)} → crash`;
    case "flow.springCache@1":
      return `put ${value(0)} · ${value(1)}`;
    case "flow.springResilience@1":
      return `500 - ${value(0)} - 50 · ${value(1)}`;
    case "flow.springIdempotency@1":
      return `POST key K · ${value(0)} · ${value(1)}`;
    case "flow.springDeployment@1":
      return `drain ${value(0)} · kill ${value(1)}`;
    case "flow.springSecurityTesting@1":
      return `POST edit · token ${value(0)} · ${value(1)}`;
    case "flow.springSpringInterview@1":
      return `${value(0)} · ${value(1)}`;
    case "flow.lldRequirements@1":
      return `A ${value(0)} · B arrives at ${value(1)}`;
    case "flow.lldResponsibilities@1":
      return `reprint ${value(0)} · today tax ${value(1)}`;
    case "flow.lldValueObjects@1":
      return `Set of ${value(0)} · ${value(1)}`;
    case "flow.lldBoundaries@1":
      return `${value(0)} · ${value(1)} claims`;
    case "flow.lldUml@1":
      return `inspect(${value(1)}) · ${value(0)}`;
    case "flow.lldStrategy@1":
      return `${value(0)} maps ${value(1)}`;
    case "flow.lldFactory@1":
      return `${value(0)} client · ${value(1)} token`;
    case "flow.lldAdapter@1":
      return `${value(0)} · ${value(1)} cents`;
    case "flow.lldDecorator@1":
      return `meter ${value(0)} · first ${value(1)}`;
    case "flow.lldObserver@1":
      return `${value(0)} dispatch · A ${value(1)}`;
    case "flow.lldState@1":
      return `${value(0)} → cancel ${value(1)}`;
    case "flow.lldCommands@1":
      return `${value(0)} undo · current ${value(1)}`;
    case "flow.lldRepository@1":
      return `count ${value(0)} · A owns ${value(1)}`;
    case "flow.lldErrors@1":
      return `${value(0)} → ${value(1)}`;
    case "flow.lldConcurrency@1":
      return `${value(0)} · ${value(1)} · free=1`;
    case "flow.lldTesting@1":
      return `${value(0)} · ${value(1)}`;
    case "flow.lldReservation@1":
      return `${value(0)} · exit ${value(1)}`;
    case "flow.lldScheduler@1":
      return `burst=4 · ${value(0)} workers · ${value(1)}`;
    case "flow.lldRefactoring@1":
      return `10% · ${value(0)} · twice ${value(1)}`;
    case "flow.lldLldInterview@1":
      return `${value(0)} · ${value(1)}`;
    case "flow.hldRequirements@1":
      return `good = 100 - late · ${value(0)} · ${value(1)} late`;
    case "flow.hldEstimation@1":
      return `${value(0)} per day · ${value(1)} peak`;
    case "flow.hldApis@1":
      return `decode ${value(1)} with ${value(0)}`;
    case "flow.hldOwnership@1":
      return `${value(0)} · ${value(1)} simultaneous claims`;
    case "flow.hldBalancing@1":
      return `route by ${value(0)} · traffic ${value(1)}`;
    case "flow.hldScaling@1":
      return `workers ${value(0)} · ${value(1)} · DB 150`;
    case "flow.hldCache@1":
      return `${value(0)} · first ${value(1)} · next B`;
    case "flow.hldInvalidation@1":
      return `write 11 · ${value(0)} · ${value(1)}`;
    case "flow.hldCdn@1":
      return `page requests ${value(0)} · ${value(1)}`;
    case "flow.hldPartitioning@1":
      return `${value(0)} key · ${value(1)}`;
    case "flow.hldReplication@1":
      return `read ${value(0)} · ${value(1)}`;
    case "flow.hldMultiRegion@1":
      return `East ${value(0)} · West ${value(1)}`;
    case "flow.hldQueues@1":
      return `${value(0)} · ACK ${value(1)}`;
    case "flow.hldStreaming@1":
      return `${value(0)} first · crash · ${value(1)}`;
    case "flow.hldOutbox@1":
      return `${value(0)} · stop ${value(1)}`;
    case "flow.hldSagas@1":
      return `charge ${value(0)} · release ${value(1)}`;
    case "flow.hldRateLimit@1":
      return `refill 1 · idle ${value(0)} · ${value(1)}`;
    case "flow.hldOverload@1":
      return `queue 100 · ${value(0)} + retries ${value(1)}`;
    case "flow.hldReliability@1":
      return `eligible 10000 · ${value(0)} bad + ${value(1)} timeouts`;
    case "flow.hldObservability@1":
      return `K total 900 · SQL 40 · wait ${value(0)} on ${value(1)}`;
    case "flow.hldDisasterRecovery@1":
      return `RPO check ${value(0)} · RTO check ${value(1)}`;
    case "flow.hldFeed@1":
      return `${value(0)} · ${value(1)} · followers 1000`;
    case "flow.hldStorage@1":
      return `reviewed v1 · target ${value(0)} · ${value(1)}`;
    case "flow.hldNotifications@1":
      return `${value(0)} · ${value(1)}`;
    case "flow.hldHldInterview@1":
      return `cold lookup · ${value(0)} · origin ${value(1)}`;
    case "flow.devopsGit@1":
      return `const ${value(0)} = 1 … const ${value(1)} = 2`;
    case "flow.devopsBuild@1":
      return `payload ${value(0)} · archive metadata ${value(1)}`;
    case "flow.devopsCi@1":
      return `integration ${value(0)} · approval ${value(1)}`;
    case "flow.devopsDeployment@1":
      return `approved A · running ${value(0)} · settings ${value(1)}`;
    case "flow.devopsContainers@1":
      return `write order · ${value(0)} · ${value(1)}`;
    case "flow.devopsImageSecurity@1":
      return `changed ${value(0)} · serving ${value(1)}`;
    case "flow.devopsNetworking@1":
      return `gateway → ${value(0)} · network route ${value(1)}`;
    case "flow.devopsConfig@1":
      return `desired 5 · ${value(0)} · qty ${value(1)}`;
    case "flow.devopsIam@1":
      return `worker · ${value(1)} · ${value(0)}`;
    case "flow.devopsStorage@1":
      return `modify 4 KiB · ${value(0)} · size ${value(1)}`;
    case "flow.devopsCompute@1":
      return `slots = warm × 2 · ${value(0)} · ${value(1)} requests`;
    case "flow.devopsOrchestration@1":
      return `replicas 3 · ${value(0)} · selector ${value(1)}`;
    case "flow.devopsProbes@1":
      return `${value(0)} · ${value(1)} consecutive · threshold 3`;
    case "flow.devopsRelease@1":
      return `${value(0)} guard · ${value(1)} schema`;
    case "flow.devopsIac@1":
      return `refresh · desired ${value(0)} · observed ${value(1)}`;
    case "flow.devopsObservability@1":
      return `probes 4 of 4 · candidate ${value(0)} of 50 · ${value(1)}`;
    case "flow.devopsIncident@1":
      return `queue 0 · ${value(0)} · ${value(1)} intervals`;
    case "flow.devopsBackup@1":
      return `digest ${value(0)} · relationships ${value(1)}`;
    case "flow.devopsCost@1":
      return `${value(0)} × 2 + ${value(1)} × 2`;
    case "flow.devopsDevopsInterview@1":
      return `stop promotion · v1 ${value(0)} · data ${value(1)}`;
    case "flow.frontendForms@1":
      return `Enter · ${value(0)} · input ${value(1)}`;
    case "flow.frontendResponsive@1":
      return `grid ${value(0)} · card ${value(1)}`;
    case "flow.frontendFocus@1":
      return `${value(0)} · ${value(1)}`;
    case "flow.frontendClosures@1":
      return `callback ${value(0)} · then ${value(1)}`;
    case "flow.frontendEventLoop@1":
      return `first timer · ${value(0)} · sync ${value(1)}`;
    case "flow.frontendPromises@1":
      return `all rejects · ${value(0)} · B ${value(1)}`;
    case "flow.frontendNarrowing@1":
      return `qty from ${value(1)} · decode using ${value(0)}`;
    case "flow.frontendUnions@1":
      return `state ${value(0)} · ${value(1)}`;
    case "flow.frontendRendering@1":
      return `${value(0)} writes · ${value(1)}`;
    case "flow.frontendHttpCache@1":
      return `cached v1 · ${value(0)} · ${value(1)}`;
    case "flow.frontendStorage@1":
      return `${value(0)} storage · ${value(1)}`;
    case "flow.frontendState@1":
      return `start 0 · ${value(0)} · ${value(1)} calls`;
    case "flow.frontendEffects@1":
      return `effect deps ${value(0)} · cleanup ${value(1)}`;
    case "flow.frontendKeys@1":
      return `list ${value(1)} · ${value(0)} key`;
    case "flow.frontendArchitecture@1":
      return `${value(0)} · ${value(1)} → all`;
    case "flow.frontendRaces@1":
      return `${value(0)} · last ${value(1)}`;
    case "flow.frontendNextRendering@1":
      return `${value(1)} HTML · client ${value(0)}`;
    case "flow.frontendNextCache@1":
      return `server fetch ${value(0)} · entry ${value(1)}`;
    case "flow.frontendNextRouting@1":
      return `${value(0)} · toggle in ${value(1)}`;
    case "flow.frontendPerformance@1":
      return `task ${value(0)} · input ${value(1)}`;
    case "flow.frontendSecurity@1":
      return `display ${value(0)} · ${value(1)}`;
    case "flow.frontendTesting@1":
      return `${value(0)} test · ${value(1)}`;
    case "flow.frontendApiRecovery@1":
      return `base r4 · ${value(0)} · ${value(1)}`;
    case "flow.frontendDebugging@1":
      return `request K1 late · ${value(0)} · ${value(1)}`;
    case "flow.multiplex@1":
      return value(0) + " · missing " + value(1) + "\nB2 already arrived";
    case "flow.hop@1":
      return "K: 503 · " + value(0) + (b ? "" : "\nZ: origin 200");
    case "flow.balanceLoad@1":
      return "C1 × 8, C2 × 2\n" + value(0) + " round robin · " + value(1);
    case "flow.events@1":
      return "Last-Event-ID " + (40 + a) + "\nretained " + (b + 41) + "..42";
    case "flow.deadline@1":
      return "500 - 380 - " + (b ? 50 : 20) + "\n" + value(0) + " · need 80";
    case "flow.boundaryTrace@1":
      return b
        ? "deadline only · case " + (a + 1)
        : [
            "authoritative name error",
            "address → connection → name mismatch",
            "address → connection → verified → 503",
          ][a];
    case "flow.translate@1":
      return (
        ".7:5000 → 40000\n.8:5000 → " +
        (b ? "expired" : "40001") +
        "\nreply to " +
        value(0)
      );
    case "flow.deliveryMode@1":
      return value(0) + " · send AB then C\nrecv(" + (b ? 1 : 3) + ")";
    case "flow.halfClose@1":
      return (
        "SYN 100\npayload " +
        (b ? 0 : 3) +
        " bytes\n" +
        (a ? "FIN" : "still open")
      );
    case "flow.gap@1":
      return (
        "101–200 " +
        (a ? "arrived" : "missing") +
        "; 201–300 ready\nrwnd " +
        (b ? 500 : 150) +
        " cwnd 300 flight 100"
      );
    case "flow.peer@1":
      return "requested menu.example\nSAN " + value(0) + "\nissuer " + value(1);
    case "flow.session@1":
      return value(0) + " connection\nGET /account\n" + value(1);
    case "flow.validate@1":
      return (
        "GET /menu · " +
        (a ? "hi" : "en") +
        "\nVary: Accept-Language\nEnglish: " +
        value(1)
      );
    case "flow.envelope@1":
      return (
        "IP A → " +
        (b ? "C" : "B") +
        "\n" +
        (a ? "A → R1 / R2 → server" : "direct link")
      );
    case "flow.origin@1":
      return (
        "https://menu.example:" +
        (a ? 8443 : 443) +
        "/items?q=" +
        (b ? "coffee#top" : "tea#prices")
      );
    case "flow.resolver@1":
      return (
        "A " +
        (a ? "fresh" : "expired") +
        "\nNS path " +
        (b ? "known" : "cold") +
        "\nresolve menu.example"
      );
    case "flow.negative@1":
      return (
        "t=0 AAAA " +
        (a ? "NODATA" : "NXDOMAIN") +
        "\nt=10 A created\nt=" +
        (b ? 31 : 20) +
        " ask A"
      );
    case "flow.route@1":
      return (
        "default A\n192.0.0.0/16 B\n" +
        (b ? "" : "192.0.2.0/24 C\n") +
        "to " +
        value(0)
      );
    case "flow.bits@1":
      return "192.0.2.77/" + (b ? 31 : 26) + "\ncompare 192.0.2." + value(0);
    case "flow.neighbor@1":
      return (
        "route " +
        (a ? "via gateway" : "direct") +
        "\nneighbor " +
        (b ? "cached" : "missing")
      );
    case "flow.framing@1":
      return (
        "chunk 1 " +
        (a ? "3:abc" : "3:a") +
        "\nchunk 2 " +
        (a ? "" : "bc") +
        (b ? "1:" : "1:z")
      );
    case "flow.ready@1":
      return (
        "poll: readable\nA " +
        (a ? "skips" : "reads") +
        "\npeer " +
        (b ? "closed" : "open") +
        "\nB read(1)"
      );
    case "flow.reap@1":
      return (
        "TERM requested\nchild " +
        (a ? "drains" : "exits") +
        "\n" +
        (b ? "no wait" : "waitpid WNOHANG")
      );
    case "flow.quota@1":
      return (
        "cpu.max " + (b ? 100000 : 50000) + " 100000\nbusy cores " + (a + 1)
      );
    case "flow.sample@1":
      return (
        "cores " +
        (b ? 8 : 4) +
        "\nCPU time 1s · " +
        (a ? "spread evenly" : "one busy core")
      );
    case "flow.workers@1":
      return (
        "A: lock 10 ms " +
        (a ? "then release before" : "plus") +
        " remote " +
        (b ? 40 : 120) +
        " ms\nB arrives 5"
      );
    case "flow.repair@1":
      return (
        (a ? "file" : "new anonymous") +
        " page absent\n" +
        (b ? "forbidden" : "permitted") +
        " read"
      );
    case "flow.mapping@1":
      return (a ? "MAP_SHARED" : "MAP_PRIVATE") + "\nview[" + b + "] = X";
    case "flow.handles@1":
      return (
        (a ? "open again" : "dup fd") +
        "\nread " +
        (b ? 2 : 1) +
        " then close other"
      );
    case "flow.pathname@1":
      return (
        "open → unlink → " +
        (b ? "no create" : "create NEW") +
        "\nread " +
        (a ? "by path" : "existing fd")
      );
    case "flow.permit@1":
      return (
        "capacity 2 · acquired 2\nfailed releases " +
        (1 - a) +
        " · other releases " +
        b
      );
    case "flow.predicate@1":
      return (
        (a ? "if" : "while") +
        " empty: await()\nproducer adds " +
        (b + 1) +
        " then broadcasts"
      );
    case "flow.orderLocks@1":
      return (
        "A: L → R\nB: " +
        (a ? "L → R" : "R → L") +
        "\nstart B " +
        (b ? "after release" : "after A gets L")
      );
    case "flow.forked@1":
      return (
        "fork → child count=9\n" +
        (a ? "open again" : "inherit fd") +
        " → read " +
        (b ? 1 : 2) +
        "\nparent waits then reads"
      );
    case "flow.stacks@1":
      return (
        "var x=" +
        (a ? "new ArrayList<>()" : "shared") +
        ";\nx." +
        (b ? "clear()" : "add(3)") +
        ";\n// B joins A then reads shared.size()"
      );
    case "flow.kernel@1":
      return (
        (a ? "O_NONBLOCK" : "blocking") +
        " · writer " +
        (b ? "closed" : "open") +
        "\nread(fd,buf,3)"
      );
    case "flow.quantum@1":
      return "A(0,6) B(" + (b ? 3 : 1) + ",1)\n" + (a ? "RR q=2" : "FCFS");
    case "flow.resume@1":
      return (b ? "" : "A: fast syscall\n") + "tick → " + (a ? "B → A" : "A");
    case "flow.spaces@1":
      return (
        "A[2]=5; B[2]=" +
        (a ? 5 : 9) +
        " " +
        (b ? "R" : "RW") +
        "\nB[0x2010] ← 8"
      );
    case "flow.offset@1":
      return (
        "VA " +
        [13, 15, 16][a] +
        " · TLB " +
        (b ? "miss" : "hit") +
        "\npage 3 → 6, page 4 → 2"
      );
    case "flow.defense@1":
      return (
        (a
          ? "select p.id,count(l.id) from Purchase p left join p.lines l group by p.id order by p.id"
          : "select p from Purchase p order by p.id\n// initialize all three lists") +
        "\n-- separate write replay\nUPDATE purchases SET status='void',version=version+1 WHERE id=7" +
        (b ? " AND version=0" : "") +
        ";"
      );
    case "flow.lazy@1":
      return (
        (a === 1
          ? 'var p=s.createQuery("select p from Purchase p left join fetch p.lines where p.id=:id",Purchase.class).setParameter("id",7).getSingleResult();'
          : "var p=s.find(Purchase.class,7);") +
        (a === 2 ? "\nHibernate.initialize(p.lines);" : "") +
        (b
          ? "\np.lines.size(); tx.commit(); s.close();"
          : "\ntx.commit(); s.close(); p.lines.size();")
      );
    case "flow.fanout@1":
      return (
        "select p from Purchase p " +
        (a ? "left join fetch p.lines " : "") +
        "where p.id between 1 and " +
        [3, 1, 2][b] +
        " order by p.id\n// traverse p.lines for every result"
      );
    case "flow.parentPage@1":
      return a
        ? "select p.id from Purchase p order by p.status,p.id\n// setMaxResults(" +
            [2, 3, 1][b] +
            ")\nselect p from Purchase p left join fetch p.lines where p.id in :ids order by p.id"
        : "SELECT p.id,l.id FROM purchases p JOIN purchase_lines l ON p.id=l.purchase_id ORDER BY p.status,p.id,l.id LIMIT " +
            [2, 3, 1][b];
    case "flow.tuples@1":
      return (
        "select " +
        (a ? "p" : "p.status") +
        ",count(l.id) from Purchase p left join p.lines l where p.id=" +
        (b ? 2 : 1) +
        " group by " +
        (a ? "p" : "p.status") +
        "\n// " +
        (a ? '((Purchase)row[0]).status="paid";' : 'row[0]="paid";')
      );
    case "flow.stale@1":
      return (
        "// B loads " +
        (a ? "after" : "before") +
        " A commits\n" +
        (b ? 'b.status="sent";' : 'b.note="gate";') +
        "\nsecond.getTransaction().commit();"
      );
    case "flow.chunks@1":
      return (
        "// after each " +
        (b ? 3 : 2) +
        " persists and after the tail\n" +
        ["s.flush(); s.clear();", "s.clear(); s.flush();", "s.flush();"][a] +
        "\n// one final commit"
      );
    case "flow.layers@1":
      return (
        "var p=s.find(Purchase.class,7);\n// external SQL commits paid · L2 " +
        (b ? "stale (model)" : "off") +
        "\n" +
        [
          "s.find(Purchase.class,7);",
          's.createQuery("select p from Purchase p where p.id=7",Purchase.class).getSingleResult();',
          "s.clear(); s.find(Purchase.class,7);",
        ][a]
      );
    case "flow.generated@1":
      return (
        "@Id @GeneratedValue(strategy=" +
        (a ? "IDENTITY" : "SEQUENCE") +
        ") Integer id;\ns.persist(p);" +
        (b ? "\ns.flush();" : "") +
        "\n// count with JDBC"
      );
    case "flow.detached@1":
      return (
        'p.status="' +
        (b ? "held" : "paid") +
        '";\nvar m=s.merge(p);\n' +
        (a !== 1 ? 'p.status="void";\n' : "") +
        (a ? 'm.status="sent";\n' : "") +
        "tx.commit();"
      );
    case "flow.reversal@1":
      return (
        'p.status="paid";\n' +
        (b ? "" : "s.flush();\n") +
        "// independent read\ntx." +
        (a ? "commit" : "rollback") +
        "(); s.close();"
      );
    case "flow.owning@1":
      return (
        "var target=" +
        (b ? "c" : "b") +
        ";\n" +
        (a !== 1 ? "a.parcels.remove(p); target.parcels.add(p);\n" : "") +
        (a ? "p.box=target;\n" : "") +
        "tx.commit();"
      );
    case "flow.orphan@1":
      return (
        (a
          ? "p.labels.remove(urgent);"
          : "p.lines.remove(line); line.purchase=null;") +
        "\ns.flush(); tx." +
        (b ? "rollback" : "commit") +
        "();"
      );
    case "flow.paging@1":
      return (
        "-- after " +
        ["insert (15,2)", "insert (20,6)", "delete id 1"][b] +
        "\nSELECT id FROM feed " +
        ["", "WHERE (tick,id)>(20,3) ", "WHERE tick>20 "][a] +
        "ORDER BY tick,id " +
        (a ? "" : "OFFSET 2 ") +
        "LIMIT 2;"
      );
    case "flow.restore@1":
      return (
        "base 10:00 → A → " +
        (b ? "gap" : "B") +
        " → C → D\nC: safe 10:19\nD: delete 10:20, cleanup 10:22\ntarget " +
        (a ? "cleanup" : "safe")
      );
    case "flow.standby@1":
      return (
        "primary commit 80\nstandby receive " +
        (b ? 80 : 60) +
        " · replay " +
        (b === 2 ? 80 : 60) +
        "\n-- fresh " +
        (a ? "primary" : "standby") +
        " snapshot\nSELECT status FROM payment WHERE id=7;"
      );
    case "flow.receipt@1":
      return (
        "-- receipt K for seat 7, expires 10:05\nrequest K, seat " +
        (7 + a) +
        " at 10:0" +
        (4 + b) +
        "\ncheck payload then holder and now < expiry"
      );
    case "flow.redo@1":
      return (
        "-- crash model\npage LSN " +
        (b ? 42 : 40) +
        "\n42: update 70 to 90\n43: commit\nflushed through " +
        (42 + a)
      );
    case "flow.scan@1":
      return (
        "-- failed IDs: " +
        ["3", "3,6", "6"][b] +
        "\nSELECT id FROM jobs WHERE failed" +
        (a ? " LIMIT 1" : "") +
        ";"
      );
    case "flow.seek@1":
      return (
        "-- index(id), all-visible: " +
        !b +
        "\nSELECT " +
        (a === 1 ? "address" : "id") +
        " FROM orders WHERE id=" +
        (a === 2 ? 43 : 42) +
        ";"
      );
    case "flow.interval@1":
      return (
        "-- leaves [1,3,5] [7,9,10] [12,15]\nSELECT tick FROM events WHERE tick>=4 AND tick" +
        (a ? "<=" : "<") +
        [10, 12, 5][b] +
        " ORDER BY tick;"
      );
    case "flow.prefix@1":
      return (
        "-- index order (shop,tick)\nSELECT shop,tick FROM jobs WHERE " +
        ["shop=2 AND ", "shop>=2 AND ", ""][a] +
        "tick>=" +
        (b ? 1 : 3) +
        " ORDER BY shop,tick;"
      );
    case "flow.loops@1":
      return (
        "EXPLAIN ANALYZE SELECT s.i,j.id FROM generate_series(1," +
        (a ? 10 : 100) +
        ") s(i)\nCROSS JOIN LATERAL (SELECT id FROM jobs WHERE id>=s.i ORDER BY id LIMIT " +
        [3, 1, 5][b] +
        ") j;"
      );
    case "flow.workload@1":
      return (
        "-- extra indexes: " +
        [0, 1, 3][b] +
        "\nSELECT * FROM jobs WHERE " +
        (a ? "NOT " : "") +
        "failed;\n-- then insert 500 jobs"
      );
    case "flow.frames@1":
      return (
        "WITH payments(id,m,n) AS (VALUES (1,9,2),(2," +
        (9 + b) +
        ",5),(3,10,4))\nSELECT sum(n) OVER (ORDER BY m" +
        (a ? ",id ROWS UNBOUNDED PRECEDING" : " RANGE UNBOUNDED PRECEDING") +
        ") FROM payments ORDER BY m,id"
      );
    case "flow.facts@1":
      return (
        "WITH team(id,name) AS (VALUES (4,'Teal')),\nstaff(id,team,copy) AS (VALUES (1,4,'" +
        (b === 2 ? "Blue" : "Teal") +
        "'),(2,4,'" +
        (b === 1 ? "Teal" : "Blue") +
        "'))\nSELECT " +
        (a ? "t.name" : "s.copy") +
        " FROM staff s JOIN team t ON t.id=s.team ORDER BY s.id"
      );
    case "flow.atomic@1":
      return (
        "-- initial stock " +
        a +
        " · " +
        (b ? "always commit" : "rollback on empty result") +
        "\nBEGIN;\nINSERT INTO orders VALUES (71);\nUPDATE stock SET n=n-1 WHERE n>0 RETURNING n;\n" +
        (a || b ? "COMMIT;" : "ROLLBACK;") +
        "\nSELECT id FROM orders;"
      );
    case "flow.claim@1":
      return (
        "-- seat 7 starts free · both sessions in transactions\nA: UPDATE seat SET owner='A' WHERE id=7 AND owner IS NULL;\nB: UPDATE seat SET owner='B' WHERE id=7" +
        (b ? "" : " AND owner IS NULL") +
        "; -- waits\nA: " +
        (a ? "ROLLBACK" : "COMMIT") +
        ";\nB: COMMIT;\nB: SELECT owner FROM seat WHERE id=7;"
      );
    case "flow.snapshotRead@1": {
      const w = "W: UPDATE stock SET n=12; -- autocommit",
        r = "R: SELECT n FROM stock;";
      return [
        "-- n starts at 7",
        "R: BEGIN ISOLATION LEVEL " +
          (a ? "REPEATABLE READ" : "READ COMMITTED") +
          ";",
        b === 1 ? w : "",
        r,
        !b ? w : "",
        r,
        "R: COMMIT;",
        b === 2 ? w : "",
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "flow.cycle@1": {
      const lock = "SELECT id FROM accounts WHERE id=";
      return [
        "-- both transactions hold locks until finish",
        "A: " + lock + "1 FOR UPDATE;",
        "B: " +
          lock +
          (a ? 1 : 2) +
          " FOR UPDATE" +
          (a && b ? " NOWAIT" : "") +
          ";",
        "A: " + lock + "2 FOR UPDATE;",
        "B (if active, after first lock): " +
          lock +
          (a ? 2 : 1) +
          " FOR UPDATE" +
          (b ? " NOWAIT" : "") +
          ";",
        "-- commit as soon as both locks acquired",
      ].join("\n");
    }
    case "flow.versions@1":
      return [
        "-- price starts at 40",
        "R: BEGIN ISOLATION LEVEL REPEATABLE READ;",
        "R: SELECT price FROM item;",
        "W: BEGIN;",
        "W: UPDATE item SET price=55;",
        ["", "W: COMMIT;", "W: ROLLBACK;"][b],
        ["R", "W", "New"][a] + ": SELECT price FROM item;",
      ]
        .filter(Boolean)
        .join("\n");
    case "flow.members@1":
      return (
        "WITH visits(person,team,starts) AS (VALUES (7,4,5),(7," +
        (b === 2 ? 5 : 4) +
        "," +
        (b === 1 ? 5 : 7) +
        "))\nSELECT count(*) FROM visits GROUP BY person,team" +
        (a ? ",starts" : "") +
        " HAVING count(*)>1"
      );
    case "flow.guard@1":
      return (
        "WITH item(price) AS (VALUES (" +
        ["NULL::int", "0", "12"][a] +
        "))\nSELECT CASE WHEN (price>0) IS NOT FALSE" +
        (b ? " AND price IS NOT NULL" : "") +
        " THEN 'admit' ELSE 'reject' END FROM item"
      );
    case "flow.outer@1":
      return (
        "WITH t(id) AS (VALUES ('A'),('B'),('C')),\ns(id,team,active) AS (VALUES (1,'A',true),(2,'A',true),(3,'B',false))\nSELECT t.id || ':' || count(" +
        (b ? "*" : "s.id") +
        ") FROM t LEFT JOIN s ON s.team=t.id" +
        [" WHERE s.active", " AND s.active", ""][a] +
        "\nGROUP BY t.id ORDER BY t.id"
      );
    case "flow.anti@1":
      return (
        "WITH t(id) AS (VALUES (1),(2),(3)), s(team) AS (VALUES (1),(" +
        (b ? "2" : "NULL") +
        "))\nSELECT id FROM t WHERE " +
        [
          "id NOT IN (SELECT team FROM s)",
          "NOT EXISTS (SELECT FROM s WHERE team=t.id)",
          "id NOT IN (SELECT team FROM s WHERE team IS NOT NULL)",
        ][a] +
        " ORDER BY id"
      );
    case "flow.reporting@1":
      return (
        "WITH captured(id) AS (VALUES (1),(2)),\nlive AS (SELECT id FROM captured " +
        (b === 1 ? "WHERE id<>2" : "UNION ALL SELECT 3") +
        "),\nsaved AS (SELECT count(*) FROM " +
        (b === 2 ? "live" : "captured") +
        ")\n" +
        (a ? "SELECT * FROM saved" : "SELECT count(*) FROM live")
      );
    case "flow.lifecycle@1":
      return [
        "interface Send { void send(); }",
        "var log=new StringBuilder(); int failure=" + b + ";",
        "abstract class Managed implements Send {",
        " abstract void write();",
        ' public final void send(){ log.append("open");',
        '  if(failure==2){ log.append(" failed");return; }',
        '  try{ write(); } catch(IllegalStateException e){ log.append(" failed"); } finally{ log.append(" close"); } } }',
        'class Mail extends Managed {void write(){ log.append(" "); emit(); }',
        ' void emit(){ log.append("write"); if(failure==1) throw new IllegalStateException(); }}',
        "var mail=new Mail(); Send s=" + (a ? "mail::emit" : "mail") + ";",
        'try{s.send();}catch(IllegalStateException e){log.append(" failed");}',
        "String result=log.toString();",
      ].join("\n");
    case "flow.states@1":
      return [
        "enum State { NEW, " + (b ? "" : "REVIEW, ") + "PAID }",
        a
          ? 'String result=Map.of("P","PAID","N","NEW").getOrDefault("' +
            (a === 1 ? "P" : "X") +
            '","quarantine");'
          : "String result=State.values()[1].name();",
      ].join("\n");
    case "flow.variants@1":
      return [
        "class Model { sealed interface Result permits Sent,Retry {}",
        " record Sent(String id) implements Result {}",
        " record Retry(int seconds) implements Result { " +
          (b
            ? "Retry { if(seconds<0) throw new IllegalArgumentException(); }"
            : "") +
          " }",
        ' String read(Result r){return switch(r){ case Sent s -> "receipt "+s.id(); case Retry t -> "wait "+t.seconds(); };}',
        "String demo(){String result; try { result=read(new " +
          ["Retry(-1)", "Retry(5)", 'Sent("R")'][a] +
          "); }",
        'catch(IllegalArgumentException e){result="reject";} return result; } }',
      ].join("\n");
    case "flow.identity@1":
      return [
        "record Id(String tenant,int n){}",
        "var m=new HashMap<Id,String>();",
        'var first=new Id("' + (a ? "" : "A") + '",7);',
        'var other=new Id("' + (a ? "" : "B") + '",7);',
        'm.put(first,"ready");m.put(other,"held");',
        'm.put(first,"sent");',
        'String result=m.size()+" / "+m.get(new Id("' +
          (a ? "" : b ? "B" : "A") +
          '",7));',
      ].join("\n");
    case "flow.ports@1":
      return [
        'var usd=new java.math.BigDecimal("' +
          ["1.75", "1.50", "1.501"][b] +
          '");',
        "IntSupplier quote=()->usd." +
          (a ? "intValue()" : "movePointRight(2).intValueExact()") +
          ";",
        "String result; try{ int cents=quote.getAsInt();",
        ' result=cents+(cents<=150?" free":" paid");',
        '}catch(ArithmeticException e){result="reject";}',
      ].join("\n");
    case "flow.metrics@1":
      return [
        "class Offline extends RuntimeException {}",
        "class Pipeline { int calls; RuntimeException first;",
        " void send(){ calls++; if(" +
          !!b +
          "){ var e=new IllegalStateException(); if(first==null)first=e; throw e; }}",
        " void metric(){ if(" + !c + ")throw new Offline(); }",
        " void run(){ " +
          (a
            ? "try{send(); metric();} catch(RuntimeException e){send();}"
            : "try{send();}finally{try{metric();}catch(Offline e){/* local fallback */}}") +
          " }}",
        'var p=new Pipeline();String state="success";',
        'try{p.run();}catch(IllegalStateException e){ state=e==p.first?"original":"replacement"; }',
        'String result=p.calls+" / "+state;',
      ].join("\n");
    case "flow.duplicates@1":
      return [
        'var accepted=new HashMap<>(Map.of("K","Pune"));',
        'String key="' +
          (b === 2 ? "L" : "K") +
          '", city="' +
          (b === 1 ? "Delhi" : "Pune") +
          '";',
        "String state;",
        a
          ? 'state="reconcile";'
          : 'String old=accepted.putIfAbsent(key,city);\nstate=old==null?"created":old.equals(city)?"replay":"conflict";',
        'String result=state+" / "+accepted.size();',
      ].join("\n");
    case "flow.instances@1":
      return [
        "class Parcel { " +
          (b ? "static " : "") +
          'String state="ready"; static int sent; }',
        "Parcel a=new Parcel(), b=new Parcel();",
        'a.state="sent"; Parcel.sent++;',
        "Parcel scan=" + (a ? "b" : "a") + '; scan.state="arrived";',
        'String result="A="+a.state+", B="+b.state+", sends="+Parcel.sent;',
      ].join("\n");
    case "flow.promise@1":
      return [
        "enum Outcome { PENDING, REJECTED, CONFIRMED }",
        'String ticket="T7";',
        "var state=Outcome." + ["PENDING", "REJECTED", "CONFIRMED"][b] + ";",
        "boolean sendMoney=" +
          (a ? "state==Outcome.CONFIRMED" : "ticket!=null") +
          ";",
        'String result=!sendMoney?"hold":',
        ' state==Outcome.CONFIRMED?"release":"premature release";',
      ].join("\n");
    case "flow.decorate@1":
      return [
        "class Pipeline { int traces,calls;",
        " boolean wire(){calls++;return " +
          ["calls>1", "true", "false"][b] +
          ";}",
        " BooleanSupplier trace(BooleanSupplier s){return ()->{traces++;return s.getAsBoolean();};}",
        " BooleanSupplier retry(BooleanSupplier s){return ()->s.getAsBoolean()||s.getAsBoolean();}",
        " boolean run(){return " +
          (a ? "retry(trace(this::wire))" : "trace(retry(this::wire))") +
          ".getAsBoolean();} }",
        "var p=new Pipeline(); boolean ok=p.run();",
        'String result="traces="+p.traces+", calls="+p.calls+", success="+ok;',
      ].join("\n");
    case "flow.subtype@1":
      return [
        "class Route { boolean accepts(int kg){return kg>0 && kg<=20;} }",
        "class Bike extends Route { boolean accepts(int kg){return kg>0 && kg<=10;} }",
        "Route r=new " +
          (a ? "Route" : "Bike") +
          "(); int kg=" +
          [15, 10, 20, 21][b] +
          ";",
        'String result=kg>20?"outside contract":',
        ' r.accepts(kg)?"accepted":"broken promise";',
      ].join("\n");
    case "flow.dispatch@1":
      return [
        'class Sender { String send(Object x){return "O";}',
        ' String send(String x){return "S";} }',
        'class Email extends Sender { String send(Object x){return "mail";} }',
        "Sender s=new " +
          (b ? "Sender" : "Email") +
          "(); " +
          (a ? "String" : "Object") +
          " x=" +
          (c ? "null" : '"ok"') +
          ";",
        "String result=s.send(x);",
      ].join("\n");
    case "flow.capture@1":
      return [
        "var ids=new ArrayList<>(List.of(7));",
        a ? "int n=ids.size();" : "// defer size",
        "IntSupplier report=()->" + (a ? "n" : "ids.size()") + ";",
        ["ids.add(8);", "ids.clear();", "// no change"][b],
        'String result="reported="+report.getAsInt();',
      ].join("\n");
    case "flow.collect@1":
      return [
        "record Event(String id,int version,String state){}",
        'var events=List.of(new Event("P",4,"sent"),',
        ' new Event("P",' + [3, 5, 4][b] + ',"packed"));',
        a === 0
          ? 'var history=events.stream().collect(groupingBy(Event::id, mapping(Event::state,toList())));\nString result=history.get("P").toString();'
          : a === 1
            ? 'String result; try { events.stream().collect(toMap(Event::id,Event::state)); result="unique"; } catch(IllegalStateException e){result="duplicate";}'
            : 'String result; try { var latest=events.stream().collect(toMap(Event::id,e->e,(x,y)->{\n if(x.version()==y.version()&&!x.equals(y)) throw new IllegalArgumentException();\n return x.version()>y.version()?x:y; }));\n result=latest.get("P").state();\n} catch(IllegalArgumentException e){result="conflict";}',
      ].join("\n");
    case "flow.init@1":
      return [
        "class Log { static int starts; }",
        "class Plugin { static final int PORT=80;",
        " static int timeout=start(); static int start(){",
        "  Log.starts++; " +
          (b ? "return 9;" : "throw new IllegalStateException();") +
          " } }",
        'String result=""; for(int i=0;i<2;i++){',
        " try { result+=" +
          [
            "Plugin.PORT",
            '(Plugin.class!=null?"class":"missing")',
            "Plugin.timeout",
          ][a] +
          '+" "; }',
        ' catch(ExceptionInInitializerError | NoClassDefFoundError e){ result+=e.getClass().getSimpleName()+" "; }',
        '} result+="/ "+Log.starts;',
      ].join("\n");
    case "flow.roots@1":
      return [
        "class Job { byte[] buffer=new byte[4096]; }",
        "var registry=new ArrayList<Job>();",
        "var pending=new ArrayList<Job>();",
        "{ var job=new Job(); registry.add(job); pending.add(job);",
        c ? " job.buffer=null; }" : " }",
        a ? "registry.clear();" : "// keep registry",
        b ? "pending.clear();" : "// keep queue",
        "var live=Stream.concat(registry.stream(),pending.stream()).toList();",
        'String result="job="+!live.isEmpty()+", buffer="+live.stream().anyMatch(j->j.buffer!=null);',
      ].join("\n");
    case "flow.future@1":
      return [
        'String result="unobserved";',
        "try(var pool=Executors.newSingleThreadExecutor()){",
        " Future<Integer> f=pool.submit(()->{ " +
          (a ? "return 12;" : "throw new IllegalStateException();") +
          " });",
        b
          ? " // discard handle"
          : ' try { result=f.get().toString(); }\n catch(ExecutionException e){ result="ExecutionException / "+e.getCause().getClass().getSimpleName(); }',
        "}",
      ].join("\n");
    case "flow.cancel@1":
      return [
        "int[] counts={0,0};",
        "var accepted=new CountDownLatch(1);",
        "var f=new FutureTask<Void>(()->{",
        " counts[0]++; accepted.countDown();",
        " try { new CountDownLatch(1).await(); }",
        " catch(InterruptedException e){ " +
          (b ? "counts[1]++;" : "/* skip local step */") +
          " }",
        " return null; });",
        "var worker=new Thread(f);",
        a
          ? "f.cancel(true); worker.start();"
          : "worker.start(); accepted.await(); f.cancel(true);",
        "worker.join();",
        'String result="cancelled="+f.isCancelled()+", remote="+counts[0]+", local="+counts[1];',
      ].join("\n");
    case "flow.cleanup@1":
      return [
        "record Port(String name,boolean fails) implements AutoCloseable {",
        " public void close() throws IOException { if(fails) throw new IOException(name); }}",
        'String result="success";',
        'try(var in=new Port("input",' + (b === 0 || b === 1) + ");",
        '    var out=new Port("output",' + (b === 0 || b === 2) + ")) {",
        a ? " // row accepted" : ' throw new IOException("row");',
        "} catch(IOException e) {",
        ' result=e.getMessage()+" / "+Arrays.stream(e.getSuppressed())',
        "   .map(Throwable::getMessage).toList(); }",
      ].join("\n");
    case "flow.bounds@1":
      return [
        "List<? " + (a ? "super Integer" : "extends Number") + "> handle=",
        " new ArrayList<Integer>(List.of(2));",
        [
          "handle.add(7);",
          "Number n=handle.get(0);",
          "Object value=handle.get(0);",
        ][b],
      ].join("\n");
    case "flow.containers@1":
      return [
        'var input=List.of("B","A","' + ["B", "C", "A"][b] + '");',
        [
          "var saved=new ArrayList<>(input);",
          "var saved=new LinkedHashSet<>(input);",
          "var saved=new LinkedHashMap<String,Integer>();\nfor(var id:input) saved.merge(id,1,Integer::sum);",
        ][a],
        "String result=saved.toString();",
      ].join("\n");
    case "flow.keys@1":
      return [
        "record Key(int id){ public int hashCode(){return 7;} }",
        "var m=new HashMap<Key,String>();",
        'm.put(new Key(4),"red");',
        "m.put(new Key(" + (a ? 4 : 9) + '),"gold");',
        'String result=m.size()+" / "+m.get(new Key(' + [4, 9, 7][b] + "));",
      ].join("\n");
    case "flow.ordering@1":
      return [
        "record Job(int day,int id){}",
        "var order=Comparator.comparingInt(Job::day)" +
          (a ? ".thenComparingInt(Job::id)" : "") +
          ";",
        "var jobs=new TreeSet<>(order);",
        "jobs.add(new Job(6,2)); jobs.add(new Job(" + [6, 5, 7][b] + ",1));",
        "String result=jobs.stream().map(Job::id).toList().toString();",
      ].join("\n");
    case "flow.sharing@1":
      return [
        'var line=new StringBuilder("A");',
        "var cart=new ArrayList<>(List.of(line));",
        "var saved=" +
          [
            "Collections.unmodifiableList(cart)",
            "List.copyOf(cart)",
            "cart.stream().map(StringBuilder::toString).toList()",
          ][a] +
          ";",
        b === 1 ? "" : 'cart.add(new StringBuilder("B"));',
        b === 0 ? "" : 'line.append("!");',
        "String result=saved.toString();",
      ]
        .filter(Boolean)
        .join("\n");
    case "flow.cursor@1":
      return [
        "var jobs=" +
          (a ? "List.of(1,2,3)" : "new ArrayList<>(List.of(1,2,3))") +
          ";",
        'var it=jobs.iterator(); String state="ok";',
        "try { " +
          [
            "it.next(); it.remove();",
            "it.remove();",
            "it.next(); it.remove(); it.remove();",
            "it.next(); it.next(); it.remove();",
          ][b] +
          " }",
        "catch(IllegalStateException | UnsupportedOperationException e){",
        " state=e.getClass().getSimpleName(); }",
        'String result=state+" / "+jobs;',
      ].join("\n");
    case "flow.copies@1":
      return [
        "int count=2, saved=count; saved++;",
        "int[] bins={2}; int[] view=bins" + (a ? ".clone()" : "") + ";",
        b ? "view=new int[]{9};" : "view[0]++;",
        'String result="bins="+bins[0]+", view="+view[0];',
      ].join("\n");
    case "flow.block@1":
      return [
        "class Job { int retries=4; Object retained;",
        " int run(int retries){",
        "  { Object note=new Object(); " +
          (a ? "this." : "") +
          "retries++;" +
          (b ? "" : " retained=note;") +
          " }",
        "  return retries; } }",
        "Job job=new Job(); int param=job.run(1);",
        'String result="field="+job.retries+", parameter="+param+", retained="+(job.retained!=null);',
      ].join("\n");
    case "flow.calls@1":
      return [
        "class Filter { List<Integer> pick(List<Integer> input){",
        " return input.stream().filter(n -> n > " +
          [5, 9, 0][b] +
          ").toList(); }}",
        "var orders=List.of(4,9);",
        (a ? "orders = " : "") + "new Filter().pick(orders);",
        'String result="ship="+orders;',
      ].join("\n");
    case "flow.unbox@1":
      return [
        "var limits=new HashMap<String,Integer>();",
        ['limits.put("P",null);', "// no entry", 'limits.put("P",0);'][a],
        'Integer cap=limits.getOrDefault("P",5);',
        b
          ? 'String result=cap==null ? "pending" : Integer.toString(cap);'
          : "int allowed=cap; String result=Integer.toString(allowed);",
      ].join("\n");
    case "flow.text@1":
      return [
        'String expected="OK";',
        "String reply=" +
          ["new String(expected)", '"OK"', '"ok"', "null"][a] +
          ";",
        "boolean accepted=" +
          (b ? "expected.equals(reply)" : "expected==reply") +
          ";",
        'String result="accepted="+accepted;',
      ].join("\n");
    case "flow.publishText@1":
      return [
        'var b=new StringBuilder("A");',
        "CharSequence queued=b" + (a ? ".toString()" : "") + ";",
        ['b.append("B");', "b.setLength(0);", "b.setCharAt(0,'X');"][b],
        'String result="seen=["+queued+"]";',
      ].join("\n");
    case "flow.causes@1":
      return [
        "class Store { byte[] read() throws IOException {",
        b
          ? "return new byte[" + (b - 1) + "];"
          : 'throw new IOException("offline");',
        "} byte[] adapt(){ try { return read(); }",
        "catch(IOException e){ " +
          [
            "throw new UncheckedIOException(e);",
            "return new byte[0];",
            "throw new IllegalStateException();",
          ][a] +
          " } }}",
        "String result;",
        'try { result="bytes="+new Store().adapt().length; }',
        "catch(IllegalStateException | UncheckedIOException e){",
        ' result="unavailable / "+(e.getCause()==null?',
        ' "no cause":e.getCause().getClass().getSimpleName()); }',
      ].join("\n");
    case "flow.optional@1":
      return [
        "var price = Optional." + (a ? "<Integer>empty()" : "of(80)") + ";",
        c ? "// fetchPrice() throws" : "// fetchPrice() returns 95",
        "int bill = price." +
          (b ? "orElseGet(() -> fetchPrice())" : "orElse(fetchPrice())") +
          ";",
      ].join("\n");
    case "flow.streams@1":
      return (
        "var result = List.of(2, 7, 9).stream()" +
        (b ? "\n    .limit(1)" : "") +
        "\n    .filter(n -> n >= " +
        value(0) +
        ")" +
        (c ? "" : "\n    .findFirst()") +
        ";"
      );
    case "flow.creation@1":
      return (
        "Parcel p = " +
        (b ? "null" : "new Parcel(6)") +
        ";\ntry { p = new Parcel(" +
        [0, 3, -1][a] +
        "); }\ncatch (IllegalArgumentException e) { log(e); }"
      );
    case "flow.balance@1":
      return (
        "var w = new Wallet(); // starts at 5\n" +
        [[3, 8, -2][b], [3, 5, 0][c]]
          .map((n) =>
            a
              ? "w.setBalance(w.getBalance() - (" + n + "));"
              : "w.spend(" + n + ");",
          )
          .join("\n")
      );
    case "flow.nulls@1":
      return (
        "SELECT id FROM (VALUES\n  ('A', TRUE), ('B', FALSE), ('C', " +
        value(1) +
        ")\n) AS orders(id, paid)\nWHERE " +
        value(0) +
        " ORDER BY id;"
      );
    case "flow.groups@1":
      return (
        "SELECT shop FROM (VALUES\n  ('A',4), ('A',6), ('B',9)\n) AS sales(shop,amount)\nWHERE amount >= " +
        value(0) +
        "\nGROUP BY shop HAVING SUM(amount) >= " +
        value(1) +
        "\nORDER BY shop;"
      );
    case "flow.context@1":
      return [
        "var a = session.find(Purchase.class, 7);",
        a ? "session.clear();" : "",
        "var b = session.find(Purchase.class, " + (7 + b) + ");",
        c ? "session.clear();" : "",
        "var c = session.find(Purchase.class, 7);",
      ]
        .filter(Boolean)
        .join("\n");
    case "flow.flush@1":
      return [
        "var tx = session.beginTransaction();",
        "var p = session.find(Purchase.class, 7);",
        'p.status = "packed";',
        a ? "" : "session.flush();",
        "// Second connection reads here",
        b ? "tx.commit();" : "tx.rollback();",
        "session.close();",
      ]
        .filter(Boolean)
        .join("\n");
  }
}
