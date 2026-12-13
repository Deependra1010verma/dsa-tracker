// Shared wire types. The answer key and scoring live in visualFeedback.ts on the server.
export const visualEdition = "journey.visual-recall@1";
export const jvmVisualEdition = "retained-export.recall@1";
export const indexVisualEdition = "finding-one.recall@1";
export const isolationVisualEdition = "same-query.recall@1";
export const locksVisualEdition = "waiting-forever.recall@1";
export const springVisualEdition = "order-service.recall@1";
export const lldVisualEdition = "design.lending.recall@1";
export const hldVisualEdition = "design.reporting.recall@1";
export const devopsVisualEdition = "delivery.versioned-rollback@1";
export type RecallEdition =
  typeof visualEdition | typeof jvmVisualEdition | typeof indexVisualEdition | typeof isolationVisualEdition | typeof locksVisualEdition | typeof springVisualEdition | typeof lldVisualEdition | typeof hldVisualEdition | typeof devopsVisualEdition;
export const activities = [
  "diagram",
  "interview",
  "transfer",
  "delayed",
] as const;
export type Activity = (typeof activities)[number];
export const isActivity = (v: unknown): v is Activity =>
  activities.some((key) => key === v);
export const isDiagram = (key: Activity) =>
  key === "diagram" || key === "delayed";
export type RecallAction =
  | {
      edition: RecallEdition;
      task: Activity;
      action: "hint" | "choices" | "reveal";
      answers?: string[];
    }
  | {
      edition: RecallEdition;
      task: Activity;
      action: "draft" | "submit";
      answers: string[];
    }
  | {
      edition: RecallEdition;
      task: "interview";
      action: "rubric";
      checks: number[];
    }
  | {
      edition: RecallEdition;
      task: "delayed";
      action: "schedule" | "postpone" | "skip";
    };
export type RecallAttempt = {
  id: string;
  startedAt: string;
  answers: string[];
  hintAt?: string;
  choicesAt?: string;
  exposedAt?: string;
  submittedAt?: string;
  checks?: number[];
};
export type VisualRecall = {
  edition: RecallEdition;
  attempts: Partial<Record<Activity, RecallAttempt>>;
  dueAt?: string;
};
export type Feedback = {
  hint?: string;
  choices?: string[];
  reference?: string[];
  sequence?: string[];
  matches?: boolean[];
};
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const only = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).every((k) => keys.includes(k));
const instant = (v: unknown): v is string =>
  typeof v === "string" &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
const validChecks = (v: unknown): v is number[] =>
  Array.isArray(v) &&
  v.length <= 7 &&
  v.every((n) => Number.isInteger(n) && n >= 0 && n < 7) &&
  new Set(v).size === v.length;
export function validAnswers(
  task: Activity,
  answers: unknown,
  complete: boolean,
): answers is string[] {
  const sizes = isDiagram(task)
    ? [40, 40, 40, 40]
    : task === "transfer"
      ? [50, 8, 1200]
      : [2200];
  return (
    Array.isArray(answers) &&
    answers.length === sizes.length &&
    answers.every(
      (s, i) =>
        typeof s === "string" &&
        s.length <= sizes[i] &&
        (!complete || !!s.trim() || (task === "transfer" && i === 2)),
    )
  );
}
export function validAction(
  v: unknown,
  edition: RecallEdition = visualEdition,
): v is RecallAction {
  if (
    !object(v) ||
    v.edition !== edition ||
    !isActivity(v.task) ||
    (edition !== visualEdition && v.task === "delayed")
  )
    return false;
  const keys = ["edition", "task", "action"];
  switch (v.action) {
    case "draft":
    case "submit":
      return (
        only(v, [...keys, "answers"]) &&
        validAnswers(v.task, v.answers, v.action === "submit")
      );
    case "rubric":
      return (
        only(v, [...keys, "checks"]) &&
        v.task === "interview" &&
        validChecks(v.checks)
      );
    case "schedule":
    case "postpone":
    case "skip":
      return only(v, keys) && v.task === "delayed";
    case "choices":
      if (!isDiagram(v.task)) return false;
      return (
        only(v, [...keys, "answers"]) &&
        (v.answers === undefined || validAnswers(v.task, v.answers, false))
      );
    case "hint":
    case "reveal":
      return (
        only(v, [...keys, "answers"]) &&
        (v.answers === undefined || validAnswers(v.task, v.answers, false))
      );
    default:
      return false;
  }
}
export function validVisual(
  v: unknown,
  updated: string,
  edition: RecallEdition = visualEdition,
): v is VisualRecall {
  if (
    !object(v) ||
    !only(v, ["edition", "attempts", "dueAt"]) ||
    v.edition !== edition ||
    !object(v.attempts)
  )
    return false;
  if (
    edition !== visualEdition &&
    (v.dueAt !== undefined || v.attempts.delayed !== undefined)
  )
    return false;
  if (v.dueAt !== undefined && (!instant(v.dueAt) || !v.attempts.diagram))
    return false;
  const ids = new Set<string>();
  for (const [key, row] of Object.entries(v.attempts)) {
    if (
      !isActivity(key) ||
      !object(row) ||
      !only(row, [
        "id",
        "startedAt",
        "answers",
        "hintAt",
        "choicesAt",
        "exposedAt",
        "submittedAt",
        "checks",
      ]) ||
      typeof row.id !== "string" ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(row.id) ||
      ids.has(row.id) ||
      !instant(row.startedAt) ||
      row.startedAt > updated ||
      !validAnswers(key, row.answers, row.submittedAt !== undefined)
    )
      return false;
    ids.add(row.id);
    for (const when of [
      row.hintAt,
      row.choicesAt,
      row.exposedAt,
      row.submittedAt,
    ]) {
      if (
        when !== undefined &&
        (!instant(when) || when < row.startedAt || when > updated)
      )
        return false;
    }
    if (
      (row.submittedAt !== undefined && row.submittedAt !== row.exposedAt) ||
      (row.choicesAt !== undefined && !isDiagram(key)) ||
      (row.checks !== undefined &&
        (key !== "interview" ||
          !row.submittedAt ||
          !validChecks(row.checks))) ||
      [row.hintAt, row.choicesAt].some(
        (at) =>
          typeof at === "string" &&
          typeof row.exposedAt === "string" &&
          at > row.exposedAt,
      ) ||
      (key === "delayed" && (!instant(v.dueAt) || row.startedAt < v.dueAt))
    )
      return false;
  }
  return (
    v.dueAt === undefined ||
    (object(v.attempts.diagram) &&
      instant(v.attempts.diagram.exposedAt) &&
      v.dueAt > v.attempts.diagram.exposedAt)
  );
}
export function updateVisual(
  current: VisualRecall | undefined,
  input: RecallAction,
  id: string,
  at: string,
): VisualRecall | null {
  const state: VisualRecall = structuredClone(
    current ?? { edition: input.edition, attempts: {} },
  );
  if (state.edition !== input.edition) return null;
  const { action, task } = input;
  if (action === "schedule" || action === "postpone" || action === "skip") {
    if (
      !state.attempts.diagram?.exposedAt ||
      state.attempts.delayed ||
      (action === "schedule" ? !!state.dueAt : !state.dueAt)
    )
      return null;
    if (action === "skip") delete state.dueAt;
    else
      state.dueAt = new Date(
        Math.max(Date.parse(at), Date.parse(state.dueAt ?? at)) +
          (action === "schedule" ? 3 : 1) * 86400000,
      ).toISOString();
    return state;
  }
  if (task === "delayed" && (!state.dueAt || state.dueAt > at)) return null;
  if (
    !state.attempts[task] &&
    Object.values(state.attempts).some((a) => a.id === id)
  )
    return null;
  const attempt = state.attempts[task] ?? {
    id,
    startedAt: at,
    answers: isDiagram(task)
      ? ["", "", "", ""]
      : task === "transfer"
        ? ["", "", ""]
        : [""],
  };
  state.attempts[task] = attempt;
  if (input.action === "rubric" && attempt.submittedAt) {
    attempt.checks = input.checks;
    return state;
  }
  if (attempt.exposedAt || input.action === "rubric") return null;
  if ("answers" in input && input.answers) attempt.answers = input.answers;
  switch (input.action) {
    case "draft":
    case "submit":
      if (input.action === "submit") {
        attempt.submittedAt = at;
        attempt.exposedAt = at;
      }
      break;
    case "hint":
      attempt.hintAt ??= at;
      break;
    case "choices":
      attempt.choicesAt ??= at;
      break;
    case "reveal":
      attempt.exposedAt = at;
      break;
  }
  return state;
}
