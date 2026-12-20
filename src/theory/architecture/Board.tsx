import { useState } from "react";
import { architectureFor } from "../../api/learning/architecture";
import { readBoard, parts, completeBoard, type Board } from "../../api/learning/board";
import type { SqlCard } from "../../api/learning/sql";
import { Estimate, Experiment } from "./Experiments";
import "./board.css";

const empty: Board = {
  nodes: [
    [1, "Client", "Client"],
    [2, "Service", "Service"],
  ],
  edges: [],
  notes: "",
  step: 0,
};
export default function Canvas({
  topic,
  card,
  raw,
  update,
  busy,
  save,
  local,
}: {
  topic: string;
  card: SqlCard;
  raw: string;
  update: (raw: string) => void;
  busy: boolean;
  save: () => void;
  local: boolean;
}) {
  const [revision, restore] = useState(0);
  const task = architectureFor(topic)!;
  const versions = card.attempts,
    last = versions.at(-1)?.answer;
  const b = readBoard(raw || last || "") ?? empty;
  const { nodes, edges, notes, step } = b;
  const [kind, choose] = useState("Database"),
    [from, source] = useState(b.edges[b.step]?.[0] ?? b.nodes[0]?.[0] ?? 0),
    [to, target] = useState(b.edges[b.step]?.[1] ?? b.nodes[1]?.[0] ?? 0),
    [name, label] = useState(b.edges[b.step]?.[2] ?? "Request");
  const change = (patch: Partial<Board>) => update(JSON.stringify({ ...b, ...patch }));
  const settings = {
    settings: b.settings,
    persist: (p: NonNullable<Board["settings"]>) => change({ settings: { ...b.settings, ...p } }),
  };
  const options = nodes.map(([id, type, text]) => (
    <option key={id} value={id}>
      {id} · {text || type}
    </option>
  ));
  const title = (id: number) => {
    const text = nodes.find((n) => n[0] === id)?.[2];
    if (!text) return "#" + id;
    return nodes.filter((n) => n[2] === text).length > 1 ? text + " #" + id : text;
  };
  const active = edges[step];
  function visit(i: number) {
    const [a, z, text] = edges[i];
    source(a);
    target(z);
    label(text);
    change({ step: i });
  }
  const valid =
    nodes.some((n) => n[0] === from) && nodes.some((n) => n[0] === to) && from !== to && name.trim();
  return (
    <div className="arch">
      <p>{task.stem}</p>
      <small>{card.setup}</small>
      {topic === "hld:multi-region" && (
        <details>
          <summary>Receipt roadmap · evolve in six versions</summary>
          <a href="#career/projects/receipts">Open the original milestones</a>
          <ol>
            {[
              "Measure traffic and connection wait at 12× average.",
              "Race the same owner and reference. Preserve one receipt and one job.",
              "Warm two app caches. Force a late fill after a versioned edit.",
              "Replay after publish but before checkpoint.",
              "Time out after provider acceptance. Bound retries.",
              "Lose the primary region. Set recovery time and data loss targets.",
            ].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <p>
            For each version identify the observed constraint, a minimal change, unnecessary complexity
            and one rollback test. Later stages are design exercises.
          </p>
        </details>
      )}
      <Estimate key={revision} task={task} {...settings} />
      <h3>Request and event flow</h3>
      <p>Connect components in execution order. Reuse a component for a return or retry.</p>
      {active ? (
        <>
          <details>
            <summary>Full architecture · {nodes.length} components</summary>
            <div className="arch-map">
              {nodes.map(([id, type, text]) => (
                <div key={id}>
                  <strong>
                    {id} · {text || type}
                  </strong>
                  {edges.map(
                    ([a, z, call], i) =>
                      a === id && (
                        <button
                          key={i}
                          disabled={busy}
                          aria-current={step === i ? "step" : undefined}
                          onClick={() => visit(i)}
                        >
                          {i + 1}. {call} → {z} · {title(z)}
                        </button>
                      ),
                  )}
                </div>
              ))}
            </div>
          </details>
          <div className="arch-path" aria-live="polite">
            <strong>{title(active[0])}</strong>
            <span>→ {active[2]} →</span>
            <strong>{title(active[1])}</strong>
          </div>
          <div className="arch-row">
            <button disabled={!step || busy} onClick={() => visit(step - 1)}>
              Previous
            </button>{" "}
            {step + 1} of {edges.length}{" "}
            <button disabled={step === edges.length - 1 || busy} onClick={() => visit(step + 1)}>
              Next hop
            </button>
          </div>
          <ol>
            {edges.map(([a, z, text], i) => (
              <li key={i}>
                <button
                  disabled={busy}
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => visit(i)}
                >
                  {title(a)} → {title(z)} · {text}
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p>No calls yet. Start with the customer request.</p>
      )}
      <fieldset disabled={busy}>
        <legend>Build the path</legend>
        <details open={!edges.length}>
          <summary>Components · {nodes.length} of 18</summary>
          {nodes.map(([id, type, text]) => (
            <div key={id} className="arch-row">
              <label>
                {id} · {type}
                <input
                  maxLength={32}
                  value={text}
                  onChange={(e) =>
                    change({ nodes: nodes.map((n) => (n[0] === id ? [id, type, e.target.value] : n)) })
                  }
                />
              </label>
              <button
                onClick={() => {
                  const remaining = nodes.filter((n) => n[0] !== id);
                  change({
                    nodes: remaining,
                    edges: edges.filter(([a, z]) => a !== id && z !== id),
                    step: 0,
                  });
                  source(remaining[0]?.[0] ?? 0);
                  target(remaining[1]?.[0] ?? 0);
                }}
              >
                Remove {id}
              </button>
            </div>
          ))}
          <small>Removing a component removes its connections from this draft.</small>
          <div className="arch-row">
            <label>
              Component
              <select value={kind} onChange={(e) => choose(e.target.value)}>
                {parts.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button
              disabled={nodes.length >= 18}
              onClick={() => {
                const id = Math.max(0, ...nodes.map((n) => n[0])) + 1;
                change({ nodes: [...nodes, [id, kind, kind]] });
                if (!nodes.length) source(id);
                else {
                  source(edges.at(-1)?.[1] ?? nodes[0][0]);
                  target(id);
                }
              }}
            >
              Add component
            </button>
          </div>
        </details>
        <div className="arch-grid">
          <label>
            From
            <select value={from} onChange={(e) => source(+e.target.value)}>
              {options}
            </select>
          </label>
          <label>
            To
            <select value={to} onChange={(e) => target(+e.target.value)}>
              {options}
            </select>
          </label>
        </div>
        <label>
          Method or event
          <input value={name} maxLength={40} onChange={(e) => label(e.target.value)} />
        </label>
        <button
          disabled={!valid || edges.length >= 24}
          onClick={() => {
            change({ edges: [...edges, [from, to, name.trim()]], step: edges.length });
            source(to);
            target(from);
          }}
        >
          Connect
        </button>
        {active && (
          <>
            <button
              disabled={!valid}
              onClick={() =>
                change({ edges: edges.map((e, i) => (step === i ? [from, to, name.trim()] : e)) })
              }
            >
              Replace hop {step + 1}
            </button>
            <button onClick={() => change({ edges: edges.filter((_, i) => i !== step), step: 0 })}>
              Remove hop {step + 1}
            </button>
          </>
        )}
      </fieldset>
      <Experiment task={task} {...settings} />
      <details>
        <summary>Hint · choose a boundary</summary>Who owns the durable decision? Trace a retry after
        acknowledgment loss.
        <details>
          <summary>Hint · challenge the design</summary>
          {task.incident} Which metric would disprove your explanation?
        </details>
      </details>
      <label>
        Design notes · include API, estimate and trade-off
        <textarea
          disabled={busy}
          value={notes}
          maxLength={1200}
          rows={4}
          onChange={(e) => change({ notes: e.target.value })}
        />
      </label>
      <small>
        {raw ? (local ? "Draft on this device. " : "Local save unavailable. ") : ""}
        {raw.length > 4000
          ? "Shorten labels or notes to fit 4,000 characters."
          : "Include one hop and at least 15 characters of notes. Saved versions sync."}
      </small>
      <p>
        <button
          className="primary-btn"
          onClick={save}
          disabled={busy || !completeBoard(raw) || raw === last}
        >
          Save design version
        </button>
      </p>
      {last && (
        <>
          <details>
            <summary>Saved versions · {versions.length}</summary>
            {versions.map((a, i) => (
              <p key={a.operation}>
                <button
                  disabled={busy || (!!raw && raw !== last)}
                  onClick={() => {
                    const prior = readBoard(a.answer)!;
                    const [x, y, text] = prior.edges[prior.step];
                    source(x);
                    target(y);
                    label(text);
                    restore((n) => n + 1);
                    update(a.answer);
                  }}
                >
                  Load version {i + 1}
                </button>{" "}
                {new Date(a.at).toLocaleString()}
              </p>
            ))}
            {raw && (
              <button
                disabled={busy}
                onClick={() => {
                  restore((n) => n + 1);
                  update("");
                }}
              >
                Discard draft and restore latest
              </button>
            )}
          </details>
          <details>
            <summary>Compare reference design</summary>
            <p>{card.reference}</p>
            <p lang="hi-Latn">{card.why}</p>
          </details>
        </>
      )}
      <p>
        <a href={"#learn/topic/" + topic + "/arch-" + task.seed + "-debug"}>Investigate a failure</a> ·{" "}
        <a href={"#career/interviews/external/" + topic}>Timed design defense</a>
      </p>
    </div>
  );
}
