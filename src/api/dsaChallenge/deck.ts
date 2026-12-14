import { randomInt } from "node:crypto";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { checksum } from "../checksum.js";
import type { Progress } from "../theory/contract.js";
import {
  mixedRef,
  validWork,
  week,
  type MixedStatus,
  type Deck,
  type Round,
} from "./mixed.js";
import { cases, feedback } from "./mixedFeedback.js";

// Each phase draws a fresh permutation. No future exercise identity is projected.
function shuffled(offset: number) {
  const ids = [offset, offset + 1, offset + 2];
  for (let i = 2; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
export function mixedStatus(deck: Deck | undefined, now: number): MixedStatus {
  const entries = deck?.entries.filter((e) => e.checkedAt) ?? [];
  const checked = entries[5]?.checkedAt;
  const due = checked && new Date(Date.parse(checked) + week).toISOString();
  const matched = [0, 0, 0];
  let assisted = 0;
  entries.forEach((entry, i) => {
    if (entry.assisted) {
      assisted++;
      return;
    }
    const grade = feedback(deck!.order[i], entry);
    if (grade.approach && grade.result) matched[Math.floor(i / 3)]++;
  });
  return {
    done: entries.length,
    matched,
    assisted,
    due,
    available: !!due && entries.length < 9 && Date.parse(due) <= now,
  };
}
export function project(
  row: Progress | null | undefined,
  now: number,
  review?: number,
): Round | undefined {
  const saved = row?.mixed;
  if (!saved || !row)
    return review === undefined
      ? { revision: null, completed: 0, stage: "start" }
      : undefined;
  const { entries, order } = saved;
  const completed = entries.filter((e) => e.checkedAt).length;
  const base = { revision: row.revision, completed };
  const phase = (i: number) =>
    (["Recognition", "Transfer", "Delayed"] as const)[Math.floor(i / 3)];
  if (review !== undefined) {
    if (!Number.isInteger(review) || review < 0 || review >= completed) return;
    const e = entries[review],
      id = order[review];
    return {
      ...base,
      stage: "review",
      phase: phase(review),
      prompt: cases[id].prompt,
      saved: e,
      feedback: feedback(id, e),
    };
  }
  const due = completed >= 6 ? Date.parse(entries[5].checkedAt!) + week : 0;
  if (completed === 9 || now < due) {
    const totals = [0, 3, 6].map((start) => {
      const group = entries.slice(start, start + 3);
      const assisted = group.filter((e) => e.assisted).length;
      return {
        assisted,
        independent: group.length - assisted,
        matched: group.filter((e, i) => {
          const result = feedback(order[start + i], e);
          return !e.assisted && result.approach && result.result;
        }).length,
      };
    });
    return {
      ...base,
      totals,
      ...(completed === 9
        ? { stage: "finished" as const }
        : { stage: "waiting" as const, due: new Date(due).toISOString() }),
    };
  }
  const item = cases[order[completed]];
  const current = entries[completed];
  return {
    ...base,
    phase: phase(completed),
    prompt: item.prompt,
    ...(current
      ? { stage: "compare" as const, saved: current, choices: item.choices }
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
      order: [...shuffled(0), ...shuffled(3), ...shuffled(6)],
      entries: [],
    };
  else if (row?.mixed) {
    const entries = [...row.mixed.entries];
    if (view.stage === "predict" && validWork(action))
      entries.push({ ...action, at });
    else if (
      view.stage === "compare" &&
      (action === 0 || action === 1 || action === 2)
    )
      entries[view.completed] = {
        ...entries[view.completed],
        choice: action,
        checkedAt: at,
      };
    else return;
    mixed = { order: row.mixed.order, entries };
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
