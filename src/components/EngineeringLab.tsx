import {LabSessionClock} from "./career/Assessments";

import { GuidedWalk, EvidenceBoard, InvestigationClock } from "./Investigation";
import { useEffect, useState, useRef } from "react";
import { api, ApiError } from "../utils/storageUtils";
import { readLocal, writeLocal, draftSlot } from "../utils/drafts";
import {
  fields,
  journalFields,
  workIds,
  empty,
  validAnswer,
  validJournal,
  type Practice,
  validPractice,
  practiceLimit,
  type Answer,
  type Journal,
  type Stage,
} from "../api/engineering/contract";
import type { View, Summary } from "../api/engineering/service";
import "./engineering-lab.css";

const root = "/api/engineering";
const href = (id: string, second = false) =>
  "#engineering/" + id + (second ? "/return" : "");
const concept = (id: string) => (
  <a key={id} href={"#knowledge/" + id}>
    {id.split(":")[1].replaceAll("-", " ")}
  </a>
);
const due = (l: Summary) =>
  !!l.due && Date.parse(l.due) <= Date.now() && !l.done;
const stamp = (at: string) =>
  new Date(at).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
function status(l: Summary) {
  return due(l)
    ? "Return ready"
    : l.done
      ? "Both cases reviewed"
      : l.due
        ? "Return · " + stamp(l.due)
        : l.submitted
          ? "Review saved"
          : l.started
            ? "In progress"
            : "New";
}
export default function EngineeringLab({ refresh }: { refresh: number }) {
  const [hash, change] = useState(location.hash);
  useEffect(() => {
    const go = () => {
      change(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const [path, q] = hash.split("?"),
    [, id, step] = path.split("/");
  return (
    <section className="elab" aria-label="Software engineering lab">
      <nav aria-label="Engineering navigation">
        <a href="#engineering">All investigations</a><a href="#career/assessments">Assessment sessions</a>
        <a href="#engineering?path=investigation">Company assessment lab</a>
        <a href="#engineering?path=production">Production engineering</a>
        <a href="#knowledge">Knowledge map</a>
        <a href="#tutor">Study tutor</a>
        <a href="#revision">Revision</a>
      </nav>
      {id && <LabSessionClock key={hash}/>}
      {id ? (
        <Reader
          key={hash + refresh}
          id={id}
          stage={step === "return" ? "return" : "initial"}
        />
      ) : (
        <Library
          key={hash + refresh}
          assessment={new URLSearchParams(q).get("path") === "investigation"}
          production={new URLSearchParams(q).get("path") === "production"}
          filter={new URLSearchParams(q).get("resume") ?? ""}
        />
      )}
    </section>
  );
}
function Library({
  filter,
  assessment,
  production,
}: {
  filter: string;
  production: boolean;
  assessment: boolean;
}) {
  const [rows, set] = useState<Summary[]>(),
    [error, fail] = useState(""),
    [retry, reload] = useState(0);
  const [workMode, chooseWork] = useState(false);
  const [path, setPath] = useState(
      assessment ? "investigation" : production ? "production" : "",
    ),
    [level, setLevel] = useState(""),
    [minutes, setTime] = useState(""),
    [progress, setProgress] = useState(filter),
    [text, find] = useState("");
  useEffect(() => {
    const c = new AbortController();
    api<Summary[]>(root, { signal: c.signal })
      .then(set)
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      });
    return () => c.abort();
  }, [retry]);
  if (error)
    return (
      <p role="alert">
        {error}{" "}
        <button
          onClick={() => {
            fail("");
            reload(retry + 1);
          }}
        >
          Retry list
        </button>
      </p>
    );
  if (!rows) return <p role="status">Loading investigations…</p>;
  const score = (l: Summary) =>
    due(l) ? 0 : l.started && !l.submitted ? 1 : !l.started ? 2 : 3;
  const visible = rows
    .filter(
      (l) =>
        (!path ||
          (path === "investigation" &&
            l.investigation &&
            (!workMode || workIds.some((k) => k === l.id))) ||
          l.path === path ||
          (path === "production" && l.production)) &&
        (!level || l.level === level) &&
        (!minutes || l.minutes <= Number(minutes)) &&
        (!progress ||
          (progress === "due" ? due(l) : l.started && !l.submitted)) &&
        [l.title, l.path, l.goal, l.skill, ...l.requires]
          .join(" ")
          .replaceAll("-", " ")
          .toLowerCase()
          .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) => score(a) - score(b));
  return (
    <>
      {path === "investigation" ? (
        <>
          <GuidedWalk
            key={String(workMode)}
            work={workMode}
            choose={chooseWork}
          />
          <h2 id="inv-list" tabIndex={-1}>
            Timed investigations
          </h2>
          <p>
            Pick a track. The clock starts only on Begin investigation. You can
            submit late for practice. The changed case stays private until you
            schedule it and three days pass.
          </p>
        </>
      ) : (
        <header className="el-lead">
          <small>Service change · Lending API</small>
          <h2>
            {path === "production"
              ? "Production engineering"
              : "The lending desk"}
          </h2>
          <p>
            {path === "production"
              ? "Follow the release from container readiness to mixed versions, event delivery and overload."
              : "Investigate a request, review a change or trace a slow report."}{" "}
            Predict the result before comparing your reasoning. Take the repair
            into your own editor.{" "}
            <a href="#engineering?path=investigation">
              Learn how to investigate a failure
            </a>
          </p>
          <p>
            {rows.filter((l) => path !== "production" || l.production).length}{" "}
            fictional incidents · Simulated evidence · Check each time estimate
            before starting
          </p>
        </header>
      )}
      <div className="el-filters">
        <label>
          Find a skill
          <input
            type="search"
            value={text}
            onChange={(e) => find(e.target.value)}
            placeholder="Try transactions"
          />
        </label>
        <label>
          Learning path
          <select value={path} onChange={(e) => setPath(e.target.value)}>
            <option value="">All paths</option>
            <option value="investigation">Company assessment lab</option>
            <option value="production">Production engineering</option>
            {rows.map((l) => (
              <option key={l.id}>{l.path}</option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All levels</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label>
          Full case
          <select value={minutes} onChange={(e) => setTime(e.target.value)}>
            <option value="">Any length</option>
            {[15, 20, 25].map((n) => (
              <option key={n} value={n}>
                Up to {n} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Progress
          <select
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
          >
            <option value="">All cases</option>
            <option value="unfinished">Unfinished</option>
            <option value="due">Due returns</option>
          </select>
        </label>
      </div>
      {!visible.length && (
        <p role="status">
          No cases match these filters.{" "}
          <button
            onClick={() => {
              setTime("");
              find("");
              setProgress("");
              setPath("");
              setLevel("");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
      <div className="el-grid">
        {visible.map((l, i) => (
          <article key={l.id}>
            <div className="el-row">
              <small>{l.path}</small>
              <span>
                {i === 0 && score(l) < 3 ? "Suggested · " : ""}
                {status(l)}
              </span>
            </div>
            <h3>
              <a href={href(l.id, due(l))}>{l.title}</a>
            </h3>
            <p>{l.goal}</p>
            <p>
              {l.level} · {l.minutes} min
            </p>
            <details>
              <summary>Prerequisites</summary>
              <div className="el-row">{l.requires.map(concept)}</div>
            </details>
            <div className="el-row">
              <a className="el-link" href={href(l.id, due(l))}>
                {due(l)
                  ? "Try changed case"
                  : l.submitted
                    ? "Review & implement"
                    : l.started
                      ? "Resume investigation"
                      : "Open brief"}{" "}
                →
              </a>
              {(l.done || due(l)) && (
                <a href={href(l.id, !due(l))}>
                  {l.done ? "View return" : "Original review"}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function Reader({ id, stage }: { id: string; stage: Stage }) {
  const [saved, set] = useState<View>(),
    [error, fail] = useState(""),
    [retry, reload] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    api<View>(root + "/" + encodeURIComponent(id) + "/" + stage, {
      signal: c.signal,
    })
      .then(set)
      .catch((e) => {
        if (!c.signal.aborted)
          fail(
            e instanceof ApiError && e.status === 404
              ? "This case is unavailable or the return is not due yet."
              : e.message,
          );
      });
    return () => c.abort();
  }, [id, stage, retry]);
  if (error)
    return (
      <p role="alert">
        {error}{" "}
        <button
          onClick={() => {
            fail("");
            reload(retry + 1);
          }}
        >
          Retry case
        </button>
      </p>
    );
  return saved ? (
    <Desk
      initial={saved}
      reload={() => {
        set(undefined);
        reload(retry + 1);
      }}
    />
  ) : (
    <p role="status">Opening case…</p>
  );
}
const journalLabels: Record<keyof Journal, string> = {
  implementation: "Implementation notes",
  repo: "Repository URL (HTTPS, optional)",
  results: "Test results",
  artifact: "Screenshot or evidence reference",
  decision: "Engineering decision",
  observed: "Observed behavior",
  lesson: "Lessons learned",
  interview: "Interview rehearsal",
};
const prompts: Record<keyof Answer, string> = {
  hypothesis: "Initial hypothesis",
  diagnosis: "Diagnosis",
  evidence: "Supporting evidence",
  correction: "Proposed correction",
  tradeoff: "Reasoning and alternative",
  test: "Regression test",
  first: "First prediction",
  second: "Second prediction",
  confidence: "Confidence",
  help: "Outside help",
};
type Command = {
  stage: Stage;
  revision: string | null;
  operation: string;
  action: string;
  value?: Answer | Journal | Practice;
};
type Draft = {
  revision: string | null;
  answer: Answer;
  journal: Journal;
  retryAnswer?: Practice;
  pending?: Command;
};
function Timeline({
  timeline,
}: {
  timeline: NonNullable<NonNullable<View["review"]>["timeline"]>;
}) {
  const [index, select] = useState(0);
  const frame = timeline.frames[index];
  return (
    <section className="el-experiment" aria-label="Failure timeline">
      <h4>Replay the incident</h4>
      <p>Simulated state after each step</p>
      <div className="el-track">
        {timeline.frames.map(([name], i) => (
          <button
            key={name}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <ol className="el-lanes" aria-live="polite" aria-atomic="true">
        {timeline.lanes.map((name, i) => (
          <li key={name}>
            <small>{name}</small>
            <strong>{frame[i + 1]}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Experiment({
  model,
  sequence,
}: {
  sequence: boolean;
  model: NonNullable<View["review"]>["experiment"];
}) {
  const [index, select] = useState(0);
  const current = model.values[index];
  return (
    <section className="el-experiment" aria-label="Controlled comparison">
      <h4>Change one condition</h4>
      <p>
        Simulated comparison · Try a different input and check which result
        changes.
      </p>
      {sequence ? (
        <strong>{model.name}</strong>
      ) : (
        <label>
          {model.name}
          <select
            value={index}
            onChange={(ev) => select(Number(ev.target.value))}
          >
            {model.values.map(([label], i) => (
              <option value={i} key={label}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {sequence && (
        <div className="el-track" role="group" aria-label="Comparison steps">
          {model.values.map(([label], i) => (
            <button
              key={label}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              {i + 1} · {label}
            </button>
          ))}
        </div>
      )}
      <div className="el-grid" aria-live="polite">
        {model.labels.map((name, i) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{current[i + 1]}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
function Desk({ initial, reload }: { initial: View; reload: () => void }) {
  const [v, set] = useState(initial);
  const slot = draftSlot("engineering-v1/" + v.id + "/" + v.stage);
  const [local, cache] = useState(() => readLocal<Draft>(slot));
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState("");
  const [warning, warn] = useState(false);
  const focus = useRef<HTMLHeadingElement>(null);
  const pending = local?.pending;
  const stale =
    local && local.revision !== v.revision && pending?.operation !== v.revision;
  const a = v.review
    ? v.entry!.answer!
    : (local?.answer ?? v.entry?.answer ?? empty(fields));
  const j = local?.journal ?? v.external?.journal ?? empty(journalFields);
  const retryAnswer = local?.retryAnswer ?? {
    first: "",
    second: "",
    confidence: "",
  };
  const step = v.stage;
  const e = v.entry,
    t = v.task,
    r = v.review;
  const judgment = v.id==="align"||v.id==="escalate";
  const work = workIds.some((id) => id === v.id);
  const disabled = busy || !!pending || !!stale;
  function remember(d?: Draft) {
    cache(d);
    warn(!writeLocal(slot, d));
  }
  function edit(
    answer: Answer,
    journal: Journal,
    practice = local?.retryAnswer,
  ) {
    remember({ revision: v.revision, answer, journal, retryAnswer: practice });
    fail("");
    say("Draft on this device. Save to sync across devices.");
  }
  async function save(action: string, value?: Answer | Journal | Practice) {
    if (busy || stale) return;
    const cmd = pending ?? {
      action,
      stage: step,
      revision: v.revision,
      operation: crypto.randomUUID(),
      value,
    };
    remember({
      revision: cmd.revision,
      answer: a,
      journal: j,
      retryAnswer: local?.retryAnswer,
      pending: cmd,
    });
    wait(true);
    fail("");
    say("");
    try {
      const next = await api<View>(root + "/" + v.id, {
        method: "POST",
        body: JSON.stringify(cmd),
      });
      set(next);
      if (
        local &&
        (["hint", "inspect", "schedule", "practice"].includes(cmd.action) ||
          (cmd.action === "journal" && local.retryAnswer))
      ) {
        remember({
          answer: a,
          journal: j,
          revision: next.revision,
          retryAnswer:
            cmd.action === "practice" ? undefined : local.retryAnswer,
        });
      } else remember();
      say(
        cmd.action === "draft"
          ? "Draft saved"
          : cmd.action === "journal"
            ? "Work record saved"
            : "Progress saved",
      );
      if (cmd.action === "inspect" && next.task?.board)
        requestAnimationFrame(() =>
          document.getElementById("inv-board")?.focus(),
        );
      if (["open", "submit"].includes(cmd.action))
        requestAnimationFrame(() => focus.current?.focus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        remember({
          revision: cmd.revision,
          answer: a,
          journal: j,
          retryAnswer: local?.retryAnswer,
        });
        fail(err.message);
      } else
        fail(
          "Save not confirmed. Retry the same operation after reconnecting.",
        );
    } finally {
      wait(false);
    }
  }
  const answerField = (key: keyof Answer, placeholder: string) => (
    <label>
      {prompts[key]}
      <textarea
        rows={3}
        placeholder={placeholder}
        maxLength={1400}
        value={a[key]}
        onChange={(ev) => edit({ ...a, [key]: ev.target.value }, j)}
      />
    </label>
  );
  return (
    <>
      <header className="el-lead">
        <small>
          {v.path} · {step === "return" ? "Changed case" : v.level} ·{" "}
          {step === "return" ? 15 : v.minutes} min
        </small>
        <h2 ref={r ? undefined : focus} tabIndex={-1}>
          {t?.title ?? (step === "return" ? "A different failure" : v.title)}
        </h2>
        <p>{t?.brief ?? v.goal}</p>
        {v.investigation && (
          <p>
            Original synthetic assessment · 15 minutes including interruptions.
            Late responses stay available as practice.{" "}
            <a href="#engineering?path=investigation">Guided examples</a>
          </p>
        )}
        <div className="el-row">Foundations {v.requires.map(concept)}</div>
        {!e && (
          <p>
            {v.investigation
              ? "Decide when you are ready to start."
              : "Start with a five-minute diagnosis."}{" "}
            Save a draft at any time. A hint marks this attempt assisted.
          </p>
        )}
      </header>
      {v.clock && e && (
        <InvestigationClock
          clock={v.clock}
          opened={e.opened}
          submitted={e.submitted}
          navigable={!!t?.board}
        />
      )}
      {(notice || busy) && <p role="status">{busy ? "Saving…" : notice}</p>}
      {warning && (
        <p role="alert">
          Device storage is unavailable. Keep this page open until the server
          confirms your work.
        </p>
      )}
      {error && (
        <p role="alert">
          {error} <button onClick={reload}>Reload saved work</button>
        </p>
      )}
      {pending && !busy && !stale && (
        <button onClick={() => save(pending.action)}>Retry save</button>
      )}
      {stale && (
        <article role="alert">
          <h3>Another save arrived first</h3>
          <p>
            Compare before continuing. The saved first response stays locked.
          </p>
          <details>
            <summary>Compare drafts</summary>
            <h4>Device</h4>
            <pre>
              {JSON.stringify(
                [local.answer, local.journal, local.retryAnswer],
                null,
                2,
              )}
            </pre>
            <h4>Server</h4>
            <pre>
              {JSON.stringify(
                [e?.answer, v.external?.journal, e?.practice],
                null,
                2,
              )}
            </pre>
          </details>
          <button
            onClick={() => {
              remember();
              fail("");
              say("Using saved work");
            }}
          >
            Use saved work
          </button>
          {(!r ||
            local.retryAnswer ||
            (local.journal !== undefined &&
              Object.values(local.journal).some(Boolean))) && (
            <button
              onClick={() => {
                remember({
                  ...local,
                  answer: a,
                  revision: v.revision,
                  pending: undefined,
                });
                fail("");
              }}
            >
              {r ? "Keep my work notes" : "Continue my draft"}
            </button>
          )}
        </article>
      )}
      {!e && (
        <button
          className="el-primary"
          disabled={disabled}
          onClick={() => save("open")}
        >
          Begin investigation
        </button>
      )}
      {e && t && (
        <>
          {t.board ? (
            <EvidenceBoard
              board={t.board}
              context={t.code}
              cite={
                r || disabled
                  ? undefined
                  : (s) => {
                      const evidence = [a.evidence, s]
                        .filter(Boolean)
                        .join("\n");
                      if (evidence.length > 1400) {
                        say(
                          "Evidence field full. Shorten your notes before citing.",
                        );
                        return;
                      }
                      if (a.evidence.split("\n").includes(s)) {
                        say("This citation is already in your draft.");
                        return;
                      }
                      edit({ ...a, evidence }, j);
                      say(
                        "Citation added to supporting evidence on this device. Save draft to sync.",
                      );
                    }
              }
            />
          ) : (
            <div className="el-grid el-evidence">
              <article>
                <small>
                  01 · {v.id === "merge" ? "Change set" : "Implementation"}
                </small>
                <pre>{t.code}</pre>
              </article>
              <article>
                <small>02 · Simulated evidence</small>
                {t.trace ? (
                  <pre>{t.trace}</pre>
                ) : (
                  <>
                    <p>
                      Identify the boundary you suspect. Predict what the trace
                      should show before opening it.
                    </p>
                    {!v.investigation && (
                      <button
                        disabled={disabled}
                        onClick={() => save("inspect")}
                      >
                        Inspect evidence
                      </button>
                    )}
                  </>
                )}
              </article>
            </div>
          )}
          {e.lead && <p className="el-note">Before inspection · {e.lead}</p>}
          {!r ? (
            <fieldset
              id="inv-notes"
              tabIndex={-1}
              disabled={disabled}
              className="el-form"
            >
              <legend>Investigation notes</legend>
              {judgment&&<p>Only the finding and calculation are checked. Write your first team update in the correction field. Name an owner and checkpoint, explain what can wait and invite dissent. Ask a person to review your tone and trade-offs.</p>}
              {v.investigation && !t.board && (
                <p>
                  {judgment?"Identify who is affected, who can decide and which evidence would change your priority.":"Start with the symptom and affected request. Name two competing causes. Predict what would rule one out."} Inspect evidence to preserve this initial idea separately. Use only synthetic details.
                </p>
              )}
              {answerField(
                "hypothesis",
                judgment?"Which priority seems urgent? What are you assuming?":work
                  ? "What is specified, what is ambiguous, and which file would you inspect first?"
                  : "What could explain the symptom?",
              )}
              {v.investigation && !t.board && (
                <button
                  className="el-primary"
                  onClick={() => save("inspect", a)}
                >
                  Inspect evidence
                </button>
              )}
              {t.probe && (
                <>
                  <div className="el-row">
                    <strong>Reconstruct the failure</strong>
                    {!e.hint ? (
                      <button onClick={() => save("hint")}>
                        Request hint · assisted
                      </button>
                    ) : (
                      <span>Assisted</span>
                    )}
                  </div>
                  {t.hint && <p className="el-note">{t.hint}</p>}
                  <div className="el-grid">
                    {(["first", "second"] as const).map((k, i) =>
                      k === "first" && t.board ? (
                        <div
                          key={k}
                          role="group"
                          aria-label={t.probe![i]}
                          className="inv-claim"
                        >
                          <strong>{t.probe![i]}</strong>
                          {t.board.claims.map((claim, n) => (
                            <button
                              key={claim}
                              aria-pressed={a.first === String(n + 1)}
                              onClick={() =>
                                edit({ ...a, first: String(n + 1) }, j)
                              }
                            >
                              {n + 1} · {claim}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <label key={k}>
                          {t.probe![i]}
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="Whole number"
                            maxLength={5}
                            value={a[k]}
                            onChange={(ev) => {
                              if (/^\d*$/.test(ev.target.value))
                                edit({ ...a, [k]: ev.target.value }, j);
                            }}
                          />
                        </label>
                      ),
                    )}
                  </div>
                  {answerField(
                    "diagnosis",
                    v.investigation
                      ? "Separate confirmed failure, supported inference and what remains unknown."
                      : v.id === "access"
                        ? "Which behavior blocks approval? Separate style concerns."
                        : "Which assumption failed, and where?",
                  )}
                  {answerField(
                    "evidence",
                    "Cite a trace entry or code path. What does it rule out?",
                  )}
                  {answerField(
                    "correction",
                    judgment?"Write the team update. Include the next owner, time and escalation trigger.":v.investigation
                      ? work
                        ? "Give a minimal implementation plan. Name the boundary to change, what stays compatible and what requires clarification."
                        : "Name the safest immediate mitigation, its risk and a durable correction. Which invariant must hold?"
                      : "What would you change? Which invariant should hold?",
                  )}
                  {answerField(
                    "tradeoff",
                    judgment?"Give another defensible decision. What would change your priority?":v.investigation
                      ? "Which rival diagnosis survives? What evidence eliminates another? Give the next discriminating check."
                      : "Defend the choice against another viable repair.",
                  )}
                  {answerField(
                    "test",
                    judgment?"How will you confirm ownership, completion and remaining risk?":"Give inputs, boundary, expected state and a failure that a mock could miss.",
                  )}
                  <div className="el-grid">
                    {(["confidence", "help"] as const).map((k) => (
                      <label key={k}>
                        {prompts[k]}
                        <select
                          value={a[k]}
                          onChange={(ev) =>
                            edit({ ...a, [k]: ev.target.value }, j)
                          }
                        >
                          <option value="">Choose…</option>
                          {(k === "confidence"
                            ? ["Low", "Medium", "High"]
                            : ["On my own", "With help"]
                          ).map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <p>
                    Complete every field to lock your first response and release
                    the review. Only the two predictions receive a fixed check.
                    Your explanation is for self-review.
                  </p>
                </>
              )}
              <div className="el-row">
                <button onClick={() => save("draft", a)}>Save draft</button>
                {t.trace && (
                  <button
                    className="el-primary"
                    disabled={!validAnswer(a, true)}
                    onClick={() => save("submit", a)}
                  >
                    Lock first response &amp; compare
                  </button>
                )}
              </div>
            </fieldset>
          ) : (
            <>
              <article className="el-review">
                <small>
                  03 · {r.assisted ? "Assisted" : "Unassisted"} ·{" "}
                  {step === "return" ? "Delayed case" : "First response"} ·{" "}
                  {a.confidence} confidence
                </small>
                <h3 ref={focus} tabIndex={-1}>
                  {r.matched ? "Both predictions matched" : "Recheck the trace"}
                </h3>
                {r.checks.map((ok, i) => (
                  <p key={i}>
                    <strong>{ok ? "Matched" : "Revisit"}</strong> ·{" "}
                    {t.probe![i]}
                    <br />
                    Your prediction {i ? a.second : a.first} · Reference{" "}
                    {r.expected[i]}
                    {i === 0 && t.board && (
                      <>
                        <br />
                        Your claim · {t.board.claims[Number(a.first) - 1]}
                        <br />
                        Supported · {t.board.claims[r.expected[0] - 1]}
                      </>
                    )}
                  </p>
                ))}
                <details>
                  <summary>Locked response · {stamp(e.submitted!)}</summary>
                  {fields.map((k) => (
                    <p key={k}>
                      <b>{prompts[k]}</b>
                      <br />
                      {a[k]}
                    </p>
                  ))}
                </details>
                {t.board && (
                  <>
                    <h4>Diagnostic debrief</h4>
                    <p>
                      {r.overtime
                        ? "Over time · practice. "
                        : r.assisted
                          ? "Assisted attempt. "
                          : "Within target. "}
                      Only the claim and numeric result were checked. A match
                      cannot establish the quality of your investigation.
                    </p>
                    {r.repair?.map(({ category, step }) => (
                      <p key={step}>
                        <strong>Review lens · {category}</strong> · {step}
                      </p>
                    ))}
                    <a
                      href={
                        "#theory/" +
                        v.skill.split(":")[0] +
                        "/" +
                        v.skill +
                        "/quick"
                      }
                    >
                      Review the concept in Theory Studio
                    </a>
                  </>
                )}
                <h4>Mechanism</h4>
                <p>{r.explanation}</p>
                {r.timeline && <Timeline timeline={r.timeline} />}
                <Experiment model={r.experiment} sequence={v.production} />
                <h4>Other defensible choices</h4>
                <p>{r.alternative}</p>
                <h4>Prove the fix</h4>
                <p>{r.verify}</p>
                <p className="el-note">
                  Compare your written reasoning yourself. These checks do not
                  verify a patch or grade your explanation.
                </p>
                <div className="el-row">
                  <a href={"#knowledge/" + v.skill}>Inspect concept evidence</a>
                  <a href={"#career/interviews/practice/" + v.skill}>
                    Interview practice
                  </a>
                </div>
              </article>
              <details className="el-practice">
                <summary>
                  Practice after feedback · {e.practice?.length ?? 0} saved
                </summary>
                <p>
                  This guided retry keeps your original response and confidence
                  locked. Save up to {practiceLimit} practice attempts per case.
                  Only your first predictions count toward concept evidence.
                </p>
                {e.practice?.map(({ at, response }, index) => (
                  <p key={index}>
                    {stamp(at)} · {response.first} / {response.second} ·{" "}
                    {response.confidence} confidence ·
                    {Number(response.first) === r.expected[0] &&
                    Number(response.second) === r.expected[1]
                      ? " Both matched"
                      : " Review the comparison"}
                  </p>
                ))}
                {(e.practice?.length ?? 0) < practiceLimit && (
                  <fieldset className="el-form" disabled={disabled}>
                    <legend>Guided retry</legend>
                    {t.board && (
                      <ol>
                        {t.board.claims.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ol>
                    )}
                    {(["first", "second"] as const).map((k, i) => (
                      <label key={k}>
                        Retry · {t.probe![i]}
                        <input
                          inputMode="numeric"
                          maxLength={5}
                          value={retryAnswer[k]}
                          onChange={(ev) =>
                            edit(a, j, { ...retryAnswer, [k]: ev.target.value })
                          }
                        />
                      </label>
                    ))}
                    <label>
                      Confidence after feedback
                      <select
                        value={retryAnswer.confidence}
                        onChange={(ev) =>
                          edit(a, j, {
                            ...retryAnswer,
                            confidence: ev.target.value,
                          })
                        }
                      >
                        <option value="">Choose…</option>
                        <option>Low</option>
                        <option>Medium</option>
                        <option>High</option>
                      </select>
                    </label>
                    <button
                      disabled={
                        !validPractice(retryAnswer) ||
                        (!!t.board && !/^[123]$/.test(retryAnswer.first))
                      }
                      onClick={() => save("practice", retryAnswer)}
                    >
                      Save guided retry
                    </button>
                  </fieldset>
                )}
              </details>
              <article>
                <h3>Explain the decision</h3>
                <p>{r.reflection}</p>
                <p>
                  Rehearse the cause, mechanism, alternative, regression test
                  and production impact in 90 seconds.
                </p>
                {step === "initial" ? (
                  !v.due ? (
                    <button
                      disabled={disabled}
                      onClick={() => save("schedule")}
                    >
                      Schedule changed case · 3 days after submission
                    </button>
                  ) : due(v) || v.done ? (
                    <a href={href(v.id, true)}>Open changed case</a>
                  ) : (
                    <p>Changed case available {stamp(v.due)}</p>
                  )
                ) : (
                  <a href={href(v.id)}>Back to original work record</a>
                )}
              </article>
              {v.external && (
                <article>
                  <h3>Implement outside CareerOS</h3>
                  <p>{v.external.assignment}</p>
                  {work && (
                    <div className="el-note">
                      <p>
                        For a project milestone, record the requirement, a
                        redacted diff and before/after test results in{" "}
                        <a href="#career/projects">Project Studio artifacts</a>.
                        For a separate timed repository change, open{" "}
                        <a href="#career/interviews">
                          Machine-coding rehearsal
                        </a>{" "}
                        and choose a repository brief under Round setup →
                        External coding rehearsal. Private notes stay here.
                      </p>
                    </div>
                  )}
                  <details>
                    <summary>Starter and verification instructions</summary>
                    <p>
                      {v.investigation ? (
                        "Use only a local scratch project and synthetic data."
                      ) : v.production ? (
                        "Use a local editor with synthetic inputs and no live endpoints. Java 21, Git or an empty disposable PostgreSQL 17 instance can support the exercise. Docker and a broker are optional."
                      ) : v.id === "client" ? (
                        "Use a local HTML file and browser developer tools. Copy scripts/lending-client.html to a scratch directory. Open the copy directly and use only fictional inputs."
                      ) : (
                        <>
                          Use Java 21 in a throwaway local project. For the
                          service use Spring Boot 3.5.8, JUnit and an empty
                          disposable PostgreSQL 17 database. For Git use a local
                          branch with no remote.
                        </>
                      )}{" "}
                      Never use personal records.
                    </p>
                    <pre>{v.external.starter}</pre>
                    <p>{r.verify}</p>
                    <p>
                      Capture a failure before changing the code. Run the same
                      test after your repair and record the actual observation,
                      including any remaining failures.
                    </p>
                  </details>
                  <fieldset className="el-form" disabled={disabled}>
                    <legend>Private work record · self-reported</legend>
                    <p>
                      Optional. Save references only, without credentials or
                      private data. CareerOS does not run code, fetch links or
                      certify results.
                    </p>
                    {journalFields.map((k) => (
                      <label key={k}>
                        {journalLabels[k]}
                        <textarea
                          rows={2}
                          value={j[k]}
                          maxLength={1400}
                          onChange={(ev) =>
                            edit(a, { ...j, [k]: ev.target.value })
                          }
                        />
                      </label>
                    ))}
                    {!validJournal(j) && (
                      <p role="alert">
                        Use a plain HTTPS repository address without
                        credentials, queries or fragments.
                      </p>
                    )}
                    <button
                      className="el-primary"
                      disabled={!validJournal(j)}
                      onClick={() => save("journal", j)}
                    >
                      Save work record
                    </button>
                    {v.external.recorded && (
                      <p>
                        Last recorded {stamp(v.external.recorded)} · Unverified
                      </p>
                    )}
                  </fieldset>
                </article>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
