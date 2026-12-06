import { useEffect, useId, useRef, useState } from "react";
import { hashExperiment, hashExperimentExamples, type HashExperimentMode } from "../api/learning/javaEquality";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

type Prediction = "found" | "missed";
export function HashKeyExperiment() {
  const id = useId();
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const start = useRef<HTMLSelectElement>(null);
  const [mode, setMode] = useState<HashExperimentMode>("mutable");
  const [changed, setChanged] = useState(false);
  const [prediction, setPrediction] = useState<Prediction | "">("");
  const [revealed, setRevealed] = useState(false);
  const { stored, probe, found } = hashExperiment(mode);
  const example = hashExperimentExamples[mode];
  useEffect(() => { if (revealed) resultHeading.current?.focus(); }, [revealed]);
  function reset(next: HashExperimentMode) {
    setMode(next);
    setChanged(false);
    setPrediction("");
    setRevealed(false);
  }

  return <section className="java-trace" aria-labelledby={id + "-title"}>
    <h3 id={id + "-title"}>Experiment · Can the cache still find the profile?</h3>
    <p>Start with one cached profile, make the edit, and predict the next lookup. Run both versions to compare what changed.</p>
    <div className="hash-experiment">
      <label htmlFor={id + "-design"}>Key design</label>
      <select id={id + "-design"} ref={start} value={mode}
        onChange={(event) => reset(event.target.value === "stable" ? "stable" : "mutable")}>
        <option value="mutable">Mutable customer number</option>
        <option value="stable">Immutable record key</option>
      </select>
      <div className="java-trace-stage hash-experiment-diagram" aria-label="Stored entry and lookup key" role="group">
        <div>
          <span className="java-kicker">Entry at insertion</span>
          <p>{stored.key}</p>
          <p>{stored.routing ? `Stored hash ${stored.routing.hash} · Bucket ${stored.routing.bucket}` : "Stable key components"}</p>
        </div>
        <div>
          <span className="java-kicker">Lookup after edit</span>
          {!changed ? <p>Waiting for edit</p> : <>
            <p>{probe.key}</p>
            <p>{probe.routing ? `Lookup hash ${probe.routing.hash} · Bucket ${probe.routing.bucket}` : "Same key components"}</p>
          </>}
        </div>
      </div>
      <div className="java-actions">
        <button type="button" className="secondary-btn" aria-disabled={changed}
          onClick={() => setChanged(true)}>{mode === "mutable" ? "Change customer number to 2" : "Rename cached profile"}</button>
      </div>
      <div role="status" aria-atomic="true" className="hash-experiment-status">
        {changed && (mode === "mutable" ? "The lookup now uses customer number 2, while the entry was stored using hash 1."
          : "The display name changed in the value. The key still uses tenant support and number 1.")}
      </div>
      {changed && !revealed && <form onSubmit={(event) => { event.preventDefault(); if (prediction) setRevealed(true); }}>
        <fieldset className="java-options">
          <legend>Will the lookup find the profile?</legend>
          <label><input type="radio" name={id} checked={prediction === "found"} onChange={() => setPrediction("found")} />Finds the profile</label>
          <label><input type="radio" name={id} checked={prediction === "missed"} onChange={() => setPrediction("missed")} />Misses the profile</label>
        </fieldset>
        <button type="submit" className="primary-btn" disabled={!prediction}>Reveal lookup</button>
      </form>}
      <div>
        {revealed && <div className="java-evidence">
          <h4 ref={resultHeading} tabIndex={-1}>{(prediction === "found") === found ? "Prediction matched" : "Prediction differed"} · {found ? "Profile found" : "Lookup missed"}</h4>
          <p>{found ? "The lookup uses a new, equal record. Only the profile name changed, so the map finds the updated value."
            : "In this run, the lookup went to bucket 2. The entry was stored in bucket 1, so get returned null even though size stayed at 1."}</p>
          <pre className="java-output">{example.output}</pre>
        </div>}
      </div>
      {revealed && <details className="java-details">
        <summary>Java 21 source used for this run</summary>
        <SyntaxCodeBlock language="java" code={example.source} />
      </details>}
      {changed && <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => { reset(mode); start.current?.focus(); }}>Reset experiment</button></div>}
    </div>
    <p className="java-model-note">The mutable trace uses one OpenJDK 21 HashMap entry, the default initial table of 16 buckets and custom hashes 1 and 2. The Map API leaves lookup after equality-changing key mutation unspecified. The record run shows equal key components without assuming a particular record hash.</p>
  </section>;
}
