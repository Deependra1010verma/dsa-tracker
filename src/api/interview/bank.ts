import type { Exercise } from "../learning/javaCollections.js";
import type { LearningReference } from "../learning/identity.js";
import type { InterviewMode } from "./contract.js";

export type QuestionRole = "foundation" | "advanced" | "case" | "follow-up";
export type BankQuestion = Exercise & {
  id: string; topic: LearningReference; role: QuestionRole; sourceUrls: readonly string[];
  mistake?: string; from?: { exercise: string; seed: number };
};

export function seedRank(seed: number, value: string): number {
  let hash = 2166136261;
  for (const char of String(seed) + "/" + value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  // Mix the final bits so nearby seeds and role suffixes do not sort in the same order.
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}
const compare = (a: string, b: string) => a < b ? -1 : a === b ? 0 : 1;
function seededOrder<T>(values: readonly T[], seed: number, key: (value: T) => string) {
  return [...values].sort((a, b) => seedRank(seed, key(a)) - seedRank(seed, key(b)) || compare(key(a), key(b)));
}
const eligible: Record<InterviewMode, readonly QuestionRole[]> = {
  foundation: ["foundation", "case"], advanced: ["advanced", "case"],
  mixed: ["foundation", "advanced", "case"], practical: ["case", "advanced"],
};
export function planQuestions(questionGroups: readonly (readonly BankQuestion[])[], mode: InterviewMode, seed: number, avoid: readonly string[]) {
  const recent = new Set(avoid);
  const groups = seededOrder(questionGroups, seed, ([question]) => question.topic);
  const followUps = mode === "mixed" || mode === "practical" ? (["response", "rubric"] as const).map((kind) => {
    const candidates = groups.filter((group) => group[3].mode === kind);
    return candidates.find((group) => !recent.has(group[3].id)) ?? candidates[0];
  }) : [];
  const objective = groups.filter((group) => !followUps.includes(group)).map((group, index) => {
    const ranked = seededOrder(group.filter(({ role }) => eligible[mode].includes(role)), seed, ({ id }) => id);
    const fresh = ranked.filter(({ id }) => !recent.has(id));
    const candidates = fresh.length ? fresh : ranked;
    const preferredRole = mode === "foundation" ? "foundation" : mode === "advanced" ? "advanced" : mode === "practical" ? "case"
      : index < 3 ? "foundation" : index < 6 ? "advanced" : "case";
    // Eight questions in the dedicated modes prefer their characteristic format or difficulty.
    const preferred = index < 8 && candidates.find(({ role }) => role === preferredRole);
    return (preferred || candidates[0]).id;
  });
  return [...objective, ...followUps.map((group) => group[3].id)];
}
export function questionOptions(question: Pick<BankQuestion,"id" | "options" | "mode">, seed: number) {
  return question.mode !== "rubric" && question.options
    ? seededOrder(question.options, seed, (option) => question.id + "/" + option)
    : question.options;
}
