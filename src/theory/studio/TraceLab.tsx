import { journey } from "../../api/learning/catalog";
import { applicationLabels } from "../../api/learning/journey";
import { useState } from "react";
import type { StudioRef } from "../../api/theory/javaPilot";
import WatchFilm from "../film/WatchFilm";
import { Scene } from "./Scene";
import { excerpt, simulate, trials } from "./model";
import { stories } from "./stories";
import "./trace.css";
import { studioRoutes } from "../../api/theory/javaPilot";
import { practice } from "./practice";
const designLens: Partial<Record<StudioRef, string>> = {
  "flow.lldResponsibilities@1":
    "Single responsibility · Change receipt layout without touching tax arithmetic. Which test should stay green?",
  "flow.lldStrategy@1":
    "Open/closed · Add a second instant payment policy without changing checkout. Would a delayed settlement still fit that extension point?",
  "flow.lldBoundaries@1":
    "Dependency inversion · Let checkout own the stock contract. Sketch an adapter swap that leaves the decision unchanged.",
  "flow.lldRepository@1":
    "Interface segregation · Give a listing client only a scoped read operation. Would this caller ever need delete or save?",
  "flow.lldFactory@1":
    "Liskov substitution · Replace a fresh-session factory with a caching one. Which identity or isolation promises would a client lose?",
};
export function TraceLab({
  edition,
  open,
}: {
  edition: StudioRef;
  open: () => void;
}) {
  const [choice, set] = useState([0, 0, 0]),
    [show, reveal] = useState(false);
  const architecture = /^(hld|devops|frontend):/.test(studioRoutes[edition][1]);
  const [baseline, pin] = useState<number[]>();
  const bridge = practice[edition];
  const application = journey.topics.get(studioRoutes[edition][1])?.application;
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
        <h2>{ask}</h2>
        <p>{boundary}</p>
        <div className={architecture ? "architecture-inputs" : undefined}>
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
        </div>
        <pre className="film-code">
          <code>{excerpt(edition, choice)}</code>
        </pre>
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
        {architecture && show && (
          <button type="button" onClick={() => pin(choice)}>
            Pin this run
          </button>
        )}
        {baseline && (
          <aside className="architecture-pin" aria-label="Pinned experiment">
            <strong>Compare with the pinned run</strong>
            <p>{excerpt(edition, baseline)}</p>
            <p>{simulate(edition, baseline).join(" → ")}</p>
            <button type="button" onClick={() => pin(undefined)}>
              Clear comparison
            </button>
          </aside>
        )}
        <button type="button" onClick={open}>
          Open independent check
        </button>

        <aside aria-label="Apply the idea">
          <h3>Explain it in an interview</h3>
          <p>{bridge[2]}</p>
          {designLens[edition] && <p>{designLens[edition]}</p>}
          <p>
            {application && applicationLabels[application.relationship] + " · "}
            <a href={"#engineering/" + bridge[0]}>{bridge[1]}</a> ·{" "}
            <a href="#career/assessments">Build an assessment</a> ·{" "}
            <a href={"#knowledge/" + studioRoutes[edition][1]}>Knowledge map</a>{" "}
            · <a href="#tutor">Study tutor</a>
            {/^(spring|lld|hld|devops|frontend):/.test(
              studioRoutes[edition][1],
            ) && (
              <>
                {" · "}
                <a href="#career/projects">Apply in Project Studio</a>
                {" · "}
                <a href="#career/interviews">Interview Lab</a>
              </>
            )}
          </p>
        </aside>
      </section>
    </>
  );
}
