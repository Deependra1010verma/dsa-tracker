import { frontendRecovery } from "./frontendRecovery.js";
import { designRecovery } from "./designRecovery.js";
import { systemsRecovery } from "./systemsRecovery.js";
import { springRecovery } from "./springRecovery.js";
import { persistenceRecovery } from "./persistenceRecovery.js";
import { sqlRecoveryCases } from "./sqlRecovery.js";
import { runtimeCase } from "./runtimeCases.js";
import { advancedCase } from "./advancedCases.js";
import { foundationCases } from "./foundationCases.js";
import { hasRecovery, recoveryWait, type Stage } from "./assessmentPolicy.js";
import { delay, type Pilot } from "./javaPilot.js";

type Choice = [string, string, string];
const question = (
  stem: string,
  outcomes: Choice,
  mechanisms: Choice,
  key: [number, number],
  detail: string,
) => ({ prompt: { question: stem, outcomes, mechanisms }, key, detail, hints: ["", "", ""] });

// Server-only. Each stage changes the operation or the evidence needed for the decision.
const banks: Record<string, ReturnType<typeof question>[]> = {
  "flow.copies@1": [
    question(
      "Two names reach the same int array. One name is reassigned to a new empty array. Can the other still read the old values?",
      ["Yes", "No", "Only after a clone"],
      [
        "Every assignment changes both names",
        "Reassignment changes one variable",
        "New arrays overwrite old storage",
      ],
      [0, 1],
      "Only the reassigned name changes. The other reference still reaches the old array.",
    ),
    question(
      "A function returns an input array after changing its first slot. The caller ignores the return. Does the change survive?",
      ["No", "Yes", "Only for a static field"],
      [
        "Ignored returns undo writes",
        "Arrays travel by deep copy",
        "The function wrote through a copied reference",
      ],
      [1, 2],
      "The returned value is discarded. The mutation already reached the shared array.",
    ),
    question(
      "Two requests clone the outer array of the same nested matrix. Can an edit to a row be seen through the other outer array?",
      ["Never", "Only if both replace the row", "Yes"],
      [
        "Both copies can still reach the same row",
        "An outer clone recursively copies rows",
        "Arrays copy only their length",
      ],
      [2, 0],
      "The outer copies are separate. The row references still reach the same mutable rows.",
    ),
  ],
  "flow.bounds@1": [
    question(
      "An importer receives a nonempty List<? extends Number>. Can it safely append a Double through that reference?",
      ["No", "Yes", "Only when the list is empty"],
      [
        "The element type may be Integer",
        "A read proves the write type",
        "List size determines the type",
      ],
      [0, 0],
      "The unknown element type may be narrower than Double. Read as Number.",
    ),
    question(
      "A helper writes Integer values to List<? super Integer>. What type can a caller always read without a cast?",
      ["Integer", "Number", "Object"],
      [
        "super promises exact type",
        "The backing list may hold arbitrary Objects",
        "Every list element is numeric",
      ],
      [2, 1],
      "The lower bound admits Integer writes. Existing elements are only guaranteed to be Objects.",
    ),
    question(
      "Transfer from a List<Integer> to a List<Number> without mutating the source. Which pair works for a generic method with T = Integer?",
      [
        "List<? super T> source, List<? extends T> target",
        "List<? extends T> source, List<? super T> target",
        "List<T> for both",
      ],
      [
        "Read a T from the source and admit it at the target",
        "The lists must have exactly the same declared type",
        "Variance changes runtime element types",
      ],
      [1, 0],
      "The source produces T and the destination consumes T. The same T connects those roles.",
    ),
  ],
  "flow.generated@1": [
    question(
      "An import obtains a PostgreSQL sequence value and fails validation before inserting. Can the next successful import skip that value?",
      ["No", "Yes", "Only if it reads a deleted row"],
      [
        "Sequence allocation is separate from row insertion",
        "Unique constraints restore counters",
        "A missing ID proves deletion",
      ],
      [1, 0],
      "A sequence may allocate values that never identify committed rows.",
    ),
    question(
      "Receipts 20 and 22 are present. An operator wants to count successful orders by subtracting their IDs. Is the inference valid?",
      ["Only if both are recent", "Yes", "No"],
      [
        "IDs are guaranteed gapless",
        "Sequence values are identifiers, not a commit count",
        "Every gap marks a revoked transaction",
      ],
      [2, 1],
      "Count committed records or recorded outcomes. Allocation can leave gaps for several reasons.",
    ),
    question(
      "A service switches from a database sequence to supplied UUIDs. Does the availability of an ID before commit prove a durable receipt now?",
      ["No", "Yes", "Only after logging the UUID"],
      [
        "An identifier and transaction outcome are separate",
        "UUID creation commits storage",
        "The ID controls isolation",
      ],
      [0, 0],
      "The ID can exist before storage. Verify durable state separately.",
    ),
  ],
  "flow.frontendHttpCache@1": [
    question(
      "A stored private GET response is stale and has an ETag. Which request lets the server validate that representation?",
      [
        "A conditional GET using If-None-Match",
        "A POST with the cached body",
        "A GET with a new query cursor",
      ],
      [
        "The validator identifies the stored representation",
        "The cursor determines freshness",
        "Only a full body can be checked",
      ],
      [0, 0],
      "The client can send the stored validator and reuse the representation if validation succeeds.",
    ),
    question(
      "A conditional GET receives 304 for the stored representation. Where do the bytes displayed to the user come from?",
      ["The new 304 body", "The stored response", "A DNS cache"],
      [
        "304 sends an updated payload",
        "The server confirmed the representation can be reused",
        "DNS stores HTTP payloads",
      ],
      [1, 1],
      "A 304 validates the stored response. The cache reuses its body and can update metadata.",
    ),
    question(
      "A cache has a fresh English response with Vary: Accept-Language. Can it reuse that alone for a French request?",
      ["Yes because it is fresh", "Yes after refreshing React state", "No"],
      [
        "Freshness overrides variant selection",
        "Client state controls HTTP cache variants",
        "The relevant request headers must match the stored variant",
      ],
      [2, 2],
      "Check representation selection before freshness. A fresh response can still be the wrong variant.",
    ),
    question(
      "A French GET revalidates with an old ETag. The French data changed. Should the server return 304 just because the URI is unchanged?",
      ["No", "Yes", "Only because the response is private"],
      [
        "Validation compares the selected representation",
        "A URI implies constant content",
        "Private means unchanged",
      ],
      [0, 0],
      "A changed selected representation needs a fresh response body, even at the same URI.",
    ),
  ],
  "flow.redo@1": [
    question(
      "A durable commit record exists. The affected heap page was not written before a crash. Which evidence lets recovery restore the committed update?",
      ["An intact required WAL range", "A cached HTTP response", "The previous heap page alone"],
      [
        "Redo reapplies logged changes",
        "All dirty pages are forced at commit",
        "Every commit triggers a backup",
      ],
      [0, 0],
      "Required WAL can replay changes missing from the persisted page.",
    ),
    question(
      "A client got success with asynchronous commit immediately before power loss. What would invalidate the claim that every acknowledgement survived?",
      [
        "The cache timed out",
        "Its commit record had not reached durable storage",
        "The heap page was older than its backup",
      ],
      [
        "Async commit can acknowledge before durable WAL",
        "A cached response controls WAL",
        "Dirty heap pages always imply lost transactions",
      ],
      [1, 0],
      "With asynchronous commit, acknowledgement can precede a durable commit record.",
    ),
    question(
      "Restore a valid earlier base backup. An essential WAL segment before the target is missing. Can a later segment alone establish all intermediate updates?",
      ["Yes", "Only if its filename is newer", "No"],
      [
        "The replay interval must be complete",
        "Segment names encode all changes",
        "Only the last segment is ever needed",
      ],
      [2, 0],
      "Recovery requires the needed sequence of log records. Check continuity before claiming the target was reached.",
    ),
  ],
  "flow.frontendResponsive@1": [
    question(
      "A wide window contains a 280 px sidebar holding a two-column form. Why can fields overflow although the viewport breakpoint selected two columns?",
      [
        "The actual container is narrow",
        "The viewport is necessarily below the breakpoint",
        "HTML forbids wrapping",
      ],
      [
        "A layout must fit its own containing block",
        "Viewport width is local to each form",
        "The status label chooses the track",
      ],
      [0, 0],
      "Sidebar chhoti hai, chahe window badi ho. Layout ko sidebar ki available width mein fit hona hai.",
    ),
    question(
      "A grid's fraction-sized columns overflow only for a long unbroken ID. What should a repair address?",
      [
        "Only the viewport breakpoint",
        "The minimum track size and where the ID can wrap",
        "The component key",
      ],
      [
        "Intrinsic size can constrain shrinking",
        "Fractional tracks always fit any content",
        "Keys set CSS width",
      ],
      [1, 0],
      "Track ko shrink karne do aur ID ko wrap karo. Sirf breakpoint badalne se issue doosri jagah aa sakta hai.",
    ),
    question(
      "One form fits its page but fails when embedded in a narrow card on that same page. What measurement would better guide a layout switch?",
      ["Average device width", "Number of form inputs", "Width available to the component"],
      [
        "Embedding changes available layout space independently of viewport",
        "Number of inputs controls CSS pixel size",
        "The viewport always equals the component width",
      ],
      [2, 0],
      "Card ke andar ki width measure karo. Wahi decide karti hai ki controls paas paas fit honge ya stack karne chahiye.",
    ),
  ],
  "flow.lldErrors@1": [
    question(
      "A ticket provider can commit before a transport error. Should the caller treat that error as a confirmed refusal?",
      ["Yes", "No", "Only for short timeouts"],
      [
        "The caller could not observe the outcome",
        "Timeout rolls back the provider",
        "A quick failure cannot follow a write",
      ],
      [1, 0],
      "Reply kho gaya toh outcome unknown hai. Purani request ka status verify karo.",
    ),
    question(
      "The provider responds declined before allocating. What can the client now report with certainty?",
      ["A committed allocation", "Unknown pending replay", "A confirmed refusal"],
      ["The outcome is explicitly known", "Every negative status is ambiguous", "Decline means commit"],
      [2, 0],
      "Provider ne seedha refusal diya. Is case mein nayi booking offer kar sakte ho.",
    ),
    question(
      "A charge reply was lost, but an authoritative lookup finds the same operation committed. What should a retry do?",
      ["Return the saved outcome", "Charge again unconditionally", "Report a decline"],
      [
        "The operation already has a durable result",
        "Network failure cancels the original",
        "A retry must always be a new charge",
      ],
      [0, 0],
      "Same operation ka result mil gaya. Naya charge banaye bina wahi result dikhao.",
    ),
  ],
  "flow.frontendDebugging@1": [
    question(
      "A toast says Saved after a patch, but a new session reads the old amount. What evidence would show the repair works?",
      [
        "The toast stays longer",
        "An independent fresh read and a correct display",
        "The request spinner disappears",
      ],
      [
        "The committed state and the UI need separate checks",
        "Toast timing controls storage",
        "One paint proves the write",
      ],
      [1, 0],
      "Verify the committed value independently, then check what the UI shows.",
    ),
    question(
      "After two edits, the last response says 4 but a fresh read returns 7, as required. Which boundary still needs diagnosis if the screen shows 4?",
      [
        "Persistent commit order necessarily failed",
        "TLS necessarily failed",
        "Presentation accepted an ineligible response",
      ],
      [
        "Fresh state and shown state provide different evidence",
        "The newest arrival always represents newest state",
        "HTTP decides React state ownership",
      ],
      [2, 0],
      "Correlate responses with the edit that owns the current view.",
    ),
    question(
      "A fix changes the displayed quantity correctly, but an intentional reload restores the earlier value. Which regression assertion is missing?",
      [
        "An independent check of stored state after reload",
        "A color assertion",
        "A screenshot before save",
      ],
      [
        "The first screen might only reflect local state",
        "Reload never uses persisted data",
        "Styles determine durability",
      ],
      [0, 0],
      "Test both the visible change and its durable outcome.",
    ),
  ],
};
const recall: Record<string, ReturnType<typeof question>> = {
  "flow.copies@1": question(
    "Two functions receive the same array. One increments its first element and the other replaces only its parameter. Which changes the caller's original data?",
    ["Both", "Only the increment", "Only the replacement"],
    [
      "A slot write affects the shared object but reassignment is local",
      "Both functions receive cloned storage",
      "Passing a reference passes the variable itself",
    ],
    [1, 0],
    "Follow the references. Writing through the reference changes the object. Replacing a parameter does not.",
  ),
  "flow.bounds@1": question(
    "An audit accepts List<? extends Number> and only sums doubleValue(). Should callers need to copy an immutable List<Long> before passing it?",
    ["No", "Yes", "Only if it contains two elements"],
    [
      "The read bound already admits Long",
      "Immutable collections have no element types",
      "A wildcard requires a mutable copy",
    ],
    [0, 0],
    "The method consumes Number values by reading. It does not need to write into the caller's list.",
  ),
  "flow.generated@1": question(
    "A teammate proposes retrying a failed insert until it reuses the same generated numeric identifier. Is that a safe replay identity?",
    ["Yes", "No", "Only with sequence caching"],
    [
      "Allocation and retry identity are independent",
      "Failed inserts rewind all sequences",
      "The sequence is scoped to the request",
    ],
    [1, 0],
    "Use a stable business or operation key for retries. A new attempt may allocate a different ID.",
  ),
  "flow.frontendHttpCache@1": question(
    "A GET cache holds one response selected by Accept-Encoding. The client now declines that encoding. Does an unexpired age alone justify reuse?",
    ["Yes", "Only if the response is private", "No"],
    [
      "Freshness does not make an incompatible variant acceptable",
      "Private caches ignore variant selection",
      "Age is a media negotiation policy",
    ],
    [2, 0],
    "Validate representation selection separately from age.",
  ),
  "flow.redo@1": question(
    "After a crash, a heap page shows a changed balance written before the crash. The log shows that its transaction did not commit. Is the changed balance a committed result?",
    ["Yes", "No", "Only if the page metadata is new"],
    [
      "Durable bytes do not establish transaction visibility",
      "Every page flush commits its transaction",
      "The newest physical page is always visible",
    ],
    [1, 0],
    "Page data and transaction outcome are separate. An uncommitted row version is not a committed result.",
  ),
  "flow.frontendResponsive@1": question(
    "A card must render controls on one line only when their combined minimum widths plus the gap fit. The minimums total 280 px and the gap is 24 px. The card has 300 px. What should the layout choose?",
    ["One line", "Stack the controls", "Use wider padding"],
    [
      "The combined 304 px requirement exceeds 300 px",
      "Gaps do not use space",
      "Viewport width fixes the gap",
    ],
    [1, 0],
    "Minimum widths aur gap mila kar 304 px chahiye. 300 px mein controls stack karo.",
  ),
  "flow.lldErrors@1": question(
    "A status service is temporarily unavailable after an operation times out. What can support tell the customer now?",
    ["The action failed permanently", "The action succeeded", "The outcome is pending verification"],
    [
      "An unavailable observer provides no definitive operation outcome",
      "Every timeout undoes work",
      "Calling the status API commits work",
    ],
    [2, 0],
    "Status nahi mila, isliye outcome abhi unknown hai. Safe next check aur update ka time batao.",
  ),
  "flow.frontendDebugging@1": question(
    "Two devices show different revisions. A request log has a success status, but omits the operation ID. What identifies whether that success belongs to the missing edit?",
    [
      "The timestamp alone",
      "A matching operation ID and a read of its persisted result",
      "Which device shows the newest spinner",
    ],
    [
      "Correlation connects the observation to the intended edit",
      "An unrelated success verifies all edits",
      "The spinner is a receipt",
    ],
    [1, 0],
    "Match the edit to its request and authoritative result before diagnosing the presentation.",
  ),
};
export function revisedCase(ref: string, stage: Stage) {
  const advanced = runtimeCase(ref,stage) ?? advancedCase(ref,stage);
  if (advanced) return advanced;
  const casesForFoundation = foundationCases[ref];
  if (casesForFoundation)
    return casesForFoundation[stage === "initial" ? 0 : stage === "repair" ? 1 : stage === "reassessment" ? 2 : stage === "delayed" ? 3 : 4];
  const persistence = systemsRecovery(ref, stage) ?? (stage !== "initial" && (persistenceRecovery(ref, stage) ?? springRecovery(ref, stage) ?? designRecovery(ref, stage) ?? frontendRecovery(ref, stage)));
  if (persistence) return persistence;
  const sql = sqlRecoveryCases[ref as keyof typeof sqlRecoveryCases];
  if (sql && stage !== "initial")
    return sql[stage === "repair" ? 0 : stage === "reassessment" ? 1 : stage === "delayed" ? 2 : 3];
  if (stage === "retention") return recall[ref];
  const cases = banks[ref];
  if (!cases) return;
  return cases[stage === "repair" ? 0 : stage === "reassessment" ? 1 : stage === "initial" ? 3 : 2];
}
export function recoveryDue(ref: string, pilot: Pilot | undefined) {
  if (!pilot || !hasRecovery(ref) || !pilot.delayed || !pilot.repair) return;
  return Math.max(Date.parse(pilot.repair.at), Date.parse(pilot.delayed.at)) + recoveryWait;
}
export function retentionDue(pilot: Pilot | undefined) {
  return pilot?.reassessment ? Date.parse(pilot.reassessment.at) + delay : undefined;
}
