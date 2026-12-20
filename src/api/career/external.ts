import {architectureBriefs} from "./architectureCases.js";
import {machineBriefs} from "./machineCases.js";
// Private edition 1. The journal stores the concept and decision index, never the solution.
import type { Case } from "./defenses.js";
type Brief = Omit<Case, "branches"> & {
  mode: "Online assessment" | "Machine coding" | "System design";
  acceptance: string[];
  options: [string, string][];
  change: string;
  reference?:string;
  runHint?: string;
  changeHint: string;
  comparison: string;
};
export const briefs: Record<string, Brief> = {
  "dsa:prefix": {
    mode: "Online assessment",
    area: "OA · Balanced audit windows",
    stem: "Implement countZero(deltas). Count nonempty contiguous windows with total zero in up to 200,000 signed integer adjustments of magnitude at most 10⁹. Return an exact integer. Target O(n log n) time or better and O(n) space.",
    acceptance: [
      "Clarify whether overlapping windows count. They do, with a separate contribution for each pair of boundaries.",
      "[] → 0. [3, −3, 0] → 3. Do not mutate the input.",
      "Test an all-zero feed at the maximum size. Explain the width of both the accumulator and the answer.",
    ],
    hint: "Write the running total at every boundary, including before the first element. When do two boundaries cancel?",
    options: [
      [
        "Count earlier occurrences of each running total",
        "With the empty prefix counted once, add the frequency of the current sum before inserting it. Expected linear time with hashing. For 200,000 zeros the count is 20,000,100,000.",
      ],
      [
        "Shrink a sliding window whenever its sum becomes positive",
        "On [3, −3] this drops 3 before cancellation. Negative values invalidate the monotone shrink rule.",
      ],
      [
        "Sort a copy of all prefix totals and count equal pairs",
        "Include the empty prefix. Each group of k equal totals contributes k(k−1)/2. Sorting takes O(n log n). Use wide arithmetic for sums and products.",
      ],
    ],
    miss: 1,
    change:
      "The caller supplies an integer limit L ≥ 0. Count only windows of length at most L, keeping the time bound. [0, 0, 0] with L = 2 must give 5. Include L = 0 in your tests.",
    changeHint:
      "At right boundary j, which older prefix indices still qualify?",
    comparison:
      "Maintain counts for prefix indices max(0,j−L) through j−1. Add j−1, evict j−L−1 if present, then query prefix[j]. This also works for L = 0. Alternatively group indices by sum and count nearby pairs with two pointers.",
    repair:
      "Draw prefix indices 0 through 3 for three zeros and cross out expired boundaries for L = 2.",
  },
  "dsa:intervals": {
    mode: "Online assessment",
    area: "OA · Dispatch capacity",
    stem: "Implement peak(trips) for up to 200,000 unordered half-open intervals [start,end) with integer 0 ≤ start < end ≤ 10⁹. Return the minimum simultaneous drivers needed if each trip uses one and transfers are instantaneous. Target O(n log n) time and O(n) space.",
    acceptance: [
      "Clarify handoffs. The same driver can finish and start at the same tick.",
      "[] → 0. [(0,3),(3,5)] → 1. Adding (1,4) raises the peak to 2.",
      "Count repeated trips separately. Test nesting and many simultaneous starts without iterating over all ticks.",
    ],
    hint: "Compare occupancy just before and after tick 3 in the handoff example.",
    options: [
      [
        "Count all arrivals before releasing departures at the same tick",
        "Touching trips would occupy two drivers at the handoff even though one suffices.",
      ],
      [
        "Group signed changes at each tick and scan in time order",
        "Add +1 at the start and −1 at the end. Apply each tick’s net change before taking the peak. Sorting occupied ticks dominates.",
      ],
      [
        "Process trips by start and expire every finished trip from a min-heap",
        "Pop end times ≤ the next start, then push the new end. Maximum heap size is the peak. Each trip enters and leaves at most once.",
      ],
    ],
    miss: 0,
    change:
      "Each trip now requires 1 to 100,000 drivers together. Return both peak demand and its earliest tick, or (0,null) if empty. [(0,3,2),(3,5,4),(1,4,2)] → (6,3). Keep the same complexity.",
    changeHint:
      "Can you represent a demand of 100,000 without inserting 100,000 records?",
    comparison:
      "Use signed weights at endpoints and a wide running sum up to 20 billion. Compare only after grouping a tick and replace the recorded tick on strict increases. A heap of (end,weight) with a running load also works.",
    repair:
      "Trace departures and arrivals together at tick 3. Add an equal later peak to check the earliest tie.",
  },
  "lld:reservation": {
    mode: "Machine coding",
    area: "Machine coding · Equipment holds",
    lab: "counter",
    stem: "In a fresh local repository implement a thread-safe, in-memory equipment desk with hold(item,user,now), confirm(token,now) and an injectable token source. Use a single process, nonempty identifiers and integer seconds. For each item, time is nondecreasing in serialized order. Separate storage from policy and include a runnable test suite and short README.",
    acceptance: [
      "Hold a free item for 30 seconds with a fresh unique token. Return Busy while held or confirmed. A hold is live strictly before expiry. Confirming a live token returns Booked and makes the item permanently unavailable.",
      "An unknown, expired or replaced token returns Invalid. Repeating a successful confirmation returns Booked. Token lookups must identify their item. No background cleanup is required.",
      "At t=10 hold X, at 39 expect Busy, at 40 allow a new token. The old token must fail. Race two holds at the same time and assert exactly one winner.",
    ],
    hint: "Find the instant a free item becomes held. What prevents two callers from both seeing free?",
    options: [
      [
        "Guard lookup, expiry and transition with one shared lock",
        "A coarse lock serializes all decisions and token indexing. It simplifies the proof at the cost of independent item throughput.",
      ],
      [
        "Serialize transitions per item with a safe shared token index",
        "Use stable per-item locks and a thread-safe index. Publish the unique token before returning and revalidate it against current item state under the same lock.",
      ],
      [
        "Read from a concurrent map, then put a hold without checking again",
        "Two callers can read free before either put. Individual map operations cannot protect a compound transition.",
      ],
    ],
    miss: 2,
    change:
      "Add cancel(token,now) for live holds. It returns Released once and Invalid otherwise. Confirm and cancel may race at the same tick. A booked item cannot be released. Test both serial orders and stale cancellation after a new hold.",
    changeHint:
      "Check the current token and state together in the same transition used by confirmation.",
    comparison:
      "Serialize cancel with confirm and validate live state plus token identity before releasing. If cancel wins, confirm returns Invalid. If confirm wins, cancel returns Invalid. A repeated stale cancellation cannot free a successor. Test both orders with controllable barriers and fixed time.",
    repair:
      "Write the state table at seconds 39 and 40 and argue which transition wins a confirm versus cancel race.",
  },
  "spring:idempotency": {
    mode: "Machine coding",
    area: "Machine coding · Credit receipts",
    lab: "replay",
    stem: "Build a local repository with a service and storage adapter for credit(account,key,cents). Start each account at zero. Use positive integer cents ≤ 10⁶ and nonempty case-sensitive IDs. Support concurrent callers in one process and up to 100,000 calls. Include deterministic tests and README instructions. Persistence across restart is optional in this version.",
    acceptance: [
      "The first valid (account,key) increases the balance and returns a receipt containing the balance at that point. Repeating it with the same amount returns the original receipt even after later credits.",
      "A different amount on a used key returns Conflict with no balance change. Invalid input returns Invalid without reserving the key. The same key on another account is independent.",
      "A/k/4 → 4, A/j/3 → 7, A/k/4 → 4, A/k/5 → Conflict. Race two identical requests, then verify a single increment. Choose a numeric type for the maximum balance.",
    ],
    hint: "Distinguish current account state from the original outcome of a command. What must change together?",
    options: [
      [
        "Lock each account and retain its amount and receipt by key",
        "Use a stable lock per account. Serialize validation, receipt lookup, balance and receipt change. In-memory receipts disappear on restart. The maximum balance needs wide arithmetic.",
      ],
      [
        "Store only the latest balance and a set of seen keys",
        "After A/j/3 the current balance is 7 but the first receipt says 4. A set also cannot detect an amount conflict.",
      ],
      [
        "Use one transaction with account serialization and unique account/key receipts",
        "Lock or atomically create the account row before lookup. Record amount and resulting balance in the same transaction as the update. Resolve a duplicate against its saved receipt.",
      ],
    ],
    miss: 1,
    change:
      "The service must now tolerate a restart after a committed credit but before the caller receives a reply. Implement a durable adapter. Restart with the same store, retry the original key and show that the balance and original receipt survive. Include a failure before commit.",
    changeHint:
      "Consider both possible outcomes of losing the response. Can either leave a balance without the corresponding receipt?",
    comparison:
      "Persist the receipt, amount and balance atomically before replying. On restart reconcile by account and key. Rollback before commit leaves neither effect, while replay after commit returns the stored receipt. A durable append-only command log with serialized replay and duplicate checks can also work.",
    repair:
      "Sketch a retry before and after commit, then specify one restart test that checks the original receipt as well as the balance.",
  },
  "lld:requirements": {
    mode:"Machine coding", area:"Machine coding · Field kit reservations",
    stem:"Two repair depots E and W draw from one warehouse. A kit uses two CABLE and one SENSOR. A technician may retry after a lost response. Design the storage, isolation and retry protocol yourself. Use a trusted depot principal, Spring and a disposable PostgreSQL database. Lock a design, then implement outside CareerOS. Keep time for a customer change.",
    acceptance:[
      "Model shared stock and durable depot reservations. Supply migrations, constraints and a reset fixture with CABLE 6 and SENSOR 2. Explain what survives a restart.",
      "POST /kits/{key} with JSON { \"units\": 1 }. Keys use 1–16 uppercase ASCII letters or digits. Units must be integers 1–10. Reject 0 or bad-key with 400, leaving no claim. Return 201 and {key, units, state: HELD} on success.",
      "From reset, E/A × 1 leaves 4 and 1. GET /kits/A returns 200 with that record for E and 404 for W. Replay after restart returns 200 without consumption. E/A × 2 returns 409. W/A × 1 succeeds independently.",
      "Reset. Request three kits. Return 409 and leave both counts and identity reusable. Retry that key for one. Race two distinct keys for the last kit. Expect one 201, one 409 and stock 2 and 0.",
      "Race identical requests from reset. Expect one 201, one 200 and one debit. Report your interleaving, actual statuses, final SQL rows and any failing case.",
      "Review each dimension as demonstrated, partial or missing against a test or trace. Cover ownership and API semantics, atomicity under contention, reproducible tests and migration safety, then explain one throughput trade-off. A happy path alone cannot demonstrate race safety."
    ],
    hint:"Which two depots can legally reuse a key? Which rows do they still share?",
    runHint:"Pause one transaction between component writes. Force the second component to fail, then inspect both quantities and the key from a fresh connection.",
    options:[
      ["Conditional writes in a transaction","Guard each decrement and roll back the whole claim on a miss. Ek part kam hai toh poora kit release karo."],
      ["Check availability, then save the computed balances without coordination","Two readers can spend the same stock. Dono ko last kit dikhi, par dono ko mil nahi sakti."],
      ["Lock component rows before deciding","Lock in stable order and also serialize duplicate keys. Stock ka lock aur request ki pehchaan alag problems hain."]
    ],miss:1,
    change:"Dispatch now allows cancellation. Add owner-only DELETE /kits/{key}. Unknown or foreign keys return 404. Race two cancels of the same hold. Both return 200 CANCELLED and stock returns to 6 and 2 exactly once. GET and an identical POST retry must return 200 CANCELLED without rebooking. Report the migration, concurrency proof and test results.",
    changeHint:"What durable fact distinguishes an unknown key from a cancelled reservation?",
    comparison:"Keep the key. Credit components only on a committed HELD to CANCELLED transition. Replaying returns current state. Cancel do baar aaye toh jawab dono ko do, stock sirf pehli baar wapas rakho.",
    repair:"Trace a timeout immediately after commit and show the rows observed by each retry."
  },
  ...machineBriefs,
  ...architectureBriefs,
};
export const externalCases = Object.entries(briefs).map(([key, c]) => ({
  key,
  area: c.area,
  mode: c.mode,
}));
export function externalCase(key: string): Case {
  const b = briefs[key];
  const option = (i: number): Case["branches"][number] => [
    b.options[i][0],
    b.options[i][1],
    b.change,
    b.changeHint,
    b.comparison,
  ];
  return { ...b, branches: [option(0), option(1), option(2)] };
}

import { testResults, type State, type WorkReport } from "./contract.js";
import { resolveLink } from "./studio.js";
import { reportOptions, mistakeCategories } from "../attempt.js";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { object } from "../tutor/contract.js";

export function validWork(s: State, w: unknown): w is WorkReport {
  if (
    !object(w) ||
    Object.keys(w).length !== 6 ||
    typeof w.ref !== "string" ||
    w.ref.length > 150 ||
    (w.ref !== "" && !/^[a-zA-Z0-9][a-zA-Z0-9._ -]*$/.test(w.ref)) ||
    typeof w.implementation !== "string" ||
    ![...reportOptions.implementation, ""].includes(w.implementation) ||
    typeof w.edgeCases !== "string" ||
    ![...reportOptions.edgeCases, ""].includes(w.edgeCases) ||
    !testResults.some((x) => x === w.outcome) ||
    typeof w.mistake !== "string" ||
    (w.mistake !== "" && !Object.hasOwn(mistakeCategories, w.mistake))
  )
    return false;
  const l = w.citation;
  if (l === null) return true;
  if (
    !object(l) ||
    Object.keys(l).length !== 4 ||
    !uuid(l.project) ||
    !uuid(l.stage) ||
    !uuid(l.artifact) ||
    !uuid(l.version)
  )
    return false;
  const p = s.studios?.[l.project];
  return (
    !!p &&
    s.items.some(
      (i) => i.id === l.project && i.kind === "project" && !i.archived,
    ) &&
    resolveLink(p, { stage: l.stage, artifact: l.artifact, version: l.version })
      .state === "Current"
  );
}

export function workReasons(work: WorkReport) {
  const issue = work.mistake && mistakeCategories[work.mistake];
  return [
    work.outcome !== "Tests passed" && work.outcome + ".",
    work.implementation === "Blocked" && "Implementation blocked.",
    work.edgeCases &&
      work.edgeCases !== "Checked relevant cases" &&
      work.edgeCases + ".",
    issue && issue[0] + ". " + issue[1],
  ]
    .filter(Boolean)
    .join(" ");
}
