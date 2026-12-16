import type { Problem } from "../appTypes";
import { toDateKey } from "./activityUtils";

export { checkPlan, monthPattern, planLimit, type PersonalPlan } from "../api/personalPlan";

export function monthlySolved(
  problems: Pick<Problem, "_id" | "status" | "solvedAt">[],
  month: string,
) {
  return new Set(
    problems
      .filter(
        (p) =>
          p.status === "solved" &&
          p.solvedAt &&
          toDateKey(new Date(p.solvedAt)).slice(0, 7) === month,
      )
      .map((p) => p._id),
  ).size;
}
