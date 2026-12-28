import SharedPlan from "../AdaptivePlan";
import {title,upcoming,workItems} from "../../api/career/center";
import {windows} from "../../api/career/calendar";
import { readLocal, localKey, writeLocal } from "../../utils/drafts";
import { useState } from "react";
import { subjects } from "../../api/tutor/contract";
import { api } from "../../utils/storageUtils";
import {
  labels,
  plannerContexts,
  type Rule,
  type Availability,
  type Block,
} from "../../api/career/contract";
import {
  Select,
  localTime,
  useDraft,
  type View,
  type Save,
  type Proposal,
} from "./shared";
function AvailabilityEditor({
  v,
  save,
  close,
}: {
  v: View;
  save: Save;
  close: () => void;
}) {
  const [d, set, clear] = useDraft("availability", {
    a: v.availability,
    expected: v.revision,
  });
  const a = d.a;
  const update = (part: Partial<Availability>) =>
    set({ ...d, a: { ...a, ...part } });
  const rule = (n: number, x: Partial<Rule>) =>
    update({ rules: a.rules.map((r, i) => (i === n ? { ...r, ...x } : r)) });
  return (
    <section>
      <h3>Weekly availability</h3>
      <p>
        Enter study windows and the time to protect. Work, commute, sleep,
        commitments and rest override overlapping study windows. An end earlier
        than its start crosses midnight.
      </p>
      <div className="career-grid">
        <label>
          Time zone
          <input
            value={a.zone}
            list="zones"
            onChange={(e) => update({ zone: e.target.value })}
          />
          <datalist id="zones">
            {[
              "UTC",
              "Asia/Kolkata",
              "Europe/London",
              "America/New_York",
              "America/Los_Angeles",
            ].map((z) => (
              <option key={z}>{z}</option>
            ))}
          </datalist>
        </label>
        {(["minutes", "light"] as const).map((k) => (
          <label key={k}>
            {k === "minutes" ? "Daily minutes" : "Low energy minutes"}
            <input
              type="number"
              min={5}
              max={240}
              value={a[k]}
              onChange={(e) => update({ [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      {a.rules.map((r, i) => (
        <fieldset key={i}>
          <legend>Window {i + 1}</legend>
          <Select
            name="Weekday"
            options={labels}
            value={labels[r.day]}
            onChange={(x) => rule(i, { day: labels.indexOf(x) })}
          />
          <Select
            name="Window type"
            options={[
              "Study",
              "Office",
              "Remote work",
              "Commute",
              "Commitment",
              "Sleep",
              "Rest",
            ]}
            value={r.kind}
            onChange={(x) => rule(i, { kind: x as Rule["kind"] })}
          />
          {(["start", "end"] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                type="time"
                value={r[k]}
                onChange={(e) => rule(i, { [k]: e.target.value })}
              />
            </label>
          ))}
          <button
            onClick={() => update({ rules: a.rules.filter((_, n) => n !== i) })}
          >
            Remove window
          </button>
        </fieldset>
      ))}
      <button
        onClick={() =>
          update({
            rules: [
              ...a.rules,
              {
                day: new Date(v.today).getUTCDay(),
                kind: "Study",
                start: "19:00",
                end: "20:00",
              },
            ],
          })
        }
      >
        Add weekly window
      </button>
      <label>
        Unavailable dates (comma separated)
        <input
          value={a.blackouts.join(",")}
          onChange={(e) =>
            update({
              blackouts: e.target.value
                ? e.target.value.split(",").map((x) => x.trim())
                : [],
            })
          }
        />
      </label>
      {(a.exceptions ?? []).map((x, i) => (
        <fieldset key={i}>
          <legend>One-time commitment {i + 1}</legend>
          {(["date", "start", "end"] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                type={k === "date" ? "date" : "time"}
                value={x[k]}
                onChange={(e) =>
                  update({
                    exceptions: a.exceptions!.map((y, n) =>
                      i === n ? { ...y, [k]: e.target.value } : y,
                    ),
                  })
                }
              />
            </label>
          ))}
          <button
            onClick={() =>
              update({ exceptions: a.exceptions!.filter((_, n) => n !== i) })
            }
          >
            Remove commitment
          </button>
        </fieldset>
      ))}
      <button
        onClick={() =>
          update({
            exceptions: [
              ...(a.exceptions ?? []),
              { date: v.today, start: "18:00", end: "19:00" },
            ],
          })
        }
      >
        Add one-time commitment
      </button>
      {v.revision !== d.expected && (
        <button onClick={() => set({ ...d, expected: v.revision })}>
          Use latest revision after comparison
        </button>
      )}
      <button
        className="primary-btn"
        onClick={async () => {
          if (
            await save(
              "availability",
              a as unknown as Record<string, unknown>,
              d.expected,
            )
          ) {
            clear();
            close();
          }
        }}
      >
        Save availability
      </button>
      <button
        onClick={() => {
          clear();
          close();
        }}
      >
        Discard
      </button>
    </section>
  );
}
export function Planner({ v, save, refresh }: { v: View; save: Save; refresh: () => Promise<void> }) {
  const [planOpened, showPlan] = useState(false);
  const [subject, setSubject] = useState(() => {
    const value = readLocal<string>(localKey("career-planner-subject")) ?? "";
    return Object.hasOwn(subjects, value) ? value : "";
  });
  const [task,setTask]=useState(()=>new URLSearchParams(location.hash.split("?")[1]).get("task")??"");
  const projectChoices=Object.fromEntries(v.items.filter(item=>item.kind==="project"&&!item.archived).flatMap(item=>
    (v.studios?.[item.id]?.stages??[]).filter(stage=>!stage.removed).map(stage=>["project/"+item.id+"/"+stage.id,item.values.Name+" · "+stage.spec.name])));
  const [split,setSplit]=useState(true);
  const [edit, setEdit] = useState(false),
    [context, setContext] = useState(task.startsWith("defense/")?"interview":task.startsWith("career/")?"career":task?"projects":"office"),
    [minutes, setMinutes] = useState(0),
    [preview, setPreview] = useState<Proposal>(),
    [error, setError] = useState(""),
    [move, setMove] = useState(""),
    [time, setTime] = useState(""),
    [busy, setBusy] = useState(false);
  async function generate(days: number) {
    setBusy(true);
    setError("");
    try {
      setPreview(
        await api<Proposal>(
          "/api/career/plan?" +
            new URLSearchParams({
              context,
              task: (context==="projects"||context==="career"||context==="interview")?task:"",
              subject,
              split:split?"1":"0", days: String(days),
              minutes: String(minutes),
            }),
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function start(b: Block) {
    setBusy(true);
    try {
      await api("/api/tutor", {
        method: "POST",
        body: JSON.stringify({
          session: b.id,
          operation: b.id,
          planRevision: v.revision,
          action: "start",
          expected: 0,
          keys: b.keys,
          settings: b.settings,
        }),
      });
      location.hash = "tutor";
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const zone = v.availability.zone;
  return (
    <>
      <section className="career-lead">
        <small>
          {zone} · {v.today}
        </small>
        <h2>Find time that actually fits</h2>
        <p>
          {v.availability.rules.length
            ? v.availability.rules.length +
              (v.availability.rules.length === 1
                ? " weekly window configured."
                : " weekly windows configured.")
            : "Start with a study window and your work or rest commitments."}{" "}
          Confirmed bookings take priority over suggestions.
        </p>
        <button onClick={() => setEdit(!edit)}>Edit availability</button>
      </section>
      <details onToggle={event => { if (event.currentTarget.open) showPlan(true); }}><summary>Daily recommendation and roadmap</summary>
        {planOpened && <SharedPlan mode="planner" version={v.revision} onSaved={refresh}/>}
      </details>
      {edit && (
        <AvailabilityEditor
          v={v}
          save={save}
          close={() => {
            setEdit(false);
            setPreview(undefined);
          }}
        />
      )}
      <section>
        <h3>Study plan</h3><label><input type="checkbox" checked={split} onChange={e=>{setSplit(e.target.checked);setPreview(undefined);}}/>Spread time across available windows</label>
        <div className="career-grid">
          <Select
            name="Subject priority"
            options={{ "": "Use career priority", ...subjects }}
            value={subject}
            onChange={(x) => {
              setSubject(x);
              writeLocal(localKey("career-planner-subject"), x);
              setPreview(undefined);
            }}
          />
          <Select
            name="Day context"
            options={plannerContexts}
            value={context}
            onChange={(x) => {
              setContext(x);
              if(x!==context)setTask("");
              setPreview(undefined);
            }}
          />
          {context==="interview" && <Select name="Interview gap" options={{
            "":"Suggest interview practice",
            ...Object.fromEntries(v.rounds.filter(r=>r.decision?.debrief?.pending).map(r=>
              ["defense/"+r.id,r.decision!.area+" · "+localTime(r.start,zone)])),
            ...(task && !v.rounds.some(r=>"defense/"+r.id===task && r.decision?.debrief?.pending)
              ? {[task]:"Review unavailable · choose another"} : {})
          }} value={task} onChange={value=>{setTask(value);setPreview(undefined)}}/>}
          {context==="career"&&<Select name="Career action" options={{"":"Suggest a recorded task",...Object.fromEntries(workItems(v.items).map(w=>[w.key,w.title+" · "+title(w.item)]))}} value={task} onChange={value=>{setTask(value);setPreview(undefined)}}/>}
          {context==="projects"&&<Select name="Project milestone" options={{"":"Suggest next milestone",...projectChoices,...(task&&!projectChoices[task]?{[task]:"Unavailable · choose another milestone"}:{})}} value={task} onChange={value=>{setTask(value);setPreview(undefined)}}/>}
          <label>
            Time cap in minutes (0 uses availability)
            <input
              type="number"
              min={0}
              max={240}
              value={minutes}
              onChange={(e) => {
                setMinutes(+e.target.value);
                setPreview(undefined);
              }}
            />
          </label>
        </div>
        <button
          disabled={busy}
          className="primary-btn"
          onClick={() => void generate(1)}
        >
          Generate today
        </button>{" "}
        <button disabled={busy} onClick={() => void generate(7)}>
          Generate week
        </button>
        {preview && (
          <>
            <h3>Proposed timeline</h3>
            {context==="interview" && task && !preview.blocks.length && <p role="status">No block available. Check for an existing booking, a completed reflection or fewer than five free minutes.</p>}
            {context==="career"&&!preview.blocks.length&&<p>No available action fits. Check commitments, active records and the daily cap.</p>}
            {context==="projects"&&!preview.blocks.length&&<p>No project block fits. Check that the milestone is active, the project is not already scheduled and the daily cap leaves at least five unbooked minutes.</p>}{preview.blocks.length===7&&<p>Showing seven blocks. Confirm these before generating more.</p>}
            {preview.windows.length ? (
              <details>
                <summary>Available windows</summary>
                {preview.windows.map((w) => (
                  <p key={w.start}>
                    {localTime(w.start, zone)} – {localTime(w.end, zone)}
                  </p>
                ))}
              </details>
            ) : (
              <p>No available study window in this period.</p>
            )}
            {preview.blocks.map((b) => (
              <p key={b.id}>
                <strong>{localTime(b.start, zone)}</strong> · {b.minutes}{" "}
                minutes
                <br />
                {b.titles.join(" → ")}{" "}
                <button
                  onClick={() =>
                    setPreview({
                      ...preview,
                      blocks: preview.blocks.filter((x) => x.id !== b.id),
                    })
                  }
                >
                  Omit
                </button>
              </p>
            ))}
            {preview.blocks.length > 0 && (
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    await save(
                      "plan",
                      { blocks: preview.blocks },
                      preview.revision,
                    )
                  )
                    setPreview(undefined);
                }}
              >
                Confirm proposed blocks
              </button>
            )}
          </>
        )}
      </section>
      <section>
        <h3>Confirmed timeline</h3>
        <details>
          <summary>Weekly overview</summary>
          {Array.from({ length: 7 }, (_, i) => {
            const day = new Date(Date.parse(v.today) + 86400000 * i)
              .toISOString()
              .slice(0, 10);
            const weekday = new Date(day).getUTCDay();
            const rules = v.availability.rules.filter((r) => r.day === weekday);
            return (
              <article key={day}>
                <strong>
                  {labels[weekday]} · {day}
                </strong>
                <p>
                  {v.availability.blackouts.includes(day)
                    ? "Unavailable all day"
                    : rules
                        .map((r) => r.kind + " " + r.start + "–" + r.end)
                        .join(" · ") || "No regular windows start today"}
                </p>
                {v.availability.exceptions
                  ?.filter((x) => x.date === day)
                  .map((x, i) => (
                    <p key={i}>
                      One-time commitment · {x.start}–{x.end}
                    </p>
                  ))}
                {v.blocks
                  .filter(
                    (b) =>
                      new Intl.DateTimeFormat("en-CA", {
                        timeZone: zone,
                      }).format(new Date(b.start)) === day,
                  )
                  .map((b) => (
                    <p key={b.id}>
                      {localTime(b.start, zone)} · {b.titles.join(" → ")} ·{" "}
                      {v.study.find((s) => s.id === b.id)?.phase ?? b.state}
                    </p>
                  ))}
              </article>
            );
          })}
        </details>
        <details>
          <summary>End today early</summary>
          <p>
            Skip today’s unstarted blocks. Active tutor sessions retain their
            own pause and end controls.
          </p>
          <button
            onClick={() =>
              void save("end-day", {
                date: v.today,
                keys: v.blocks
                  .filter(
                    (b) =>
                      b.state === "planned" &&
                      new Intl.DateTimeFormat("en-CA", {
                        timeZone: zone,
                      }).format(new Date(b.start)) === v.today &&
                      !v.study.some((x) => x.id === b.id),
                  )
                  .map((b) => b.id),
              })
            }
          >
            Confirm end of day
          </button>
        </details>
        {!v.blocks.length && (
          <p>Your confirmed study blocks will appear here.</p>
        )}
        {v.blocks
          .slice()
          .sort((a, b) => a.start.localeCompare(b.start))
          .map((b) => {
            const session = v.study.find((x) => x.id === b.id);
            return (
              <article key={b.id}>
                <strong>
                  {localTime(b.start, zone)} · {b.minutes} min
                </strong>
                <p>
                  {b.titles.join(" → ")} · {session?.phase ?? b.state}
                </p>
                {b.keys.filter(k=>k.startsWith("defense/")).map(k=>
                  <a key={k} href="#career/interviews" onClick={()=>writeLocal(localKey("career-round"),k.slice(8))}>Return to interview debrief</a>)}
                {v.scheduleHistory[b.id]?.length > 1 && (
                  <details>
                    <summary>Schedule history</summary>
                    <ol>{v.scheduleHistory[b.id].map((change, index) => (
                      <li key={index}>
                        {{plan:"Originally scheduled", move:"Moved", skip:"Skipped", "end-day":"Skipped at day closure", "start-block":"Tutor session started"}[change.action]}
                        {change.scheduled && " for " + localTime(change.scheduled, zone)}
                        {" · confirmed "}<time dateTime={change.at}>{localTime(change.at, zone)}</time>
                      </li>
                    ))}</ol>
                  </details>
                )}
                {session ? (
                  <>
                    <p>
                      {session.items.filter((x) => x.state === "done").length}{" "}
                      learner-confirmed activities
                    </p>
                    <a href="#tutor">Open study tutor</a>
                  </>
                ) : (
                  b.state === "planned" && (
                    <>
                      <button disabled={busy} onClick={() => void start(b)}>
                        Start these activities now
                      </button>{" "}
                      <button onClick={() => void save("skip", { key: b.id })}>
                        Skip block
                      </button>{" "}
                      <button
                        onClick={() => {
                          setMove(b.id);
                          setTime(b.start);
                        }}
                      >
                        Move block
                      </button>
                      {move === b.id && (
                        <label>
                          <span>Available starts this week ({zone})</span>
                          <select aria-label="Available starts this week" value="" onChange={e=>setTime(e.target.value)}><option value="">Choose a time</option>{windows(v.availability,v.today,7,Date.now()).flatMap(w=>{const starts=[w.start,...v.blocks.filter(x=>x.id!==b.id&&x.state==="planned").map(x=>Date.parse(x.start)+60000*x.minutes)];return [...new Set(starts)].filter(t=>t>=w.start&&t+b.minutes*60000<=w.end&&!v.blocks.some(x=>x.id!==b.id&&x.state==="planned"&&Date.parse(x.start)<t+60000*b.minutes&&Date.parse(x.start)+60000*x.minutes>t)).map(t=><option key={t} value={new Date(t).toISOString()}>{localTime(t,zone)}</option>);})}</select>
                          New instant, including UTC offset
                          <input
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                          />
                          <button
                            onClick={async () => {
                              if (
                                !/Z$|[+-]\d\d:\d\d$/.test(time) ||
                                !Number.isFinite(Date.parse(time))
                              ) {
                                setError(
                                  "Enter a date and time with its UTC offset.",
                                );
                                return;
                              }
                              if (
                                await save("move", {
                                  key: b.id,
                                  start: new Date(time).toISOString(),
                                })
                              )
                                setMove("");
                            }}
                          >
                            Confirm move
                          </button>
                        </label>
                      )}
                    </>
                  )
                )}
              </article>
            );
          })}
      </section>
      <details>
        <summary>Due revision and upcoming reviews</summary>
        {v.revisions.length ? (
          v.revisions.map((x, i) => (
            <p key={i}>
              {x.title} · {x.due}
            </p>
          ))
        ) : (
          <p>No dated reviews.</p>
        )}
        <a href="#tutor">Review with the tutor</a>
      </details>
      <details>
        <summary>Milestones and interviews</summary>
        {v.scheduledInterview && (
          <p>Study preference interview · {v.scheduledInterview}</p>
        )}
        {v.items
          .filter(
            (i) =>
              !i.archived &&
              (i.kind === "milestone" || (i.values["Interview date"]&&upcoming(i.values))),
          )
          .map((i) => (
            <p key={i.id}>
              {i.values.Name || i.values.Company || "Target interview"} ·{" "}
              {i.values["Target date"] || i.values["Interview date"]}
            </p>
          ))}
        <a href="#career/mission">Manage career dates</a>
      </details>
      {error && <p role="alert">{error} <button onClick={() => void refresh().then(() => setError("")).catch(e => setError(e.message))}>Refresh schedule</button></p>}
    </>
  );
}
