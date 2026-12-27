import {adaptive} from "./adaptive.js";
import {checkMockSources,availableSections,mockHistory} from "./assessment.js";
import {externalCases} from "./external.js";
import {fieldView} from "./engagement.js";
import {defenseView,defenseCases} from "./defense.js";
import {historyOf,upcoming} from "./center.js";
import {careerSkills} from "./insights.js";
import { capacity, checkCapacity } from "./capacity.js";
import {validPreferenceVersion as uuid} from "../studyPreferences.js";
import { Router } from "express";
import { bank, check, replay } from "./domain.js";
import { Career, memoryCareer } from "./model.js";
import { localDate, dayOffset, windows, limit } from "./calendar.js";
import {
  areas,
  plannerContexts,
  type Journal,
  type ScheduleChange,
  type Event,
  type State,
  type Block,
  type Command,
} from "./contract.js";
import curriculum from "../tutor/catalog.js";
import { checksum } from "../checksum.js";
import {
  defaults,
  fillPlan,
  contexts,
  subjects,
  type Settings,
  type Destination,
} from "../tutor/contract.js";
import { recallFeedback } from "../theory/recallFeedback.js";
import type { Activity } from "../theory/visualRecall.js";
import { episodeMap, recommend, type Evidence } from "../tutor/engine.js";
import { memoryTutor, TutorSession } from "../tutor/session.js";
import { assessMastery } from "../dsaChallenge/mastery.js";
import type { Session } from "../tutor/contract.js";
const id = "career@1";
export function propose(
  s: State,
  input: Evidence,
  now: Date,
  days: number,
  context: string,
  override: number,
  existing: Session[],
  subjectOverride = "",
  split = false,
  task = "",
) {
  const a = s.availability,
    date = localDate(now, a.zone);
  const free = windows(a, date, days, +now),
    blocks: Block[] = [];
  const ctx: Settings["context"] =
    context === "busy"
      ? "light"
      : ["weekend", "holiday"].includes(context)
        ? "mixed"
        : context in contexts
          ? (context as Settings["context"])
          : "focused";

  const gap = ctx === "interview" && task.startsWith("defense/");
  const targeted = gap || ctx === "projects" || ctx === "career";
  const base: Settings = {
    ...defaults,
    context: ctx,
    subject:
      subjectOverride && Object.hasOwn(subjects, subjectOverride)
        ? (subjectOverride as Settings["subject"])
        : "any",
  };
  const seen = new Set<string>();
  const future = s.blocks.filter(
    (b) =>
      b.state === "planned" && Date.parse(b.start) + b.minutes * 60000 > +now,
  );
  const reserved = new Set(future.flatMap((b) => b.keys));
  for (let i = 0; i < days && blocks.length < 7; i++) {
    const day = dayOffset(date, i);
    const booked = s.blocks.filter(
      (b) =>
        b.state === "planned" && localDate(new Date(b.start), a.zone) === day,
    );
    let budget =
      Math.min(override || 240, ctx === "light" ? Math.min(a.light,limit(s,day)) : limit(s,day)) -
      booked.reduce((n, b) => n + b.minutes, 0);
    const gaps: { start: number; minutes: number }[] = [];
    for (const w of free.filter((w) => w.day === day)) {
      let cursor = w.start;
      for (const b of booked
        .slice()
        .sort((x, y) => x.start.localeCompare(y.start))) {
        const start = Date.parse(b.start),
          end = start + b.minutes * 60000;
        if (start >= w.end || end <= cursor) continue;
        if (start - cursor >= 300000)
          gaps.push({ start: cursor, minutes: (start - cursor) / 60000 });
        cursor = Math.max(cursor, end);
      }
      if (w.end - cursor >= 300000)
        gaps.push({ start: cursor, minutes: (w.end - cursor) / 60000 });
    }
    for (const [index, g] of gaps.entries()) {
      if (budget < 5 || blocks.length === 7) break;
      const minutes = Math.min(
        g.minutes,
        gap ? 5 : ctx==="projects"?15:ctx==="career"?10:240,
        split && budget >= 10 && index === 0 && gaps.length > 1
          ? Math.ceil(budget / 2)
          : budget,
      );
      const settings = { ...base, minutes };
      const candidates = recommend({...input,career:s,scheduledDay:day}, settings, now, a.zone, existing, [
        ...reserved, ...(targeted&&task?[task]:[]),
      ]).cards;
      for (const c of candidates) if (reserved.has(c.key)) seen.add(c.target);
      const all = candidates.filter(
        (c) => (!task || !targeted || task===c.key) && !reserved.has(c.key) && !seen.has(c.target),
      );
      const chosen = fillPlan(all, minutes, ctx === "mixed");
      if (!chosen.length) continue;
      for (const c of chosen) {
        seen.add(c.target);
        reserved.add(c.key);
      }
      blocks.push({
        id: crypto.randomUUID(),
        start: new Date(g.start).toISOString(),
        minutes,
        settings,
        keys: chosen.map((c) => c.key),
        titles: chosen.map((c) => c.title),
        state: "planned",
      });
      if (gap) return { blocks, windows: free, date };
      budget -= minutes;
      if (!split) break;
    }
  }
  return { blocks, windows: free, date };
}
export function skillMap(s: State, e: Evidence) {
  const rows = Object.fromEntries(
    Object.entries(areas)
      .filter(([k]) => !["any", "theory"].includes(k))
      .map(([k]) => [
        k,
        [] as {
          label: string;
          source: string;
          route: string;
          destination?: Destination;
          round?: string;
        }[],
      ]),
  );
  const add = (
    key: string,
    label: string,
    source: string,
    route: string,
    destination?: Destination,
    round?: string,
  ) => rows[key]?.push({ label, source, route, destination, round });
  for (const p of e.problems) {
    const m = assessMastery(
      p.attempts,
      p.reviewOutcomes,
      p.challengeSessions,
      new Date(),
    );
    if (m.counts.independent || m.counts.delayedRecall || m.counts.transfer)
      add(
        "dsa",
        m.counts.transfer
          ? "Held-out transfer demonstrated"
          : m.counts.delayedRecall
            ? "Delayed recall reported"
            : "Independent practice reported",
        p.title + " · " + p._id,
        "#dsa",
        { kind: "problem", id: String(p._id) },
      );
  }
  for (const j of e.java) {
    const a = j.attempts.at(-1);
    if (a)
      add(
        "java",
        "Exercise · " + a.evidence,
        j._id + " / " + a.operationId,
        "#career/interviews",
        { kind: "java", ref: j._id, section: "Practice" },
      );
    const review = j.reviews.at(-1);
    if (review)
      add(
        "java",
        "Recall reported · " + review.outcome,
        j._id + " / " + review.operationId,
        "#career/interviews",
        { kind: "java", ref: j._id, section: "Review" },
      );
  }
  const episodeAreas: Record<string, string> = {
    dbms: "db",
    networks: "net",
    java: "java",
    spring: "spring",
    hld: "hld",
    lld: "lld",
    os: "os",
    devops: "devops",
  };
  for (const t of e.theory) {
    const key = episodeAreas[t._id.split(".")[0]];
    const dest = "#theory/" + episodeMap[t._id][0];
    if (t.position || t.completedAt) add(key, "Material explored", t._id, dest);
    for (const [task, a] of Object.entries(t.visual?.attempts ?? {})) {
      if (!a.submittedAt) continue;
      const guided = !!(
        a.hintAt ||
        a.choicesAt ||
        (a.exposedAt && a.exposedAt < a.submittedAt)
      );
      const checks = recallFeedback(t._id, task as Activity, a).matches;
      const demonstrated = !guided && checks?.length && checks.every(Boolean);
      const label =
        demonstrated && task === "transfer"
          ? "Transfer demonstrated"
          : demonstrated && task === "delayed"
            ? "Delayed recall demonstrated"
            : (guided ? "Assisted " : "Submitted ") + task + " response";
      add(key, label, a.id, dest);
    }
  }
  for (const r of e.interviews)
    if (r.completion)
      add(
        "interview",
        "Interview submitted",
        r.content + " / " + r._id,
        "#career/interviews",
      );
  for (const r of s.rounds)
    for (const [q, a] of Object.entries(r.answers)) {
      if(r.defense && !r.finished) continue;
      const key = q.split(":")[0];
      add(
        key === "behavior" ? "communication" : key,
        a.assisted || a.exposed
          ? "Guided or previously exposed response"
          : r.defense?.external ? "Unaided plan · external work unverified" : r.defense ? "Unaided decision · writing ungraded" : bank.get(q)?.kind === "public-practice" ? "Unaided public practice" : "Independent written response",
        r.id + " / " + q,
        "#career/interviews",
        undefined,
        r.id,
      );
    }
  for (const i of s.items.filter((i) => !i.archived)) {
    if (i.kind === "project")
      add("project", "Self-reported project", i.values.Name, "#career/mission");
    if (i.kind === "skill")
      add(
        i.values.Subject,
        i.values["Self-assessment"],
        i.values.Experience ||
          i.values["Improvement area"] ||
          "Learner assessment",
        "#career/mission",
      );
  }
  return rows;
}
// Called only after the journal has passed replay validation. No derived history is stored.
function scheduleHistory(journal: Journal) {
  const byBlock: Record<string, ScheduleChange[]> = {};
  for (const {at, command: {action, data}} of journal.events) {
    if (action === "plan") {
      for (const block of data.blocks as Block[]) byBlock[block.id] = [{action, at, scheduled:block.start}];
    } else if (action === "end-day") {
      for (const key of data.keys as string[]) byBlock[key].push({action, at});
    } else if (action === "move") {
      byBlock[String(data.key)].push({action, at, scheduled:String(data.start)});
    } else if (action === "skip" || action === "start-block") {
      byBlock[String(data.key)].push({action, at});
    }
  }
  return byBlock;
}
export function careerRoutes(
  mem: () => boolean,
  evidence: (state: Promise<State>) => Promise<Evidence & {cursorSnapshot?:ReturnType<typeof import("../learning/position.js").snapshot>}>,
) {
  const router = Router();
  const load = async (): Promise<Journal> =>
    (mem()
      ? memoryCareer.get(id)
      : await Career.findById(id).lean<Journal>()) ?? { _id: id, events: [] };
  const studyInputs = () => {
    const journal = load();
    const state = journal.then(replay);
    return Promise.all([journal, state, evidence(state), sessions()]);
  };
  const sessions = async (): Promise<Session[]> =>
    mem()
      ? [...memoryTutor.values()]
      : TutorSession.find().select("-receipts").lean<Session[]>();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  router.get("/home", async (_req, res) => {
    const [journal,s,input,history]=await studyInputs();
    const position=input.cursorSnapshot,hub=input.daily?.hub??null;
    const now = new Date(), day = localDate(now, s.availability.zone);
    const active = history.find((r) => r.active);
    const settings=active?.settings??{...defaults,minutes:Math.min(input.preferences?.sessionSize==="short"?10:120,Math.max(5,limit(s,day)-5))};
    const { cards } = recommend(
      {...input,career:s,daily:active?input.daily:undefined},
      settings,
      now,
      active?res.locals.studyTimeZone:s.availability.zone,
      history,
      active?.items.map((i) => i.key),
      active,
    );
    const item = active?.items.find((i) => i.state === "pending");
    const phaseByBlock = new Map(history.map(row => [row._id, row.phase]));
    const next = active ? cards.find(c=>c.key===item?.key) : undefined;
    const compact=_req.query.view==="today";
    const decision=adaptive(s,input,history,now,position?.position??null,hub,cards,next,undefined,compact);
    const dates = s.items
      .filter((i) => !i.archived && (i.kind!=="application"||upcoming(i.values)))
      .flatMap((i) =>
        [
          ["Interview", i.values["Interview date"]],
          ...(i.kind === "milestone" && i.values.State !== "Learner-confirmed"
            ? [["Milestone", i.values["Target date"]]]
            : []),
        ]
          .filter(([, date]) => date && date >= day)
          .map(([kind, date]) => ({
            kind,
            date,
            title: i.kind==="application"?"Application interview":i.values.Name || i.values["Target roles"] || kind,
          })),
      );
    if (
      input.preferences?.interviewDate &&
      input.preferences.interviewDate >= day
    )
      dates.push({
        kind: "Interview",
        date: input.preferences.interviewDate,
        title: "Preparation target",
      });
    const recent = input.theory
      .filter((t) => t.position)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    res.json({
      decision:{...decision,revision:journal.events.length,
        ...(compact?{weeklyDeferred:true,summary:[],sqlWork:[],implementations:[],links:[],recovery:[],context:undefined,
          subjectTitles:Object.fromEntries(decision.summary.map(row=>[row.id,row.title]))}:{})},
      continuation:position,
      next:compact?undefined:decision.plan[0]?.card,
      session: active
        ? {
            phase: active.phase,
            title: item?.title,
            completed: active.items.filter((i) => i.state === "done").length,
            total: active.items.length,
          }
        : null,
      recent: recent
        ? {
            title:
              curriculum.find((c) => c.id === episodeMap[recent._id][1])
                ?.name ?? "Saved episode",
            hash: "#theory/" + episodeMap[recent._id][0],
          }
        : null,
      blocks: s.blocks
        .filter(
          (b) =>
            b.state === "planned" &&
            localDate(new Date(b.start), s.availability.zone) === day,
        )
        .map((b) => ({
          start: b.start,
          titles: b.titles,
          phase: phaseByBlock.get(b.id) ?? "planned",
        })),
      zone: s.availability.zone,
      due: cards.filter((c) => c.category === "due").length,
      reviews: cards.filter((c) => c.category === "due").slice(0, 5),
      date: dates.sort((a, b) => a.date.localeCompare(b.date))[0],
    });
  });
  router.get("/history/:key", async (req,res)=>{
    const {revision,offset}=req.query;
    if(!uuid(req.params.key)||typeof revision!=="string"||typeof offset!=="string"||
       !/^\d{1,5}$/.test(revision)||!/^\d{1,5}$/.test(offset)){
      res.status(400).json({message:"Choose a valid history page."});
      return;
    }
    const journal=await load();
    if(journal.events.length!==Number(revision)){
      res.status(409).json({message:"History changed on another device. Refresh to read the latest version."});
      return;
    }
    const entries=historyOf(journal)[req.params.key];
    const index=Number(offset);
    if(!entries||index>=entries.length){
      res.status(404).json({message:"History page unavailable."});
      return;
    }
    res.json({rows:entries.slice(index,index+25),total:entries.length});
  });
  router.get("/assessment-clock", async (_req,res)=>{
    const current=replay(await load()).mocks?.at(-1);
    res.json({serverNow:Date.now(),end:current?.closed?undefined:current?.end});
  });
  router.get("/", async (_req, res) => {
    const [j, s, e, records] = await studyInputs();
    const now = new Date();
    // An open round on another device can gain exposure after this round began.
    const reviewed = new Set(s.rounds.filter(r=>!r.defense).flatMap(r =>
      [...r.hints, ...r.reveals, ...Object.keys(r.answers), ...(r.finished ? r.ids : [])]));
    const roundViews = s.rounds.map((r) => ({
      ...r,
      ...(r.defense?{decision:defenseView(r)}:{}),
      questions: r.defense?[]:r.ids.map((k) => {
        const q = bank.get(k)!;
        return {
          id: k,
          prompt: q.prompt,
          kind: q.kind,
          previouslyPracticed: reviewed.has(k),
          ...(r.hints.includes(k)
            ? {
                hint: "State the constraint, compare two choices, then test an edge case.",
              }
            : {}),
          ...(r.finished || r.reveals.includes(k) || (r.rubricEdition === 1 && r.answers[k])
            ? {
                reference: r.rubricEdition === 1 && q.legacyTeaching ? q.legacyTeaching : q.referenceText,
                route: q.route,
                prerequisites: q.prereqs.flatMap((id) =>
                  bank.get(id)?.route
                    ? [{ id, route: bank.get(id)!.route }]
                    : [],
                ),
                follow:
                  "How would your decision change if " +
                  (q.id.startsWith("hld:")
                    ? "traffic doubled during a regional outage?"
                    : q.id.startsWith("lld:")
                      ? "two clients retried the same command?"
                      : q.id.startsWith("project:")
                        ? "your team had to reverse the decision?"
                        : q.id.startsWith("behavior:")
                          ? "your colleague described the situation differently?"
                          : r.config["Experience lens"] === "Technical lead"
                            ? "two teams shared ownership?"
                            : r.config["Experience lens"] === "Working engineer"
                              ? "the assumption failed in production?"
                              : "one input or constraint changed?"),
              }
            : {}),
        };
      }),
    }));
    const tutor = recommend(
      {...e,career:s},
      defaults,
      now,
      s.availability.zone,
      records,
    );
    const centerHistory=historyOf(j);
    const pagedHistory:Record<string,string>={};
    if (j.events.length>100) {
      for(const [key,entries] of Object.entries(centerHistory)){
        pagedHistory[key]=entries.at(-1)!.id;
        delete centerHistory[key];
      }
    }
    const storage=capacity(j);
    res.json({
      ...s,
      native: e.interviews.map((i) => ({
        id: i._id,
        content: i.content,
        at: i.startedAt,
        finished: i.completion?.at,
        correct: i.completion?.evaluation.filter(
          (q) => q.evidence === "correct",
        ).length,
        incorrect: i.completion?.evaluation.filter(
          (q) => q.evidence === "incorrect",
        ).length,
      })),
      field:fieldView(s,e,Date.now()),serverNow:Date.now(),externalCases,defenseCases,
      assessmentOptions:availableSections(e.theory,now),
      mocks:mockHistory(s,e.theory),
      rounds: roundViews,
      centerHistory, pagedHistory,
      concepts:careerSkills({...e,career:s},now,s.availability.zone,records),
      studioUsage:storage.studio,
      scheduleHistory: scheduleHistory(j),
      capacity: {...storage,canExpand:!mem() && storage.edition===1 && storage.near},
      revision: j.events.length,
      skills: skillMap(s, e),
      next: tutor.cards[0],
      due: tutor.cards.filter((c) => c.category === "due").length,
      revisions: [
        ...tutor.cards
          .filter((c) => c.category === "due" && c.due)
          .map((c) => ({ title: c.title, due: c.due })),
        ...tutor.upcoming,
      ],
      scheduledInterview: e.preferences?.interviewDate,
      study: records.map((r) => ({
        id: r._id,
        phase: r.phase,
        items: r.items,
      })),
      today: localDate(now, s.availability.zone),
    });
  });
  router.get("/plan", async (req, res) => {
    const { days, context, minutes, subject } = req.query;
    if (
      !["1", "7"].includes(String(days)) ||
      !Object.hasOwn(plannerContexts, String(context)) ||
      !Number.isInteger(Number(minutes)) ||
      Number(minutes) < 0 ||
      Number(minutes) > 240 ||
      (subject && !Object.hasOwn(subjects, String(subject))) ||
      (req.query.split !== undefined &&
        !["0", "1"].includes(String(req.query.split)))
    ) {
      res.sendStatus(400);
      return;
    }
    const [j, s, e, h] = await studyInputs();
    res.json({
      ...propose(
        s,
        e,
        new Date(),
        Number(days),
        String(context),
        Number(minutes),
        h,
        String(subject ?? ""),
        req.query.split === "1",
        String(req.query.task ?? ""),
      ),
      revision: j.events.length,
    });
  });
  router.get("/prompt/:id", (req, res) => {
    const q = bank.get(req.params.id);
    if (!q) {
      res.sendStatus(404);
      return;
    }
    res.json({ id: q.id, title: q.prompt });
  });
  router.post("/", async (req, res) => {
    // Store an explicit practice selection in the existing versioned selection field.
    let cmd = req.body as Command;
    if(cmd?.action==="expand-capacity" && mem()){
      res.status(400).json({message:"Expanded storage requires a persistent MongoDB workspace."});
      return;
    }
    if (cmd?.action === "start-block") {
      res.status(400).json({ message: "Start a planned block through the tutor." });
      return;
    }
    let requested: string | undefined;
    if (
      cmd?.action === "round" &&
      cmd.data &&
      Object.hasOwn(cmd.data, "question")
    ) {
      const { question, ...data } = cmd.data;
      if (
        typeof question !== "string" ||
        !bank.has(question) ||
        typeof data.config !== "object" ||
        data.config === null ||
        (data.config as Record<string, unknown>).Mode !== "Question practice" ||
        (data.config as Record<string, unknown>).Questions !== "1"
      ) {
        res
          .status(400)
          .json({ message: "Choose one available practice question." });
        return;
      }
      requested = question;
      cmd = { ...cmd, data };
    }
    const sameOperation = (e: Event) =>
      checksum(e.command) === checksum(cmd) &&
      (!requested || e.selected?.[0] === requested);
    const j = await load();
    const prior = j.events.find((e) => e.command.id === cmd?.id);
    if (prior) {
      if (!sameOperation(prior)) {
        res.status(409).json({ message: "Operation already used." });
        return;
      }
      res.json({ revision: j.events.length });
      return;
    }
    if (cmd?.expected !== j.events.length) {
      res.status(409).json({
        message:
          "Another device saved a change. Compare the confirmed workspace before retrying.",
      });
      return;
    }
    const event: Event = {
      command: cmd,
      ...(cmd.action === "round" ? { rubricEdition: 2 as const } : {}),
      ...(requested ? { selected: [requested] } : {}),
      at: new Date(
        Math.max(Date.now(), Date.parse(j.events.at(-1)?.at ?? "1970-01-01")),
      ).toISOString(),
    };
    const next: Journal = { _id: id, events: [...j.events, event] };
    try {
      if (["skip", "move", "end-day"].includes(cmd.action)) {
        const keys =
          cmd.action === "end-day"
            ? (cmd.data.keys as string[])
            : [String(cmd.data.key)];
        if (Array.isArray(keys) && (await sessions()).some(r => keys.includes(r._id))) {
          res.status(409).json({ message: "This block already has a study session. Refresh and manage it in the tutor." });
          return;
        }
      }
      const s = replay(next);
      if(cmd.action==="studio"&&cmd.data.op==="engage"&&cmd.data.client==="dispatch"&&cmd.data.task==="commit"&&Number(cmd.data.step)>=3){
        const changed=Number(cmd.data.step)>=5
        const check=(await evidence(Promise.resolve(s))).implementations?.find(x=>x.id===(changed?"ui-routing":"ui-intake"))
        if(!check?.delivery?.some(a=>a.current&&(cmd.data.step!==7||(a.handover===8&&a.op===cmd.data.release))))return void res.status(409).json({message:"Submit a passing connected version first. Handover requires all eight Runbook.md headings."})
      }
      if(cmd.action==="mock" && cmd.data.op!=="close") checkMockSources(s,(await evidence(Promise.resolve(s))).theory,event);
      if (cmd.action === "round") {
        event.selected = [...s.rounds.at(-1)!.ids];
        checkCapacity(next);
      }
      if (cmd.action === "link") {
        const r = s.rounds.find((r) => r.id === cmd.data.round)!;
        const i = (await evidence(Promise.resolve(s))).interviews.find(
          (i) => i._id === cmd.data.session,
        );
        check(
          i?.completion &&
            i.startedAt >= r.start &&
            (!r.end || i.completion.at <= r.end),
          "Select a completed section from this mock window.",
        );
      }
      if (cmd.action === "plan") {
        const e = await evidence(Promise.resolve(s));
        const added = cmd.data.blocks as Block[];
        check(!(await sessions()).some(r => added.some(b => b.id === r._id)), "A study session already uses this block ID.");
        const keys = new Set(
          s.blocks
            .slice(0, -added.length)
            .filter(
              (b) =>
                b.state === "planned" &&
                Date.parse(b.start) + 60000 * b.minutes > Date.now(),
            )
            .flatMap((b) => b.keys),
        );
        const targets = new Set<string>();
        for (const b of s.blocks.slice(-(cmd.data.blocks as Block[]).length)) {
          check(
            s.blocks
              .filter(
                (x) =>
                  x.state === "planned" &&
                  localDate(new Date(x.start), s.availability.zone) ===
                    localDate(new Date(b.start), s.availability.zone),
              )
              .reduce((n, x) => n + x.minutes, 0) <=
              (b.settings.context === "light"
                ? Math.min(s.availability.light,limit(s,localDate(new Date(b.start),s.availability.zone)))
                : limit(s,localDate(new Date(b.start),s.availability.zone))),
            "Daily budget exceeded.",
          );
          const candidates = recommend(
            {...e,career:{...s,blocks:s.blocks.slice(0,-added.length)},scheduledDay:localDate(new Date(b.start),s.availability.zone)},
            b.settings,
            new Date(),
            s.availability.zone,
            [],
            [...keys,...((b.keys.some(k=>k.startsWith("learn/"))||b.settings.context==="projects"||b.settings.context==="career"||b.settings.context==="interview")?b.keys:[])],
          ).cards;
          for (const c of candidates)
            if (keys.has(c.key)) targets.add(c.target);
          const selected = b.keys.map((k) =>
            candidates.find((c) => c.key === k),
          );
          check(
            b.keys.every((k) => !keys.has(k)) &&
              selected.every((c) => !targets.has(c?.target ?? "")),
            "Activity already scheduled. Generate a fresh plan.",
          );
          b.keys.forEach((k) => keys.add(k));
          selected.forEach((c) => c && targets.add(c.target));
          check(
            selected.every((c, i) => c && c.title === b.titles[i]) &&
              new Set(selected.map((c) => c?.target)).size ===
                selected.length &&
              selected.reduce((n, c) => n + (c?.minutes ?? 0), 0) <= b.minutes,
            "Activities changed. Generate a fresh plan.",
          );
        }
      }
    } catch (err) {
      res.status(400).json({
        message: err instanceof Error ? err.message : "Invalid change.",
      });
      return;
    }
    let saved = false;
    if (mem()) {
      if ((memoryCareer.get(id)?.events.length ?? 0) === cmd.expected) {
        memoryCareer.set(id, next);
        saved = true;
      }
    } else if (!cmd.expected) {
      try {
        await Career.create(next);
        saved = true;
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    } else
      saved =
        (
          await Career.updateOne(
            { _id: id, events: { $size: cmd.expected } },
            { $push: { events: event } },
          )
        ).modifiedCount === 1;
    if (!saved) {
      const current = await load();
      if (!current.events.some(sameOperation)) {
        res.status(409).json({
          message: "Workspace changed. Reload the confirmed version.",
        });
        return;
      }
    }
    res.json({ revision: next.events.length });
  });
  return router;
}
