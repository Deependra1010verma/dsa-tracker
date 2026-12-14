import { randomInt } from "node:crypto";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { checksum } from "../checksum.js";
import type { Progress } from "../theory/contract.js";
import {
  mixedRef,
  prerequisite,
  validWork,
  validReflection,
  week,
  familyOf,
  stageOf,
  prior,
  type MixedStatus,
  type Deck,
  type Round,
} from "./mixed.js";
import { allCases, allGuides, feedback } from "./mixedFeedback.js";

function shuffle(ids: number[]) {
  for (let i = ids.length - 1; i > 0; --i) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
const phases = ["Recognition", "Transfer", "Delayed"] as const;
const checked = (deck: Deck) => deck.entries.filter((e) => e.checkedAt).length;
function assessment(deck: Deck, i: number) {
  const entry = deck.entries[i],
    grade = feedback(deck.order[i], entry);
  return {
    assisted: entry.assisted || !!entry.hintAt,
    matched: grade.approach && grade.result,
  };
}
function eligibleAt(deck: Deck, id: number) {
  if (stageOf(id) === 0) return 0;
  const pos = prerequisite(deck.order, id);
  const at = deck.entries[pos]?.checkedAt;
  return at ? Date.parse(at) + (stageOf(id) === 2 ? week : 0) : Infinity;
}
// Persist the next draw. Refreshes cannot reroll an unseen problem or reveal its family.
// Only unpresented suffixes change. First responses, attempted prompts and order stay fixed.
function schedule(deck: Deck, now: number) {
  const n = checked(deck);
  if (
    deck.order.length === 9 ||
    n === deck.order.length ||
    deck.entries.length !== n
  )
    return deck;
  const remaining = deck.order.slice(n);
  const weight = (id: number) => {
    const ready = eligibleAt(deck, id),
      phase = stageOf(id);
    if (!Number.isFinite(ready)) return Infinity;
    if (ready > now) return 100 + ready;
    if (phase === 2) return 0;
    if (phase === 0) return 3;
    const pos = deck.order.indexOf(prior(id));
    const { matched, assisted } = assessment(deck, pos);
    // A miss or help gives room for more fundamentals before a changed case.
    if (n - pos < (matched && !assisted ? 3 : 6)) return 5;
    return matched && !assisted ? 1 : 2;
  };
  remaining.sort((a, b) => weight(a) - weight(b));
  return { ...deck, order: [...deck.order.slice(0, n), ...remaining] };
}
function totals(deck: Deck) {
  const counts = phases.map(() => ({
    independent: 0,
    assisted: 0,
    matched: 0,
  }));
  deck.entries.forEach((e, i) => {
    if (!e.checkedAt) return;
    const c = counts[stageOf(deck.order[i])],
      result = assessment(deck, i);
    if (result.assisted) c.assisted++;
    else {
      c.independent++;
      if (result.matched) c.matched++;
    }
  });
  return counts;
}
export function mixedStatus(deck: Deck | undefined, now: number): MixedStatus {
  const done = deck ? checked(deck) : 0;
  const grades = deck ? totals(deck) : [];
  const full = deck?.order.length === 69;
  const next = deck?.order[done];
  const delay =
    deck && next !== undefined && stageOf(next) === 2
      ? eligibleAt(deck, next)
      : 0;
  const due =
    delay ||
    (!full && deck?.entries[5]?.checkedAt
      ? Date.parse(deck.entries[5].checkedAt) + week
      : 0);
  return {
    done,
    matched: grades.length ? grades.map((g) => g.matched) : [0, 0, 0],
    assisted: grades.reduce((n, g) => n + g.assisted, 0),
    ...(full ? { total: 69 } : {}),
    due: due ? new Date(due).toISOString() : undefined,
    available: !!due && next !== undefined && due <= now,
  };
}
export function project(
  row: Progress | null | undefined,
  now: number,
  review?: number,
): Round | undefined {
  const deck = row?.mixed;
  if (!row || !deck)
    return review === undefined
      ? { revision: null, completed: 0, stage: "start" }
      : undefined;
  const { entries, order } = deck,
    completed = checked(deck);
  const base = {
    revision: row.revision,
    completed,
    ...(order.length === 69 ? { total: 69 } : {}),
  };
  if (review !== undefined) {
    if (!Number.isInteger(review) || review < 0 || review >= completed) return;
    const saved = entries[review],
      id = order[review];
    return {
      ...base,
      reviewIndex: review,
      stage: "review",
      phase: phases[stageOf(id)],
      prompt: allCases[id].prompt,
      saved,
      feedback: feedback(id, saved),
    };
  }
  const id = order[completed];
  if (id === undefined)
    return { ...base, stage: "finished", totals: totals(deck) };
  const ready = eligibleAt(deck, id);
  if (now < ready && !entries[completed])
    return {
      ...base,
      stage: "waiting",
      due: new Date(ready).toISOString(),
      totals: totals(deck),
    };
  const item = allCases[id],
    saved = entries[completed];
  return {
    ...base,
    phase: phases[stageOf(id)],
    prompt: item.prompt,
    ...(saved
      ? {
          stage: "compare" as const,
          saved,
          choices: item.choices,
          ...(saved.hintAt ? { hint: allGuides[familyOf(id)].lesson } : {}),
        }
      : { stage: "predict" as const }),
  };
}
export function advance(
  row: Progress | null | undefined,
  value: unknown,
  now: Date,
): Progress | undefined {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== 3
  )
    return;
  const { operation, revision, action } = value as Record<string, unknown>;
  if (
    !uuid(operation) ||
    !(revision === null || uuid(revision)) ||
    operation === revision
  )
    return;
  const fingerprint = checksum(value);
  if (row?.revision === operation)
    return row.fingerprint === fingerprint ? row : undefined;
  if ((row?.revision ?? null) !== revision) return;
  const at = new Date(
    Math.max(+now, row ? Date.parse(row.updatedAt) : 0),
  ).toISOString();
  const view = project(row, +now)!;
  let mixed: Deck;
  if (!row && action === "start")
    mixed = {
      order: [0, 3, 6].flatMap((i) => shuffle([i, i + 1, i + 2])),
      entries: [],
    };
  else if (action === "expand" && (!row || row.mixed?.order.length === 9)) {
    const entries = row?.mixed?.entries ?? [];
    const retained =
      row?.mixed?.order.slice(
        0,
        entries.length + (view.stage === "predict" ? 1 : 0),
      ) ?? [];
    const order = retained.concat(
      shuffle(allCases.map((_, i) => i).filter((i) => !retained.includes(i))),
    );
    mixed = { order, entries };
    if (view.stage !== "predict") mixed = schedule(mixed, +now);
  } else if (row?.mixed) {
    mixed = { order: row.mixed.order, entries: [...row.mixed.entries] };
    const { entries } = mixed;
    const current = entries[view.completed];
    if (view.stage === "predict" && validWork(action))
      entries.push({ ...action, at });
    else if (view.stage === "compare" && action === "hint" && !current.hintAt)
      entries[view.completed] = { ...current, hintAt: at };
    else if (
      view.stage === "compare" &&
      (action === 0 || action === 1 || action === 2)
    ) {
      entries[view.completed] = { ...current, choice: action, checkedAt: at };
      mixed = schedule(mixed, +now);
    } else if (
      action &&
      typeof action === "object" &&
      !Array.isArray(action) &&
      "review" in action
    ) {
      const { review, ...rest } = action;
      if (
        typeof review !== "number" ||
        !Number.isInteger(review) ||
        review < 0 ||
        review >= view.completed ||
        "at" in rest
      )
        return;
      const note = { ...rest, at };
      const saved = entries[review],
        after = saved.after ?? [];
      if (!validReflection(note) || after.length >= 5) return;
      entries[review] = { ...saved, after: [...after, note] };
    } else return;
  } else return;
  return {
    _id: mixedRef,
    revision: operation,
    fingerprint,
    updatedAt: at,
    position: null,
    predictions: {},
    recall: {},
    mixed,
  };
}
