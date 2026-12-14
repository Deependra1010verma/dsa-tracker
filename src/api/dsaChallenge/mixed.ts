// V1 is intentionally opaque to the learner client. Authored exercises and keys live on the server.
export const mixedRef = "dsa.mixed@1";
export const week = 7 * 86400000;
export type Work = {
  reasoning: string;
  output: string;
  assisted: boolean;
  confident: boolean;
};
export type Entry = Work & { at: string; choice?: number; checkedAt?: string };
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
export function validDeck(v: unknown, updated: string): v is Deck {
  if (
    !object(v) ||
    Object.keys(v).length !== 2 ||
    !Array.isArray(v.order) ||
    v.order.length !== 9 ||
    new Set(v.order).size !== 9 ||
    !v.order.every(
      (n, i) =>
        Number.isInteger(n) &&
        n >= 0 &&
        n < 9 &&
        Math.floor(n / 3) === Math.floor(i / 3),
    ) ||
    !Array.isArray(v.entries) ||
    v.entries.length > 9
  )
    return false;
  const entries = v.entries;
  let last = "";
  return entries.every((e, i) => {
    if (
      !object(e) ||
      !work(e) ||
      !iso(e.at) ||
      e.at < last ||
      e.at > updated ||
      (i >= 6 && Date.parse(e.at) < Date.parse(entries[5].checkedAt) + week)
    )
      return false;
    if (e.choice === undefined)
      return i === entries.length - 1 && Object.keys(e).length === 5;
    if (
      !choice(e.choice) ||
      !iso(e.checkedAt) ||
      e.checkedAt < e.at ||
      e.checkedAt > updated ||
      Object.keys(e).length !== 7
    )
      return false;
    last = e.checkedAt;
    return true;
  });
}
export type MixedStatus = {
  done: number;
  matched: number[];
  assisted: number;
  due?: string;
  available: boolean;
};
