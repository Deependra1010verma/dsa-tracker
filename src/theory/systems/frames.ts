import {deliveryTrace} from "../devops/frames";
import {modelFor,simulations} from "../../api/learning/simulation";
import {schedule,lockTrace,allocationTrace,translate,accesses,tcpAck} from "./models";

type Frame=[event:string,state:string,reason:string];
export function replacement(input:string,policy:number){
  const frames:string[]=[],history:string[]=[],steps:Frame[]=[];
  let faults=0;
  for(const [i,page] of [...input].entries()){
    let action="Hit";
    if(!frames.includes(page)){
      faults++;
      action="Cold load";
      if(frames.length===3){
        const distance=(p:string)=>{
          if(policy===0)return -frames.indexOf(p);
          if(policy===1)return i-history.lastIndexOf(p);
          const next=input.indexOf(p,i+1);
          return next<0?Infinity:next;
        };
        const victim=frames.reduce((a,b)=>distance(a)>=distance(b)?a:b);
        frames.splice(frames.indexOf(victim),1);
        action="Replace "+victim;
      }
      frames.push(page);
    }
    history.push(page);
    steps.push(["Read "+page+" · "+action,"Frames "+frames.join(" · ")+" | Faults "+faults,
      ["Oldest admission leaves. Hits keep admission order.","Evict the least recently touched page. History "+history.join(" "), "Look ahead for the farthest reuse. Remaining sequence "+(input.slice(i+1)||"empty")][policy]]);
  }
  return {steps,faults};
}
function route(s:number):Frame[]{
  const steps:Frame[]=[];
  const add=(...row:Frame)=>steps.push(row);
  add("Browser",s===13?"GET /receipt-status/A · Accept-Language: hi":"POST /receipts · A · 100 cents",
    "One authenticated buyer, fresh connection. Follow the first attempt.");
  if(s===1)return [...steps,["Resolver","SERVFAIL · no socket","No address returned. Compare authority and resolver health before inspecting Spring."]];
  add("DNS","receipts.example → 192.0.2.8","Synthetic answer for the ingress. No network requests are sent.");
  if(s===2 || s===3)return [...steps,s===2?["TCP","SYN → RST · refused","Check listener and active rejection. There was a reply."]:["TCP","SYN → silence · timeout","No SYN-ACK before deadline. Loss, filtering or an unresponsive peer remain possible."]];
  if(s===12)return [...steps,["TCP and TLS","SYN / SYN-ACK / ACK · TLS reference name mismatch","The certificate can chain to a trusted issuer and still fail service identity. No HTTP request was sent in this trace."]];
  add("TCP and TLS","Established → identity accepted","Fresh HTTPS transport in this simplified model. Application authentication is separate.");
  if(s===5)return [...steps,["Ingress","503 · zero ready targets","Both readiness checks failed. Check probe paths before assuming a capacity problem."]];
  add("Reverse proxy",s===4?"B draining · A → A → A":"Both ready · B → A → B", "Round robin starts with B. The first assignment carries A’s receipt. The next two illustrate unrelated arrivals.");
  if(s===6)return [...steps,["Upstream parser","502 · malformed status line","Invalid upstream framing. Check protocol and port. No valid Spring response observed."]];
  if(s===13)return [...steps,
    ["Edge HTTP cache","GET /receipt-status/A · Accept-Language: hi","The response uses an HTTP cache in this synthetic scenario."],
    ["Browser response","200 · Age: 42 · wrong language","Compare response selection and Vary. A valid 200 does not establish that the cache selected the correct variant."]];
  if(s===14){
    add("Gateway deadline","504 · 500 ms","The gateway sent its timeout response. It cannot establish the transaction outcome.");
    add("OS and JVM worker","Ready → running · late dispatch","Correlate worker ID, queue delay and the request ID before blaming PostgreSQL.");
    add("Spring controller","Valid DTO → service proxy","The client-facing connection ended. This synthetic service does not cancel the in-flight transaction.");
    add("Repository → PostgreSQL","INSERT receipt and outbox · COMMIT 560 ms","The independent scoped ledger contains one receipt and one pending delivery.");
    add("Browser retry","Same key and payload","The service deduplicates this identical replay under the original key. Resolve the original transaction before making another write.");
    add("Response","200 · one receipt, one job","The service returns the stored result through the proxy.");
    return steps;
  }
  if(s===7)return [...steps,["Upstream deadline","504 · 500 ms elapsed","Gateway timed out waiting. Backend completion remains unknown. Reconcile A before retrying."]];
  add("JVM worker",s===8?"Runnable · 320 ms wait":"Runnable · 2 ms wait",s===8?"The group exhausted its CPU quota. Compare throttled time with monitor waits.":"The scheduler dispatches a platform worker before controller execution.");
  add("Spring MVC","BUYER → valid DTO → service","Security and validation succeed. The service proxy begins a transaction.");
  if(s===9)return [...steps,["Connection checkout","503 · 600 ms · zero statements","Two leases held. No SQL ran. Here the proxy budget exceeds the pool timeout."]];
  add("PostgreSQL","Lease acquired · claim and pending job","A unique owner and key protect the claim. Both writes belong to one transaction.");
  add("Durability",s===10?"Sync 180 ms · committed":"Sync 4 ms · committed","The model waits for WAL flush. Compare device queues with execution and checkout time.");
  add("Delivery",s===11?"Response lost · row remains":"201 Created · /receipts/A","A committed transaction survives response failure.");
  if(s===11)add("Replay","200 · one receipt, one job","Same owner, key and payload. Lookup returns the original result.");
  return steps;
}
export function runModel(id:string,s:number,input:string):{steps:Frame[];summary:string;assumption:string;question:string;choices:string[];expected:string;cpu?:ReturnType<typeof schedule>}{
  if(id.startsWith("devops:"))return deliveryTrace(id,s,input);
  const model=modelFor(id),steps:Frame[]=[];
  const add=(...row:Frame)=>steps.push(row);
  let cpu:ReturnType<typeof schedule>|undefined;
  let choices:string[]=[],expected="";
  let assumption="",question="",summary="";
  if(model==="os:scheduling"){
    const jobs=["A","B","C"].map((id,i)=>({id,arrival:+input[2*i],burst:+input[2*i+1],priority:3-i}));
    cpu=schedule(jobs,(["fcfs","sjf","rr","srtf","priority"] as const)[s],+input[6]);
    const {slots,metrics}=cpu;
    let switches=0;
    slots.forEach((slot,i)=>{
      const prev=slots[i-1]?.id;
      const change=prev && prev!=="Idle" && slot.id!=="Idle" && prev!==slot.id;
      if(change)switches++;
      const remaining=jobs.find(j=>j.id===slot.id)?.burst;
      const used=slots.slice(0,i+1).reduce((n,x)=>n+(x.id===slot.id?x.end-x.start:0),0);
      add(slot.id+" · "+slot.start+"–"+slot.end,"Ready behind at dispatch: "+(slot.waiting.join(", ")||"none"),
        (change?"Save "+prev+" registers and restore "+slot.id+". ":"")+(remaining?remaining+" burst − "+used+" used = "+(remaining-used)+" left.":"Advance to the next arrival."));
    });
    assumption="One CPU, known bursts, zero switch cost. SRTF rechecks on arrival. Priority is non-preemptive C > B > A. Break ties by arrival then name. RR admits arrivals before requeue.";
    question="Which job finishes first? Predict the wait for A.";
    choices=jobs.map(j=>j.id);
    expected=metrics.map((m,i)=>({id:m.id,end:m.turnaround+jobs[i].arrival})).sort((a,b)=>a.end-b.end)[0].id;
    summary=metrics.map(m=>m.id+" turnaround "+m.turnaround+" − "+jobs.find(j=>j.id===m.id)!.burst+" = "+m.wait+" wait, response "+m.response).join("\n")+"\nDirect task switches "+switches+" · Mean wait "+(metrics.reduce((n,m)=>n+m.wait,0)/3).toFixed(2);
  }else if(model==="os:faults"){
    const result=replacement(input,s);
    steps.push(...result.steps);
    choices=Array.from({length:input.length},(_,i)=>String(i+1));
    expected=String(result.faults);
    summary=result.faults+" faults in "+input.length+" accesses";
    assumption="Three initially empty frames in admission order. Optimal knows the future and is a comparison bound.";
    question="How many faults, including cold loads?";
  }else if(model==="os:paging"){
    const item=accesses[s],p=translate(item),end=translate(item,true);
    add("Split "+item.address,"VPN "+p.page+" · offset "+p.offset,"Divide by 4096 and keep the remainder.");
    add("TLB",p.tlb?"Hit":"Miss",p.tlb?"Use the cached frame.":"Walk the table. This alone is not a page fault.");
    if(!p.tlb)add("Page table",p.result,p.frame?"Present mapping.":item.valid?"Load into frame 12 and retry.":"No legal mapping. Reject access.");
    choices=["Reject access","Resolve without fault","Load then retry"];
    expected=choices[!item.valid?0:item.resident===null?2:1];
    summary=end.physical===null?"Invalid access":end.frame+" × 4096 + "+end.offset+" = "+end.physical;
    assumption="4 KiB pages. Fixed mappings and a free frame for demand loading.";
    question="Will address "+item.address+" resolve? Preserve the offset.";
  }else if(model==="os:deadlock" && s>=2){
    const claims=[{id:"A",held:2,need:2},{id:"B",held:1,need:1}];
    const result=allocationTrace(s===2?1:0,claims);
    add("Initial resources","Free "+(s===2?1:0)+" · A holds 2, needs up to 2 more · B holds 1, needs up to 1 more","The requests are declared maximum remaining needs, not claims that both are currently blocked.");
    for(const step of result.steps)add(step.id+" can finish","Free "+step.before+" → "+step.after,"Temporarily grant "+step.need+", then release that grant and the resources already held.");
    if(!result.safe)add("No safe sequence","Pending "+result.pending.join(", "),"No task can receive its full remaining claim. Unsafe means no guaranteed completion order under these declared maxima.");
    assumption="One resource type, fixed maximum claims, and tasks release resources on finishing.";
    question="Is there a safe order that covers all declared claims?";
    choices=["Safe","Unsafe"];expected=result.safe?"Safe":"Unsafe";
    summary=result.safe?"Safe order: "+result.steps.map(step=>step.id).join(" → "):"Unsafe under the stated claims. This is not proof of a current deadlock.";
  }else if(model==="os:deadlock"){
    for(const f of lockTrace(!!s)){
      const edges=[...Object.entries(f.owners).map(([l,w])=>l+" → "+w),...Object.entries(f.waiting).map(([w,l])=>w+" → "+l)];
      add(f.worker+" · "+f.lock,edges.join("   |   ")||"All free",f.cycle?"A → L2 → B → L1 → A. Neither can progress.":"Follow each request to the current owner.");
    }
    assumption="Single-instance locks. Resource → worker means ownership. Worker → resource means request.";
    choices=["Yes","No"];expected=choices[s?0:1];
    question="Can both workers finish?";summary=s?"Both release their locks.":"Circular wait.";
  }else if(model==="os:sync"){
    let count=0;
    const local:Record<string,number>={};
    for(const op of s?["A","a","B","b"]:["A","B","a","b"]){
      const worker=op.toUpperCase(),read=op===worker;
      if(read)local[worker]=count;else count=local[worker]+1;
      add(worker+(read?" reads":" writes"),"Shared "+count+" · A read "+(local.A??"–")+" · B read "+(local.B??"–"),read?(s?"Acquire the mutex before reading.":"Read a private snapshot."):"Store "+local[worker]+" + 1."+(s?" Release mutex.":""));
    }
    assumption="Two increments from zero. Sequentially consistent teaching trace. The mutex covers read and write.";
    choices=["0","1","2"];expected=String(count);
    question="What is the final count?";summary="Final count "+count;
  }else if(model==="net:dns"){
    add("Stub → resolver",["No entry","Age 20 s","Age 70 s","NXDOMAIN age 10 s"][s],"Compare age with the entry lifetime.");
    if(s===0||s===2){
      add("Resolver → root","Referral to TLD","No usable cached answer or delegation.");
      add("Resolver → TLD","Referral to authority","Follow the zone delegation.");
      add("Authority","192.0.2.8 · TTL 60","Cache this synthetic A record.");
    }
    summary=s===3?"NXDOMAIN · 30 − 10 = 20 s left":s===1?"192.0.2.8 · 60 − 20 = 40 s left":"192.0.2.8 · three upstream exchanges";
    choices=["0","1","2","3"];expected=choices[s===0||s===2?3:0];
    question="How many upstream requests are needed?";assumption="Empty delegations, positive TTL 60 s, negative TTL 30 s. No stale serving or aliases.";
  }else if(model==="net:tcp"){
    const a=tcpAck(100,0,"syn"),b=tcpAck(700,0,"syn");
    add("Client → server","SYN 100","Client enters SYN-SENT.");
    add("Server → client","SYN 700 · ACK "+a,"Server enters SYN-RECEIVED.");
    add("Client → server","ACK "+b,"Both established once the ACK arrives.");
    add("Range 101–200",s?"Lost":"ACK 201","A hundred bytes starting at 101.");
    add("Range 201–300",s?"Buffer · ACK 101":"ACK 301","Only contiguous bytes advance the cumulative ACK.");
    if(s)add("Retransmit 101–200","Timer fires → ACK 301","One duplicate ACK alone does not trigger classic fast retransmit. The buffered range now joins.");
    add("Client half-close","FIN 301 → ACK 302","Client enters FIN-WAIT-2 after ACK. Server can still send.");
    add("Server closes","FIN 701 → ACK 702","Client waits in TIME-WAIT. Server closes after final ACK.");
    choices=["100","101","201","301"];expected=s?"101":"301";
    question="Which ACK follows the second range?";summary=s?"101 until gap repair, then 301":"301 without retransmission";
    assumption="No wrap, immediate ACKs and enough buffering. One-way data. No congestion-window or timer tuning model.";
  }else{
    steps.push(...route(s));
    choices=["Before HTTP","Gateway","Application pool","Successful response","Reconciled retry"];
    expected=choices[[3,0,0,0,3,1,1,1,3,2,3,4,0,3,4][s]];

    question="Where does the trace end? Identify the cause of any delay and rule out a competing explanation.";
    summary=steps.at(-1)![1];assumption="Synthetic receipt timeline with one changed condition. Timings and gateway policies are illustrative.";
  }
  steps.unshift([simulations[id][s],"Predict before stepping",question]);
  return {steps,summary,assumption,question,choices,expected,cpu};
}
