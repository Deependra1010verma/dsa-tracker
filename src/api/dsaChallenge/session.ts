import { isReviewOperationId } from "../reviewOutcome.js";
import { packByRef, variantSeeds, type VariantSeed } from "./content.js";
import type { ChallengeAction, ChallengeCommand, ChallengeSummary, ChallengeView } from "./contract.js";

export type ChallengeStart = { version: 1; id: string; seed: VariantSeed; attemptId: string };
type Event = Omit<ChallengeCommand, "revision"> & { at: string };
export type ChallengeSession = ChallengeStart & { content: string; startedAt: string; practiceOnly: boolean; events: Event[] };
type Obj = Record<string, unknown>;
const object = (value: unknown): value is Obj => !!value && typeof value === "object" && !Array.isArray(value);
const only = (value: Obj, keys: string[]) => Object.keys(value).every((key) => keys.includes(key));
const iso = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const startKeys = ["version", "id", "seed", "attemptId"];
const answerKeys = ["choice", "output", "reasoning", "preAnswerConfidence"];
const eventKeys = ["operationId", "action", ...answerKeys];
const actions: ChallengeAction[] = ["blind-hint", "blind-answer", "open-transfer", "transfer-hint", "show-solution", "transfer-answer"];

export function validChallengeStart(value: unknown): value is ChallengeStart {
  return object(value) && only(value, startKeys) && value.version === 1 &&
    isReviewOperationId(value.id) && isReviewOperationId(value.attemptId) &&
    variantSeeds.some((seed) => seed === value.seed);
}
export function validChallengeCommand(value: unknown): value is ChallengeCommand {
  if (!object(value) || !only(value, [...eventKeys, "revision"]) || !isReviewOperationId(value.operationId) ||
      typeof value.revision !== "number" || !Number.isInteger(value.revision) || value.revision < 0 || value.revision > actions.length ||
      !actions.includes(value.action as ChallengeAction)) return false;
  if (value.action !== "blind-answer" && value.action !== "transfer-answer") {
    return answerKeys.every((key) => !Object.hasOwn(value, key));
  }
  return (value.preAnswerConfidence === undefined || value.preAnswerConfidence === "confident" || value.preAnswerConfidence === "uncertain") && typeof value.choice === "string" && /^[a-z]{1,16}$/.test(value.choice) &&
    (value.reasoning === undefined || (typeof value.reasoning === "string" && value.reasoning.length <= 1200)) &&
    (value.action === "blind-answer" ? value.output === undefined :
      typeof value.output === "string" && /^-?(0|[1-9]\d{0,8})$/.test(value.output));
}

export function challengeSummary(session: ChallengeSession): ChallengeSummary {
  const opened = session.events.some(({ action }) => action === "open-transfer");
  return { id: session.id, seed: session.seed, revision: session.events.length,
    stage: session.events.some(({ action }) => action === "transfer-answer") ? "complete" :
      opened ? "transfer" : session.events.some(({ action }) => action === "blind-answer") ? "ready" : "blind" };
}

function mayApply(session: ChallengeSession, cmd: ChallengeCommand) {
  const pack = packByRef(session.content)!;
  const { stage } = challengeSummary(session);
  if (session.events.some(({ action }) => action === cmd.action)) return false;
  switch (cmd.action) {
    case "blind-hint": return stage === "blind";
    case "blind-answer": return stage === "blind" && pack.blind.choices.some(({ id }) => id === cmd.choice);
    case "open-transfer": return stage === "ready";
    case "transfer-hint":
    case "show-solution": return stage === "transfer";
    case "transfer-answer": return stage === "transfer" && pack.transfer.choices.some(({ id }) => id === cmd.choice);
  }
}

export function applyChallenge(session: ChallengeSession, cmd: ChallengeCommand, now: Date) {
  const { revision, ...input } = cmd;
  const earlier = session.events.find(({ operationId }) => operationId === cmd.operationId);
  if (earlier) {
    return eventKeys.every((key) => earlier[key as keyof Event] === input[key as keyof typeof input]) ? session : undefined;
  }
  if (revision !== session.events.length || !mayApply(session, cmd)) return;
  const at = new Date(Math.max(+now, Date.parse(session.events.at(-1)?.at ?? session.startedAt))).toISOString();
  return { ...session, events: [...session.events, { ...input, at }] };
}

export function validChallengeSessions(value: unknown, attemptTimes: ReadonlyMap<string, string>, anchor?: string): value is ChallengeSession[] {
  if (!Array.isArray(value) || value.length > variantSeeds.length || new Set(value.map((row) => row?.seed)).size !== value.length ||
      new Set(value.map((row) => row?.id)).size !== value.length) return false;
  let earliestStart = "";
  return value.every((row: unknown, index) => {
    if (!object(row) || !only(row, [...startKeys, "content", "startedAt", "practiceOnly", "events"]) || typeof row.content !== "string" ||
        !anchor || packByRef(row.content)?.anchor !== anchor || !iso(row.startedAt) || Date.parse(row.startedAt) > Date.now() + 60_000 ||
        row.startedAt < earliestStart || row.practiceOnly !== (index > 0) ||
        !Array.isArray(row.events) || row.events.length > actions.length) return false;
    const start = Object.fromEntries(startKeys.map((key) => [key, row[key]]));
    if (!validChallengeStart(start)) return false;
    const attemptAt = attemptTimes.get(start.attemptId);
    if (!attemptAt || Date.parse(attemptAt) > Date.parse(row.startedAt)) return false;
    const session: ChallengeSession = { ...start, content: row.content, startedAt: row.startedAt, practiceOnly: row.practiceOnly, events: [] };
    for (const item of row.events) {
      if (!object(item) || !only(item, [...eventKeys, "at"]) || !iso(item.at) || Date.parse(item.at) > Date.now() + 60_000 ||
          item.at < (session.events.at(-1)?.at ?? session.startedAt)) return false;
      const { at, ...fields } = item;
      const cmd = { ...fields, revision: session.events.length };
      if (!validChallengeCommand(cmd) || session.events.some(({ operationId }) => operationId === cmd.operationId) ||
          !mayApply(session, cmd)) return false;
      const { revision: _revision, ...event } = cmd;
      session.events.push({ ...event, at });
    }
    earliestStart = session.events.at(-1)?.at ?? session.startedAt;
    return index === value.length - 1 || challengeSummary(session).stage === "complete";
  });
}

// Rotation preserves the exact same authored option IDs when a session is resumed or restored.
function choicesFor<T>(values: readonly T[], seed: VariantSeed) {
  return [...values.slice(seed), ...values.slice(0, seed)];
}

export function viewChallenge(session: ChallengeSession): ChallengeView {
  const pack = packByRef(session.content)!;
  const { seed } = session;
  const summary = challengeSummary(session);
  const event = (action: ChallengeAction) => session.events.find((item) => item.action === action);
  const blindAnswer = event("blind-answer");
  const transferAnswer = event("transfer-answer");
  const transferHint = event("transfer-hint");
  const exposed = event("show-solution");
  const sample = pack.transfer.samples[seed];
  return {
    ...summary, practiceOnly: session.practiceOnly,
    blind: { prompt: pack.blind.prompts[seed], choices: choicesFor(pack.blind.choices, seed),
      ...(event("blind-hint") ? { hint: pack.blind.hint } : {}),
      ...(blindAnswer ? { answer: {
        correct: blindAnswer.choice === pack.blind.expected, expectedChoice: pack.blind.expected, assisted: !!event("blind-hint"), choice: blindAnswer.choice!,
        reasoning: blindAnswer.reasoning, explanation: pack.blind.explanation,
      } } : {}),
    },
    ...(event("open-transfer") ? { transfer: {
      prompt: pack.transfer.prompt, input: sample.input, choices: choicesFor(pack.transfer.choices, seed),
      ...(transferHint ? { hint: pack.transfer.hint } : {}),
      ...(transferAnswer ? { answer: {
        correct: transferAnswer.choice === pack.transfer.expected && transferAnswer.output === sample.output,
        choice: transferAnswer.choice!, expectedChoice: pack.transfer.expected, output: transferAnswer.output!, reasoning: transferAnswer.reasoning,
        assisted: !!transferHint || !!exposed, heldOut: !session.practiceOnly && !transferHint && !exposed, explanation: pack.transfer.explanation,
      } } : {}),
      ...(transferAnswer || exposed ? { solution: {
        expected: sample.output, source: pack.transfer.source, complexity: pack.transfer.complexity,
        explanation: pack.transfer.explanation, edgeCases: pack.transfer.edgeCases,
      } } : {}),
    } } : {}),
  };
}
