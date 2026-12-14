// V1 is intentionally opaque to the learner client. Authored exercises and keys live on the server.
export const mixedRef = "dsa.mixed@1";
export const week = 7 * 86400000;
export type Work = {
  reasoning: string;
  output: string;
  assisted: boolean;
  confident: boolean;
};
export type Reflection = {
  at: string;
  confident: boolean;
  reasoning?: string;
  output?: string;
};
export type FollowUp = {
  review: number;
  confident: boolean;
  reasoning?: string;
  output?: string;
};
export type Action = "start" | "expand" | "hint" | Work | number | FollowUp;
export type Entry = Work & {
  at: string;
  choice?: number;
  checkedAt?: string;
  hintAt?: string;
  after?: Reflection[];
};
export const familyOf = (id: number) =>
  id < 9 ? id % 3 : 3 + Math.floor((id - 9) / 3);
export const stageOf = (id: number) =>
  id < 9 ? Math.floor(id / 3) : (id - 9) % 3;
export const prior = (id: number) => id - (id < 9 ? 3 : 1);
// Preserve the original shared gate even if a learner expands after all six initial cases.
export function prerequisite(order: number[], id: number) {
  if (
    stageOf(id) === 2 &&
    id < 9 &&
    order.slice(0, 6).every((v, i) => v < 9 && stageOf(v) === Math.floor(i / 3))
  )
    return 5;
  return order.indexOf(prior(id));
}
export type Guide = {
  family: string;
  lesson: string;
  example: string;
  answer: string;
  interview: string;
};
export type Deck = { order: number[]; entries: Entry[] };
export type Feedback = {
  family: string;
  approach: boolean;
  result: boolean;
  worked: string;
  lesson: string;
  repair: string;
  complexity: string;
  interview: string;
  expected: string;
  choice: string;
  valid: string[];
};
export type Round = {
  revision: string | null;
  total?: number;
  reviewIndex?: number;
  hint?: string;
  completed: number;
  stage: "start" | "predict" | "compare" | "waiting" | "finished" | "review";
  phase?: "Recognition" | "Transfer" | "Delayed";
  due?: string;
  prompt?: string;
  saved?: Entry;
  choices?: string[];
  feedback?: Feedback;
  totals?: { independent: number; assisted: number; matched: number }[];
};
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const iso = (v: unknown): v is string =>
  typeof v === "string" &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
const choice = (v: unknown) => v === 0 || v === 1 || v === 2;
const work = (v: Record<string, unknown>) =>
  typeof v.reasoning === "string" &&
  v.reasoning.trim().length > 0 &&
  v.reasoning.length <= 1600 &&
  typeof v.output === "string" &&
  /^-?(0|[1-9]\d{0,8})$/.test(v.output) &&
  typeof v.assisted === "boolean" &&
  typeof v.confident === "boolean";
export function validWork(v: unknown): v is Work {
  return object(v) && Object.keys(v).length === 4 && work(v);
}
export function validReflection(v: unknown): v is Reflection {
  if (!object(v) || !iso(v.at) || typeof v.confident !== "boolean")
    return false;
  if (Object.keys(v).length === 2) return true;
  return (
    Object.keys(v).length === 4 &&
    validWork({
      reasoning: v.reasoning,
      output: v.output,
      confident: v.confident,
      assisted: true,
    })
  );
}
export function validDeck(v: unknown, updated: string): v is Deck {
  if (
    !object(v) ||
    Object.keys(v).length !== 2 ||
    !Array.isArray(v.order) ||
    !Array.isArray(v.entries)
  )
    return false;
  const { order, entries } = v;
  const n = order.length;
  if (
    (n !== 9 && n !== 69) ||
    entries.length > n ||
    new Set(order).size !== n ||
    !order.every(
      (id, i) =>
        Number.isInteger(id) &&
        id >= 0 &&
        id < n &&
        (n === 69 || stageOf(id) === Math.floor(i / 3)),
    )
  )
    return false;
  let last = "";
  for (const [i, e] of entries.entries()) {
    if (
      !object(e) ||
      !work(e) ||
      !iso(e.at) ||
      e.at < last ||
      e.at > updated ||
      !Object.keys(e).every((k) =>
        [
          "reasoning",
          "output",
          "confident",
          "assisted",
          "at",
          "choice",
          "checkedAt",
          "hintAt",
          "after",
        ].includes(k),
      )
    )
      return false;
    const id = order[i];
    if (stageOf(id) > 0) {
      const previous = order.indexOf(prior(id));
      if (previous < 0 || previous >= i) return false;
      const required = prerequisite(order, id);
      if (
        stageOf(id) === 2 &&
        Date.parse(e.at) < Date.parse(entries[required].checkedAt) + week
      )
        return false;
    }
    if (
      e.hintAt !== undefined &&
      (!iso(e.hintAt) || e.hintAt < e.at || e.hintAt > updated)
    )
      return false;
    if (e.choice === undefined)
      return (
        i === entries.length - 1 &&
        e.checkedAt === undefined &&
        e.after === undefined
      );
    if (
      !choice(e.choice) ||
      !iso(e.checkedAt) ||
      e.checkedAt < (e.hintAt ?? e.at) ||
      e.checkedAt > updated
    )
      return false;
    last = e.checkedAt;
    if (e.after !== undefined) {
      if (!Array.isArray(e.after) || !e.after.length || e.after.length > 5)
        return false;
      let prev = last;
      for (const note of e.after) {
        if (!validReflection(note) || note.at < prev || note.at > updated)
          return false;
        prev = note.at;
      }
    }
  }
  // The first unconsumed draw is displayed on read, before any rescheduling.
  const next = order[entries.length];
  return (
    next === undefined ||
    stageOf(next) === 0 ||
    prerequisite(order, next) < entries.length
  );
}
export type MixedStatus = {
  total?: number;
  done: number;
  matched: number[];
  assisted: number;
  due?: string;
  available: boolean;
};
