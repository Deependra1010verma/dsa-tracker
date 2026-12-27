import { assessedSkill, caseVersion, type Stage } from "./assessmentPolicy.js";
import { recoveryDue, retentionDue, revisedCase } from "./reassessment.js";
import {productionChecks} from "./productionFeedback.js";
import {probes} from "./repairFeedback.js";
import {repairTopic} from "./javaPilot.js";
import {flowChecks} from "./flowFeedback.js";
// Server only. Neither the key nor a breakdown is returned for an unanswered case.
import type { Progress } from "./contract.js";
import {
  delay,
  type CaseFile,
  type TransferRef,
  type Prompt,
} from "./javaPilot.js";

function item(
  question: string,
  outcomes: string[],
  mechanisms: string[],
  key: [number, number],
  detail: string,
  hints: [string, string, string],
) {
  return {
    prompt: { question, outcomes, mechanisms } satisfies Prompt,
    key,
    detail,
    hints,
  };
}
const bank = {
  ...flowChecks,
  ...productionChecks,
  "java.alias@1": {
    initial: item(
      "A codec receives two distinct byte arrays x={3} and y={8}. Calling patch(x,y) runs the following body. Which bytes does the caller see in x and y afterwards?\nbyte[] t = a; a = b; b = t; a[0]++;",
      ["9 and 3", "3 and 9", "3 and 8"],
      [
        "The swap updates the caller’s variables",
        "Arrays become private clones on entry",
        "The last write follows the new local binding",
      ],
      [1, 2],
      "The local swap leaves both caller bindings intact. After the swap a reaches y, so its first byte becomes 9.",
      [
        "Trace the caller names separately from the parameters.",
        "Count allocations at method entry.",
        "Draw the final edge from a before applying ++.",
      ],
    ),
    delayed: item(
      "A cache starts with a single mutable Job j with priority 2. Job[] queue={j}; Job old=queue[0]; queue[0]=new Job(5); old.priority++; What do j and queue[0] report?",
      ["3 and 5", "2 and 6", "3 and 3"],
      [
        "Replacing a slot updates previous readers",
        "The slot and old hold separate reference values",
        "Copying the array element clones the job",
      ],
      [0, 1],
      "Replacing a slot leaves old pointing to j. The increment reaches that original job alone.",
      [
        "Draw the slot as a variable.",
        "Label both Job identities.",
        "Look for the only new Job in the update.",
      ],
    ),
  },
  "java.snapshot@1": {
    initial: item(
      "A key vault clones its input on entry. It uses the generated accessor. After creation a client executes key.bytes()[0]=0. What happens to the vault key?\nrecord Key(byte[] bytes) {\n  Key { bytes = bytes.clone(); }\n}",
      [
        "Only the original input changes",
        "Neither changes",
        "Only the stored bytes change",
      ],
      [
        "The generated accessor returns the field value",
        "A record clones arrays on every read",
        "The constructor clone shares its primitive slots",
      ],
      [2, 0],
      "The constructor owns separate array storage, but the generated accessor hands out a reference to that storage. Clone on return too, or expose a value operation.",
      [
        "Test the exit boundary separately.",
        "Inspect what a generated accessor returns.",
        "Compare primitive slots with mutable elements.",
      ],
    ),
    delayed: item(
      "A shipping API stores Map.copyOf(prices) where each value is a mutable Quote. The supplier changes a shared Quote, then clears its original map. What survives in the API?",
      [
        "An empty map",
        "The entry with the new price",
        "The entry with the old price",
      ],
      [
        "Map.copyOf freezes values recursively",
        "The supplier still controls membership",
        "The map snapshots entries but shares value identities",
      ],
      [1, 2],
      "Clearing the supplier map cannot change membership. The stored reference still reaches the edited Quote.",
      [
        "Separate value identity from map structure.",
        "Contrast a live view with a snapshot.",
        "Mark which object receives each mutation.",
      ],
    ),
  },
  "java.publish@1": {
    initial: item(
      "A one-shot startup writes volatile online=true, THEN assigns ordinary port=8080. Another thread reads online as true and immediately reads port. Initial port is 0. No other writers. Which values are allowed?",
      ["0 or 8080", "Only 8080", "Only 0"],
      [
        "Volatile makes the entire startup indivisible",
        "The signal orders earlier writes, not later ones",
        "An ordinary field always stays stale",
      ],
      [0, 1],
      "The port write follows the signal. It can occur before or after the reader gets the port. Assign the payload before publishing the signal.",
      [
        "Separate visibility from exclusion.",
        "Put the writes on either side of the signal.",
        "Construct two schedules without assuming stale data.",
      ],
    ),
    delayed: item(
      "A worker sets a plain result to 7 and terminates. The controller started it and returns normally from its untimed join() before reading result. Initially 0, no other writes. What is guaranteed?",
      ["0", "Either value", "7"],
      [
        "Termination detected by join orders the worker’s actions",
        "Plain fields never cross threads safely",
        "Starting a thread orders its completion before the caller resumes",
      ],
      [2, 0],
      "Successful join observes termination. The worker’s actions happen-before the reading thread continues after join.",
      [
        "Trace the termination edge.",
        "Find the synchronization action outside the field.",
        "Distinguish start from completion.",
      ],
    ),
  },
  "java.reserve@1": {
    initial: item(
      "Two downloaders each run this once against the same AtomicInteger with one credit. Both finish. What is the lowest possible final balance?\nif (credits.get() > 0) credits.decrementAndGet();",
      ["0", "−1", "1"],
      [
        "Atomic calls lock the entire if statement",
        "One decrement must be lost",
        "Both checks may pass before either decrement",
      ],
      [1, 2],
      "Both reads can observe one. Each decrement is atomic and both take effect. Combine the check and change in a conditional atomic update or one shared critical section.",
      [
        "Mark the boundary of each atomic operation.",
        "Separate a lost write from a stale decision.",
        "Schedule the two checks first.",
      ],
    ),
    delayed: item(
      "Two handlers record a unique ID in a concurrent set, initially empty. Both call if (!seen.contains(id)) { seen.add(id); send(); }. No exceptions. How many sends are possible?",
      ["One or two", "Exactly one", "Exactly two"],
      [
        "A failed add automatically skips send",
        "Both checks may complete before the first add",
        "Thread safety serializes the handlers",
      ],
      [0, 1],
      "The check can race even when each set call is atomic. With an atomic set insertion, branch on its boolean result to select one sender in this run.",
      [
        "Check whether the return value is used.",
        "Compare two orderings of contains and add.",
        "Mark the boundary of each set method.",
      ],
    ),
  },
};
export function canRepair(ref:TransferRef,row:Progress|null|undefined,now:number):boolean {
  const pilot=row?.pilot;
  if(!pilot || row?._id!==ref || !repairTopic(ref)) return false;
  const stage=pilot.delayed && Date.parse(pilot.delayed.at)<=now ? "delayed":"initial";
  if(stage==="initial" && now>=Date.parse(pilot.initial.at)+delay) return false;
  const a=pilot[stage]!;
  const review = caseFile(ref, stage, row, now)?.review;
  return Date.parse(a.at)<=now && (a.first.assisted || !review?.outcome || !review.reason ||
    !assessedSkill(ref,stage,a.caseVersion));
}
export function caseFile(
  ref: TransferRef,
  stage: Stage,
  row: Progress | null | undefined,
  now: number,
): CaseFile | undefined {
  const pilot=row?.pilot;
  const start = pilot?.repair && (!pilot.delayed || pilot.repair.at<pilot.delayed.at) ? pilot.repair.at : pilot?.initial.at;
  const due = start && Date.parse(start) + delay;
  if (stage === "delayed" && (!due || now < due)) return;
  if(stage==="repair" && !pilot?.repair && !canRepair(ref,row,now)) return;
  const extraDue = stage==="reassessment" ? recoveryDue(ref,pilot) : stage==="retention" ? retentionDue(pilot) : undefined;
  if ((stage==="reassessment" || stage==="retention") && (!extraDue || now<extraDue)) return;
  const saved = pilot?.[stage];
  const version = saved ? saved.caseVersion : caseVersion(ref,stage);
  const entry = version === 2 ? revisedCase(ref, stage) :
    stage==="repair" ? probes[repairTopic(ref)??""] :
    stage==="initial" || stage==="delayed" ? bank[ref][stage] : undefined;
  if(!entry) return;
  const {prompt,key,detail,hints}=entry;
  const file: CaseFile = { prompt, revision: row?.revision ?? null, ...(version ? {caseVersion:version}:{} ) };
  if (!saved) return file;
  const outcome = key[0] === saved.first.prediction;
  const reason = key[1] === saved.first.mechanism;
  return {
    ...file,
    saved,
    ...(stage !== "delayed" && !pilot?.delayed && due ? { due: new Date(due).toISOString() } : {}),
    review: { outcome, reason, detail, revisit: hints[saved.first.mechanism] },
  };
}
