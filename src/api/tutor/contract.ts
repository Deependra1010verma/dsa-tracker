import type { LearningReference } from "../learning/identity.js";
import type { InterviewContent } from "../interview/contract.js";

export const contexts = {
  focused: "Focused learning",
  engineering: "Software engineering lab",
  projects:"Project Studio",
  career:"Career Center",
  light: "Low-energy revision",
  revision: "Revision first",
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
  frontend: "Frontend Engineering",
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
  | {kind:"career";id:string}
  | {kind:"project";project:string;stage:string}
  | { kind: "engineering"; id: string; stage: "initial" | "return" }
  | { kind: "knowledge"; id: string }
  | { kind: "mixed"; review?: number }
  | { kind: "problem" | "challenge"; id: string }
  | { kind: "java"; ref: LearningReference; section: "Practice" | "Review" }
  | { kind: "theory"; hash: string }
  | { kind: "question"; question: string; round?: string }
  | {
      kind: "interview";
      ref: InterviewContent;
      session?: string;
      timer?: number;
    };
export type Card = {
  knowledge?: string;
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
    | "adjust"
    | "start"
    | "pause"
    | "resume"
    | "end"
    | "done"
    | "skip"
    | "replace"
    | "up";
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
  guidance: {
    deadline?: { source: string; date: string; days: number };
    gap?: number;
    target: Settings["subject"];
    source: string;
  };
  week: {
    goal?: number;
    count: number;
    zone?: string;
    days: { date: string; reserved: number; available: number }[];
  };
  signals: {
    solved: number;
    flagged: number;
    reports: number;
    verified: number;
    fixed: number;
    experiments: number;
  };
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
        !(c.source==="Daily plan" && c.mode==="visual" && plan.some(p=>p.source==="Daily plan" && p.mode==="visual")) &&
        !(
          c.domain === "interview" && plan.some((p) => p.domain === "interview")
        ) &&
        !excluded.includes(c.key) &&
        c.minutes <= minutes,
    );
    // Reserve space for another domain when a shorter option is available.
    const fresh = fits.filter((c) => !plan.some((p) => p.domain === c.domain));
    const alternatives = mixed && fresh.length ? fresh : fits;
    const core = ["dsa", "theory", "interview"].filter(
      (d) => !plan.some((p) => p.domain === d),
    );
    // Keep the highest ranked feasible path through all three practice areas.
    const balanced =
      mixed && core.length
        ? alternatives.find(
            (c) =>
              core.includes(c.domain) &&
              core
                .filter((d) => d !== c.domain)
                .reduce(
                  (sum, d) =>
                    sum +
                    Math.min(
                      ...fits
                        .filter((f) => f.domain === d && f.target !== c.target)
                        .map((f) => f.minutes),
                    ),
                  c.minutes,
                ) <= minutes,
          )
        : undefined;
    const next =
      balanced ??
      (mixed && plan.length < 2
        ? (alternatives.find((c) =>
            fresh.some(
              (other) =>
                other.domain !== c.domain &&
                other.minutes + c.minutes <= minutes,
            ),
          ) ?? alternatives[0])
        : alternatives[0]);
    if (!next) break;
    plan.push(next);
    used.add(next.target);
    minutes -= next.minutes;
  }
  return plan;
}
