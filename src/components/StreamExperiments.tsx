import { useId, useRef, useState } from "react";
import { pipelineExperiment, pipelineInputs, pipelineRecipes, pipelineTerminals } from "../api/learning/javaStreams";
import { reportDatasets, reportExperiment, reportGroupKeys, reportOperations } from "../api/learning/javaCollectors";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

export function StreamPlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [input, setInput] = useState<keyof typeof pipelineInputs>("services");
  const [recipe, setRecipe] = useState<keyof typeof pipelineRecipes>("normalize");
  const [terminal, setTerminal] = useState<keyof typeof pipelineTerminals>("list");
  const [reset, setReset] = useState(0);
  const example = pipelineExperiment(input, recipe, terminal);

  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Stream pipeline playground</h3>
    <p>Choose the input, pipeline and terminal. Predict the printed result before revealing the stages.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-input"}>Stream data</label><select ref={focus} id={id + "-input"} value={input} onChange={(event) => setInput(event.target.value as typeof input)}>
          {Object.entries(pipelineInputs).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
        </select></div>
        <div><label htmlFor={id + "-recipe"}>Pipeline</label><select id={id + "-recipe"} value={recipe} onChange={(event) => setRecipe(event.target.value as typeof recipe)}>
          {Object.entries(pipelineRecipes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
        <div><label htmlFor={id + "-terminal"}>Terminal operation</label><select id={id + "-terminal"} value={terminal} onChange={(event) => setTerminal(event.target.value as typeof terminal)}>
          {Object.entries(pipelineTerminals).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
      </div>
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={example.snippet} /></div>
      <details className="java-details"><summary>Show full Java program</summary>
        <SyntaxCodeBlock language="java" code={example.source} />
      </details>
      <PredictionReveal key={input + recipe + terminal + reset} legend="What does this print?" choices={example.options}
        answer={example.output} revealLabel="Reveal pipeline result">
        <p><strong>Conceptual value trace.</strong> These rows show each operation in pipeline order. Java can fuse operations, stop early, or omit work. The rows do not count actual method calls or show intermediate collections the runtime created.</p>
        <ol className="collection-trace">{example.stages.map(({ label, rows }) =>
          <li key={label}><strong>{label}</strong> <code>{rows.length ? rows.map((row) => JSON.stringify(row)).join(", ") : "Empty"}</code></li>)}</ol>
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setInput("services"); setRecipe("normalize"); setTerminal("list"); setReset((value) => value + 1); focus.current?.focus();
      }}>Reset pipeline</button></div>
    </div>
  </section>;
}

export function CollectorPlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [dataset, setDataset] = useState<keyof typeof reportDatasets>("payments");
  const [key, setKey] = useState<keyof typeof reportGroupKeys>("region");
  const [operation, setOperation] = useState<keyof typeof reportOperations>("sum");
  const [reset, setReset] = useState(0);
  const example = reportExperiment(dataset, key, operation);
  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Collector report playground</h3>
    <p>Choose which rows to report, how to group them, and what to compute per group. The report displays keys in sorted order.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-dataset"}>Transaction data</label><select ref={focus} id={id + "-dataset"} value={dataset} onChange={(event) => setDataset(event.target.value as typeof dataset)}>
          {Object.entries(reportDatasets).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
        </select></div>
        <div><label htmlFor={id + "-group"}>Group by</label><select id={id + "-group"} value={key} onChange={(event) => setKey(event.target.value as typeof key)}>
          {Object.entries(reportGroupKeys).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
        <div><label htmlFor={id + "-operation"}>Aggregation</label><select id={id + "-operation"} value={operation} onChange={(event) => setOperation(event.target.value as typeof operation)}>
          {Object.entries(reportOperations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
      </div>
      {reportDatasets[dataset].rows.length ? <table className="comparator-data stream-report-data">
        <caption>Input transactions</caption>
        <thead><tr><th scope="col">ID</th><th scope="col">Team</th><th scope="col">Region</th><th scope="col">Cents</th></tr></thead>
        <tbody>{reportDatasets[dataset].rows.map((row, index) => <tr key={index}>
          <th scope="row">{row.id}</th><td>{row.team ?? "Missing"}</td><td>{row.region}</td><td>{row.cents}</td>
        </tr>)}</tbody>
      </table> : <p>No transactions in this dataset.</p>}
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={example.snippet} /></div>
      <details className="java-details"><summary>Show full Java program</summary>
        <SyntaxCodeBlock language="java" code={example.source} />
      </details>
      <PredictionReveal key={dataset + key + operation + reset} legend="What does the report print?" choices={example.options}
        answer={example.output} revealLabel="Reveal collector result">
        <p>{example.result.length
          ? "The classifier chooses a group for each row. The downstream collector processes all rows in each group, and TreeMap determines the displayed key order."
          : "No source rows means no groups. A downstream aggregation has no group on which to run."}</p>
        {!!example.result.length && <ul className="collection-trace">{example.result.map((row) => <li key={row}><code>{row}</code></li>)}</ul>}
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setDataset("payments"); setKey("region"); setOperation("sum"); setReset((value) => value + 1); focus.current?.focus();
      }}>Reset report</button></div>
    </div>
  </section>;
}
