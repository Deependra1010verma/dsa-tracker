import SharedPlan from "./AdaptivePlan";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "../utils/storageUtils";
import { draftSlot, localKey, readLocal, writeLocal } from "../utils/drafts";
import {
  contexts,
  goals,
  modes,
  subjects,
  defaults,
  fillPlan,
  type Card,
  type Change,
  type Settings,
  type TutorView,
} from "../api/tutor/contract";
import { readConceptVisits } from "../theory/conceptVisits";
import { StoryDiagram } from "../theory/film/StoryDiagram";
import { Adjustment, PlanningNotes, type Preferences } from "./TutorPlanning";
import "./study-tutor.css";

const choices = (labels: Record<string, string>) =>
  Object.entries(labels).map(([v, label]) => (
    <option value={v} key={v}>
      {label}
    </option>
  ));
const durations = [5, 10, 15, 20, 30, 45, 60, 90, 120];
export default function StudyTutor({
  preferences,
  onOpen,
  onSessionState,
  refreshVersion,
}: {
  preferences: Preferences;
  refreshVersion: number;
  onSessionState: (active: boolean) => void;
  onOpen: (card: Card) => void;
}) {
  const [view, setView] = useState<TutorView>();
  const [settings, setSettings] = useState<Settings>();
  const [custom, setCustom] = useState(false);
  const [customText, setCustomText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), 3000);
    return () => window.clearTimeout(timer);
  }, [loading, refresh]);

  const [hidden, setHidden] = useState<string[]>([]);
  const [intent, setIntent] = useState("next");
  const [replacement, setReplacement] = useState("");
  const [confirm, setConfirm] = useState("");
  const slot = draftSlot("tutor-write");
  const [pending, setPending] = useState(() => readLocal<Change>(slot));
  const [conflict, setConflict] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const serial = useRef(0);
  const inflight = useRef(false);
  useEffect(() => {
    if (inflight.current) return;
    const number = ++serial.current,
      controller = new AbortController();
    setLoading(true);
    setError("");
    const query = new URLSearchParams(
      settings ? { ...settings, minutes: String(settings.minutes) } : {},
    );
    const params = new URLSearchParams(location.hash.split("?")[1]);
    const recent = params.get("skill") || readConceptVisits()?.recent;
    const round = params.get("round");
    if (!settings && round && /^[a-f0-9-]{36}$/.test(round)) query.set("round", round);
    if (recent && /^[a-z]+:[a-z0-9-]{1,100}$/.test(recent))
      query.set("bookmark", recent);
    void api<TutorView>("/api/tutor" + (query.size ? "?" + query : ""), {
      signal: controller.signal,
    })
      .then((data) => {
        if (number === serial.current) {
          setView(data);
          onSessionState(!!data.session);
          writeLocal(localKey("session-return"), !!data.session);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && number === serial.current) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [
    settings,
    refresh,
    refreshVersion,
    onSessionState,
    preferences.values.interviewDate,
  ]);
  useEffect(() => {
    const update = () => {
      if (!inflight.current) setRefresh((i) => i + 1);
    };
    window.addEventListener("focus", update);
    const visible = () => {
      if (document.visibilityState === "visible") update();
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", update);
    return () => {
      window.removeEventListener("focus", update);
      window.removeEventListener("online", update);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  const config =
    view?.session?.settings ?? settings ?? view?.settings ?? defaults;
  const session = view?.session;
  const invalidMinutes =
    custom &&
    (!Number.isInteger(Number(customText)) ||
      Number(customText) < 5 ||
      Number(customText) > 240);
  const locked = busy || loading || !!pending || !!error || invalidMinutes;
  const update = (part: Partial<Settings>) => {
    setLoading(true);
    setSettings({ ...config, ...part });
    setHidden([]);
    setReplacement("");
  };
  const cards = view?.cards ?? [];
  const find = (key: string) => cards.find((c) => c.key === key);
  const qualify = (c: Card) => {
    if (intent === "next") return true;
    if (intent === "review") return c.mode === "recall";
    if (intent === "practice" && c.source === "Daily plan" && !c.at) return false;
    return intent === c.category;
  };
  const eligible = cards.filter(
    (c) => !hidden.includes(c.target) && qualify(c),
  );
  // A debrief link targets the exact pending round within the eligible server cards.
  const round = new URLSearchParams(location.hash.split("?")[1]).get("round");
  if (round && !session && !settings) {
    const index = eligible.findIndex(card => card.key === "defense/" + round);
    if (index > 0) eligible.unshift(...eligible.splice(index, 1));
  }
  const plan = fillPlan(eligible, config.minutes, config.context === "mixed");
  const first = session?.items.find((i) => i.state === "pending");
  const observedFirst =
    session && first && view?.matches[session._id]?.[first.key];
  const leading = session ? first && find(first.key) : plan[0];
  const deadline = view?.guidance.deadline;
  const upcoming = session
    ? session.items.filter((i) => i.state === "pending")
    : plan;
  const estimate = upcoming.reduce((n, i) => n + i.minutes, 0);
  const left = session
    ? session.settings.minutes -
      session.items.reduce((n, i) => n + i.minutes, 0)
    : 0;
  async function save(cmd: Change) {
    if (inflight.current) return;
    // A recovered operation may supersede the first read after refresh.
    // Its stale response can no longer clear the loading indicator.
    ++serial.current;
    setLoading(false);
    inflight.current = true;
    setBusy(true);
    setPending(cmd);
    setError("");
    setStorageError(!writeLocal(slot, cmd));
    try {
      await api("/api/tutor", { method: "POST", body: JSON.stringify(cmd) });
      writeLocal(slot);
      setPending(undefined);
      setConflict(false);
      setReplacement("");
      setConfirm("");
      setSettings(undefined);
      setIntent("next");
      setHidden([]);
      setLoading(true);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Session save unavailable.");
      if (e instanceof ApiError && [400, 409].includes(e.status))
        setConflict(true);
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }
  function change(
    action: Change["action"],
    key?: string,
    replacementKey?: string,
  ) {
    if (locked) return;
    void save({
      session: session?._id ?? crypto.randomUUID(),
      operation: crypto.randomUUID(),
      expected: session?.revision ?? 0,
      action,
      ...(key ? { key } : {}),
      ...(replacementKey ? { replacement: replacementKey } : {}),
      ...(action === "start"
        ? { settings: config, keys: plan.map((c) => c.key) }
        : {}),
    });
  }
  async function postpone(c: Card) {
    if (
      inflight.current ||
      !c.due ||
      (!c.theorySchedule && c.destination.kind !== "problem")
    )
      return;
    inflight.current = true;
    setBusy(true);
    try {
      if (c.theorySchedule)
        await api(
          "/api/theory/" + encodeURIComponent(c.theorySchedule.episode),
          {
            method: "PUT",
            body: JSON.stringify({
              expected: c.theorySchedule.expected,
              operation: crypto.randomUUID(),
              change: {
                visual: {
                  edition: "journey.visual-recall@1",
                  task: "delayed",
                  action: "postpone",
                },
              },
            }),
          },
        );
      else if (c.destination.kind === "problem")
        await api(
          "/api/problems/" + encodeURIComponent(c.destination.id) + "/snooze",
          {
            method: "POST",
            body: JSON.stringify({ days: 1, expectedNextRevisionAt: c.due }),
          },
        );
      setRefresh((x) => x + 1);
      setConfirm("");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Check the saved date before retrying.",
      );
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }
  function launch(c: Card) {
    if (!locked) onOpen(c);
  }
  return (
    <section className="tutor" aria-label="Personalized study tutor">
      <nav aria-label="Study navigation">
        <a href="#home">Home</a> · <a href="#knowledge">Knowledge map</a> ·{" "}
        <a href="#career/planner">Study planner</a>
        {config.subject === "dsa" && (
          <>
            {" "}
            · <a href="#dsa/mixed">Mixed practice</a> ·{" "}
            <a href="#dsa">Pattern map</a>
          </>
        )}
      </nav>
      {view && !session && <SharedPlan mode="tutor" open={onOpen} version={refreshVersion}/>}
      {view && !session && (
        <fieldset className="tutor-controls" disabled={busy || !!pending}>
          <legend>Plan a custom session</legend>
          <label>
            Available time
            <select
              value={
                custom || !durations.includes(config.minutes)
                  ? "custom"
                  : config.minutes
              }
              onChange={(e) => {
                const v = e.target.value;
                setCustom(v === "custom");
                setCustomText(String(config.minutes));
                if (v !== "custom") update({ minutes: Number(v) });
              }}
            >
              {durations.map((n) => (
                <option key={n} value={n}>
                  {n} minutes
                </option>
              ))}
              <option value="custom">Custom duration</option>
            </select>
          </label>
          {(custom || !durations.includes(config.minutes)) && (
            <label>
              Minutes (5–240)
              <input
                type="number"
                min={5}
                max={240}
                value={custom ? customText : config.minutes}
                onChange={(e) => {
                  setCustom(true);
                  setCustomText(e.target.value);
                  const n = Number(e.target.value);
                  if (Number.isInteger(n) && n >= 5 && n <= 240)
                    update({ minutes: n });
                }}
              />
            </label>
          )}
          <label>
            Session context
            <select
              value={config.context}
              onChange={(e) =>
                update({ context: e.target.value as Settings["context"] })
              }
            >
              {choices(contexts)}
            </select>
          </label>
          <details>
            <summary>Goals and priorities</summary>
            <div className="tutor-selects">
              <label>
                Learning goal
                <select
                  value={config.goal}
                  onChange={(e) =>
                    update({ goal: e.target.value as Settings["goal"] })
                  }
                >
                  {choices(goals)}
                </select>
              </label>
              <label>
                Subject priority
                <select
                  value={config.subject}
                  onChange={(e) =>
                    update({ subject: e.target.value as Settings["subject"] })
                  }
                >
                  {choices(subjects)}
                </select>
              </label>
              <label>
                Preferred mode
                <select
                  value={config.mode}
                  onChange={(e) =>
                    update({ mode: e.target.value as Settings["mode"] })
                  }
                >
                  {choices(modes)}
                </select>
              </label>
              <small>
                Starting a session saves these choices for your next visit.
              </small>
            </div>
          </details>
        </fieldset>
      )}
      {view && deadline && (
        <div className="tutor-deadline">
          <strong>
            Interview{" "}
            {deadline.days === 0
              ? "today"
              : deadline.days === 1
                ? "tomorrow"
                : "in " + deadline.days + " days"}
          </strong>{" "}
          · {deadline.date} · {deadline.source}
          {deadline.days <= 14 && (
            <p>
              {config.minutes < 30
                ? "The full 30-minute rehearsal won’t fit. Practice one decision now and reserve a longer block later."
                : "Start with one priority. Leave time to review your reasoning."}{" "}
              <a href="#career/planner">Check available windows</a>
            </p>
          )}
        </div>
      )}
      {view?.guidance.gap && !session && (
        <p className="tutor-catchup">
          Welcome back after {view.guidance.gap} days since recorded study. Try
          one short recall first. Keep the rest for later.
        </p>
      )}
      {invalidMinutes && (
        <p role="alert">Choose a whole number of minutes between 5 and 240.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {storageError && (
        <p role="alert">
          Browser draft storage is unavailable. Keep this tab open.
        </p>
      )}
      {pending ? (
        <div className="java-recap">
          <p>
            Unconfirmed session change · {pending.action}. Your intended change
            is available here.
          </p>
          {!conflict && (
            <button disabled={busy} onClick={() => void save(pending)}>
              Retry same change
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => {
              writeLocal(slot);
              setPending(undefined);
              setConflict(false);
              setSettings(undefined);
              setRefresh((x) => x + 1);
            }}
          >
            Discard pending request and load saved session
          </button>
        </div>
      ) : (
        error && (
          <button onClick={() => setRefresh((x) => x + 1)}>Reload tutor</button>
        )
      )}
      {loading && (
        <p role="status">
          Loading learning evidence…
          {slow && (
            <button disabled={busy} onClick={() => setRefresh((x) => x + 1)}>
              Retry loading
            </button>
          )}
        </p>
      )}
      {view && (
        <>
          {!session && (
            <label className="tutor-intent">
              Find an activity
              <select
                value={intent}
                onChange={(e) => {
                  setIntent(e.target.value);
                  setHidden([]);
                }}
              >
                <option value="next">Choose for this custom session</option>
                <option value="review">Help me revise</option>
                <option value="practice">Show recorded difficulties</option>
                <option value="continue">Continue previous learning</option>
                <option value="prerequisite">Revisit a prerequisite</option>
              </select>
            </label>
          )}
          {session?.phase === "paused" ? (
            <article className="tutor-next">
              <h2>Session paused</h2>
              <p>Your remaining activities are saved.</p>
              <button
                className="primary-btn"
                disabled={locked}
                onClick={() => change("resume")}
              >
                Resume session
              </button>
            </article>
          ) : observedFirst && first ? (
            <article className="tutor-next">
              <div className="tutor-meta">Recorded outcome</div>
              <h2>{first.title}</h2>
              <p>
                {observedFirst.label}. Confirm completion to move to the next
                activity in your session.
              </p>
              <button
                className="primary-btn"
                disabled={locked}
                onClick={() => change("done", first.key)}
              >
                Confirm and continue
              </button>
            </article>
          ) : leading ? (
            <article className="tutor-next">
              <div className="tutor-meta">
                {subjects[leading.domain]} · {modes[leading.mode]} · Est.{" "}
                {leading.minutes} min
              </div>
              <h2>{leading.title}</h2>
              <p>{leading.reason}</p>
              {leading.knowledge && (
                <a
                  href={"#knowledge/" + leading.knowledge}
                  style={{ color: "var(--accent)" }}
                >
                  Inspect evidence and connections
                </a>
              )}
              {upcoming.length > 1 && (
                <p className="tutor-follow">
                  Next · {upcoming[1].title} · {upcoming[1].minutes} min
                </p>
              )}
              {leading.preview && (
                <details className="tutor-preview">
                  <summary>Preview the visual lesson</summary>
                  <StoryDiagram
                    diagram={{
                      ...leading.preview,
                      links: leading.preview.links?.map(([from, to]) => [
                        from,
                        to,
                      ]),
                    }}
                  />
                </details>
              )}
              <details>
                <summary>Why this activity?</summary>
                <dl>
                  <dt>Objective</dt>
                  <dd>{leading.objective}</dd>
                  <dt>Evidence source</dt>
                  <dd>{leading.source}</dd>
                  <dt>What practice can record</dt>
                  <dd>{leading.produces}</dd>
                </dl>
                <p>{view.explanation}</p>
              </details>
              <div className="tutor-actions">
                {session ? (
                  <button
                    className="primary-btn"
                    disabled={locked}
                    onClick={() => launch(leading)}
                  >
                    Open activity
                  </button>
                ) : (
                  <>
                    <button
                      className="primary-btn"
                      disabled={
                        locked ||
                        (custom && Number(customText) !== config.minutes)
                      }
                      onClick={() => change("start")}
                    >
                      Start study session
                    </button>
                    <button disabled={locked} onClick={() => launch(leading)}>
                      Open activity only
                    </button>
                    <button
                      onClick={() => setHidden((h) => [...h, leading.target])}
                    >
                      Show an alternative
                    </button>
                  </>
                )}
                {leading.due &&
                  (leading.destination.kind === "problem" ||
                    leading.theorySchedule) && (
                    <button
                      disabled={locked}
                      onClick={() => setConfirm(leading.key)}
                    >
                      Reschedule review
                    </button>
                  )}
              </div>
              {confirm === leading.key && (
                <p>
                  Move the saved review date forward by one day from today or
                  its current date, whichever is later?{" "}
                  <button
                    disabled={locked}
                    onClick={() => void postpone(leading)}
                  >
                    Confirm postponement
                  </button>{" "}
                  <button onClick={() => setConfirm("")}>Cancel</button>
                </p>
              )}
            </article>
          ) : (
            <div className="java-recap">
              <h2>
                {session
                  ? first
                    ? "This recommendation has changed"
                    : "Plan reviewed"
                  : "No matching suggestion"}
              </h2>
              <p>
                {session
                  ? "Use your plan below to confirm, replace or skip any remaining activity."
                  : "There is insufficient eligible evidence for this request and time budget."}
              </p>
              {!session && (
                <button
                  onClick={() => {
                    setIntent("next");
                    setHidden([]);
                  }}
                >
                  Show all suggestions
                </button>
              )}
            </div>
          )}
          <details className="tutor-plan" open={session ? true : undefined}>
            <summary>
              {session ? "Your session" : "Preview full plan"} ·{" "}
              {session?.settings.minutes ?? config.minutes} min available ·{" "}
              {estimate} min {session ? "remaining" : "planned"}
            </summary>
            <p>
              Times are estimates.{" "}
              {session
                ? "Pause to finish later, or skip without recording a learning result."
                : "Change the time or choose another activity before starting."}
            </p>
            <ol>
              {(
                session?.items ?? plan.map((c) => ({ ...c, state: "pending" }))
              ).map((i, index) => {
                const alternatives = cards.filter(
                  (c) =>
                    session &&
                    c.minutes <= left + i.minutes &&
                    !session.items.some(
                      (j) =>
                        j.key === c.key ||
                        (j.key !== i.key && find(j.key)?.target === c.target),
                    ) &&
                    !session.dismissed.includes(c.key),
                );
                const observed = session && view.matches[session._id]?.[i.key];
                return (
                  <li key={i.key}>
                    <div>
                      <strong>{i.title}</strong>
                      <small>
                        Est. {i.minutes} min ·{" "}
                        {i.state === "done" ? "Learner-confirmed" : i.state}
                      </small>
                      {observed && (
                        <small title={observed.source}>
                          Workspace record · {observed.label}
                        </small>
                      )}
                    </div>
                    {session?.phase === "running" && i.state === "pending" && (
                      <div className="tutor-actions">
                        <button
                          disabled={locked}
                          onClick={() => change("done", i.key)}
                        >
                          I completed this
                        </button>
                        <button
                          disabled={locked}
                          onClick={() => change("skip", i.key)}
                        >
                          Skip
                        </button>
                        {session.items
                          .slice(0, index)
                          .some((j) => j.state === "pending") && (
                          <button
                            disabled={locked}
                            onClick={() => change("up", i.key)}
                          >
                            Move earlier
                          </button>
                        )}
                        {alternatives.length > 0 && (
                          <button
                            disabled={locked}
                            onClick={() => setReplacement(i.key)}
                          >
                            Replace
                          </button>
                        )}
                        {replacement === i.key && (
                          <label>
                            Replacement activity
                            <select
                              value=""
                              onChange={(e) =>
                                change("replace", i.key, e.target.value)
                              }
                            >
                              <option value="">Choose an alternative</option>
                              {alternatives.map((c) => (
                                <option key={c.key} value={c.key}>
                                  {c.title} · {c.minutes} min
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {session && (
              <div className="tutor-actions">
                {session.phase === "running" && (
                  <button disabled={locked} onClick={() => change("pause")}>
                    Pause session
                  </button>
                )}
                <button disabled={locked} onClick={() => change("end")}>
                  End session
                </button>
              </div>
            )}
          </details>
          {session?.phase === "running" &&
            first &&
            !Object.keys(view.matches[session._id] ?? {}).some((k) =>
              session.items.some((i) => i.state === "pending" && i.key === k),
            ) && (
              <Adjustment
                key={session._id + session.revision}
                session={session}
                locked={locked}
                submit={save}
              />
            )}
          <PlanningNotes
            view={view}
            prefs={preferences}
            key={preferences.values.interviewDate}
          />
          <details
            className="tutor-summary"
            open={view.ended.length > 0 && !session ? true : undefined}
          >
            <summary>Today’s learning · {view.day}</summary>
            <p>
              {view.ended.length} ended sessions ·{" "}
              {
                view.ended
                  .flatMap((s) => s.items)
                  .filter((i) => i.state === "done").length
              }{" "}
              learner-confirmed activities in those sessions.
            </p>
            {view.ended.map((s) => (
              <p key={s.id}>
                {s.items
                  .filter((i) => i.state === "done")
                  .map((i) => i.title)
                  .join(" · ") ||
                  "Session ended without a completion report."}{" "}
                {Object.values(view.matches[s.id] ?? {}).map((e) => (
                  <small key={e.source} title={e.source}>
                    {e.label}.{" "}
                  </small>
                ))}
              </p>
            ))}
            <p>Workspace evidence today, across sessions</p>
            <ul>
              {Object.entries({
                "Episode completions (exposure)": view.summary.viewed,
                "Learner attempt reports": view.summary.reports,
                "Confirmed mistake labels": view.summary.mistakes,
                "Fixed checks submitted": view.summary.objective,
                "Unassisted checks · mixed matches and recall":
                  view.summary.independentChecks,
                "Assisted checks": view.summary.assisted,
                "Delayed checks": view.summary.delayed,
                "Learner-rated reviews": view.summary.selfReviews,
                "Unassisted transfer submissions": view.summary.transfer,
                "Ungraded responses": view.summary.ungraded,
                "Self-assessments": view.summary.selfAssessed,
                "Interview submissions": view.summary.interviewSubmissions,
              }).map(([name, n]) => (
                <li key={name}>
                  {name} · {n}
                </li>
              ))}
            </ul>
            <p>
              {cards.filter((c) => c.category === "due").length
                ? "Scheduled recall is available in Help me revise."
                : "No scheduled recall suggestion within this time budget."}
            </p>
            {view.upcoming.length > 0 && (
              <>
                <h3>Next scheduled reviews</h3>
                <ul>
                  {view.upcoming.map((r, i) => (
                    <li key={i}>
                      {r.title} · {new Date(r.due).toLocaleDateString()}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </details>
        </>
      )}
    </section>
  );
}
