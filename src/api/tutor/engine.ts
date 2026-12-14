import { project } from "../dsaChallenge/deck.js";
import { mixedRef } from "../dsaChallenge/mixed.js";
import { classify, matchesFamily } from "../dsaChallenge/classification.js";
import { isPilotRef, pilotRoutes } from "../theory/javaPilot.js";
import { caseFile } from "../theory/javaFeedback.js";
import catalog from "./catalog.js";
import { studyDayKey } from "../studyCalendar.js";
import { summarizePractice } from "../practiceEvidence.js";
import { mistakeCategories } from "../attempt.js";
import { pilotOccurrence } from "../dsaPilot.js";
import { assessMastery } from "../dsaChallenge/mastery.js";
import { packForAnchor } from "../dsaChallenge/content.js";
import { viewChallenge } from "../dsaChallenge/session.js";
import {
  problemAddress,
  type InsightSource,
} from "../dsaChallenge/insights.js";
import { lessons } from "../learning/lessons.js";
import { javaCollectionsRef } from "../learning/identity.js";
import type { LearningRecord } from "../learning/record.js";
import {
  interviewCurricula,
  capstoneRef,
  coreCapstoneRef,
  dsaInterviewRef,
} from "../interview/contract.js";
import {
  interviewSuggestion,
  type InterviewRecord,
} from "../interview/record.js";
import { recommendTheory } from "../theory/recommend.js";
import { recallFeedback } from "../theory/recallFeedback.js";
import {
  networkRef,
  jvmRef,
  indexRef,
  ticketRef,
  isolationRef,
  locksRef,
  springRef,
  lldRef,
  hldRef,
  devopsRef,
  type Progress,
} from "../theory/contract.js";
import type { Session } from "./contract.js";
import type { StudyPreferences } from "../studyPreferences.js";
import {
  studioSubjects,
  type Card,
  type Settings,
  type Today,
} from "./contract.js";

export type Evidence = {
  problems: InsightSource[];
  historicalActivity?: { id: string; at: string }[];
  java: LearningRecord[];
  theory: Progress[];
  interviews: InterviewRecord[];
  preferences: StudyPreferences | null;
};
const objectiveMap = new Map(catalog.map((c) => [c.id, c]));
export const episodeMap = {
  [mixedRef]:["",""],
  ...pilotRoutes,
  [networkRef]: ["journey", "net:http"],
  [jvmRef]: ["jvm", "java:reachability"],
  [indexRef]: ["indexes", "db:index-range"],
  [ticketRef]: ["last-ticket", "db:transactions"],
  [isolationRef]: ["isolation", "db:isolation"],
  [locksRef]: ["locks", "os:deadlock"],
  [springRef]: ["spring", "spring:transactions"],
  [lldRef]: ["lld", "lld:requirements"],
  [hldRef]: ["hld", "hld:queues"],
  [devopsRef]: ["devops", "devops:release"],
} as const;
export function recommend(
  input: Evidence,
  settings: Settings,
  now: Date,
  zone?: string,
  history: readonly Session[] = [],
  bookmarkKeys: readonly string[] = [],
) {
  const cards: Card[] = [];
  const day = studyDayKey(now, zone);
  const future: { title: string; due: string }[] = [];
  const upcoming = (
    title: string,
    date?: Date | string | null,
    calendar = false,
  ) => {
    if (!date) return;
    const due = new Date(date);
    if (calendar ? studyDayKey(due, zone) > day : +due > +now)
      future.push({ title, due: due.toISOString() });
  };
  const today = (at?: Date | string) =>
    !!at && +new Date(at) <= +now && studyDayKey(new Date(at), zone) === day;
  const summary: Today = {
    viewed: 0,
    ungraded: 0,
    selfAssessed: 0,
    transfer: 0,
    reports: 0,
    mistakes: 0,
    objective: 0,
    assisted: 0,
    independentChecks: 0,
    delayed: 0,
    selfReviews: 0,
    interviewSubmissions: 0,
  };
  function theory(
    id: string,
    category: Card["category"],
    reason: string,
    source: string,
    at?: string,
    parent?: string,
  ) {
    const c = objectiveMap.get(id);
    if (!c) return;
    cards.push({
      key: "concept/" + id + (parent ? "/" + parent : ""),
      target: "concept/" + id,
      title: c.name,
      minutes: 5,
      domain: "theory",
      mode: "visual",
      reason,
      source,
      category,
      at,
      objective: c.objective,
      preview: c.diagram,
      produces:
        "A visual walkthrough. You can record a personal explanation afterwards.",
      destination: { kind: "theory", hash: c.route },
      related: parent,
    });
  }
  const foundationRow=input.problems.find(p=>pilotOccurrence(p)?.key==="graph:number-of-islands" && (p.topic?.problemSet??"set1")==="set1");
  const traversalFoundation=foundationRow && {id:String(foundationRow._id)};
  for (const key of new Set(bookmarkKeys)) {
    if (!key.startsWith("bookmark/")) continue;
    const id = key.slice("bookmark/".length),
      c = objectiveMap.get(id);
    if (!c) continue;
    cards.push({
      key,
      target: "concept/" + id,
      title: "Reopen " + c.name,
      domain: "theory",
      mode: "visual",
      minutes: 5,
      category: "continue",
      reason:
        "This was the last objective opened on this device. Revisit it if you want to continue.",
      source: "Device visit / " + id,
      objective: c.objective,
      produces:
        "A visual walkthrough. Learning evidence requires a separate check.",
      destination: { kind: "theory", hash: c.route },
      preview: c.diagram,
    });
  }
  const coveredToday = new Set(
    history.flatMap((s) =>
      s.items
        .filter((i) => i.state !== "pending" && today(i.at))
        .map((i) => i.key),
    ),
  );
  const replacedToday = new Set(
    history.filter((s) => today(s.updatedAt)).flatMap((s) => s.dismissed),
  );
  // A plan should not assign the same external exercise twice across sets.
  // The key and destination still identify the exact occurrence and its evidence.
  const exerciseTargets = new Map(
    input.problems.map((row) => [
      String(row._id),
      "problem/" +
        ((row.platformUrl && problemAddress(row.platformUrl)) ||
          String(row._id)),
    ]),
  );
  const agenda = (row: InsightSource) => String(row._id);
  const activity = new Map(
    input.historicalActivity?.map((event) => [event.id, event.at]),
  );
  const studiedTopics = new Set(
    input.problems
      .filter(
        (row) =>
          activity.has(String(row._id)) ||
          ["solved", "revisit", "shaky"].includes(row.status ?? ""),
      )
      .map((row) => row.topic?.slug)
      .filter(Boolean),
  );
  for (const row of input.problems) {
    const id = agenda(row),
      anchor = pilotOccurrence(row)?.key;
    const attempts = row.attempts ?? [],
      sessions = row.challengeSessions ?? [],
      reviews = row.reviewOutcomes ?? [];
    const digest = summarizePractice(attempts);
    const lastReport = attempts
      .filter((a) => a.report?.source === "learner")
      .sort(
        (a, b) =>
          Date.parse(b.finishedAt) - Date.parse(a.finishedAt) ||
          a.id.localeCompare(b.id),
      )[0];
    const latestRecall = reviews
      .slice()
      .sort((a, b) => +new Date(b.reviewedAt) - +new Date(a.reviewedAt))[0];
    for (const a of attempts) {
      if (a.report && today(a.finishedAt)) summary.reports++;
      const edit = a.mistakeEdits?.at(-1);
      if (edit && today(edit.at)) summary.mistakes += edit.categories.length;
    }
    for (const review of reviews)
      if (today(review.reviewedAt)) summary.selfReviews++;
    const add = (
      suffix: string,
      category: Card["category"],
      title: string,
      minutes: number,
      reason: string,
      source: string,
      at?: string,
      challenge = false,
    ) => {
      cards.push({
        key: suffix + "/" + id,
        target: exerciseTargets.get(id)!,
        title,
        domain: "dsa",
        mode: suffix === "review" ? "recall" : "practice",
        minutes,
        reason,
        source,
        at,
        category,
        objective: challenge
          ? "Identify an approach and justify it on an unfamiliar scenario."
          : "Reconstruct an approach to " +
            row.title +
            " and test an edge case.",
        produces: challenge
          ? "A server-graded fixed response with assistance and exposure recorded."
          : "An optional learner report, confirmed mistake or recalled outcome.",
        destination: { kind: challenge ? "challenge" : "problem", id },
        ...(suffix === "review"
          ? { due: new Date(row.nextRevisionAt!).toISOString() }
          : {}),
      });
    };
    if (
      !row.revisionCompletedAt &&
      ["solved", "revisit", "shaky"].includes(row.status ?? "")
    )
      upcoming(row.title, row.nextRevisionAt, true);
    if (
      row.nextRevisionAt &&
      !row.revisionCompletedAt &&
      ["solved", "revisit", "shaky"].includes(row.status ?? "") &&
      studyDayKey(new Date(row.nextRevisionAt), zone) <= day
    )
      add(
        "review",
        "due",
        "Recall " + row.title,
        8,
        "The saved revision date has arrived." +
          (latestRecall
            ? " Last reported recall: " + latestRecall.outcome + "."
            : ""),
        id + (latestRecall ? " / " + latestRecall.operationId : ""),
        new Date(row.nextRevisionAt).toISOString(),
      );
    if (
      latestRecall &&
      latestRecall.outcome !== "independent" &&
      (!lastReport ||
        Date.parse(lastReport.finishedAt) <= +new Date(latestRecall.reviewedAt))
    ) {
      add(
        "recall-repair",
        "practice",
        "Reconstruct " + row.title,
        10,
        "Your last learner-rated review " +
          (latestRecall.outcome === "with-hint"
            ? "needed a hint."
            : "recorded unsuccessful recall.") +
          " Try a small example before looking at the approach.",
        id + " / " + latestRecall.operationId,
        new Date(latestRecall.reviewedAt).toISOString(),
      );
    }
    if (
      !attempts.length &&
      !sessions.length &&
      !reviews.length &&
      !row.nextRevisionAt &&
      !row.revisionCompletedAt
    ) {
      const touched = activity.get(id);
      if (row.status === "shaky" || row.status === "revisit")
        add(
          "flagged",
          "reinforce",
          "Revisit " + row.title,
          8,
          row.status === "shaky"
            ? "Your historical flag marks this problem for a confidence check. Try recalling the approach before opening your notes."
            : "You marked this occurrence for another look. Trace an edge case from memory.",
          id + " / saved status",
          touched,
        );
      else if (
        row.status === "unsolved" &&
        (touched || row.isPinned || studiedTopics.has(row.topic?.slug))
      )
        add(
          "next-problem",
          "explore",
          "Practice " + row.title,
          settings.minutes >= 20 ? 20 : 8,
          touched
            ? "Your history includes activity on this unsolved occurrence. Pick up the approach and record how it goes."
            : row.isPinned
              ? "This unsolved problem is bookmarked. Sketch an approach and test one edge case."
              : "You have practiced this topic before. This unsolved occurrence offers a fresh problem in the same topic.",
          id +
            (touched
              ? " / activity history"
              : row.isPinned
                ? " / bookmark"
                : " / topic history"),
          touched,
        );
      else if (row.status === "solved")
        add(
          "recall-solved",
          "explore",
          "Recall " + row.title,
          8,
          "You marked this occurrence solved. A short recall can check what you remember today.",
          id + " / solved status",
          touched,
        );
    }
    if (
      !anchor &&
      row.status === "unsolved" &&
      !attempts.length &&
      (settings.context === "dsa" || settings.subject === "dsa")
    )
      add(
        "outline",
        "diagnostic",
        "Outline " + row.title,
        Math.min(8, settings.minutes),
        "You selected DSA. Sketch the constraints and an edge case for this unsolved curriculum problem.",
        id,
      );
    if (!anchor) continue;
    const mastery = assessMastery(attempts, reviews, sessions, now);
    const repeated = digest.mistakes.find((m) => m.attempts >= 2);
    if (repeated && mastery.state === "needs-practice") {
      const [name, prompt] = mistakeCategories[repeated.category];
      const mapped=classify(row.platformUrl);
      const cue=mapped.status==="reviewed" && mapped.constraint ? " Check the condition · "+mapped.constraint+"." : "";
      add(
        "repair",
        "practice",
        "Test the invariant in " + row.title,
        15,
        `You confirmed “${name}” on ${repeated.attempts} attempts. ${prompt}${cue}`,
        id + " / " + repeated.lastAttemptId,
        repeated.lastAt,
      );
      if (
        matchesFamily(mapped,"Dynamic programming") &&
        ["state", "base", "initialization","definition","transition"].includes(repeated.category) &&
        !anchor.endsWith("house-robber")
      ) {
        const base = input.problems.find(
          (p) => pilotOccurrence(p)?.key === "dynamic-programming:house-robber",
        );
        if (base)
          cards.push({
            key: "dp-foundation/" + id,
            target: exerciseTargets.get(String(base._id))!,
            title: "Define a one-dimensional DP state",
            domain: "dsa",
            mode: "practice",
            minutes: 12,
            category: "prerequisite",
            related: id,
            source: id + " / " + repeated.lastAttemptId,
            reason:
              "Your repeated " +
              name.toLowerCase() +
              " label suggests a smaller state-design exercise. Define what each prefix represents before deriving a transition.",
            objective:
              "Write the state, base case and one transition for House Robber.",
            produces: "A separate optional attempt report.",
            destination: { kind: "problem", id: String(base._id) },
          });
      }
      if (
        (matchesFamily(mapped,"Graph traversal") || mapped.prerequisites.some(p=>p==="Graph traversal")) &&
        ["pattern","model","traversal","invariant","selection"].includes(repeated.category) &&
        !anchor.endsWith("number-of-islands")
      ) {
        const foundation = traversalFoundation;
        if (foundation)
          cards.push({
            key: "foundation/" + id,
            target: exerciseTargets.get(foundation.id)!,
            title: "Trace a connected component",
            domain: "dsa",
            mode: "practice",
            minutes: 15,
            category: "prerequisite",
            related: id,
            source: id + " / " + repeated.lastAttemptId,
            reason:
              "Traversal is a prerequisite for this graph exercise. Try this optional check after your confirmed mistake.",
            objective: "Track which vertices enter and leave the frontier.",
            produces: "A separate learner-reported practice attempt.",
            destination: { kind: "problem", id: foundation.id },
          });
      }
    }
    for (const s of sessions) {
      const view = viewChallenge(s);
      for (const event of s.events) {
        const a =
          event.action === "blind-answer"
            ? view.blind.answer
            : event.action === "transfer-answer"
              ? view.transfer?.answer
              : undefined;
        if (!a) continue;
        if (today(event.at)) {
          if (
            event.action === "transfer-answer" &&
            view.transfer?.answer?.heldOut
          )
            summary.transfer++;
          summary.objective++;
          if (a.assisted) summary.assisted++;
          else if (!s.practiceOnly) summary.independentChecks++;
        }
        // Only the original first pass is eligible. A later replay cannot erase its evidence.
        if (
          mastery.state !== "demonstrated" &&
          !s.practiceOnly &&
          !a.assisted &&
          (!a.correct || event.preAnswerConfidence === "uncertain") &&
          (!lastReport ||
            Date.parse(lastReport.finishedAt) <= Date.parse(event.at))
        ) {
          add(
            "calibrate-" + event.action,
            a.correct ? "reinforce" : "practice",
            "Reconstruct " + row.title,
            10,
            a.correct
              ? "Your first answer was correct and rated uncertain. Reconstruct the reasoning unaided."
              : "The independent check missed. " +
                  (event.preAnswerConfidence
                    ? "Your pre-answer rating was " +
                      event.preAnswerConfidence +
                      ". "
                    : "") +
                  "Test your reasoning on a small counterexample.",
            id + " / " + event.operationId,
            event.at,
          );
        }
      }
    }
    if (mastery.state === "demonstrated") continue;
    if (
      lastReport &&
      mastery.next === "reattempt" &&
      !repeated &&
      (mastery.state === "needs-practice" ||
        +now - Date.parse(lastReport.finishedAt) >= 86400000) &&
      !sessions.some((s) =>
        s.events.some(
          (e) => e.at >= lastReport.finishedAt && e.preAnswerConfidence,
        ),
      )
    )
      add(
        "retry",
        "practice",
        "Reattempt " + row.title,
        20,
        mastery.reason,
        id + " / " + lastReport.id,
        lastReport.finishedAt,
      );
    const first = sessions.at(-1),
      view = first && viewChallenge(first);
    if (
      lastReport &&
      packForAnchor(anchor) &&
      (!first ||
        (!first.practiceOnly &&
          view?.stage !== "complete" &&
          !view?.transfer?.solution))
    ) {
      const freshTransfer =
        view?.stage === "ready" || view?.stage === "transfer";
      const aided = freshTransfer ? !!view?.transfer?.hint : !!view?.blind.hint;
      add(
        "check",
        first ? "continue" : "reinforce",
        freshTransfer
          ? "Apply the approach to a changed constraint"
          : "Try a blind pattern check",
        12,
        aided
          ? "A hint was opened on this check. Resume as assisted practice."
          : freshTransfer
            ? "The original pattern response is saved and the transfer reference is still withheld."
            : "A learner attempt on this occurrence unlocks its pattern check.",
        id + " / " + (first?.id ?? lastReport.id),
        first?.startedAt ?? lastReport.finishedAt,
        true,
      );
    }
    if (
      !attempts.length &&
      row.status === "unsolved" &&
      settings.minutes < 25 &&
      (settings.context === "dsa" || settings.subject === "dsa")
    )
      add(
        "outline",
        "diagnostic",
        "Outline " + row.title,
        Math.min(8, settings.minutes),
        "Use a short attempt to state the inputs, constraints and one edge case. There is no recorded attempt on this occurrence.",
        id,
      );
    if (!attempts.length && row.status === "unsolved")
      add(
        "practice",
        "diagnostic",
        "Try " + row.title + " independently",
        25,
        "This occurrence has no recorded attempt. A first try can establish a starting point.",
        id,
      );
  }
  for (const row of input.java) {
    const name = lessons[row._id].content.title;
    const latest = row.attempts.at(-1),
      review = row.reviews.at(-1);
    summary.objective += row.attempts.filter(
      (a) => today(a.at) && ["correct", "incorrect"].includes(a.evidence),
    ).length;
    summary.ungraded += row.attempts.filter(
      (a) => today(a.at) && a.evidence === "ungraded",
    ).length;
    summary.selfAssessed += row.attempts.filter(
      (a) => today(a.at) && a.evidence === "self-assessed",
    ).length;
    summary.selfReviews += row.reviews.filter((r) => today(r.at)).length;
    if (!latest) continue;
    upcoming(name, row.nextReviewAt);
    const due = row.nextReviewAt && Date.parse(row.nextReviewAt) <= +now;

    const item = due
      ? (row.attempts.find((a) => a.operationId === row.nextReviewAttemptId) ??
        latest)
      : latest;
    const newerReview =
      review && review.at >= item.at && review.attemptId === item.operationId;
    if (
      !due &&
      (newerReview
        ? review.outcome === "independent"
        : latest.evidence !== "incorrect")
    )
      continue;
    cards.push({
      key: "java/" + row._id,
      target: row._id,
      title: (due ? "Recall " : "Practice ") + name,
      domain: "java",
      mode: due ? "recall" : "practice",
      minutes: due ? 8 : 15,
      category: due ? "due" : "practice",
      reason: due
        ? "Your saved Java review date has arrived."
        : newerReview
          ? "The last linked recall was reported as " + review.outcome + "."
          : "A fixed exercise received an incorrect answer. Try a new practice variant.",
      source:
        row._id + " / " + (newerReview ? review.operationId : item.operationId),
      at: newerReview ? review.at : item.at,
      ...(due ? { due: row.nextReviewAt! } : {}),
      objective: "Explain and apply " + name + ".",
      produces: due
        ? "A learner-rated recall linked to the original attempt."
        : "A new exercise response with its own grading mode.",
      destination: {
        kind: "java",
        ref: row._id,
        section: due ? "Review" : "Practice",
      },
    });
  }
  for (const row of input.theory) {
    if(row._id===mixedRef){
      const view=project(row,+now)!;
      if(view.stage==="waiting")upcoming("Mixed practice · delayed check",view.due);
      const last=view.completed-1;
      const result=project(row,+now,last);
      const review=result?.feedback;
      const missed=review&&(!review.approach||!review.result);
      const due=view.phase==="Delayed";
      if(missed || due || view.stage==="compare" || view.stage==="predict"){
        const repair=missed&&!due&&view.stage!=="compare";
        cards.push({key:"mixed/"+(repair?"review/"+last:view.completed),target:"mixed",domain:"dsa",mode:due?"recall":"practice",
          minutes:repair?5:10,category:repair?"practice":due?"due":"continue",
          title:repair?"Review your last prediction":due?"Try a delayed case":"Continue mixed practice",
          reason:repair?review.repair:due?"A week has passed since the transfer round. Try a different context.":"Your saved round has an unfinished response.",
          source:"Mixed exercise / "+row.revision,at:row.updatedAt,
          objective:repair?"Explain the missed decision and test its boundary.":"Make a prediction before seeing candidate approaches.",
          produces:repair?"Review only. Your first response stays unchanged.":"Separate reasoning and fixed checks.",
          destination:repair?{kind:"mixed",review:last}:{kind:"mixed"}});
      }
      continue;
    }
    const [path, concept] = episodeMap[row._id];
    if (isPilotRef(row._id)) {
      const result = caseFile(row._id, row.pilot?.delayed ? "delayed" : "initial", row, +now);
      if (result?.review && result.saved && (!result.review.outcome || !result.review.reason))
        theory(concept, "practice", "Transfer check · " + result.review.revisit, row._id + " / " + row.revision, result.saved.at);
      continue;
    }
    const c = objectiveMap.get(concept);
    const s = recommendTheory([row], +now);
    if (!row.visual?.attempts.delayed)
      upcoming("The Journey of a Click · delayed recall", row.visual?.dueAt);
    if (today(row.completedAt)) summary.viewed++;
    for (const [task, a] of Object.entries(row.visual?.attempts ?? {})) {
      if (!a.submittedAt || !today(a.submittedAt)) continue;
      if (task === "interview") {
        summary.interviewSubmissions++;
        summary.ungraded++;
        continue;
      }
      summary.objective++;
      if (a.choicesAt || a.hintAt) summary.assisted++;
      else summary.independentChecks++;
      if (task === "delayed") summary.delayed++;
      if (task === "transfer" && !a.choicesAt && !a.hintAt) summary.transfer++;
    }
    if (s.episode !== row._id) continue;
    const task = s.task,
      a = task && row.visual?.attempts[task];
    if (!task && (!row.position || row.completedAt)) continue;
    const matches =
      task && a?.submittedAt
        ? recallFeedback(row._id, task, a).matches
        : undefined;
    const miss = matches?.includes(false);
    const category =
      task === "delayed" &&
      row.visual?.dueAt &&
      Date.parse(row.visual.dueAt) <= +now &&
      !a?.exposedAt
        ? "due"
        : miss
          ? "practice"
          : !task || (a && !a.exposedAt)
            ? "continue"
            : "reinforce";
    cards.push({
      key: "studio/" + row._id + "/" + (task ?? "bookmark"),
      target: row._id,
      title: s.title,
      domain: "theory",
      mode: task === "interview" ? "interview" : task ? "recall" : "visual",
      category,
      ...(category === "due"
        ? {
            due: row.visual?.dueAt,
            ...(!a
              ? { theorySchedule: { episode: row._id, expected: row.revision } }
              : {}),
          }
        : {}),
      source:
        row._id +
        " / " +
        (a?.id ??
          (task === "transfer"
            ? row.visual?.attempts.diagram?.id
            : undefined) ??
          row.revision),
      reason: s.reason,
      at: a?.submittedAt ?? row.updatedAt,
      objective: c?.objective ?? "Explain the episode from memory.",
      minutes: task ? 8 : 12,
      produces: !task
        ? "A viewing bookmark. Understanding requires a separate check."
        : task === "interview"
          ? "An ungraded explanation and optional self-review."
          : a?.exposedAt
            ? "Practice after reference exposure."
            : "A recorded response with help and reference exposure tracked.",
      destination: {
        kind: "theory",
        hash: task
          ? "#theory/recall/" +
            (row._id === networkRef ? "" : path + "/") +
            task
          : "#theory/" + path,
      },
    });
    if (miss && c) {
      for (const pre of c.prereqs)
        theory(
          pre,
          "prerequisite",
          "Your " +
            task +
            " response for " +
            c.name +
            " missed a fixed check. " +
            (pre === "java:reference-copy"
              ? "Tracing aliases can help identify which reference keeps an object reachable."
              : "The curriculum links this foundation to that check. Try it before another attempt."),
          row._id + " / " + a!.id,
          row.updatedAt,
          row._id,
        );
    }
  }
  const lastDsaInterview = input.interviews
    .filter((i) => i.content === dsaInterviewRef && i.completion)
    .sort(
      (a, b) =>
        b.completion!.at.localeCompare(a.completion!.at) ||
        a._id.localeCompare(b._id),
    )[0];
  for (const i of input.interviews) {
    if (i.completion && today(i.completion.at)) {
      summary.interviewSubmissions++;
      for (const q of i.completion.evaluation) {
        if (q.evidence === "incorrect" || q.evidence === "correct")
          summary.objective++;
        if (q.evidence === "ungraded") summary.ungraded++;
        if (q.evidence === "self-assessed") summary.selfAssessed++;
      }
    }
    if (i.completion) {
      if (
        i === lastDsaInterview &&
        !i.writes.some((w) => w.questionId === "reflection")
      ) {
        cards.push({
          key: "reflect/" + i._id,
          target: "reflection/" + i._id,
          title: "Debrief your problem-solving interview",
          domain: "interview",
          mode: "interview",
          minutes: 8,
          category: "reinforce",
          source: i.content + " / " + i._id,
          at: i.completion.at,
          reason:
            "You submitted this interview and have no saved reflection. Compare one decision with the released guidance.",
          objective:
            "Identify a decision to keep or change in your next interview.",
          produces: "An optional learner-authored reflection.",
          destination: { kind: "interview", ref: i.content, session: i._id },
        });
      }
      const follow = interviewSuggestion(i);
      if (
        follow &&
        !input.java
          .find((r) => r._id === follow.topic)
          ?.attempts.some((a) => a.at > i.completion!.at)
      ) {
        cards.push({
          key: "interview-follow/" + i._id,
          target: follow.topic,
          title: "Practice " + follow.label,
          domain: "java",
          mode: "practice",
          minutes: 15,
          category: "practice",
          source: i.content + " / " + i._id,
          at: i.completion.at,
          reason:
            "A scored interview item in this topic was missed. The exercise can help distinguish a slip from a knowledge gap.",
          objective: "Apply " + follow.label + " to a practice case.",
          produces: "A separate Java exercise response.",
          destination: { kind: "java", ref: follow.topic, section: "Practice" },
        });
      }
      continue;
    }
    if (i.minutes && Date.parse(i.startedAt) + i.minutes * 60000 <= +now)
      continue;
    cards.push({
      key: "resume/" + i._id,
      target: "interview/" + i.content,
      title: "Continue " + interviewCurricula[i.content].title + " interview",
      domain: "interview",
      mode: "interview",
      category: "continue",
      minutes: i.minutes
        ? Math.max(
            1,
            Math.ceil(
              (Date.parse(i.startedAt) + i.minutes * 60000 - +now) / 60000,
            ),
          )
        : 20,
      source: i.content + " / " + i._id,
      at: i.startedAt,
      reason: "This interview has a saved, unfinished session.",
      objective: "Continue the saved questions within the remaining session.",
      produces: "Interview responses under the original grading contract.",
      destination: { kind: "interview", ref: i.content, session: i._id },
    });
  }
  const interviewSoon =
    input.preferences?.interviewDate &&
    input.preferences.interviewDate >= day &&
    Date.parse(input.preferences.interviewDate) - Date.parse(day) <=
      14 * 86400000;
  cards.push({
    key: "new-interview",
    target: "interview/" + dsaInterviewRef,
    title: "Run a problem-solving interview",
    domain: "interview",
    mode: "interview",
    minutes: 30,
    category: "diagnostic",
    reason: interviewSoon
      ? "Your configured interview falls within two weeks. Use a timed rehearsal."
      : "An original case lets you rehearse clarification, code and edge cases.",
    objective: "Explain a complete solution under a time budget.",
    source: interviewSoon
      ? "Study preferences / interviewDate"
      : "DSA interview curriculum",
    produces: "Ungraded reasoning, code and a personal reflection.",
    destination: { kind: "interview", ref: dsaInterviewRef },
  });
  if (
    settings.context === "interview" &&
    (settings.subject === "java" || settings.goal === "backend")
  ) {
    for (const ref of [capstoneRef, coreCapstoneRef] as const) {
      cards.push({
        key: "java-interview/" + ref,
        target: "interview/" + ref,
        title: "Rehearse " + interviewCurricula[ref].title,
        domain: "interview",
        mode: "interview",
        minutes: 20,
        category: "diagnostic",
        reason:
          "Your Java priority and interview context point to this timed assessment. Choose a timer within your budget.",
        objective:
          "Explain and apply the curriculum under interview conditions.",
        source: ref,
        produces:
          "Objective answers, ungraded explanations and self-assessments kept separate.",
        destination: { kind: "interview", ref },
      });
    }
  }
  if (!input.java.some((r) => r._id === javaCollectionsRef))
    cards.push({
      key: "java-start",
      target: javaCollectionsRef,
      title: "Choose a collection for a workload",
      domain: "java",
      mode: "practice",
      minutes: 10,
      category: "diagnostic",
      reason:
        "There is no recorded assessment for this lesson. Try one collection-selection case.",
      objective: "Choose a collection from ordering and lookup requirements.",
      source: javaCollectionsRef,
      produces: "One exercise response under its stated grading mode.",
      destination: {
        kind: "java",
        ref: javaCollectionsRef,
        section: "Practice",
      },
    });
  for (const id of [
    "java:reference-copy",
    "db:transactions",
    "net:layers",
    "lld:requirements",
    "spring:service",
    "os:threads",
    "hld:queues",
  ]) {
    theory(
      id,
      "explore",
      "A short visual starting point from the reviewed curriculum. Coverage alone gives no evidence about your understanding.",
      id,
    );
  }
  if (Object.hasOwn(studioSubjects, settings.subject)) {
    const relevant = catalog
      .filter((c) => c.id.startsWith(settings.subject + ":"))
      .slice(0, 3);
    for (const c of relevant)
      theory(
        c.id,
        "explore",
        "You prioritized this subject. This reviewed objective is available for a short study session.",
        c.id,
      );
  }
  const subjectMatch = (c: Card) =>
    c.domain === settings.subject ||
    c.key.startsWith("concept/" + settings.subject + ":") ||
    (c.at &&
      c.destination.kind === "theory" &&
      c.source.split(" / ")[0] in episodeMap &&
      episodeMap[
        c.source.split(" / ")[0] as keyof typeof episodeMap
      ][1].startsWith(settings.subject + ":"));
  const base = {
    due: 100,
    practice: 78,
    continue: 73,
    reinforce: 68,
    prerequisite: 65,
    diagnostic: 30,
    explore: 20,
  };
  const contextMatch = (c: Card) =>
    settings.context === "light"
      ? ["visual", "recall"].includes(c.mode)
      : settings.context === "interview"
        ? c.domain === "interview"
        : settings.context === "dsa"
          ? c.domain === "dsa"
          : settings.context === "backend"
            ? c.domain === "java" || c.key.includes("spring:")
            : false;
  const goalMatch = (c: Card) =>
    settings.goal === "design"
      ? /lld:|hld:/.test(c.key)
      : settings.goal === "backend"
        ? c.domain === "java" || c.key.includes("spring:")
        : settings.goal === "fundamentals"
          ? c.domain === "theory"
          : settings.goal === "interviews"
            ? ["dsa", "interview"].includes(c.domain)
            : settings.goal === "working"
              ? c.minutes <= 10
              : false;
  const rank = (c: Card) =>
    base[c.category] +
    (c.key.startsWith("next-problem/")
      ? 18
      : c.key.startsWith("recall-solved/")
        ? 13
        : 0) -
    (coveredToday.has(c.key) || replacedToday.has(c.key) ? 85 : 0) +
    (c.key.startsWith("java-interview/") ? 5 : 0) +
    (c.category === "reinforce" && c.key.startsWith("calibrate-") ? 6 : 0) +
    (goalMatch(c) ? 18 : 0) +
    (settings.mode === c.mode ? 12 : 0) +
    (interviewSoon && c.domain === "interview" ? 12 : 0) +
    (input.preferences?.focus === "graphs-dp" &&
    c.key.startsWith("practice/") &&
    /Graph|Paths|Schedule|Robber|Islands|Knapsack|Subset/i.test(c.title)
      ? 2
      : 0);
  const cardTargets = new Map(cards.map((c) => [c.key, c.target]));
  const addressedTargets = new Map<string, string>();
  for (const session of history)
    for (const item of session.items) {
      if (item.state === "pending" || !item.at || !today(item.at)) continue;
      const signal = item.signal.match(
        /^(?:dsa-review|attempt|challenge)\/(.+)$/,
      );
      const target =
        cardTargets.get(item.key) ?? (signal && exerciseTargets.get(signal[1]));
      if (target && item.at > (addressedTargets.get(target) ?? ""))
        addressedTargets.set(target, item.at);
    }
  const pendingKeys = new Set(
    history
      .filter((s) => s.active)
      .flatMap((s) =>
        s.items.filter((i) => i.state === "pending").map((i) => i.key),
      ),
  );
  const sorted = cards
    .filter((c) => {
      if (c.minutes > settings.minutes) return false;
      if (pendingKeys.has(c.key)) return true;
      const addressed = addressedTargets.get(c.target);
      return (
        (!addressed || Boolean(c.at && c.at > addressed)) &&
        !replacedToday.has(c.key)
      );
    })
    .sort(
      (a, b) =>
        Number(contextMatch(b)) - Number(contextMatch(a)) ||
        Number(Boolean(subjectMatch(b))) - Number(Boolean(subjectMatch(a))) ||
        rank(b) - rank(a) ||
        (a.category === "due" && b.category === "due"
          ? (a.due ?? a.at ?? "").localeCompare(b.due ?? b.at ?? "")
          : (b.at ?? "").localeCompare(a.at ?? "")) ||
        a.key.localeCompare(b.key),
    );
  const seen = new Set<string>();
  const unique = sorted.filter((c) => {
    if (seen.has(c.key)) return false;
    seen.add(c.key);
    return true;
  });
  const recommendations = unique.map((c) =>
    coveredToday.has(c.key) || replacedToday.has(c.key)
      ? {
          ...c,
          reason:
            c.reason +
            " This was already addressed or set aside today, so alternatives are shown first.",
        }
      : c,
  );
  return {
    cards: recommendations,
    upcoming: future
      .sort(
        (a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title),
      )
      .slice(0, 3),
    summary,
    day,
    explanation:
      "The time limit is a hard filter. Session context takes priority over longer-term subject and mode preferences. Due dates, recorded difficulties and unfinished work guide ordering within those choices.",
  };
}
