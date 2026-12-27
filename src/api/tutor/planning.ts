import {upcoming} from "../career/center.js";
import type { State } from "../career/contract.js";
import { roles } from "../career/contract.js";
import { dayOffset, localDate, windows, validDay, limit } from "../career/calendar.js";
import { studyDayKey } from "../studyCalendar.js";
import { subjects, type Settings, type Card } from "./contract.js";
import type { Evidence } from "./engine.js";
import catalog from "./catalog.js";

const dayMs = 86400000;
const available = (
  subject: string | undefined,
): subject is Settings["subject"] =>
  !!subject && Object.hasOwn(subjects, subject) && subject !== "any";
const byId = new Map(catalog.map((c) => [c.id, c]));
const examples: Record<string, string> = {
  "project:tradeoff": "a project architecture trade-off",
  "project:incident": "a project debugging investigation",
  "project:ownership":"your contribution to one project",
  "behavior:conflict": "a technical disagreement",
  "behavior:learning": "how feedback changed your work",
  "behavior:ownership": "a mistake you owned",
  "hld:case-export": "a report export service",
  "lld:case-lending": "a lending desk design",
};
const drills: Record<string, string[]> = {
  java: ["java:reference-copy", "java:atomicity", "java:collections"],
  oop: ["oop:records", "oop:classes"],
  db: ["db:relational", "db:filtering", "db:joins", "db:transactions"],
  hibernate: ["hibernate:entities", "hibernate:flush", "hibernate:n-plus-one"],
  spring: ["spring:boot", "spring:mvc", "spring:validation", "spring:transactions"],
  os: ["os:processes", "os:syscalls", "os:scheduling", "os:deadlock"],
  net: ["net:layers", "net:ip", "net:dns", "net:transport", "net:http"],
  lld: ["lld:requirements", "lld:case-lending"],
  hld: ["hld:queues", "hld:case-export"],
  devops: ["devops:release", "devops:containers"],
  frontend: ["frontend:api-recovery", "frontend:races", "frontend:forms"],
  theory: ["db:transactions", "net:http", "os:threads"],
};
// A review link is a question to test, never a grade or a prerequisite lock.
export const bridges: Record<string, [string, string]> = {
  frontend: [
    "spring:idempotency",
    "If a save reply disappears, what evidence tells you whether the original command committed?",
  ],
  oop: [
    "java:reference-copy",
    "If a constructor keeps a caller’s list, can a later change break the object's invariant?",
  ],
  db: [
    "java:atomicity",
    "Compare a lost update in memory with a transaction. Which resource must each operation protect?",
  ],
  hibernate: [
    "db:isolation",
    "After a flush, which transaction can observe the write? Separate SQL execution from commit.",
  ],
  spring: [
    "java:exceptions",
    "Which exception crosses the service boundary and what should roll back?",
  ],
  hld: [
    "net:transport",
    "When a request times out, could the server already have committed it? Explain the retry policy.",
  ],
  lld: [
    "oop:records",
    "Which values can callers still mutate after a constructor returns?",
  ],
};
export function planningContext(
  e: Evidence,
  s: Settings,
  day: string,
  now: Date,
) {
  const items = (e.career?.items ?? []).filter((i) => !i.archived);
  const profile = items.find((i) => i.kind === "profile")?.values;
  const dates = [
    { date: e.preferences?.interviewDate ?? "", source: "Study preferences" },
    ...items
      .filter(
        (i) =>
          i.kind === "profile" ||
          (i.kind === "application" &&
            upcoming(i.values)),
      )
      .map((i) => ({
        date: i.values["Interview date"],
        source: i.kind === "profile" ? "Career profile" : "Active application",
      })),
  ]
    .filter((x) => validDay(x.date) && x.date >= day)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.source.localeCompare(b.source),
    );
  const first = dates[0];
  const deadline = first
    ? { ...first, days: (Date.parse(first.date) - Date.parse(day)) / dayMs }
    : undefined;
  const milestone = items
    .filter(
      (i) =>
        i.kind === "milestone" &&
        i.values.State !== "Learner-confirmed" &&
        available(i.values.Subject),
    )
    .sort(
      (a, b) =>
        (a.values["Target date"] || "9999").localeCompare(
          b.values["Target date"] || "9999",
        ) || a.id.localeCompare(b.id),
    )[0];
  const template = profile?.["Role template"];
  const role =
    template && Object.hasOwn(roles, template)
      ? roles[template].find(available)
      : undefined;
  const application=deadline&&deadline.days<=14?items.find(i=>i.kind==="application"&&upcoming(i.values)&&i.values["Interview date"]===deadline.date):undefined;
  const linked=items.find(i=>i.id===application?.values.Target);
  const goal=items.find(i=>i.id===application?.values.Goal);
  const format=application?.values.Format;
  const focus=application?.values["Focus skill"]||linked?.values["Focus skill"]||goal?.values["Focus skill"];
  const area = focus?.split(":")[0];
  const directed = area === "project" || area === "behavior" ? "interview" : area || (format==="Coding"?"dsa":format==="System design"?"hld":format==="Project"||format==="Behavioral"?"interview":goal?.values.Priority);
  const goals=items.filter(i=>i.kind==="goal");
  const sole=goals.length===1?goals[0].values:undefined;
  const options: [string | undefined, string][] = [
    [s.subject, "session subject"],
    [directed, "scheduled interview focus"],
    [
      s.goal === "backend"
        ? "java"
        : s.goal === "design"
          ? "hld"
          : s.goal === "interviews"
            ? "dsa"
            : s.goal === "fundamentals"
              ? "theory"
              : undefined,
      "learning goal",
    ],
    [profile?.Priority, "career priority"],
    [sole?.Priority || sole?.["Focus skill"]?.split(":")[0],"active goal"],
    [milestone?.values.Subject, "open milestone"],
    [role, "chosen role template"],
  ];
  const [target, source] = options.find(([v]) => available(v)) ?? [
    "any",
    "balanced preparation",
  ];
  const times = [
    ...(e.historicalActivity ?? []).map((a) => a.at),
    ...e.problems.flatMap((p) => [
      ...(p.attempts ?? []).map((a) => a.finishedAt),
      ...(p.reviewOutcomes ?? []).map((r) =>
        new Date(r.reviewedAt).toISOString(),
      ),
      ...(p.challengeSessions ?? []).map(
        (c) => c.events.at(-1)?.at ?? c.startedAt,
      ),
    ]),
    ...e.java.flatMap((r) => [r.attempts.at(-1)?.at, r.reviews.at(-1)?.at]),
    ...e.theory.map((r) => r.updatedAt),
    ...e.interviews.map(
      (r) => r.completion?.at ?? r.writes.at(-1)?.at ?? r.startedAt,
    ),
    ...(e.career?.rounds ?? []).flatMap((r) => [
      r.finished,
      r.start,
      r.defense?.external?.run?.at,
      r.defense?.follow?.at,
      r.defense?.repair?.at,
      ...Object.values(r.answers).map((a) => a.at),
    ]),
  ];
  const latest = times.reduce<string>(
    (last, value) =>
      value && value > last && value <= now.toISOString() ? value : last,
    "",
  );
  const gap = latest
    ? Math.floor((+now - Date.parse(latest)) / dayMs)
    : undefined;
  return {
    deadline,
    target: target as Settings["subject"],
    question: source==="scheduled interview focus"?(focus&&(byId.has(focus)||Object.hasOwn(examples,focus))?focus:format==="Project"?"project:ownership":undefined):undefined,
    source,
    gap: gap !== undefined && gap >= 14 ? gap : undefined,
  };
}
export function rehearsals(
  e: Evidence,
  s: Settings,
  ctx: ReturnType<typeof planningContext>,
  now: Date,
  held: readonly string[],
  budgetFor: (key: string) => number,
) {
  const { deadline, target, source } = ctx;
  const soon = deadline && deadline.days <= 14;
  const cards: Card[] = [];
  const rounds = e.career?.rounds ?? [];

  const focus = target === "dsa" ? "dsa" : drills[target] ? target : "any";
  const choices = drills[focus] ?? [
    "behavior:learning",
    "behavior:ownership",
    "behavior:conflict",
  ];
  const prefix = soon
    ? deadline.days === 0
      ? "Your interview is today."
      : "Interview in " +
        deadline.days +
        (deadline.days === 1 ? " day." : " days.")
    : "Interview practice.";
  const base =
    focus === "any"
      ? "one behavioral example"
      : focus === "dsa"
        ? "one algorithm decision"
        : subjects[target];
  const duration = (n: number) => (n >= 15 ? 15 : n >= 10 ? 10 : 5);
  const steps = (minutes: number) =>
    minutes === 5
      ? "Spend 3 minutes answering aloud and 2 checking one assumption."
      : minutes === 10
        ? "Use 2 minutes to clarify, 5 to answer and 3 to test an edge case."
        : "Use 3 minutes to frame the problem, 8 to explain and 4 to challenge your answer.";
  const chosen = rounds
    .filter(
      (r) =>
        !r.finished &&
        (r.defense ? !r.defense.follow : r.ids.some((q) => !r.answers[q])) &&
        (!r.end || Date.parse(r.end) > +now),
    )
    .sort((a, b) => b.start.localeCompare(a.start));
  for (const r of chosen) {
    const q = r.defense ? r.ids[0] : r.ids.find((id) => !r.answers[id])!;
    const implementing=r.defense?.external && r.answers[q] && !r.defense.external.run;
    const key=r.defense ? "decision/"+r.id+(implementing?"/run":r.answers[q]?"/follow":"/first") : "round/" + r.id;
    const timed = r.end ? Math.ceil((Date.parse(r.end) - +now) / 60000) : 0;
    cards.push({
      key,
      target: "question/" + q,
      title:
        r.ids.length === 1
          ? "Continue your interview question"
          : "Answer one remaining interview question",
      domain: "interview",
      mode: "interview",
      minutes: timed || duration(budgetFor(key)),
      category: "continue",
      source: "Saved question / " + r.id,
      at: r.start,
      reason:
        prefix +
        " You have a saved round. Return to it before starting another.",
      objective:
        implementing ? "Return from your IDE and record what you tried and tested." :
        r.defense && r.answers[q] ? "Defend the changed constraint and give a counterexample." :
        "Select the first unanswered question. Finish that response within your time budget.",
      produces: r.defense?.external?"Private rehearsal notes. External work is unverified.":"A written response. Free text is ungraded.",
      destination: { kind: "question", question: q, round: r.id },
    });
  }
  const wanted =
    soon ||
    s.context === "interview" ||
    s.subject === "interview" ||
    s.mode === "interview" ||
    s.context === "mixed" ||
    s.goal === "interviews";
  const prompts = new Set([
    ...(ctx.question?[ctx.question]:[]),
    ...choices,
    ...held.filter((k) => k.startsWith("question/")).map((k) => k.slice(9)),
  ]);
  if (wanted || held.some((k) => k.startsWith("question/")))
    for (const q of prompts) {
      if (
        !byId.has(q)&&!Object.values(drills).some((ids) => ids.includes(q)) &&
        !Object.hasOwn(examples, q)
      )
        continue;
      const key = "question/" + q;
      const minutes = duration(budgetFor(key));
      const inProgress = chosen.find((r) => !r.defense && r.ids.includes(q) && !r.answers[q]);
      if (inProgress && !held.includes(key)) continue;
      const last = rounds.filter(r=>!r.defense)
        .filter((r) => r.ids.includes(q))
        .map((r) => r.answers[q]?.at ?? (r.reveals.includes(q) ? r.start : ""))
        .sort()
        .at(-1);
      if (last && +now - Date.parse(last) < dayMs && !held.includes(key))
        continue;
      if (focus === "dsa" && !held.includes(key)) continue;
      cards.push({
        key,
        target: key,
        title: "Rehearse " + (byId.get(q)?.name ?? examples[q]),
        domain: "interview",
        mode: "interview",
        minutes,
        category: "diagnostic",
        reason:
          prefix +
          " Focus on " +
          (q===ctx.question ? (byId.get(q)?.name ?? examples[q]) : base) +
          ". " +
          steps(minutes) +
          (last ? " You have seen this prompt before." : ""),
        source: (soon ? deadline.source + " / " : "") + source + " / " + q,
        objective:
          "One untimed Interview Lab prompt. State a decision, defend it and explain when it would fail.",
        produces:
          "An ungraded written answer. Confirming the plan does not submit an answer.",
        destination: { kind: "question", question: q, round: inProgress?.id },
      });
    }
  return cards;
}

export function weeklyCount(input: Evidence, now: Date, zone?: string) {
  const day = studyDayKey(now, zone);
  const monday = dayOffset(day, -((new Date(day).getUTCDay() + 6) % 7));
  const observed = new Set(
    (input.weekActivity ?? [])
      .filter(
        (x) =>
          Date.parse(x.at) <= +now &&
          studyDayKey(new Date(x.at), zone) >= monday,
      )
      .map((x) => [studyDayKey(new Date(x.at), zone), x.kind, x.id].join("/")),
  );
  return observed.size;
}
export function weekView(input: Evidence, now: Date, zone?: string) {
  return {
    goal: input.preferences?.weeklyGoal,
    count: weeklyCount(input, now, zone),
    ...calendarWeek(input.career, now),
  };
}
function calendarWeek(s: State | undefined, now: Date) {
  if (!s?.availability.rules.some((r) => r.kind === "Study"))
    return { days: [] };
  const a = s.availability,
    first = localDate(now, a.zone),
    free = windows(a, first, 7, +now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = dayOffset(first, i);
    const booked = s.blocks.filter(
      (b) =>
        b.state === "planned" && localDate(new Date(b.start), a.zone) === date,
    );
    const reserved = booked.reduce((t, b) => t + b.minutes, 0);
    const budget = Math.max(0, limit(s,date) - reserved);
    let open = 0;
    for (const w of free.filter((x) => x.day === date)) {
      let cursor = w.start;
      for (const b of booked
        .slice()
        .sort((x, y) => x.start.localeCompare(y.start))) {
        const start = Date.parse(b.start),
          end = start + b.minutes * 60000;
        if (start >= w.end || end <= cursor) continue;
        if (start - cursor >= 300000) open += (start - cursor) / 60000;
        cursor = Math.max(cursor, end);
      }
      if (w.end - cursor >= 300000) open += (w.end - cursor) / 60000;
    }
    return {
      date,
      reserved,
      available: budget < 5 ? 0 : Math.min(open, budget),
    };
  });
  return { zone: a.zone, days };
}
