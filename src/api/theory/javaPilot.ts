// Stable transfer editions. Only public identifiers and wire types cross the bundle boundary.
export const pilotRoutes = {
  "java.alias@1": ["java/java:reference-copy", "java:reference-copy"],
  "java.snapshot@1": ["java/oop:records", "oop:records"],
  "java.publish@1": ["java/java:memory-model", "java:memory-model"],
  "java.reserve@1": ["java/java:atomicity", "java:atomicity"],
} as const;
export type PilotRef = keyof typeof pilotRoutes;
export const isPilotRef = (id: unknown): id is PilotRef =>
  typeof id === "string" && Object.hasOwn(pilotRoutes, id);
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
