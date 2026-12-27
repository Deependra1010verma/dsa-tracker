import { useState } from "react";

export default function PredictionTrace({label,inputs,run}: {
  label:string;
  inputs:readonly string[];
  run:(option:number)=>readonly string[];
}) {
  const [option, setOption] = useState(0);
  const [frame, setFrame] = useState(-1);
  const frames = run(option);
  return <details className="foundation-disclosure">
    <summary>Predict and step through the example</summary>
    <label>{label}{" "}<select value={option} onChange={event=>{
      setOption(Number(event.target.value));
      setFrame(-1);
    }}>
      {inputs.map((value,i)=><option value={i} key={value}>{value}</option>)}
    </select></label>
    <p aria-live="polite">{frame<0 ? "Predict the output and say which variables change." : `Step ${frame+1} of ${frames.length}. ${frames[frame]}`}</p>
    <div className="foundation-controls">
      <button type="button" disabled={frame<0} onClick={()=>setFrame(frame-1)}>Back one step</button>
      <button type="button" disabled={frame===frames.length-1} onClick={()=>setFrame(frame+1)}>Next step</button>
      <button type="button" onClick={()=>{setOption(0);setFrame(-1);}}>Reset trace</button>
    </div>
  </details>;
}
