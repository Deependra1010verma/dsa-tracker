import type { ProblemFormState } from "../appTypes";

// Only fields editable in the study workspace are recovered after navigating away.
const fields = [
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
const memory = new Map<string, Draft>();
const key = (id: string) => "dsa-workspace-draft:" + id;

export function readDraft(id: string): Draft {
  if (memory.has(id)) return memory.get(id)!;
  try {
    return JSON.parse(sessionStorage.getItem(key(id)) || "{}") ?? {};
  } catch {
    return {};
  }
}

function writeDraft(id: string, value: Draft) {
  memory.set(id, value);
  try {
    if (Object.keys(value).length)
      sessionStorage.setItem(key(id), JSON.stringify(value));
    else sessionStorage.removeItem(key(id));
  } catch {
    /* Keep the in-memory draft for this visit. */
  }
}

export function rememberChanges(
  id: string,
  before: ProblemFormState,
  after: ProblemFormState,
) {
  const changed = fields.filter((field) => before[field] !== after[field]);
  writeDraft(id, {
    ...readDraft(id),
    ...Object.fromEntries(changed.map((field) => [field, after[field]])),
  });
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
  writeDraft(id, current);
}
