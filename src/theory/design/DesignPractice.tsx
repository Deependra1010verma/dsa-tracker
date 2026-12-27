import {machineFor,machineIndex} from "../../api/career/machineIndex";
import {patterns} from "../../api/learning/patterns";
import {withDetour} from "../continuation";
import {lldTeaching} from "./lldTeaching";
import {patternTeaching} from "./patternTeaching";

export function DesignLibrary(){
 return <details className="course-plan">
   <summary>Machine coding · 18 rounds and 23 patterns</summary>
   <p>Choose a time budget in Interview Lab. Lock your design and open the Java workspace to test it. Reports and discussions are ungraded.</p>
   <details><summary>How to finish a round</summary>
     <p>Clarify the refusal case and lock your plan. Implement it, run a normal and a failing example, then submit your observations. Adapt to the new requirement, rerun both examples and defend your trade-off before comparing solutions.</p>
     <ul>
       <li>Requirements. State the normal result, refusal and which fields must stay unchanged on failure.</li>
       <li>Design. Name the owner of each invariant, draw one critical interaction and compare a simpler implementation.</li>
       <li>Evidence. Demonstrate a boundary test and a changed-requirement test. For concurrency, report both outcomes and final durable state where applicable.</li>
       <li>Defense. Explain where the design stops scaling, which constraint would justify a new abstraction and what your tests leave unverified.</li>
     </ul>
     <p>Topic completion uses independent concept checks. Java judges verify the observed behavior of their fixtures. Assess the design rationale and communication separately.</p>
   </details>
   {[45,60,90,120].map(minutes=><details key={minutes}><summary>{minutes} minute rounds</summary>
     <ul>{machineIndex.filter(m=>m.minutes===minutes).map(m=><li key={m.key}><a href={"#career/interviews/external/"+m.key}>{m.title}</a> · <a href={"#learn/topic/"+m.key+"/overview"}>Review concept</a></li>)}</ul></details>)}
   <details><summary>Find a pattern</summary>
     <p>Start with Strategy, Adapter, Builder, Observer and State. Identify the change first. A guard or constructor may be enough.</p>
     {["Creational","Structural","Behavioral"].map(group=><details key={group}><summary>{group}</summary><ul>
       {patterns.filter(p=>p.group===group).map(p=><li key={p.id}><a href={"#learn/topic/"+p.topic+"/overview"}>{p.title}</a> · <a href={"#learn/topic/"+p.topic+"/pattern-"+p.seed+"-write"}>Practice</a></li>)}
     </ul></details>)}
   </details>
   <p><a href="#career/projects/new/lending">Build the guided lending project</a></p>
 </details>;
}

export default function DesignPractice({topic}:{topic:string}){
 const machine=machineFor(topic),guide=lldTeaching[topic];
 if(!guide)return null;
 return <>
   <details><summary>Interview reasoning and Hinglish</summary><p>{guide.en}</p><p lang="hi-Latn">{guide.hi}</p></details>
   {patterns.filter(p=>p.topic===topic).map(p=>{
     const item=patternTeaching[p.id];
     return <details key={p.id}><summary>{p.title} · {item.problem}</summary>
       <p>{item.evolution}</p><p>{item.tradeoff}</p><p lang="hi-Latn">{item.hi}</p>
       <a href={withDetour("#learn/topic/"+topic+"/pattern-"+p.seed+"-write")}>Implement {p.title} in Java →</a>
     </details>;
   })}
   {machine && <p><a href={"#career/interviews/external/"+topic}>Machine coding · {machine.title} →</a></p>}
 </>;
}
