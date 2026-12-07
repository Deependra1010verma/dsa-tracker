import type { ActivityRecord, Problem, RevisionState } from "../appTypes";
import { summarizeStudyEvidence, type StudyEvidence } from "../api/studyEvidence";
import type { MistakeCategory } from "../api/attempt";
import type { PilotPractice } from "../api/practiceEvidence";
import { safeWebUrl } from "../api/webUrl";

export type Recommendation = { problem: Problem; reason: string };
type StudyClock = { now: Date; timeZone: string };
type DueReview = { problem: Problem; state: RevisionState };
type Signals = { score: number; weak: boolean; strong: boolean; reason?: string };

const DAY_MS = 86_400_000;
const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export const normalizeStudyPattern = (value?: string) => value?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";

function calendarDay(timeZone: string) {
  const calendar = new Intl.DateTimeFormat("en-US", { timeZone, calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" });
  return (value: string | Date) => {
    const date = new Date(value);
    if (!Number.isFinite(+date)) return NaN;
    const parts = calendar.formatToParts(date);
    const get = (part: string) => Number(parts.find(({ type }) => type === part)?.value);
    return Date.UTC(get("year"), get("month") - 1, get("day")) / DAY_MS;
  };
}

function evidenceFor(problem: Problem, now: Date): StudyEvidence {
  return problem.studyEvidence ?? summarizeStudyEvidence(problem, now) ?? {};
}

function recallSignals(problem: Problem, evidence: StudyEvidence, clock: StudyClock, day: ReturnType<typeof calendarDay>): Signals {
  const [latest, previous] = evidence.recalls ?? [];
  const attempt = evidence.attempt;
  const attemptTime = attempt ? Date.parse(attempt.finishedAt) : NaN;
  const recentAttempt = attempt && attemptTime <= +clock.now && day(clock.now) - day(attempt.finishedAt) < 30;
  const failedAttempt = attempt?.outcome === "Unsuccessful";
  const hintAttempt = attempt?.outcome === "Solved with hints";
  const newerWeakAttempt = recentAttempt && (failedAttempt || hintAttempt) &&
    (!latest || attemptTime > Date.parse(latest.reviewedAt));
  const strong = !newerWeakAttempt && latest?.outcome === "independent" && previous?.outcome === "independent" &&
    day(latest.reviewedAt) !== day(previous.reviewedAt);

  if (latest?.outcome === "could-not-recall") return { score: 24, weak: true, strong: false, reason: "Could not recall on the last graded review" };
  if (latest?.outcome === "with-hint") return { score: 12, weak: true, strong: false, reason: "Needed a hint on the last graded review" };
  if (newerWeakAttempt) return failedAttempt
    ? { score: 10, weak: true, strong: false, reason: "Recent attempt was unsuccessful" }
    : { score: 6, weak: true, strong: false, reason: "Used hints in a recent attempt" };
  if (strong) return { score: -10, weak: false, strong: true, reason: "Recalled independently on two separate days" };
  if (latest?.outcome === "independent") return { score: 0, weak: false, strong: false, reason: "Recalled independently on the last graded review" };
  if (problem.confidence === "needs-practice") return { score: 8, weak: true, strong: false, reason: "Marked as needing practice" };
  if (problem.confidence === "with-hints") return { score: 4, weak: true, strong: false, reason: "Reported needing hints" };
  return { score: 0, weak: false, strong: false };
}

function compareRoadmap(a: Problem, b: Problem) {
  return a.topic.order - b.topic.order ||
    (a.roadmapSectionOrder ?? 999) - (b.roadmapSectionOrder ?? 999) ||
    (a.roadmapOrder ?? 999) - (b.roadmapOrder ?? 999) ||
    compareText(a.title, b.title) || compareText(a._id, b._id);
}

export function rankDueReviews(items: readonly DueReview[], clock: StudyClock) {
  const day = calendarDay(clock.timeZone);
  const today = day(clock.now);
  return items.flatMap(({ problem, state }) => {
    if (!state.isScheduled || state.isComplete || !state.dueDate) return [];
    const daysOverdue = today - day(state.dueDate);
    const reviewedToday = problem.revisionCount > 0 && problem.lastRevisionAt && day(problem.lastRevisionAt) === today;
    if (!Number.isFinite(daysOverdue) || daysOverdue < 0 || reviewedToday) return [];
    const signal = recallSignals(problem, evidenceFor(problem, clock.now), clock, day);
    const due = daysOverdue === 0 ? "Due today" : `Overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`;
    return [{
      problem, state, daysOverdue,
      score: Math.min(daysOverdue, 14) * 3 + signal.score,
      reason: signal.reason ? `${due} · ${signal.reason}` : due,
    }];
  }).sort((a, b) => b.score - a.score || b.daysOverdue - a.daysOverdue || compareRoadmap(a.problem, b.problem));
}

function inFocus(problem: Problem, focus: string) {
  return focus === "graphs-dp" ? /(?:^|-)(?:graphs?|dynamic-programming)$/.test(problem.topic.slug) : problem.topic.slug === focus;
}

function practiceLink(url?: string) {
  const safe = safeWebUrl(url);
  if (!safe) return "";
  const normalized = new URL(safe);
  normalized.hash = "";
  return normalized.href.replace(/\/$/, "");
}

function recentSolvesByTopic(activities: readonly ActivityRecord[], clock: StudyClock, day: ReturnType<typeof calendarDay>) {
  const latest = new Map<string, { time: number; topic: string }>();
  const today = day(clock.now);
  for (const entry of activities) {
    const time = Date.parse(entry.occurredAt);
    if (entry.kind !== "solved" || !Number.isFinite(time) || time > +clock.now || day(entry.occurredAt) < today - 6) continue;
    const topic = entry.topic._id;
    const previous = latest.get(entry.problem._id);
    if (!previous || time > previous.time || (time === previous.time && compareText(topic, previous.topic) < 0)) {
      latest.set(entry.problem._id, { time, topic });
    }
  }
  const counts = new Map<string, number>();
  for (const { topic } of latest.values()) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  return counts;
}

export function recommendPractice(
  problems: readonly Problem[],
  activities: readonly ActivityRecord[],
  clock: StudyClock,
  focus: string,
  selectedPattern = "",
) {
  const day = calendarDay(clock.timeZone);
  const today = day(clock.now);
  const byLink = new Map<string, Problem[]>();
  const byTitle = new Map<string, Problem[]>();
  const weakPatterns = new Set<string>();
  const candidates = problems.map((problem) => {
    const link = practiceLink(problem.platformUrl);
    if (link) byLink.set(link, [...(byLink.get(link) ?? []), problem]);
    const title = normalizeStudyPattern(problem.title);
    byTitle.set(title, [...(byTitle.get(title) ?? []), problem]);

    const evidence = evidenceFor(problem, clock.now);
    const signal = recallSignals(problem, evidence, clock, day);
    const pattern = normalizeStudyPattern(problem.pattern);
    const latestGrade = evidence.recalls?.[0];
    const attempt = evidence.attempt;
    const recentRecallGap = latestGrade && latestGrade.outcome !== "independent" &&
      Date.parse(latestGrade.reviewedAt) <= +clock.now && today - day(latestGrade.reviewedAt) < 30;
    const recentAttemptGap = attempt && (attempt.outcome === "Unsuccessful" || attempt.outcome === "Solved with hints") &&
      Date.parse(attempt.finishedAt) <= +clock.now &&
      (!latestGrade || Date.parse(attempt.finishedAt) > Date.parse(latestGrade.reviewedAt)) && today - day(attempt.finishedAt) < 30;
    if (pattern && (recentRecallGap || recentAttemptGap)) weakPatterns.add(pattern);
    return { problem, evidence, signal, pattern };
  });
  let blocked = 0;
  const eligible = candidates.filter(({ problem, evidence, signal }) => {
    if (problem.status !== "unsolved" || signal.strong) return false;
    const meetsPrerequisites = evidence.prerequisites?.every((required) => {
      const matches = required.platformUrl
        ? byLink.get(practiceLink(required.platformUrl))
        : byTitle.get(normalizeStudyPattern(required.title));
      const sameTopic = matches?.filter((entry) => entry.topic._id === problem.topic._id);
      const [match] = sameTopic?.length === 1 ? sameTopic : matches?.length === 1 ? matches : [];
      return match && match._id !== problem._id && (match.status === "solved" || match.status === "revisit");
    }) ?? true;
    if (!meetsPrerequisites) blocked++;
    return meetsPrerequisites;
  });
  const matchingPattern = selectedPattern ? eligible.filter(({ pattern }) => pattern === selectedPattern) : [];
  const patternPool = matchingPattern.length ? matchingPattern : eligible;
  const matchingFocus = focus === "roadmap" ? [] : patternPool.filter(({ problem }) => inFocus(problem, focus));
  const pool = matchingFocus.length ? matchingFocus : patternPool;
  const recentSolves = recentSolvesByTopic(activities, clock, day);

  const ranking = pool.map(({ problem, signal, pattern }) => {
    const patternGap = weakPatterns.has(pattern);
    const score = (signal.weak ? signal.score : 0) + (patternGap ? 10 : 0);
    const reason = signal.weak && signal.reason ? signal.reason :
      patternGap ? `Practise ${problem.pattern?.trim()} after recent recall or attempt difficulty` :
      matchingPattern.length ? "Matches your selected practice pattern" :
      matchingFocus.length ? "In your focus · balances recent practice" : "Next eligible exercise in curriculum order";
    return { problem, score, reason };
  }).sort((a,b) => b.score - a.score ||
    (matchingFocus.length ? (recentSolves.get(a.problem.topic._id) ?? 0) - (recentSolves.get(b.problem.topic._id) ?? 0) : 0) ||
    compareRoadmap(a.problem, b.problem));

  return { next: ranking[0] as Recommendation | undefined, remaining: pool.length, blocked,
    focused: matchingFocus.length > 0, patternMatched: matchingPattern.length > 0 };
}

export function selectStudySteps(review?: Recommendation, practice?: Recommendation, short = false) {
  return [
    ...(review ? [{ ...review, kind: "review" as const }] : []),
    ...(practice && (!short || !review) ? [{ ...practice, kind: "practice" as const }] : []),
  ];
}

// A follow-up is a separate practice action. It never modifies due-review ranking or schedules.
export function mistakeFollowUps(occurrences: readonly PilotPractice[]) {
  const groups = new Map<MistakeCategory, {
    attempts: number;
    occurrences: PilotPractice[];
    latestAt: string;
    target: PilotPractice;
  }>();
  for (const occurrence of occurrences) {
    for (const { category, attempts, lastAt } of occurrence.mistakes) {
      const group = groups.get(category);
      if (!group) {
        groups.set(category, { attempts, occurrences: [occurrence], latestAt: lastAt, target: occurrence });
        continue;
      }
      group.attempts += attempts;
      group.occurrences.push(occurrence);
      if (lastAt > group.latestAt || (lastAt === group.latestAt && compareText(occurrence.id, group.target.id) < 0)) {
        group.latestAt = lastAt;
        group.target = occurrence;
      }
    }
  }
  return [...groups.entries()].map(([category, group]) => ({ category, ...group, occurrences: group.occurrences.sort((a, b) =>
    compareText(a.title, b.title) || compareText(a.id, b.id)) }))
    .sort((a, b) => b.attempts - a.attempts || compareText(b.latestAt, a.latestAt) || compareText(a.category, b.category));
}
