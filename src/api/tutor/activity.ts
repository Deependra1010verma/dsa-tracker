import type { Card, Entry, Session } from "./contract.js";
import type { Evidence } from "./engine.js";

export function activityLink(c: Card) {
  const d = c.destination;
  if(d.kind==="mixed" && d.review===undefined)return c.key;
  if (d.kind === "problem")
    return (c.category === "due" ? "dsa-review/" : "attempt/") + d.id;
  if (d.kind === "challenge") return "challenge/" + d.id;
  if (d.kind === "java") return d.section + "/" + d.ref;
  if (c.key.startsWith("reflect/")) return c.key;
  if (d.kind === "interview") return "interview/" + (d.session ?? d.ref);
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
  for(const row of input.theory)row.mixed?.entries.forEach((entry,i)=>{
    if(entry.checkedAt)add("mixed/"+i,"Mixed exercise "+(i+1),entry.checkedAt,"Fixed response submitted");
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
