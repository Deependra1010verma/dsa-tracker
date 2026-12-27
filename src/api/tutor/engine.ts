import { journey } from "../learning/catalog.js";
import { topicProgress } from "../learning/progress.js";
import { stages, assessedSkill } from "../theory/assessmentPolicy.js";
import { activeDelivery, phases } from "../career/engagement.js";
import {defenseView} from "../career/defense.js";
import {workItems} from "../career/center.js";
import {nextStage,nextStep} from "../career/studio.js";
import { practicalCards } from "../engineering/projection.js";
import { knowledgeCards } from "../knowledge/reason.js";
import { episodeMap, assessedConcept } from "../knowledge/episodes.js";
export { episodeMap };
import {
  weeklyCount,
  bridges,
  planningContext,
  rehearsals,
} from "./planning.js";

import type { State } from "../career/contract.js";
import { repairPrompt } from "../dsaChallenge/repair.js";
import { project } from "../dsaChallenge/deck.js";
import { mixedRef, stageOf } from "../dsaChallenge/mixed.js";
import { classify, matchesFamily } from "../dsaChallenge/classification.js";
import { delay, isPilotRef } from "../theory/javaPilot.js";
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
import { networkRef, type Progress } from "../theory/contract.js";
import type { Session } from "./contract.js";
import type { StudyPreferences } from "../studyPreferences.js";
import {
  studioSubjects,
  type Card,
  type Settings,
  type Today,
} from "./contract.js";

import {align} from "../career/alignment.js";
export type Evidence = {
  sqlWork?:ReturnType<typeof import("../postgres/records.js").signals>;
  implementations?:ReturnType<typeof import("../execution/records.js").signals>;
  daily?:{position:import("../learning/position.js").Position|null;hub:import("../learning/hub.js").Hub|null};
  noteIds?: ReadonlySet<string>;
  problems: InsightSource[];
  career?: State;
  scheduledDay?: string;
  weekActivity?: { at: string; kind: string; id: string }[];
  historicalActivity?: { id: string; at: string }[];
  java: LearningRecord[];
  theory: Progress[];
  interviews: InterviewRecord[];
  preferences: StudyPreferences | null;
};
const objectiveMap = new Map(catalog.map((c) => [c.id, c]));
export function recommend(
  input: Evidence,
  settings: Settings,
  now: Date,
  zone?: string,
  history: readonly Session[] = [],
  bookmarkKeys: readonly string[] = [],
  assigned?: Session | null,
) {
  // A resized activity was quoted against the remaining time. On return,
  // keep that estimate and its timer even when the total budget is larger.
  const budgets = new Map(
    assigned?.items
      .filter((i) => i.state === "pending")
      .map((i) => [i.key, i.minutes]),
  );
  const budgetFor = (key: string) => budgets.get(key) ?? settings.minutes;
  const cards: Card[] = [];
  const day = studyDayKey(now, zone);
  const guidance = planningContext(
    input,
    settings,
    input.scheduledDay ?? day,
    now,
  );
  const transfers = new Map<string, string>();
  for (const r of input.theory)
    r.mixed?.entries.forEach((e, i) => {
      if (
        !e.checkedAt ||
        Date.parse(e.checkedAt) > +now ||
        e.hintAt ||
        e.assisted ||
        stageOf(r.mixed!.order[i]) === 0
      )
        return;
      const f = project(r, +now, i)?.feedback;
      if (!f) return;
      if (f.result && f.approach) transfers.set(f.family, e.checkedAt);
      else transfers.delete(f.family);
    });
  const { deadline, target } = guidance;
  const imminent = !!deadline && deadline.days <= 14;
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
  const foundationRow = input.problems.find(
    (p) =>
      pilotOccurrence(p)?.key === "graph:number-of-islands" &&
      (p.topic?.problemSet ?? "set1") === "set1",
  );
  const traversalFoundation = foundationRow && {
    id: String(foundationRow._id),
  };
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
  const bridge = bridges[target];
  if (bridge)
    theory(
      bridge[0],
      "prerequisite",
      "Optional foundation for " +
        target +
        ". " +
        bridge[1] +
        " This is a connection to check, not a recorded miss.",
      guidance.source + " / " + target,
      undefined,
      target,
    );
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
          ? "Compare approaches on a case linked to this problem."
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
          budgetFor("next-problem/" + id) >= 20 ? 20 : 8,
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
      (settings.context === "dsa" ||
        settings.context === "mixed" ||
        settings.subject === "dsa")
    )
      add(
        "outline",
        "diagnostic",
        "Outline " + row.title,
        Math.min(8, budgetFor("outline/" + id)),
        "You selected DSA. Sketch the constraints and an edge case for this unsolved curriculum problem.",
        id,
      );
    if (!anchor && !lastReport) continue;
    const mastery = assessMastery(attempts, reviews, sessions, now);
    const repeated = digest.mistakes.find((m) => m.attempts >= 2);
    if (repeated && mastery.state === "needs-practice") {
      const [name, prompt] = mistakeCategories[repeated.category];
      const mapped = classify(row.platformUrl);
      const transferred =
        mapped.primary && !mapped.identity
          ? transfers.get(mapped.primary)
          : undefined;
      if (
        transferred &&
        transferred > repeated.lastAt &&
        (!lastReport || transferred > lastReport.finishedAt) &&
        [
          "state",
          "definition",
          "transition",
          "pattern",
          "model",
          "invariant",
          "boundary",
          "selection",
          "traversal",
          "base",
        ].includes(repeated.category)
      ) {
        add(
          "verify-repair",
          "reinforce",
          "Retest " + row.title,
          10,
          "A later unassisted mixed check matched in " +
            mapped.primary +
            ". Test the original “" +
            name +
            "” on the provider before drawing conclusions.",
          id + " / " + repeated.lastAttemptId + " / mixed " + transferred,
          transferred,
        );
        continue;
      }
      const cue = mapped.identity
        ? " Confirm the destination first. " + mapped.identity
        : mapped.status === "reviewed" && mapped.constraint
          ? " Check the condition · " +
            mapped.constraint +
            ". " +
            (mapped.insight ?? "") +
            (["runtime", "space", "complexity"].includes(repeated.category)
              ? " " + mapped.complexity
              : "")
          : "";
      const target = repairPrompt(
        mapped.identity ? null : mapped.primary,
        repeated.category,
      );
      add(
        "repair",
        "practice",
        "Test the invariant in " + row.title,
        budgetFor("repair/" + id) < 15 ? 8 : 15,
        `You confirmed “${name}” on ${repeated.attempts} attempts. ${prompt} ${target}${cue}`,
        id + " / " + repeated.lastAttemptId,
        repeated.lastAt,
      );
      if (
        matchesFamily(mapped, "Dynamic programming") &&
        [
          "state",
          "base",
          "initialization",
          "definition",
          "transition",
        ].includes(repeated.category) &&
        !anchor?.endsWith("house-robber")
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
        (matchesFamily(mapped, "Graph traversal") ||
          mapped.prerequisites.some((p) => p === "Graph traversal")) &&
        ["pattern", "model", "traversal", "invariant", "selection"].includes(
          repeated.category,
        ) &&
        !anchor?.endsWith("number-of-islands")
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
          // These checks start on a named problem. Keep them in the contextual totals.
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
              : "The linked check missed. " +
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
      (anchor || mastery.state === "needs-practice") &&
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
    if (!anchor) continue;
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
          : "Try a contextual pattern check",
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
      budgetFor("outline/" + id) < 25 &&
      (settings.context === "dsa" ||
        settings.context === "mixed" ||
        settings.subject === "dsa")
    )
      add(
        "outline",
        "diagnostic",
        "Outline " + row.title,
        Math.min(8, budgetFor("outline/" + id)),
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
  if (
    !input.theory.some((r) => r._id === mixedRef) &&
    (target === "dsa" ||
      settings.context === "mixed" ||
      settings.context === "dsa" ||
      bookmarkKeys.includes("mixed/0")) &&
    input.problems.length
  ) {
    cards.push({
      key: "mixed/0",
      target: "mixed",
      domain: "dsa",
      mode: "practice",
      minutes: 10,
      category: "explore",
      title: "Try mixed practice",
      reason:
        "Try a short unseen decision across the DSA catalog. Choose the full rotation to include all families.",
      source: "DSA practice catalog",
      objective: "Record your plan before comparing approaches.",
      produces: "A separate first prediction.",
      destination: { kind: "mixed" },
    });
  }
  for (const row of input.theory) {
    if (row.lab) continue;
    if (row._id === mixedRef) {
      row.mixed?.entries.forEach((entry, i) => {
        if (!entry.checkedAt || !today(entry.checkedAt)) return;
        summary.objective++;
        if (entry.assisted || entry.hintAt) {
          summary.assisted++;
          return;
        }
        const grade = project(row, +now, i)?.feedback;
        if (!grade?.approach || !grade.result) return;
        summary.independentChecks++;
        const phase = stageOf(row.mixed!.order[i]);
        if (phase === 2) summary.delayed++;
        if (phase === 1) summary.transfer++;
      });
      const view = project(row, +now)!;
      if (view.stage === "waiting")
        upcoming("Mixed practice · delayed check", view.due);
      const last = view.completed - 1;
      const result = project(row, +now, last);
      const review = result?.feedback;
      const retried = result?.saved?.after?.some((a) => a.reasoning);
      const missed = !retried && review && (!review.approach || !review.result);
      const needsReplay =
        result?.saved &&
        (result.saved.hintAt || result.saved.assisted) &&
        !retried;
      const due = view.phase === "Delayed";
      if (
        missed ||
        needsReplay ||
        due ||
        view.stage === "compare" ||
        view.stage === "predict"
      ) {
        const repair =
          (missed || needsReplay) &&
          !!review &&
          (!due || view.stage === "finished") &&
          view.stage !== "compare";
        cards.push({
          key: "mixed/" + (repair ? "review/" + last : view.completed),
          target: "mixed",
          domain: "dsa",
          mode: due ? "recall" : "practice",
          minutes: repair || view.stage === "compare" ? 5 : 10,
          category: repair ? "practice" : due ? "due" : "continue",
          title: repair
            ? "Review your last prediction"
            : due
              ? "Try a delayed case"
              : "Continue mixed practice",
          reason: repair
            ? (missed
                ? "Your last comparison missed a fixed check. "
                : "You used help. Reconstruct the reasoning without it. ") +
              review.repair
            : due
              ? "A week has passed since the transfer round. Try a different context."
              : view.stage === "compare"
                ? "Your prediction is saved. Compare approaches before continuing."
                : "Your saved round has another case to try.",
          source: "Mixed exercise / " + row.revision,
          at: row.updatedAt,
          objective: repair
            ? "Explain the missed decision and test its boundary."
            : "Make a prediction before seeing candidate approaches.",
          produces: repair
            ? "Review only. Your first response stays unchanged."
            : "Separate reasoning and fixed checks.",
          destination: repair
            ? { kind: "mixed", review: last }
            : { kind: "mixed" },
        });
      }
      continue;
    }
    const [path, concept] = episodeMap[row._id];
    if (isPilotRef(row._id)) {
      const topic = journey.topics.get(concept ?? "");
      if (row.pilot && topic) {
        const progress = topicProgress(topic,row,input.java.find(x=>x._id==="java-equality@1")??null,+now,
          [...(input.implementations??[]),...(input.sqlWork??[])]);
        for (const stage of stages) {
          const attempt = row.pilot[stage];
          if (!attempt || !today(attempt.at)) continue;
          summary.objective++;
          if (attempt.first.assisted) summary.assisted++;
          else if (assessedSkill(row._id,stage,attempt.caseVersion)) summary.transfer++;
          if (stage==="delayed" || stage==="retention") summary.delayed++;
        }
        const stage = progress.freshCheck ? "repair" : progress.reviewStep;
        const guided = progress.needsReassessment || progress.latestRecallNeedsReview || !!progress.nextRecoveryAt;
        const action = stage ?? (guided ? "trace" : undefined);
        const due = progress.retentionAt ?? progress.nextRecoveryAt ??
          (!row.pilot.delayed ? new Date(Date.parse(row.pilot.repair?.at??row.pilot.initial.at)+delay).toISOString():undefined);
        if (due) upcoming("Next assessment · " + topic.title,due);
        if (action) {
          const step = topic.steps.find(x=>x.id===action);
          if (step) cards.push({
            key: progress.revisionDue ? "pilot/"+row._id : "question/"+row._id+"/"+action, target:"concept/"+topic.id, knowledge:topic.id,
            domain:"theory", mode:stage ? "recall":"practice", minutes:8,
            category:progress.revisionDue?"due":"practice",
            ...(progress.revisionDue && due ? {due}:{}),
            title:topic.title+" · "+step.title, source:row._id+" / "+row.revision,
            reason:stage?"Transfer check · A fresh or scheduled check is available.":"Transfer check · Review the original skill before reassessment.",
            objective:"Explain the original mechanism in context.",
            produces:stage?"An independent first response":"A guided trace and a return to the topic.",
            destination:{kind:"theory",hash:step.route.replace(topic.route+"/","#learn/topic/"+topic.id+"/")},
          });
        }
      }
      continue;
    }
    const c = objectiveMap.get(concept);
    const s = recommendTheory([row], +now);
    if (
      Object.keys(row.predictions).length &&
      !row.completedAt &&
      !row.visual &&
      c
    )
      theory(
        concept,
        "continue",
        "You recorded an experiment prediction. Reconstruct the change, then compare with the simulation. This is activity only.",
        row._id + " / " + row.revision,
        row.updatedAt,
      );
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
    const assessed = task && objectiveMap.get(assessedConcept(row._id, task));
    if (miss && assessed && !a?.hintAt && !a?.choicesAt) {
      for (const pre of assessed.prereqs)
        theory(
          pre,
          "prerequisite",
          "Your " +
            task +
            " response for " +
            assessed.name +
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
  for (const round of input.career?.rounds ?? []) {
    if (today(round.finished)) summary.interviewSubmissions++;
    for (const a of Object.values(round.answers))
      if (today(a.at)) summary.ungraded++;
  }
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
  const interviewSoon = imminent;
  cards.push(
    ...rehearsals(input, settings, guidance, now, bookmarkKeys, budgetFor),
  );
  const partial = budgetFor("dsa-rehearsal");
  const shortTimer = partial < 10 ? 5 : partial < 15 ? 10 : 15;
  if (
    (target === "dsa" &&
      (imminent ||
        settings.context === "interview" ||
        settings.mode === "interview" ||
        settings.goal === "interviews")) ||
    bookmarkKeys.includes("dsa-rehearsal")
  ) {
    cards.push({
      key: "dsa-rehearsal",
      target: "interview/" + dsaInterviewRef,
      domain: "interview",
      mode: "interview",
      category: "diagnostic",
      title: "Rehearse one DSA decision",
      minutes: shortTimer,
      source: deadline?.source ?? guidance.source,
      reason:
        (imminent ? "Your interview is approaching. " : "") +
        "Use a " +
        shortTimer +
        "-minute timer for clarification, a baseline and a breaking input. Leave implementation for a longer session.",
      objective:
        "Practice the opening of a problem-solving round. Skip the remaining questions.",
      produces: "Partial interview responses. Omitted items remain unanswered.",
      destination: {
        kind: "interview",
        ref: dsaInterviewRef,
        timer: shortTimer,
      },
    });
  }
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
    source: interviewSoon ? deadline.source : "DSA interview curriculum",
    produces: "Ungraded reasoning, code and a personal reflection.",
    destination: { kind: "interview", ref: dsaInterviewRef, timer: 25 },
  });
  if (
    ((settings.context === "interview" || imminent) && target === "java") ||
    bookmarkKeys.some((k) => k.startsWith("java-interview/"))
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
          "Practice Java for 15 minutes and use five minutes to review your reasoning.",
        objective:
          "Explain and apply the curriculum under interview conditions.",
        source: ref,
        produces:
          "Objective answers, ungraded explanations and self-assessments kept separate.",
        destination: { kind: "interview", ref, timer: 15 },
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
  if (Object.hasOwn(studioSubjects, target)) {
    const relevant = catalog
      .filter((c) => c.id.startsWith(target + ":"))
      .slice(0, 3);
    for (const c of relevant)
      theory(
        c.id,
        "explore",
        "You prioritized this subject. This reviewed objective is available for a short study session.",
        c.id,
      );
  }
  if (
    settings.context === "revision" &&
    !cards.some((c) => c.mode === "recall" && c.minutes <= settings.minutes)
  ) {
    const sample =
      cards.find((c) => c.key.startsWith("concept/" + target + ":")) ??
      cards.find((c) => c.key.startsWith("concept/"));
    if (sample)
      cards.push({
        ...sample,
        key: "revision/" + sample.key,
        mode: "recall",
        title: "Recall " + sample.title,
        reason:
          "No due check fits. Explain this objective from memory before opening the lesson.",
        produces: "A voluntary recall. No score is inferred.",
      });
  }
  // Keep a single actionable return per concept. Each original review remains on the map.
  const reviews = new Set<string>();
  for(const r of [...(input.career?.rounds??[])].reverse()){
    const q=r.ids[0];
    if(!r.defense || !r.finished || r.finished>now.toISOString() || (reviews.has(q) && !bookmarkKeys.includes("defense/"+r.id))) continue;
    const {debrief,area}=defenseView(r);
    if(!debrief?.pending)continue;
    reviews.add(q);
    cards.push({key:"defense/"+r.id,target:"concept/"+q,knowledge:q,title:"Rehearse again · "+area,
      domain:"interview",mode:"recall",minutes:5,category:"due",at:r.finished,due:r.finished,
      reason:debrief.reasons,
      objective:debrief.repair,source:(r.defense.external?"External rehearsal v1 / ":"Interview decision v1 / ")+r.id,
      produces:"One private self-review. Writing remains ungraded.",destination:{kind:"question",question:q,round:r.id}});
  }
  const connected = knowledgeCards(input, now, zone).filter(c=>!c.knowledge||!reviews.has(c.knowledge));
  for (const link of connected) {
    // Prefer a smaller concrete occurrence over a generic family diagnostic when it fits.
    const foundation = cards.find(
      (c) =>
        c.related &&
        c.domain === "dsa" &&
        c.category === "prerequisite" &&
        link.source.startsWith("problem/" + c.related + "/") &&
        c.minutes <= settings.minutes,
    );
    if (foundation) {
      foundation.knowledge = link.knowledge;
      foundation.reason += " " + link.reason;
      continue;
    }
    // Merge the existing curriculum prerequisite with its specific rationale.
    const match = cards.find(
      (c) =>
        c.category === "prerequisite" &&
        c.target === link.target &&
        c.at &&
        link.source.includes(c.source.split(" / ")[1]),
    );
    if (match) {
      match.reason = link.reason;
      match.knowledge = link.knowledge;
    } else cards.push(link);
  }
  cards.push(...practicalCards(input, settings, now, zone, budgetFor));
  // Only a learner-selected project session may reserve time for project work.
  if (settings.context === "projects") {
    cards.length=0;
    const client=activeDelivery(input.career,+now);
    if(client){
      const r=input.career!.engagements![client],key="project/fde/"+client;
      cards.push({key,target:key,category:"continue",domain:"theory",mode:"practice",minutes:Math.min(15,budgetFor(key)),title:"Customer delivery · "+phases[r.notes.length],objective:"Explain one decision to the customer.",reason:"Continue your selected engagement.",produces:"A written decision for self-review only.",source:key,at:r.updated,destination:{kind:"project",project:"fde",stage:client}});
    }
    for(const item of input.career?.items??[]){
      const studio=input.career?.studios?.[item.id];
      if(!studio||item.kind!=="project"||item.archived)continue;
      const next=nextStage(studio)??studio.stages.find(m=>!m.removed&&studio.papers?.some(doc=>!doc.removed&&doc.versions.at(-1)?.value.sections.some(s=>s.source?.stage===m.id)));
      for(const stage of studio.stages){
        const key="project/"+item.id+"/"+stage.id;
        if(stage.removed||(stage!==next&&!bookmarkKeys.includes(key)))continue;
        const minutes=Math.min(15,budgetFor(key));
        cards.push({key,target:"project/"+item.id,category:"continue",domain:"theory",mode:"practice",minutes,
          title:item.values.Name.slice(0,90)+" · "+stage.spec.name,
          objective:nextStep(stage,studio),
          reason:"Project Studio selected · "+stage.status+". "+(minutes<10?"Outline one check.":"Draft a single verification note.")+" Leave implementation for a separate work session.",
          produces:"A private note for self-review. Session completion does not accept the milestone.",
          source:key,at:stage.history.at(-1)?.at??stage.edits.at(-1)?.at,
          destination:{kind:"project",project:item.id,stage:stage.id}});
      }
    }
  }
  if(settings.context==="career"){
    cards.length=0;
    for(const row of workItems(input.career?.items??[])){
      cards.push({key:row.key,target:row.key,title:row.title,domain:"theory",mode:"practice",minutes:Math.min(10,budgetFor(row.key)),category:"continue",source:"Private career record",objective:row.objective,reason:"Career Center selected. Use this short block for one recorded next step.",produces:"A private review. Nothing is submitted or sent.",destination:{kind:"career",id:row.item.id}});
    }
  }
  for(const item of input.implementations??[]){
    if(item.question.startsWith("fde/"))continue;
    if(!/^(hibernate|spring|frontend):/.test(item.topic))continue;
    const browser=item.topic.startsWith("frontend:");
    const due=item.designDue&&item.designDue<=+now;
    if(!due&&!item.failure)continue;
    cards.push({key:item.topic.split(":")[0]+"/"+item.id,target:"concept/"+item.topic,knowledge:item.topic,domain:"theory",mode:due?"recall":"practice",minutes:15,category:due?"due":"continue",
      source:browser?"Browser submission":item.topic.startsWith("spring:")?"Spring submission":"Hibernate submission",title:item.title,objective:due?"Solve the delayed task without help.":item.failure==="compile"?"Repair the first compiler diagnostic.":browser?"Reproduce the first failed interaction and check the visible state after repair.":"Compare committed rows and query counts with your prediction.",
      reason:due?"Seven days since independent transfer.":"Last execution ended with "+item.failure+".",
      produces:browser?"A protected browser result.":"A protected persistence result.",destination:{kind:"theory",hash:"#practice?id="+encodeURIComponent(item.question)+(browser?"&exercise="+item.id:"")}});
  }
  for(const item of input.sqlWork??[]){
    const due=item.due&&item.due<=+now;
    if(!due&&!item.failed)continue;
    cards.push({key:"postgres/"+item.id,target:"concept/"+item.topic,knowledge:item.topic,domain:"theory",mode:due?"recall":"practice",minutes:12,category:due?"due":"continue",
      source:"PostgreSQL submission",title:item.title,objective:due?"Solve the delayed task without help.":"Trace one example and test a correction.",
      reason:due?"A fresh implementation is due.":"The most recent submission did not pass all checks.",
      produces:"A separate protected result.",destination:{kind:"theory",hash:"#practice?id="+encodeURIComponent(item.question)}});
  }
  const subjectMatch = (c: Card) =>
    c.knowledge?.startsWith(target + ":") ||
    c.domain === target ||
    (c.destination.kind === "question" &&
      c.destination.question.startsWith(target + ":")) ||
    c.key.startsWith("question/" + target + ":") ||
    (target === "java" && c.key.startsWith("java-interview/")) ||
    (target === "dsa" && ["new-interview", "dsa-rehearsal"].includes(c.key)) ||
    c.key.startsWith("concept/" + target + ":") ||
    (c.at &&
      c.destination.kind === "theory" &&
      c.source.split(" / ")[0] in episodeMap &&
      episodeMap[
        c.source.split(" / ")[0] as keyof typeof episodeMap
      ][1].startsWith(target + ":"));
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
    settings.context === "engineering"
      ? c.destination.kind === "engineering"
      : settings.context === "revision"
        ? c.mode === "recall"
        : settings.context === "light"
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
  const deadlineBand = (c: Card) => {
    if (!deadline || !imminent || c.domain !== "interview") return 0;
    if (c.category === "continue") return 4;
    if (
      c.key.startsWith("question/") ||
      c.key === "dsa-rehearsal" ||
      c.key.startsWith("java-interview/") ||
      (c.key === "new-interview" &&
        ["any", "dsa", "interview"].includes(target))
    )
      return deadline.days <= 2 ? 3 : deadline.days <= 7 ? 2 : 1;
    return 0;
  };
  const priority = (c: Card) => {
    const band = deadlineBand(c);
    if (band >= 3) return 4;
    if (c.category === "due") return 3;
    if (band === 2) return 2;
    if (c.key.startsWith("repair/")) return 2;
    if (band === 1) return 1;
    return 0;
  };
  const activeWeek = weeklyCount(input, now, zone);
  const rank = (c: Card) =>
    base[c.category] + (guidance.question&&c.key==="question/"+guidance.question?35:0) +
    (c.knowledge ? 15 : 0) +
    (c.key.startsWith("repair/") ? 6 : 0) +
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
    (guidance.gap && c.minutes <= 10 ? 7 : 0) +
    (input.preferences &&
    activeWeek < input.preferences.weeklyGoal &&
    c.domain === "dsa" &&
    c.category === "explore"
      ? 3
      : 0) +
    (c.key === "dsa-rehearsal" && settings.minutes >= 30 ? -6 : 0) +
    (c.key.startsWith("question/") && settings.minutes >= 30 && target === "any"
      ? -6
      : 0) +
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
  const didShortQuestion = history.some((s) =>
    s.items.some(
      (i) =>
        i.key.startsWith("question/") && i.state !== "pending" && today(i.at),
    ),
  );
  const sorted = cards
    .filter((c) => {
      if (c.minutes > settings.minutes) return false;
      if (
        c.key.startsWith("question/") &&
        didShortQuestion &&
        settings.context !== "interview" &&
        settings.mode !== "interview" &&
        target === "any" &&
        !pendingKeys.has(c.key)
      )
        return false;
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
        priority(b) - priority(a) ||
        rank(b) - rank(a) ||
        (a.category === "due" && b.category === "due"
          ? (a.due ?? a.at ?? "").localeCompare(b.due ?? b.at ?? "")
          : (b.at ?? "").localeCompare(a.at ?? "")) ||
        a.key.localeCompare(b.key),
    );
  const seen = new Set<string>();
  const labSkills = new Set<string>();
  const unique = sorted.filter((c) => {
    // Prefer the highest ranked practical task for a shared concept.
    if(c.destination.kind==="engineering" && c.knowledge){
      if(labSkills.has(c.knowledge) && !pendingKeys.has(c.key))return false;
      labSkills.add(c.knowledge);
    }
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
    guidance,
    signals: {
      solved: input.problems.filter((p) => p.status === "solved").length,
      flagged: input.problems.filter(
        (p) => p.status === "shaky" || p.status === "revisit",
      ).length,
      reports: input.problems.reduce(
        (n, p) => n + (p.attempts?.filter((a) => a.report).length ?? 0),
        0,
      ),
      verified: input.problems.reduce(
        (n, p) =>
          n +
          (p.attempts
            ?.flatMap((a) => a.evidence ?? [])
            .filter((o) => o.assurance === "provider-verified").length ?? 0),
        0,
      ),
      fixed: input.theory.reduce(
        (n, r) =>
          n +
          (r.mixed?.entries.filter(
            (i) => i.checkedAt && !i.assisted && !i.hintAt,
          ).length ?? 0),
        0,
      ),
      experiments: input.theory.reduce(
        (n, r) => n + Object.keys(r.predictions).length,
        0,
      ),
    },
    cards: align(recommendations,input,settings,now,history,bookmarkKeys),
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
