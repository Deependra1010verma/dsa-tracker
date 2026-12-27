import { ProjectDefenseEvidence } from "./InterviewPreparation";
import {SqlLaunch} from "../postgres/Launch";
import {Coding} from "../code/Launch";
import { isCapstoneRound } from "../../api/career/contract";
import { Brief, ReportFields, WorkSummary, emptyWork } from "./External";
import { lazy,Suspense,useState, useRef, useEffect } from "react";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import type { Answer, DecisionDraft } from "../../api/career/contract";
import type { Save, View } from "./shared";

const InterviewEstimate=lazy(()=>import("../../theory/architecture/InterviewEstimate"));
type Trial = View["rounds"][number];
export function DefenseSetup({ v, save, project = "", previous, initial }: {
  v: View; save: Save; project?: string; previous?: string; initial?:string;
}) {
  const projects = v.items.filter(i => i.kind === "project" && !i.archived);
  const [linked, link] = useState(projects.some(i => i.id === project) ? project : "");
  const [key, choose] = useState(initial??v.defenseCases.find(c => c.key !== previous)!.key);
  const [minutes, time] = useState("0");
  const [guided, guide] = useState(false);
  const seen = v.rounds.some((r) => r.defense && r.ids[0] === key);
  return (
    <article className={previous ? undefined : "decision"}>
      <h3>Defend a decision</h3>
      <p>
        Make a choice, explain it aloud in English and respond to one changed
        constraint. Your choice selects a prepared follow-up. Writing and
        speaking are ungraded.
      </p>
      <div className="career-grid">
        <label>
          Decision case
          <select
            aria-label="Decision case"
            value={key}
            onChange={(e) => choose(e.target.value)}
          >
            {v.defenseCases.map((c) => (
              <option key={c.key} value={c.key}>
                {c.area}
              </option>
            ))}
          </select>
        </label>
        <label>
          Decision minutes
          <select
            aria-label="Decision minutes"
            value={minutes}
            onChange={(e) => time(e.target.value)}
          >
            {[0, 5, 10, 15, 20, 30].map((m) => (
              <option value={m} key={m}>
                {m || "Untimed"}
              </option>
            ))}
          </select>
        </label>
        {!!projects.length && <label>Private project for this decision
          <select aria-label="Private project for this decision" value={linked} onChange={e => link(e.target.value)}>
            <option value="">No project</option>
            {projects.map(i => <option key={i.id} value={i.id}>{i.values.Name}</option>)}
          </select>
        </label>}
      </div>
      <label>
        <input
          type="checkbox"
          checked={guided}
          onChange={(e) => guide(e.target.checked)}
        />
        Guided decision practice
      </label>
      {seen && (
        <p role="status">
          Retake · previous exposure counts even if the earlier round is open.
          Resume it below to keep your original attempt.
        </p>
      )}
      <div>
        <button
          onClick={() =>
            void save("defense", {
              op: "start",
              edition: 1,
              key,
              guided,
              minutes: +minutes,
              ...(linked ? { project: linked } : {}),
            })
          }
        >
          Start decision round
        </button>
      </div>
    </article>
  );
}

type Step = "first" | "run" | "follow" | "repair";
const slotFor = (id: string, step: Step) =>
  draftSlot("career/decision/" + id + "/" + step);
const same = (a: DecisionDraft, b: DecisionDraft) =>
  a.text === b.text &&
  a.choice === b.choice &&
  a.help === b.help &&
  JSON.stringify(a.work) === JSON.stringify(b.work) &&
  a.confidence === b.confidence;
function Summary({
  draft,
  choices,
}: {
  draft: DecisionDraft;
  choices: string[];
}) {
  return (
    <>
      <p>
        {choices[draft.choice]} · {draft.confidence}{" "}
        {draft.help ? "· With help" : ""}
        <br />
        {draft.text}
      </p>
      {draft.work && <WorkSummary w={draft.work} />}
    </>
  );
}
function Locked({
  v,
  r,
  step,
  a,
}: {
  v?: View;
  r: Trial;
  step: Step;
  a?: Answer;
}) {
  const slot = slotFor(r.id, step);
  const [copy, retain] = useState(() => readLocal<DecisionDraft>(slot));
  const current =
    a?.text ?? (step === "repair" ? r.defense?.repair?.text : undefined);
  const diff =
    copy &&
    (copy.text !== current ||
      (a &&
        (JSON.stringify(copy.work) !== JSON.stringify(a.work) ||
          copy.confidence !== a.confidence ||
          (step === "first" && copy.choice !== r.defense?.choice) ||
          (copy.help && !a.assisted))));
  return (
    <>
      {a && (
        <p>
          <strong>
            {step === "first"
              ? "First response"
              : step === "run"
                ? r.ids[0].startsWith("hld:")?"Original design":"Original implementation"
                : "Follow-up response"}{" "}
            · {a.confidence}
          </strong>
          <br />
          {a.text}
          <br />
          <small>
            {a.assisted
              ? "Assisted"
              : a.exposed
                ? "Exposed practice"
                : a.work
                  ? "No help reported"
                  : "Unaided"}
            {a.exposed && a.assisted ? " · previously exposed" : ""} ·{" "}
            {new Date(a.at).toLocaleString()} · writing ungraded
          </small>
        </p>
      )}
      {a?.work && !r.ids[0].startsWith("hld:") && <WorkSummary v={v} w={a.work} />}
      {diff && (
        <details open>
          <summary>Compare unsent device copy · {step}</summary>
          <Summary draft={copy} choices={r.decision!.choices} />
          <button
            onClick={() => {
              writeLocal(slot);
              retain(undefined);
            }}
          >
            Discard this device copy
          </button>
        </details>
      )}
    </>
  );
}
function Writer({
  v,
  r,
  save,
  step,
  expired,
}: {
  v: View;
  r: Trial;
  save: Save;
  step: Step;
  expired: boolean;
}) {
  const slot = slotFor(r.id, step),
    repair = step === "repair",
    c = r.decision!;
  const external = !!r.defense?.external;
  const design=external && r.ids[0].startsWith("hld:");
  const reporting = external && (step === "run" || step === "follow");
  const server = repair ? undefined : r.defense!.draft;
  const [local, set] = useState(() => readLocal<DecisionDraft>(slot));
  const [warning, warn] = useState(false);
  const base = server?.version ?? "";
  const synced = !!server && (!local || same(local, server));
  const conflict = !!local && !synced && local.version !== base;
  const current = local ??
    server ?? {
      text: "",
      choice: -1,
      confidence: "Unrated",
      help: false,
      version: base,
    };
  const { choice, confidence, text, help } = current;
  const work = current.work ?? emptyWork;
  function update(edit: Partial<DecisionDraft>) {
    const next = { ...current, version: base, ...edit };
    warn(!writeLocal(slot, next));
    set(next);
  }
  async function send(op: string) {
    const payload = repair
      ? { text }
      : {
          step,
          base,
          ...(op === "draft" || op === "submit"
            ? { text, confidence, choice, help, ...(reporting ? { work } : {}) }
            : {}),
        };
    if (
      (await save("defense", { op, round: r.id, ...payload })) &&
      ["submit", "repair", "draft"].includes(op)
    ) {
      writeLocal(slot);
      set(undefined);
    }
  }
  const revealed = r.reveals.includes(step);
  const hint = step !== "follow" ? c.hint : c.followHint;
  const label = design && !repair ? step==="first"?"Requirements and estimate":step==="run"?"API, data model and architecture":"Changed design and customer explanation":external
    ? repair
      ? "Failure, trade-off and next test"
      : step === "first"
        ? "Clarification, plan and edge cases"
        : step === "run"
          ? "Implementation and test observations"
          : "Changed implementation and regression tests"
    : repair
      ? "My revised explanation"
      : step === "first"
        ? "My reasoning"
        : "My response to the change";
  return (
    <>
      {conflict && (
        <div role="alert">
          <strong>The server draft changed. Compare before continuing.</strong>
          {server && <Summary draft={server} choices={c.choices} />}
          <button onClick={() => update({})}>Keep device version</button>
          <button
            onClick={() => {
              set(undefined);
              writeLocal(slot);
            }}
          >
            Use saved version
          </button>
        </div>
      )}
      {hint && (
        <p>
          <strong>Hint</strong> · {hint}
        </p>
      )}
      <fieldset disabled={conflict || expired}>
        <legend>
          {repair
            ? "Private reflection"
            : step === "first"
              ? "1 · Choose an approach"
              : step === "run"
                ? design?"2 · Defend the request path":"2 · Return from your IDE"
                : external
                  ? design?"3 · Respond to the change":"3 · Implement the change"
                  : "2 · Challenge your reasoning"}
        </legend>
        {design?<p>{step==="first"?"State assumptions, average and peak QPS, a customer promise and the first constraint.":step==="run"?"Name the key, trace one request, justify ownership and explain a failure. Reject one costlier alternative.":"Explain the change, failure recovery, cost and customer impact."}</p>:external && (
          <p>
            {repair
              ? "Explain one failure or remaining uncertainty aloud. Record what you would change and how to check it."
              : step === "first"
                ? "Clarify one assumption, choose a design and predict a boundary result. Lock your plan before coding."
                : "Run your checks. Summarize what changed, the test command or method, expected and actual results, and any untested behavior."}
          </p>
        )}
        {step === "first" &&
          c.choices.map((value, i) => (
            <label key={value}>
              <input
                type="radio"
                name="decision"
                checked={choice === i}
                onChange={() => update({ choice: i })}
              />
              {value}
            </label>
          ))}
        <label>
          {label}
          <textarea
            aria-label={label}
            maxLength={2400}
            value={text}
            onChange={(e) => update({ text: e.target.value })}
          />
        </label>
        {reporting && !design && (
          <ReportFields v={v} work={work} update={(w) => update({ work: w })} />
        )}
        {!repair && (
          <>
            <label>
              Confidence
              <select
                aria-label="Confidence"
                value={confidence}
                onChange={(e) => update({ confidence: e.target.value })}
              >
                {["Unrated", "Certain", "Uncertain"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={help}
                onChange={(e) => update({ help: e.target.checked })}
              />
              I used outside help
            </label>
          </>
        )}
        <p role="status">
          {warning
            ? "Storage unavailable. Keep this page open."
            : synced
              ? "Draft saved to workspace"
              : local
                ? "Device draft only"
                : "No draft yet"}
        </p>
        <div className="career-buttons">
          <button
            disabled={!text.trim() || (step === "first" && choice === -1)}
            onClick={() => void send(repair ? "repair" : "submit")}
          >
            {repair
              ? "Save reflection"
              : external
                ? step === "first"
                  ? "Lock plan"
                  : step === "run"
                    ? "Lock report and open change"
                    : "Lock changed report"
                : step === "first"
                  ? "Lock first response"
                  : "Lock follow-up"}
          </button>
          {!repair && (
            <>
              <button
                disabled={synced || !local}
                onClick={() => void send("draft")}
              >
                Save workspace draft
              </button>
              {!hint && !revealed && (
                <button onClick={() => void send("hint")}>Request hint</button>
              )}
              {!revealed && !isCapstoneRound(r) && (
                <button onClick={() => void send("reveal")}>
                  Reveal reference and mark exposure
                </button>
              )}
            </>
          )}
        </div>
      </fieldset>
      {!repair && (
        <p>
          {isCapstoneRound(r) ? "Hints count as help. Finish every stage to unlock the reference." : "Help and early references count for this and later answers."} Leave
          employer details out of your notes.
        </p>
      )}
    </>
  );
}

export function DefenseRound({
  v,
  r,
  save,
  expired,
}: {
  v: View;
  r: Trial;
  save: Save;
  expired: boolean;
}) {
  const d = r.defense!,
    c = r.decision!,
    result = c.debrief,
    key = r.ids[0],
    a = r.answers[key];
  const run = d.external?.run;
  const step = !a
    ? "first"
    : d.external && !run
      ? "run"
      : !d.follow
        ? "follow"
        : "done";
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!r.finished && step === "done") return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [step, r.finished]);
  return (
    <article className="decision">
      <small>
        {c.area} · v{d.edition} · {r.config.Guidance}
        {r.prior.length ? " · retake" : ""}
      </small>
      <h3 tabIndex={-1} ref={!a ? heading : null}>
        {c.stem}
      </h3>
      {r.project && <p>Private project · {v.items.find(i => i.id === r.project)?.values.Name}.
        Identify one relevant artifact and distinguish your contribution from the hypothetical scenario.</p>}
      {r.project && <ProjectDefenseEvidence project={r.project} stages={v.studios?.[r.project]?.stages??[]}/>}
      {d.external && <Brief r={r} />}
      {r.finished&&<SqlLaunch topic={key}/>}{a&&key.startsWith("frontend:")&&<Coding topic={key}/>}{d.external&&a&&key.startsWith("lld:")&&<Coding only={key==="lld:requirements"?"desk-kit":key==="lld:reservation"?"desk-hold":"desk-"+key.slice(4)}/>}
      {d.external && a && key.startsWith("hld:") && <Suspense fallback={null}><InterviewEstimate topic={key}/></Suspense>}
      {d.external && r.ids[0].startsWith("hld:")?<details><summary>Design rubric · self-review</summary>Mark each as justified, partial or missing. Cite an assumption with units, API and storage invariant, request path, bottleneck, failure drill, simpler alternative and customer impact. No design score.</details>:d.external && isCapstoneRound(r) && <details>
        <summary>Engineering rubric · self-review</summary>
        <p>For each dimension cite a test, diff or decision. Mark demonstrated, partial or missing. Record any gaps in your report or reflection.</p>
        <ul>
          <li>Correctness · Which invariant survives rejection, retries and concurrent calls?</li>
          <li>Maintainability · Can a reviewer locate each rule and understand failures?</li>
          <li>Extensibility · What changed when the new requirement arrived?</li>
          <li>Simplicity · Which speculative abstraction did you leave out?</li>
          <li>Testing · Show before and after results, failure injection and boundary cases.</li>
          <li>Reasoning · Defend the class relationships, costs and one rejected alternative.</li>
        </ul>
      </details>}
      {a && (
        <>
          <strong>{c.choices[d.choice!]}</strong>
          <Locked r={r} step="first" a={a} />
        </>
      )}
      {step === "run" && !r.finished && (
        <h3 tabIndex={-1} ref={heading}>
          {key.startsWith("lld:")?"Implement and test your design":"Implement and test outside CareerOS"}
        </h3>
      )}
      {run && <Locked v={v} r={r} step="run" a={run} />}
      {c.prompt && (
        <div role="status">
          <h3 tabIndex={-1} ref={!result ? heading : null}>
            Changed constraint
          </h3>
          <p>{c.prompt}</p>
          {r.project && <p>{key.startsWith("behavior:")
            ? "Who challenged your decision on this project? Explain what you changed and what evidence is missing."
            : "Which project component would change? Name a failing check and the observation that would reverse your decision."}</p>}
          {d.external && <Brief changed r={r} />}
          {!d.follow && !r.finished && (
            <p>
              Try a counterexample and explain the trade-off before locking your
              answer.
            </p>
          )}
        </div>
      )}
      {d.follow && <Locked v={v} r={r} a={d.follow} step="follow" />}
      {result && (
        <>
          <h3 tabIndex={-1} ref={heading}>
            {d.external && key.startsWith("hld:")?"System design debrief":d.external ? "External rehearsal debrief" : "Decision debrief"}
          </h3>
          <p>
            <strong>{result.verdict}</strong> ·{" "}
            {result.discussion ? "Discussion only" : "Fixed choice only"} ·
            writing ungraded
          </p>
          {d.external && (
            <p>
              Timed submissions ·{" "}
              {Math.round(
                (Date.parse((d.follow ?? run ?? a).at) - Date.parse(r.start)) /
                  1000,
              )}{" "}
              seconds from start to last locked response, including time away.{" "}
              {result.discussion?"Design choices and written work are ungraded.":"Only the plan choice has a fixed check."} Compare your actual
              behavior with the acceptance criteria. No external test or judge
              result was verified.
            </p>
          )}
          <p>{c.alternatives![d.choice!]}</p>
        </>
      )}
      {c.alternatives && (
        <details open={!r.finished || !a}>
          <summary>Compare approaches</summary>
          {c.choices.map((choice, i) => (
            <p key={choice}>
              <strong>{choice}</strong>
              <br />
              {c.alternatives![i]}
            </p>
          ))}
        </details>
      )}
      {c.comparison && (
        <p>
          <strong>One way to handle the change</strong>
          <br />
          {c.comparison}
        </p>
      )}
      {!r.finished && (
        <>
          {step !== "done" && (
            <Writer
              v={v}
              key={step}
              step={step}
              r={r}
              save={save}
              expired={expired}
            />
          )}
          {expired && (
            <p role="alert">Time elapsed. Unsubmitted work stays ungraded.</p>
          )}
          {step === "done" || expired ? (
            <p>Finish to release the private comparison.</p>
          ) : null}
          <button
            onClick={() =>
              void save("defense", {
                op: "finish",
                round: r.id,
                step,
                base: d.draft?.version ?? "",
              })
            }
          >
            {step === "done"
              ? "Finish and reveal debrief"
              : isCapstoneRound(r) ? "End without reference" : expired
                ? "Close expired round and reveal reference"
                : "End early and reveal reference"}
          </button>
        </>
      )}
      {r.finished && step !== "done" && (
        <>
          <p>Unanswered stage · no assessment</p>
          {d.draft && (
            <>
              <strong>Last workspace draft</strong>
              <Summary draft={d.draft} choices={c.choices} />
            </>
          )}
          <Locked step={step} r={r} />
        </>
      )}
      {c.reference && <details><summary>{r.ids[0].startsWith("hld:")?"Reference design · one approach":"Reference implementation · author-tested"}</summary>
          <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{c.reference}</pre>
        </details>}
      {result && (
        <div className="round-debrief">
          <h3>Five-minute rehearsal</h3>
          <p>
            {result.reasons} {result.repair}
          </p>
          <p>
            {result.pending
              ? "A review is due. Save a reflection here to close it. "
              : ""}
            A reflection records practice only.
          </p>
          {d.repair ? (
            <>
              <p>Reflection · {d.repair.text}</p>
              <Locked step="repair" r={r} />
            </>
          ) : (
            <Writer
              v={v}
              step="repair"
              key="repair"
              r={r}
              save={save}
              expired={false}
            />
          )}
          <div className="career-buttons">
            {result.pending && <a href={"#career/planner?task=defense/" + r.id}>Plan five minutes for this gap</a>}
            <a href={"#knowledge/" + key}>Concept evidence</a>
            <a href="#knowledge?filter=revision">Revision checks</a>
            <a href={"#tutor?skill="+encodeURIComponent(key)+"&round="+r.id}>Study Tutor</a>
            {(result.lab || key.startsWith("dsa:")) && <a href={result.lab ? "#engineering/" + result.lab : "#dsa/mixed"}>
              {result.lab ? "Related engineering lab" : "Mixed DSA practice"}
            </a>}
          </div>
          <details>
            <summary>Continue with another area</summary>
            <p>Start a separate timed or untimed round. Earlier deadlines and answers stay unchanged.</p>
            <DefenseSetup v={v} save={save} project={r.project} previous={key} />
          </details>
        </div>
      )}
    </article>
  );
}
