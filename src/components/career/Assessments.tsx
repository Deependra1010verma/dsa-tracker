import { useEffect, useState } from "react";
import type { Part } from "../../api/career/assessment";
import { roles } from "../../api/career/contract";
import { localKey, writeLocal } from "../../utils/drafts";
import { api } from "../../utils/storageUtils";
import { useRemaining, timeLabel } from "../assessmentTime";
import { type View, type Save, useDraft } from "./shared";

type Session = View["mocks"][number];
type Profile = { role: string; company: string; sections: Part[] };
export function SessionClock({
  current,
  now,
}: {
  current?: { end?: string; closed?: string };
  now: number;
}) {
  const remaining = useRemaining(
    now,
    current?.end ? Date.parse(current.end) : undefined,
    !!current?.closed,
  );
  return current?.end && !current.closed ? (
    <p>
      <a href="#career/assessments">Session budget</a> ·{" "}
      <strong role="timer">
        {remaining ? timeLabel(remaining) : "Over time · practice"}
      </strong>{" "}
      · Includes breaks and review
    </p>
  ) : null;
}
export function LabSessionClock() {
  const [clock, set] = useState<{ end?: string; serverNow: number }>();
  useEffect(() => {
    void api<{ end?: string; serverNow: number }>(
      "/api/career/assessment-clock",
    )
      .then(set)
      .catch(() => set(undefined));
  }, []);
  return clock ? <SessionClock current={clock} now={clock.serverNow} /> : null;
}
function Guide() {
  const [choice, set] = useState("");
  return (
    <details>
      <summary>Guided preparation · Practice a handoff</summary>
      <p>
        A partner says an import lost data. A graph shows storage pressure. The
        support shift ends in six minutes. No one has reconciled the source
        file. Which piece of evidence would you request first?
      </p>
      <div className="career-buttons">
        {[
          "Size of the storage fleet",
          "Redacted source and accepted IDs",
          "Last developer to merge",
        ].map((x, i) => (
          <button
            key={x}
            onClick={() =>
              set(
                [
                  "Capacity is a clue. Can it tell you which records are absent?",
                  "Compare the same batch at the same cutoff. Separate rejects and pending work before calling it loss.",
                  "A nearby change may matter. Blame cannot establish impact.",
                ][i],
              )
            }
          >
            {x}
          </button>
        ))}
      </div>
      <p role="status">{choice}</p>
      {choice && (
        <>
          <p>
            One defensible update — “One import is disputed. Please pause replay
            to avoid duplicates. I’ll compare accepted and rejected IDs. Can the
            incoming lead own the next update in five minutes and confirm
            receipt?” If impact is spreading, escalate in parallel. Challenge
            your plan with a delayed queue.
          </p>
          <p>
            For a 15-minute section spend 2 minutes framing the decision, 7
            testing a rival explanation, 4 on a safe action and 2 checking units
            and communicating uncertainty. For external work reserve the last
            quarter for boundary tests and a handoff.
          </p>
        </>
      )}
      <a href="#engineering?path=investigation">Guided investigations</a> ·{" "}
      <a href="#career/interviews">Guided coding rehearsals</a>
    </details>
  );
}
function Builder({ v, save }: { v: View; save: Save }) {
  const records = v.items.filter((i) => !i.archived),
    target = records.find((i) => i.kind === "profile")?.values;
  const [form, edit, clear] = useDraft<Profile>("assessment-1", {
    role: target?.["Role template"] || "Software Engineer",
    company: "",
    sections: [],
  });
  const { role, company, sections } = form;
  const projects = records.filter(i => i.kind === "project");
  const [project, link] = useState("");
  const [key, choose] = useState(""),
    [minutes, budget] = useState(30);
  const companyRecord = records.find(
    (i) =>
      i.kind === "company" &&
      i.values.Company === company.trim() &&
      company.trim(),
  );
  const subjects = Object.hasOwn(roles, role) ? roles[role] : [];
  const options = [
    ...v.assessmentOptions.map((a) => {
      const c = v.concepts.find((c) => c.id === a.topic);
      const focus = companyRecord?.values["Focus skill"] === a.topic;
      const reason =
        a.available === "return"
          ? "Scheduled retest"
          : focus
            ? "Saved focus"
            : c?.concern
              ? "Knowledge review · " + c.concern
              : subjects.includes(a.topic.split(":")[0])
                ? "Role subject"
                : "Explore";
      return {
        key: a.key,
        stage: a.available,
        title: a.path,
        status: a.status,
        reason,
        rank:
          a.available === "return"
            ? 4
            : focus
              ? 3
              : c?.concern
                ? 2
                : subjects.includes(a.topic.split(":")[0])
                  ? 1
                  : 0,
      };
    }),
    ...v.defenseCases.map(x => ({
      key: "decision/" + x.key,
      stage: "decision" as const,
      title: x.area,
      status: v.rounds.some(r => r.defense && !r.defense.external && r.ids[0] === x.key)
        ? "Repeat practice" : "Decision",
      rank: 0,
      reason: "15 min · explanation ungraded",
    })),
    ...v.externalCases.map((x) => ({
      key: x.key,
      stage: "external" as const,
      title: x.area,
      status: v.rounds.some((r) => r.defense?.external && r.ids.includes(x.key))
        ? "Repeat practice"
        : "External IDE",
      rank: 0,
      reason: x.mode,
    })),
  ].sort((a, b) => b.rank - a.rank);
  const info = (k: string) => options.find((a) => a.key === k);
  const pick = info(key);
  const total = sections.reduce((n, x) => n + x.minutes, 0);
  const eligible = sections.every((p) => info(p.key)?.stage === p.stage && (!p.project || projects.some(i=>i.id===p.project)));
  return (
    <section className="career-lead">
      <h2>Build a rehearsal</h2>
      <p>
        Choose one section for practice or mix up to six in order. Role
        subjects, saved company focus, Knowledge concerns and due returns guide
        the list. These private labels imply no employer endorsement. Setup
        stays on this device until start.
      </p>
      <div className="career-grid">
        <label>
          Target role
          <input
            maxLength={80}
            list="mock-roles"
            value={role}
            onChange={(e) => edit({ ...form, role: e.target.value })}
          />
        </label>
        <datalist id="mock-roles">
          {Object.keys(roles).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </datalist>
        <label>
          Company alias (optional)
          <input
            maxLength={80}
            list="mock-companies"
            value={company}
            onChange={(e) => edit({ ...form, company: e.target.value })}
          />
        </label>
        <datalist id="mock-companies">
          {records
            .filter((i) => i.values.Company)
            .map((i) => (
              <option key={i.id}>{i.values.Company}</option>
            ))}
        </datalist>
      </div>
      <label>
        Section
        <select value={key} onChange={(e) => choose(e.target.value)}>
          <option value="">Choose an exercise</option>
          {options.map((a) => (
            <option
              key={a.key}
              value={a.key}
              disabled={!a.stage || sections.some((p) => p.key === a.key)}
            >
              {a.title} · {a.status} · {a.reason}
            </option>
          ))}
        </select>
      </label>
      {pick?.stage === "decision" && projects.length > 0 && (
        <label>Decision project
          <select aria-label="Decision project" value={project} onChange={e=>link(e.target.value)}>
            <option value="">No project</option>
            {projects.map(i=><option key={i.id} value={i.id}>{i.values.Name}</option>)}
          </select>
        </label>
      )}
      {pick?.stage === "external" && (
        <label>
          External minutes
          <select
            value={minutes}
            onChange={(e) => budget(Number(e.target.value))}
          >
            {[15, 30, 45, 60, 90, 120].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      <button
        disabled={!pick?.stage || sections.length >= 6}
        onClick={() => {
          if (pick?.stage) {
            edit({
              ...form,
              sections: [
                ...sections,
                {
                  key,
                  stage: pick.stage,
                  ...(pick.stage === "decision" && project ? {project} : {}),
                  minutes: pick.stage === "external" ? minutes : 15,
                },
              ],
            });
            choose("");
          }
        }}
      >
        Add section
      </button>
      <ol>
        {sections.map((p, i) => (
          <li key={p.key}>
            {p.project && (projects.find(i=>i.id===p.project)?.values.Name ?? "Unavailable project") + " · "}
            {info(p.key)?.title} · {p.minutes} min · {info(p.key)?.status}{" "}
            <button
              aria-label={"Remove section " + (i + 1)}
              onClick={() =>
                edit({
                  ...form,
                  sections: sections.filter((s) => s.key !== p.key),
                })
              }
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      {!eligible && (
        <p role="alert">
          Remove unavailable sections. Opened cases stay in Engineering Lab
          until a changed case is due.
        </p>
      )}
      <p>
        {total} / 240 minutes · The overall clock starts when you press Start.
        Each investigation starts at Begin investigation. Decision and external clocks start
        at launch. Overtime is practice. Only use synthetic material in your own
        IDE.
      </p>
      <button
        disabled={!role.trim() || !total || total > 240 || !eligible}
        onClick={async () => {
          if (
            await save("mock", {
              op: "start",
              edition: 1,
              role: role.trim(),
              company: company.trim(),
              sections,
            })
          )
            clear();
        }}
      >
        Start session
      </button>
      {v.mocks.length > 0 && (
        <details>
          <summary>Reuse a profile</summary>
          <p>
            Replace this draft with a prior mix. Only eligible stages carry
            over. Repeated coding prompts count as practice.
          </p>
          {v.mocks
            .slice()
            .reverse()
            .map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  choose("");
                  edit({
                    role: m.role,
                    company: m.company,
                    sections: m.sections.flatMap(({ key, minutes }) => {
                      const stage = info(key)?.stage;
                      return stage ? [{ key, stage, minutes }] : [];
                    }),
                  });
                }}
              >
                Reuse {m.role} · {m.company} ·{" "}
                {new Date(m.start).toLocaleString()}
              </button>
            ))}
        </details>
      )}
    </section>
  );
}

function Review({ m, v, save }: { m: Session; v: View; save: Save }) {
  const next = m.sections.findIndex((p) => !p.completed);
  const [confirm, ask] = useState(false);
  const plan = new Map<string, string[]>();
  for (const p of m.sections) {
    if (!p.completed && !m.closed) continue;
    const concept = v.concepts.find((c) => c.id === p.topic);
    const target = concept?.remediation?.target || p.topic;
    const steps = plan.get(target) ?? [];
    if (!p.completed)
      steps.push(
        "Unassessed. Resume source practice or choose a fresh section.",
      );
    else {
      steps.push(...p.repairs);
      if (p.late)
        steps.push(
          "Repeat a shorter section. Reserve the last two minutes for checks.",
        );
      if (p.exposed || p.assisted)
        steps.push("Explain without notes, then use an unseen variant.");
      if (p.confidence === "Low")
        steps.push(
          "Reconstruct the decision from memory and compare it to the evidence.",
        );
      if (p.inspection !== undefined && p.inspection > 5 * 60000)
        steps.push(
          "More than five minutes passed before inspection. Time-box the initial hypothesis to two minutes and compare one rival.",
        );
      if (
        p.stage === "initial" &&
        v.assessmentOptions.find((a) => a.key === p.key)?.status ===
          "Schedule from review"
      )
        steps.push("Schedule the changed case from your investigation review.");
      if (p.stage === "return")
        steps.push("Explain one condition that would reverse your decision.");
      if (p.stage === "external")
        steps.push(
          "Have a reviewer rerun a boundary test in the external IDE.",
        );
    }
    if (concept?.remediation) steps.push(concept.remediation.reason);
    plan.set(target, steps);
  }
  return (
    <>
      <h3>
        {m.role} {m.company && "· " + m.company}
      </h3>
      <p>
        {new Date(m.start).toLocaleString()} ·{" "}
        {m.sections.filter((p) => p.completed).length} of {m.sections.length}{" "}
        finished{" "}
        {m.closed &&
          "· " +
            timeLabel(Date.parse(m.closed) - Date.parse(m.start)) +
            " elapsed"}
      </p>
      {!m.closed && (
        <SessionClock key={v.serverNow} current={m} now={v.serverNow} />
      )}
      <ol>
        {m.sections.map((p, i) => (
          <li key={p.key}>
            <strong>{p.title}</strong> · {p.minutes} min ·{" "}
            {p.stage === "return"
              ? "Changed retest"
              : p.stage === "external"
                ? "External rehearsal"
                : p.stage === "decision" ? "Decision rehearsal" : "Initial case"}
            {!p.completed && p.exposed && " · Repeat practice"}
            {p.completed ? (
              <>
                <p>
                  {timeLabel(Date.parse(p.completed) - Date.parse(p.opened))} in
                  section · {p.late ? "Over time · practice" : "Within budget"}{" "}
                  · {p.assisted ? "Assisted" : "No help recorded"}
                  {p.exposed && " · Prior exposure"}{" "}
                  {p.confidence && "· Confidence " + p.confidence}
                </p>
                {p.checks.length > 0 && (
                  <p>
                    {p.checks.filter(Boolean).length} / {p.checks.length} fixed
                    checks ·{" "}
                    {p.checks[0] ? "Finding supported" : "Revisit finding"} ·{" "}
                    {p.checks[1]
                      ? "Measurement matches"
                      : "Recheck measurement"}{" "}
                    · Evidence opened after {timeLabel(p.inspection ?? 0)}
                  </p>
                )}
                <p>{p.notes}</p>
                {p.repairs.map((x) => (
                  <p key={x}>{x}</p>
                ))}
              </>
            ) : m.closed ? (
              <p>Unassessed at close</p>
            ) : i !== next ? (
              <p>Waiting for previous section</p>
            ) : !p.launch ? (
              <p>
                <button
                  onClick={() =>
                    save("mock", { op: "launch", id: m.id, index: i })
                  }
                >
                  Launch next section
                </button>
              </p>
            ) : null}
            {p.launch && (!m.closed || p.completed) && (
              <p>
                <a
                  href={
                    p.round
                      ? "#career/interviews"
                      : "#engineering/" +
                        p.key +
                        (p.stage === "return" ? "/return" : "")
                  }
                  onClick={() => {
                    if (p.round) writeLocal(localKey("career-round"), p.round);
                  }}
                >
                  {p.completed ? "Review source" : "Open section"}
                </a>
              </p>
            )}
          </li>
        ))}
      </ol>
      {!m.closed &&
        (next < 0 || confirm ? (
          <>
            <p>
              Closing freezes this summary. Unfinished sections remain separate
              practice and their timers continue.
            </p>
            <button onClick={() => save("mock", { op: "close", id: m.id })}>
              Close session
            </button>
            {next >= 0 && (
              <button onClick={() => ask(false)}>Keep working</button>
            )}
          </>
        ) : (
          <button onClick={() => ask(true)}>End early</button>
        ))}
      {plan.size > 0 && (
        <>
          <h3>Preparation plan</h3>
          {[...plan].map(([id, steps]) => (
            <div key={id}>
              <a href={"#knowledge/" + id}>
                {v.concepts.find((c) => c.id === id)?.name ?? id}
              </a>
              <ul>
                {[...new Set(steps)].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
          <p>
            Recommendations reflect current Knowledge evidence. Self-review your
            first response. Which clue changed your hypothesis? What would you
            delegate? Ask a human to challenge your trade-off and message. Free
            text is ungraded. External implementation is self-reported. Check
            counts measure only fixed answers.
          </p>
          <div className="career-buttons">
            <a href="#tutor">Study tutor</a>
            <a href="#revision">Revision</a>
            <a href="#career/mission">Career mission control</a>
          </div>
        </>
      )}
    </>
  );
}
export function Assessments({ v, save }: { v: View; save: Save }) {
  const current = v.mocks.at(-1);
  return (
    <div className="elab mock-desk">
      <p>
        Synthetic company-style practice · No official questions, employer
        scores or hiring predictions.
      </p>
      {current && !current.closed ? (
        <section className="career-lead">
          <h2>Session in progress</h2>
          <Review key={current.id} v={v} m={current} save={save} />
        </section>
      ) : (
        <>
          <Guide />
          <Builder v={v} save={save} />
        </>
      )}
      {v.mocks
        .filter((m) => m.closed)
        .reverse()
        .map((m) => (
          <details key={m.id}>
            <summary>
              Debrief · {m.role} · {new Date(m.start).toLocaleString()}
            </summary>
            <Review v={v} m={m} save={save} />
          </details>
        ))}
    </div>
  );
}
