import { labOf } from "../engineering/contract.js";
import type { Card, Entry, Session } from "./contract.js";
import { episodeMap, assessedConcept } from "../knowledge/episodes.js";
import type { Evidence } from "./engine.js";

export function activityLink(c: Card) {
  const d = c.destination;
  if(c.key.startsWith("decision/")||c.key.startsWith("defense/")) return c.key;
  if (d.kind === "career" || d.kind === "project" || d.kind === "engineering") return c.key;
  if (c.knowledge && d.kind === "theory")
    return "skill/" + c.target.slice("concept/".length);
  if (d.kind === "mixed" && d.review === undefined) return c.key;
  if (d.kind === "problem")
    return (c.category === "due" ? "dsa-review/" : "attempt/") + d.id;
  if (d.kind === "challenge") return "challenge/" + d.id;
  if (d.kind === "java") return d.section + "/" + d.ref;
  if (c.key.startsWith("reflect/")) return c.key;
  if (d.kind === "question")
    return d.round ? "round/" + d.round + "/answer" : "question/" + d.question;
  if (d.kind === "interview") return "interview/" + (d.session ?? d.ref);
  if (c.key.startsWith("pilot/")) return c.key;
  if (d.kind === "theory" && c.mode !== "visual") return c.key;
  return "";
}
type Observation = { at: string; label: string; source: string };
// Look up the original record when reading a plan. A plan action never creates assessment evidence.
export function activityMatches(
  input: Evidence,
  sessions: Session[],
  now: Date,
) {
  const index = new Map<string, Observation[]>();
  function add(link: string, source: string, at: string, label: string) {
    const rows = index.get(link) ?? [];
    rows.push({ source, at, label });
    index.set(link, rows);
  }
  for(const [client,r] of Object.entries(input.career?.engagements??{})){
    for(const commit of r.commits)add("project/fde/"+client,commit.id,commit.at,"Customer decision submitted · ungraded");
  }
  for(const [project,studio] of Object.entries(input.career?.studios??{})){
    for(const stage of studio.stages){
      const key="project/"+project+"/"+stage.id;
      for(const doc of stage.artifacts)for(const v of doc.versions)
        add(key,v.id,v.at,"Private project artifact saved · learner report");
      for(const e of stage.edits.slice(1))add(key,e.id,e.at,"Project milestone edited · learner report");
    }
  }
  for (const p of input.problems) {
    for (const a of p.attempts ?? [])
      if (a.report)
        add("attempt/" + p._id, a.id, a.finishedAt, "Learner-reported attempt");
    for (const r of p.reviewOutcomes ?? [])
      add(
        "dsa-review/" + p._id,
        r.operationId,
        new Date(r.reviewedAt).toISOString(),
        "Learner-rated recall",
      );
    for (const s of p.challengeSessions ?? [])
      for (const e of s.events)
        if (e.action.endsWith("-answer"))
          add(
            "challenge/" + p._id,
            e.operationId,
            e.at,
            "Fixed response submitted",
          );
  }
  for (const row of input.theory)
    row.mixed?.entries.forEach((entry, i) => {
      if (entry.checkedAt)
        add(
          "mixed/" + i,
          "Mixed exercise " + (i + 1),
          entry.checkedAt,
          "Fixed response submitted",
        );
    });
  for (const r of input.java) {
    for (const a of r.attempts)
      add(
        "Practice/" + r._id,
        a.operationId,
        a.at,
        "Exercise evidence · " + a.evidence,
      );
    for (const a of r.reviews)
      add("Review/" + r._id, a.operationId, a.at, "Learner-rated recall");
  }
  for (const r of input.theory)
    for (const [task, a] of Object.entries(r.visual?.attempts ?? {})) {
      if (a.submittedAt)
        add(
          "studio/" + r._id + "/" + task,
          a.id,
          a.submittedAt,
          task === "interview"
            ? "Ungraded explanation submitted"
            : "Fixed response submitted",
        );
    }
  for (const round of input.career?.rounds ?? [])
    for (const [id, answer] of Object.entries(round.answers)) {
      if(round.defense){
        const key="decision/"+round.id;
        add(key+"/first",round.id,answer.at,"Decision submitted · writing ungraded");
        if(round.defense.external?.run)add(key+"/run",round.id,round.defense.external.run.at,"Implementation report · unverified");
        if(round.defense.follow)add(key+"/follow",round.id,round.defense.follow.at,"Follow-up submitted · ungraded");
        if(round.defense.repair)add("defense/"+round.id,round.id,round.defense.repair.at,"Self-review recorded · ungraded");
        continue;
      }
      add(
        "question/" + id,
        round.id,
        answer.at,
        "Written interview response · ungraded",
      );
      add(
        "round/" + round.id + "/answer",
        round.id,
        answer.at,
        "Written interview response · ungraded",
      );
    }
  for (const r of input.theory)
    if (r.pilot) {
      for (const attempt of [r.pilot.initial, r.pilot.delayed])
        if (attempt)
          add(
            "pilot/" + r._id,
            r.revision,
            attempt.at,
            "Fixed response submitted",
          );
    }
  for (const r of input.theory) {
    if (r.lab) {
      for (const stage of ["initial", "return"] as const) {
        const a = r.lab[stage];
        if (a?.submitted)
          add(
            "engineering/" + labOf(r._id) + "/" + stage,
            r._id + "/" + stage,
            a.submitted,
            "Engineering predictions submitted",
          );
      }
      continue;
    }
    const link = "skill/" + episodeMap[r._id][1];
    for (const [task, a] of Object.entries(r.visual?.attempts ?? {}))
      if (a.submittedAt)
        add(
          "skill/" + assessedConcept(r._id, task),
          a.id,
          a.submittedAt,
          "Recall response submitted",
        );
    for (const a of [r.pilot?.initial, r.pilot?.delayed])
      if (a) add(link, r._id, a.at, "Transfer response submitted");
  }
  for (const r of input.interviews)
    if (r.completion) {
      for (const w of r.writes)
        if (w.questionId === "reflection")
          add(
            "reflect/" + r._id,
            w.operationId,
            w.at,
            "Learner-authored reflection",
          );
      for (const ref of [r.content, r._id])
        add("interview/" + ref, r._id, r.completion.at, "Interview submitted");
    }
  function match(entry: Entry, session: Session) {
    const end =
      entry.at ?? (session.active ? now.toISOString() : session.updatedAt);
    return index
      .get(entry.signal)
      ?.filter((r) => r.at >= entry.assignedAt && r.at <= end)
      .sort(
        (a, b) => b.at.localeCompare(a.at) || a.source.localeCompare(b.source),
      )[0];
  }
  const result: Record<string, Record<string, Observation>> = {};
  for (const s of sessions) {
    result[s._id] = Object.fromEntries(
      s.items.flatMap((i) => {
        const m = match(i, s);
        return m ? [[i.key, m]] : [];
      }),
    );
  }
  return result;
}
