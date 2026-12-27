import { syncState } from "../theory/positionSync";
import { useRoadmap } from "./useRoadmap";
import { beginRecovery } from "../theory/Recovery";
import { lazy, Suspense, useState, useEffect } from "react";
import type { Decision, Task } from "../api/career/adaptive";

import type { Card } from "../api/tutor/contract";
import { api } from "../utils/storageUtils";
import "./adaptive.css";
export type DailyDecision = Decision & { revision: number; weeklyDeferred?:boolean; subjectTitles?:Record<string,string> };
const Teaching = lazy(() => import("./Teaching"));
type Launch = (c: Card) => void;
function launch(t: Task, open?: Launch) {
  if (t.recovery) beginRecovery(t.recovery);
  else if (t.card && open) open(t.card);
  else location.hash = t.href;
}
const tomorrow = (day: string) => new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
export function Guide({
  d,
  loadWeekly,
  weeklyError,
  refresh,
  open,
  mode,
}: {
  d: DailyDecision;
  loadWeekly?:()=>void;
  weeklyError?:boolean;
  refresh: () => void;
  open?: Launch;
  mode: string;
}) {
  const { busy, p, update, save, error, draft, conflict, retry, replace, discard } = useRoadmap(
    mode,
    d.profile,
    d.revision,
    refresh,
  );
  const [openedReview, openReview] = useState(false);
  const [teaching, teach] = useState(false);
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: d.zone });
    const check = () => {
      if (!document.hidden && formatter.format(new Date()) !== d.day) refresh();
    };
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [d.zone, d.day, refresh]);
  const [date, defer] = useState(tomorrow(d.day)),
    [custom, setCustom] = useState(d.minutes + d.pinned + d.spent);
  const [top, next] = d.plan,
    w = d.week;
  function skip(until: string) {
    const deferred = (d.profile.deferred ?? []).filter(
      (x) => x.id !== (top.family ?? top.id) && x.until > d.day,
    );
    void save({ ...d.profile, deferred: [...deferred, { id: top.family ?? top.id, until }] });
  }
  const adjust = (minutes: number) => save({ ...d.profile, override: { day: d.day, minutes } });
  return (
    <section className="adaptive" aria-label="Personal study plan">
      {mode === "home" ? (
        <section className="home-feature">
          <div>
            <p className="home-eyebrow">
              {top?.lane ?? "Today"} {top?.minutes ? " · " + top.minutes + " min" : ""}
            </p>
            <h2>{top?.title ?? "No activity fits right now"}</h2>
            <p>
              {top?.reason ??
                "Keep this time free or adjust your available minutes and study windows."}
            </p>
            {top && (
              <>
                <small>{top.finish}</small>
                <button onClick={() => launch(top, open)}>
                  Open activity <span aria-hidden="true">→</span>
                </button>
              </>
            )}
            <a href="#tutor">{top?.lane === "Session" ? "Resume study session" : "Study tutor"}</a>
          </div>
          <aside>
            <p className="home-eyebrow">Today’s plan</p>
            <p>
              {d.minutes} min available{d.spent ? " · " + d.spent + " min confirmed" : ""}
              {d.pinned ? " · " + d.pinned + " min booked" : ""}
            </p>
            <small>
              {d.due ? <span>{d.due} due for review · <a href="#practice?view=due">Review questions</a></span> : "No reviews due"}
              {d.weak > 0 && <> · <a href="#knowledge?filter=review">{d.weak} {d.weak === 1 ? "topic" : "topics"} to revisit</a></>}
              {d.flagged > 0 && <> · {d.flagged} flagged families</>}
            </small>
            {next && (
              <p>
                Next · {next.title} <small>{next.reason}</small>
              </p>
            )}
            <a href="#career/planner">Open planner →</a>
          </aside>
        </section>
      ) : (
        <div className="adaptive-lead">
          <strong>Today · {top?.title ?? "No activity fits"}</strong>
          {top && (
            <p>
              {top.minutes} min · {top.reason} {top.finish}{" "}
              {top.card && !open ? (
                <a href="#home">Open from Today</a>
              ) : (
                <button onClick={() => launch(top, open)}>Open daily step</button>
              )}
            </p>
          )}
        </div>
      )}
      {mode === "tutor" && d.context && (
        <details open>
          <summary>
            Help with {d.context.title} · {d.context.state}
          </summary>
          {d.context.exhausted && (
            <p>Fresh independent checks are exhausted. Repeats are practice only.</p>
          )}
          <details onToggle={(e) => teach(e.currentTarget.open)}>
            <summary>Work through this concept</summary>
            {teaching && (
              <Suspense fallback={<p>Opening explanation…</p>}>
                <Teaching id={d.context.id} />
              </Suspense>
            )}
          </details>
          {!!d.recovery.length && (
            <details>
              <summary>Check a possible prerequisite gap</summary>
              <p>
                One miss alone cannot establish the cause. Pick a question you cannot yet explain.
              </p>
              {d.recovery.map((r) => (
                <p key={r.target}>
                  <button onClick={() => beginRecovery(r)}>{r.question}</button>
                </p>
              ))}
            </details>
          )}
          <nav>
            {d.links.map(([label, href]) => (
              <a key={label} href={href}>
                {label}
              </a>
            ))}
          </nav>
        </details>
      )}
      {mode === "home" && (
        <details>
          <summary>Today’s steps and time budget</summary>
          <ol>
            {d.plan.map((t) => (
              <li key={t.id}>
                <button onClick={() => launch(t, open)}>{t.title}</button> · {t.minutes} min
                <p>
                  {t.reason} {t.finish}
                </p>
              </li>
            ))}
          </ol>
          <fieldset disabled={busy}>
            <legend>Available today · keeps booked time</legend>
            {[15, 30, 60, 120].map((n) => (
              <button key={n} onClick={() => adjust(n)}>
                {n} min
              </button>
            ))}
            <label>
              Custom minutes
              <input
                type="number"
                min="0"
                max="240"
                value={custom}
                onChange={(e) => setCustom(+e.target.value)}
              />
            </label>
            <button onClick={() => adjust(custom)}>Apply today</button>
          </fieldset>
          {top && !["Booked", "Session"].includes(top.lane) && (
            <fieldset disabled={busy}>
              <legend>Change the first suggestion</legend>
              <button onClick={() => skip(tomorrow(d.day))}>Skip and replace today</button>
              <label>
                Eligible again
                <input
                  type="date"
                  min={tomorrow(d.day)}
                  value={date}
                  onChange={(e) => defer(e.target.value)}
                />
              </label>
              <button disabled={!date || date <= d.day} onClick={() => skip(date)}>
                Defer
              </button>
              <p>
                Deferral hides this family of suggestions. Due dates and evidence stay unchanged.
              </p>
            </fieldset>
          )}
          {!!d.profile.deferred?.length && (
            <button onClick={() => save({ ...d.profile, deferred: [] })}>Clear deferrals</button>
          )}
        </details>
      )}
      {mode === "planner" && (
        <details>
          <summary>Roadmap priorities and targets</summary>
          <fieldset disabled={busy}>
            <legend>Study goals</legend>
            <label>
              Product role target
              <input
                type="date"
                value={p.target}
                onChange={(e) => update({ ...p, target: e.target.value })}
              />
            </label>
            <label>
              Long-term target
              <input
                type="date"
                value={p.horizon}
                onChange={(e) => update({ ...p, horizon: e.target.value })}
              />
            </label>
            <label>
              Priority
              <select
                aria-label="Priority"
                value={p.focus}
                onChange={(e) => update({ ...p, focus: e.target.value })}
              >
                <option value="backend">Backend sequence</option>
                {d.summary.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Weekend minutes per day
              <input
                type="number"
                min="0"
                max="240"
                value={p.weekend}
                onChange={(e) => update({ ...p, weekend: +e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={p.diagnostic}
                onChange={(e) => update({ ...p, diagnostic: e.target.checked })}
              />{" "}
              Offer independent checks first
            </label>
            <button onClick={() => save(p)}>Save priorities</button>
          </fieldset>
          <p>
            Use Edit availability for weekday limits, rest days, time zone and work exceptions. A
            target date is a planning aid. Confirmed bookings are preserved.
          </p>
        </details>
      )}
      {draft && (
        <div role="status">
          {conflict ? (
            <>
              <p>Another device changed this plan. Compare both versions before choosing.</p>
              <details>
                <summary>Compare saved and local plans</summary>
                {[d.profile, p].map((v, i) => (
                  <div key={i}>
                    <strong>{i ? "This device" : "Saved"}</strong>
                    <p>
                      {d.summary.find((x) => x.id === v.focus)?.title ?? (v.focus && d.subjectTitles?.[v.focus]) ?? "Backend sequence"} ·{" "}
                      {v.weekend} min per weekend day ·{" "}
                      {v.diagnostic ? "Check first" : "Learn first"}
                    </p>
                    <p>
                      Product target {v.target} · Longer term {v.horizon}
                    </p>
                    {v.override && (
                      <p>
                        {v.override.day} · {v.override.minutes} min
                      </p>
                    )}
                    {v.deferred?.map((x) => (
                      <p key={x.id}>
                        Deferred {x.id} until {x.until}
                      </p>
                    ))}
                  </div>
                ))}
              </details>
              <button onClick={replace}>Use my version instead</button>
              <button onClick={discard}>Keep saved plan and discard this draft</button>
            </>
          ) : draft.send ? (
            <>
              <p>Save pending on this device.</p>
              <button onClick={retry}>Retry save</button>
            </>
          ) : (
            <>
              Unsaved changes on this device.{" "}
              <button onClick={discard}>Discard local changes</button>
            </>
          )}
        </div>
      )}
      {error && (
        <p role="alert">
          {error} <button onClick={refresh}>Reload plan</button>
        </p>
      )}
      <details onToggle={event=>{if(event.currentTarget.open&&!openedReview){openReview(true);if(d.weeklyDeferred)loadWeekly?.();}}}>
        <summary>Weekly review and skill gaps</summary>
        {openedReview && d.weeklyDeferred && (weeklyError
          ? <button onClick={loadWeekly}>Weekly review unavailable · Retry</button>
          : <p role="status">Loading weekly review…</p>)}
        {openedReview && !d.weeklyDeferred && <>
        <p>
          Since {w.since} · {w.matched} independent matches across {w.attempts} submitted checks,
          including {w.delayed} delayed matches. {w.practice} written practice families, {w.dsa} DSA
          problems with activity and {w.interviews} finished interview rounds.
        </p>
        <p>
          {d.weak
            ? "Review the first mismatch and try an unused case."
            : d.due
              ? "Reserve a short recall slot before new work."
              : "Continue the next prerequisite-ready objective."}{" "}
          An empty history means we still need evidence. {w.forgotten} delayed misses · {w.assisted}{" "}
          assisted responses.
        </p>
        <a href="#practice?view=weak">Investigate mistakes</a> ·{" "}
        <a href="#knowledge?filter=due">Due practice</a>
        <h2>Product engineering · {d.profile.target}</h2>
        <p>
          Keep <a href="#dsa">DSA</a> running alongside Java and backend work. Allow at least 5
          minutes per remaining concept for a first pass, plus practice and a separate delayed
          check.
        </p>
        <p>
          {d.remaining} core objectives remaining · about {d.estimate} minutes at 5 minutes each for
          learning and checking plus 5 per due or weak objective. Next seven days allow up to{" "}
          {d.weeklyCapacity} minutes within study windows, shared with DSA and projects.{" "}
          {d.deadline && "Next target " + d.deadline + "."}{" "}
          {d.shortfall && "Even the minimum may exceed available time. Adjust the target or scope."}
        </p>
        {d.summary.map((s) => (
          <div key={s.id}>
            {s.id === "devops" && <h2>Production depth and full stack · {d.profile.horizon}</h2>}
            <p>
              <a href={s.href}>{s.title}</a> · {s.complete}/{s.total} curriculum objectives ·{" "}
              {s.demonstrated} concept matches · {s.retained} delayed concept matches · {s.weak} to repair{" "}
              {s.next && <small>Next · {s.next}</small>}
              {s.recurring.length > 0 && (
                <small>Repeated difficulty · {s.recurring.join(", ")}</small>
              )}
            </p>
          </div>
        ))}
        <h2>Practice evidence</h2>
 {d.sqlWork?.length>0&&<details><summary>PostgreSQL · {d.sqlWork.length} exercises</summary>{d.sqlWork.map(a=><p key={a.id}><a href={"#practice?id="+encodeURIComponent(a.question)}>{a.title}</a> · {a.runs} runs · {a.retained?"Delayed pass":a.transfer?"Independent transfer":a.independent?"Passed without recorded help":a.assisted?"Assisted pass":a.example?"Example passed":a.written?"Query written":"Draft"}{a.plans>0&&" · "+a.plans+" plans"}{a.due&&" · revisit "+new Date(a.due).toLocaleDateString()}</p>)}</details>}
 {d.implementations?.length>0&&<details><summary>Coding and database execution · {d.implementations.length} exercises</summary>{d.implementations.map(a=><p key={a.id}><a href={a.topic==="dsa"?"#dsa/problems":"#practice?id="+encodeURIComponent(a.question)+(a.topic.startsWith("frontend:")?"&exercise="+a.id:"")}>{a.title}</a> · {a.runs} runs · {a.samples} sample passes · {a.passed} protected passes · {(a.designRetained||a.retained)?"Delayed implementation passed":a.transfer?"Independent transfer passed":a.independent?"Protected pass with no recorded help":"Independent implementation pending"}
 {a.api&&<small> · {a.api.responses} HTTP responses · {a.api.verified} verified API passes · {a.api.database} with observed entry SQL · {a.api.tests} passing JUnit runs · {a.api.editedTests} with edited tests</small>}{/^(spring|hibernate):/.test(a.topic)&&<small> · {a.compiled} compile checks passed{a.optimized?" · fewer reads verified":""}{a.changed?" · independent change":""}</small>}{a.refactored&&<small> · changed behavior passed</small>}{a.timed&&<small> · timed pass</small>}{a.referenceViewed&&<small> · reference viewed</small>}{a.designDue&&<small> · fresh review {new Date(a.designDue).toLocaleDateString()}</small>}{a.failure&&<small>{a.failure} · {a.repeats} occurrences</small>}{a.reviewDue&&<small> · implementation review {new Date(a.reviewDue).toLocaleDateString()}</small>}</p>)}</details>}
        <p>
          Checked matches measure individual responses. Written designs and self-reports remain
          ungraded. DSA follows its own demonstration rules. Reference tests verify the author’s
          implementation. Only authenticated sandbox results count as execution. Retention requires a separate delayed check.
        </p>
        {d.skills.map((skill) => (
          <p key={skill.name}>
            {skill.name} ·{" "}
            {skill.families
              ? skill.families +
                (skill.name.startsWith("DSA") ? " occurrences" : " families") +
                " · " +
                skill.recent +
                " recent · " +
                skill.matches +
                " checked · " +
                skill.retained +
                " delayed · " +
                skill.weak +
                " flagged"
              : "Insufficient evidence"}
            <small>
              {skill.gap} · <a href={skill.href}>{skill.title}</a>
            </small>
          </p>
        ))}
        <p>
          Execution evidence remains separate.{" "}
          <a href="#practice?view=all&kind=debugging">Debugging</a> ·{" "}
          <a href="#learn/subject/lld">Machine coding</a> ·{" "}
          <a href="#career/interviews">Communication and project defense</a> ·{" "}
          <a href="#career/projects/receipts">Production incidents and FDE</a>
        </p>
        <p>
          {w.projects} learner-reported project milestones across all time. A written solution or
          interview round alone cannot verify code execution or production ownership.
        </p>
        </>}
      </details>
    </section>
  );
}
export default function SharedPlan({
  mode,
  open,
  version,
  onSaved,
}: {
  mode: string;
  open?: Launch;
  version?: number;
  onSaved?: () => Promise<void>;
}) {
  const [d, set] = useState<DailyDecision>(),
    [retry, change] = useState(0),
    [error, fail] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fail(false);
    Promise.resolve(syncState()?.flush())
      .then(() => api<{ decision: DailyDecision }>("/api/career/home", { signal: c.signal }))
      .then((x) => {
        if (!c.signal.aborted) set(x.decision);
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [retry, version]);
  return error ? (
    <button onClick={() => change((x) => x + 1)}>Retry daily plan</button>
  ) : d ? (
    <Guide
      key={d.day + d.revision}
      mode={mode}
      open={open}
      d={d}
      refresh={() => {
        if (onSaved) void onSaved();
        else change((x) => x + 1);
      }}
    />
  ) : null;
}
