import { contexts, subjects } from "../tutor/contract.js";
export const areas = {
  ...subjects,
  architecture: "Backend architecture",
  communication: "Technical communication",
  project: "Project experience",
  behavior: "Behavioral practice",
};
export const roles: Record<string, string[]> = {
  "Software Development Engineer": ["dsa","oop","db","lld"],
  "Spring Boot Developer": ["spring","db","hibernate","net"],
  "Software Engineer": ["dsa", "oop", "db", "communication"],
  "Java Backend Developer": ["java", "spring", "hibernate", "db"],
  "Full-Stack Developer": ["net", "db", "oop", "project"],
  "Backend Software Engineer": ["db", "net", "hld", "devops"],
  "Product-company Software Engineer": ["dsa", "lld", "hld", "communication"],
};
export const legacyPhases = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];
export const phases = [
  ...legacyPhases,
  "Interested","Preparing","Referral requested","Screening","Assessment scheduled","Interview scheduled","Interview completed","Offer received","Closed",
];
export const sourceFields=["Source type","Source date","Verification","Job URL"] as const;
export const centerFields={
  goal:["Name","Role","Domain","Technology stack","Target companies","Target date","Preparation time","Priority","Focus skill","Notes"],
  company:["Company","Role","Goal",...sourceFields,"Requirements","Focus skill","Process notes","Research","Project"],
  feedback:["Application","Round","Round date","Questions encountered","Response quality","Interviewer feedback","My interpretation","Technical difficulty","Communication difficulty","Unanswered questions","Focus skill","Next objective"],
  achievement:["Name","Type","Recorded date","Description","Provenance","Reference","Project","Artifact","Artifact version"],
} as const;
export const additional=["Goal","Target","Channel","Deadline date","Source type","Source date","Verification","Requirements","Focus skill","Format","Referral status","Contact reference","Request date","Referral response","Referral notes","Project","Edition","Version","Claims","Approval","Outcome date"] as const;
export const fields = {
  ...centerFields,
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
export const testResults=["No run reported","Tests passed","Tests failed","Could not run"] as const;
export type WorkReport={
 implementation:""|typeof import("../attempt.js").reportOptions.implementation[number];
 edgeCases:""|typeof import("../attempt.js").reportOptions.edgeCases[number];
 outcome:typeof testResults[number];
 mistake:""|import("../attempt.js").MistakeCategory;
 ref:string;
 citation:({project:string}&import("./studio.js").Link)|null;
};
export type Answer = {
  work?:WorkReport;
  text: string;
  confidence: string;
  at: string;
  assisted: boolean;
  exposed: boolean;
};
export type DecisionDraft = {work?:WorkReport;text:string; confidence:string; choice:number; help:boolean; version:string};
export type Round = {
  defense?:{edition:1; external?:{run?:Answer}; choice?:number; follow?:Answer; draft?:DecisionDraft;
    repair?:{text:string;at:string}};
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
export type Roadmap = {
  target:string; horizon:string; focus:string; weekend:number; diagnostic:boolean;
  override?:{day:string; minutes:number};
  deferred?:{id:string;until:string}[];
};
export type State = {
  engagements?: Record<string,import("./engagement.js").Delivery>;
  roadmap?:Roadmap;
  mocks?:import("./assessment.js").Mock[];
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
    zone: "Asia/Kolkata",
    rules: [],
    blackouts: [],
    minutes: 30,
    light: 10,
  },
  blocks: [],
  rounds: [],
});
export const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function isCapstoneRound(r:Round){
  return r.defense?.external ? r.ids[0].startsWith("hld:") || r.ids[0].startsWith("lld:") && r.ids[0]!=="lld:reservation" :
    !!r.defense && ["project:ownership","project:tradeoff"].includes(r.ids[0]);
}
