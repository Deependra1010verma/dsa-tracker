import {localKey,legacyPreference} from "../utils/drafts";
import { useMemo, useState } from "react";
import type { ActivityRecord, Problem } from "../appTypes";
import { addDays, startOfDay } from "../revision";
import { toDateKey } from "../utils/activityUtils";
import { normalizeStudyPattern, recommendPractice, selectStudySteps, type Recommendation } from "../utils/studyRecommendations";

import { weeklyTargets, studyPreferenceKeys, type StudyPreferences } from "../api/studyPreferences";
import { studyPreferenceLabels, type useStudyPreferences } from "../hooks/useStudyPreferences";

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

function readPreference(key: string, fallback: string) {
  try { return localStorage.getItem(localKey(key)) ?? legacyPreference(key) ?? fallback; }
  catch { return fallback; }
}

function savePreference(key: string, value: string) {
  try { localStorage.setItem(localKey(key), value); return true; }
  catch { return false; }
}

export function StudyPlan({
  problems, activities, due, now, timeZone, streak, preferences, onStudy, onRevision,
}: {
  problems: Problem[];
  activities: ActivityRecord[];
  streak: number;
  due: Recommendation[];
  preferences: ReturnType<typeof useStudyPreferences>;
  timeZone: string;
  now: Date;
  onStudy: (p: Problem) => void;
  onRevision: () => void;
}) {
  const [preferenceError,setPreferenceError]=useState("");
  function persist(key:string,value:string){setPreferenceError(savePreference(key,value)?"":"Browser storage unavailable. This setting applies for this visit.");}
  const { weeklyGoal: target, focus, sessionSize, interviewDate: deadline } = preferences.values;
  const [pattern, setPattern] = useState(() => readPreference("dsa-study-pattern", ""));
  const settingsDisabled = !preferences.ready || preferences.saving || Boolean(preferences.draft);
  const week = useMemo(() => studyWeek(activities, now), [activities, now]);
  const { next, focused, remaining, blocked, patternMatched } = useMemo(
    () => recommendPractice(problems, activities, { now, timeZone }, focus, pattern),
    [problems, activities, now, timeZone, focus, pattern],
  );
  const topics = useMemo(() => [...new Map(problems.map((problem) => [problem.topic.slug, problem.topic])).values()]
    .sort((a, b) => a.order - b.order), [problems]);
  const focusValue = topics.some((topic) => topic.slug === focus) || focus === "graphs-dp" ? focus : "roadmap";
  const patterns = useMemo(() => {
    const labels = problems.map((problem) => problem.pattern?.trim() ?? "").filter(Boolean).sort();
    return [...new Map(labels.map((label) => [normalizeStudyPattern(label), label]))];
  }, [problems]);
  const review = due[0];
  const steps = selectStudySteps(review, next, sessionSize === "short");
  const planningDays = deadline ? Math.round((+new Date(deadline + "T00:00:00") - +startOfDay(now)) / 86_400_000) : NaN;
  const activeDays = week.days.filter((day) => day.count).length;
  return (
    <section className="study-plan" aria-label="Study plan">
      <article className="next-session">
        <div className="plan-heading">
          <h2>Today’s study plan</h2>
          {due.length > 0 && <button className="queue-link" onClick={onRevision}>{due.length} due</button>}
        </div>
        {steps.map(({ problem, reason, kind }) => {
          const reviewing = kind === "review";
          const label = reviewing ? "Review" : "Practice";
          return (
            <div key={kind} className="plan-step">
              <div>
                <p className="overline">{reviewing ? "Due review" : "New practice"}</p>
                <strong>{problem.title}</strong>
                <small>{problem.topic.name} · {reason}</small>
              </div>
              <button className="study-action" aria-label={label + " " + problem.title} onClick={() => onStudy(problem)}>
                {label} <span aria-hidden="true">→</span>
              </button>
            </div>
          );
        })}
        {next && sessionSize === "short" && review && <p className="plan-empty">Short session · start with the due review.</p>}
        {!next && <p className="plan-empty">{blocked ? "Remaining exercises need prerequisite work." : "No new practice ready in this curriculum."}</p>}
        {!review && <p className="plan-empty">No reviews due today. <button className="queue-link" onClick={onRevision}>See upcoming reviews</button></p>}
      </article>
      <article className="week-plan">
        <div className="week-heading">
          <h2>Weekly practice</h2>
          <label>Goal{" "}
            <select aria-label="Weekly practice goal" value={target} disabled={settingsDisabled}
              onChange={(event) => preferences.edit({ weeklyGoal: Number(event.target.value) })}>
              {weeklyTargets.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
        {preferenceError&&<p role="alert">{preferenceError}</p>}
        <StudyPreferenceStatus preferences={preferences} />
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
            <select aria-label="Practice focus" value={focusValue} disabled={settingsDisabled}
              onChange={(event) => preferences.edit({ focus: event.target.value })}>
              <option value="roadmap">Curriculum order</option>
              <option value="graphs-dp">Graphs and dynamic programming</option>
              {topics.map((topic) => <option value={topic.slug} key={topic.slug}>{topic.name}</option>)}
            </select>
          </label>
          <label>Practice pattern
            <select aria-label="Practice pattern" value={patterns.some(([key]) => key === pattern) ? pattern : ""}
              onChange={(event) => {
                setPattern(event.target.value);
                persist("dsa-study-pattern", event.target.value);
              }}>
              <option value="">Any pattern</option>
              {patterns.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select>
          </label>
          <label>Session size<select aria-label="Session size" value={sessionSize} disabled={settingsDisabled} onChange={(event) => preferences.edit({ sessionSize: event.target.value as StudyPreferences["sessionSize"] })}><option value="balanced">Review and new practice</option><option value="short">One priority for a short session</option></select></label>
          <label>Interview date
            <input type="date" value={deadline} disabled={settingsDisabled}
              onChange={(event) => preferences.edit({ interviewDate: event.target.value })} />
          </label>
          <p>{remaining} ready {patternMatched ? "for this pattern" : focused ? "in this focus" : "in this curriculum"}. {pattern && !patternMatched && "No eligible exercise in the selected pattern. Showing other practice. "} {Number.isFinite(planningDays) &&
            (planningDays > 0 ? `${planningDays} calendar days until your interview.` : planningDays === 0 ? "Interview today." : "Interview date has passed.")}</p>
        </details>
      </article>
    </section>
  );
}

function StudyPreferenceStatus({ preferences }: {
  preferences: ReturnType<typeof useStudyPreferences>;
}) {
  const { draft, legacyConflict, conflict, values } = preferences;
  const changes = draft?.changes ?? legacyConflict;
  if (!changes && !preferences.saving && !preferences.notice && !preferences.error && !preferences.readError) return null;
  return (
    <div className="study-preference-status">
      {preferences.saving && <p role="status">Saving study settings…</p>}
      {preferences.notice && <p role="status">{preferences.notice}</p>}
      {preferences.error && <p role="alert">{preferences.error}</p>}
      {preferences.readError && <p role="alert">{preferences.readError} <button type="button" onClick={() => void preferences.refresh()}>Reload study settings</button></p>}
      {changes && !preferences.saving && (
        <div>
          {legacyConflict && <p>{preferences.hasSyncedSettings
            ? "This device has earlier settings. The workspace is using the synced settings."
            : "This device has earlier settings. Choose whether to import them into this workspace."}</p>}
          {conflict && <p>Review your pending edits against the latest study settings.</p>}
          <ul aria-label="Study settings to review">
            {studyPreferenceKeys.filter((key) => Object.hasOwn(changes, key)).map((key) => (
              <li key={key}>{studyPreferenceLabels[key]} · {changes[key] || "None"} (workspace · {values[key] || "None"})</li>
            ))}
          </ul>
          <div className="study-preference-actions">
            {legacyConflict ? (
              <>
                <button className="secondary-btn" type="button" onClick={preferences.adoptLegacy}>Use this device’s settings</button>
                <button className="secondary-btn" type="button" onClick={preferences.dismissLegacy}>{preferences.hasSyncedSettings ? "Keep synced settings" : "Keep defaults"}</button>
              </>
            ) : (
              <>
                {conflict
                  ? <button className="secondary-btn" type="button" onClick={preferences.applyToLatest}>Apply my edits to latest settings</button>
                  : <button className="secondary-btn" type="button" onClick={preferences.retry}>Retry study settings save</button>}
                <button className="secondary-btn" type="button" onClick={preferences.discard}>Discard pending study settings</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
