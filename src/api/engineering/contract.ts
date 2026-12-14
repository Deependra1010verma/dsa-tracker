export const labRefs = {
  dock: "engineering.dock@1",
  rollout: "engineering.rollout@1",
  relay: "engineering.relay@1",
  surge: "engineering.surge@1",

  rollback: "engineering.rollback@1",
  counter: "engineering.counter@1",
  client: "engineering.client@1",
  replay: "engineering.replay@1",
  access: "engineering.access@1",
  report: "engineering.report@1",
  merge: "engineering.merge@1",
} as const;
export type Lab = keyof typeof labRefs;
export const productionLabs: Lab[] = ["dock", "rollout", "relay", "surge"];
export type LabRef = (typeof labRefs)[Lab];
export const labs = Object.keys(labRefs) as Lab[];
export function labOf(ref: string) {
  return labs.find((k) => labRefs[k] === ref);
}
export function isLab(ref: string): ref is LabRef {
  return !!labOf(ref);
}
export const delay = 3 * 86400000;
export type Stage = "initial" | "return";
export const fields = [
  "hypothesis",
  "diagnosis",
  "evidence",
  "correction",
  "tradeoff",
  "test",
  "first",
  "second",
  "confidence",
  "help",
] as const;
export type Answer = Record<(typeof fields)[number], string>;
export const journalFields = [
  "implementation",
  "repo",
  "results",
  "artifact",
  "decision",
  "observed",
  "lesson",
  "interview",
] as const;
export type Journal = Record<(typeof journalFields)[number], string>;
export const practiceLimit = 5;
export type Practice = Pick<Answer, "first" | "second" | "confidence">;
export function validPractice(p: unknown): p is Practice {
  return (
    object(p) &&
    only(p, ["first", "second", "confidence"]) &&
    typeof p.first === "string" &&
    /^\d{1,5}$/.test(p.first) &&
    typeof p.second === "string" &&
    /^\d{1,5}$/.test(p.second) &&
    typeof p.confidence === "string" &&
    ["Low", "Medium", "High"].includes(p.confidence)
  );
}
export type Entry = {
  practice?: { at: string; response: Practice }[];
  opened: string;
  inspected?: string;
  hint?: string;
  answer?: Answer;
  submitted?: string;
  exposed?: string;
};
export type Work = {
  initial: Entry;
  due?: string;
  return?: Entry;
  journal?: Journal;
  recorded?: string;
};
export function empty<T extends readonly string[]>(keys: T) {
  return Object.fromEntries(keys.map((k) => [k, ""])) as Record<
    T[number],
    string
  >;
}
export function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
export function only(x: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(x).every((k) => keys.includes(k));
}
const string = (s: unknown): s is string =>
  typeof s === "string" && s.length <= 1400 && !s.includes("\0");
export function validAnswer(a: unknown, complete: boolean): a is Answer {
  if (
    !object(a) ||
    !only(a, fields) ||
    !fields.every((k) => string(a[k]) && (!complete || a[k].trim()))
  )
    return false;
  return (
    ["first", "second"].every((k) => /^\d{0,5}$/.test(String(a[k]))) &&
    ["", "Low", "Medium", "High"].includes(String(a.confidence)) &&
    ["", "On my own", "With help"].includes(String(a.help))
  );
}
export function validJournal(j: unknown): j is Journal {
  if (
    !object(j) ||
    !only(j, journalFields) ||
    !journalFields.every((k) => string(j[k]))
  )
    return false;
  if (j.repo) {
    try {
      const url = new URL(String(j.repo));
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      );
    } catch {
      return false;
    }
  }
  return true;
}
export function validWork(w: unknown, updated: string): w is Work {
  if (
    !object(w) ||
    !only(w, ["initial", "return", "due", "journal", "recorded"])
  )
    return false;
  const date = (t: unknown, start = ""): t is string =>
    typeof t === "string" &&
    Number.isFinite(Date.parse(t)) &&
    new Date(t).toISOString() === t &&
    t >= start &&
    t <= updated;
  function valid(e: unknown, start = ""): e is Entry {
    if (
      !object(e) ||
      !only(e, [
        "opened",
        "inspected",
        "hint",
        "answer",
        "submitted",
        "exposed",
        "practice",
      ]) ||
      !date(e.opened, start)
    )
      return false;
    if (e.inspected === undefined)
      return (
        only(e, ["opened", "answer"]) &&
        (e.answer === undefined ||
          (validAnswer(e.answer, false) &&
            Object.entries(e.answer).every(
              ([k, v]) => k === "hypothesis" || !v,
            )))
      );
    if (
      !date(e.inspected, e.opened) ||
      (e.hint !== undefined && !date(e.hint, e.inspected))
    )
      return false;
    if (
      e.answer !== undefined &&
      !validAnswer(e.answer, e.submitted !== undefined)
    )
      return false;
    if (e.submitted === undefined)
      return e.exposed === undefined && e.practice === undefined;
    if (e.practice !== undefined) {
      if (
        !Array.isArray(e.practice) ||
        !e.practice.length ||
        e.practice.length > practiceLimit
      )
        return false;
      let previous = String(e.submitted);
      for (const item of e.practice) {
        if (
          !object(item) ||
          !only(item, ["response", "at"]) ||
          !validPractice(item.response) ||
          !date(item.at, previous)
        )
          return false;
        previous = item.at;
      }
    }
    return (
      !!e.answer &&
      date(e.submitted, String(e.hint ?? e.inspected)) &&
      e.exposed === e.submitted
    );
  }
  if (!valid(w.initial)) return false;
  const t = w.initial.submitted;
  if (!t) return Object.keys(w).length === 1;
  if (
    w.journal !== undefined
      ? !validJournal(w.journal) || !date(w.recorded, t)
      : w.recorded !== undefined
  )
    return false;
  if (w.due === undefined) return w.return === undefined;
  return (
    w.due === new Date(Date.parse(t) + delay).toISOString() &&
    (w.return === undefined || valid(w.return, String(w.due)))
  );
}
