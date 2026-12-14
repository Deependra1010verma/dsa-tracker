import { useState } from "react";
import type { useStudyPreferences } from "../hooks/useStudyPreferences";
import {
  fillPlan,
  subjects,
  type Card,
  type Change,
  type Session,
  type TutorView,
} from "../api/tutor/contract";
import { api } from "../utils/storageUtils";

export type Preferences = ReturnType<typeof useStudyPreferences>;
export function PlanningNotes({
  view,
  prefs,
}: {
  view: TutorView;
  prefs: Preferences;
}) {
  const { week, signals, guidance: g } = view;
  const [date, setDate] = useState(prefs.values.interviewDate);
  return (
    <details className="tutor-summary">
      <summary>Weekly goal, availability and interview date</summary>
      <p>
        {week.count} solves and reviews since Monday
        {week.goal ? " · goal " + week.goal : " · no saved weekly target"}.{" "}
        {week.goal && week.goal > week.count
          ? "A due review or fresh problem can count toward the remaining " +
            (week.goal - week.count) +
            "."
          : "Choose activities for their learning value."}
      </p>
      <a href="#career/planner">Plan study windows and confirm a schedule</a>
      {week.days.length ? (
        <>
          <p>
            Next seven days in {week.zone}. Open minutes use your study windows,
            protected time and daily cap. Separate gaps may require separate
            sessions.
          </p>
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Booked min</th>
                <th>Open min</th>
              </tr>
            </thead>
            <tbody>
              {week.days.map((d) => (
                <tr key={d.date}>
                  <td>{d.date}</td>
                  <td>{d.reserved}</td>
                  <td>{d.available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p>
          Set morning, evening or weekend windows in the planner to see
          available time here.
        </p>
      )}
      <form
        className="tutor-actions"
        onSubmit={(e) => {
          e.preventDefault();
          prefs.edit({ interviewDate: date });
        }}
      >
        <label>
          Study interview date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button
          disabled={
            !!prefs.draft ||
            !prefs.ready ||
            prefs.saving ||
            date === prefs.values.interviewDate
          }
        >
          Save interview date
        </button>
      </form>
      <p>
        Uses the nearest upcoming date in study preferences, your career profile
        or active applications.{" "}
        <a href="#career/mission">Review career goals</a>
      </p>
      {(prefs.error || prefs.readError || prefs.conflict) && (
        <p role="alert">
          {prefs.error ||
            prefs.readError ||
            "Your preferences changed on another device."}{" "}
          <a href="#dsa">Review study preferences</a>
        </p>
      )}
      <p>
        Priority · {subjects[g.target]} from {g.source}. Estimates guide
        planning. Actual learning time may differ.
      </p>
      <p>
        {signals.solved} solved statuses · {signals.flagged} marked for review ·{" "}
        {signals.reports} learner reports · {signals.verified} provider-verified
        observations.
      </p>
      <p>
        {signals.fixed} unassisted mixed submissions · {signals.experiments}{" "}
        experiment predictions. Activity, confidence and prior solutions alone
        cannot establish current understanding.
      </p>
    </details>
  );
}
export function Adjustment({
  session,
  locked,
  submit,
}: {
  session: Session;
  locked: boolean;
  submit: (cmd: Change) => void;
}) {
  const [text, setText] = useState(String(session.settings.minutes));
  const [working, setWorking] = useState(false);
  const [error, fail] = useState("");
  const [plan, show] = useState<Card[]>();
  const minutes = Number(text),
    settings = { ...session.settings, minutes };
  const fixed = session.items.filter((i) => i.state !== "pending");
  const used = fixed.reduce((n, i) => n + i.minutes, 0);
  async function preview() {
    setWorking(true);
    fail("");
    show(undefined);
    try {
      const q = new URLSearchParams({
        ...settings,
        minutes: String(minutes),
        preview: "adjust",
      });
      const r = await api<TutorView>("/api/tutor?" + q);
      if (
        r.session?._id !== session._id ||
        r.session.revision !== session.revision
      )
        throw Error("This session changed. Reload before adjusting.");
      const available = r.cards.filter(
        (c) =>
          !session.dismissed.includes(c.key) &&
          !fixed.some((i) => i.key === c.key),
      );
      const selected = fillPlan(
        available,
        minutes - used,
        settings.context === "mixed",
      ).slice(0, 6 - fixed.length);
      if (!selected.length)
        throw Error(
          "No activity fits the remaining time. Pause and return later.",
        );
      show(selected);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Preview unavailable. Try again.");
    } finally {
      setWorking(false);
    }
  }
  return (
    <details className="tutor-adjust">
      <summary>Adjust session time</summary>
      <p>
        Keep completed and skipped items ({used} estimated min). Replace only
        the pending list. Confirmed calendar blocks stay unchanged.
      </p>
      <div className="tutor-actions">
        <label>
          New total minutes
          <input
            type="number"
            min={used + 5}
            max={240}
            disabled={working}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              show(undefined);
              fail("");
            }}
          />
        </label>
        <button
          disabled={
            locked ||
            working ||
            !Number.isInteger(minutes) ||
            minutes < used + 5 ||
            minutes > 240
          }
          onClick={preview}
        >
          Preview remaining plan
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {plan && (
        <>
          <p>Proposed remaining activities</p>
          <ol>
            {plan.map((c) => (
              <li key={c.key}>
                {c.title} · {c.minutes} min
              </li>
            ))}
          </ol>
          <div className="tutor-actions">
            <button
              disabled={locked}
              onClick={() =>
                submit({
                  action: "adjust",
                  session: session._id,
                  expected: session.revision,
                  operation: crypto.randomUUID(),
                  keys: plan.map((c) => c.key),
                  settings,
                })
              }
            >
              Accept adjusted plan
            </button>
            <button onClick={() => show(undefined)}>Keep current plan</button>
          </div>
        </>
      )}
    </details>
  );
}
