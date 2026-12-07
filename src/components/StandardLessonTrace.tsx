import { useId, useState } from "react";
import type { StandardLesson, TraceExperiment } from "../api/learning/standardLesson";
import { PredictionReveal } from "./PredictionReveal";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

export function StandardLessonTrace({ experiment, fixtures }: { experiment: TraceExperiment; fixtures: StandardLesson["fixtures"] }) {
  const id = useId();
  const [index, setIndex] = useState(0);
  const example = experiment.cases[index];
  const select = id + "-scenario";
  return <section className="java-trace standard-trace" aria-labelledby={id}>
    <h3 id={id}>{experiment.title}</h3>
    <p>{experiment.prompt}</p>
    <p>{experiment.assumptions}</p>
    <label htmlFor={select}>Scenario</label>
    <select id={select} value={index} onChange={(event) => setIndex(Number(event.target.value))}>
      {experiment.cases.map(({ label }, position) => <option key={label} value={position}>{label}</option>)}
    </select>
    <div className="collection-preview">
      <SyntaxCodeBlock language="java" code={fixtures[example.fixture].source} />
    </div>
    <PredictionReveal key={example.label} legend="What does the program print?" choices={example.choices}
      answer={example.answer} revealLabel="Reveal trace" separateOutput={example.answer.includes("\n")}>
      <ol className="collection-trace" aria-label="Program states">
        {example.steps.map(([label, state], position) => <li key={position}><strong>{label}</strong> <code>{state}</code></li>)}
      </ol>
    </PredictionReveal>
  </section>;
}
