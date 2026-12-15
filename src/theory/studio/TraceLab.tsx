import { useState } from "react";
import type { StudioRef } from "../../api/theory/javaPilot";
import WatchFilm from "../film/WatchFilm";
import { Scene } from "./Scene";
import { simulate, trials } from "./model";
import { stories } from "./stories";
import "./trace.css";
export function TraceLab({
  edition,
  open,
}: {
  edition: StudioRef;
  open: () => void;
}) {
  const [choice, set] = useState([0, 0, 0]),
    [show, reveal] = useState(false);
  const { ask, controls, boundary } = trials[edition];
  return (
    <>
      <WatchFilm
        key={edition}
        title={ask}
        subject=""
        embedded
        hideHeading
        showCode
        resumeKey={edition}
        chapters={stories[edition]}
        visual={(i, progress, still) => (
          <Scene {...{ edition, i, progress, still }} />
        )}
      />
      <section className="trace-trial" aria-label="Experiment">
        <h3>{ask}</h3>
        <p>{boundary}</p>
        {controls.map(([name, ...values], i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            {values.map((s, k) => (
              <button
                type="button"
                key={s}
                aria-pressed={choice[i] === k}
                onClick={() => {
                  set(choice.map((v, j) => (i === j ? k : v)));
                  reveal(false);
                }}
              >
                {s}
              </button>
            ))}
          </fieldset>
        ))}
        <p>
          Predict the result aloud. Change one input and explain the difference.
          This guided experiment resets on exit.
        </p>
        <button
          type="button"
          className="primary-btn"
          onClick={() => reveal(!show)}
          aria-expanded={show}
        >
          {show ? "Hide trace" : "Trace my choices"}
        </button>
        <div aria-live="polite">
          {show && (
            <ol>
              {simulate(edition, choice).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          )}
        </div>
        <button type="button" onClick={open}>
          Try unseen case
        </button>
      </section>
    </>
  );
}
