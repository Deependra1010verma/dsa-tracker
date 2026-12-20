import { cases as decisions } from "./defenses.js";
import type { Event, State } from "./contract.js";
import { applyDefense, defenseView } from "./defense.js";
import { briefs } from "./external.js";
import {
  investigationIds,
  investigation,
  labRefs,
  only,
  object,
  type Investigation,
} from "../engineering/contract.js";
import { cases, assessedSkill } from "../engineering/cases.js";
import { score } from "../engineering/service.js";
import type { Progress } from "../theory/contract.js";

export type Part = {
  key: string;
  stage: "initial" | "return" | "external" | "decision";
  project?: string;
  minutes: number;
};
export type Mock = {
  id: string;
  start: string;
  end: string;
  closed?: string;
  role: string;
  company: string;
  sections: (Part & { launch?: string; round?: string })[];
};
function requireMock(
  ok: unknown,
  why = "Invalid assessment configuration.",
): asserts ok {
  if (!ok) throw Error(why);
}
const label = (x: unknown): x is string =>
  typeof x === "string" &&
  x === x.trim() &&
  x.length <= 80 &&
  Array.from(x).every((c) => c.charCodeAt(0) >= 32);
function validPart(x: unknown, s: State): x is Part {
  if (object(x) && x.stage === "decision")
    return only(x, ["key", "stage", "minutes", "project"]) &&
      typeof x.key === "string" && x.key.startsWith("decision/") &&
      Object.hasOwn(decisions, x.key.slice(9)) && x.minutes === 15 &&
      (x.project === undefined || s.items.some(i =>
        i.id === x.project && i.kind === "project" && !i.archived));
  return (
    object(x) &&
    only(x, ["key", "stage", "minutes"]) &&
    typeof x.key === "string" &&
    typeof x.minutes === "number" &&
    (x.stage === "external"
      ? Object.hasOwn(briefs, x.key) && [15, 30, 45, 60, 90, 120].includes(x.minutes)
      : (x.stage === "initial" || x.stage === "return") &&
        investigation(x.key) &&
        x.minutes === 15)
  );
}
// Journal only coordinates immutable source attempts. No answers or derived marks are written here.
export function applyMock(s: State, e: Event) {
  const { data: d, id } = e.command,
    last = s.mocks?.at(-1);
  if (d.op === "start") {
    requireMock(
      !last || last.closed,
      "Finish the current session before starting another.",
    );
    requireMock(
      only(d, ["op", "role", "company", "sections", "edition"]) &&
        d.edition === 1 &&
        label(d.role) &&
        d.role &&
        label(d.company) &&
        Array.isArray(d.sections) &&
        d.sections.length > 0 &&
        d.sections.length <= 6 &&
        d.sections.every((x): x is Part => validPart(x,s)),
    );
    const sections = d.sections.map((x) => ({ ...x }));
    requireMock(
      new Set(sections.map((x) => x.key)).size === sections.length,
      "Choose distinct sections.",
    );
    const minutes = sections.reduce((n, x) => n + x.minutes, 0);
    requireMock(minutes <= 240, "Keep the session within four hours.");
    (s.mocks ??= []).push({
      id,
      role: d.role,
      company: d.company,
      sections,
      start: e.at,
      end: new Date(Date.parse(e.at) + minutes * 60000).toISOString(),
    });
    return;
  }
  requireMock(
    last && last.id === d.id && !last.closed,
    "This assessment is no longer active.",
  );
  if (d.op === "close") {
    requireMock(only(d, ["op", "id"]));
    last.closed = e.at;
    return;
  }
  const index = last.sections.findIndex((p) => !p.launch);
  requireMock(
    d.op === "launch" &&
      only(d, ["op", "id", "index"]) &&
      index >= 0 &&
      d.index === index,
    "Open the next unstarted section.",
  );
  const prior = last.sections[index - 1];
  if (prior?.round)
    requireMock(
      s.rounds.find((r) => r.id === prior.round)?.finished,
      "Finish the previous section first.",
    );
  const part = last.sections[index];
  part.launch = e.at;
  if (part.stage === "external" || part.stage === "decision") {
    applyDefense(s, {
      at: e.at,
      command: {
        ...e.command,
        action: "defense",
        data: {
          op: "start",
          ...(part.stage === "external" ? {external: true} : {}),
          ...(part.project ? {project: part.project} : {}),
          edition: 1,
          key: part.stage === "decision" ? part.key.slice(9) : part.key,
          minutes: part.minutes,
          guided: false,
        },
      },
    });
    part.round = id;
  }
}

const workFor = (rows: Progress[], key: Investigation) =>
  rows.find((r) => r._id === labRefs[key])?.lab;
export function availableSections(rows: Progress[], now: Date) {
  return investigationIds.map((key) => {
    const w = workFor(rows, key);
    const available: "initial" | "return" | undefined = !w
      ? "initial"
      : w.due && Date.parse(w.due) <= +now && !w.return
        ? "return"
        : undefined;
    return {
      key,
      path: cases[key].path,
      topic: assessedSkill(key, available === "return" ? "return" : "initial"),
      available,
      status: !w
        ? "Fresh"
        : !w.initial.submitted
          ? "In progress"
          : !w.due
            ? "Schedule from review"
            : w.return?.submitted
              ? "Reviewed"
              : w.return
                ? "Return started"
                : available
                  ? "Changed case due"
                  : "Waiting for return",
    };
  });
}
export function checkMockSources(s: State, rows: Progress[], e: Event) {
  const m = s.mocks!.at(-1)!;
  const { op, index } = e.command.data;
  if (op === "close") return;
  const available = availableSections(rows, new Date(e.at));
  for (const [i, p] of m.sections.entries()) {
    if (op === "launch" && i !== index) continue;
    if (p.stage !== "external" && p.stage !== "decision")
      requireMock(
        available.some((a) => a.key === p.key && a.available === p.stage),
        "This case has already opened or is not yet due. Return to the source record.",
      );
  }
  if (op === "launch" && Number(index) > 0) {
    const prior = m.sections[Number(index) - 1];
    requireMock(
      finishedBefore(prior, rows, e.at),
      "Finish the previous section first.",
    );
  }
}

// External order is checked during journal replay. Lab evidence lives in the
// theory collection, so check this edge on launch and on full restoration.
function finishedBefore(
  p: Mock["sections"][number],
  rows: Progress[],
  at: string,
) {
  if (p.stage === "external" || p.stage === "decision") return true;
  const entry = workFor(rows, p.key as Investigation)?.[p.stage];
  return !!(
    entry?.submitted &&
    p.launch &&
    entry.opened >= p.launch &&
    entry.submitted <= at
  );
}
export function validSessionLinks(s: State, rows: Progress[]) {
  return (s.mocks ?? []).every((m) =>
    m.sections.every((p, i) => {
      if (p.stage === "return") {
        const due = workFor(rows, p.key as Investigation)?.due;
        if (!due || due > m.start) return false;
      }
      return (
        !i || !p.launch || finishedBefore(m.sections[i - 1], rows, p.launch)
      );
    }),
  );
}
export function mockHistory(s: State, rows: Progress[]) {
  return (s.mocks ?? []).map((m) => ({
    ...m,
    sections: m.sections.map((p) => {
      const external = p.stage === "external",
        key = p.key as Investigation;
      const decision = p.stage === "decision" ? p.key.slice(9) : "";
      const title = decision ? decisions[decision].area : external ? briefs[p.key].area : cases[key].path;
      const topic = decision ? decision : external
        ? p.key
        : assessedSkill(key, p.stage === "return" ? "return" : "initial");
      const base = { ...p, title, topic };
      const blank = {
        ...base,
        opened: "",
        completed: "",
        assisted: false,
        exposed: false,
        late: false,
        checks: [] as boolean[],
        repairs: [] as string[],
        notes: "",
        confidence: "",
        inspection: undefined as number | undefined,
      };
      if (!p.launch) return blank;
      const inside = (t?: string) =>
        t && t >= p.launch! && (!m.closed || t <= m.closed) ? t : "";
      if (p.stage === "external" || p.stage === "decision") {
        const r = s.rounds.find((r) => r.id === p.round)!;
        const completed = inside(r.finished);
        const a = r.answers[topic],
          d = r.defense!;
        if (!completed)
          return { ...blank, opened: r.start, exposed: !!r.prior.length };
        const review = defenseView(r).debrief;
        const answers = [a, d.external?.run, d.follow];
        return {
          ...blank,
          opened: r.start,
          completed,
          confidence: a?.confidence ?? "",
          late: completed > m.end || completed > r.end,
          exposed: !!(
            r.prior.length ||
            r.reveals.length ||
            answers.some((x) => x?.exposed)
          ),
          assisted: !!(r.hints.length || answers.some((x) => x?.assisted)),
          notes: review
            ? [
                review.verdict,
                review.reasons,
                decision ? "Explanation ungraded" : d.external?.run?.work?.outcome ?? "No run reported",
              ].join(" · ")
            : decision ? "No locked decision. Unassessed." : "No locked plan. Unassessed.",
          repairs: review?.reasons
            ? [review.repair]
            : !a
              ? [
                  decision ? "Explain one choice and a counterexample." : "Rehearse an explicit plan and one failure case before coding.",
                ]
              : [],
        };
      }
      const w = workFor(rows, key),
        entry = w?.[p.stage],
        opened = inside(entry?.opened);
      if (!entry || !opened || !w) return blank;
      const completed = inside(entry.submitted);
      if (!completed) return { ...blank, opened };
      const result = score(key, w, p.stage)!;
      const c = cases[key][p.stage];
      return {
        ...blank,
        opened,
        completed,
        assisted: result.assisted,
        late: result.overtime || completed > m.end,
        checks: result.checks,
        confidence: entry.answer!.confidence,
        inspection: Date.parse(entry.inspected!) - Date.parse(opened),
        repairs: c.repair!.filter((_, i) => !result.checks[i]),
        notes: entry.lead
          ? "Initial hypothesis saved before inspection."
          : "No pre-inspection hypothesis recorded.",
      };
    }),
  }));
}
