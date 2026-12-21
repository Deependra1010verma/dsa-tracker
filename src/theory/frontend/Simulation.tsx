import { useState } from "react";
import { studioFor } from "../../api/theory/javaPilot";
import { simulate, trials, excerpt } from "../studio/model";
import { guidance } from "./Guide";
import { continuation, rememberChapter } from "../continuation";
import { decodeSimulation, encodeSimulation } from "../../api/learning/simulation";
import "../spring/request.css";
import "../systems/simulation.css";
export default function BrowserLab({ topic }: { topic: string }) {
  const hash = location.hash,
    ref = studioFor(topic)!,
    trial = trials[ref];
  const [{ index, scenario, prediction }, set] = useState(() => {
    const c = continuation();
    return (
      (c?.hash === hash && decodeSimulation(topic, c.chapter ?? 0)) || {
        scenario: 0,
        index: 0,
        prediction: 0,
      }
    );
  });
  const dom = topic === "frontend:forms",
    extra = scenario >= 4,
    offset = extra ? 4 : 0;
  const controls = extra
    ? dom
      ? [
          ["Target", "Button icon", "Form"],
          ["Listener", "Bubble", "Stop at target"],
        ]
      : [
          ["Session", "Valid", "Expired"],
          ["Reference", "New", "Same payload"],
        ]
    : trial.controls;
  function run(s: number) {
    const a = (s % 4) >> 1,
      b = s % 2,
      args = [a, b, 0];
    if (extra)
      return dom
        ? [
            "Document → form (capture)",
            a ? "Target form" : "Target icon inside button",
            b ? "Target stops propagation" : "Event bubbles to document",
            b
              ? "No document handler"
              : a
                ? "No matching button"
                : "Delegate finds button via closest",
          ]
        : [
            "POST /receipts with valid CSRF",
            a ? "Anonymous session" : "Authenticated buyer",
            a
              ? "Security rejects before controller"
              : b
                ? "Owner and payload match"
                : "Insert receipt and job atomically",
            a ? "Sign in again" : b ? "200 replay" : "201 created",
          ];
    const result = simulate(ref, args);
    return [excerpt(ref, args), ...(result.length === 2 ? [trial.boundary] : []), ...result];
  }
  const frames = run(scenario),
    choices = Array.from(new Set([0, 1, 2, 3].map((i) => run(offset + i)[3]))).sort();
  function go(i: number, s = scenario, p = prediction) {
    set({ index: i, scenario: s, prediction: p });
    rememberChapter(hash, encodeSimulation("", s, i, p));
  }
  return (
    <article className="receipt-trace system-sim">
      <small>Illustrative model · no browser or service execution</small>
      {(dom || topic === "frontend:api-recovery") && (
        <label>
          Model
          <select value={offset} onChange={(e) => go(0, +e.target.value, 0)}>
            <option value="0">Original scenario</option>
            <option value="4">{dom ? "DOM delegation" : "Spring receipt request"}</option>
          </select>
        </label>
      )}
      <h2>
        {extra
          ? dom
            ? "Will the document listener find the action?"
            : "What will the client see?"
          : trial.ask}
      </h2>
      <div className="sim-jobs">
        {controls.map(([label, x, y], k) => (
          <label key={label}>
            {label}
            <select
              aria-label={label}
              value={(scenario >> (1 - k)) & 1}
              onChange={() => go(0, scenario ^ (2 >> k), 0)}
            >
              <option value="0">{x}</option>
              <option value="1">{y}</option>
            </select>
          </label>
        ))}
      </div>
      <label>
        Your prediction
        <select
          disabled={index === 3}
          value={choices[prediction - 1] ? prediction : 0}
          onChange={(e) => go(index, scenario, +e.target.value)}
        >
          <option value="0">Choose an outcome</option>
          {choices.map((c, i) => (
            <option key={c} value={i + 1}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <div className="sim-strip">
        {["Input", "Process", "Checkpoint", "Outcome"].map((x, i) => (
          <span key={x} aria-current={index === i ? "step" : undefined}>
            {x}
          </span>
        ))}
      </div>
      <div aria-live="polite">
        <pre>{frames.slice(0, index + 1).join("\n↓\n")}</pre>
        {index === 3 && (
          <>
            {choices[prediction - 1] && (
              <p>
                You predicted {choices[prediction - 1]} ·{" "}
                {choices[prediction - 1] === frames[3] ? "Correct" : "Compare the last step"}
              </p>
            )}
            <p>
              {extra
                ? dom
                  ? "The listener is on document in bubble phase. Stopping at the target prevents that listener from running."
                  : "Security runs before the service. The owner and reference identify a replay."
                : frames[1] === trial.boundary
                  ? guidance[topic][0]
                  : trial.boundary}
            </p>
            <p lang="hi-Latn">{guidance[topic][1]}</p>
          </>
        )}
      </div>
      <div className="sim-buttons">
        <button disabled={!index} onClick={() => go(index - 1)}>
          Previous
        </button>
        <button className="primary-btn" disabled={index === 3} onClick={() => go(index + 1)}>
          Next step
        </button>
        <button onClick={() => go(0, 0, 0)}>Reset</button>
      </div>
      {index === 3 && (
        <details>
          <summary>Compare outcomes</summary>
          {[0, 1, 2, 3].map((i) => (
            <p key={i}>
              {controls[0][1 + (i >> 1)]} · {controls[1][1 + (i % 2)]} → {run(offset + i)[3]}
            </p>
          ))}
        </details>
      )}
    </article>
  );
}
