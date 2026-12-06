import { useId, useRef, useState } from "react";
import { collectorInputs, collectorRules, formatReport, lifecycleAnswers, lifecycleExperiment } from "../api/learning/javaCustomCollectors";
import { splitTrees, splitWidths, type SplitTree, type SplitWidth } from "../api/learning/orderedPartitions";
import { reductionAnswers, reductionExperiment, reductionInputs, reductionRules } from "../api/learning/javaParallel";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

function PlanControls({ width, setWidth, tree, setTree }: {
  width: SplitWidth; setWidth: (width: SplitWidth) => void; tree: SplitTree; setTree: (tree: SplitTree) => void;
}) {
  const id = useId();
  return <>
    <div><label htmlFor={id + "-width"}>Partition size</label>
      <select id={id + "-width"} value={width} onChange={(event) => {
        const value = splitWidths.find((size) => String(size) === event.target.value);
        if (value !== undefined) setWidth(value);
      }}>{splitWidths.map((size) => <option key={size} value={size}>{size}</option>)}</select></div>
    <div><label htmlFor={id + "-tree"}>Merge tree</label>
      <select id={id + "-tree"} value={tree} onChange={(event) => setTree(event.target.value as SplitTree)}>
        {Object.entries(splitTrees).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></div>
  </>;
}

export function ReductionPlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [dataset, setDataset] = useState<keyof typeof reductionInputs>("duplicates");
  const [rule, setRule] = useState<keyof typeof reductionRules>("sum");
  const [width, setWidth] = useState<SplitWidth>(2);
  const [tree, setTree] = useState<SplitTree>("left");
  const [reset, setReset] = useState(0);
  const experiment = reductionExperiment(dataset, rule, width, tree);

  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Split-and-combine playground</h3>
    <p>Choose a reduction, contiguous partition size and merge tree. Predict whether the whole-input and split totals agree.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-input"}>Reduction input</label>
          <select ref={focus} id={id + "-input"} value={dataset} onChange={(event) => setDataset(event.target.value as typeof dataset)}>
            {Object.entries(reductionInputs).map(([value, input]) => <option key={value} value={value}>{input.label}</option>)}
          </select></div>
        <div><label htmlFor={id + "-rule"}>Reduction rule</label>
          <select id={id + "-rule"} value={rule} onChange={(event) => setRule(event.target.value as typeof rule)}>
            {Object.entries(reductionRules).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
          </select></div>
        <PlanControls width={width} setWidth={setWidth} tree={tree} setTree={setTree} />
      </div>
      <p>Input values <code>[{reductionInputs[dataset].values.join(", ")}]</code></p>
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={experiment.snippet} /></div>
      <PredictionReveal key={dataset + rule + width + tree + reset} legend="Do the totals agree?" choices={reductionAnswers}
        answer={experiment.answer} revealLabel="Reveal reduction result">
        <p>Fixed partition and merge trace. Each partition starts with the chosen identity. Java may split and schedule an actual parallel stream differently.</p>
        <pre className="java-output">{experiment.output}</pre>
        {experiment.chunks.length ? <ol className="collection-trace">{experiment.chunks.map((rows, index) =>
          <li key={index}><strong>Partition {index + 1}</strong> <code>[{rows.join(", ")}] → {experiment.partials[index]}</code></li>)}</ol>
          : <p>The empty fold returns the starting value.</p>}
        {!!experiment.merges.length && <ol className="collection-trace" aria-label="Ordered merge steps">{experiment.merges.map((merge, index) =>
          <li key={index}><strong>Merge {index + 1}</strong> <code>combine({merge.left}, {merge.right}) → {merge.result}</code></li>)}</ol>}
        {rule !== "sum" && <p>A matching result on one configuration can still hide a broken reduction rule.</p>}
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setDataset("duplicates"); setRule("sum"); setWidth(2); setTree("left");
        setReset((value) => value + 1); focus.current?.focus();
      }}>Reset reduction</button></div>
    </div>
  </section>;
}

export function CollectorLifecyclePlayground() {
  const id = useId();
  const focus = useRef<HTMLSelectElement>(null);
  const [dataset, setDataset] = useState<keyof typeof collectorInputs>("repeated");
  const [rule, setRule] = useState<keyof typeof collectorRules>("correct");
  const [width, setWidth] = useState<SplitWidth>(2);
  const [tree, setTree] = useState<SplitTree>("right");
  const [reset, setReset] = useState(0);
  const experiment = lifecycleExperiment(dataset, rule, width, tree);
  return <section className="java-trace" aria-labelledby={id + "-heading"}>
    <h3 id={id + "-heading"}>Collector lifecycle playground</h3>
    <p>Select the supplier and merge behavior, input and split plan. Decide whether count, cents and ordered IDs still agree after finishing.</p>
    <div className="hash-experiment">
      <div className="comparator-controls">
        <div><label htmlFor={id + "-input"}>Settlement input</label>
          <select ref={focus} id={id + "-input"} value={dataset} onChange={(event) => setDataset(event.target.value as typeof dataset)}>
            {Object.entries(collectorInputs).map(([value, input]) => <option key={value} value={value}>{input.label}</option>)}
          </select></div>
        <div><label htmlFor={id + "-rule"}>Collector rule</label>
          <select id={id + "-rule"} value={rule} onChange={(event) => setRule(event.target.value as typeof rule)}>
            {Object.entries(collectorRules).map(([value, option]) => <option key={value} value={value}>{option}</option>)}
          </select></div>
        <PlanControls width={width} setWidth={setWidth} tree={tree} setTree={setTree} />
      </div>
      <p>Rows as ID and cents <code>{collectorInputs[dataset].rows.map(({ id: rowId, cents }) => rowId + ":" + cents).join(", ") || "Empty"}</code></p>
      <div className="collection-preview"><SyntaxCodeBlock language="java" code={experiment.snippet} /></div>
      <PredictionReveal key={dataset + rule + width + tree + reset} legend="What changes after splitting?" choices={lifecycleAnswers}
        answer={experiment.answer} revealLabel="Reveal collector lifecycle">
        <p>The supplier creates each initial buffer. The accumulator records the rows below. The combiner merges partial buffers and the finisher copies the ordered IDs into the report.</p>
        <pre className="java-output">{experiment.output}</pre>
        {experiment.chunks.length ? <ol className="collection-trace">{experiment.chunks.map((rows, index) =>
          <li key={index}><strong>Accumulate {rows.map((row) => row.id).join(", ")}</strong>
            <code>{formatReport(experiment.partials[index])}</code></li>)}</ol> : <p>The empty supplier state goes straight to the finisher.</p>}
        {!!experiment.merges.length && <ol className="collection-trace" aria-label="Collector merge steps">{experiment.merges.map((merge, index) =>
          <li key={index}><strong>Merge {index + 1}</strong>
            <code>Left {formatReport(merge.left)}<br />Right {formatReport(merge.right)}<br />
              Result {formatReport(merge.result)}</code></li>)}</ol>}
        <p>Whole input combined with fresh supplier state</p>
        <pre className="java-output">{formatReport(experiment.identity)}</pre>
        {rule !== "correct" && <p>Check both the empty-state identity and the complete report across different split trees.</p>}
      </PredictionReveal>
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => {
        setDataset("repeated"); setRule("correct"); setWidth(2); setTree("right");
        setReset((value) => value + 1); focus.current?.focus();
      }}>Reset collector lifecycle</button></div>
    </div>
  </section>;
}
