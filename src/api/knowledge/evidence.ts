import { journey } from "../learning/catalog.js";
import { topicProgress } from "../learning/progress.js";
import { labQuestion, keyTask, labPath, labFamily } from "../learning/keyLab.js";
import {exerciseTopic} from "../learning/javaScope.js";
import { repairState } from "../learning/keyWork.js";
import { lessonQuestion, canonicalInterviewQuestion } from "../learning/questionIds.js";
import {defenseView} from "../career/defense.js";
import { labOf } from "../engineering/contract.js";
import { cases, assessedSkill } from "../engineering/cases.js";
import { score } from "../engineering/service.js";
import { familyId, nodes, javaTopics, extraPrompts } from "./catalog.js";
import { episodeMap, assessedConcept } from "./episodes.js";
import { classify } from "../dsaChallenge/classification.js";
import { viewChallenge } from "../dsaChallenge/session.js";
import { stageOf } from "../dsaChallenge/mixed.js";
import { project } from "../dsaChallenge/deck.js";
import { mistakeCategories } from "../attempt.js";
import { stages, assessedSkill as transferSkill } from "../theory/assessmentPolicy.js";
import { caseFile } from "../theory/javaFeedback.js";
import { delay, isPilotRef } from "../theory/javaPilot.js";
import { recallFeedback } from "../theory/recallFeedback.js";
import { activities } from "../theory/visualRecall.js";
import { questionFor } from "../interview/banks.js";
import { dsaInterviewRef } from "../interview/contract.js";
import type { Evidence } from "../tutor/engine.js";
import type { Destination, Session } from "../tutor/contract.js";
import { studyDayKey } from "../studyCalendar.js";

export type Kind =
  | "Exposure"
  | "Practice"
  | "Assisted"
  | "Learner report"
  | "Provider verdict"
  | "Confirmed mistake"
  | "Uncertain"
  | "Mismatch"
  | "Independent match"
  | "Delayed match"
  | "Revision";
export type Observation = {
  kind: Kind;
  label: string;
  source: string;
  at?: string;
  scope: string;
  category?: string;
  questionId?: string;
  resolvedByFreshPractice?: true;
};
export type Reminder = {
  id: string;
  title: string;
  due: string;
  available: boolean;
  open: Destination;
};
export type Ledger = {
  events: Observation[];
  reminders: Reminder[];
  examples: { id: string; title: string }[];
};
export type Index = Map<string, Ledger>;
export function empty(): Ledger {
  return { events: [], reminders: [], examples: [] };
}
export const promptId = (q: string) => extraPrompts[q] ?? q;
export function indexEvidence(
  e: Evidence,
  now: Date,
  zone?: string,
  history: readonly Session[] = [],
) {
  const index: Index = new Map();
  function entry(id: string) {
    let row = index.get(id);
    if (!row) {
      row = empty();
      index.set(id, row);
    }
    return row;
  }
  function log(
    id: string,
    kind: Kind,
    label: string,
    source: string,
    at?: string,
    scope = source,
    category?: string,
    questionId?: string,
    resolvedByFreshPractice = false,
  ) {
    if (
      !nodes.has(id) ||
      (at && (!Number.isFinite(Date.parse(at)) || Date.parse(at) > +now))
    )
      return;
    entry(id).events.push({ kind, label, source, at, scope, category, ...(questionId && { questionId }), ...(resolvedByFreshPractice && {resolvedByFreshPractice:true}) });
  }
  function schedule(
    id: string,
    key: string,
    title: string,
    due: string,
    open: Destination,
    calendar = false,
  ) {
    const row = entry(id);
    if (row.reminders.some((r) => r.id === key)) return;
    const available = calendar
      ? studyDayKey(new Date(due), zone) <= studyDayKey(now, zone)
      : Date.parse(due) <= +now;
    row.reminders.push({ id: key, title, due, open, available });
  }
  const prior = new Map(e.historicalActivity?.map((a) => [a.id, a.at]));
  const byProblem = new Map<string, string>();
  for (const p of e.problems) {
    const mapped = classify(p.platformUrl);
    if (!mapped.primary || mapped.identity || mapped.status !== "reviewed")
      continue;
    const id = familyId(mapped.primary),
      key = String(p._id),
      scope = "problem/" + key;
    byProblem.set(key, id);
    const row = entry(id);
    if (row.examples.length < 3) row.examples.push({ id: key, title: p.title });
    const status = p.status;
    if (
      status === "solved" ||
      status === "shaky" ||
      status === "revisit" ||
      prior.has(key)
    )
      log(
        id,
        "Learner report",
        p.title + " · " + (status ?? "recorded activity"),
        scope,
        prior.get(key),
      );
    if (e.noteIds?.has(key))
      log(id, "Exposure", "Saved problem notes · " + p.title, scope);
    if (
      p.nextRevisionAt &&
      !p.revisionCompletedAt &&
      ["shaky", "solved", "revisit"].includes(status ?? "")
    )
      schedule(
        id,
        scope,
        p.title,
        new Date(p.nextRevisionAt).toISOString(),
        { kind: "problem", id: key },
        true,
      );
    for (const r of p.reviewOutcomes ?? [])
      log(
        id,
        "Revision",
        "Self-rated recall · " + r.outcome,
        scope,
        new Date(r.reviewedAt).toISOString(),
      );
    for (const a of p.attempts ?? []) {
      const source = scope + "/" + a.id;
      log(
        id,
        "Learner report",
        a.outcome +
          (a.report?.verdict ? " · " + a.report.verdict : "") +
          (a.report?.confidence ? " · confidence " + a.report.confidence : ""),
        source,
        a.finishedAt,
        scope,
      );
      for (const v of a.evidence ?? [])
        if (
          v.assurance === "provider-verified" &&
          v.source === "external-judge" &&
          v.kind === "judge-verdict"
        )
          log(
            id,
            "Provider verdict",
            String(v.result),
            source,
            v.recordedAt,
            scope,
          );
      const edit = a.mistakeEdits?.at(-1);
      if (edit?.source === "learner")
        for (const c of edit.categories)
          log(
            id,
            "Confirmed mistake",
            mistakeCategories[c][0] + " · " + p.title,
            source,
            edit.at,
            scope,
            c,
          );
    }
    for (const s of p.challengeSessions ?? []) {
      const view = viewChallenge(s);
      for (const phase of ["blind", "transfer"] as const) {
        const result = view[phase]?.answer;
        if (result)
          log(
            id,
            result.assisted ? "Assisted" : "Practice",
            "Contextual " +
              phase +
              " · " +
              (result.correct ? "matched" : "missed"),
            scope + "/" + s.id,
            s.events.find((x) => x.action === phase + "-answer")?.at,
            scope,
          );
      }
    }
  }
  for (const row of e.theory) {
    const ref = row._id;
    const lab = labOf(ref);
    if (lab && row.lab) {
      const w = row.lab,
        c = cases[lab],
        id = c.skill;
      for (const stage of ["initial", "return"] as const) {
        const e = w[stage];
        if (!e) continue;
        const source = ref + "/" + stage,
          id = assessedSkill(lab, stage);
        log(id, "Exposure", "Opened · " + c[stage].title, source, e.opened);
        if (e.inspected)
          log(id, "Exposure", "Inspected simulated trace", source, e.inspected);
        if (e.hint)
          log(id, "Assisted", "Diagnostic hint opened", source, e.hint);
        const result = score(lab, w, stage);
        if (result) {
          log(
            id,
            result.assisted
              ? "Assisted"
              : result.overtime ? "Practice" : !result.matched
                ? "Mismatch"
                : stage === "return"
                  ? "Delayed match"
                  : "Independent match",
            (stage === "return" ? "Changed case" : "Engineering case") +
            (result.overtime?" · over time · practice":"") +
              " · " +
              (result.matched
                ? "both predictions matched"
                : "prediction missed") +
              " · confidence " +
              e.answer!.confidence +
              " · written reasoning ungraded",
            source,
            e.submitted,
            ref, undefined, source,
          );
          log(
            id,
            "Exposure",
            "Comparison released",
            source + "/review",
            e.exposed,
          );
          for (const [index, retry] of (e.practice??[]).entries()){
            log(id,"Practice","After comparison · guided attempt "+(index+1)+" · confidence "+retry.response.confidence,source+"/practice/"+index,retry.at,undefined,undefined,source);
          }
        }
      }
      if (w.journal && w.recorded) {
        if (w.journal.interview.trim())
          log(
            id,
            "Practice",
            "Interview rehearsal after review · ungraded",
            ref + "/interview",
            w.recorded,
          );
        if (
          Object.entries(w.journal).some(
            ([key, val]) => key !== "interview" && val.trim(),
          )
        )
          log(
            id,
            "Learner report",
            "External work notes · unverified",
            ref + "/journal",
            w.recorded,
          );
      }
      if (w.due && !w.return?.submitted)
        schedule(
          assessedSkill(lab, "return"),
          ref,
          "Engineering return · " + c.initial.title,
          w.due,
          { kind: "engineering", id: lab, stage: "return" },
        );
      continue;
    }
    if (row.mixed) {
      row.mixed.entries.forEach((a, i) => {
        if (!a.checkedAt) return;
        const grade = project(row, +now, i)?.feedback;
        if (!grade) return;
        const id = familyId(grade.family),
          phase = stageOf(row.mixed!.order[i]),
          ok = grade.result && grade.approach;
        log(
          id,
          a.assisted || a.hintAt
            ? "Assisted"
            : !ok
              ? "Mismatch"
              : phase === 2
                ? "Delayed match"
                : phase === 1
                  ? "Independent match"
                  : "Practice",
          ["Recognition", "Unfamiliar transfer", "Delayed retrieval"][phase] +
            " · " +
            (ok ? "both checks matched" : "missed a check") +
            (a.confident ? " · confident" : " · unsure"),
          ref + "/" + i,
          a.checkedAt,
          ref,
        );
      });
      continue;
    }
    const [path, id] = episodeMap[ref];
    if (!id) continue;
    if (Object.keys(row.recall).length)
      log(id, "Practice", "Written recall · ungraded", ref, row.updatedAt);
    if (row.completedAt || row.position || row.recallExposedAt)
      log(
        id,
        "Exposure",
        row.recallExposedAt ? "Reference viewed" : "Lesson progress",
        ref,
        row.recallExposedAt ?? row.completedAt ?? row.updatedAt,
      );
    for (const [label, p] of Object.entries(row.predictions))
      log(id, "Practice", "Experiment prediction", ref + "/" + label, p.at);
    if (isPilotRef(ref) && row.pilot) {
      for (const stage of stages) {
        const a = row.pilot[stage],
          grade = caseFile(ref, stage, row, +now)?.review;
        if (!a || !grade) continue;
        const ok = grade.outcome && grade.reason;
        const aligned = !!transferSkill(ref,stage,a.caseVersion);
        log(
          id,
          a.first.assisted
            ? "Assisted"
            : !aligned ? "Practice"
            : !ok
              ? "Mismatch"
              : (stage === "delayed" || stage==="retention")
                ? "Delayed match"
                : "Independent match",
          (ref.startsWith("flow.")?"Trace lab ":"Java ") +
            stage +
            " · " +
            (ok ? "both choices matched" : "missed a fixed check"),
          ref + "/" + stage,
          a.at,
          ref, undefined, ref + "/" + stage,
        );
      }
      const topic = journey.topics.get(id);
      const progress = topic && topicProgress(topic,row,e.java.find(r=>r._id==="java-equality@1")??null,+now);
      if (progress && topic) {
        for (const [stage,due] of [["reassessment",progress.nextRecoveryAt],["retention",progress.retentionAt]] as const) {
          if (due) schedule(id,ref+"/"+stage,stage==="retention"?"Reassessment follow-up":"Fresh reassessment",due,
            {kind:"theory",hash:"#learn/topic/"+topic.id+"/transfer/"+stage});
        }
      }
      const changed=ref==="flow.keys@1" && repairState(e.java.find(r=>r._id==="java-equality@1")?.keyWork??[],+now).match;
      if (!row.pilot.delayed && !changed)
        schedule(
          id,
          ref,
          "Delayed transfer",
          new Date(Date.parse(row.pilot.repair?.at??row.pilot.initial.at) + delay).toISOString(),
          { kind: "theory", hash: "#theory/" + path },
        );
    }
    for (const task of activities) {
      const a = row.visual?.attempts[task];
      if (!a) continue;
      const id = assessedConcept(ref, task);
      if (!a.submittedAt) {
        if (a.exposedAt)
          log(id, "Exposure", task + " reference", ref, a.exposedAt, undefined, undefined, row.visual!.edition+"/"+task);
        continue;
      }
      const matches = recallFeedback(ref, task, a).matches;
      const checked = !!matches?.length;
      const ok = checked && matches!.every(Boolean);
      log(
        id,
        a.hintAt || a.choicesAt
          ? "Assisted"
          : !checked
            ? "Practice"
            : !ok
              ? "Mismatch"
              : task === "delayed"
                ? "Delayed match"
                : "Independent match",
        task +
          (checked
            ? ok
              ? " · matched"
              : " · missed a fixed check"
            : " · ungraded response"),
        ref + "/" + a.id,
        a.submittedAt,
        ref + "/" + (task === "delayed" ? "diagram" : task), undefined, row.visual!.edition+"/"+task,
      );
    }
    if (row.visual?.dueAt && !row.visual.attempts.delayed?.submittedAt)
      schedule(id, ref, "Delayed diagram recall", row.visual.dueAt, {
        kind: "theory",
        hash:
          "#theory/recall/" +
          (path === "journey" ? "" : path + "/") +
          "delayed",
      });
  }
  for (const r of e.java) {
    const id = javaTopics[r._id];
    for (const a of r.keyWork ?? []) {
      const meta=keyTask(a.id)!;
      const kind:Kind=a.verdict==="reported" ? "Learner report" : a.verdict==="revealed" ? "Exposure" :
        a.verdict==="assisted" || a.verdict==="hint" ? "Assisted" : a.verdict==="miss" ? "Mismatch" :
        a.verdict!=="independent" || meta[3]!=="assessment" ? "Practice" :
        a.id==="recall" ? "Delayed match" : "Independent match";
      log(id,kind,meta[1]+" · "+a.verdict,r._id+"/"+a.operationId,a.at,labFamily(meta[2]),undefined,labQuestion(a.id),kind==="Practice" && a.verdict==="independent");
    }
    const repair=repairState(r.keyWork??[],+now);
    if (repair.due && !repair.recall) schedule(id,"request-keys@1","Changed key check",new Date(repair.due).toISOString(),{kind:"theory",hash:labPath+"recall"});
    for (const a of r.attempts)
      log(
        exerciseTopic(r._id,a.exerciseId),
        a.evidence === "incorrect" ? "Mismatch" : "Practice",
        "Java lesson practice · " + a.evidence,
        r._id + "/" + a.operationId,
        a.at,
        r._id==="java-equality@1"?labFamily(a.exerciseId):r._id, undefined, lessonQuestion(r._id, a.exerciseId, a.seed),
      );
    for (const a of r.reviews) {
      const anchor = r.attempts.find(item => item.operationId === a.attemptId);
      log(
        anchor ? exerciseTopic(r._id,anchor.exerciseId) : id,
        "Revision",
        "Self-rated Java recall · " + a.outcome,
        r._id + "/" + a.operationId,
        a.at,
        r._id, undefined, anchor && lessonQuestion(r._id, anchor.exerciseId, anchor.seed),
      );
    }
    if (r.nextReviewAt)
      schedule(exerciseTopic(r._id,r.attempts.find(a=>a.operationId===r.nextReviewAttemptId)?.exerciseId??""), r._id, "Java lesson recall", r.nextReviewAt, {
        kind: "java",
        section: "Review",
        ref: r._id,
      });
  }
  for (const round of e.career?.rounds ?? []) {
    for (const q of round.ids) {
      const a = round.answers[q],
        id = promptId(q),
        source = round.id + "/" + q;
      if(round.defense){
        if(!round.finished || round.finished>now.toISOString() || !a) continue;
        const result=defenseView(round).debrief;
        if(!result) continue; // Closed before the protected follow-up.
        const scope=(round.defense.external?"external/v1/":"decision/v1/")+q;
        for(const [stage,response] of [["Decision",a],["Implementation",round.defense.external?.run],["Follow-up",round.defense.follow]] as const){
          if(!response)continue;
          if(response.work){
            const w=response.work;
            log(id,"Learner report",[stage+" v1",w.outcome,w.implementation,w.edgeCases,w.mistake&&mistakeCategories[w.mistake][0],response.confidence,response.assisted?"Assisted":"",response.exposed?"Previously exposed":"","Code unverified"].filter(Boolean).join(" · "),source+"/"+stage,response.at,scope,undefined,round.defense.external ? scope : undefined);
            continue;
          }
          const support=response.assisted||response.exposed;
          const mismatch=stage==="Decision" && !result.discussion && result.risk;
          log(id,support?"Assisted":mismatch?"Mismatch":response.confidence==="Uncertain"?"Uncertain":"Practice",
            [stage+" v1",stage==="Decision"?(round.defense.external?"Plan choice only · ":"")+result.verdict:"Changed constraint",response.confidence,
            response.assisted?"Assisted":"",response.exposed?"Previously exposed":"",!support?"Unaided":"","Writing ungraded"].filter(Boolean).join(" · "),
            source+"/"+stage,response.at,scope,undefined,scope);
        }
        if(result.pending) schedule(id,"defense/"+round.id,"Rehearse the changed constraint",round.finished,{kind:"question",question:q,round:round.id});
        const repair=round.defense.repair;
        if(repair) log(id,"Revision","Decision self-review · ungraded",source,repair.at,scope,undefined,scope);
        continue;
      }
      if (a)
        log(
          id,
          a.assisted || a.exposed
            ? "Assisted"
            : a.confidence === "Uncertain"
              ? "Uncertain"
              : "Practice",
          (extraPrompts[q] ? "Interview case" : "Public practice") +
            " · " +
            a.confidence +
            " · ungraded" +
            (a.exposed ? " · previously exposed" : ""),
          source,
          a.at,
          "question/" + q, undefined, q,
        );
      if (round.reveals.includes(q))
        log(id, "Exposure", "Interview guidance viewed", source, undefined, undefined, undefined, q);
      if (round.reviews[q]) log(id, "Revision", "Written self-review", source, undefined, undefined, undefined, q);
    }
  }
  for (const r of e.interviews) {
    if (!r.completion) continue;
    if (r.content === dsaInterviewRef) {
      const scenario = r.questionIds[0]?.split("-")[0];
      const id: Record<string, string> = {
        relay: "dsa:paths",
        shifts: "dsa:dp",
        rooms: "dsa:intervals",
        stream: "dsa:window",
      };
      if (
        id[scenario] &&
        r.writes.some((w) => r.questionIds.includes(w.questionId))
      )
        log(
          id[scenario],
          "Practice",
          "Problem-solving interview · ungraded",
          r._id,
          r.completion.at,
        );
      continue;
    }
    for (const a of r.completion.evaluation) {
      const q = questionFor(r.content, a.questionId);
      if (!q || a.evidence === "unanswered") continue;
      log(
        q.from ? exerciseTopic(q.topic,q.from.exercise) : javaTopics[q.topic],
        a.evidence === "incorrect" ? "Mismatch" : "Practice",
        "Java interview · " + a.evidence,
        r._id + "/" + a.questionId,
        r.completion.at,
        q.topic==="java-equality@1" && q.from ? labFamily(q.from.exercise) : "interview/" + a.questionId, undefined, canonicalInterviewQuestion(r.content, q),
      );
    }
  }
  for (const session of history)
    for (const i of session.items) {
      if (i.state !== "done") continue;
      const [type, key] = i.key.split("/");
      const id =
        type === "knowledge"
          ? i.key.split("/")[2]
          : type === "question"
            ? promptId(key)
            : ["concept", "bookmark"].includes(type)
              ? key
              : type === "studio" || type === "pilot"
                ? episodeMap[key as keyof typeof episodeMap]?.[1]
                : byProblem.get(key);
      if (id)
        log(
          id,
          "Practice",
          "Tutor step confirmed · ungraded",
          session._id + "/" + i.key,
          i.at,
        );
    }
  for (const r of index.values()) {
    r.events.sort(
      (a, b) =>
        (b.at ?? "").localeCompare(a.at ?? "") ||
        a.source.localeCompare(b.source),
    );
    r.reminders.sort(
      (a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id),
    );
  }
  return index;
}
