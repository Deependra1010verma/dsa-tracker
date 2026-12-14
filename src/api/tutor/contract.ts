import type { LearningReference } from "../learning/identity.js";
import type { InterviewContent } from "../interview/contract.js";

export const contexts = {
  focused: "Focused learning",
  light: "Low-energy revision",
  interview: "Interview preparation",
  dsa: "DSA practice",
  backend: "Backend engineering",
  mixed: "Mixed preparation",
};
export const goals = {
  balanced: "Balanced preparation",
  interviews: "DSA interview preparation",
  backend: "Java backend engineering",
  fundamentals: "CS fundamentals",
  design: "System design",
  working: "Working-professional learning",
};
export const studioSubjects = {
  oop: "Object-oriented design",
  db: "Databases and SQL",
  hibernate: "Hibernate",
  os: "Operating systems",
  net: "Computer networks",
  spring: "Spring Boot",
  lld: "Low-level design",
  hld: "High-level design",
  devops: "DevOps and cloud",
};
export const subjects = {
  any: "All subjects",
  dsa: "DSA",
  java: "Java",
  theory: "Theory Studio",
  interview: "Interview Lab",
  ...studioSubjects,
};
export const modes = {
  any: "Any mode",
  visual: "Visual explanation",
  recall: "Recall",
  practice: "Practice",
  interview: "Interview",
};
export type Settings = {
  minutes: number;
  context: keyof typeof contexts;
  goal: keyof typeof goals;
  subject: keyof typeof subjects;
  mode: keyof typeof modes;
};
export const defaults: Settings = {
  minutes: 20,
  context: "focused",
  goal: "balanced",
  subject: "any",
  mode: "any",
};
export const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
export function validSettings(v: unknown): v is Settings {
  return (
    object(v) &&
    Object.keys(v).length === 5 &&
    typeof v.minutes === "number" &&
    Number.isInteger(v.minutes) &&
    v.minutes >= 5 &&
    v.minutes <= 240 &&
    (
      [
        ["context", contexts],
        ["goal", goals],
        ["subject", subjects],
        ["mode", modes],
      ] as const
    ).every(
      ([k, opts]) =>
        typeof v[k] === "string" && Object.hasOwn(opts, v[k] as string),
    )
  );
}
export type Destination =
  | { kind:"mixed"; review?:number }
  | { kind: "problem" | "challenge"; id: string }
  | { kind: "java"; ref: LearningReference; section: "Practice" | "Review" }
  | { kind: "theory"; hash: string }
  | { kind: "interview"; ref: InterviewContent; session?: string };
export type Card = {
  key: string;
  target: string;
  title: string;
  domain: "dsa" | "java" | "theory" | "interview";
  mode: Exclude<Settings["mode"], "any">;
  minutes: number;
  reason: string;
  source: string;
  objective: string;
  produces: string;
  destination: Destination;
  theorySchedule?: { episode: string; expected: string };
  preview?: { labels: string[]; links?: number[][]; result: string };
  category:
    | "due"
    | "practice"
    | "continue"
    | "reinforce"
    | "prerequisite"
    | "diagnostic"
    | "explore";
  at?: string;
  due?: string;
  related?: string;
};
export type Entry = {
  key: string;
  signal: string;
  assignedAt: string;
  title: string;
  minutes: number;
  state: "pending" | "done" | "skipped";
  at?: string;
};
export type Session = {
  _id: string;
  edition: 1;
  revision: number;
  startedAt: string;
  updatedAt: string;
  active: boolean;
  phase: "running" | "paused" | "ended";
  settings: Settings;
  items: Entry[];
  dismissed: string[];
  receipts: { id: string; hash: string }[];
};
export type Change = {
  planRevision?: number;
  operation: string;
  expected: number;
  action:
    "start" | "pause" | "resume" | "end" | "done" | "skip" | "replace" | "up";
  session: string;
  key?: string;
  replacement?: string;
  keys?: string[];
  settings?: Settings;
};
export type Today = {
  viewed: number;
  ungraded: number;
  selfAssessed: number;
  transfer: number;
  reports: number;
  mistakes: number;
  objective: number;
  assisted: number;
  independentChecks: number;
  delayed: number;
  selfReviews: number;
  interviewSubmissions: number;
};
export type TutorView = {
  upcoming: { title: string; due: string }[];
  matches: Record<
    string,
    Record<string, { source: string; at: string; label: string }>
  >;
  settings: Settings;
  session: Session | null;
  cards: Card[];
  plan: string[];
  summary: Today;
  ended: { id: string; items: Entry[] }[];
  explanation: string;
  day: string;
};

export function fillPlan(
  cards: readonly Card[],
  minutes: number,
  mixed: boolean,
  excluded: readonly string[] = [],
) {
  const plan: Card[] = [];
  const used = new Set<string>();
  while (plan.length < 6) {
    const fits = cards.filter(
      (c) =>
        !used.has(c.target) &&
        !excluded.includes(c.key) &&
        c.minutes <= minutes,
    );
    const next =
      mixed && plan.length
        ? (fits.find((c) => !plan.some((p) => p.domain === c.domain)) ??
          fits[0])
        : fits[0];
    if (!next) break;
    plan.push(next);
    used.add(next.target);
    minutes -= next.minutes;
  }
  return plan;
}
