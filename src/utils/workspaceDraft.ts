import type { ProblemFormState } from "../appTypes";

// Only fields editable in the study workspace are recovered after navigating away.
import { draftSlot, readLocal, writeLocal } from "./drafts";
const fields = [
  "pattern",
  "compareBruteForce",
  "compareOptimized",
  "compareWhyBetter",
  "invariant",
  "shortNote",
  "longNote",
  "codeSnippet",
  "codeSnippetLang",
  "mistakeTrigger",
  "mistakeReason",
  "mistakeFix",
  "prerequisites",
] as const;
type Draft = Partial<Pick<ProblemFormState, (typeof fields)[number]>>;
type Entry = { changes: Draft; base: Draft };
const slot = (id: string) => draftSlot("problem:" + id);
const entry = (id: string) =>
  readLocal<Entry>(slot(id)) ?? { changes: {}, base: {} };
export function readDraft(id: string) {
  return entry(id).changes;
}
export function draftBase(id: string) {
  return entry(id).base;
}

export function rememberChanges(
  id: string,
  before: ProblemFormState,
  after: ProblemFormState,
) {
  const changed = fields.filter((field) => before[field] !== after[field]);
  const current = entry(id);
  for (const field of changed) {
    if (!(field in current.base))
      Object.assign(current.base, { [field]: before[field] });
    Object.assign(current.changes, { [field]: after[field] });
  }
  return writeLocal(slot(id), current);
}

export function acknowledgeDraft(id: string, submitted: Draft) {
  const current = { ...readDraft(id) };
  for (const field of fields) {
    if (
      field in submitted &&
      JSON.stringify(submitted[field]) === JSON.stringify(current[field])
    )
      delete current[field];
  }
  const base = entry(id).base;
  for (const field of fields) {
    if (!(field in current)) delete base[field];
    else if (field in submitted)
      Object.assign(base, { [field]: submitted[field] });
  }
  writeLocal(
    slot(id),
    Object.keys(current).length ? { changes: current, base } : undefined,
  );
}

export function rebaseDraft(
  id: string,
  problem: import("../appTypes").Problem,
) {
  const current = entry(id);
  for (const field of fields)
    if (field in current.changes)
      Object.assign(current.base, {
        [field]: problem[field] ?? (field === "prerequisites" ? [] : ""),
      });
  writeLocal(slot(id), current);
}
