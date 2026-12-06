import { useId, useRef, useState } from "react";
import {
  backingLists, initialTypeScenario, listViews, predictionFor, predictionLabels, typeOperations, typeScenario,
  type TypeScenario,
} from "../api/learning/javaGenerics";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

const backingOptions = Object.keys(backingLists) as TypeScenario["backing"][];
const viewOptions = Object.keys(listViews) as TypeScenario["view"][];
const operations = Object.keys(typeOperations) as TypeScenario["operation"][];
const predictions = Object.values(predictionLabels);

export function TypeSafetyPlayground() {
  const id = useId();
  const [scenario, setScenario] = useState(initialTypeScenario);
  const [reset, setReset] = useState(0);
  const first = useRef<HTMLSelectElement>(null);
  const { source, expected, reason } = typeScenario(scenario);
  function change(next: TypeScenario) {
    setScenario(next);
    setReset((count) => count + 1);
  }
  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Type-safety playground</h3>
    <p>Choose a backing list, a reference type and an operation. Predict the outcome before revealing what JDK 21 does.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-backing"}>Backing list</label>
          <select ref={first} id={id + "-backing"} value={scenario.backing} onChange={(event) => {
            const backing = backingOptions.find((key) => key === event.target.value);
            if (backing) change({ ...scenario, backing });
          }}>{backingOptions.map((key) => <option key={key} value={key}>{`List<${backingLists[key].type}>`}</option>)}</select></div>
        <div><label htmlFor={id + "-view"}>Reference type</label>
          <select id={id + "-view"} value={scenario.view} onChange={(event) => {
            const view = viewOptions.find((key) => key === event.target.value);
            if (view) change({ ...scenario, view });
          }}>{viewOptions.map((key) => <option key={key} value={key}>{listViews[key]}{key === "raw" ? " (raw)" : ""}</option>)}</select></div>
        <div><label htmlFor={id + "-operation"}>Operation</label>
          <select id={id + "-operation"} value={scenario.operation} onChange={(event) => {
            const operation = operations.find((key) => key === event.target.value);
            if (operation) change({ ...scenario, operation });
          }}>{operations.map((key) => <option key={key} value={key}>{typeOperations[key].label}</option>)}</select></div>
      </div>
      <SyntaxCodeBlock language="java" code={source} />
      <PredictionReveal key={reset} legend="What happens with lint enabled?" choices={predictions}
        answer={predictionLabels[predictionFor(expected)]} revealLabel="Reveal type-check result">
        <p>{reason}</p>
        <dl className="java-contracts type-check-result">
          <div><dt>Compiler</dt><dd>{expected.compile === "error" ? "Rejected the program"
            : expected.warnings.length ? expected.warnings.length + " lint warning" + (expected.warnings.length === 1 ? "" : "s")
              : "Compiled without warnings"}</dd></div>
          <div><dt>Runtime</dt><dd>{expected.compile === "error" ? "No execution"
            : expected.exception ? "ClassCastException" : "Completed"}</dd></div>
        </dl>
        {expected.compile === "success" && expected.output && <><p>Program output</p><pre className="java-output">{expected.output}</pre></>}
        <p className="java-model-note">Verified locally with JDK 21 using raw-type and unchecked lint.</p>
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => { change(initialTypeScenario); first.current?.focus(); }}>Reset type rules</button></div>
    </div>
    <p className="java-model-note">The backing list is a mutable ArrayList seeded with one value. Each run starts fresh. A runtime failure only describes the selected value and operation.</p>
  </section>;
}
