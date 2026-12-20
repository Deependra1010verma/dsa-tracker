import "./design.css";
import {Fragment,useState} from "react";
import {continuation,rememberChapter} from "../continuation";
import {parkingTrace,parkingAction,paymentOutcome,paymentCode} from "./models";
import "../spring/request.css";

const classes=[
 ["Lot","enter / exit","Owns the ticket index. Serializes selection and insertion under one monitor."],
 ["Ticket","plate, bay, active","One ticket refers to one bay. Closing replaces the active record."],
 ["Bay","id, kind","Capacity is fixed. Only active tickets exclude a bay from selection."],
 ["Checkout","charge(method, units)","Chooses a payment handler. It need not understand each provider."],
 ["Gateway","charge(units)","Defines the behavior a payment provider must supply."],
 ["FakeGateway","charge(units)","Implements Gateway and records calls so refusal and dispatch can be checked."]
] as const;
const methods=[
 'if (smallest) eligible.sort((a,b) -> Integer.compare(size(a.kind()), size(b.kind())));\nBay selected = eligible.getFirst();\ntickets.put(nextTicket++, new Ticket(plate, selected, true));',
 'if (eligible.isEmpty()) return "No compatible bay";',
 'tickets.put(id, new Ticket(ticket.plate(), ticket.bay(), false));\nint charge = hourly ? 3 * Math.ceilDiv(minutes, 60) : 5;',
 'if (!ticket.active()) return "Ticket already closed";'
];
export default function Walkthrough({topic}:{topic:string}){
 const hash=location.hash;
 const [chapter,set]=useState(()=>{
   const c=continuation();
   return c?.hash===hash && c.chapter!==undefined?c.chapter:["lld:strategy","lld:boundaries","lld:refactoring"].includes(topic)?24:0;
 });
 const view=Math.floor(chapter/8),i=chapter%8,parking=view<3;
 const selected=classes[view];
 function jump(next:number){set(next);rememberChapter(hash,next);}
 const [first,small]=(["first","smallest"] as const).map(fit=>parkingTrace(fit,"hourly")[i]);
 const method=(["card","voucher","wallet"] as const)[i];
 const before=paymentOutcome("switch",method,true,i!==2),after=paymentOutcome("registry",method,true,i!==2);
 const action=i===2||i===4?"exit":"enter";
 const code=parking?methods[i===2?2:i===4?3:small.result.startsWith("Allocated")?0:1]:paymentCode.registry;
 return <article className="receipt-trace design-walk" aria-label="Java design walkthrough">
   <label>Example<select value={parking?"lot":"payment"} onChange={e=>jump(e.target.value==="lot"?0:24)}>
     <option value="lot">Parking · allocation and release</option><option value="payment">Payments · remove a switch</option>
   </select></label>
   <div className="design-classes" role="group" aria-label="Inspect a class">
     {classes.map(([name,member],n)=>(n<3)===parking && <Fragment key={name}>
       {n%3!==0 && <span aria-hidden="true">{parking?(n===1?"◆─*":"→1"):(n===4?"→":"◁··")}</span>}
       <button aria-label={name} aria-pressed={view===n} onClick={()=>jump(n*8+i)}>
         <strong>{name}</strong><small>{member}</small>
       </button>
     </Fragment>)}
   </div>
   <p>{parking?"A lot owns zero or more tickets. Each ticket refers to one bay.":"Checkout depends on Gateway. FakeGateway implements that interface."}</p>
   <p><strong>{selected[0]}</strong> · {selected[2]}</p>
   <div aria-live="polite">
     <small>Guided Java 21 trace · {i+1} of {parking?5:3}</small>
     <h2>{parking?parkingAction[i].label:"Charge by "+method}</h2>
     {parking?<><ol className="design-calls">
         <li>Desk → Lot.{action}</li>
         <li>Lot → {action==="enter"?"filter free bays by size":"check ticket #1 before charging"}</li>
         <li>Lot → Desk · {i===4?"reject duplicate exit, no charge":i===2?"close ticket #1 and release bay":"return allocation or refusal"}</li>
       </ol>
       <p>First fit · {first.result}<br/>Smallest fit · {small.result}</p>
       <p>Smallest-fit tickets · {small.lot.tickets.map(t=>"#"+t.id+" in "+t.bay+" "+(t.active?"active":"closed")).join(", ")}</p>
       <p>{["Keep the van bay free for a larger vehicle.","First fit used the only van space for a compact car.","Two started hours at three credits each.","A new ticket owns the released bay.","The closed ticket cannot release the new occupant."][i]}</p>
     </>:<><ol className="design-calls">
         <li>Client → Checkout.charge({method}, 5)</li>
         <li>Checkout → gateways.get({method})</li>
         <li>{after.calls?"Checkout → Gateway.charge(5)":"Checkout → refuse"}</li>
         <li>Checkout → Client · {after.status}</li>
       </ol>
       <details><summary>Before · fixed branches · {before.status} · {before.calls} {before.calls===1?"call":"calls"}</summary><pre>{paymentCode.switch}</pre></details>
       <p>After · registry with voucher · {after.status} · {after.calls} {after.calls===1?"call":"calls"}</p>
       <p>{["Existing card behavior is preserved.","Adding a voucher only changes registration.","A decline still invokes the provider once."][i]}</p>
     </>}
     <pre>{code}</pre>
   </div>
   <div className="receipt-actions">
     <button disabled={!i} onClick={()=>jump(chapter-1)}>Previous call</button>
     <button className="primary-btn" disabled={i===(parking?4:2)} onClick={()=>jump(chapter+1)}>Next call</button>
     <button onClick={()=>jump(view*8)}>Reset trace</button>
   </div>
   <small>Java fixture excerpts. Each step is a complete request. The diagrams omit infrastructure and remote failures.</small>
 </article>;
}
