import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function PredictionReveal({ legend, choices, answer, revealLabel, separateOutput, headingLevel = 4, savedChoice, onCheck, children }: {
  legend: string;
  choices: readonly string[];
  answer: string;
  revealLabel: string;
  separateOutput?: boolean;
  headingLevel?: 3 | 4;
  savedChoice?: number;
  onCheck?: (choice: number) => void;
  children: ReactNode;
}) {
  const id = useId();
  const [prediction, setPrediction] = useState("");
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const showing = onCheck ? savedChoice !== undefined : revealed;
  const selected = onCheck && savedChoice !== undefined ? choices[savedChoice] : prediction;
  useEffect(() => { if (showing) heading.current?.focus(); }, [showing]);

  const Heading = headingLevel === 3 ? "h3" : "h4";
  return showing ? <div className="java-evidence comparator-result">
    <Heading ref={heading} tabIndex={-1}>{selected === answer ? "Prediction matched" : "Prediction differed"}{!separateOutput && " · " + answer}</Heading>
    {separateOutput && <pre className="java-output" aria-label="Program output">{answer}</pre>}
    {children}
  </div> : <form onSubmit={(event) => {
    event.preventDefault();
    if (!prediction) return;
    if (onCheck) onCheck(choices.indexOf(prediction));
    else setRevealed(true);
  }}>
    <fieldset className="java-options prediction-choices"><legend>{legend}</legend>
      {choices.map((choice) => <label key={choice}>
        <input type="radio" name={id} checked={prediction === choice} onChange={() => setPrediction(choice)} /><span>{choice}</span>
      </label>)}
    </fieldset>
    <div className="java-actions"><button type="submit" className="primary-btn" disabled={!prediction}>{revealLabel}</button></div>
  </form>;
}
