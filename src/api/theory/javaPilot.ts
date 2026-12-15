// Stable transfer editions. Only public identifiers and wire types cross the bundle boundary.
export const pilotRoutes = {
  "java.alias@1": ["java/java:reference-copy", "java:reference-copy"],
  "java.snapshot@1": ["java/oop:records", "oop:records"],
  "java.publish@1": ["java/java:memory-model", "java:memory-model"],
  "java.reserve@1": ["java/java:atomicity", "java:atomicity"],
} as const;
export type PilotRef = keyof typeof pilotRoutes;
export const studioRoutes = {
  "flow.optional@1": ["java/java:optional/transfer", "java:optional"],
  "flow.streams@1": ["java/java:streams/transfer", "java:streams"],
  "flow.creation@1": ["java/oop:constructors/transfer", "oop:constructors"],
  "flow.balance@1": ["java/oop:encapsulation/transfer", "oop:encapsulation"],
  "flow.nulls@1": ["db/db:filtering/transfer", "db:filtering"],
  "flow.groups@1": ["db/db:aggregation/transfer", "db:aggregation"],
  "flow.context@1": [
    "hibernate/hibernate:context/transfer",
    "hibernate:context",
  ],
  "flow.flush@1": ["hibernate/hibernate:flush/transfer", "hibernate:flush"],
} as const;
export type StudioRef = keyof typeof studioRoutes;
export type TransferRef = PilotRef | StudioRef;
export const isStudioRef = (id: unknown): id is StudioRef =>
  typeof id === "string" && Object.hasOwn(studioRoutes, id);
export const isPilotRef = (id: unknown): id is TransferRef =>
  typeof id === "string" && (Object.hasOwn(pilotRoutes, id) || isStudioRef(id));
export function studioFor(id: string) {
  return (Object.keys(studioRoutes) as StudioRef[]).find(
    (ref) => studioRoutes[ref][1] === id,
  );
}
export function pilotFor(id: string) {
  return (Object.keys(pilotRoutes) as PilotRef[]).find(
    (key) => pilotRoutes[key][1] === id,
  );
}
export type Prediction = {
  prediction: number;
  mechanism: number;
  explanation: string;
  assisted: boolean;
  before: number;
};
export type Attempt = { first: Prediction; at: string; after?: number };
export type Pilot = { initial: Attempt; delayed?: Attempt };
export const delay = 7 * 86400000;
export type Prompt = {
  question: string;
  outcomes: string[];
  mechanisms: string[];
};
export type Review = {
  outcome: boolean;
  reason: boolean;
  detail: string;
  revisit: string;
};
export type CaseFile = {
  revision: string | null;
  prompt: Prompt;
  saved?: Attempt;
  review?: Review;
  due?: string;
};
