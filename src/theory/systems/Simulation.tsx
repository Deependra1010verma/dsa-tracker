import {deliveryInputs} from "../../api/learning/deliveryModes";
import {Gantt,lockDiagram,memoryDiagram} from "./Labs";
import {lockTrace} from "./models";
import {StoryDiagram} from "../film/StoryDiagram";
import "./systems.css";
import {useState} from "react";
import {continuation,rememberChapter} from "../continuation";
import {decodeSimulation,encodeSimulation,modelFor,simulations} from "../../api/learning/simulation";
import {runModel} from "./frames";
import "../spring/request.css";
import "./simulation.css";

export default function Simulation({topic}:{topic:string}){
  const hash=location.hash,model=modelFor(topic),options=simulations[topic];
  const ops=topic.startsWith("devops:"),knob=deliveryInputs[topic];
  const cpu=model==="os:scheduling",pages=model==="os:faults";
  const [cursor,set]=useState(()=>{
    const c=continuation();
    return (c?.hash===hash && decodeSimulation(topic,c.chapter??0)) ||
      {scenario:0,index:0,prediction:0,input:cpu?"0612232":pages?"123141":""};
  });
  const {input,scenario,prediction}=cursor;
  const {steps,summary,assumption,question,choices,expected,cpu:run}=runModel(topic,scenario,input);
  const index=Math.min(cursor.index,steps.length-1),[event,state,reason]=steps[index];
  const final=index===steps.length-1;
  function jump(n:number,s=scenario,value=input,pick=n?prediction:0){
    set({index:n,scenario:s,input:value,prediction:pick});
    rememberChapter(hash,encodeSimulation(value,s,n,pick));
  }
  const digit=(i:number,label:string,min:number)=><label>{label}
    <select aria-label={label} value={input[i]} onChange={e=>jump(0,scenario,input.slice(0,i)+e.target.value+input.slice(i+1))}>
      {Array.from({length:10-min},(_,k)=><option key={k}>{k+min}</option>)}
    </select></label>;
  return <section className="receipt-trace system-sim" aria-label="Systems simulation">
    <label>{cpu||pages?"Policy":"Scenario"}
      <select aria-label="Simulation scenario" value={scenario} onChange={e=>jump(0,+e.target.value)}>
        {options.map((name,i)=><option key={name} value={i}>{name}</option>)}
      </select>
    </label>
    {knob && <label>{knob[0]}<select aria-label={knob[0]} value={input||String(knob[1])} onChange={e=>jump(0,scenario,e.target.value)}>
      {Array.from({length:9},(_,i)=><option key={i}>{i+1}</option>)}</select></label>}
    {cpu && <div className="sim-jobs">{["A","B","C"].map((id,i)=><div key={id}>
      {digit(i*2,id+" arrival",0)}{digit(i*2+1,id+" burst",1)}
    </div>)}{scenario===2 && digit(6,"Quantum",1)}</div>}
    {pages && <form key={input} onSubmit={e=>{
      e.preventDefault();
      jump(0,scenario,String(new FormData(e.currentTarget).get("pages")));
    }}><label>Page references · up to 10 digits<input name="pages" inputMode="numeric" required pattern="[0-9]{1,10}" defaultValue={input}/></label>
      <button>Apply sequence</button></form>}
    <p><small>Deterministic model · {assumption}</small></p>
    {ops&&<p>{question}</p>}
    <div aria-live="polite">
      <small>Step {index+1} of {steps.length}</small>
      <h2>{event}</h2>
      {index>0 && (run ? <Gantt run={{...run,slots:run.slots.slice(0,index)}} active={index-1}/> :
        model==="os:deadlock" && scenario<2? <StoryDiagram diagram={lockDiagram(lockTrace(!!scenario)[index-1])}/> :
        model==="os:paging" && final? <StoryDiagram diagram={memoryDiagram(scenario,final && scenario===2)}/> :
        <div className="sim-strip">{steps.slice(1,index+1).map(([label],i)=><span key={i} aria-current={i+1===index?"step":undefined}>{label}</span>)}</div>)}
      <strong>{state}</strong><p>{reason}</p>
      {final && summary!==state && <pre>{summary}</pre>}
    </div>
    {index===0 && <label>Prediction · optional
      <select aria-label="Your prediction" value={prediction} onChange={e=>jump(0,scenario,input,+e.target.value)}>
        <option value={0}>Choose an outcome</option>
        {choices.map((c,i)=><option key={c} value={i+1}>{c}</option>)}
      </select>
    </label>}
    {final && prediction>0 && <p role="status">You predicted {choices[prediction-1]}. The model gives {expected}. This is ungraded practice.</p>}
    <div className="sim-buttons">
      <button disabled={!index} onClick={()=>jump(index-1,scenario,input,prediction)}>Previous step</button>
      <button className="primary-btn" disabled={final} onClick={()=>jump(index+1)}>Next step</button>
      <button onClick={()=>ops?jump(0,0,""):jump(0)}>Reset</button>
    </div>
    <details key={input+"-"+scenario}><summary>Compare outcomes</summary>
      <p>{question}</p>
      {options.map((name,i)=><div key={name}><b>{name}</b><pre>{runModel(topic,i,input).summary}</pre></div>)}
    </details>
    {model==="net:net-interview" && <details><summary>What to inspect before assigning a cause</summary>
      <p>Match request IDs at the browser, edge and service. Read timing and state at the first boundary whose expected event is absent. Record the exact status producer. Check the receipt ledger separately when a response was lost.</p>
      <p>This is a synthetic timeline. The course loopback fixture measures refusal and timeouts on loopback. DNS, TLS, scheduler and device events in this model are illustrative.</p>
    </details>}
    {model==="net:net-interview" && <p><a href="#learn/topic/spring:spring-interview/request/reference">Inspect Spring and SQL</a> · <a href="#career/projects/receipts">Receipt project</a></p>}
    {model==="net:net-interview" && final && <p><a href={"#learn/topic/"+topic+"/systems-"+topic.replace(":","-")+"-debug"+(hash.endsWith("/reference")?"/reference":"")}>Investigate a new failure →</a></p>}
    <a href={"#learn/topic/"+topic+(ops?"/ops-"+topic.slice(7):"/systems-"+topic.replace(":","-"))+"-write"+(hash.endsWith("/reference")?"/reference":"")}>Work through a case →</a>
  </section>;
}
