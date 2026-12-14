import { observationKey, observationLimit, validObservation, type AttemptObservation } from "./attemptEvidence.js";
import { isReviewOperationId } from "./reviewOutcome.js";

export const outcomes = [
  "Unsuccessful", "Solved with hints", "Solved independently", "Optimal solution", "Recalled after a delay",
] as const;
export const reportedOutcomes = [
  "Incomplete", "Unsuccessful", "Solved with hints", "Solved after explanation", "Solved independently",
] as const;
export const reportOptions = {
  verdict:["Accepted","Wrong answer","Time limit","Memory limit","Runtime error","Compile error","Other"],
  pattern: ["Recognized independently", "Recognized with help", "Unsure"],
  implementation: ["Straightforward", "Needed rework", "Blocked"],
  edgeCases: ["Checked relevant cases", "Missed a case", "Did not check"],
  confidence: ["Low", "Medium", "High"],
} as const;
export const mistakeCategories = {
  pattern: ["Incorrect pattern identification", "Write down the constraints that point to the pattern before coding."],
  model: ["Conceptual misunderstanding", "State the invariant in your own words and build a counterexample."],
  state: ["Incorrect state or transition", "Define every part of the state and trace one transition by hand."],
  traversal: ["Incorrect graph traversal", "Trace the frontier and mark exactly when a node becomes visited."],
  base: ["Missing base case", "List the smallest valid inputs and write their expected base values."],
  initialization: ["Incorrect initialization", "Trace initial values and distinguish unreachable from zero."],
  edge: ["Boundary or edge-case failure", "Write the missed case and its expected result before reattempting."],
  complexity: ["Time or space complexity issue", "Count the dominant operations and compare them with the limits."],
  implementation: ["Implementation error", "Trace a minimal failing input and isolate the first incorrect assignment."],
  constraints: ["Missed constraint", "Try the largest permitted input and check what the limits rule out."],
  boundary: ["Off-by-one error", "Trace the first and last valid index, including an empty range."],
  invariant: ["Broken invariant", "Write what must stay true before and after each update."],
  overflow: ["Numeric overflow", "Bound the largest intermediate value before choosing its type."],
  recursion: ["Incorrect recursion", "Check the base case and show how every call reduces the remaining work."],
  time: ["Time management", "Choose one checkpoint for switching from exploration to implementation."],
  selection: ["Unsuitable algorithm", "Name the property your approach requires and construct an input that violates it."],
  definition: ["Incorrect state definition", "Find two histories your state merges even though they need different next decisions."],
  transition: ["Incorrect transition", "List all legal previous states for a tiny instance and check that none are reused or omitted."],
  runtime: ["Time complexity exceeded", "Count operations at maximum input size, then locate repeated work."],
  space: ["Space complexity exceeded", "Count simultaneously live states including the call stack before choosing a smaller representation."],
  exposure: ["Viewed the solution too early", "Mark the attempt as assisted. Predict a new case before reading another explanation."],
  hint: ["Hint dependency", "Hide the hint and reconstruct the first useful step from the constraints."],
} as const;

export type MistakeCategory = keyof typeof mistakeCategories;
export type PracticeReport = {
  source: "learner";
  scope?:"external";
  verdict?: typeof reportOptions.verdict[number];
  hintCount?: number;
  pattern?: typeof reportOptions.pattern[number];
  patternName?: string;
  implementation?: typeof reportOptions.implementation[number];
  edgeCases?: typeof reportOptions.edgeCases[number];
  confidence?: typeof reportOptions.confidence[number];
  reflection?: string;
  timing?: "unrecorded";
};
export type MistakeInput = { operationId: string; revision: number; categories: MistakeCategory[]; note: string };
export type MistakeEdit = MistakeInput & { source: "learner"; at: string };
export type Attempt = {
  id: string; startedAt: string; finishedAt: string;
  outcome: (typeof outcomes)[number] | (typeof reportedOutcomes)[number] | "Unreported";
  hints: number; lesson: string;
  report?: PracticeReport; mistakeEdits?: MistakeEdit[]; evidence?: AttemptObservation[];
};

export const mistakeEditLimit = 32;
const reportKeys = Object.keys(reportOptions) as (keyof typeof reportOptions)[];
const editKeys = ["operationId", "revision", "categories", "note"];
const attemptKeys = ["id", "startedAt", "finishedAt", "outcome", "hints", "lesson", "report"];
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const only = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every((key) => keys.includes(key));
const boundedText = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;
const hints = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100;
const validTime = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));

function validReport(value: unknown): value is PracticeReport {
  return object(value) && value.source === "learner" && only(value, ["source", "hintCount", "reflection", "patternName", "timing", "scope", ...reportKeys]) &&
    (value.scope===undefined||value.scope==="external") && (value.hintCount === undefined || hints(value.hintCount)) &&
    (value.reflection === undefined || boundedText(value.reflection, 2000)) &&
    (value.patternName === undefined || boundedText(value.patternName, 100)) &&
    (value.timing === undefined || value.timing === "unrecorded") &&
    reportKeys.every((key) => value[key] === undefined || (reportOptions[key] as readonly unknown[]).includes(value[key]));
}

function mistakeFields(value: Record<string, unknown>) {
  return isReviewOperationId(value.operationId) && typeof value.revision === "number" &&
    Number.isSafeInteger(value.revision) && value.revision >= 0 && value.revision < mistakeEditLimit &&
    Array.isArray(value.categories) && value.categories.length <= Object.keys(mistakeCategories).length &&
    new Set(value.categories).size === value.categories.length &&
    value.categories.every((category) => typeof category === "string" && Object.hasOwn(mistakeCategories, category)) &&
    boundedText(value.note, 2000);
}
export function validMistakeInput(value: unknown): value is MistakeInput {
  return object(value) && only(value, editKeys) && mistakeFields(value);
}
export function sameMistakeEdit(previous: MistakeEdit, input: MistakeInput) {
  return previous.revision === input.revision && previous.note === input.note &&
    previous.categories.length === input.categories.length && previous.categories.every((category, i) => category === input.categories[i]);
}
export function currentMistakes(attempt: Attempt) {
  return attempt.mistakeEdits?.at(-1);
}

export function validAttempt(value: unknown): value is Attempt {
  if (!object(value) || !only(value, [...attemptKeys, "mistakeEdits", "evidence"]) ||
    !(typeof value.id === "string" && /^[\da-f-]{36}$/.test(value.id)) || !validTime(value.startedAt) || !validTime(value.finishedAt) ||
    Date.parse(value.finishedAt) < Date.parse(value.startedAt) || Date.parse(value.finishedAt) > Date.now() + 60_000 ||
    !hints(value.hints) || !boundedText(value.lesson, 10_000)) return false;

  const evidence = value.evidence;
  if (evidence !== undefined && (
    !Array.isArray(evidence) || evidence.length === 0 || evidence.length > observationLimit ||
    !isReviewOperationId(value.id) || !evidence.every(validObservation) ||
    new Set(evidence.map((row) => row.operationId)).size !== evidence.length ||
    new Set(evidence.map(observationKey)).size !== evidence.length ||
    evidence.some((row) => row.kind === "learner-report" && (!value.report || row.eventId !== value.id || row.operationId !== value.id))
  )) return false;
  if (value.report === undefined) {
    return value.mistakeEdits === undefined && ((outcomes as readonly unknown[]).includes(value.outcome) ||
      (value.outcome === "Unreported" && Array.isArray(evidence) && value.startedAt === value.finishedAt &&
        value.hints === 0 && value.lesson === ""));
  }
  if (!isReviewOperationId(value.id) || !validReport(value.report) || !(reportedOutcomes as readonly unknown[]).includes(value.outcome) ||
    value.hints !== (value.report.hintCount ?? 0) ||
    (value.report.timing === "unrecorded" && value.startedAt !== value.finishedAt) ||
    (value.report.hintCount !== undefined && (
      (value.outcome === "Solved independently" && value.report.hintCount > 0) ||
      (value.outcome === "Solved with hints" && value.report.hintCount === 0)
    ))) return false;
  if (value.mistakeEdits === undefined) return true;
  if (!Array.isArray(value.mistakeEdits) || value.mistakeEdits.length > mistakeEditLimit) return false;
  const operations = new Set<string>();
  let last = Date.parse(value.finishedAt);
  return value.mistakeEdits.every((entry, revision) => {
    if (!object(entry) || !only(entry, [...editKeys, "source", "at"]) || !mistakeFields(entry) ||
      entry.revision !== revision || entry.source !== "learner" || !validTime(entry.at) ||
      Date.parse(entry.at) < last || Date.parse(entry.at) > Date.now() + 60_000 ||
      operations.has(String(entry.operationId))) return false;
    operations.add(String(entry.operationId));
    last = Date.parse(entry.at);
    return true;
  });
}

export function validNewAttempt(value: unknown): value is Attempt {
  return validAttempt(value) && value.mistakeEdits === undefined && value.evidence === undefined;
}

export function sameAttempt(previous: Attempt, attempt: Attempt) {
  return attemptKeys.filter((key) => key !== "report").every((key) => previous[key as keyof Attempt] === attempt[key as keyof Attempt]) &&
    (!!previous.report === !!attempt.report) &&
    ["hintCount", "reflection", "patternName", "timing", "scope", ...reportKeys].every((key) =>
      previous.report?.[key as keyof PracticeReport] === attempt.report?.[key as keyof PracticeReport]);
}
