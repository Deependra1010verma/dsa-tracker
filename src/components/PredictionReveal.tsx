import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function PredictionReveal({ legend, choices, answer, revealLabel, children }: {
  legend: string;
  choices: readonly string[];
  answer: string;
  revealLabel: string;
  children: ReactNode;
}) {
  const id = useId();
  const [prediction, setPrediction] = useState("");
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (revealed) heading.current?.focus(); }, [revealed]);

  return revealed ? <div className="java-evidence comparator-result">
    <h4 ref={heading} tabIndex={-1}>{prediction === answer ? "Prediction matched" : "Prediction differed"} · {answer}</h4>
    {children}
  </div> : <form onSubmit={(event) => {
    event.preventDefault();
    if (prediction) setRevealed(true);
  }}>
    <fieldset className="java-options prediction-choices"><legend>{legend}</legend>
      {choices.map((choice) => <label key={choice}>
        <input type="radio" name={id} checked={prediction === choice} onChange={() => setPrediction(choice)} /><span>{choice}</span>
      </label>)}
    </fieldset>
    <div className="java-actions"><button type="submit" className="primary-btn" disabled={!prediction}>{revealLabel}</button></div>
  </form>;
}
