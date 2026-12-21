import {applyMock} from "./assessment.js";
import {applyDefense} from "./defense.js";
import {nodes} from "../knowledge/catalog.js";
import {isCenter,labelsFor,issue} from "./center.js";
import {checkCapacity} from "./capacity.js";
import {applyStudio} from "./studioDomain.js";
import { originalTeaching } from "./legacyTeaching.js";
import { createHash } from "node:crypto";
import { practiceRubrics } from "./rubrics.js";
import questions from "./questions.js";
import {
  areas,
  blank,
  fields,
  levels,
  lenses,
  legacyPhases,
  roles,
  roundModes,
  type Journal,
  type Event,
  type State,
  type Values,
  type Kind,
  type Availability,
  type Block,
  type Round,
} from "./contract.js";
import { object, subjects, validSettings } from "../tutor/contract.js";
import { validDay, localDate, windows, limit } from "./calendar.js";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { safeWebUrl } from "../webUrl.js";
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const text = (v: unknown, max = 2400): v is string =>
  typeof v === "string" && v.length <= max;
const exact = (o: Record<string, unknown>, keys: string[]) =>
  Object.keys(o).every((k) => keys.includes(k));
const integer = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && Number(x) >= min && Number(x) <= max;
const iso = (x: unknown): x is string =>
  typeof x === "string" &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString() === x;
export const interviewAreas = [
  ...new Set(questions.map((q) => q.id.split(":")[0])),
  "project",
  "behavior",
];
const extras = [
  [
    "project:ownership",
    "Which outcome did your own work influence? Trace a decision you personally made.",
    "Describe the initial constraint, your contribution, the decision and what evidence supports the reported outcome.",
  ],
  [
    "project:tradeoff",
    "Sketch your project's main dependency. What alternative did you reject and why?",
    "Identify ownership, data flow, the rejected alternative, its trade-off and a condition that would change the decision.",
  ],
  [
    "project:incident",
    "Walk through a technical setback on your project. How did you isolate the cause?",
    "Separate observations from hypotheses. Describe the test, resolution and remaining uncertainty.",
  ],
  [
    "behavior:conflict",
    "Describe a disagreement about a technical decision. How did the team reach a decision?",
    "Use situation, task, action and result. Identify the other perspective, your action and what happened.",
  ],
  [
    "behavior:ownership",
    "Describe a mistake you owned. How did you communicate and reduce the chance of recurrence?",
    "Give concrete context, your responsibility, the action taken and an observed result or unresolved concern.",
  ],
  [
    "behavior:learning",
    "When did feedback change how you worked with another engineer?",
    "Describe the feedback, how you checked understanding, what changed and what you learned.",
  ],
  [
    "hld:case-export",
    "Design a report export service. Clarify the delivery guarantee, estimate storage and sketch ownership. What if a worker disappears after upload?",
    "State units and assumptions, isolate durable ownership, bound retries, and discuss duplicate effects and recovery.",
  ],
  [
    "lld:case-lending",
    "Design a lending desk. Trace two claims for one copy, define interfaces and show the invariant after a failed write.",
    "Separate requests from loans, identify the atomic decision and model failure without granting two active loans.",
  ],
];
export const bank = new Map(
  [
    ...questions.map(q => ({
      ...q, kind: "public-practice" as const, teaching: q.referenceText, legacyTeaching: originalTeaching[q.id] ?? q.referenceText,
      referenceText: practiceRubrics[q.id],
    })),
    ...extras.map(([id, prompt, referenceText]) => ({
      id,
      prompt,
      referenceText, kind: "protected-case" as const, teaching: undefined, legacyTeaching: undefined,
      level: "practical",
      route: id.startsWith("hld")
        ? "#theory/hld/hld:queues"
        : id.startsWith("lld")
          ? "#theory/lld/lld:requirements"
          : "",
      prereqs: [] as string[],
    })),
  ].map((q) => [q.id, q]),
);
export function configValid(v: Values) {
  const list = v.Subjects?.split(",") ?? [];
  return (
    list.length > 0 &&
    new Set(list).size === list.length &&
    list.every((x) => interviewAreas.includes(x)) &&
    levels.includes(v.Level) &&
    lenses.includes(v["Experience lens"]) &&
    integer(+v.Minutes, 0, 120) &&
    integer(+v.Questions, 1, 16) &&
    roundModes.includes(v.Mode) &&
    (v.Mode !== "Timed technical" || Number(v.Minutes) > 0) &&
    ["Independent", "Guided"].includes(v.Guidance)
  );
}
export function selectQuestions(v: Values, seed: string, history: Round[]) {
  const recent = new Set(history.filter(r=>!r.defense).slice(-3).flatMap((r) => r.ids));
  const topics =
    v.Mode === "System design"
      ? ["lld", "hld"]
      : v.Mode === "Project deep dive"
        ? ["project"]
        : v.Mode === "Behavioral"
          ? ["behavior"]
          : v.Subjects.split(",");
  const hash = (id: string) =>
    createHash("sha256")
      .update(seed + id)
      .digest("hex");
  const groups = topics.map((t) =>
    [...bank.values()]
      .filter(
        (q) =>
          q.id.startsWith(t + ":") &&
          (v.Level === "Any" || q.level === v.Level),
      )
      .map((q) => q.id)
      .sort(
        (a, b) =>
          Number(recent.has(a)) - Number(recent.has(b)) ||
          hash(a).localeCompare(hash(b)),
      ),
  );
  const result: string[] = [];
  while (groups.some((g) => g.length) && result.length < +v.Questions)
    for (const g of groups) {
      if (g.length && result.length < +v.Questions) result.push(g.shift()!);
    }
  check(
    result.length === +v.Questions,
    "This selection has too few available questions. Reduce the count or widen the level.",
  );
  if (v.Mode === "Full mock")
    check(
      new Set(result.map((id) => id.split(":")[0])).size >= 2,
      "Choose at least two subjects and questions for a mixed mock.",
    );
  return result;
}
export function validAvailability(v: unknown): v is Availability {
  if (
    !object(v) ||
    !exact(v, [
      "zone",
      "rules",
      "blackouts",
      "exceptions",
      "minutes",
      "light",
    ]) ||
    !text(v.zone, 80) ||
    !integer(v.minutes, 5, 240) ||
    !integer(v.light, 5, Number(v.minutes)) ||
    !Array.isArray(v.blackouts) ||
    v.blackouts.length > 366 ||
    !v.blackouts.every(validDay) ||
    !Array.isArray(v.rules) ||
    v.rules.length > 84
  )
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: v.zone });
  } catch {
    return false;
  }
  const clock = (x: unknown) =>
    typeof x === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x);
  if (
    v.exceptions !== undefined &&
    (!Array.isArray(v.exceptions) ||
      v.exceptions.length > 128 ||
      !v.exceptions.every(
        (x) =>
          object(x) &&
          exact(x, ["date", "start", "end"]) &&
          validDay(x.date) &&
          clock(x.start) &&
          clock(x.end) &&
          x.start !== x.end,
      ))
  )
    return false;
  return v.rules.every(
    (r) =>
      object(r) &&
      exact(r, ["day", "kind", "start", "end"]) &&
      integer(r.day, 0, 6) &&
      [
        "Study",
        "Office",
        "Remote work",
        "Commute",
        "Sleep",
        "Commitment",
        "Rest",
      ].includes(String(r.kind)) &&
      clock(r.start) &&
      clock(r.end) &&
      (r.start !== r.end || r.kind === "Rest"),
  );
}
function values(kind: Kind, v: unknown): asserts v is Values {
  check(
    object(v) &&
      exact(v, [...fields[kind]]) &&
      Object.values(v).every((x) => text(x)),
    "Invalid or overlong field.",
  );
  const s = v as Values;
  for (const [k, x] of Object.entries(s))
    if (x && k.toLowerCase().endsWith("date"))
      check(validDay(x), "Choose a valid calendar date.");
  if (s["Job URL"])
    check(
      safeWebUrl(s["Job URL"]) &&
        !new URL(s["Job URL"]).username &&
        !new URL(s["Job URL"]).password,
      "Use a public HTTP or HTTPS job URL.",
    );
  if (kind === "application")
    check(
      s.Company?.trim() && s.Role?.trim() && legacyPhases.includes(s.Status),
      "Company, role and status are required.",
    );
  if (kind === "profile") {
    check(
      !s.Priority || Object.hasOwn(subjects, s.Priority),
      "Invalid priority.",
    );
    check(
      !s["Role template"] || Object.hasOwn(roles, s["Role template"]),
      "Invalid template.",
    );
    check(
      !s.Requirements ||
        s.Requirements.split(",").every((k) => Object.hasOwn(areas, k)),
      "Use listed skill identifiers.",
    );
  }
  if (kind === "milestone" || kind === "project" || kind === "preset")
    check(s.Name?.trim(), "Name is required.");
  if (kind === "project")
    check(
      ["Private", "Confidential", "Portfolio"].includes(s.Visibility),
      "Choose visibility.",
    );
  if (kind === "milestone")
    check(
      Object.hasOwn(areas, s.Subject) &&
        ["Planned", "Learner-confirmed"].includes(s.State),
      "Choose subject and state.",
    );
  if (kind === "skill")
    check(
      Object.hasOwn(areas, s.Subject) &&
        [
          "Not evaluated",
          "Needs practice",
          "Learner-confirmed proficiency",
        ].includes(s["Self-assessment"]),
      "Choose a valid skill state.",
    );
  if (kind === "preset") check(configValid(s), "Invalid interview preset.");
}
export function allowedBlock(
  b: Block,
  a: Availability,
  others: Block[],
  now: string,
  roadmap?: State["roadmap"],
) {
  const start = Date.parse(b.start),
    end = start + b.minutes * 60000;
  const day = localDate(new Date(start), a.zone);
  const used = others
    .filter(
      (x) =>
        x.id !== b.id &&
        x.state === "planned" &&
        localDate(new Date(x.start), a.zone) === day,
    )
    .reduce((n, x) => n + x.minutes, 0);
  return (
    start % 60000 === 0 &&
    used + b.minutes <= limit({availability:a,roadmap},day) &&
    (b.settings.context !== "light" || b.minutes <= a.light) &&
    start >= Date.parse(now) &&
    windows(a, localDate(new Date(start), a.zone), 1, start, end).some(
      (w) => w.start <= start && end <= w.end,
    ) &&
    !others.some(
      (x) =>
        x.id !== b.id &&
        x.state === "planned" &&
        Date.parse(x.start) < end &&
        Date.parse(x.start) + 60000 * x.minutes > start,
    )
  );
}
export function apply(s: State, e: Event) {
  const { action, data: d, id } = e.command;
  check(
    e.selected === undefined || action === "round",
    "Unexpected question selection.",
  );
  const at = e.at;
  check(object(d), "Invalid command.");
  if(action==="roadmap"){
    const o=d.override;
    check(exact(d,["target","horizon","focus","weekend","diagnostic","override","deferred"]) &&
      validDay(d.target) && validDay(d.horizon) && d.horizon>=d.target &&
      typeof d.focus==="string" && ["backend","java","oop","db","hibernate","spring","os","net","lld","hld","devops","frontend"].includes(d.focus) &&
      integer(d.weekend,0,240) && typeof d.diagnostic==="boolean" &&
      (o===undefined || object(o)&&exact(o,["day","minutes"])&&validDay(o.day)&&integer(o.minutes,0,240)) &&
      (d.deferred===undefined || Array.isArray(d.deferred)&&d.deferred.length<=64&&d.deferred.every(x=>
        object(x)&&exact(x,["id","until"])&&text(x.id,180)&&validDay(x.until))),
      "Check roadmap priorities, time limits and target dates.");
    s.roadmap=structuredClone(d) as unknown as State["roadmap"];
    return;
  }
  if(action==="expand-capacity"){
    check(exact(d,["edition","confirmed"]) && d.edition===2 && d.confirmed===true,
      "Confirm the second storage edition before continuing.");
    return;
  }
  if(action==="mock") return applyMock(s,e);
  if(action==="defense") return applyDefense(s,e);
  if(action==="studio") return applyStudio(s,e);
  if (action === "item" || action==="center") {
    check(
      exact(d, ["kind", "key", "values", "archived"]) &&
        typeof d.kind === "string" &&
        Object.hasOwn(fields, d.kind) &&
        uuid(d.key) &&
        typeof d.archived === "boolean",
      "Invalid editor.",
    );
    const kind = d.kind as Kind;
    const old = s.items.find((i) => i.id === d.key);
    let next:Values;
    if(action==="center"){
      check(isCenter(kind)&&object(d.values)&&exact(d.values,[...labelsFor(kind)])&&Object.values(d.values).every(x=>text(x)), "Invalid Career Center change.");
      next={...old?.values,...d.values} as Values;
      check(!next["Focus skill"]||nodes.has(next["Focus skill"]),"Choose a known skill.");
      const warning=issue(s,kind,next,old?.values,d.values as Values);
      check(!warning,warning);
    }else{
      check(!isCenter(kind)||kind==="application" && (!old||exact(old.values,[...fields.application])),"Edit this record in Career Center.");
      values(kind,d.values);
      next=d.values;
    }
    check(!old || old.kind === kind, "Item type changed.");
    if (kind === "profile")
      check(
        !s.items.some((i) => i.kind === "profile" && i.id !== d.key),
        "Profile already exists.",
      );
    const changes = Object.keys(next).filter(
      (k) => old?.values[k] !== next[k],
    );
    if (old?.archived !== d.archived)
      changes.push(d.archived ? "Archived" : "Active");
    const item = {
      id: d.key,
      kind,
      values: { ...next },
      archived: d.archived,
      updated: at,
      history: [...(old?.history ?? []), { at, changes }],
    };
    if (old) s.items[s.items.indexOf(old)] = item;
    else s.items.push(item);
    return;
  }
  if (action === "availability") {
    check(validAvailability(d), "Check timezone, weekly rules and dates.");
    for (const b of s.blocks.filter(
      (b) => b.state === "planned" && b.start > at,
    ))
      check(
        allowedBlock(b, d, s.blocks, at, s.roadmap),
        "A confirmed future block conflicts. Move or skip it before saving availability.",
      );
    s.availability = structuredClone(d);
    return;
  }
  if (action === "plan") {
    check(
      exact(d, ["blocks"]) &&
        Array.isArray(d.blocks) &&
        d.blocks.length > 0 &&
        d.blocks.length <= 7,
      "Invalid plan.",
    );
    for (const b of d.blocks) {
      check(
        object(b) &&
          exact(b, [
            "id",
            "start",
            "minutes",
            "keys",
            "titles",
            "settings",
            "state",
          ]) &&
          uuid(b.id) &&
          !s.blocks.some((x) => x.id === b.id) &&
          iso(b.start) &&
          integer(b.minutes, 5, 240) &&
          validSettings(b.settings) &&
          b.settings.minutes === b.minutes &&
          b.state === "planned" &&
          Array.isArray(b.keys) &&
          b.keys.length > 0 &&
          b.keys.length <= 6 &&
          b.keys.every((k) => text(k, 350)) &&
          Array.isArray(b.titles) &&
          b.titles.length === b.keys.length &&
          b.titles.every((k) => text(k, 650)),
        "Invalid block.",
      );
      const block = structuredClone(b) as unknown as Block;
      check(
        allowedBlock(block, s.availability, s.blocks, at, s.roadmap),
        "Block overlaps a commitment or confirmed session.",
      );
      s.blocks.push(block);
    }
    return;
  }
  if (action === "start-block") {
    const block = s.blocks.find(b => b.id === d.key);
    check(exact(d, ["key"]) && block?.state === "planned" && !block.startedAt,
      "The planned block changed. Refresh the schedule.");
    block.startedAt = at;
    return;
  }
  if (action === "end-day") {
    check(
      exact(d, ["date", "keys"]) &&
        validDay(d.date) &&
        Array.isArray(d.keys) &&
        d.keys.every((k) => uuid(k)),
      "Invalid day closure.",
    );
    for (const k of d.keys) {
      const b = s.blocks.find((b) => b.id === k);
      check(
        b &&
          b.state === "planned" && !b.startedAt &&
          localDate(new Date(b.start), s.availability.zone) === d.date,
        "Day changed.",
      );
      b.state = "skipped";
    }
    return;
  }
  if (action === "move" || action === "skip") {
    check(
      exact(d, action === "skip" ? ["key"] : ["key", "start"]),
      "Invalid block change.",
    );
    const b = s.blocks.find((b) => b.id === d.key);
    check(
      b && b.state === "planned" && !b.startedAt && iso(b.start),
      "Select a planned block.",
    );
    if (action === "skip") {
      b.state = "skipped";
      return;
    }
    check(
      iso(d.start) &&
        allowedBlock({ ...b, start: d.start }, s.availability, s.blocks, at, s.roadmap),
      "New time overlaps or falls outside availability.",
    );
    b.start = d.start;
    return;
  }
  if (action === "round") {
    check(
      exact(d, ["config", "project"]) &&
        object(d.config) &&
        exact(d.config, [...fields.preset]) &&
        Object.values(d.config).every((x) => text(x, 200)) &&
        configValid(d.config as Values),
      "Invalid round settings.",
    );
    const v = d.config as Values;
    check(
      typeof d.project === "string" &&
        (!d.project ||
          s.items.some(
            (i) => i.kind === "project" && !i.archived && i.id === d.project,
          )),
      "Unknown project.",
    );
    const ids = e.selected ? [...e.selected] : selectQuestions(v, id, s.rounds);
    const topics =
      v.Mode === "System design"
        ? ["lld", "hld"]
        : v.Mode === "Behavioral"
          ? ["behavior"]
          : v.Mode === "Project deep dive"
            ? ["project"]
            : v.Subjects.split(",");
    check(
      Array.isArray(ids) &&
        ids.length === +v.Questions &&
        new Set(ids).size === ids.length &&
        ids.every(
          (k) =>
            typeof k === "string" &&
            bank.has(k) &&
            topics.includes(k.split(":")[0]) &&
            (v.Level === "Any" || bank.get(k)!.level === v.Level),
        ),
      "Unknown or incompatible saved question.",
    );
    if (v.Mode === "Full mock")
      check(
        new Set(ids.map((k) => k.split(":")[0])).size >= 2,
        "Missing mock section.",
      );
    const prior = ids.filter((key) =>
      s.rounds.some(
        (r) => !r.defense && (
          r.answers[key] ||
          r.reveals.includes(key) ||
          r.hints.includes(key) ||
          (r.finished && r.ids.includes(key))),
      ),
    );
    s.rounds.push({
      id,
      config: { ...v },
      project: d.project,
      rubricEdition: e.rubricEdition ?? 1,
      ids,
      start: at,
      end: +v.Minutes
        ? new Date(Date.parse(at) + 60000 * +v.Minutes).toISOString()
        : "",
      finished: "",
      answers: {},
      drafts: {},
      reviews: {},
      followups: {},
      sections: [],
      reveals: [],
      hints: [],
      prior,
    });
    return;
  }
  const r = s.rounds.find((r) => r.id === d.round);
  check(r && !r.defense, "Unknown interview.");
  if (action === "link") {
    check(
      exact(d, ["round", "session"]) &&
        uuid(d.session) &&
        r.config.Mode === "Full mock" &&
        !r.finished &&
        (!r.end || at <= r.end) &&
        !s.rounds.some((x) => x.sections.includes(d.session as string)),
      "Section unavailable or already linked.",
    );
    r.sections.push(d.session);
    return;
  }
  if (action === "finish") {
    check(exact(d, ["round"]), "Invalid finish.");
    check(!r.finished, "Round already closed.");
    r.finished = at;
    return;
  }
  check(
    typeof d.key === "string" && r.ids.includes(d.key),
    "Unknown question.",
  );
  const k = d.key;
  if (action === "reflection") {
    check(
      exact(d, ["round", "key", "text"]) &&
        r.finished &&
        text(d.text) &&
        d.text.trim() &&
        !Object.hasOwn(r.reviews, k),
      "Reflection already saved or round unfinished.",
    );
    r.reviews[k] = d.text;
    return;
  }
  if (action === "followup") {
    check(
      exact(d, ["round", "key", "text"]) &&
        r.finished &&
        text(d.text, 5000) &&
        d.text.trim() &&
        !r.followups[k],
      "Follow-up already submitted or unavailable.",
    );
    r.followups[k] = d.text;
    return;
  }
  check(
    !r.finished && (!r.end || r.end > at) && (!r.answers[k] || (action === "reveal" && r.rubricEdition === 2)),
    "First response locked or time expired.",
  );
  if (action === "draft") {
    check(
      exact(d, ["round", "key", "text", "confidence", "base"]) &&
        text(d.text, 5000) &&
        ["Unrated", "Certain", "Uncertain"].includes(String(d.confidence)) &&
        d.base === (r.drafts[k]?.version ?? ""),
      "A different draft is saved. Compare it before editing.",
    );
    r.drafts[k] = {
      text: d.text,
      confidence: String(d.confidence),
      at,
      version: id,
    };
    return;
  }
  if (action === "reveal") {
    check(
      exact(d, ["round", "key"]) && !r.reveals.includes(k),
      "Reference already opened.",
    );
    r.reveals.push(k);
    return;
  }
  if (action === "hint") {
    check(
      exact(d, ["round", "key"]) && !r.hints.includes(k),
      "Hint already opened.",
    );
    r.hints.push(k);
    return;
  }
  check(
    exact(d, ["round", "key", "text", "confidence"]) &&
      action === "answer" &&
      text(d.text, 5000) &&
      d.text.trim() &&
      ["Unrated", "Certain", "Uncertain"].includes(String(d.confidence)),
    "Supply a response and valid confidence.",
  );
  const exposed =
    r.reveals.includes(k) ||
    r.prior.includes(k) ||
    s.rounds.some(
      (other) =>
        !other.defense && other.id !== r.id &&
        (other.answers[k] ||
          other.reveals.includes(k) ||
          other.hints.includes(k) ||
          (other.finished && other.ids.includes(k))),
    );
  delete r.drafts[k];
  r.answers[k] = {
    text: d.text,
    confidence: String(d.confidence),
    at,
    assisted: r.hints.includes(k) || r.config.Guidance === "Guided",
    exposed,
  };
}
export function replay(j: Journal) {
  check(
    j._id === "career@1" &&
      Object.keys(j).length === 2 &&
      Array.isArray(j.events),
    "Career history exceeds the supported edition or size.",
  );
  checkCapacity(j);
  const s = blank(),
    ids = new Set<string>();
  let last = "";
  for (const [i, e] of j.events.entries()) {
    check(
      object(e) &&
        exact(e, ["at", "command", "selected", "rubricEdition"]) &&
        (e.rubricEdition === undefined || (e.rubricEdition === 2 && e.command?.action === "round")) &&
        iso(e.at) &&
        e.at >= last &&
        object(e.command) &&
        exact(e.command, ["action", "data", "id", "expected"]) &&
        uuid(e.command.id) &&
        !ids.has(e.command.id) &&
        e.command.expected === i,
      "Invalid event sequence.",
    );
    ids.add(e.command.id);
    last = e.at;
    apply(s, e);
  }
  return s;
}
