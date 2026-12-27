import { stages, assessedSkill } from "../theory/assessmentPolicy.js";
import { activeDelivery, phases } from "./engagement.js";
import { readiness } from "./readiness.js";
import { dayOffset, localDate, windows, road, limit } from "./calendar.js";
import type { State } from "./contract.js";
import type { Evidence } from "../tutor/engine.js";
import type { Card, Session } from "../tutor/contract.js";
import { diagnostic, type Recovery } from "../learning/recovery.js";
import { journey } from "../learning/catalog.js";
import type { TopicProgress } from "../learning/progress.js";
import type { Topic } from "../learning/journey.js";
import { inventory, visibleItems, studyKeys } from "../learning/practiceCatalog.js";
import type { Hub, Status } from "../learning/hub.js";
import type { Position } from "../learning/position.js";
import { practiceEvidence } from "../learning/practiceEvidence.js";

import {
  courseOrder,
  courseTopics as topics,
  subjectOrder as order,
  missing,
} from "../learning/courseOrder.js";
const route = (t: Topic, id: string) =>
  t.steps.find((s) => s.id === id)?.route.replace(t.route + "/", "#learn/topic/" + t.id + "/") ??
  "#learn/topic/" + t.id + "/overview";
export function capacity(s: State, now: Date) {
  const a = s.availability,
    day = localDate(now, a.zone),
    cap = limit(s, day);
  const booked = s.blocks.filter(
    (b) => b.state === "planned" && localDate(new Date(b.start), a.zone) === day,
  );
  const pinned = booked.reduce((n, b) => n + b.minutes, 0);
  const minutes = Math.max(0, cap - pinned);
  let slots = a.rules.length ? windows(a, day, 1, +now) : [];
  for (const b of booked) {
    const start = Date.parse(b.start),
      end = start + b.minutes * 60000;
    slots = slots.flatMap((w) =>
      [
        { ...w, end: Math.min(w.end, start) },
        { ...w, start: Math.max(w.start, end) },
      ].filter((x) => x.end > x.start),
    );
  }
  const gaps = a.blackouts.includes(day)
    ? []
    : a.rules.length
      ? slots.map((w) => (w.end - w.start) / 60000)
      : [minutes];
  return {
    day,
    pinned,
    minutes: Math.min(
      minutes,
      gaps.reduce((a, b) => a + b, 0),
    ),
    gaps,
    booked,
  };
}
export function stateOf(p: TopicProgress, opened = false) {
  if (p.needsReassessment || p.latestRecallNeedsReview || p.nextCheck==="reassessment") return "Needs repair";
  if (p.masteryEvidence && !p.concerns.length) return "Retained";
  if (p.repairExhausted || p.freshCheck || p.repairTask || p.concerns.length) return "Needs repair";
  if (p.revisionDue) return "Retention due";
  if (p.retry === "matched" || p.initial === "matched" || p.delayed === "matched")
    return "Concept matched";
  if (p.practiced) return "Practiced";
  return opened ? "Started" : "Unseen";
}
export type Task = {
  id: string;
  lane: string;
  title: string;
  reason: string;
  minutes: number;
  finish: string;
  href: string;
  family?: string;
  topic?: string;
  recovery?: Recovery;
  card?: Card;
};
export function fit(candidates: Task[], slots: number[], budget: number, blocked: Set<string>) {
  const gaps = [...slots],
    used = new Set<string>(),
    plan: Task[] = [];
  for (const task of candidates) {
    const family = task.family ?? task.id;
    if (used.has(family) || blocked.has(family) || blocked.has(task.id) || task.minutes > budget)
      continue;
    const slot = gaps.findIndex((n) => n >= task.minutes);
    if (slot < 0) continue;
    gaps[slot] -= task.minutes;
    budget -= task.minutes;
    used.add(family);
    plan.push(task);
    if (plan.length === 6) break;
  }
  return plan;
}
export function adaptive(
  s: State,
  e: Evidence,
  history: Session[],
  now: Date,
  cursor: Position | null,
  hub: Hub | null,
  cards: Card[],
  active?: Card,
  selection?: { minutes: number; day: string; focus: string; includeReserved?: boolean },
  compactHome = false,
) {
  const {
      day,
      minutes: available,
      gaps,
      pinned,
      booked,
    } = selection
      ? {
          day: selection.day,
          minutes: selection.minutes,
          gaps: [selection.minutes],
          pinned: 0,
          booked: selection.includeReserved
            ? []
            : s.blocks.filter(
                (b) =>
                  b.state === "planned" &&
                  localDate(new Date(b.start), s.availability.zone) === selection.day,
              ),
        }
      : capacity(s, now),
    profile = road(s);
  // Completed booked work already consumes the reservation. Count free sessions once.
  const spent = history
    .filter((h) => !booked.some((b) => b.id === h._id))
    .flatMap((h) => h.items)
    .filter(
      (x) =>
        x.state === "done" &&
        x.at &&
        Date.parse(x.at) <= +now &&
        localDate(new Date(x.at), s.availability.zone) === day,
    )
    .reduce((n, x) => n + x.minutes, 0);
  const minutes =
    selection?.minutes ?? Math.min(available, Math.max(0, limit(s, day) - pinned - spent));
  const recent = dayOffset(day, -6),
    week = (at?: string) =>
      !!at && Date.parse(at) <= +now && localDate(new Date(at), s.availability.zone) >= recent;
  const rows = new Map(e.theory.map((x) => [x._id, x])),
    progressByTopic = new Map<string,TopicProgress>();
  const { status } = practiceEvidence({ ...e, career: s }, history, now, undefined, hub?.sql,progressByTopic);
  const byTopic = new Map<string, Array<[string, Status]>>();
  for (const [id, v] of Object.entries(status)) {
    const item = inventory.get(id);
    if (!item) continue;
    const list = byTopic.get(item.topic) ?? [];
    list.push([id, v]);
    byTopic.set(item.topic, list);
  }
  const cursorId = cursor?.hash.split("/")[2];
  const results = topics.map((t) => {
    const row = rows.get(t.edition),
      p = progressByTopic.get(t.id)!,
      bank = byTopic.get(t.id) ?? [];
    if (bank.some(([id, v]) => v.count && inventory.get(id)?.engine !== "transfer"))
      p.practiced = true;
    const state = stateOf(p, !!row || cursorId === t.id);
    const misses = [p.initial, p.retry, p.delayed].filter(
      (x) => x === "assisted" || x === "missed",
    ).length;
    return {
      t,
      p,
      state,
      bank,
      misses,
      at: row?.pilot?.repair?.at ?? row?.pilot?.initial.at ?? "",
    };
  });
  const done = new Set(
    results.filter((r) => r.p.conceptual || r.p.complete).map((r) => r.t.id),
  );
  const ready = (t: Topic) => t.prereqs.every((x) => done.has(x));
  const byId = new Map(results.map((x) => [x.t.id, x]));
  const ordered = courseOrder(selection?.focus ?? profile.focus, done).map((t) => byId.get(t.id)!);
  const frontier = ordered.find((r) => !r.p.complete && ready(r.t) && r.p.initial === "pending");
  const required = ordered.find(
    (r) => r.p.remaining.some((id) => id !== "check") && ready(r.t) && r.state !== "Needs repair",
  );
  const weak = results.filter((r) => r.state === "Needs repair");
  const due = results
    .filter((r) => r.p.revisionDue)
    .sort((a, b) => a.at.localeCompare(b.at) || a.t.id.localeCompare(b.t.id));
  const review: Task[] = [],
    repair: Task[] = [],
    learn: Task[] = [],
    practice: Task[] = [],
    resume: Task[] = [],
    dsa: Task[] = [];
  function step(
    t: Topic,
    id: string,
    lane: string,
    reason: string,
    n: number,
    finish: string,
  ): Task {
    const title = t.steps.find((s) => s.id === id)?.title ?? "Explain the rule";
    return {
      id: t.id + "/" + id,
      topic: t.id,
      title: t.title + " · " + title,
      minutes: n,
      finish,
      lane,
      reason,
      href: route(t, id),
      family: t.edition,
    };
  }
  for (const { t, p } of due)
    if (p.reviewStep)
      review.push(
        step(
          t,
          p.reviewStep,
          "Revision",
          "The saved review gate is open. Test recall before looking back.",
          5,
          "Submit the due review without help.",
        ),
      );
  function recover(t: Topic) {
    return diagnostic(t.id)
      .filter((x) => !done.has(x.target))
      .sort(
        (a, b) =>
          Number(byId.get(b.target)?.state === "Needs repair") -
          Number(byId.get(a.target)?.state === "Needs repair"),
      )
      .map((x) => {
        const { t: target, p } = byId.get(x.target)!;
        const practice = target.steps.find(
          (st) =>
            st.questionId &&
            st.kind !== "assessment" &&
            st.kind !== "revision" &&
            !status[st.questionId]?.seen &&
            !status[st.questionId]?.lock &&
            st.route.startsWith(target.route + "/"),
        );
        const check = p.freshCheck
          ? "repair"
          : p.reviewStep === "delayed"
            ? "delayed"
            : p.initial === "pending"
              ? "check"
              : undefined;
        const steps = [
          "concept",
          target.steps.some((y) => y.id === "trace") ? "trace" : "quick",
          practice?.id ?? "interview",
          check,
        ].flatMap((id) => (id ? [route(target, id) + "/reference"] : []));
        return {
          subject: t.id,
          origin: cursor?.hash ?? route(t, "concept"),
          target: target.id,
          steps: [...new Set(steps)],
          question: x.question,
        } satisfies Recovery;
      });
  }
  for (const { t, p, misses } of weak) {
    const possible = misses >= 2 ? recover(t) : [];
    const candidate =
      possible.find((x) => byId.get(x.target)?.state === "Needs repair") ??
      (possible.length
        ? possible[Math.floor(Date.parse(day) / 86400000) % possible.length]
        : undefined);
    const source = candidate && journey.topics.get(candidate.target);
    if (source) {
      const task = step(
        source,
        "concept",
        "Recovery",
        "Several checks needed help. Test a possible gap for " + t.title + ".",
        5,
        "Explain one example, then return to " + t.title + ".",
      );
      repair.push({ ...task, recovery: candidate, href: task.href + "/reference", topic: t.id });
    }
    const id = p.nextCheck ?? (p.freshCheck ? "repair" : p.repairTask ? "lab-" + p.repairTask : p.reviewStep ?? "trace");
    repair.push(
      step(
        t,
        id,
        "Repair",
        p.repairExhausted && !p.nextCheck
          ? "Fresh checks exhausted. Trace a changed input for practice only."
          : p.initial === "assisted"
            ? "Help was used. Try a changed case unaided."
            : "A previous response needs correction. Explain the cause before retrying.",
        5,
        id === "trace"
          ? "Predict a different input and explain the result."
          : "Submit a new prediction and reason independently.",
      ),
    );
  }
  const cur = results.find((r) => r.t.id === cursorId);
  if (
    cursor &&
    (!cur || !cur.p.complete) &&
    !cur?.p.repairExhausted &&
    !(cur?.misses && cur.misses >= 2)
  ) {
    const exact = cur?.t.steps.find((st) => route(cur.t, st.id) === cursor.hash);
    const submitted =
      (exact?.id === "check" && cur?.p.initial !== "pending") ||
      (exact?.id === "repair" && cur?.p.retry) ||
      (exact?.id === "delayed" && cur?.p.delayed !== "pending");
    if (!submitted)
      resume.push({
        id: "resume/" + cursor.edition,
        title: cursor.title + " · " + (exact?.title ?? cursor.hash.split("/").slice(3).join(" · ")),
        topic: cur?.t.id,
        href: cursor.hash,
        lane: "Continue",
        family: cursor.edition,
        minutes: 5,
        reason:
          exact?.id === "repair"
            ? "Your previous check needed help or correction. Continue the fresh case."
            : "Your saved position is available. Resume one short work interval.",
        finish: "Save the next response or explain the next step.",
      });
  }
  if (required && required.p.initial !== "pending") {
    const id = required.p.remaining.find((x) => x !== "check")!;
    practice.push(
      step(
        required.t,
        id,
        "Practice",
        "Required work remains after the concept check.",
        10,
        "Save a solution and compare it with the reference.",
      ),
    );
  }
  if (frontier) {
    const t = frontier.t,
      id = profile.diagnostic || frontier.state === "Practiced" ? "check" : "concept";
    learn.push(
      step(
        t,
        id,
        "Learn",
        id === "check"
          ? "Use an unseen check to demonstrate this skill."
          : "Build on what you already know. This is the first available topic in your sequence.",
        5,
        id === "check" ? "Submit both parts unaided." : "Explain one example in your own words.",
      ),
    );
  }
  const dayIndex = Math.floor(Date.parse(day) / 86400000);
  const blocked = new Set(profile.deferred?.filter((x) => x.until > day).map((x) => x.id));
  const reserved = new Set(booked.flatMap((b) => b.keys));
  for (const v of history)
    for (const i of v.items)
      if (i.at && i.state !== "pending" && localDate(new Date(i.at), s.availability.zone) === day)
        reserved.add(i.key);
  for (const item of visibleItems)
    if (reserved.size && studyKeys(item).some((key) => reserved.has(key))) blocked.add(item.id);
  for (const key of reserved) {
    blocked.add(key);
    if (key.startsWith("learn/topic/")) reserved.add("concept/" + key.split("/")[2]);
  }
  const run = hub?.run;
  if (run && run.index < run.ids.length) {
    const q = inventory.get(run.ids[run.index]);
    if (q && !status[q.id]?.lock)
      resume.unshift({
        id: q.id,
        title: q.title,
        topic: q.topic,
        lane: "Practice",
        family: q.family,
        href: "#practice",
        minutes: q.minutes,
        reason: "A saved practice set is unfinished.",
        finish: "Resume the set and save the next response.",
      });
  }
  const mistakes = new Set(hub?.marks.filter((x) => x.mistake).map((x) => x.id));
  for (const id of mistakes) status[id] ??= { count: 0 };
  const urgent = new Set<string>();
  for (const [id, v] of Object.entries(status)) {
    const q = inventory.get(id);
    if (!q || q.engine === "transfer" || v.lock) continue;
    const isDue = v.due && Date.parse(v.due) <= +now;
    if (!isDue && !v.weak && !mistakes.has(id)) continue;
    const alt = v.fresh && inventory.get(v.fresh);
    const item = alt && !status[alt.id]?.lock && !status[alt.id]?.seen ? alt : q;
    if (!item.route || item.engine === "interview") continue;
    if (v.weak || mistakes.has(id)) urgent.add(q.family);
    (isDue ? review : repair).push({
      id: item.id,
      topic: item.topic,
      family: q.family,
      title: item.title,
      href: v.review ?? v.resume ?? item.route,
      minutes: item.minutes,
      lane: isDue ? "Revision" : "Practice",
      reason: isDue
        ? "Scheduled practice is due."
        : item !== q
          ? "Try a changed variant of an earlier difficulty."
          : "Review this flagged family. Repeat practice is ungraded.",
      finish: "Save a response and explain the correction.",
    });
  }
  const cardTask = (c: Card): Task => ({
    id: c.key,
    family: c.target || c.key,
    lane: c.domain === "dsa" ? "DSA" : "Session",
    title: c.title,
    minutes: c.minutes,
    reason: c.reason,
    finish: c.produces || c.objective,
    card: c,
    href: "#tutor",
  });
  for (const c of cards)
    if (c.domain === "dsa" && !booked.some((b) => b.keys.includes(c.key))) dsa.push(cardTask(c));
  const practical = visibleItems.filter(
    (i) =>
      done.has(i.topic) &&
      !status[i.id]?.lock &&
      !status[i.id]?.count &&
      ["coding", "debugging", "application"].includes(i.kind) &&
      i.engine !== "transfer",
  );
  for (const i of practical)
    practice.push({
      id: i.id,
      family: i.family,
      title: i.title,
      topic: i.topic,
      minutes: i.minutes,
      href: i.route,
      lane: "Practice",
      reason: "Apply a demonstrated concept to a different task.",
      finish: "Save an implementation or diagnosis with a test.",
    });
  const cycle = (tasks: Task[]) => {
    if (tasks.length > 1) tasks.push(...tasks.splice(0, dayIndex % tasks.length));
  };
  if (!required) cycle(practice);
  const interview = results.find((x) => done.has(x.t.id) && !status[x.t.id]?.count);
  const deadline = [
    profile.target,
    e.preferences?.interviewDate,
    ...s.items.filter((x) => !x.archived).map((x) => x.values["Interview date"]),
  ]
    .filter((v): v is string => !!v && v >= day)
    .sort()[0];
  const near = deadline && deadline <= dayOffset(day, 42);
  if (interview)
    practice.splice(
      near || dayIndex % 2 ? 0 : 1,
      0,
      step(
        interview.t,
        "question",
        "Interview",
        near
          ? "Your target is within six weeks. Defend a demonstrated concept."
          : "Explain a demonstrated concept in professional English.",
        10,
        "Save a concise answer with a trade-off.",
      ),
    );
  const client=activeDelivery(s,+now);
  if(client && !near && done.has("spring:boot"))practice.push({id:"fde/"+client,lane:"Project",minutes:15,title:"Customer delivery · "+phases[s.engagements![client].notes.length],href:"#career/projects/fde/"+client,reason:"Optional project after backend preparation.",finish:"Record one customer decision for review."});
  if (done.has("spring:boot") && !Object.values(s.studios ?? {}).some((x) => x.stages.length)) {
    practice.splice(dayIndex % 3 === 0 ? 0 : 1, 0, {
      id: "receipt-project",
      lane: "Project",
      minutes: 15,
      title: "Receipt service · business rules",
      href: "#career/projects/receipts",
      reason: "Apply Spring to a customer requirement.",
      finish: "Record the acceptance criteria and one failure case.",
    });
  }
  for(const item of e.sqlWork??[]){
    const due=item.due&&item.due<=+now;
    if(due||item.failed)(due?review:repair).unshift({id:"postgres/"+item.id,family:item.question,topic:item.topic,lane:due?"Review":"Repair",minutes:12,title:"SQL · "+item.title,reason:due?"Return after independent transfer.":"Last SQL submission needs review.",finish:due?"Open the changed requirement, then start delayed SQL.":"Trace sample rows and resubmit.",href:"#practice?id="+encodeURIComponent(item.question)});
  }
  for(const item of e.implementations??[])if(item.designDue&&item.designDue<=+now){
    review.unshift({id:"design-review/"+item.id,family:item.question,topic:item.topic,lane:"Revision",minutes:20,title:item.title+" · fresh implementation",reason:"Seven days since independent change verification.",finish:"Open the changed project and start delayed revision.",href:"#practice?id="+encodeURIComponent(item.question)+(item.topic.startsWith("frontend:")?"&exercise="+item.id:"")});
  }
  if(e.implementations?.some(x=>x.reviewDue&&x.reviewDue<=+now)){
    review.unshift({id:"java-run/recall",family:"java-values-and-methods@1/repair-window/0",topic:"java:types",lane:"Review",minutes:12,title:"Seven-day implementation · till reserve",reason:"Reapply the balance rule to an unseen constraint.",finish:"Submit a correct implementation without assistance.",href:"#practice?id="+encodeURIComponent("java-values-and-methods@1/repair-window/0")});
  }
  const lanes = [review, repair, resume, learn, dsa, practice].filter((l) => l.length);
  const first = lanes.length > 1 ? dayIndex % lanes.length : 0;
  if (review.length > 5) cycle(review);
  if (repair.length > 5) cycle(repair);
  const rotation = [...lanes.slice(first), ...lanes.slice(0, first)];
  const coding:Task[]=(e.implementations??[]).filter(a=>a.failure&&a.repeats>=2&&a.topic!=="dsa").map(a=>({
    id:"java-run/"+a.id,family:a.question,topic:a.topic,lane:"Practice",minutes:10,
    title:a.title+" · correct the implementation",reason:"Repeated "+a.failure+" results. Trace one small input before changing code.",
    finish:"Rerun the sample and submit the corrected source.",href:a.question.startsWith("fde/")?"#career/projects/fde/dispatch":"#practice?id="+encodeURIComponent(a.question)+(a.topic.startsWith("frontend:")?"&exercise="+a.id:"")
  }));
  const normal = [
    ...resume,
    ...dsa.filter((t) => t.card?.category === "due").slice(0, 1),
    ...repair.slice(0, 1),
    ...review.slice(0, 1),
    ...learn,
    ...dsa.slice(0, 1),
    ...coding.slice(0,1),
    ...practice.slice(0, 1),
  ];
  const fresh =
    !cursor && !e.theory.length && !e.java.length && !urgent.size && !e.weekActivity?.length;
  const fallback = ordered
    .filter((r) => ready(r.t) && r.p.initial === "pending" && r !== frontier)
    .map((r) =>
      step(
        r.t,
        "concept",
        "Learn",
        "An alternative with all prerequisites met.",
        5,
        "Explain one example in your own words.",
      ),
    );
  const candidates = [
    ...(!fresh && minutes < 30 && (!resume.length || minutes < 10)
      ? rotation.map((l) => l[0])
      : []),
    ...normal,
    ...practice,
    ...dsa,
    ...review,
    ...repair,
    ...(blocked.size ? fallback.slice(0, blocked.size) : []),
  ];
  const plan = fit(
    candidates.filter(
      (t) =>
        !t.topic ||
        (!reserved.has("concept/" + t.topic) &&
          !reserved.has("bookmark/" + t.topic) &&
          !reserved.has("pilot/" + t.family)),
    ),
    gaps,
    minutes,
    blocked,
  );
  if (
    plan.length === 0 &&
    minutes >= 5 &&
    dsa.length &&
    learn.length === 0 &&
    repair.length === 0 &&
    review.length === 0 &&
    resume.length === 0
  ) {
    const short = cards.find((c) => c.minutes <= minutes && c.domain === "interview");
    if (short) plan.push(...fit([cardTask(short)], gaps, minutes, blocked));
  }
  const current = history.find((h) => h.active);
  const pin = booked.find((b) => !b.startedAt && Date.parse(b.start) + 60000 * b.minutes > +now);
  if (current && !selection)
    plan.splice(
      0,
      plan.length,
      active
        ? { ...cardTask(active), lane: "Session" }
        : {
            id: "session",
            title: "Resume your study session",
            href: "#tutor",
            minutes: 0,
            lane: "Session",
            reason: "A session is already open.",
            finish: "Confirm or adjust the active activity.",
          },
    );
  else if (pin && !selection)
    plan.unshift({
      id: pin.id,
      title: pin.titles[0],
      lane: "Booked",
      href: "#career/planner",
      minutes: pin.minutes,
      reason: "You reserved this block in Planner.",
      finish: "Start the confirmed block in Planner.",
    });
  const summary = order.map((id) => {
    const list = results.filter((x) => x.t.subject === id),
      gap = list.find((x) => !done.has(x.t.id)),
      next = gap && missing(gap.t, done);
    return {
      id,
      title: journey.subjects.find((s) => s.id === id)!.title,
      total: list.length,
      complete: list.filter((x) => x.p.complete).length,
      retained: list.filter((x) => x.p.masteryEvidence).length,
      weak: list.filter((x) => x.state === "Needs repair").length,
      recurring: list
        .filter((x) => x.misses >= 2 && !x.p.masteryEvidence)
        .map((x) => x.t.title)
        .slice(0, 2),
      demonstrated: list.filter(
        (x) => x.state === "Concept matched" || x.state === "Retained",
      ).length,
      next: next?.title,
      href: next ? route(next, "concept") : "#learn/subject/" + id,
    };
  });
  const context = cur ?? results.find((r) => r.t.id === plan[0]?.topic) ?? frontier;
  const t = context?.t;
  const links =
    t && context
      ? [
          ["Resume exact step", cur && cursor?.hash],
          ["Review the lesson", route(t, "concept")],
          ["Trace a practical example", route(t, "trace")],
          [
            "Review my first response",
            context.p.initial !== "pending" &&
              route(
                t,
                context.p.delayed !== "pending" ? "delayed" : context.p.retry ? "repair" : "check",
              ),
          ],
          [
            "Try a hint inside the check · counts as assistance",
            context.p.initial === "pending" && route(t, "check"),
          ],
          ["Changed case", context.p.freshCheck && route(t, "repair")],
          ["Different practice", "#practice?topic=" + encodeURIComponent(t.id)],
          ["Interview follow-up", route(t, "question")],
          ["Backend project", t.application ? route(t, "apply") : "#career/projects/receipts"],
          [
            "Revisit prerequisite",
            t.prereqs.length &&
              route(
                journey.topics.get(t.prereqs.find((x) => !done.has(x)) ?? t.prereqs[0])!,
                "concept",
              ) + "/reference",
          ],
        ].filter((x): x is [string, string] => !!x[1])
      : [];
  const skills = selection || compactHome ? [] : readiness(e, status, done, week, now);
  const outstanding = results.filter(
    (x) => !x.p.complete && x.t.subject !== "frontend" && x.t.subject !== "devops",
  );
  const days = deadline ? Math.floor((Date.parse(deadline) - Date.parse(day)) / 86400000) + 1 : 0;
  const slots =
    !selection && s.availability.rules.length ? windows(s.availability, day, 7, +now) : undefined;
  const weeklyCapacity = Array.from({ length: 7 }, (_, i) => dayOffset(day, i)).reduce(
    (n, date) => {
      const cap = limit(s, date);
      const open =
        slots
          ?.filter((w) => w.day === date)
          .reduce((sum, w) => sum + (w.end - w.start) / 60000, 0) ?? cap;
      return n + (s.availability.blackouts.includes(date) ? 0 : Math.min(cap, open));
    },
    0,
  );
  const estimate = outstanding.length * 10 + due.length * 5 + weak.length * 5;
  const weekly = results.flatMap(({ t, p }) => {
    const pilot = rows.get(t.edition)?.pilot;
    return stages.filter(k=>week(pilot?.[k]?.at)).map(k=>{
      const outcome=k==="repair"?p.retry:p[k];
      return { k, outcome: outcome==="matched" && !assessedSkill(t.edition,k,pilot?.[k]?.caseVersion)
        ? "related practice" : outcome };
    });
  });
  return {
    day,
    zone: s.availability.zone,
    profile,
    minutes,
    pinned,
    spent,
    // Only server-side session builders need the alternate queue.
    alternatives: selection
      ? [...review, ...repair, ...resume, ...learn, ...practice, ...fallback]
      : undefined,
    sqlWork:e.sqlWork??[],implementations:e.implementations??[],
    skills,
    deadline,
    estimate,
    weeklyCapacity,
    remaining: outstanding.length,
    shortfall:
      !!deadline &&
      ((days * weeklyCapacity) / 7 < estimate || (days < 7 && outstanding.length > 0)),
    plan,
    due: new Set(review.map((t) => t.family)).size,
    weak: weak.length,
    flagged: urgent.size,
    summary,
    links,
    recovery: t ? recover(t) : [],
    context: t && {
      id: t.id,
      title: t.title,
      state: context!.state,
      exhausted: context!.p.repairExhausted,
    },
    week: {
      since: recent,
      forgotten: weekly.filter((x) => (x.k === "delayed" || x.k === "retention") && x.outcome === "missed").length,
      assisted: weekly.filter((x) => x.outcome === "assisted").length,
      matched: weekly.filter((x) => x.outcome === "matched").length,
      attempts: weekly.length,
      delayed: weekly.filter((x) => (x.k === "delayed" || x.k === "retention") && x.outcome === "matched").length,
      practice: new Set(hub?.sql?.filter((a) => week(a.at)).map((a) => inventory.get(a.id)?.family))
        .size,
      dsa: new Set(e.weekActivity?.filter((a) => week(a.at)).map((a) => a.id)).size,
      interviews: s.rounds.filter((r) => week(r.finished)).length,
      projects: Object.values(s.studios ?? {})
        .flatMap((x) => x.stages)
        .filter((x) => !x.removed && x.status === "Learner completed").length,
    },
  };
}
export type Decision = ReturnType<typeof adaptive>;
