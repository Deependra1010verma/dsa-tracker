import { useId, useRef, useState } from "react";
import { copyAnswers, copyExperiment, copyKinds, copyOperations } from "../api/learning/javaViews";
import { iterationAnswers, iterationExperiment, iterationPatterns, type IterationPattern } from "../api/learning/javaIteration";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

const copyOptions = Object.keys(copyKinds) as (keyof typeof copyKinds)[];
const operations = Object.keys(copyOperations) as (keyof typeof copyOperations)[];
const iterationOptions = iterationPatterns.map((pattern) => ({ pattern, label: iterationExperiment(pattern).label }));

export function CopyPlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [kind, setKind] = useState<keyof typeof copyKinds>("snapshot");
  const [operation, setOperation] = useState<keyof typeof copyOperations>("replace");
  const [reset, setReset] = useState(0);
  const example = copyExperiment(kind, operation);

  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Views and copies playground</h3>
    <p>Pick the result list and one change to make. Predict which list summaries change before you check the Java output.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-kind"}>Result list</label>
          <select ref={focus} id={id + "-kind"} value={kind} onChange={(event) => {
            const selection = copyOptions.find((item) => item === event.target.value);
            if (selection) setKind(selection);
          }}>{copyOptions.map((item) => <option key={item} value={item}>{copyKinds[item].label}</option>)}</select></div>
        <div><label htmlFor={id + "-operation"}>Change to make</label>
          <select id={id + "-operation"} value={operation} onChange={(event) => {
            const selection = operations.find((item) => item === event.target.value);
            if (selection) setOperation(selection);
          }}>{operations.map((item) => <option key={item} value={item}>{copyOperations[item].label}</option>)}</select></div>
      </div>
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={example.snippet} /></div>
      <details className="java-details"><summary>Show full Java program</summary>
        <SyntaxCodeBlock language="java" code={example.source} />
      </details>
      <PredictionReveal key={kind + operation + reset} legend="What happens after the change?" choices={Object.values(copyAnswers)}
        answer={copyAnswers[example.answer]} revealLabel="Reveal view or copy result">
        <p>{example.explanation}</p>
        <p className="java-model-note">Java SE 21 API contract for these list types. Output shows the status, original summary and result summary.</p>
        <pre className="java-output">{example.output}</pre>
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setKind("snapshot"); setOperation("replace"); setReset((value) => value + 1); focus.current?.focus();
      }}>Reset copy experiment</button></div>
    </div>
  </section>;
}

export function IterationPlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [pattern, setPattern] = useState<IterationPattern>("iteratorRemove");
  const [reset, setReset] = useState(0);
  const example = iterationExperiment(pattern);

  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Iteration and mutation playground</h3>
    <p>Pick a traversal and predict what the exact program does. The OpenJDK choices describe these fixed inputs, whose behavior cannot be assumed for other programs.</p>
    <div className="hash-experiment">
      <label htmlFor={id + "-pattern"}>Mutation pattern</label>
      <select ref={focus} id={id + "-pattern"} value={pattern} onChange={(event) => {
        const selected = iterationPatterns.find((item) => item === event.target.value);
        if (selected) setPattern(selected);
      }}>{iterationOptions.map((item) => <option key={item.pattern} value={item.pattern}>{item.label}</option>)}</select>
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={example.snippet} /></div>
      <details className="java-details"><summary>Show full Java program</summary>
        <SyntaxCodeBlock language="java" code={example.source} />
      </details>
      <PredictionReveal key={pattern + reset} legend="Which outcome should you predict?" choices={Object.values(iterationAnswers)}
        answer={iterationAnswers[example.answer]} revealLabel="Reveal traversal result">
        <p>{example.explanation}</p>
        <p className="java-model-note">{example.provenance}. Output shows the status, visited jobs and final list.</p>
        <pre className="java-output">{example.output}</pre>
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setPattern("iteratorRemove"); setReset((value) => value + 1); focus.current?.focus();
      }}>Reset traversal</button></div>
    </div>
  </section>;
}
