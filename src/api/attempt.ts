export const outcomes = [
  "Unsuccessful",
  "Solved with hints",
  "Solved independently",
  "Optimal solution",
  "Recalled after a delay",
] as const;
export type Attempt = {
  id: string;
  startedAt: string;
  finishedAt: string;
  outcome: (typeof outcomes)[number];
  hints: number;
  lesson: string;
};
export function validAttempt(a: Attempt) {
  return (
    a &&
    typeof a.id === "string" &&
    /^[\da-f-]{36}$/.test(a.id) &&
    outcomes.includes(a.outcome) &&
    Number.isSafeInteger(a.hints) &&
    a.hints >= 0 &&
    a.hints <= 100 &&
    typeof a.lesson === "string" &&
    a.lesson.length <= 10000 &&
    typeof a.startedAt === "string" &&
    typeof a.finishedAt === "string" &&
    Date.parse(a.finishedAt) >= Date.parse(a.startedAt) &&
    Date.parse(a.finishedAt) <= Date.now() + 60000
  );
}
