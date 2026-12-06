import { useId, useState, type ReactNode } from "react";
import {
  appendCounts, arrayStarts, bucketCapacities, bucketChoices, bucketExperiment, bucketInputs, capacityExperiment,
  costActions, costChoices, costExperiment, costPositions, costSizes, growthChoices, type ArrayStart,
  type BucketInput, type CostAction, type CostPosition,
} from "../api/learning/javaInternals";
import { counterChoices, counterExperiment, counterInputs, counterModes, queueCapacities,
  queueChoices, queueExperiment, queueSchedules } from "../api/learning/javaConcurrentCollections";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

function Select<T extends string | number>({ label, value, change, options, display = String }: {
  label: string; value: T; change: (value: T) => void; options: readonly T[]; display?: (value: T) => string;
}) {
  const id = useId();
  return <div><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={(event) => {
      const next = options.find((option) => String(option) === event.target.value);
      if (next !== undefined) change(next);
    }}>{options.map((option) => <option key={option} value={option}>{display(option)}</option>)}</select>
  </div>;
}

function Experiment({ title, prompt, controls, children }: {
  title: string; prompt: string; controls: ReactNode; children: ReactNode;
}) {
  const id = useId();
  return <section className="java-trace" aria-labelledby={id}>
    <h3 id={id}>{title}</h3><p>{prompt}</p>
    <div className="hash-experiment"><div className="comparator-controls">{controls}</div>{children}</div>
  </section>;
}

export function CapacityPlayground() {
  const [start, setStart] = useState<ArrayStart>("default");
  const [count, setCount] = useState<number>(10);
  const result = capacityExperiment(start, count);
  return <Experiment title="ArrayList capacity playground"
    prompt="Select a constructor and append one element at a time. Predict whether the backing array grows at any point after construction."
    controls={<><Select label="ArrayList constructor" value={start} change={setStart}
      options={Object.keys(arrayStarts) as ArrayStart[]} display={(value) => arrayStarts[value].label} />
    <Select label="Append count" value={count} change={setCount} options={appendCounts} /></>}>
    <p>OpenJDK 21 model for small single appends. It starts with the constructed array and excludes ensureCapacity, bulk adds and overflow.</p>
    <div className="collection-preview"><SyntaxCodeBlock language="java" code={
      "var items = " + arrayStarts[start].java + ";\nfor (int i = 0; i < " + count + "; i++) items.add(i);"
    } /></div>
    <PredictionReveal key={start + count} legend="Does the backing array grow?" choices={growthChoices}
      answer={result.answer} revealLabel="Reveal capacity trace">
      <p>Final size <strong>{count}</strong> · Capacity <strong>{result.capacity}</strong> · Existing references copied <strong>{result.copied}</strong></p>
      <ol className="collection-trace" aria-label="Array capacity changes">{result.steps.map(({ size, capacity, copied }) =>
        <li key={size}><strong>{size ? "After append " + size : "After construction"}</strong>
          <code>capacity {capacity} · {copied} references copied so far</code></li>)}</ol>
      <p>The model counts existing references copied at each growth. It excludes element allocation and ordinary slot writes.</p>
    </PredictionReveal>
  </Experiment>;
}

export function BucketPlayground() {
  const [input, setInput] = useState<BucketInput>("collide");
  const [initial, setInitial] = useState<number>(16);
  const result = bucketExperiment(input, initial);
  const last = result.steps[result.steps.length - 1];
  return <Experiment title="HashMap bucket playground"
    prompt="Choose a requested initial capacity and a sequence of regular put calls. Predict the final bucket type for the last key."
    controls={<><Select label="Hash input" value={input} change={setInput}
      options={Object.keys(bucketInputs) as BucketInput[]} display={(value) => bucketInputs[value].label} />
    <Select label="Initial bucket capacity" value={initial} change={setInitial} options={bucketCapacities} /></>}>
    <p>OpenJDK 21 model with load factor 0.75, no removals and lazy allocation on the first put. Key IDs define equality in these fixtures. Bucket contents below are shown in insertion order for readability.</p>
    <p>Input as ID and raw hash <code>{bucketInputs[input].keys.map(([id, hash]) => id + ":" + hash).join(", ")}</code></p>
    <PredictionReveal key={input + initial} legend="How is the final key's bucket represented?" choices={bucketChoices}
      answer={result.answer} revealLabel="Reveal hash bucket trace">
      <p>Final capacity <strong>{last.capacity}</strong> · Bucket <strong>{last.bucket}</strong> · Keys in bucket <strong>{last.entries.length}</strong></p>
      <ol className="collection-trace" aria-label="Bucket after each put">{result.steps.map((row) => <li key={row.put}>
        <strong>Put {row.put} · key {row.id} · size {row.size}</strong>
        <code>{row.capacity} buckets → bucket {row.bucket} → {row.tree ? "tree" : "list"} [{row.entries.join(", ")}]</code>
      </li>)}</ol>
      <p>Compare the crowded table with spread hashes. A resize can come from overall load or a bin's request to treeify. Equal-key replacement does not increase size.</p>
    </PredictionReveal>
  </Experiment>;
}

export function ListCostPlayground() {
  const [size, setSize] = useState<number>(8);
  const [position, setPosition] = useState<CostPosition>("middle");
  const [action, setAction] = useState<CostAction>("remove");
  const result = costExperiment(size, position, action);
  return <Experiment title="List operation cost playground"
    prompt="Compare indexed work in an ArrayList and LinkedList. Each list starts full of integer values 0 through size minus one."
    controls={<><Select label="List size" value={size} change={setSize} options={costSizes} />
    <Select label="List position" value={position} change={setPosition} options={Object.keys(costPositions) as CostPosition[]}
      display={(value) => costPositions[value]} />
    <Select label="List operation" value={action} change={setAction} options={Object.keys(costActions) as CostAction[]}
      display={(value) => costActions[value]} /></>}>
    <p>Index <strong>{result.index}</strong>. The model counts array slot shifts and links traversed separately. Neither count represents elapsed time, allocation or total machine instructions.</p>
    <PredictionReveal key={position + action + size} legend="Which extra work occurs?" choices={costChoices}
      answer={result.answer} revealLabel="Reveal operation work">
      <dl className="java-contracts" aria-label="Array movement and linked traversal">
        <div><dt>ArrayList</dt><dd>Direct index → {result.shifts} shifted references</dd></div>
        <div><dt>LinkedList</dt><dd>{result.from} → {result.hops} link traversals → index</dd></div>
        <div><dt>Public result</dt><dd>Value {result.index} · size {result.sizeAfter}</dd></div>
      </dl>
      {action === "remove" && <p>After locating the node, LinkedList relinks neighbors. ArrayList clears its old final slot after shifting. Those fixed steps are outside the displayed counts.</p>}
    </PredictionReveal>
  </Experiment>;
}

export function AtomicUpdatePlayground() {
  const [input, setInput] = useState<keyof typeof counterInputs>("weighted");
  const [mode, setMode] = useState<keyof typeof counterModes>("separate");
  const result = counterExperiment(input, mode);
  return <Experiment title="Atomic update playground"
    prompt="Predict whether two updates to the same counter both survive. In the separate-call trace both reads precede writes, and A writes before B. The merge trace lets both calls finish in either order."
    controls={<><Select label="Worker contributions" value={input} change={setInput}
      options={Object.keys(counterInputs) as (keyof typeof counterInputs)[]} display={(value) => counterInputs[value].label} />
    <Select label="Counter update" value={mode} change={setMode}
      options={Object.keys(counterModes) as (keyof typeof counterModes)[]} display={(value) => counterModes[value]} /></>}>
    <p>Counter starts at 0. A contributes {counterInputs[input].values[0]}, B contributes {counterInputs[input].values[1]}.</p>
    <PredictionReveal key={input + mode} legend="Do both updates survive?" choices={counterChoices}
      answer={result.answer} revealLabel="Reveal update trace">
      <pre className="java-output">{result.output}</pre>
      <ol className="collection-trace" aria-label="Coordinated counter steps">
        {result.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p>Separate calls allow other outcomes under other schedules. The test forces this schedule. Atomic merge protects one mapping.</p>
    </PredictionReveal>
  </Experiment>;
}

export function QueueHandoffPlayground() {
  const [capacity, setCapacity] = useState<number>(1);
  const [schedule, setSchedule] = useState<keyof typeof queueSchedules>("late");
  const result = queueExperiment(capacity, schedule);
  return <Experiment title="Bounded queue handoff playground"
    prompt="An empty FIFO queue receives an immediate offer of A and B in that order. A single consumer takes once. Select when the take is allowed and predict admission of B."
    controls={<><Select label="Queue capacity" value={capacity} change={setCapacity} options={queueCapacities} />
    <Select label="Consumer schedule" value={schedule} change={setSchedule}
      options={Object.keys(queueSchedules) as (keyof typeof queueSchedules)[]} display={(value) => queueSchedules[value]} /></>}>
    <p>The fixture uses latches for the displayed order. There is no timeout-based admission or retry in this trace.</p>
    <PredictionReveal key={schedule + capacity} legend="Does the second offer admit job B?" choices={queueChoices}
      answer={result.answer} revealLabel="Reveal queue handoff">
      <pre className="java-output">{result.output}</pre>
      <ol className="collection-trace" aria-label="Coordinated handoff steps">
        {result.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p>After a failed offer, the caller must decide how to handle the job. A later take does not retroactively admit it.</p>
    </PredictionReveal>
  </Experiment>;
}
