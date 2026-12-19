import { inCourse } from "../continuation";
import { useState } from "react";
import { pairs } from "./pairs";
import "./trace.css";

export function Compare({ id }: { id: string }) {
  const [second, select] = useState(false),
    [seen, set] = useState([false, false]);
  const pair = pairs[id];
  if (!pair) return null;
  const n = Number(second);
  const comparison = (
    <section className="trace-trial comparison" aria-label="Compare two cases">
      <h2>What changes?</h2>
      <p>{pair[0]}</p>
      <fieldset>
        <legend>Pick a case and predict the result aloud.</legend>
        {[pair[1], pair[3]].map((label, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={n === i}
            onClick={() => select(!!i)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <button
        type="button"
        className="primary-btn"
        aria-expanded={seen[n]}
        onClick={() => set(seen.map((v, i) => (i === n ? !v : v)))}
      >
        {seen[n] ? "Hide reasoning" : "Check my reasoning"}
      </button>
      <div aria-live="polite">
        {seen[n] && <p>{pair[2 + n * 2]}</p>}
        {seen.every(Boolean) && <p lang="hi-Latn">{pair[5]}</p>}
      </div>
      <small>
        {seen.every(Boolean)
          ? "Explain the difference without looking."
          : "Compare both cases for a Hinglish recap."}{" "}
        Guided practice · no score or saved response.
      </small>
    </section>
  );
  return inCourse() ? <details><summary>Compare two cases</summary>{comparison}</details> : comparison;
}
