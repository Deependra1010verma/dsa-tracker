import { contexts, subjects } from "../tutor/contract.js";
export const areas = {
  ...subjects,
  architecture: "Backend architecture",
  communication: "Technical communication",
  project: "Project experience",
  behavior: "Behavioral practice",
};
export const roles: Record<string, string[]> = {
  "Software Engineer": ["dsa", "oop", "db", "communication"],
  "Java Backend Developer": ["java", "spring", "hibernate", "db"],
  "Full-Stack Developer": ["net", "db", "oop", "project"],
  "Backend Software Engineer": ["db", "net", "hld", "devops"],
  "Product-company Software Engineer": ["dsa", "lld", "hld", "communication"],
};
export const phases = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];
export const fields = {
  profile: [
    "Current role",
    "Target roles",
    "Career direction",
    "Target companies",
    "Experience",
    "Compensation goal",
    "Target date",
    "Interview date",
    "Role template",
    "Requirements",
    "Priority",
  ],
  application: [
    "Company",
    "Role",
    "Job URL",
    "Applied date",
    "Status",
    "Interview stage",
    "Interview date",
    "Follow-up date",
    "Notes",
    "Outcome",
  ],
  project: [
    "Name",
    "Visibility",
    "Objective",
    "Technologies",
    "Architecture",
    "Contribution",
    "Challenge",
    "Decision",
    "Lessons",
    "Reported outcome",
    "Interview discussion",
  ],
  milestone: [
    "Name",
    "Subject",
    "Target date",
    "Success criterion",
    "Evidence note",
    "State",
  ],
  skill: ["Subject", "Experience", "Self-assessment", "Improvement area"],
  preset: [
    "Name",
    "Subjects",
    "Level",
    "Experience lens",
    "Minutes",
    "Questions",
    "Mode",
    "Guidance",
  ],
} as const;
export const roundModes = [
  "Question practice",
  "Timed technical",
  "System design",
  "Project deep dive",
  "Behavioral",
  "Full mock",
];
export const levels = ["Any", "foundation", "practical", "advanced"];
export const lenses = ["Foundations", "Working engineer", "Technical lead"];
export const plannerContexts = {
  office: "Office day",
  busy: "Busy office day",
  weekend: "Weekend",
  holiday: "Holiday",
  ...contexts,
};
export type Kind = keyof typeof fields;
export type Values = Record<string, string>;
export type Item = {
  id: string;
  kind: Kind;
  values: Values;
  archived: boolean;
  updated: string;
  history: { at: string; changes: string[] }[];
};
export type Rule = {
  day: number;
  kind:
    | "Study"
    | "Office"
    | "Remote work"
    | "Commute"
    | "Sleep"
    | "Commitment"
    | "Rest";
  start: string;
  end: string;
};
export type Availability = {
  zone: string;
  rules: Rule[];
  blackouts: string[];
  exceptions?: { date: string; start: string; end: string }[];
  minutes: number;
  light: number;
};
export type Block = {
  id: string;
  start: string;
  minutes: number;
  keys: string[];
  titles: string[];
  settings: import("../tutor/contract.js").Settings;
  state: "planned" | "skipped";
  startedAt?: string;
};
export type Answer = {
  text: string;
  confidence: string;
  at: string;
  assisted: boolean;
  exposed: boolean;
};
export type Round = {
  rubricEdition?: 1 | 2;
  id: string;
  config: Values;
  project: string;
  ids: string[];
  start: string;
  end: string;
  finished: string;
  answers: Record<string, Answer>;
  drafts: Record<
    string,
    { text: string; confidence: string; at: string; version: string }
  >;
  hints: string[];
  reveals: string[];
  followups: Record<string, string>;
  sections: string[];
  reviews: Record<string, string>;
  prior: string[];
};
export type ScheduleChange = {
  action: "plan" | "move" | "skip" | "end-day" | "start-block";
  at: string;
  scheduled?: string;
};
export type State = {
  studios?:Record<string,import("./studio.js").Studio>;
  items: Item[];
  availability: Availability;
  blocks: Block[];
  rounds: Round[];
};
export type Command = {
  id: string;
  expected: number;
  action: string;
  data: Record<string, unknown>;
};
export type Event = { command: Command; at: string; selected?: string[]; rubricEdition?: 2 };
export type Journal = { _id: "career@1"; events: Event[] };
export const blank = (): State => ({
  items: [],
  availability: {
    zone: "UTC",
    rules: [],
    blackouts: [],
    minutes: 30,
    light: 10,
  },
  blocks: [],
  rounds: [],
});
export const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
