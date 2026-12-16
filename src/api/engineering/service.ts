import { investigation, assessmentMinutes } from "./contract.js";
import { mistakeCategories } from "../attempt.js";
import { cases, compare, assessedSkill } from "./cases.js";
import { paths } from "./production.js";
import { checksum } from "../checksum.js";
import {
  labRefs,
  allLabs as labs,
  validAnswer,
  validJournal,
  validPractice,
  practiceLimit,
  productionLabs,
  object,
  only,
  delay,
  type Work,
  type Lab,
  type Stage,
} from "./contract.js";
import { validProgress, type Progress } from "../theory/contract.js";
export function transition(
  id: Lab,
  current: Progress | null | undefined,
  input: unknown,
  now: Date,
): Progress | null {
  if (
    !object(input) ||
    !only(input, ["operation", "revision", "stage", "action", "value"]) ||
    !["initial", "return"].includes(String(input.stage)) ||
    typeof input.stage !== "string" ||
    typeof input.operation !== "string" ||
    (current && current._id !== labRefs[id])
  )
    return null;
  const hash = checksum(input);
  if (input.operation === current?.revision)
    return current.fingerprint === hash ? current : null;
  if (input.revision !== (current?.revision ?? null)) return null;
  const at = now.toISOString(),
    stage = input.stage as Stage,
    action = input.action,
    v = input.value;
  if (current && current.updatedAt > at) return null;
  if (!current && (stage !== "initial" || action !== "open")) return null;
  const w: Work = structuredClone(current?.lab ?? { initial: { opened: at } });
  if (stage === "return" && (!w.due || w.due > at)) return null;
  const e = w[stage];
  if (["open", "hint", "schedule"].includes(String(action)) && v !== undefined)
    return null;
  if (action === "open") {
    if (current && e) return null;
    w[stage] = { opened: at };
  } else if (!e) return null;
  else if (
    action === "journal" &&
    stage === "initial" &&
    w.initial.submitted &&
    validJournal(v)
  ) {
    w.journal = v;
    w.recorded = at;
  } else if (
    action === "schedule" &&
    stage === "initial" &&
    e.submitted &&
    !w.due
  ) {
    w.due = new Date(Date.parse(e.submitted) + delay).toISOString();
  } else if (action === "practice" && e.submitted && validPractice(v)) {
    const history = (e.practice ??= []);
    if (history.length >= practiceLimit) return null;
    history.push({ at, response: v });
  } else if (e.submitted) return null;
  else if (action === "inspect" && !e.inspected) {
    if (v !== undefined) {
      if (
        !investigation(id) ||
        !validAnswer(v, false) ||
        Object.entries(v).some(([k, value]) => k !== "hypothesis" && !!value)
      )
        return null;
      e.answer = v;
    }
    if (investigation(id) && e.answer?.hypothesis.trim())
      e.lead = e.answer.hypothesis;
    e.inspected = at;
  } else if (action === "draft" && validAnswer(v, false)) e.answer = v;
  else if (!e.inspected) return null;
  else if (action === "hint" && !e.hint) e.hint = at;
  else if (action === "submit" && validAnswer(v, true)) {
    e.answer = v;
    e.submitted = at;
    e.exposed = at;
  } else return null;
  const next = {
    _id: labRefs[id],
    updatedAt: at,
    revision: input.operation,
    fingerprint: hash,
    position: null,
    predictions: {},
    recall: {},
    lab: w,
  };
  return validProgress(next) ? next : null;
}
export function score(id: Lab, w: Work, stage: Stage) {
  const e = w[stage];
  if (!e?.submitted || !e.answer) return;
  const answer = e.answer;
  const checks = cases[id][stage].expected.map(
    (n, i) => n === Number(i ? answer.second : answer.first),
  );
  return {
    checks,
    matched: checks.every(Boolean),
    overtime:
      investigation(id) &&
      Date.parse(e.submitted) - Date.parse(e.opened) >
        assessmentMinutes * 60000,
    assisted: !!e.hint || answer.help === "With help",
  };
}
export function summary(id: Lab, row?: Progress | null) {
  const { goal, minutes, level, path, skill, requires, initial } = cases[id];
  const w = row?.lab;
  return {
    id,
    production: productionLabs.includes(id),
    investigation: investigation(id),
    goal,
    minutes,
    level,
    path,
    skill,
    requires,
    title: initial.title,
    started: !!w,
    submitted: w?.initial.submitted,
    due: w?.due,
    done: w?.return?.submitted,
    inspected: w?.initial.inspected,
  };
}
export function inventory(rows: Progress[]) {
  return labs.map((id) =>
    summary(
      id,
      rows.find((r) => r._id === labRefs[id]),
    ),
  );
}
export function view(
  id: Lab,
  row: Progress | null | undefined,
  now: Date,
  stage: Stage,
) {
  const w = row?.lab,
    e = w?.[stage],
    lab = cases[id],
    c = lab[stage];
  if (stage === "return" && (!w?.due || Date.parse(w.due) > +now)) return;
  const result = w && score(id, w, stage);
  return {
    ...summary(id, row),
    skill: assessedSkill(id, stage),
    stage,
    revision: row?.revision ?? null,
    entry: e,
    clock:
      investigation(id) && e
        ? {
            server: +now,
            deadline: Date.parse(e.opened) + assessmentMinutes * 60000,
          }
        : undefined,
    task: e
      ? {
          title: c.title,
          brief: c.brief,
          code: c.code,
          board: e.inspected ? c.board : undefined,
          trace: e.inspected ? c.trace : undefined,
          probe: e.inspected ? c.probe : undefined,
          hint: e.hint ? c.hint : undefined,
        }
      : undefined,
    review: result
      ? {
          ...result,
          repair: c.repair?.flatMap((step, i) =>
            result.checks[i]
              ? []
              : [
                  {
                    step,
                    category: mistakeCategories[i ? "state" : "model"][0],
                  },
                ],
          ),
          expected: c.expected,
          timeline:
            stage === "initial" && (id === "relay" || id === "rollout")
              ? paths[id]
              : undefined,
          experiment: compare(id, stage === "return"),
          explanation: c.explanation,
          alternative: c.alternative,
          verify: c.verify,
          reflection: c.reflection,
        }
      : undefined,
    external:
      stage === "initial" && result
        ? {
            assignment: lab.assignment,
            starter: lab.starter,
            journal: w?.journal,
            recorded: w?.recorded,
          }
        : undefined,
  };
}
export type View = NonNullable<ReturnType<typeof view>>;
export type Summary = ReturnType<typeof summary>;
