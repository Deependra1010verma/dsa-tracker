import type { StudioRef } from "../../api/theory/javaPilot";
import { Architecture } from "./Architecture";
import { Sequence } from "./Sequence";
import { stories } from "./stories";
const ink = "#fffbf1",
  mint = "#69ebc5",
  sun = "#ffc46a",
  lilac = "#cfbbff",
  line = "#657487",
  panel = "#1d3046";
function label(
  x: number,
  y: number,
  s: string | number,
  color = ink,
  size = 19,
) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={600}
    >
      {s}
    </text>
  );
}
function tag(x: number, y: number, s: string | number, color = mint, w = 98) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 21}
        width={w}
        height="42"
        rx="10"
        fill={panel}
        stroke={color}
        strokeWidth="2"
      />
      {label(x, y, s, color)}
    </g>
  );
}
function path(d: string, color = line) {
  return (
    <path
      d={d}
      stroke={color}
      fill="none"
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}
function dot(x: number, y: number, s: string | number, color = mint) {
  return (
    <g>
      <circle cx={x} cy={y} r="21" fill={color} />
      {label(x, y, s, "#102034", 20)}
    </g>
  );
}
function step(n: number) {
  const t = Math.max(0, Math.min(n, 1));
  return t * t * (3 - 2 * t);
}
function draw(id: StudioRef, i: number, t: number) {
  const u = step((t - 0.07) * 1.6),
    done = u > 0.88;
  switch (id) {
    case "flow.springBoot@1":
      return (
        <Sequence
          actors={["Launcher", "Context", "Runner"]}
          steps={[
            "01 Start",
            "10 Refresh",
            "02 Warm up",
            "20 Return",
            "01 Accept traffic",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springDi@1":
      return (
        <Sequence
          actors={["Container", "Checkout", "Gateway"]}
          steps={[
            "02 Find gateways",
            "01 Resolve",
            "02 Narrow set",
            "01 Construct",
            "12 Charge",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springBeans@1":
      return (
        <Sequence
          actors={["Singleton", "Provider", "Prototype"]}
          steps={[
            "01 Resolve once",
            "12 Allocate",
            "02 Reuse",
            "01 Ask again",
            "12 Allocate J2",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springAutoconfig@1":
      return (
        <Sequence
          actors={["Application", "Condition", "Registry"]}
          steps={[
            "02 Scan",
            "01 Import defaults",
            "12 Check type",
            "21 Back off",
            "10 Inspect report",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springConfiguration@1":
      return (
        <Sequence
          actors={["Environment", "Binder", "Pool"]}
          steps={[
            "01 Read inputs",
            "01 Override",
            "12 Convert",
            "21 Validate",
            "10 Diagnose",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springProfiles@1":
      return (
        <Sequence
          actors={["Environment", "Registry", "Dispatcher"]}
          steps={[
            "01 Activate",
            "12 File route",
            "12 Queue route",
            "21 Ambiguity",
            "01 Exclude prod",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springMvc@1":
      return (
        <Sequence
          actors={["Dispatcher", "Adapter", "Controller"]}
          steps={[
            "01 Map route",
            "10 Read body",
            "12 Invoke",
            "21 Return DTO",
            "10 Write response",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springValidation@1":
      return (
        <Sequence
          actors={["Converter", "Validator", "Handler"]}
          steps={[
            "01 Decode",
            "10 Reject zero",
            "01 Repair input",
            "12 Dispatch",
            "21 Check stock",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springErrors@1":
      return (
        <Sequence
          actors={["Handler", "Advice", "Client"]}
          steps={[
            "01 Detect conflict",
            "12 Map outcome",
            "12 Name the error",
            "20 Change basket",
            "01 Unexpected fault",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springService@1":
      return (
        <Sequence
          actors={["Controller", "Service", "Inventory"]}
          steps={[
            "01 Extract command",
            "12 Own policy",
            "12 Guard update",
            "21 Count rows",
            "10 Return result",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springTransactions@1":
      return (
        <Sequence
          actors={["Caller", "Proxy", "Target"]}
          steps={[
            "01 Enter proxy",
            "12 Write",
            "21 Throw",
            "10 Commit",
            "01 Change rule",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springPropagation@1":
      return (
        <Sequence
          actors={["Outer", "Audit proxy", "Database"]}
          steps={[
            "01 Suspend",
            "12 Acquire",
            "12 Commit audit",
            "10 Resume",
            "02 Roll back order",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springRepositories@1":
      return (
        <Sequence
          actors={["Migrator", "Repository", "Database"]}
          steps={[
            "02 Add column",
            "12 Parse property",
            "21 Read old row",
            "02 Backfill",
            "20 Enforce",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springPagination@1":
      return (
        <Sequence
          actors={["Reader", "Query", "Rows"]}
          steps={[
            "01 First page",
            "21 Insert",
            "12 Offset",
            "01 Anchor",
            "10 Explain limits",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springSecurityBoundary@1":
      return (
        <Sequence
          actors={["Principal", "Policy", "Orders"]}
          steps={[
            "01 Identify",
            "12 Scope query",
            "21 No match",
            "10 Conceal",
            "01 Own order",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springSecurityFilters@1":
      return (
        <Sequence
          actors={["Proxy", "API chain", "Fallback"]}
          steps={[
            "01 Match API",
            "10 Select first",
            "01 Check rule",
            "10 Deny",
            "02 Compare order",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springCors@1":
      return (
        <Sequence
          actors={["Browser", "CORS policy", "Handler"]}
          steps={[
            "01 Preflight",
            "10 Permit origin",
            "02 Send actual",
            "20 Read response",
            "02 Simple form",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springCsrf@1":
      return (
        <Sequence
          actors={["Browser", "CSRF filter", "Transfer"]}
          steps={[
            "01 Attach cookie",
            "10 Reject",
            "01 Present token",
            "12 Continue",
            "21 Read safely",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springTesting@1":
      return (
        <Sequence
          actors={["Test", "MVC", "Service"]}
          steps={[
            "02 Direct call",
            "20 Green test",
            "01 Dispatch",
            "10 Reject early",
            "02 Widen boundary",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springIntegrationTests@1":
      return (
        <Sequence
          actors={["Test", "HTTP worker", "Database"]}
          steps={[
            "02 Begin test",
            "01 Real request",
            "12 Commit order",
            "02 Roll back test",
            "20 Inspect fresh",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springActuator@1":
      return (
        <Sequence
          actors={["Kubelet", "Health group", "Router"]}
          steps={[
            "01 Poll readiness",
            "12 Remove endpoint",
            "01 Check liveness",
            "10 Local failure",
            "12 Rejoin",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springMetrics@1":
      return (
        <Sequence
          actors={["Request", "Meter", "Trace"]}
          steps={[
            "01 Observe",
            "10 Aggregate",
            "02 Correlate",
            "21 Compare",
            "12 Investigate",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springAsync@1":
      return (
        <Sequence
          actors={["Caller", "Executor", "Worker"]}
          steps={["01 Submit", "10 Return", "12 Run", "21 Fail", "10 Observe"]}
          i={i}
          u={u}
        />
      );
    case "flow.springEvents@1":
      return (
        <Sequence
          actors={["Order", "Commit", "Relay"]}
          steps={[
            "01 Store intent",
            "10 Commit",
            "12 Recover",
            "21 Publish",
            "02 Deduplicate",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springCache@1":
      return (
        <Sequence
          actors={["Reader", "Cache", "Store"]}
          steps={[
            "01 Miss",
            "02 Snapshot",
            "21 Evict",
            "01 Late fill",
            "10 Recheck",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springResilience@1":
      return (
        <Sequence
          actors={["Caller", "Budget", "Dependency"]}
          steps={[
            "01 Set deadline",
            "12 Attempt",
            "21 Reserve",
            "10 Compare",
            "02 Reconcile",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springIdempotency@1":
      return (
        <Sequence
          actors={["Buyer", "Receipt", "Order"]}
          steps={[
            "01 Claim key",
            "12 Create once",
            "20 Lose reply",
            "01 Retry",
            "10 Reject reuse",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springDeployment@1":
      return (
        <Sequence
          actors={["Router", "Server", "Request"]}
          steps={[
            "01 Withdraw",
            "12 Drain",
            "21 Estimate",
            "10 Limit",
            "02 Reconcile",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springSecurityTesting@1":
      return (
        <Sequence
          actors={["Test", "Filters", "Service"]}
          steps={[
            "01 Wrong proof",
            "10 Stop early",
            "01 Isolate rule",
            "12 Deny mutation",
            "20 Positive control",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.springSpringInterview@1":
      return (
        <Sequence
          actors={["Client", "API", "Database"]}
          steps={[
            "01 Correlate",
            "12 Inspect",
            "21 Confirm",
            "10 Explain loss",
            "01 Rehearse",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldRequirements@1":
      return (
        <Sequence
          actors={["Buyer", "Booking", "Capacity"]}
          steps={[
            "01 Clarify",
            "12 Hold",
            "21 Compete",
            "12 Expire",
            "10 Late payment",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldResponsibilities@1":
      return (
        <Sequence
          actors={["Counter", "Fare", "Receipt"]}
          steps={[
            "01 Quote",
            "10 Freeze amount",
            "02 Render",
            "20 Reprint",
            "01 Evolve policy",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldValueObjects@1":
      return (
        <Sequence
          actors={["Order", "Money", "Set"]}
          steps={[
            "01 Construct",
            "12 Insert",
            "12 Repeat",
            "12 Change unit",
            "20 Count orders",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldBoundaries@1":
      return (
        <Sequence
          actors={["Use case", "Stock port", "SQL adapter"]}
          steps={[
            "01 Require",
            "21 Implement",
            "12 Delegate",
            "21 Substitute",
            "10 Verify contract",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldUml@1":
      return (
        <Sequence
          actors={["Driver", "Ticket", "Gate"]}
          steps={[
            "01 Present ticket",
            "12 Request entry",
            "21 Check state",
            "12 Authorize",
            "20 Return",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldStrategy@1":
      return (
        <Sequence
          actors={["Checkout", "Policy", "Provider"]}
          steps={[
            "01 Select method",
            "12 Authorize",
            "21 Wait",
            "10 Return outcome",
            "01 Fulfil",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldFactory@1":
      return (
        <Sequence
          actors={["Request", "Factory", "Client"]}
          steps={[
            "01 Configure",
            "12 Allocate",
            "01 Ask again",
            "21 Reuse A",
            "10 Share transport",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldAdapter@1":
      return (
        <Sequence
          actors={["Checkout", "Adapter", "Legacy"]}
          steps={[
            "01 Set units",
            "12 Convert",
            "21 Decode result",
            "10 Translate",
            "01 Simplify",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldDecorator@1":
      return (
        <Sequence
          actors={["Caller", "Wrapper", "Delegate"]}
          steps={[
            "01 Wrap",
            "12 Attempt one",
            "12 Attempt two",
            "10 Report",
            "02 Reorder",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldObserver@1":
      return (
        <Sequence
          actors={["Publisher", "Listener A", "Listener B"]}
          steps={[
            "01 Notify A",
            "10 Throw",
            "02 Isolate",
            "20 Return",
            "01 Replay A",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldState@1":
      return (
        <Sequence
          actors={["Member", "Reservation", "Ledger"]}
          steps={[
            "01 Book",
            "12 Cancel",
            "21 Commit",
            "01 Repeat cancel",
            "10 Reject reopen",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldCommands@1":
      return (
        <Sequence
          actors={["Client", "Handler", "Journal"]}
          steps={[
            "01 Execute",
            "12 Record",
            "21 Later edit",
            "01 Undo request",
            "10 Conflict",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldRepository@1":
      return (
        <Sequence
          actors={["Use case", "Repository", "Database"]}
          steps={[
            "01 Ask for page",
            "12 Scope query",
            "21 Return rows",
            "12 Count scoped",
            "10 Return slice",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldErrors@1":
      return (
        <Sequence
          actors={["Caller", "Booking", "Partner"]}
          steps={[
            "01 Request",
            "12 Submit",
            "21 Lose reply",
            "10 Represent doubt",
            "02 Reconcile",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldConcurrency@1":
      return (
        <Sequence
          actors={["Worker A", "Seat", "Worker B"]}
          steps={[
            "01 Read A",
            "21 Read B",
            "01 Write A",
            "21 Write B",
            "10 Atomic claim",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldTesting@1":
      return (
        <Sequence
          actors={["Test", "Policy", "Clock"]}
          steps={[
            "01 Set expiry",
            "12 Read time",
            "21 Just before",
            "02 Freeze at ten",
            "10 Compare",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldReservation@1":
      return (
        <Sequence
          actors={["Entrance", "Allocation", "Exit"]}
          steps={[
            "01 Allocate",
            "21 Release",
            "01 Reassign",
            "21 Late exit",
            "12 Protect B",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldScheduler@1":
      return (
        <Sequence
          actors={["Producer", "Queue", "Worker"]}
          steps={[
            "01 Submit burst",
            "12 Start A",
            "01 Queue B and C",
            "10 Reject D",
            "21 Advance",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldRefactoring@1":
      return (
        <Sequence
          actors={["Client", "Old rule", "New rule"]}
          steps={[
            "01 Price lines",
            "10 Per line",
            "02 Combine",
            "20 Compare",
            "01 Preserve",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.lldLldInterview@1":
      return (
        <Sequence
          actors={["Interviewer", "Designer", "Store"]}
          steps={[
            "01 Set scope",
            "12 Start small",
            "01 Change scale",
            "12 Move invariant",
            "20 Defend tradeoff",
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldRequirements@1":
      return (
        <Architecture
          kind="bars"
          actors={["Fast requests", "Slow requests", "Slow allowance"]}
          frames={[
            [0, 1, "100", "0", "5"],
            [0, 2, "100", "0", "5"],
            [0, 1, "96", "4", "5"],
            [2, 1, "94", "6", "5"],
            [1, 2, "95", "5", "5"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldEstimation@1":
      return (
        <Architecture
          kind="bars"
          actors={["Average per s", "Peak per s", "Capacity per s"]}
          frames={[
            [0, 1, "100", "100", "100"],
            [0, 1, "100", "400", "100"],
            [1, 2, "100", "400", "450"],
            [2, 1, "100", "400", "300"],
            [1, 2, "100", "400", "600"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldApis@1":
      return (
        <Architecture
          kind="chain"
          actors={["Old app", "Order API", "Parser"]}
          frames={[
            [0, 1, "reads id", "v1", "ready"],
            [1, 2, "v1 client", "v2", "+currency"],
            [2, 0, "error", "v2", "strict"],
            [1, 2, "reads id", "v2", "tolerant"],
            [1, 0, "blocked", "id removed", "missing id"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldOwnership@1":
      return (
        <Architecture
          kind="route"
          actors={["Inventory", "Cart A", "Cart B"]}
          frames={[
            [1, 0, "1 free", "saw 1", "idle"],
            [2, 0, "1 free", "saw 1", "saw 1"],
            [0, 1, "0 free", "granted", "pending"],
            [0, 2, "0 free", "granted", "refused"],
            [1, 0, "0 free", "same claim", "refused"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldBalancing@1":
      return (
        <Architecture
          kind="route"
          actors={["Router", "Worker A", "Worker B"]}
          frames={[
            [0, 1, "2 sockets", "1 socket", "0 sockets"],
            [0, 2, "2 sockets", "1 socket", "1 socket"],
            [0, 1, "10 requests", "9 requests", "1 request"],
            [0, 2, "per request", "5 requests", "5 requests"],
            [1, 0, "shared state", "session S", "needs S"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldScaling@1":
      return (
        <Architecture
          kind="bars"
          actors={["Offered per s", "App ceiling", "Completed per s"]}
          frames={[
            [0, 1, "300", "100", "100"],
            [1, 2, "300", "300", "150"],
            [0, 2, "300", "300", "300"],
            [1, 2, "300", "300", "150"],
            [0, 1, "150", "300", "150"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldCache@1":
      return (
        <Architecture
          kind="route"
          actors={["Gateway", "Private cache", "Owner API"]}
          frames={[
            [0, 2, "buyer A", "empty", "A receipt"],
            [0, 1, "buyer A", "path → A", "A receipt"],
            [1, 0, "buyer B", "path → A", "not reached"],
            [0, 2, "buyer B", "bypass", "B receipt"],
            [0, 1, "buyer B", "B → B", "B receipt"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldInvalidation@1":
      return (
        <Architecture
          kind="history"
          actors={["Time", "Cache", "Store"]}
          frames={[
            [0, 2, "0 s", "empty", "10"],
            [2, 1, "0 s", "10", "10"],
            [0, 2, "5 s", "10", "11"],
            [1, 0, "20 s", "10", "11"],
            [2, 1, "30 s", "11", "11"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldCdn@1":
      return (
        <Architecture
          kind="route"
          actors={["Browser", "Edge", "Origin"]}
          frames={[
            [0, 2, "first visit", "cold", "logo v1"],
            [2, 1, "sees v1", "v1 fresh", "logo v1"],
            [0, 2, "refresh", "v1 fresh", "logo v2"],
            [1, 0, "sees v1", "v1 fresh", "logo v2"],
            [0, 2, "new URL", "new key", "logo v2"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldPartitioning@1":
      return (
        <Architecture
          kind="bars"
          actors={["Shard A per s", "Shard B per s", "Shard C per s"]}
          frames={[
            [0, 1, "20", "20", "0"],
            [2, 0, "110", "20", "0"],
            [0, 2, "100", "10", "20"],
            [0, 1, "55", "55", "20"],
            [1, 2, "90", "20", "20"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldReplication@1":
      return (
        <Architecture
          kind="route"
          actors={["Reader", "Leader", "Follower"]}
          frames={[
            [0, 1, "save", "v8", "v8"],
            [1, 0, "needs v9", "v9", "v8"],
            [2, 0, "sees v8", "v9", "v8"],
            [0, 1, "needs v9", "v9", "v8"],
            [1, 2, "sees v9", "v9", "v9"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldMultiRegion@1":
      return (
        <Architecture
          kind="route"
          actors={["Traffic", "East", "West"]}
          frames={[
            [0, 1, "East", "writer 7", "copy 6"],
            [0, 2, "West", "unknown", "copy 6"],
            [2, 0, "read only", "unknown", "copy 6"],
            [0, 1, "West", "fenced", "copy 6"],
            [1, 2, "West", "fenced", "writer 7"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldQueues@1":
      return (
        <Architecture
          kind="queue"
          actors={["Deliveries", "Committed effects", "Receipt checks"]}
          frames={[
            [0, 1, "1", "0", "0"],
            [1, 2, "1", "1", "1"],
            [2, 0, "2", "1", "1"],
            [0, 1, "2", "1", "2"],
            [1, 2, "2", "2", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldStreaming@1":
      return (
        <Architecture
          kind="history"
          actors={["Record", "Next offset", "Effect count"]}
          frames={[
            [0, 1, "42", "42", "0"],
            [0, 2, "42", "42", "1"],
            [1, 0, "42 again", "42", "1"],
            [0, 2, "42 again", "42", "2"],
            [2, 1, "done", "43", "2"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldOutbox@1":
      return (
        <Architecture
          kind="history"
          actors={["Order", "Outbox", "Broker"]}
          frames={[
            [0, 1, "pending", "pending", "empty"],
            [1, 0, "saved", "E ready", "empty"],
            [1, 2, "saved", "E ready", "E received"],
            [2, 1, "saved", "E ready", "E twice"],
            [1, 2, "saved", "E sent", "2 copies"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldSagas@1":
      return (
        <Architecture
          kind="history"
          actors={["Inventory", "Payment", "Saga"]}
          frames={[
            [0, 2, "held", "none", "started"],
            [2, 1, "held", "pending", "waiting"],
            [1, 2, "held", "declined", "release due"],
            [2, 0, "held", "declined", "retry due"],
            [0, 2, "released", "declined", "closed"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldRateLimit@1":
      return (
        <Architecture
          kind="queue"
          actors={["Available tokens", "Accepted calls", "Denied calls"]}
          frames={[
            [0, 1, "3", "0", "0"],
            [0, 1, "0", "3", "0"],
            [0, 2, "0", "3", "1"],
            [0, 1, "1", "3", "1"],
            [0, 1, "0", "4", "1"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldOverload@1":
      return (
        <Architecture
          kind="bars"
          actors={["Incoming per s", "Service per s", "Excess per s"]}
          frames={[
            [0, 1, "120", "100", "20"],
            [0, 2, "120", "100", "20"],
            [2, 1, "180", "100", "80"],
            [0, 1, "80", "100", "0"],
            [1, 2, "90", "100", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldReliability@1":
      return (
        <Architecture
          kind="bars"
          actors={["Bad reads", "Budget", "Remaining"]}
          frames={[
            [0, 1, "0", "10", "10"],
            [0, 2, "4", "10", "6"],
            [1, 0, "4", "10", "6"],
            [0, 1, "9", "10", "1"],
            [0, 2, "11", "10", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldObservability@1":
      return (
        <Architecture
          kind="bars"
          actors={["Request ms", "Pool wait ms", "SQL ms"]}
          frames={[
            [0, 1, "900", "0", "0"],
            [0, 2, "900", "0", "40"],
            [0, 1, "900", "780", "40"],
            [1, 2, "140", "20", "40"],
            [0, 1, "180", "60", "40"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldDisasterRecovery@1":
      return (
        <Architecture
          kind="history"
          actors={["Clock", "Recovery point", "Service"]}
          frames={[
            [0, 1, "10:00", "10:00", "healthy"],
            [0, 2, "10:18", "10:00", "unavailable"],
            [1, 2, "10:24", "10:00", "isolated"],
            [0, 1, "10:27", "10:17", "validating"],
            [2, 0, "10:30", "10:17", "available"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldFeed@1":
      return (
        <Architecture
          kind="bars"
          actors={["Followers", "Inbox writes", "Reads to merge"]}
          frames={[
            [0, 1, "20", "20", "0"],
            [0, 1, "1000", "1000", "0"],
            [0, 2, "1000", "0", "100"],
            [1, 2, "1000", "0", "900"],
            [2, 1, "1000", "100", "800"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldStorage@1":
      return (
        <Architecture
          kind="chain"
          actors={["Uploader", "Object store", "Catalog"]}
          frames={[
            [0, 1, "scoped", "key K", "pending"],
            [1, 0, "uploaded", "K v1", "pending"],
            [1, 2, "waiting", "v1 checked", "quarantine"],
            [2, 1, "waiting", "K v2", "v1 approved"],
            [1, 2, "authorized", "v1 read", "published"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldNotifications@1":
      return (
        <Architecture
          kind="history"
          actors={["Request", "Provider", "Recipient"]}
          frames={[
            [0, 1, "queued", "none", "unknown"],
            [1, 2, "sent to API", "accepted", "unknown"],
            [2, 1, "tracked", "P7", "delivered"],
            [1, 0, "tracked", "accepted", "delivered"],
            [0, 2, "one delivery", "P7", "delivered"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.hldHldInterview@1":
      return (
        <Architecture
          kind="route"
          actors={["Resolver", "Cache", "Link store"]}
          frames={[
            [0, 2, "create X", "cold", "X → page A"],
            [2, 0, "307", "cold", "page A"],
            [0, 1, "X requested", "X → A", "online"],
            [1, 0, "307", "valid hit", "offline"],
            [0, 2, "503", "miss", "offline"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsGit@1":
      return (
        <Architecture
          kind="history"
          actors={["Left name", "Right name", "Parser"]}
          frames={[
            [0, 1, "left", "right", "valid"],
            [0, 2, "shared", "right", "valid"],
            [1, 2, "left", "shared", "valid"],
            [0, 2, "shared", "shared", "syntax error"],
            [2, 1, "primary", "shared", "valid"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsBuild@1":
      return (
        <Architecture
          kind="chain"
          actors={["Source", "Packager", "Digest"]}
          frames={[
            [0, 1, "revision A", "JDK 21", "pending"],
            [1, 2, "same classes", "time T1", "hash A"],
            [1, 2, "same classes", "time T2", "hash B"],
            [0, 1, "pinned", "fixed date", "pending"],
            [2, 1, "same classes", "fixed date", "match"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsCi@1":
      return (
        <Architecture
          kind="chain"
          actors={["Compile", "Integration", "Promotion"]}
          frames={[
            [0, 1, "pass", "queued", "blocked"],
            [1, 2, "pass", "failed", "skipped"],
            [0, 1, "new build", "pass", "waiting"],
            [1, 2, "pass", "pass", "approval due"],
            [2, 1, "pass", "pass", "eligible"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsDeployment@1":
      return (
        <Architecture
          kind="history"
          actors={["Built", "Tested", "Production"]}
          frames={[
            [0, 1, "digest A", "pending", "old"],
            [1, 2, "digest A", "A passed", "old"],
            [0, 2, "digest B", "A passed", "B running"],
            [1, 2, "digest A", "A passed", "A running"],
            [2, 1, "digest A", "A passed", "verify SLI"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsContainers@1":
      return (
        <Architecture
          kind="history"
          actors={["Image", "Writable layer", "Volume"]}
          frames={[
            [0, 1, "base v1", "empty", "empty"],
            [1, 2, "base v1", "tmp order", "saved order"],
            [0, 1, "base v1", "tmp order", "saved order"],
            [0, 2, "base v1", "empty", "saved order"],
            [2, 1, "base v1", "empty", "gone"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsImageSecurity@1":
      return (
        <Architecture
          kind="chain"
          actors={["Base", "Build", "Runtime"]}
          frames={[
            [0, 1, "base A", "pinned", "A"],
            [1, 2, "base A", "multi-stage", "A"],
            [2, 1, "base A", "inventory", "A identified"],
            [0, 1, "base B", "rebuilt", "A running"],
            [1, 2, "base B", "tested", "B running"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsNetworking@1":
      return (
        <Architecture
          kind="chain"
          actors={["Client", "Ingress", "Backend"]}
          frames={[
            [0, 1, "name found", "edge IP", "unknown"],
            [1, 0, "TLS ready", "listening", "unknown"],
            [1, 2, "waiting", "route API", "port 8080"],
            [2, 1, "502", "connect fail", "loopback"],
            [1, 2, "response", "forwarded", "reachable"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsConfig@1":
      return (
        <Architecture
          kind="history"
          actors={["Setting", "Process A", "Process B"]}
          frames={[
            [0, 1, "limit 9", "9", "absent"],
            [0, 2, "limit 5", "9", "absent"],
            [0, 2, "limit 5", "9", "5"],
            [1, 0, "order 7", "accept", "refuse"],
            [0, 1, "limit 5", "5", "5"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsIam@1":
      return (
        <Architecture
          kind="route"
          actors={["Worker", "Read bucket", "Write bucket"]}
          frames={[
            [0, 1, "report job", "private", "private"],
            [1, 0, "authenticated", "read yes", "private"],
            [0, 2, "report job", "read yes", "write yes"],
            [0, 1, "write denied", "read only", "write yes"],
            [2, 0, "job ended", "policy kept", "token ends"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsStorage@1":
      return (
        <Architecture
          kind="route"
          actors={["Application", "Block volume", "Object store"]}
          frames={[
            [0, 1, "local path", "mounted", "objects"],
            [0, 2, "export", "live data", "report v1"],
            [2, 0, "download", "live data", "report v1"],
            [0, 2, "new export", "live data", "report v2"],
            [1, 0, "two paths", "random I/O", "whole object"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsCompute@1":
      return (
        <Architecture
          kind="bars"
          actors={["Requests", "Ready slots", "Waiting requests"]}
          frames={[
            [0, 1, "0", "0", "0"],
            [0, 2, "8", "0", "8"],
            [1, 2, "8", "4", "4"],
            [1, 2, "8", "8", "0"],
            [0, 1, "8", "4", "4"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsOrchestration@1":
      return (
        <Architecture
          kind="bars"
          actors={["Desired pods", "Present pods", "Ready endpoints"]}
          frames={[
            [0, 1, "3", "3", "3"],
            [1, 2, "3", "2", "2"],
            [0, 1, "3", "3", "2"],
            [1, 2, "3", "3", "3"],
            [0, 2, "3", "3", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsProbes@1":
      return (
        <Architecture
          kind="history"
          actors={["Startup", "Readiness", "Restarts"]}
          frames={[
            [0, 1, "waiting", "not ready", "0"],
            [0, 2, "passed", "ready", "0"],
            [1, 0, "passed", "unready", "0"],
            [1, 2, "reset", "unready", "1"],
            [0, 1, "passed", "ready", "1"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsRelease@1":
      return (
        <Architecture
          kind="bars"
          actors={["Candidate errors %", "Overall errors %", "Stop at %"]}
          frames={[
            [0, 1, "1", "1", "5"],
            [0, 2, "30", "2.45", "5"],
            [1, 2, "30", "8.25", "5"],
            [0, 2, "30", "2.45", "5"],
            [1, 0, "30", "1", "5"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsIac@1":
      return (
        <Architecture
          kind="history"
          actors={["Declared", "Observed", "Reviewed plan"]}
          frames={[
            [0, 1, "3 nodes", "2 nodes", "none"],
            [1, 2, "3 nodes", "2 nodes", "add 1"],
            [0, 1, "3 nodes", "4 nodes", "stale"],
            [1, 2, "3 nodes", "4 nodes", "remove 1"],
            [2, 0, "4 nodes", "4 nodes", "no change"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsObservability@1":
      return (
        <Architecture
          kind="history"
          actors={["Minute", "Healthy pods", "Good orders"]}
          frames={[
            [0, 1, "10:00", "4 of 4", "100 of 100"],
            [0, 2, "10:01", "4 of 4", "70 of 100"],
            [2, 1, "10:02", "4 of 4", "v2 20 of 50"],
            [1, 0, "10:03", "4 of 4", "trace K"],
            [0, 2, "10:04", "4 of 4", "99 of 100"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsIncident@1":
      return (
        <Architecture
          kind="bars"
          actors={["Incoming per s", "Successful per s", "Queued work"]}
          frames={[
            [0, 1, "100", "60", "40"],
            [1, 2, "100", "60", "80"],
            [0, 1, "20", "60", "40"],
            [2, 0, "20", "60", "0"],
            [0, 1, "100", "100", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsBackup@1":
      return (
        <Architecture
          kind="history"
          actors={["Source", "Backup", "Restore drill"]}
          frames={[
            [0, 1, "3 owners", "3 owners", "empty"],
            [1, 2, "3 owners", "hash matches", "empty"],
            [0, 2, "untouched", "immutable", "3 owners"],
            [2, 1, "untouched", "hash matches", "bad owner ID"],
            [1, 2, "untouched", "correct copy", "repeat +0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsCost@1":
      return (
        <Architecture
          kind="bars"
          actors={["Compute credits", "Egress credits", "Total credits"]}
          frames={[
            [0, 1, "80", "20", "100"],
            [0, 2, "40", "20", "60"],
            [1, 2, "40", "100", "140"],
            [1, 0, "40", "40", "80"],
            [0, 2, "50", "40", "90"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.devopsDevopsInterview@1":
      return (
        <Architecture
          kind="route"
          actors={["Release lead", "Stable", "Candidate"]}
          frames={[
            [0, 1, "plan", "v1", "v2 staged"],
            [0, 2, "5% to v2", "healthy", "errors"],
            [2, 0, "hold", "healthy", "paused"],
            [0, 1, "route to v1", "compatible", "drain"],
            [0, 2, "forward fix", "blocked", "repaired v2"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendForms@1":
      return (
        <Architecture
          kind="chain"
          actors={["Keyboard", "Form", "Server"]}
          frames={[
            [0, 1, "Tab", "label read", "idle"],
            [1, 2, "Enter", "submit", "waiting"],
            [1, 0, "stays", "invalid", "idle"],
            [1, 2, "sent", "valid", "checks stock"],
            [2, 1, "remains", "error shown", "409"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendResponsive@1":
      return (
        <Architecture
          kind="bars"
          actors={["Container px", "Content px", "Overflow px"]}
          frames={[
            [0, 1, "640", "640", "0"],
            [1, 2, "320", "480", "160"],
            [2, 1, "320", "320", "0"],
            [0, 2, "320", "320", "0"],
            [1, 0, "250", "250", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendFocus@1":
      return (
        <Architecture
          kind="history"
          actors={["Trigger", "Dialog", "Keyboard"]}
          frames={[
            [0, 1, "Edit button", "opens", "on trigger"],
            [1, 2, "saved trigger", "named", "quantity"],
            [2, 1, "saved trigger", "saving", "quantity"],
            [1, 2, "still present", "closed", "returning"],
            [2, 0, "Edit button", "closed", "on trigger"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendClosures@1":
      return (
        <Architecture
          kind="history"
          actors={["Handler", "Binding", "Result"]}
          frames={[
            [0, 1, "scheduled", "A", "pending"],
            [1, 2, "scheduled", "A", "read selected"],
            [0, 1, "scheduled", "B", "pending"],
            [1, 2, "stable ID", "A", "reads id"],
            [2, 0, "targets A", "B", "A saved"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendEventLoop@1":
      return (
        <Architecture
          kind="queue"
          actors={["Task steps", "Microtasks", "Timer tasks"]}
          frames={[
            [0, 1, "1", "0", "0"],
            [1, 2, "1", "0", "1"],
            [0, 1, "1", "1", "1"],
            [1, 0, "0", "0", "1"],
            [2, 0, "0", "0", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendPromises@1":
      return (
        <Architecture
          kind="chain"
          actors={["Caller", "Promise A", "Promise B"]}
          frames={[
            [0, 1, "all waiting", "pending", "pending"],
            [1, 0, "all rejected", "failed", "pending"],
            [2, 0, "handled", "failed", "complete"],
            [0, 2, "abort sent", "failed", "signal seen"],
            [2, 1, "check receipt", "failed", "unknown write"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendNarrowing@1":
      return (
        <Architecture
          kind="chain"
          actors={["Payload", "Runtime check", "Typed code"]}
          frames={[
            [0, 1, "unknown", "pending", "blocked"],
            [1, 2, "text qty", "skipped", "assumed num"],
            [0, 1, "text qty", "rejected", "blocked"],
            [1, 2, "number qty", "passed", "number"],
            [2, 0, "same response", "verified", "predictable"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendUnions@1":
      return (
        <Architecture
          kind="history"
          actors={["Result kind", "Field present", "UI branch"]}
          frames={[
            [0, 1, "loading", "no receipt", "spinner"],
            [1, 2, "done", "receipt", "confirmation"],
            [0, 1, "failed", "error", "retry"],
            [1, 2, "conflict", "server copy", "compare"],
            [2, 0, "handled", "all cases", "checked"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendRendering@1":
      return (
        <Architecture
          kind="chain"
          actors={["DOM", "Geometry", "Pixels"]}
          frames={[
            [0, 1, "dirty", "old", "present"],
            [1, 2, "dirty", "needed", "present"],
            [0, 1, "dirty", "invalid", "present"],
            [1, 2, "updated", "one batch", "pending"],
            [2, 0, "updated", "ready", "painted"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendHttpCache@1":
      return (
        <Architecture
          kind="history"
          actors={["Browser cache", "Origin", "Body"]}
          frames={[
            [0, 1, "v1 stored", "v1", "received v1"],
            [1, 2, "v1 fresh", "not reached", "v1"],
            [0, 1, "v1 stale", "checks tag", "v1 pending"],
            [1, 2, "v1 validated", "304", "v1 reused"],
            [2, 1, "v2 stored", "200", "v2"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendStorage@1":
      return (
        <Architecture
          kind="history"
          actors={["Origin", "Tab", "Storage"]}
          frames={[
            [0, 1, "same site", "A edits", "saved"],
            [1, 2, "same site", "A reloads", "restored"],
            [2, 1, "same site", "B new", "empty session"],
            [1, 2, "same site", "B new", "local draft"],
            [2, 0, "account scope", "edited", "verify server"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendState@1":
      return (
        <Architecture
          kind="queue"
          actors={["Queued updates", "Snapshot", "Next count"]}
          frames={[
            [0, 1, "0", "0", "0"],
            [0, 2, "2", "0", "1"],
            [2, 0, "0", "0", "1"],
            [0, 2, "2", "0", "2"],
            [2, 0, "0", "2", "2"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendEffects@1":
      return (
        <Architecture
          kind="chain"
          actors={["Render", "Effect", "Subscription"]}
          frames={[
            [0, 1, "room A", "setup A", "active A"],
            [1, 2, "room A", "listening", "active A"],
            [0, 1, "room B", "cleanup A", "closing A"],
            [1, 2, "room B", "setup B", "active B"],
            [2, 1, "gone", "cleanup B", "none"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendKeys@1":
      return (
        <Architecture
          kind="history"
          actors={["Row order", "Mounted edit", "Draft owner"]}
          frames={[
            [0, 1, "A then B", "draft at 0", "A"],
            [1, 2, "C then A", "index 0 moved", "pending"],
            [2, 1, "C then A", "key 0 reused", "C shows A"],
            [0, 2, "C then A", "key A follows", "A keeps text"],
            [1, 0, "record D", "new key", "new draft"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendArchitecture@1":
      return (
        <Architecture
          kind="route"
          actors={["Filter control", "Table", "URL state"]}
          frames={[
            [0, 1, "draft open", "show all", "all"],
            [1, 2, "open", "show open", "open"],
            [2, 0, "draft open", "observes URL", "all"],
            [0, 1, "all applied", "show all", "all"],
            [1, 2, "copied link", "show all", "all"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendRaces@1":
      return (
        <Architecture
          kind="chain"
          actors={["Search UI", "Request A", "Request B"]}
          frames={[
            [0, 1, "query A", "pending", "idle"],
            [0, 2, "query B", "pending", "pending"],
            [2, 0, "B results", "pending", "resolved"],
            [1, 0, "still B", "obsolete", "resolved"],
            [2, 1, "query B", "abort if able", "current"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendNextRendering@1":
      return (
        <Architecture
          kind="chain"
          actors={["Server", "HTML", "Client module"]}
          frames={[
            [0, 1, "server data", "pending", "not loaded"],
            [1, 2, "rendered", "visible", "loading"],
            [2, 1, "rendered", "visible", "listening"],
            [1, 0, "cookies read", "fresh HTML", "loading"],
            [2, 0, "default", "matching", "effect reads"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendNextCache@1":
      return (
        <Architecture
          kind="history"
          actors={["Origin", "Server data cache", "Rendered route"]}
          frames={[
            [0, 1, "price 10", "price 10", "shows 10"],
            [0, 2, "price 12", "price 10", "shows 10"],
            [1, 2, "price 12", "hit 10", "shows 10"],
            [0, 1, "price 12", "skip cache", "shows 12"],
            [2, 1, "price 12", "refilled", "check client"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendNextRouting@1":
      return (
        <Architecture
          kind="route"
          actors={["Root layout", "Products segment", "Orders segment"]}
          frames={[
            [0, 1, "mounted", "active", "unloaded"],
            [0, 2, "same layout", "exiting", "pending"],
            [2, 1, "same layout", "gone", "loading state"],
            [0, 2, "same layout", "gone", "active"],
            [1, 0, "new layout", "gone", "active"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendPerformance@1":
      return (
        <Architecture
          kind="bars"
          actors={["Task ms", "Frame budget ms", "Wait ms"]}
          frames={[
            [0, 1, "0", "16.7", "0"],
            [1, 2, "90", "16.7", "75"],
            [2, 1, "20", "16.7", "0"],
            [0, 1, "10", "16.7", "0"],
            [2, 0, "10", "16.7", "0"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendSecurity@1":
      return (
        <Architecture
          kind="chain"
          actors={["Response data", "UI sink", "Authorization"]}
          frames={[
            [0, 1, "label text", "pending", "server owns"],
            [1, 2, "same string", "literal", "unchanged"],
            [2, 1, "same string", "element", "unchanged"],
            [1, 2, "request", "button hidden", "check owner"],
            [2, 0, "foreign", "error shown", "denied"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendTesting@1":
      return (
        <Architecture
          kind="history"
          actors={["Layer", "Observation", "Remaining gap"]}
          frames={[
            [0, 1, "decoder", "valid", "DOM absent"],
            [1, 2, "browser", "edit visible", "save pending"],
            [2, 1, "browser", "pending", "assertion"],
            [1, 2, "browser", "retry", "draft kept"],
            [2, 0, "browser", "confirmed", "verified"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendApiRecovery@1":
      return (
        <Architecture
          kind="history"
          actors={["Draft", "Operation", "Authority"]}
          frames={[
            [0, 1, "quantity 2", "idle", "revision 4"],
            [1, 2, "quantity 2", "K at r4", "pending"],
            [2, 1, "draft kept", "K unconfirmed", "maybe applied"],
            [1, 2, "draft kept", "same K", "receipt check"],
            [2, 0, "later draft", "confirmed", "revision 5"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.frontendDebugging@1":
      return (
        <Architecture
          kind="chain"
          actors={["Browser view", "Network", "Service"]}
          frames={[
            [0, 1, "shows two", "two calls", "unknown"],
            [1, 2, "stale view", "A and B", "request IDs"],
            [2, 1, "shows two", "K1 late", "stores three"],
            [1, 0, "shows two", "K2 failed", "stores two"],
            [0, 2, "shows three", "old ignored", "three"],
          ]}
          i={i}
          u={u}
        />
      );
    case "flow.members@1":
      return (
        <>
          {tag(86, 43, "Asha")}
          {tag(449, 43, "Team 4")}
          {path("M136 43 H399")}
          {i > 0 && tag(268, 43, "member", lilac, 122)}
          {i >= 1 && tag(128, 129, "7 · 4 · May", mint, 168)}
          {i >= 2 &&
            tag(
              128 + 262 * u,
              184,
              i === 2 ? "7 · 4" : "7 · 4 · July",
              i === 2 ? sun : mint,
              168,
            )}
          {i >= 2 &&
            label(
              345,
              114,
              ["", "", "pair repeats", "distinct start", "check end date"][i],
              sun,
            )}
        </>
      );
    case "flow.guard@1": {
      const v = ["?", "NULL", "0", "NULL", "7"][i];
      return (
        <>
          {label(270, 35, i === 4 ? "ID already taken" : "Candidate price")}
          {path("M70 115 H470")}
          {tag(
            271,
            115,
            i === 4 ? "unique" : i === 3 ? "NOT NULL" : "> 0",
            lilac,
            144,
          )}
          {tag(56 + u * (i === 1 ? 422 : 84), 115, v, sun, 90)}
          {done &&
            label(
              270,
              195,
              [
                "What can fail?",
                "UNKNOWN passes CHECK",
                "FALSE blocks zero",
                "Missing price blocked",
                "Duplicate ID blocked",
              ][i],
            )}
        </>
      );
    }
    case "flow.outer@1":
      return (
        <>
          {["A", "B", "C"].map((x, j) => (
            <g key={x}>
              {dot(57, 51 + j * 72, x, lilac)}
              {path("M82 " + (51 + j * 72) + " h84")}
              {
                <g opacity={i === 2 && j ? 1 - u : 1}>
                  {tag(
                    240 + u * 38,
                    51 + j * 72,
                    !j
                      ? "A1   A2"
                      : j === 1 && i < 3
                        ? "B1 off"
                        : i
                          ? "NULL"
                          : "—",
                    j ? sun : mint,
                    158,
                  )}
                  {i === 4 && label(442, 51 + j * 72, j ? "0" : "2")}
                </g>
              }
            </g>
          ))}
        </>
      );
    case "flow.anti@1":
      return (
        <>
          {[1, 2, 3].map((x, j) => (
            <g key={x}>
              {dot(52, 47 + j * 73, x, lilac)}
              {tag(161, 47 + j * 73, j ? "≠ 1" : "= 1")}
              {i < 3 && tag(284, 47 + j * 73, "? NULL", sun)}
              {i > 0 && (
                <g opacity={u}>
                  {tag(
                    445,
                    47 + j * 73,
                    !j ? "out" : i < 3 ? "unknown" : "keep",
                    j && i >= 3 ? mint : sun,
                    132,
                  )}
                </g>
              )}
            </g>
          ))}
        </>
      );
    case "flow.reporting@1":
      return (
        <>
          {[1, 2].map((x) => (
            <g key={x}>{dot(x * 68, 63, x)}</g>
          ))}
          {i >= 3 && dot(204, 22 + 41 * u, 3, sun)}
          {path("M140 93 V166 H290")}
          {tag(
            406,
            62,
            "Live   " + (i > 3 || (i === 3 && done) ? 3 : 2),
            mint,
            180,
          )}
          {i >= 2 &&
            tag(406, 166, "Saved   " + (i === 4 && done ? 3 : 2), lilac, 180)}
          {i === 4 && dot(140 + 145 * u, 166, 3, sun)}
          {label(
            275,
            220,
            ["Orders", "Statement", "Capture", "Commit", "Refresh"][i],
          )}
        </>
      );
    case "flow.frames@1":
      return (
        <>
          {[2, 5, 4].map((x, j) => (
            <g key={j}>
              {label(104 + 162 * j, 33, "m" + (j === 2 ? 10 : 9))}
              {dot(104 + 162 * j, 97, x, lilac)}
              {i > 0 &&
                label(
                  104 + 162 * j,
                  182,
                  (i === 4
                    ? [1, 1, 3]
                    : i === 1
                      ? [7, 7, 11]
                      : i === 2
                        ? ["?", "?", 11]
                        : [2, 7, 11])[j],
                  mint,
                )}
            </g>
          ))}
          {path("M63 137 H" + (i === 1 ? 310 : 144 + 324 * u), sun)}
          {label(
            267,
            220,
            [
              "units",
              "peer totals",
              "order unresolved",
              "row totals",
              "shared rank",
            ][i],
          )}
        </>
      );
    case "flow.facts@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(98, 62 + 100 * j, "staff " + (j + 1), lilac, 122)}
              {path("M160 " + (62 + j * 100) + " H255 L345 112")}
              {i < 2 &&
                tag(399, 62 + 100 * j, j ? "Blue" : "Teal", j ? sun : mint)}
              {i === 3 && dot(302 - 105 * u, 112 + (j ? 1 : -1) * 50 * u, "T")}
            </g>
          ))}
          {i >= 2 &&
            tag(420, 112, i === 2 ? "4 · Blue" : "4 · Teal", mint, 152)}
          {i === 4 && label(280, 212, "Issued invoice still says Blue", sun)}
        </>
      );
    case "flow.atomic@1":
      return (
        <>
          {tag(134, 50, "Checkout", lilac, 176)}
          {tag(405, 50, "Durable", mint, 177)}
          {path("M270 24 V216")}
          {
            <g opacity={i === 3 ? 1 - u : 1}>
              {tag(134 + (i === 2 || i === 4 ? 271 * u : 0), 116, "Order 71")}
            </g>
          }
          {i > 0 &&
            tag(
              i === 4 ? 405 : 134,
              181,
              i === 4 ? "Outbox" : "Stock 0",
              sun,
              126,
            )}
          {i === 3 && done && label(404, 120, "No order")}
        </>
      );
    case "flow.claim@1":
      return (
        <>
          {tag(275, 54, "Seat 7", lilac)}
          {tag(90, 134, "A")}
          {tag(452, 134, "B", sun)}
          {path("M140 134 L219 76 M326 76 L401 134")}
          {i >= 1 && (
            <g opacity={i === 4 ? 1 - u : 1}>
              {dot(i === 1 ? 205 + 70 * u : 275, 98, "A")}
            </g>
          )}
          {i >= 2 &&
            dot(
              379 - (i === 4 ? 104 : 31) * u,
              137 - (i === 4 ? 39 * u : 0),
              "B",
              sun,
            )}
          {label(
            272,
            206,
            [
              "Both saw free",
              "Pending A",
              "Waiting",
              "Recheck fails",
              "Rollback frees seat",
            ][i],
          )}
        </>
      );

    case "flow.snapshotRead@1":
      return (
        <>
          {path("M80 61 H465")}
          {[7, 9, 12].slice(0, Math.min(i + 1, 3)).map((x, j) => (
            <g key={x}>{dot(80 + 192 * j, 61, x)}</g>
          ))}
          {i >= 1 && tag(271, 142, "RR · 9", lilac)}
          {i >= 3 &&
            tag(271 + 190 * u, 203, done ? "RC · 12" : "RC · 9", sun, 118)}
          {i === 4 && label(133, 201, "write may fail", sun)}
        </>
      );
    case "flow.cycle@1":
      return (
        <>
          {tag(102, 106, "A · 1", mint)}
          {tag(438, 106, i === 4 ? "B" : "B · 2", lilac)}
          {i > 0 && i < 4 && (
            <g opacity={i === 3 ? 1 - u : u}>
              {path("M151 92 Q272 8 389 92 l-21 -4 M389 92 l-10 -17", sun)}
            </g>
          )}
          {i >= 2 && (
            <g opacity={i === 3 ? 1 - u : u}>
              {path("M389 124 Q272 204 151 124 l23 4 M151 124 l11 19", sun)}
            </g>
          )}
          {label(
            272,
            216,
            [
              "Separate owners",
              "A waits",
              "Circular wait",
              "Abort one and retry",
              "B queues on 1",
            ][i],
          )}
        </>
      );
    case "flow.versions@1":
      return (
        <>
          {tag(132, 51, "40 · old", mint, 140)}
          {i >= 1 &&
            tag(408, 51, i === 1 ? "55 · private" : "55 · live", sun, 156)}
          {i < 4 && path("M132 74 V148", mint)}
          {i < 4 && tag(132, 168, "Report", mint, 128)}
          {i >= 2 && tag(408, 168, "New read", sun, 142)}
          {i === 3 && dot(307 - 133 * u, 109, "V", lilac)}
          {label(
            274,
            218,
            [
              "Pinned snapshot",
              "Own write",
              "Two views",
              "Vacuum must retain 40",
              "One obstacle removed",
            ][i],
          )}
        </>
      );
    case "flow.redo@1":
      return (
        <>
          {["Disk page", "Buffer", "Durable log"].map((v, j) => (
            <g key={v}>
              {label(103, 44 + 76 * j, v)}
              {path("M192 " + (44 + 76 * j) + " h290")}
              {tag(
                264,
                44 + 76 * j,
                j === 2
                  ? i >= 2 && i !== 4
                    ? "43 C"
                    : i === 1
                      ? "40"
                      : "42"
                  : j === 1
                    ? "90"
                    : i === 3 && done
                      ? "90"
                      : "70",
                j === 2 ? sun : mint,
              )}
            </g>
          ))}
          {i === 3 && dot(405, 196 - 152 * u, "42", sun)}
          {i === 4 && label(421, 44, "no commit", sun)}
        </>
      );
    case "flow.scan@1":
      return (
        <>
          {[1, 2, 3].map((p, j) => (
            <g key={p}>
              {label(103 + j * 168, 39, "Page " + p)}
              {[1, 2].map((k) => (
                <g key={k}>
                  {dot(
                    70 + j * 168 + 66 * (k - 1),
                    101,
                    j * 2 + k,
                    j * 2 + k === 3 || (i >= 3 && done && j * 2 + k === 6)
                      ? sun
                      : mint,
                  )}
                </g>
              ))}
            </g>
          ))}
          {path(
            "M41 145 H" + (44 + (i === 1 ? 142 : i === 2 ? 299 : 450) * u),
            sun,
          )}
          {label(
            272,
            203,
            i === 4 ? "Buffer hit ≠ disk read" : "Gold marks failed jobs",
          )}
        </>
      );
    case "flow.seek@1":
      return (
        <>
          {tag(273, 32, "< 30 ?", lilac)}
          {path("M249 54 L124 104 M294 54 L416 104")}
          {tag(124, 123, "8   17", lilac, 146)}
          {tag(416, 123, "31   42   57", mint, 155)}
          {i >= 1 && dot(304 + 111 * u, 57 + 30 * u, "42")}
          {i >= 3 && (
            <>
              {path("M416 145 V203 H281", sun)}
              {dot(416 - 113 * u, 202, "?", sun)}
              {tag(191, 203, i === 3 ? "Heap check" : "Address", sun, 152)}
            </>
          )}
        </>
      );
    case "flow.interval@1":
      return (
        <>
          {[
            [1, 3, 5],
            [7, 9, 10],
            [12, 15],
          ].map((arr, j) => (
            <g key={j}>
              {label(100 + j * 175, 49, "Leaf " + ["A", "B", "C"][j])}
              {arr.map((n, k) => (
                <g key={n}>
                  {dot(
                    46 + 175 * j + 53 * k,
                    112,
                    n,
                    n >= 4 && n < (i === 4 ? 13 : 10) ? mint : sun,
                  )}
                </g>
              ))}
            </g>
          ))}
          {path(
            "M151 157 H" +
              (154 + u * (i === 1 ? 4 : i === 2 ? 122 : i === 4 ? 249 : 176)),
            lilac,
          )}
          {label(268, 209, i === 4 ? "4 ≤ tick < 13" : "4 ≤ tick < 10")}
        </>
      );
    case "flow.prefix@1":
      return (
        <>
          {[1, 2, 3].map((s, j) => (
            <g key={s}>
              {label(80, 49 + j * 70, "Shop " + s)}
              {[1, 2, 3, 4].map((k) => (
                <g key={k}>
                  {dot(
                    93 + k * 89,
                    49 + j * 70,
                    k,
                    (
                      i === 4
                        ? k === 4
                        : i === 0 ||
                          (s === 2 && (i === 1 || k >= 3)) ||
                          (i === 3 && s === 3 && k >= 3)
                    )
                      ? mint
                      : lilac,
                  )}
                </g>
              ))}
            </g>
          ))}
          {path("M146 218 H" + (147 + 334 * u), sun)}
        </>
      );
    case "flow.loops@1":
      return (
        <>
          {tag(118, 49, "100 customers", lilac, 182)}
          {path("M210 49 H324")}
          {tag(413, 49, i < 2 ? "estimate 1" : "actual 3", mint, 144)}
          {Array.from({ length: 10 }, (_, j) => (
            <g key={j} opacity={j < 10 * u ? 1 : 0.15}>
              {tag(46 + 50 * j, 129, "30", mint, 45)}
            </g>
          ))}
          {label(
            272,
            200,
            i === 3
              ? Math.ceil(u * 10) * 30 + " rows"
              : "10 executions per block",
          )}
        </>
      );
    case "flow.workload@1":
      return (
        <>
          {label(
            268,
            32,
            i === 3 ? "One insert updates both indexes" : "Proportion returned",
          )}
          {i === 3 ? (
            <>
              {tag(96, 119, "Job")}
              {[0, 1].map((k) => (
                <g key={k}>
                  {path("M148 119 L360 " + (80 + k * 80))}
                  {dot(166 + 165 * u, 119 + (k ? 40 : -40) * u, "+", sun)}
                  {tag(426, 80 + k * 80, "Index " + (k + 1))}
                </g>
              ))}
            </>
          ) : (
            <>
              {path("M52 105 H489")}
              {path("M52 105 H" + (53 + u * (i === 1 ? 3 : 435)), mint)}
              {label(272, 170, i === 1 ? "12 failures" : "999,988 successful")}
            </>
          )}
        </>
      );
    case "flow.paging@1":
      return (
        <>
          {[1, 2, 3, 4, 5].map((k, j) => (
            <g key={k} opacity={k === 2 ? (i === 0 ? 0 : u) : 1}>
              {dot(
                60 + j * 106,
                99,
                k,
                (i === 2 && k === 3) || (i === 4 && k === 4) ? sun : mint,
              )}
              {label(60 + j * 106, 48, [10, 15, 20, 20, 30][j])}
            </g>
          ))}
          {path("M" + (i === 2 ? 219 : i === 4 ? 431 : 325) + " 75 v66", sun)}
          {i === 3 && dot(272 + 106 * u, 153, "→", lilac)}
          {label(
            270,
            208,
            [
              "Last pair (20,3)",
              "Late insert",
              "ID 3 repeats",
              "ID 4 survives",
              "ID 4 skipped",
            ][i],
          )}
        </>
      );
    case "flow.restore@1":
      return (
        <>
          {path("M60 112 H485")}
          {["Base", "A", "B", "Safe", "Delete"].map((k, j) => (
            <g key={k}>
              {tag(
                60 + 106 * j,
                112,
                i === 2 && j === 2 ? "Gap" : k,
                j === 4 || (i === 2 && j === 2) ? sun : mint,
                92,
              )}
            </g>
          ))}
          {label(
            271,
            40,
            i === 0 ? "Standby deleted too" : "Recovery timeline",
          )}
          {i === 3 && dot(60 + 318 * u, 168, "↻")}
          {i === 4 && label(270, 192, "Reconcile later bookings", sun)}
        </>
      );
    case "flow.standby@1":
      return (
        <>
          {["Commit", "Receive", "Replay"].map((k, j) => (
            <g key={k}>
              {label(82, 44 + 66 * j, k)}
              {path("M159 " + (44 + j * 66) + " H470")}
              {dot(
                160 +
                  300 *
                    (j === 0 || (j === 1 && i >= 1) || i === 4
                      ? 1
                      : j === 2 && i === 3
                        ? 0.75 + u / 4
                        : 0.75),
                44 + j * 66,
                j === 0 || (j === 1 && i >= 1) || i === 4 || (i === 3 && done)
                  ? 80
                  : 60,
                j === 2 ? sun : mint,
              )}
            </g>
          ))}
          {label(
            266,
            221,
            "Standby · " + (i === 4 || (i === 3 && done) ? "paid" : "pending"),
          )}
        </>
      );
    case "flow.receipt@1":
      return (
        <>
          {tag(99, 52, "Client", lilac)}
          {tag(430, 52, "Seat 7", mint)}
          {path("M153 52 H375")}
          {i > 0 && tag(429, 148, "Receipt K", mint, 156)}
          {i === 2 && dot(352 - 90 * u, 52, "×", sun)}
          {i === 3 && dot(149 + 168 * u, 148, "K", lilac)}
          {label(
            270,
            213,
            i === 4 ? "Expired · history remains" : "Valid until 10:05",
            i === 4 ? sun : mint,
          )}
        </>
      );
    case "flow.generated@1":
      return (
        <>
          {tag(105, 46, "Object", lilac, 135)}
          {tag(428, 46, "Database", mint, 158)}
          {path("M178 46 H347")}
          {i >= 1 && dot(i === 3 ? 323 - 120 * u : 212, 92, "ID", sun)}
          {i === 2 && label(408, 118, "Sequence")}
          {i === 3 && tag(425, 118, "INSERT", sun, 139)}
          {label(
            271,
            191,
            [
              "No key yet",
              "Application sets 70",
              "Key before insert",
              "Insert returns key",
              "One row · two objects",
            ][i],
          )}
        </>
      );
    case "flow.detached@1":
      return (
        <>
          {tag(
            114,
            65,
            i < 2 ? "p · draft" : i === 4 ? "p · void" : "p · paid",
            lilac,
            157,
          )}
          {path("M256 15 V205")}
          {label(392, 37, i >= 2 ? "New context" : "Context")}
          {i === 1 && tag(395, 113, "p · draft")}
          {i >= 3 &&
            tag(397, 113, i === 4 ? "m · sent" : "m · paid", mint, 149)}
          {i === 3 && dot(141 + 155 * u, 120, "→", sun)}
          {label(
            271,
            217,
            [
              "New",
              "Managed p",
              "Detached p",
              "Copy into m",
              "Only m is tracked",
            ][i],
          )}
        </>
      );
    case "flow.reversal@1":
      return (
        <>
          {["Field", "Writer SQL", "Fresh reader"].map((k, j) => (
            <g key={k}>
              {label(124, 46 + j * 75, k)}
              {tag(
                383,
                46 + j * 75,
                (j === 0 && i > 0) ||
                  (j === 1 && (i === 2 || (i === 3 && !done)))
                  ? "paid"
                  : j === 1 && i >= 3
                    ? "closed"
                    : "draft",
                j === 2 ? sun : mint,
                150,
              )}
            </g>
          ))}
          {i === 3 && dot(271, 78 + 43 * u, "×", sun)}
        </>
      );
    case "flow.owning@1":
      return (
        <>
          {tag(105, 44, "Box A", lilac)}
          {tag(436, 44, "Box B", mint)}
          {tag(270, 186, "Parcel", sun)}
          {path(
            "M270 164 L" +
              (105 + (i === 4 ? 331 : i === 3 ? 331 * u : 0)) +
              " 68",
            sun,
          )}
          {dot(i === 2 ? 105 + 331 * u : i === 4 ? 436 : 105, 105, "P")}
          {label(269, 222, "Dot · list     Line · FK")}
        </>
      );
    case "flow.orphan@1":
      return (
        <>
          {tag(111, 46, "Order 1")}
          {tag(430, 46, "Order 2")}
          {path("M430 70 V151")}
          {i < 3 && path("M111 68 L407 154", lilac)}
          {i === 3 && <g opacity={1 - u}>{path("M111 68 L407 154", lilac)}</g>}
          {i < 2 && (
            <>
              {path("M111 68 V154")}
              {tag(111, 178, "Line", sun)}
            </>
          )}
          {tag(430, 178, "Urgent", mint)}
          {label(
            267,
            222,
            [
              "Private and shared",
              "Persist propagates",
              "Orphan deleted",
              "Link removed",
              "Check delete policy",
            ][i],
          )}
        </>
      );
    case "flow.lazy@1":
      return (
        <>
          {tag(110, 50, "Purchase", mint, 150)}
          {tag(419, 50, "Lines", lilac)}
          {path("M191 50 H364")}
          {path("M267 95 V214", i >= 2 ? sun : mint)}
          {label(126, 131, i >= 2 ? "Closed" : "Session")}
          {label(404, 131, "Serializer")}
          {i === 3 && dot(433 - 135 * u, 185, "×", sun)}
          {i === 4 && (
            <>
              {dot(381, 185, "1")}
              {dot(441, 185, "2")}
            </>
          )}
        </>
      );
    case "flow.fanout@1":
      return (
        <>
          {[2, 1, 3].map((n, j) => (
            <g key={j}>
              {tag(101, 44 + j * 73, "P" + (j + 1))}
              {(i >= 2 || (i === 1 && !j)) &&
                Array.from({ length: n }, (_, k) => (
                  <g key={k}>
                    {dot(
                      250 + k * 82 - (i === 3 ? 52 * u : 0),
                      44 + j * 73,
                      k + 1,
                      lilac,
                    )}
                  </g>
                ))}
            </g>
          ))}
          {label(
            273,
            224,
            [
              "One query",
              "Two queries",
              "Four queries",
              "One join · six rows",
              "100 lists → 101 queries",
            ][i],
          )}
        </>
      );
    case "flow.parentPage@1":
      return (
        <>
          {["A", "B", "C", "D", "E", "F"].map((k, j) => (
            <g
              key={k}
              opacity={(i === 1 && j > 1) || (i >= 2 && j > 2) ? 0.25 : 1}
            >
              {label(65 + 82 * j, 60, j < 2 ? "P1" : j < 3 ? "P2" : "P3")}
              {i !== 2 &&
                dot(65 + j * 82, 121, k, j < 2 ? mint : j === 2 ? sun : lilac)}
            </g>
          ))}
          {path(
            "M31 163 H" + (i === 1 ? 182 : i === 3 ? 183 + 82 * u : 265),
            sun,
          )}
          {label(
            272,
            209,
            [
              "Six lines",
              "Two rows · one parent",
              "Choose P1 and P2",
              "Three rows · two parents",
              "Restore ID order",
            ][i],
          )}
        </>
      );
    case "flow.tuples@1":
      return (
        <>
          {tag(118, 54, "Purchase", mint, 150)}
          {tag(422, 54, "Database", sun, 150)}
          {path("M196 54 H346")}
          {i >= 2 &&
            tag(
              126,
              158,
              i === 3 && done ? "ID · 99" : i === 4 ? "p · 2" : "ID · 2",
              lilac,
              153,
            )}
          {i === 3 && dot(286 - 49 * u, 158, "99", lilac)}
          {label(
            287,
            219,
            [
              "Entity and table",
              "Managed edit",
              "Scalar result",
              "No stored change",
              "Entity remains managed",
            ][i],
          )}
        </>
      );
    case "flow.stale@1":
      return (
        <>
          {tag(97, 47, "A · 0", lilac)}
          {tag(451, 47, i >= 3 ? "B · 1" : "B · 0", sun)}
          {tag(270, 139, i === 0 ? "DB · 0" : "DB · 1", mint, 140)}
          {path("M96 70 L195 138 M452 70 L345 138")}
          {i === 2 && dot(377, 104, "×", sun)}
          {i === 3 && dot(351 + 88 * u, 133 - 50 * u, "1")}
          {label(
            266,
            210,
            [
              "Same row",
              "A commits",
              "B conflicts",
              "Reload and compare",
              "Lock before edit",
            ][i],
          )}
        </>
      );
    case "flow.chunks@1":
      return (
        <>
          {[1, 2, 3, 4, 5].map((k, j) => (
            <g key={k} opacity={i === 3 ? 1 - u : 1}>
              {dot(
                75 + j * 98,
                53 + ((i === 1 && j < 2) || i === 2 ? 95 : 0),
                k,
                j === 4 ? sun : mint,
              )}
            </g>
          ))}
          {path("M44 104 H493", lilac)}
          {label(
            270,
            208,
            [
              "Managed",
              "Flush first two",
              "Include the tail",
              "Clear loses pending work",
              "JDBC ≠ commit",
            ][i],
          )}
        </>
      );
    case "flow.layers@1":
      return (
        <>
          {["Session", "Shared L2", "Database"].map((k, j) => (
            <g key={k} opacity={j === 1 && i < 4 ? 0.35 : 1}>
              {tag(98 + 175 * j, 60, k, j === 2 ? sun : mint, 145)}
              {label(
                98 + 175 * j,
                116,
                (j === 2 && i >= 2) || (j === 0 && i === 3 && done)
                  ? "paid"
                  : j === 1
                    ? "optional"
                    : "draft",
              )}
            </g>
          ))}
          {i === 3 && dot(446 - 346 * u, 164, "P", sun)}
          {label(
            268,
            217,
            [
              "Cold read",
              "Same instance",
              "SQL can reuse p",
              "Clear and reload",
              "State across sessions",
            ][i],
          )}
        </>
      );
    case "flow.defense@1":
      return (
        <>
          {label(92, 42, "GET")}
          {label(92, 158, "PATCH")}
          {path("M149 42 H485 M149 158 H485")}
          {Array.from({ length: i >= 2 ? 1 : 4 }, (_, j) => (
            <g key={j}>{dot(188 + 85 * j, 42, "Q")}</g>
          ))}
          {tag(244, 158, "A · v1", mint)}
          {i >= 3 && dot(466 - 130 * u, 158, "0", sun)}
          {label(280, 218, i >= 3 ? "Reject stale B" : "Check write history")}
          {label(329, 95, i >= 2 ? "Three count rows" : "Inspect statements")}
        </>
      );
    case "flow.forked@1":
      return (
        <>
          {tag(110, 45, "P · 7")}
          {i > 0 && tag(425, 45, i >= 2 ? "C · 9" : "C · 7", lilac)}
          {path("M110 69 L235 124 M425 69 L309 124")}
          {tag(272, 125, "Open file", sun, 129)}
          {["A", "B", "C"].map((k, j) => (
            <g key={k}>{label(175 + 95 * j, 205, k)}</g>
          ))}
          {dot(175 + (i === 3 ? 190 * u : i > 3 ? 190 : 0), 165, "↓")}
        </>
      );
    case "flow.stacks@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(94, 56 + 120 * j, j ? "Stack B" : "Stack A", lilac, 145)}
              {path(
                "M167 " +
                  (56 + 120 * j) +
                  " L339 " +
                  (i === 2 && !j ? 50 : 143),
              )}
            </g>
          ))}
          {i === 2 && tag(422, 50, "New cart", sun, 130)}
          {tag(424, 143, i >= 3 && done ? "Cart · 3" : "Cart · 2", mint, 135)}
          {i === 3 && dot(186 + 142 * u, 67 + 67 * u, "+")}
        </>
      );
    case "flow.kernel@1":
      return (
        <>
          {label(109, 38, "User")}
          {label(421, 38, "Kernel")}
          {path("M269 12 V224")}
          {tag(115, 114, i === 4 ? "EOF" : "read(3)", mint, 127)}
          {tag(407, 114, ["fd", "check", "AB", "empty", "closed"][i], sun, 140)}
          {i === 3 && dot(410, 205 - 53 * u, "C", lilac)}
          {label(133, 195, i === 3 ? "Waiting" : "Caller")}
        </>
      );
    case "flow.quantum@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {label(65, 66 + 95 * j, j ? "RR" : "FCFS")}
              {path("M119 " + (66 + j * 95) + " H489")}
              {tag(j ? 251 : 455, 66 + j * 95, "B", sun, 50)}
              {label(158, 39 + 95 * j, "A")}
            </g>
          ))}
          {dot(120 + 106 * u, 208, "2")}
          {label(373, 207, i >= 3 ? "B waits 1" : "Arrival 1")}
        </>
      );
    case "flow.resume@1":
      return (
        <>
          {tag(107, 47, "A · 104")}
          {tag(430, 47, "B · 57", sun)}
          {path("M107 69 V172 H425 V69")}
          {tag(268, 176, i === 3 ? "Save A" : "CPU", lilac, 151)}
          {dot(108 + (i === 3 ? 322 * u : 0), 111, i === 3 && done ? "B" : "A")}
          {label(
            269,
            221,
            ["Running", "Kernel entry", "Choose", "Restore B", "Resume 104"][i],
          )}
        </>
      );
    case "flow.spaces@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(
                106,
                54 + j * 123,
                (j ? "B" : "A") + " · 0x2010",
                lilac,
                145,
              )}
              {path(
                "M181 " + (54 + j * 123) + " L369 " + (j && i !== 4 ? 177 : 54),
              )}
            </g>
          ))}
          {tag(431, 54, "Frame 5")}
          {tag(431, 177, "Frame 9", sun)}
          {dot(210 + 126 * u, i === 3 ? 177 : 54, "16")}
        </>
      );
    case "flow.offset@1":
      return (
        <>
          {[0, 1, 2, 3].map((j) => (
            <g key={j}>
              {tag(89 + j * 120, 57, 12 + j, j === 1 ? sun : lilac)}
              {tag(89 + j * 120, 182, 24 + j, j === 1 ? sun : mint)}
            </g>
          ))}
          {dot(209, 102 + 43 * u, "1", sun)}
          {label(380, 121, i === 4 ? "16 starts page 4" : "Frame 6")}
        </>
      );
    case "flow.repair@1":
      return (
        <>
          {tag(93, 48, "Fault", sun)}
          {path("M147 48 H405 V137")}
          {tag(
            405,
            177,
            ["Check", "Zeroes", "Copy", "File", "Denied"][i],
            mint,
            137,
          )}
          {dot(405, 64 + 63 * u, "8", lilac)}
          {label(163, 157, i === 3 ? "May block" : "Check access")}
        </>
      );
    case "flow.mapping@1":
      return (
        <>
          {tag(109, 48, "Writer")}
          {tag(430, 48, "Reader", lilac)}
          {path("M109 70 L" + (i === 2 ? 109 : 265) + " 164 M430 70 L265 164")}
          {i === 2 && tag(104, 187, "X", sun)}
          {tag(270, 187, i >= 3 && done ? "YBC" : "ABC")}
          {i === 3 && dot(140 + 91 * u, 80 + 62 * u, "Y", sun)}
        </>
      );
    case "flow.handles@1":
      return (
        <>
          {[4, 5, 6].map((k, j) => (
            <g
              key={k}
              opacity={(j === 2 && i < 3) || (j === 1 && i === 4) ? 0 : 1}
            >
              {tag(89, 41 + 77 * j, "fd " + k)}
              {path("M140 " + (41 + 77 * j) + " L332 " + (j === 2 ? 193 : 78))}
            </g>
          ))}
          {tag(397, 78, i >= 2 ? "Offset 2" : "Offset 0", sun, 122)}
          {i >= 3 && tag(397, 193, "Offset 0", lilac, 122)}
          {dot(166 + 134 * u, i === 3 ? 195 : 78, "→")}
        </>
      );
    case "flow.pathname@1":
      return (
        <>
          {tag(115, 47, "Reader")}
          {tag(412, 47, i === 1 ? "Renamed" : "Path", lilac, 135)}
          {i < 4 && path("M115 69 V161")}
          {i !== 1 && path("M412 69 L" + (i >= 2 ? 412 : 115) + " 161")}
          {i >= 1 && i <= 3 && (
            <g opacity={i === 3 ? 1 - u : 1}>
              {label(263, 47, "old.log", sun)}
              {path("M260 69 L131 160", sun)}
            </g>
          )}
          {tag(115, 186, "OLD", sun)}
          {i >= 2 && tag(412, 186, "NEW")}
          {i === 3 && dot(162 + 143 * u, 121, "×", sun)}
        </>
      );
    case "flow.permit@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(113, 55 + 114 * j, "Upload " + (j + 1), lilac, 146)}
              {dot(220 + (i === 3 && j === 0 ? 180 * u : 0), 55 + 114 * j, "1")}
            </g>
          ))}
          {i === 2 && tag(398, 115, "Mutex", sun)}
          {i === 3 && label(402, 115, "Returned")}
          {label(270, 218, "Two permits · one ledger")}
        </>
      );
    case "flow.predicate@1":
      return (
        <>
          {tag(101, 48, "A")}
          {tag(443, 48, "B", lilac)}
          {tag(270, 182, "Queue", sun)}
          {path("M101 70 L237 158 M443 70 L302 158")}
          {i === 2 && dot(270, 122, "X")}
          {i === 3 && dot(240 - 125 * u, 146 - 51 * u, "X")}
          {label(274, 222, i >= 3 ? "B checks again" : "Wait under lock")}
        </>
      );
    case "flow.orderLocks@1":
      return (
        <>
          {tag(98, 120, "A · L")}
          {tag(442, 120, i >= 3 ? "B" : "B · R", sun)}
          {i > 0 && i <= 3 && (
            <g opacity={i === 3 ? 1 - u : 1}>
              {path("M152 107 Q269 8 388 107 l-20 -5", mint)}
            </g>
          )}
          {i >= 2 && path("M389 137 Q271 221 153 137 l18 4", sun)}
          {label(270, 220, i >= 3 ? "B waits before taking R" : "Wait graph")}
        </>
      );
    case "flow.framing@1":
      return (
        <>
          {["3", ":", "a", "b", "c", "1", ":", "z"].map((k, j) => (
            <g key={j} opacity={i === 1 && j > 2 ? 0.18 : 1}>
              {dot(
                56 + 61 * j,
                87 + (i === 3 && j < 5 ? 68 * u : 0),
                k,
                j < 5 ? mint : sun,
              )}
            </g>
          ))}
          {label(
            268,
            214,
            i === 3
              ? "Deliver abc · keep next header"
              : "Length counts payload bytes",
          )}
        </>
      );
    case "flow.ready@1":
      return (
        <>
          {tag(110, 44, "Poll", lilac)}
          {tag(421, 44, "Stream")}
          {path("M111 69 V149 M424 69 V149")}
          {tag(110, 179, "A")}
          {tag(422, 179, "B")}
          {i >= 2 && dot(393 - (i === 3 ? 249 * u : 0), 114, "X", sun)}
          {label(269, 220, i >= 3 ? "B must check again" : "One pending byte")}
        </>
      );
    case "flow.reap@1":
      return (
        <>
          {tag(122, 51, "Parent")}
          {tag(421, 51, i >= 3 ? "Stopped" : "Child", sun, 130)}
          {path("M122 73 V160 H421 V73")}
          {dot(411 - 271 * u, 160, i === 3 ? "0" : "→", lilac)}
          {label(
            270,
            213,
            ["Started", "Requested", "Draining", "Status retained", "Reaped"][
              i
            ],
          )}
        </>
      );
    case "flow.quota@1":
      return (
        <>
          {tag(104, 43, "452", lilac)}
          {tag(427, 43, "1", mint)}
          {path("M159 43 H372")}
          {[0, 1].map((j) => (
            <g key={j}>
              {label(93, 113 + 52 * j, "Core " + (j + 1))}
              {path("M160 " + (113 + j * 52) + " h320")}
              {path("M160 " + (113 + j * 52) + " h" + 80 * u, sun)}
            </g>
          ))}
          {label(
            305,
            213,
            i >= 3 ? "25 ms × 2 · quota spent" : "Shared CPU budget",
          )}
        </>
      );
    case "flow.sample@1":
      return (
        <>
          {Array.from({ length: 8 }, (_, j) => (
            <g key={j}>
              {path("M" + (63 + j * 59) + " 150 v-106")}
              {path(
                "M" +
                  (63 + j * 59) +
                  " 150 v-" +
                  (i === 1 ? (j ? 0 : 106) : 13),
                mint,
              )}
            </g>
          ))}
          {i >= 3 && path("M57 180 H" + (58 + 415 * u), sun)}
          {label(277, 214, i >= 3 ? "20 running · 100 waiting" : "Mean 12.5%")}
        </>
      );
    case "flow.workers@1":
      return (
        <>
          {label(110, 41, "Owner A")}
          {label(423, 41, "Waiter B")}
          {path("M73 110 H470")}
          {tag(153, 112, "Lock", lilac)}
          {tag(363, 112 + (i === 3 ? 68 * u : 0), "Remote call", sun, 152)}
          {label(
            263,
            222,
            i >= 3 ? "Validate before install" : "Who holds the monitor?",
          )}
        </>
      );
    case "flow.envelope@1":
      return (
        <>
          {["A", "Router", "B"].map((k, j) => (
            <g key={k}>{tag(76 + 194 * j, 51, k, j === 1 ? sun : mint, 121)}</g>
          ))}
          {path("M76 77 V124 H464 V77")}
          {tag(76 + (i >= 3 ? 194 : 0) + 194 * u, 124, "IP B", lilac, 82)}
          {label(270, 195, i >= 3 ? "R2 → B · TTL 63" : "A → R1 · TTL 64")}
        </>
      );
    case "flow.origin@1":
      return (
        <>
          {["https", "menu.example", "443"].map((k, j) => (
            <g key={k}>
              {tag(
                [73, 268, 462][j],
                50,
                i === 4 && j === 2 ? "8443" : k,
                i === 4 && j === 2 ? sun : mint,
                j === 1 ? 225 : 113,
              )}
            </g>
          ))}
          {tag(173, 142, "/items?q=tea", lilac, 213)}
          {tag(387, 142 + 48 * u, i >= 3 ? "#prices" : "#top", sun, 127)}
          {label(160, 207, "Request target")}
        </>
      );
    case "flow.resolver@1":
      return (
        <>
          {["Root", "Parent", "Zone"].map((k, j) => (
            <g key={k} opacity={i === 4 && j < 2 ? 0.28 : 1}>
              {tag(85 + 181 * j, 63, k, j === 2 ? sun : mint, 132)}
            </g>
          ))}
          {path("M85 88 V129 H447 V88")}
          {dot(
            i === 3 ? 446 - 346 * u : 85 + 330 * u,
            129,
            i === 3 ? "A" : "?",
            lilac,
          )}
          {label(272, 200, i >= 3 ? "192.0.2.8" : "Follow referrals")}
        </>
      );
    case "flow.negative@1":
      return (
        <>
          {path("M47 158 H495")}
          {[0, 10, 20, 30].map((s, j) => (
            <g key={s}>{label(58 + j * 139, 193, s)}</g>
          ))}
          {tag(165, 57, i === 2 ? "AAAA absent" : "Name absent", sun, 191)}
          {tag(410, 57, "TTL 30", mint, 132)}
          {dot(58 + (i === 4 ? 431 : 278 * u), 141, "t", lilac)}
        </>
      );
    case "flow.route@1":
      return (
        <>
          {["/0 · A", "/16 · B", "/24 · C"].map((k, j) => (
            <g key={k}>
              {path(
                "M109 " + (44 + 72 * j) + " h" + (366 - j * 95),
                i === 4 && j === 2 ? line : mint,
              )}
              {label(65, 44 + j * 72, k)}
            </g>
          ))}
          {dot(226, 43 + (i === 4 ? 72 : 144 * u), "→", sun)}
          {label(387, 209, i === 4 ? "3.42 → B" : "2.42 → C")}
        </>
      );
    case "flow.bits@1":
      return (
        <>
          {(i === 2
            ? "01000000"
            : i === 3
              ? "01111111"
              : i === 4
                ? "00001010"
                : "01001101"
          )
            .split("")
            .map((k, j) => (
              <g key={j} opacity={j < 2 || i !== 3 || j < 2 + 6 * u ? 1 : 0.3}>
                {dot(49 + 63 * j, 105, k, j < (i === 4 ? 7 : 2) ? sun : mint)}
              </g>
            ))}
          {label(157, 41, "Fixed prefix", sun)}
          {path(i === 4 ? "M459 69 V151" : "M144 69 V151")}
          {label(
            272,
            197,
            [
              "Last byte 77",
              "Six variable bits",
              "Low 64",
              "High 127",
              "/31 · endpoints 10 and 11",
            ][i],
          )}
        </>
      );
    case "flow.neighbor@1":
      return (
        <>
          {tag(72, 42, "Host")}
          {tag(271, 42, "Switch", lilac)}
          {tag(460, 42, "Router", sun)}
          {path("M73 65 V133 H460 V66")}
          {dot(81 + 368 * u, 132, i === 3 ? "?" : "→", sun)}
          {label(
            272,
            206,
            i === 1 ? "Direct peer" : "Remote IP · local gateway",
          )}
        </>
      );
    case "flow.translate@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(90, 57 + j * 110, "." + (7 + j) + ":5000", mint, 134)}
              {path("M159 " + (57 + j * 110) + " H372")}
              {tag(
                443,
                57 + j * 110,
                i === 4 && j ? "Gone" : 40000 + j,
                sun,
                126,
              )}
            </g>
          ))}
          {dot(349 - 159 * u, i < 2 ? 57 : 167, "←", lilac)}
          {label(
            270,
            222,
            i === 4 ? "No second mapping" : "One public address",
          )}
        </>
      );
    case "flow.deliveryMode@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {label(89, 57 + 103 * j, j ? "Datagram" : "Stream")}
              {tag(256, 57 + 103 * j, j ? "AB" : "ABC", mint, 134)}
              {j === 1 && tag(407, 160, "C", sun)}
            </g>
          ))}
          {i >= 3 && dot(399 - 146 * u, 209, "8", lilac)}
          {label(120, 210, i === 3 ? "9 already used" : "Check framing")}
        </>
      );
    case "flow.halfClose@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {label(101, 45 + j * 102, j ? "Server" : "Client")}
              {path("M178 " + (45 + j * 102) + " H476")}
            </g>
          ))}
          {dot(190 + 267 * u, 45, i === 3 ? "F" : "→", sun)}
          {dot(455 - 264 * u, 147, "←")}
          {label(
            275,
            209,
            [
              "SYN 100",
              "SYN 800 · ACK 101",
              "Next 104",
              "ACK 105 · reply open",
              "Server FIN later",
            ][i],
          )}
        </>
      );
    case "flow.gap@1":
      return (
        <>
          {[0, 1, 2].map((j) => (
            <g
              key={j}
              opacity={j === 1 && i > 0 && i < 4 ? (i === 3 ? u : 0.13) : 1}
            >
              {tag(
                94 + 178 * j,
                91,
                ["1–100", "101–200", "201–300"][j],
                j === 1 ? sun : mint,
                149,
              )}
            </g>
          ))}
          {dot(178 + (i === 3 ? 301 * u : i === 4 ? 301 : 0), 145, "↑", sun)}
          {label(
            278,
            202,
            i === 4
              ? "Check both windows"
              : i === 3 && done
                ? "ACK 301"
                : "ACK 101",
          )}
        </>
      );
    case "flow.peer@1":
      return (
        <>
          {tag(114, 45, "menu.example", mint, 193)}
          {tag(420, 45, i === 3 ? "shop.example" : "menu.example", lilac, 195)}
          {path("M115 70 V139 H422 V70")}
          {dot(122 + 289 * u, 139, i === 3 ? "×" : "✓", i === 3 ? sun : mint)}
          {label(
            271,
            207,
            [
              "Transport only",
              "Agree keys",
              "Trust path",
              "Wrong name",
              "Check proof and integrity",
            ][i],
          )}
        </>
      );
    case "flow.session@1":
      return (
        <>
          {tag(101, 43, "Browser", lilac, 133)}
          {tag(428, 43, "Service", mint, 137)}
          {path("M101 67 V144 H428 V67")}
          {i > 0 && dot(i === 1 ? 410 - 288 * u : 124 + 285 * u, 144, "S", sun)}
          {label(
            266,
            214,
            [
              "401",
              "Store cookie",
              "Reconnect",
              "Session found · 200",
              "Expired · 401",
            ][i],
          )}
        </>
      );
    case "flow.validate@1":
      return (
        <>
          {tag(100, 52, "en · 1", mint)}
          {tag(441, 52, "Origin", lilac)}
          {path("M101 76 V153 H441 V76")}
          {i === 1 && tag(268, 52, "hi ?", sun)}
          {dot(433 - 323 * u, 153, i === 3 ? "=" : "?", sun)}
          {label(
            267,
            210,
            [
              "Cache key",
              "Different variant",
              "Revalidate",
              "304 · keep body",
              "200 · replace body",
            ][i],
          )}
        </>
      );
    case "flow.multiplex@1":
      return (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {label(61, 67 + 104 * j, j ? "Logo" : "Menu")}
              {path("M120 " + (67 + 104 * j) + " H477")}
              {dot(
                193,
                67 + 104 * j,
                j ? "1" : i >= 2 ? "×" : "1",
                j ? mint : sun,
              )}
              {dot(
                264 + (i === 3 && j ? 169 * u : 0),
                67 + 104 * j,
                "2",
                lilac,
              )}
            </g>
          ))}
          {label(
            269,
            222,
            i === 3 ? "Logo can advance" : "Check ordering scope",
          )}
        </>
      );
    case "flow.hop@1":
      return (
        <>
          {["Client", i === 1 ? "Office" : "Edge", "Origin"].map((k, j) => (
            <g key={k}>{tag(87 + j * 183, 68, k, j === 1 ? sun : mint, 133)}</g>
          ))}
          {path("M87 95 V151 H453 V95")}
          {dot(
            (i === 3 ? 270 : 452) - (i === 3 ? 169 : 350) * u,
            150,
            i === 4 ? "M" : i === 3 ? "K" : "→",
            sun,
          )}
          {label(
            273,
            210,
            i === 3
              ? "Generated at edge"
              : i === 4
                ? "Relayed upstream response"
                : "Separate connections",
          )}
        </>
      );
    case "flow.balanceLoad@1":
      return (
        <>
          {["A", "B"].map((k, j) => (
            <g key={k}>
              {tag(73, 68 + j * 104, k, j && i === 3 ? sun : mint, 81)}
              {Array.from(
                { length: j ? (i === 2 ? 5 : 2) : i === 2 ? 5 : 8 },
                (_, n) => (
                  <g key={n} opacity={i === 3 && j ? 1 - u : 1}>
                    {dot(148 + n * 48, 68 + j * 104, n + 1, lilac)}
                  </g>
                ),
              )}
            </g>
          ))}
          {label(269, 220, i === 3 ? "New work only to A" : "Request count")}
        </>
      );
    case "flow.events@1":
      return (
        <>
          {tag(91, 44, "Client")}
          {tag(452, 44, "Feed", lilac)}
          {path("M91 68 V127 H452 V68")}
          {[40, 41, 42].map((k, j) => (
            <g key={j} opacity={i === 4 && j === 1 ? 0.14 : 1}>
              {dot(
                180 + 104 * j - (i === 3 ? 80 * u : 0),
                127,
                k,
                j === 0 ? sun : mint,
              )}
            </g>
          ))}
          {label(
            273,
            200,
            i === 4
              ? "Gap at 41 · resync"
              : i === 2
                ? "Two directions"
                : "Resume after 40",
          )}
        </>
      );
    case "flow.deadline@1":
      return (
        <>
          {[40, 60, 80, 200, 50, 70].map((v, j) => (
            <g key={j} opacity={i === 3 && j === 4 ? u : 1}>
              {path(
                "M" +
                  (22 + [0, 40, 100, 180, 380, 430][j]) +
                  " 107 h" +
                  (v - 3),
                j === 5 ? mint : j === 4 ? sun : lilac,
              )}
              {label(22 + [20, 70, 140, 280, 405, 465][j], 76, v, ink, 16)}
            </g>
          ))}
          {label(270, 150, "500 ms total")}
          {label(
            271,
            206,
            i >= 3 ? "70 left < 80 needed" : "Account for every stage",
            sun,
          )}
        </>
      );
    case "flow.boundaryTrace@1":
      return (
        <>
          {["Name", "Link", "Identity", "Reply"].map((k, j) => (
            <g key={k}>
              {tag(
                72 + 133 * j,
                77,
                k,
                i === 4
                  ? line
                  : (j === 2 && i === 2) || (j === 3 && i === 3)
                    ? sun
                    : mint,
                115,
              )}
            </g>
          ))}
          {path("M76 149 H474")}
          {dot(
            76 + u * (i === 2 ? 264 : 398),
            149,
            i === 4 ? "?" : i === 3 ? "M" : "K",
            lilac,
          )}
          {label(
            269,
            209,
            [
              "One request",
              "Address known",
              "Stop at identity",
              "Locate 503 source",
              "Need phase timing",
            ][i],
          )}
        </>
      );
    case "flow.lifecycle@1":
      return (
        <>
          {tag(268, 36, "Send", lilac, 124)}
          {path("M268 57 L129 100 M268 57 L417 100")}
          {tag(129, 107, "Managed", mint, 168)}
          {i >= 3 && tag(417, 107, "Vendor SMS", sun, 178)}
          {i >= 1 &&
            ["open", "write", "close"].map((s, j) => (
              <g key={s}>
                {tag(
                  65 + 116 * j,
                  196,
                  s,
                  i === 2 && j === 1 ? sun : mint,
                  100,
                )}
              </g>
            ))}
          {i === 2 && dot(181 + 114 * u, 150, "!", sun)}
          {i === 3 && !done && dot(412 - 180 * u, 105, "×", sun)}
          {i === 4 && (
            <>
              {path("M417 128 V167", lilac)}
              {tag(451, 193, "clock", lilac, 133)}
            </>
          )}
        </>
      );
    case "flow.states@1":
      return (
        <>
          {label(95, 36, "stored")}
          {tag(95, 98, i < 3 ? "1" : i === 3 ? "P" : "X", sun)}
          {["NEW", i ? "REVIEW" : "PAID", i ? "PAID" : ""].map(
            (s, j) =>
              s && (
                <g key={j}>
                  {label(275, 46 + j * 66, j)}
                  {tag(402, 46 + j * 66, s, j === 1 ? sun : mint, 158)}
                </g>
              ),
          )}
          {i >= 2 && i < 4 && (
            <>
              {path("M145 98 L320 " + (i === 2 ? 112 : 178), lilac)}
              {dot(
                164 + 141 * u,
                98 + (i === 2 ? 14 : 80) * u,
                i === 2 ? 1 : "P",
                lilac,
              )}
            </>
          )}
          {i === 4 && tag(125, 192, "quarantine", sun, 184)}
        </>
      );
    case "flow.variants@1":
      return (
        <>
          {tag(270, 37, "Result", mint, 153)}
          {path("M270 58 L100 130 M270 58 L270 130", mint)}
          {tag(100, 151, i ? "Sent(id)" : "Sent", mint, 147)}
          {tag(270, 151, i ? "Retry(s)" : "Retry", mint, 145)}
          {i >= 3 && (
            <>
              {path("M270 58 L441 130", sun)}
              {tag(441, 151, "Rejected", sun, 148)}
              {dot(282 + 154 * u, 66 + 60 * u, "?", sun)}
            </>
          )}
          {i >= 2 &&
            label(
              269,
              209,
              [
                "",
                "",
                "2 cases covered",
                "recompile → missing case",
                "old binary → MatchException",
              ][i],
              i > 2 ? sun : mint,
              18,
            )}
        </>
      );
    case "flow.identity@1":
      return (
        <>
          {label(121, 29, "tenant + number")}
          {tag(121, 90, "A · 7", mint, 153)}
          {tag(121, 172, "B · 7", sun, 153)}
          {i >= 1 && (
            <>
              {path("M198 90 H342", mint)}
              {tag(423, 90, i === 1 ? "ready" : "sent", mint, 157)}
            </>
          )}
          {i >= 2 &&
            dot(
              229 + u * 94,
              i === 4 ? 172 : 90,
              i === 4 ? "B" : "A",
              i === 4 ? sun : mint,
            )}
          {i === 4 && tag(423, 172, "absent", sun, 157)}
          {i === 3 && label(275, 220, "new ID · equal value", lilac)}
        </>
      );
    case "flow.ports@1":
      return (
        <>
          {tag(89, 55, i === 4 ? "175¢" : "$1.75", sun, 139)}
          {tag(
            271,
            55,
            i === 1 ? "truncate" : i === 4 ? "pass" : "× 100",
            lilac,
            136,
          )}
          {tag(455, 55, i === 1 ? "1¢" : "175¢", mint, 137)}
          {path("M159 55 H203 M339 55 H387 M455 76 V148")}
          {tag(455, 170, i === 1 ? "free" : "paid", i === 1 ? sun : mint, 136)}
          {label(156, 170, "free through 150¢", ink, 18)}
          {i === 3
            ? dot(455, 99 + 47 * u, "?", mint)
            : !done && dot(158 + 218 * u, 99, "→", sun)}
          {i === 3 && label(252, 216, "test 150 and 151", lilac)}
        </>
      );
    case "flow.metrics@1":
      return (
        <>
          {tag(98, 72, "send", mint, 139)}
          {tag(276, 72, "metric", sun, 139)}
          {path("M167 72 H207")}
          {i === 1 && (
            <>
              {path("M276 93 V174 H98 V93", sun)}
              {tag(98, 173, "send again", sun, 161)}
            </>
          )}
          {i >= 2 && (
            <>
              <rect
                x={186}
                y={26}
                width={181}
                height={105}
                rx="15"
                fill="none"
                stroke={lilac}
                strokeDasharray="6 4"
              />
              {path("M276 94 V164", lilac)}
              {tag(276, 186, "fallback", lilac, 155)}
            </>
          )}
          {i >= 1 && dot(i === 1 ? 276 - 178 * u : 276, 102 + 60 * u, "!", sun)}
          {i >= 3 && (
            <>
              {label(454, 65, "attempts")}
              {tag(454, 123, "1", mint)}
            </>
          )}
        </>
      );
    case "flow.duplicates@1":
      return (
        <>
          {tag(110, 54, "service", lilac, 165)}
          {tag(430, 54, "courier", mint, 164)}
          {path("M193 54 H348", mint)}
          {tag(430, 151, "K → R7", mint, 164)}
          {path("M430 75 V130")}
          {tag(
            110,
            151,
            i === 3 ? "conflict" : i === 4 ? "check" : "unknown",
            sun,
            165,
          )}
          {i > 0 && (
            <>
              {path("M192 151 H348", sun)}
              {dot(
                i === 1 ? 329 - 111 * u : 212 + 115 * u,
                151,
                i === 1 ? "×" : i === 3 ? "Δ" : "K",
                sun,
              )}
            </>
          )}
          {i >= 2 &&
            label(
              272,
              213,
              [
                "",
                "",
                "match payload",
                "different address",
                "reconcile before retry",
              ][i],
              lilac,
            )}
        </>
      );
    case "flow.instances@1":
      return (
        <>
          {label(270, 24, "Parcel · class counter", lilac)}
          {tag(270, 72, "sent = " + (i < 2 ? 0 : 1), lilac, 142)}
          {i > 0 && (
            <>
              {label(133, 123, "A", mint)}
              {tag(
                133,
                166,
                i < 2
                  ? "ready"
                  : i === 2 || (i === 3 && !done)
                    ? "sent"
                    : "arrived",
                mint,
                132,
              )}
              {label(412, 123, "B", sun)}
              {tag(412, 166, "ready", sun, 132)}
            </>
          )}
          {i === 2 && dot(186 + 65 * u, 137 - 50 * u, "+1", mint)}
          {i === 3 && (
            <>
              {label(300, 218, "scan", mint)}
              {path("M270 216 L154 187", mint)}
              {!done && dot(270 - 116 * u, 216 - 29 * u, "A", mint)}
            </>
          )}
        </>
      );
    case "flow.promise@1":
      return (
        <>
          {tag(95, 49, "caller", mint, 144)}
          {tag(272, 49, "adapter", lilac, 146)}
          {tag(450, 49, "carrier", sun, 146)}
          {path("M167 49 H199 M345 49 H377")}
          {i === 1 && dot(191 - 64 * u, 97, "✓")}
          {i >= 2 && (
            <>
              {tag(450, 144, "pending", sun, 146)}
              {path("M450 70 V123", sun)}
              {tag(272, 144, "ticket", lilac, 136)}
              {path("M272 70 V123", lilac)}
            </>
          )}
          {i >= 3 && (
            <>
              {tag(
                95,
                144,
                i === 4 ? "hold" : done ? "paid" : "wait",
                i === 4 ? mint : sun,
                144,
              )}
              {i === 3 && !done && dot(204 - 65 * u, 144, "T", lilac)}
              {label(
                271,
                211,
                i === 4 ? "Wait for confirmation" : "No delivery evidence yet",
                sun,
              )}
            </>
          )}
        </>
      );
    case "flow.decorate@1": {
      const n = i < 2 ? 1 : 2;
      return (
        <>
          {label(271, 22, "one logical request")}
          {tag(89, 108, "caller")}
          {tag(265, 108, "retry", mint, 119)}
          {path("M138 108 H206 M325 108 L392 73", mint)}
          {tag(460, 73, "1 · fail", sun, 135)}
          {n === 2 && (
            <>
              {path("M325 108 L392 162", mint)}
              {tag(460, 162, "2 · OK", mint, 135)}
            </>
          )}
          {i >= 2 && (
            <rect
              x={i === 2 ? 188 : 374}
              y={41}
              width={i === 2 ? 350 : 164}
              height={154}
              fill="none"
              stroke={lilac}
              strokeWidth={3}
              rx={17}
            />
          )}
          {i >= 2 &&
            label(
              272,
              220,
              i === 2 ? "1 policy call" : "2 transport calls",
              lilac,
            )}
          {i > 0 &&
            !done &&
            dot(325 + 65 * u, 108 + (n === 2 ? 53 : -35) * u, "→")}
        </>
      );
    }
    case "flow.subtype@1":
      return (
        <>
          {label(135, 38, "promised", mint)}
          {path("M74 82 H474", mint)}
          {i >= 1 && (
            <>
              {label(132, 121, "bike", lilac)}
              {path("M74 162 H274", lilac)}
              {label(274, 200, "10", lilac)}
            </>
          )}
          {label(474, 40, "20 kg", mint)}
          {i >= 2 && (
            <>
              {path("M374 80 V163", sun)}
              {dot(374, i === 3 ? 81 + 80 * u : 81, 15, sun)}
              {i >= 3 && label(409, 209, i === 4 ? "reroute" : "refused", sun)}
            </>
          )}
        </>
      );
    case "flow.dispatch@1": {
      const string = i === 4;
      return (
        <>
          {label(268, 23, "signature → implementation", lilac)}
          {tag(119, 86, "send(Object)", string ? line : mint, 191)}
          {tag(119, 172, "send(String)", string ? mint : line, 191)}
          {tag(409, 86, i > 0 ? "Email · mail" : "Sender · O", sun, 186)}
          {tag(409, 172, "Sender · S", sun, 186)}
          {path("M215 86 H316 M215 172 H316")}
          {i >= 2 && dot(232 + (i === 2 ? 0 : 64 * u), string ? 172 : 86, "x")}
          {i >= 2 &&
            label(
              272,
              223,
              string ? "cast selects String" : "declared Object",
              mint,
            )}
        </>
      );
    }
    case "flow.capture@1": {
      const frozen = i === 4 && done;
      return (
        <>
          {tag(90, 58, "ids", mint, 112)}
          {path("M146 58 H274")}
          {tag(
            372,
            58,
            frozen ? "[ ]" : i < 2 || (i === 2 && !done) ? "[ 7 ]" : "[ 7, 8 ]",
            mint,
            177,
          )}
          {i >= 1 && (
            <>
              {tag(103, 177, i === 4 ? "fixed" : "report", lilac, 148)}
              {i < 4 && path("M177 177 L290 79", lilac)}
              {i === 1 && dot(286 - 98 * u, 85 + 85 * u, "↗", lilac)}
            </>
          )}
          {i === 2 && !done && dot(503 - 91 * u, 58, 8, sun)}
          {i === 3 && (
            <>
              {label(364, 209, "read size now", sun)}
              {path("M372 80 V135", sun)}
              {dot(372, 97 + 56 * u, 2, sun)}
            </>
          )}
          {i === 4 && (
            <>
              {path("M177 177 H300", sun)}
              {tag(373, 177, "n = 2", sun, 144)}
              {!done && dot(372, 80 + 73 * u, 2, sun)}
              {label(373, 222, "saved before clear", sun, 16)}
            </>
          )}
        </>
      );
    }
    case "flow.collect@1": {
      const tie = i === 4;
      return (
        <>
          {label(112, 28, "parcel P")}
          {tag(112, 82, "sent · v4", mint, 177)}
          {tag(112, 173, tie ? "packed · v4" : "packed · v3", sun, 177)}
          {label(
            396,
            28,
            ["arrivals", "toMap", "groupingBy", "maximum", "tie rule"][i],
            lilac,
          )}
          {i > 0 && (
            <>
              {path("M200 82 L294 110 M200 173 L294 144", lilac)}
              {tag(
                402,
                127,
                done
                  ? [
                      "",
                      "duplicate",
                      "[sent, packed]",
                      "sent · v4",
                      "conflict",
                    ][i]
                  : "compare",
                i === 1 || tie ? sun : mint,
                201,
              )}
              {!done && dot(212 + 71 * u, 170 - 24 * u, tie ? 4 : 3, sun)}
              {i === 3 && (
                <>
                  {label(318, 201, "3", sun)}
                  {path("M338 201 H" + (338 + 115 * u), mint)}
                  {label(475, 201, "4", mint)}
                </>
              )}
            </>
          )}
        </>
      );
    }
    case "flow.init@1": {
      const stages = ["javac", "load", "initialize"];
      return (
        <>
          {stages.map((s, j) => (
            <g key={s}>
              {tag(90 + j * 181, 66, s, i >= [0, 1, 3][j] ? mint : line, 144)}
              {j < 2 && path("M" + (162 + 181 * j) + " 66h37")}
            </g>
          ))}
          {i < 2 && dot(30 + 181 * i + 121 * u, 119, i ? "C" : "J", mint)}
          {i === 2 && (
            <>
              {path("M90 88 V176 H390", sun)}
              {dot(108 + 246 * u, 176, 80, sun)}
              {label(266, 214, "constant in client", sun)}
            </>
          )}
          {i >= 3 && (
            <>
              {tag(
                137,
                181,
                i === 4 ? "failed class" : "read timeout",
                lilac,
                214,
              )}
              {path("M244 181 H453 V88", sun)}
              {i === 3
                ? dot(
                    244 + 209 * step(u * 1.5),
                    181 - 70 * step((u - 0.66) * 3),
                    "?",
                    sun,
                  )
                : label(407, 211, "no restart", sun)}
            </>
          )}
        </>
      );
    }
    case "flow.roots@1": {
      const registry = i < 3 || (i === 3 && !done),
        queue = i < 4 || !done;
      const reachable = i < 2 || registry || queue;
      return (
        <>
          {i < 2 && tag(90, 42, "handler", lilac, 142)}
          {i < 2 && path("M161 42 L229 106", lilac)}
          {i >= 1 && (
            <>
              {tag(90, 118, "registry", registry ? mint : line, 142)}
              {tag(90, 195, "queue", queue ? mint : line, 142)}
              {registry && path("M161 118 H222", mint)}
              {queue && path("M161 195 L232 137", mint)}
              {i >= 3 &&
                !done &&
                dot(215 - 57 * u, i === 3 ? 118 : 147 + 45 * u, "×", sun)}
            </>
          )}
          {tag(270, 118, "job", reachable ? mint : line)}
          {path("M319 118 H385")}
          {tag(452, 118, "4 KiB", reachable ? sun : line, 130)}
          {label(
            376,
            200,
            reachable ? "reachable" : "eligible for GC",
            reachable ? mint : sun,
          )}
        </>
      );
    }
    case "flow.future@1": {
      return (
        <>
          {label(86, 32, "caller")}
          {label(272, 32, "future", lilac)}
          {label(456, 32, "worker", sun)}
          {[86, 272, 456].map((x) => (
            <g key={x}>{path("M" + x + " 53 V179")}</g>
          ))}
          {i >= 1 && path("M86 74 H272", mint)}
          {i === 1 && dot(86 + 186 * u, 74, "F")}
          {i >= 2 && (
            <>
              {path("M86 111 H456", lilac)}
              {label(
                88,
                211,
                i === 2 ? "waiting" : i === 3 ? "get fails" : "closed",
                mint,
              )}
            </>
          )}
          {i === 2 && dot(272 + 184 * u, 111, "▶", lilac)}
          {i === 3 && (
            <>
              {path("M86 164 H456", sun)}
              {dot(456 - 370 * u, 164, "!", sun)}
              {label(373, 211, done ? "cause retained" : "task fails", sun)}
            </>
          )}
          {i === 4 && tag(379, 121, "owner closes", lilac, 188)}
        </>
      );
    }
    case "flow.cancel@1": {
      return (
        <>
          {label(124, 28, "local")}
          {label(418, 28, "carrier", sun)}
          {path("M271 18 V225")}
          {tag(418, 92, "accepted · 7", sun, 200)}
          {tag(124, 86, i === 0 ? "running" : "cancelled", lilac, 188)}
          {tag(
            124,
            177,
            i > 3 || (i === 3 && done)
              ? "permit free"
              : i === 2
                ? "interrupted"
                : "permit held",
            mint,
            191,
          )}
          {i === 1 && dot(124, 114 + 36 * u, "!", sun)}
          {i === 2 && dot(124, 119 + 29 * u, "!", lilac)}
          {i === 3 && !done && dot(124 + 107 * u, 142, 1, mint)}
          {i === 4 && (
            <>
              {path("M220 177 H418 V113", mint)}
              {dot(220 + 198 * u, 177, "?", mint)}
              {label(418, 218, "same request ID", sun, 16)}
            </>
          )}
        </>
      );
    }
    case "flow.cleanup@1": {
      const remaining =
        i < 2 ? 2 : i === 2 ? (done ? 1 : 2) : i === 3 && !done ? 1 : 0;
      return (
        <>
          {label(110, 28, "close stack")}
          {label(387, 28, "primary", sun)}
          {remaining > 0 && tag(110, 195, "input")}
          {remaining === 2 && tag(110, 137, "output", lilac)}
          {i === 0 && !done && dot(110, 61 + 52 * u, "+", lilac)}
          {i >= 1 && tag(387, 76, "row", sun)}
          {i >= 2 && (
            <>
              {label(387, 129, "suppressed", lilac)}
              {(i > 2 || done) && tag(315, 185, "output", lilac, 125)}
              {(i > 3 || (i === 3 && done)) &&
                tag(461, 185, "input", mint, 116)}
              {!done &&
                i < 4 &&
                dot(
                  162 + u * (i === 2 ? 153 : 299),
                  i === 2 ? 137 + 48 * u : 195 - 10 * u,
                  "!",
                  i === 2 ? lilac : mint,
                )}
              {i === 4 && path("M387 98 V113 M315 146 V163 M461 146 V163", sun)}
            </>
          )}
        </>
      );
    }
    case "flow.bounds@1": {
      return (
        <>
          {label(271, 29, "Number", lilac)}
          {path("M271 46 L131 89 M271 46 L412 89")}
          {tag(131, 109, "Integer", mint, 144)}
          {tag(412, 109, "Double", sun, 144)}
          {i === 0 && label(271, 196, "List<Integer> ≠ List<Number>", ink, 18)}
          {i === 1 && (
            <>
              {dot(131 + 140 * u, 86 - 42 * u, 7)}
              {label(271, 196, "read as Number", mint)}
            </>
          )}
          {i === 2 && (
            <>
              {label(271, 202, "unknown subtype · write blocked", sun, 17)}
              {dot(271 + 141 * u, 153 - 22 * u, done ? "×" : "7", sun)}
            </>
          )}
          {i > 2 && (
            <>
              {tag(107, 201, i === 3 ? "Integer" : "source", mint, 145)}
              {tag(
                431,
                201,
                i === 3 ? "super Integer" : "destination",
                lilac,
                174,
              )}
              {path("M180 201 H344")}
              {dot(191 + 140 * u, 201, 7)}
            </>
          )}
        </>
      );
    }
    case "flow.containers@1": {
      return (
        <>
          {label(95, 43, "arrivals")}
          {["B", "A", "B"].map((s, j) => (
            <g key={j}>
              {tag(222 + j * 95, 43, s, j === 2 ? sun : mint, 70)}
              {i === 1 && label(222 + j * 95, 93, "index " + j, lilac, 16)}
            </g>
          ))}
          {i >= 2 && (
            <>
              {label(95, 183, i === 4 ? "counts" : "members")}
              {tag(
                222,
                183,
                i === 4 && done ? "B × 2" : i === 4 ? "B × 1" : "B",
                mint,
                85,
              )}
              {tag(317, 183, i === 4 ? "A × 1" : "A", mint, 85)}
              {i === 2 && dot(317, 68 + 88 * u, "A")}
              {i === 3 && (
                <>
                  {dot(412 - 190 * u, 68 + 86 * u, done ? "×" : "B", sun)}
                  {done && label(451, 183, "false", sun)}
                </>
              )}
              {i === 4 && dot(412 - 190 * u, 68 + 86 * u, "+1", sun)}
            </>
          )}
        </>
      );
    }
    case "flow.keys@1": {
      return (
        <>
          {label(108, 33, "probe ID")}
          {tag(108, 83, i === 2 ? 9 : 4)}
          {path("M157 83 H243")}
          {tag(291, 83, "hash 7", lilac)}
          {i > 0 && (
            <>
              <rect
                x={134}
                y={139}
                width={381}
                height={92}
                fill="none"
                stroke={lilac}
                rx={15}
              />
              {tag(
                230,
                185,
                i === 4 && done ? "4 · gold" : "4 · red",
                mint,
                145,
              )}
              {i >= 2 && tag(414, 185, "9 · blue", sun, 145)}
              {dot(
                291 + (i === 2 ? 123 : -61) * u,
                107 + 51 * u,
                i === 2 ? 9 : 4,
                i === 2 ? sun : mint,
              )}
              {i >= 3 &&
                done &&
                label(75, 185, i === 3 ? "found" : "size 2", mint)}
            </>
          )}
        </>
      );
    }
    case "flow.ordering@1": {
      return (
        <>
          {i < 4 ? (
            <>
              {label(110, 29, "job 2", mint)}
              {label(432, 29, "job 1", sun)}
              {tag(110, 88, "day 6", mint)}
              {tag(432, 88, "day 6", sun)}
              {i > 0 && path("M159 88 H383", lilac)}
              {i === 1 && dot(159 + 110 * u, 88, 6)}
              {i >= 2 && tag(271, 88, "tie", lilac)}
              {i === 2 && (
                <>
                  {dot(384 - 87 * u, 88, done ? "×" : 6, sun)}
                  {label(271, 189, "insert rejected", sun)}
                </>
              )}
              {i === 3 && (
                <>
                  {path("M271 109 V149", mint)}
                  {tag(110 + 322 * u, 190, "ID 2", mint)}
                  {tag(
                    432 - 322 * u,
                    190 - 52 * Math.sin(Math.PI * u),
                    "ID 1",
                    sun,
                  )}
                </>
              )}
            </>
          ) : (
            <>
              {label(272, 54, "MIN_VALUE − 1")}
              {path("M64 127 H480")}
              {dot(64 + 416 * u, 127, "!", sun)}
              {label(95, 173, "minimum")}
              {label(447, 173, "maximum")}
              {label(272, 217, "compare(min, 1) < 0", mint)}
            </>
          )}
        </>
      );
    }
    case "flow.sharing@1": {
      const edited = (i === 3 && done) || i === 4;
      return (
        <>
          {["cart", "view", "copy"].map(
            (s, j) =>
              i >= j && (
                <g key={s}>
                  {tag(76, 46 + 74 * j, s, j ? lilac : mint)}
                  {path("M125 " + (46 + 74 * j) + " L300 81", j ? lilac : mint)}
                  {j < 2 &&
                    i >= 2 &&
                    path("M125 " + (46 + 74 * j) + " L443 81", sun)}
                </g>
              ),
          )}
          {label(363, 29, "mutable lines")}
          {tag(
            327,
            81,
            i === 4 && done ? "A!?" : edited ? "A!" : "A",
            mint,
            88,
          )}
          {i >= 2 && tag(470, 81, "B", sun, 72)}
          {i === 3 && dot(327, 202 - 99 * u, "!", sun)}
          {i === 4 && (
            <>
              {label(385, 155, "immutable text", lilac)}
              {tag(385, 203, "[ A!, B ]", lilac, 174)}
            </>
          )}
        </>
      );
    }
    case "flow.cursor@1": {
      const offset = i < 2 ? 0 : i === 2 ? u : i === 3 ? 1 + u : 2;
      return (
        <>
          {label(271, 28, "remaining jobs")}
          {[1, 2, 3].map(
            (n, j) =>
              j + 1 > offset && (
                <g key={n}>
                  {tag(
                    132 + 140 * (j - Math.min(j, offset)),
                    95 + Math.max(0, offset - j) * 114,
                    n,
                    n === 3 ? mint : sun,
                  )}
                </g>
              ),
          )}
          {i >= 1 && (
            <>
              {path("M132 119 V144", lilac)}
              {label(
                271,
                167,
                [
                  "",
                  "last returned · 1",
                  "remove 1",
                  "next → 2, remove 2",
                  "next → 3",
                ][i],
                lilac,
              )}
            </>
          )}
          {i === 0 && label(271, 204, "expire 1 and 2", sun)}
        </>
      );
    }
    case "flow.copies@1": {
      const n = i < 3 || (i === 3 && !done) ? 2 : i === 4 && done ? 4 : 3;
      return (
        <>
          {label(84, 30, "count")}
          {tag(84, 77, 2)}
          {i >= 1 && (
            <>
              {label(84, 145, "saved")}
              {tag(84, 192, i === 1 && !done ? 2 : 3, sun)}
            </>
          )}
          {i === 1 && !done && dot(84, 77 + 115 * u, 2)}
          {tag(242, 54, "bins")}
          {path("M291 54 L417 54")}
          {tag(465, 54, "[ " + n + " ]")}
          {i >= 2 && (
            <>
              {tag(242, 126, "view", lilac)}
              {path("M291 126 L365 126 L417 54", lilac)}
            </>
          )}
          {i === 2 && !done && dot(242, 54 + 72 * u, "↳", lilac)}
          {i === 3 && !done && dot(285 + 150 * u, 126 - 72 * u, "+1", sun)}
          {i === 4 && (
            <>
              {tag(242, 199, "frozen", sun)}
              {path("M291 199 H417", sun)}
              {tag(465, 199, done ? "[ 3 ]" : "[   ]", sun)}
              {!done && dot(465, 54 + 145 * u, 3, sun)}
            </>
          )}
        </>
      );
    }
    case "flow.block@1": {
      const linked = i === 4 || (i === 3 && done);
      return (
        <>
          {label(118, 26, "Job field")}
          {tag(118, 72, "retries = 4", mint, 150)}
          {label(118, 132, "retained")}
          {tag(118, 181, linked ? "note #1" : "null", mint, 150)}
          {i < 4 && i > 0 && (
            <>
              <rect
                x={274}
                y={8}
                width={256}
                height={225}
                rx={15}
                fill="none"
                stroke={lilac}
                strokeDasharray="6 5"
              />
              {label(402, 30, "run · parameter", lilac)}
              {tag(
                402,
                72,
                "retries = " + (i >= 3 || (i === 2 && done) ? 2 : 1),
                lilac,
                153,
              )}
              {i >= 2 && !linked && (
                <>
                  {label(402, 132, "inner block", sun)}
                  {tag(402, 181, "note #1", sun, 145)}
                </>
              )}
            </>
          )}
          {i === 3 && !linked && dot(402 - 284 * u, 181, "#1", sun)}
          {linked && (
            <>
              {path("M193 181 H325", mint)}
              {tag(403, 181, "diagnostic", sun, 154)}
              {i === 4 && label(403, 84, "run returned", lilac)}
            </>
          )}
        </>
      );
    }
    case "flow.calls@1": {
      const returning = i >= 3,
        assigned = i === 4 && done;
      return (
        <>
          {label(110, 30, "caller")}
          {tag(110, 85, assigned ? "amount 105" : "amount 100", mint, 166)}
          {i > 0 && (
            <>
              {label(414, 30, "addFee(base)", lilac)}
              {tag(414, 85, "base = 100", lilac, 156)}
              {path("M193 85 H336")}
            </>
          )}
          {i === 1 && dot(212 + 105 * u, 85, 100)}
          {i >= 2 && (
            <>
              {path("M414 106 V161")}
              {tag(414, 182, "result 105", sun, 156)}
            </>
          )}
          {i === 2 && dot(414, 112 + 40 * u, 105, sun)}
          {returning && (
            <>
              {path(i === 3 ? "M336 182 H195" : "M336 182 L110 109", sun)}
              {i === 3 &&
                tag(110, 182, done ? "discarded" : "unused", lilac, 156)}
              {!done &&
                dot(332 - 221 * u, 182 - (i === 4 ? 72 * u : 0), 105, sun)}
            </>
          )}
        </>
      );
    }
    case "flow.unbox@1": {
      return (
        <>
          {label(96, 32, "HashMap")}
          {tag(96, 83, i ? "P → null" : "empty", mint, 154)}
          {label(96, 157, "absent only", lilac)}
          {tag(96, 200, "default 5", lilac, 145)}
          {i >= 2 && (
            <>
              {path("M173 83 H231")}
              {label(289, 32, "Integer")}
              {tag(289, 83, "null", sun, 116)}
            </>
          )}
          {i === 2 && !done && dot(173 + 64 * u, 83, "∅", sun)}
          {i === 3 && (
            <>
              {label(461, 32, "int")}
              {path("M347 83 H410", sun)}
              {tag(461, 83, done ? "NPE" : "?", sun)}
              {!done && dot(351 + 60 * u, 83, "∅", sun)}
              {label(377, 171, "cap.intValue()", sun)}
            </>
          )}
          {i === 4 && (
            <>
              {path("M289 104 V198 H376", mint)}
              {tag(452, 198, "pending", mint, 152)}
              {dot(
                289 + 87 * step(2 * u - 1),
                104 + 94 * step(2 * u),
                "?",
                mint,
              )}
            </>
          )}
        </>
      );
    }
    case "flow.text@1": {
      return (
        <>
          {tag(100, 54, "expected", mint, 148)}
          {tag(100, 158, i ? "reply" : "test", lilac, 148)}
          {path("M174 54 H316", mint)}
          {path(i ? "M174 158 H316" : "M174 158 L316 54", lilac)}
          {label(345, 54, "#1", mint)}
          {i > 0 && label(345, 158, "#2", lilac)}
          {[0, 1].map((j) => (
            <g key={j}>
              {tag(407 + j * 63, 54, "OK"[j], mint, 52)}
              {i > 0 &&
                tag(407 + j * 63, 158, (i === 4 ? "ok" : "OK")[j], lilac, 52)}
              {i >= 3 &&
                u * 2 > j &&
                path("M" + (407 + j * 63) + " 76 v60", i === 4 ? sun : mint)}
            </g>
          ))}
          {i === 2 && (
            <>
              {path("M345 78 V132", sun)}
              {dot(345, 80 + 48 * u, "≠", sun)}
            </>
          )}
          {i >= 3 && (
            <rect
              x={379 + 63 * u}
              y={22}
              width={56}
              height={168}
              fill="none"
              stroke={sun}
              rx={9}
            />
          )}
          {label(
            272,
            219,
            [
              "one interned value",
              "separate objects",
              "identity → false",
              done ? "content → true" : "compare characters",
              "case matters → false",
            ][i],
            sun,
          )}
        </>
      );
    }
    case "flow.publishText@1": {
      return (
        <>
          {label(96, 34, "builder")}
          {tag(96, 85, "b")}
          {path("M145 85 H272")}
          {tag(306, 85, "A", mint, 60)}
          {tag(377, 85, i >= 3 || (i === 2 && done) ? "B" : " ", sun, 60)}
          {i === 2 && !done && dot(496 - 119 * u, 85, "B", sun)}
          {i >= 1 && (
            <>
              {tag(96, 185, "queued", lilac, 138)}
              {i < 4 ? (
                path("M165 185 L274 106", lilac)
              ) : (
                <>
                  {path("M165 185 H270", lilac)}
                  {tag(306, 185, "A", lilac, 68)}
                  {label(435, 185, "snapshot", lilac)}
                </>
              )}
            </>
          )}
          {i === 3 && (
            <>
              {label(463, 185, done ? "read AB" : "read", sun)}
              {dot(280 + 155 * u, 110 + 60 * u, done ? "AB" : "↗", sun)}
            </>
          )}
          {i === 4 && dot(306, 108 + 55 * u, "A", lilac)}
        </>
      );
    }
    case "flow.causes@1": {
      return (
        <>
          {tag(100, 45, "service", mint, 152)}
          {tag(100, 123, "adapter", lilac, 152)}
          {tag(100, 201, "store", sun, 152)}
          {path("M100 66 V102 M100 144 V180")}
          {i === 0 && dot(100, 66 + 117 * u, "↓")}
          {i >= 1 && tag(350, 201, "IOException", sun, 246)}
          {i === 1 && dot(204, 201 - 78 * u, "!", sun)}
          {i === 2 && (
            <>
              {tag(350, 123, "0 bytes", lilac, 174)}
              {tag(350, 45, "success?", sun, 170)}
              {dot(214, 123 - 78 * u, "0", lilac)}
            </>
          )}
          {i >= 3 && (
            <>
              {tag(350, 123, "UncheckedIOException", lilac, 284)}
              {path("M350 144 V180", sun)}
              {i === 3 && dot(350, 179 - 34 * u, "!", sun)}
              {i === 4 && (
                <>
                  {tag(350, 45, "unavailable", mint, 192)}
                  {dot(207, 123 - 78 * u, "!", lilac)}
                </>
              )}
            </>
          )}
        </>
      );
    }
    case "flow.optional@1": {
      const hit = i !== 4,
        call = i === 1 || i === 2 || !hit;
      const progress = step((t - 0.42) * 2.4);
      const billed = i === 3 ? done : progress > 0.95;
      return (
        <>
          {label(84, 35, "CACHE", mint)}
          {tag(84, 86, hit ? 80 : "empty", hit ? mint : lilac)}
          {path("M134 86 H422 M255 86 V181 H357", call ? sun : line)}
          {label(463, 35, "BILL")}
          {tag(463, 86, i >= 2 && billed ? (hit ? 80 : 95) : "?", mint, 76)}
          {tag(436, 181, call ? "fetch → 95" : "idle", call ? sun : ink, 154)}
          {label(119, 181, i < 3 ? "argument" : "supplier", lilac)}
          {i === 1 && dot(255 + 96 * progress, 87 + 94 * step(t * 2), "?", sun)}
          {i === 2 && (
            <g opacity={1 - progress}>
              {dot(340 - 85 * u, 181 - 58 * progress, 95, sun)}
            </g>
          )}
          {i >= 2 &&
            !billed &&
            (hit
              ? dot(151 + 247 * (i === 2 ? progress : u), 86, 80)
              : dot(
                  336 - 81 * step(t * 4) + 145 * progress,
                  181 - 95 * step((t - 0.22) * 4),
                  95,
                  sun,
                ))}
          {i === 3 && label(258, 134, "×", sun, 32)}
        </>
      );
    }
    case "flow.streams@1": {
      const early = i === 4;
      return (
        <>
          {label(104, 35, "NEXT →")}
          {label(290, 35, early ? "limit 1" : "≥ 5", sun)}
          {label(464, 35, "FIRST", mint)}
          {path("M50 114 H482 M290 114 V190")}
          {i > 0 && path("M290 63 V85 M290 144 V165", sun)}
          {tag(
            464,
            114,
            i === 3 && done ? "7" : early && done ? "empty" : "?",
            mint,
            104,
          )}
          {[9, 7, 2].map((n, k) => {
            const tested = i >= 2 && n === 2,
              chosen = i === 3 && n === 7;
            const a = tested ? (i === 3 ? 1 : step(t * 2)) : 0;
            return (
              <g
                key={n}
                opacity={chosen && done ? 0 : early && n !== 2 ? 0.6 : 1}
              >
                {dot(
                  52 + 57 * k + (tested ? 124 * a : chosen ? 346 * u : 0),
                  114 +
                    (tested ? 79 * (i === 3 ? 1 : step((t - 0.46) * 2.4)) : 0),
                  n,
                  tested ? sun : chosen ? mint : lilac,
                )}
              </g>
            );
          })}
          {label(
            411,
            194,
            early ? "fails ≥ 5" : i >= 2 ? "reject" : "idle",
            sun,
          )}
        </>
      );
    }
    case "flow.creation@1": {
      const valid = i >= 3;
      return (
        <>
          {label(83, 39, "REQUEST")}
          {label(277, 39, "CONSTRUCTOR", lilac)}
          {label(471, 39, "CALLER")}
          {path("M132 114 H438")}
          {tag(83, 114, valid ? "n = 3" : "n = 0", sun)}
          <g opacity={i === 0 ? 0 : i === 1 ? u : 1}>
            <rect
              x="183"
              y="69"
              width="188"
              height="91"
              fill={panel}
              rx="16"
              stroke={lilac}
              strokeDasharray={valid ? "" : "6 5"}
            />
            {label(277, 92, "units", ink)}
            {label(
              277,
              132,
              i === 4 || (i === 3 && done) ? 3 : 0,
              valid ? mint : sun,
              30,
            )}
          </g>
          {tag(469, 114, i === 4 && done ? "p → P" : "—")}
          {i === 2 && (
            <>
              {path("M395 93 l0 42", sun)}
              {label(276, 203, "throws · no return", sun)}
            </>
          )}
          {i === 3 && !done && dot(160 + 114 * u, 130, 3)}
          {i === 4 && !done && dot(310 + 124 * u, 114, "P")}
          {i === 2 && dot(155 + 5 * u, 114 + 70 * u, "!", sun)}
          {i === 1 && label(277, 202, "default value", lilac)}
        </>
      );
    }
    case "flow.balance@1": {
      const n = i === 1 ? 5 - 8 * u : i === 3 ? 5 - 3 * u : i === 4 ? 2 : 5;
      const reject = i === 2 || i === 4;
      return (
        <>
          {label(127, 36, i === 1 ? "RAW WRITE" : "WALLET", lilac)}
          {label(435, 36, "BALANCE")}
          {tag(434, 85, Math.round(n), n < 0 ? sun : mint)}
          {path("M52 151 H498 M220 120 V186", ink)}
          <rect
            x={220 + Math.min(0, n * 46)}
            y="132"
            width={Math.abs(n) * 46}
            height="38"
            rx="5"
            fill={n < 0 ? sun : mint}
          />
          {[-3, 0, 2, 5].map((v) => (
            <g key={v}>{label(220 + 46 * v, 204, v)}</g>
          ))}
          {tag(
            125,
            85,
            i === 0
              ? "start"
              : i === 1
                ? "5 − 8"
                : i === 2
                  ? "spend 8"
                  : "spend 3",
            sun,
            139,
          )}
          {reject ? (
            <g opacity={u}>{label(283, 85, "blocked", sun)}</g>
          ) : (
            i > 0 && path("M218 85 H349 l-10 -8 M349 85 l-10 8", mint)
          )}
        </>
      );
    }
    case "flow.nulls@1": {
      return (
        <>
          {label(94, 29, "paid")}
          {label(271, 29, i === 4 ? "IS NOT TRUE" : "NOT", sun)}
          {label(452, 29, "WHERE", mint)}
          {["TRUE", "FALSE", "NULL"].map((s, k) => {
            const y = 73 + k * 62,
              shown = i > 0 && (k < 2 || i >= 2),
              keep = k === 1 || (i === 4 && k === 2);
            const a =
              i === 1 || (i === 2 && k === 2) || (i === 4 && k === 2) ? u : 1;
            return (
              <g key={s}>
                {label(23, y, "ABC"[k], lilac)}
                {path("M143 " + y + " H401")}
                {tag(94, y, s, k === 2 ? sun : ink)}
                {shown &&
                  tag(
                    94 + 177 * a,
                    y,
                    a > 0.55
                      ? k === 2 && i < 4
                        ? "unknown"
                        : keep
                          ? "TRUE"
                          : "FALSE"
                      : s,
                    k === 2 && i < 4 ? sun : lilac,
                    112,
                  )}
                {i >= 3 && (
                  <g opacity={i === 3 || k === 2 ? u : 1}>
                    {tag(452, y, keep ? "keep" : "drop", keep ? mint : sun)}
                  </g>
                )}
              </g>
            );
          })}
        </>
      );
    }
    case "flow.groups@1": {
      return (
        <>
          {label(73, 28, i === 4 ? "≥ 5" : "ROWS")}
          {label(255, 28, "SHOP")}
          {label(434, 28, i < 3 ? "SUM" : "SUM ≥ 10", mint)}
          {[77, 176].map((y, k) => (
            <g key={y}>
              {path("M131 " + y + " H414")}
              <rect
                x="183"
                y={y - 30}
                width="148"
                height="60"
                fill={panel}
                rx="12"
                stroke={k ? sun : lilac}
              />
              {label(198, y, k ? "B" : "A", k ? sun : lilac)}
              {i >= 2 && (
                <g opacity={i === 2 ? u : 1}>
                  {tag(
                    435,
                    y,
                    k ? "9" : i === 4 && done ? "6" : "10",
                    i >= 3 && (k || (i === 4 && done)) ? sun : mint,
                  )}
                  {i >= 3 &&
                    (k || i === 4) &&
                    path(
                      "M399 " + (y + 23) + " l" + 72 * u + " " + -46 * u,
                      sun,
                    )}
                </g>
              )}
            </g>
          ))}
          {[4, 6, 9].map((n, k) => {
            const a = i === 0 ? 0 : i === 1 ? u : 1;
            return (
              <g key={k} opacity={i === 4 && k === 0 ? 1 - u : 1}>
                {dot(
                  73 + (k === 1 ? 222 : 166) * a,
                  77 + k * 60 - (k === 1 ? 60 : k === 2 ? 21 : 0) * a,
                  n,
                  k === 2 ? sun : lilac,
                )}
              </g>
            );
          })}
          {i === 4 && label(79, 76, "4 out", sun)}
        </>
      );
    }
    case "flow.context@1": {
      const y = i >= 3 ? 90 + 100 * (i === 3 ? u : 1) : 90;
      return (
        <>
          {label(64, 30, "REFS")}
          {label(282, 30, "SESSION", mint)}
          {label(469, 30, "ROW")}
          <rect
            x="177"
            y="52"
            width="206"
            height="92"
            fill={panel}
            rx="14"
            stroke={mint}
          />
          {tag(468, 92, "#7", sun)}
          {label(
            460,
            196,
            (i === 0 ? 0 : i === 4 ? 2 : 1) + " SELECT",
            sun,
            16,
          )}
          {label(48, 77, "a")}
          {label(48, 128, "b")}
          {i > 0 && (
            <>
              {path(
                "M70 77 L" + (258 + 176 * (i === 1 ? 1 - u : 0)) + " " + y,
                lilac,
              )}
              {i >= 2 &&
                path(
                  "M70 128 L" +
                    (70 + 188 * (i === 2 ? u : 1)) +
                    " " +
                    (128 + (y - 128) * (i === 2 ? u : 1)),
                  lilac,
                )}
              {dot(280 + 176 * (i === 1 ? 1 - u : 0), y, "P", lilac)}
            </>
          )}
          {i >= 3 && label(196, 191, "detached", lilac, 17)}
          {i === 4 && (
            <>
              {label(48, 190, "c")}
              {path("M70 190 L135 103 H" + (434 - 176 * u), mint)}
              {dot(456 - 176 * u, 93, "Q")}
            </>
          )}
        </>
      );
    }
    case "flow.flush@1": {
      const a = i === 4 ? step(t * 3) : u,
        b = i === 4 ? step((t - 0.29) * 3) : u;
      const commit = i === 4 && step((t - 0.62) * 3) > 0.9;
      return (
        <>
          {["OBJECT", "WRITER", "READER"].map((s, k) => {
            const x = 96 + k * 176;
            const packed =
              k === 0
                ? i === 1
                  ? done
                  : i === 2 || (i === 4 && a > 0.85)
                : k === 1
                  ? (i === 2 && done) ||
                    (i === 3 && !done) ||
                    (i === 4 && b > 0.85)
                  : commit;
            return (
              <g key={s}>
                {label(x, 36, s, k === 2 ? sun : ink)}
                {path("M" + x + " 78 V186")}
                {tag(
                  x,
                  packed ? 89 : 178,
                  k === 0 && i === 3 ? "closed" : packed ? "packed" : "draft",
                  packed ? mint : lilac,
                  130,
                )}
              </g>
            );
          })}
          {path("M359 61 V213", commit ? mint : sun)}
          {i === 1 && !done && dot(96, 177 - 88 * u, "Δ")}
          {i === 2 && !done && dot(155 + 106 * u, 89, "Δ")}
          {i === 3 && !done && dot(272, 88 + 90 * u, "×", sun)}
          {i === 4 &&
            !commit &&
            dot(96 + 176 * b + 176 * step((t - 0.62) * 3), 89, "Δ")}
          {label(
            357,
            226,
            commit ? "committed" : i === 3 && done ? "rolled back" : "isolated",
            commit ? mint : sun,
            16,
          )}
        </>
      );
    }
  }
}
export function Scene({
  edition,
  i,
  progress,
  still,
}: {
  edition: StudioRef;
  i: number;
  progress: number;
  still: boolean;
}) {
  const visual = draw(edition, i, still ? 1 : progress);
  // Interactive diagrams own their focusable SVG and live history.
  if (visual.type === Architecture) return visual;
  return (
    <svg
      viewBox="0 0 544 246"
      role="img"
      className="trace-scene"
      aria-label={stories[edition][i].en}
    >
      {visual}
    </svg>
  );
}
