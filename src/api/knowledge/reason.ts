import { neighbors, nodes, type Edge } from "./catalog.js";
import {
  empty,
  indexEvidence,
  type Index,
  type Ledger,
  type Observation,
} from "./evidence.js";
import type { Evidence } from "../tutor/engine.js";
import type { Card } from "../tutor/contract.js";

const horizon = 90 * 86400000;
function positive(e: Observation) {
  return e.kind === "Independent match" || e.kind === "Delayed match";
}
function problem(e: Observation) {
  return ["Mismatch", "Confirmed mistake", "Uncertain"].includes(e.kind);
}
function recent(e: Observation, now: Date) {
  return (
    !!e.at && Date.parse(e.at) <= +now && +now - Date.parse(e.at) <= horizon
  );
}
export function interpret(r: Ledger, now: Date) {
  const fresh = r.events.filter((e) => recent(e, now));
  const success = fresh.find(positive);
  // Only a later match on the same assessment track can retire that mismatch.
  const latest = new Map<string, string>();
  for (const e of fresh)
    if ((positive(e) || e.resolvedByFreshPractice) && !latest.has(e.scope)) latest.set(e.scope, e.at!);
  const concern = fresh.find(
    (e) => problem(e) && (latest.get(e.scope) ?? "") <= e.at!,
  );
  const repeat =
    concern?.kind === "Confirmed mistake" &&
    new Set(
      fresh
        .filter(
          (e) =>
            e.kind === "Confirmed mistake" &&
            e.scope === concern.scope &&
            e.category === concern.category,
        )
        .map((e) => e.source),
    ).size >= 2;
  const due = r.reminders.some((a) => a.available);
  const state = due
    ? "Revision due"
    : concern?.kind === "Confirmed mistake"
      ? "Mistake reported"
      : concern?.kind === "Uncertain"
        ? "Unsure in interview"
        : concern
          ? "Check missed"
          : (success?.kind ??
            (fresh.some((e) => e.kind === "Assisted")
              ? "Assisted practice"
              : r.events.some((e) => e.kind !== "Exposure")
                ? "Practice recorded"
                : r.events.length
                  ? "Introduced"
                  : "Not independently assessed"));
  return { state, concern, repeat, success, due };
}
const preferred: Record<string, string> = {
  "spring:idempotency": "db:constraints",
  "lld:reservation": "db:conditional-update",
  "db:index-cost": "db:query-plan",
  "java:reachability": "java:reference-copy",
  "oop:records": "java:reference-copy",
  "spring:transactions": "db:isolation",
  "hibernate:flush": "db:isolation",
  "hibernate:fetch": "db:joins",
  "java:atomicity": "java:memory-model",
  "java:memory-model": "java:atomicity",
  "hld:reliability": "net:timeouts",
  "dsa:paths": "dsa:mst",
  "dsa:mst": "dsa:paths",
  "dsa:dp": "dsa:backtracking",
  "dsa:knapsack": "dsa:dp",
  "hld:queues": "net:transport",
  "devops:release": "hld:reliability",
};
const other = (link: Edge, id: string) =>
  link.from === id ? link.to : link.from;
export function suggest(id: string, index: Index, now: Date) {
  const row = index.get(id) ?? empty(),
    { concern, repeat, success } = interpret(row, now);
  if (!concern) return;
  const node = nodes.get(id)!;
  const label =
    concern.kind === "Uncertain"
      ? "You marked your interview response uncertain"
      : concern.kind === "Confirmed mistake"
        ? (repeat ? "You repeatedly reported " : "You reported ") +
          concern.label
        : "Your answer missed a fixed check in " + node.name;
  const options = neighbors.get(id) ?? [];
  const edge =
    options.find(
      (e) =>
        other(e, id) === preferred[id] &&
        (e.from === id || !e.kind.endsWith("prerequisite")),
    ) ??
    options.find((e) => e.from === id && e.kind.endsWith("prerequisite")) ??
    options.find((e) => e.from === id);
  const related = edge ? other(edge, id) : undefined;
  const neighbor = related ? index.get(related) : undefined;
  const check = neighbor && interpret(neighbor, now);
  const verified =
    check?.success &&
    check.success.at! > concern.at! &&
    (!check.concern || check.concern.at! < check.success.at!);
  // A symmetric contrast must not send two struggling concepts back and forth.
  const paired = check?.concern && related && preferred[related] === id;
  const retest = verified || (success && success.at! > concern.at!);
  const general =
    concern.kind === "Confirmed mistake" &&
    (!repeat ||
      ![
        "definition",
        "state",
        "transition",
        "selection",
        "invariant",
        "pattern",
        "model",
      ].includes(concern.category ?? ""));
  const target = related && !retest && !general && !paired ? related : id;
  const kind =
    target === id
      ? "Reinforcement"
      : edge?.from === id || edge?.kind === "Contrast"
        ? edge.kind
        : "Reinforcement";
  const why =
    target === id
      ? retest
        ? "A later independent check matched. Retest the original skill in a new case."
        : "Reconstruct one small case before viewing a solution."
      : edge!.why +
        " Use this to check the connection. The other skill may already be sound.";
  const change =
    target === id
      ? "A later independent match on the same assessment can resolve a miss. Learner reports stay separate."
      : "A later independent match here redirects practice to the original skill.";
  return {
    target,
    kind,
    source: concern.source,
    at: concern.at,
    reason: label + ". " + why,
    change,
  };
}
export function knowledgeCards(
  input: Evidence,
  now: Date,
  zone?: string,
): Card[] {
  if (
    !input.theory.length &&
    !input.java.length &&
    !input.interviews.length &&
    !input.career?.rounds.length &&
    !input.problems.some((p) => p.attempts?.length)
  )
    return [];
  const index = indexEvidence(input, now, zone),
    cards: Card[] = [];
  for (const [id, row] of index) {
    const hint = suggest(id, index, now);
    if (!hint) continue;
    const node = nodes.get(hint.target)!;
    const issue = interpret(row, now);
    if (
      issue.concern?.kind === "Confirmed mistake" &&
      (!issue.repeat || id === hint.target)
    )
      continue;
    if (!node.route && node.subject !== "dsa") continue;
    const prereq = hint.kind.endsWith("prerequisite");
    cards.push({
      key: "knowledge/" + id + "/" + hint.target,
      target: "concept/" + hint.target,
      knowledge: id,
      title: (id === hint.target ? "Retest " : "Check ") + node.name,
      category: prereq ? "prerequisite" : "reinforce",
      minutes: 5,
      domain: node.subject === "dsa" ? "dsa" : "theory",
      mode: "recall",
      at: hint.at,
      source: hint.source,
      reason: hint.kind + " · " + hint.reason + " " + hint.change,
      objective: node.objective,
      produces:
        "A diagnostic opportunity. Only the original assessment can record a result.",
      destination: node.route
        ? { kind: "theory", hash: node.route }
        : { kind: "knowledge", id: node.id },
    });
  }
  return cards;
}
