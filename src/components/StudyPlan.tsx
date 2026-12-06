import { useMemo, useState } from "react";
import type { ActivityRecord, Problem } from "../appTypes";
import { addDays, startOfDay } from "../revision";
import { toDateKey } from "../utils/activityUtils";

const weeklyTargets = [3, 5, 7, 10, 14, 21];
const focusKey = "dsa-study-focus";
const deadlineKey = "dsa-interview-date";

export function studyWeek(activities: ActivityRecord[], now: Date) {
  const today = startOfDay(now);
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const previousMonday = addDays(monday, -7);
  const days = Array.from({ length: 7 }, (_, i) => ({ date: addDays(monday, i), count: 0 }));
  const byDay = new Map(days.map((day) => [toDateKey(day.date), day]));
  const sessions = new Set<string>();
  let previous = 0;
  for (const activity of activities) {
    if (activity.kind === "revisit") continue;
    const date = new Date(activity.occurredAt);
    if (date < previousMonday || date > now || isNaN(date.getTime())) continue;
    const key = toDateKey(date);
    const unique = key + ":" + activity.kind + ":" + activity.problem._id;
    if (sessions.has(unique)) continue;
    sessions.add(unique);
    const day = byDay.get(key);
    if (day) day.count++;
    else if (date < monday) previous++;
  }
  return { days, previous, total: days.reduce((n, d) => n + d.count, 0) };
}

function isGraphOrDp(problem: Problem) {
  return /(?:^|-)(?:graphs?|dynamic-programming)$/.test(problem.topic.slug);
}

export function recommendPractice(problems: Problem[], activities: ActivityRecord[], now: Date, focus: string) {
  const byTopic = new Map<string, Problem[]>();
  for (const problem of problems) {
    const group = byTopic.get(problem.topic.slug) ?? [];
    group.push(problem);
    byTopic.set(problem.topic.slug, group);
  }
  const requested = focus === "graphs-dp"
    ? [...byTopic.values()].filter(([problem]) => isGraphOrDp(problem))
    : focus === "roadmap" ? [] : [...byTopic.values()].filter(([problem]) => problem.topic.slug === focus);
  const pool = requested.flat();
  const focused = pool.some((problem) => problem.status === "unsolved");
  const candidates = (focused ? pool : problems).filter((problem) => problem.status === "unsolved");

  const recentSolves = new Map<string, number>();
  const cutoff = addDays(startOfDay(now), -6);
  const studied = new Set<string>();
  for (const activity of activities) {
    if (activity.kind !== "solved" || studied.has(activity.problem._id)) continue;
    const date = new Date(activity.occurredAt);
    if (!Number.isFinite(+date) || date < cutoff || date > now) continue;
    studied.add(activity.problem._id);
    recentSolves.set(activity.topic._id, (recentSolves.get(activity.topic._id) ?? 0) + 1);
  }

  const next = candidates.sort((a, b) =>
    (focused ? (recentSolves.get(a.topic._id) ?? 0) - (recentSolves.get(b.topic._id) ?? 0) : 0) ||
    a.topic.order - b.topic.order ||
    (a.roadmapSectionOrder ?? 999) - (b.roadmapSectionOrder ?? 999) ||
    (a.roadmapOrder ?? 999) - (b.roadmapOrder ?? 999) ||
    a.title.localeCompare(b.title),
  )[0];
  return { next, focused, remaining: candidates.length };
}

function readPreference(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

function savePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); }
  catch { /* The current session still keeps the setting. */ }
}

export function StudyPlan({
  problems, activities, due, now, streak, onStudy, onRevision,
}: {
  problems: Problem[];
  activities: ActivityRecord[];
  streak: number;
  due: Problem[];
  now: Date;
  onStudy: (p: Problem) => void;
  onRevision: () => void;
}) {
  const [target, setTarget] = useState(() => {
    const stored = Number(readPreference("dsa-weekly-target", "7"));
    return weeklyTargets.includes(stored) ? stored : 7;
  });
  const [focus, setFocus] = useState(() => readPreference(focusKey, "graphs-dp"));
  const [deadline, setDeadline] = useState(() => readPreference(deadlineKey, ""));
  const week = useMemo(() => studyWeek(activities, now), [activities, now]);
  const { next, focused, remaining } = useMemo(() => recommendPractice(problems, activities, now, focus), [problems, activities, now, focus]);
  const topics = useMemo(() => [...new Map(problems.map((problem) => [problem.topic.slug, problem.topic])).values()]
    .sort((a, b) => a.order - b.order), [problems]);
  const focusValue = topics.some((topic) => topic.slug === focus) || focus === "graphs-dp" ? focus : "roadmap";
  const review = due[0];
  const planningDays = deadline ? Math.round((+new Date(deadline + "T00:00:00") - +startOfDay(now)) / 86_400_000) : NaN;
  const activeDays = week.days.filter((day) => day.count).length;
  return (
    <section className="study-plan" aria-label="Study plan">
      <article className="next-session">
        <div className="plan-heading">
          <h2>Today’s study plan</h2>
          {due.length > 0 && <button className="queue-link" onClick={onRevision}>{due.length} due</button>}
        </div>
        {review && <div className="plan-step">
          <div>
            <p className="overline">Due review</p>
            <strong>{review.title}</strong>
            <small>{review.topic.name}{review.confidence === "needs-practice" ? " · Needs practice" : ""}</small>
          </div>
          <button className="study-action" aria-label={"Review " + review.title} onClick={() => onStudy(review)}>Review <span aria-hidden="true">→</span></button>
        </div>}
        {next ? <div className="plan-step">
          <div>
            <p className="overline">New practice</p>
            <strong>{next.title}</strong>
            <small>{next.topic.name} · {next.difficulty}{next.pattern ? " · " + next.pattern : ""}</small>
          </div>
          <button className="study-action" aria-label={"Practice " + next.title} onClick={() => onStudy(next)}>Practice <span aria-hidden="true">→</span></button>
        </div> : <p className="plan-empty">No unsolved exercises in this curriculum.</p>}
        {!review && <p className="plan-empty">No reviews due today. <button className="queue-link" onClick={onRevision}>See upcoming reviews</button></p>}
      </article>
      <article className="week-plan">
        <div className="week-heading">
          <h2>Weekly practice</h2>
          <label>Goal{" "}
            <select aria-label="Weekly practice goal" value={target} onChange={(event) => {
              setTarget(+event.target.value);
              savePreference("dsa-weekly-target", event.target.value);
            }}>
              {weeklyTargets.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <div className="week-total"><strong>{week.total}</strong><span> / {target} solves &amp; reviews</span></div>
        <div className="week-strip">
          {week.days.map((day) => (
            <div key={toDateKey(day.date)} data-active={day.count > 0} data-today={toDateKey(day.date) === toDateKey(now)}>
              <i title={`${day.count} sessions`} />
              <span>{day.date.toLocaleDateString("en", { weekday: "short" })}</span>
              <span className="sr-only"> · {day.count} sessions</span>
            </div>
          ))}
        </div>
        <small>{week.previous} last week · {activeDays} active {activeDays === 1 ? "day" : "days"} · {streak} day streak</small>
        <details className="plan-settings">
          <summary>Study plan settings</summary>
          <label>Practice focus
            <select aria-label="Practice focus" value={focusValue} onChange={(event) => {
              setFocus(event.target.value);
              savePreference(focusKey, event.target.value);
            }}>
              <option value="roadmap">Curriculum order</option>
              <option value="graphs-dp">Graphs and dynamic programming</option>
              {topics.map((topic) => <option value={topic.slug} key={topic.slug}>{topic.name}</option>)}
            </select>
          </label>
          <label>Interview date
            <input type="date" value={deadline} onChange={(event) => {
              setDeadline(event.target.value);
              savePreference(deadlineKey, event.target.value);
            }} />
          </label>
          <p>{remaining} unsolved {focused ? "in this focus" : "in this curriculum"}. {focused
            ? "New practice favors the focus topic with fewer recent solves."
            : "New practice follows curriculum order."} {Number.isFinite(planningDays) &&
            (planningDays > 0 ? `${planningDays} calendar days until your interview.` : planningDays === 0 ? "Interview today." : "Interview date has passed.")}</p>
        </details>
      </article>
    </section>
  );
}
