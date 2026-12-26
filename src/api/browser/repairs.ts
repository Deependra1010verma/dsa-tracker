// Topic-linked repairs use the same notebook, visible API and independent browser probes.
type Bug = { brief: string; code: string; defect: [string, string]; why: string; change: string };
export const repairs: Record<string, Bug> = {
  guard: {
    brief:
      "Read an unknown JSON response from /fixture/invoice on Load. Show Invalid receipt on an invalid amount. Retry with Load and display N cents only for nonnegative safe integers. Do not coerce strings.",
    code: `const [text,set]=useState("");
async function read(){
 const value:unknown=await (await fetch("/fixture/invoice")).json();
 if(value&&typeof value==="object"&&"amount" in value){
  const n=value.amount;
  if(typeof n==="number"&&Number.isSafeInteger(n)&&n>=0){set(n+" cents");return}
 }
 set("Invalid receipt");
}
return <><button onClick={read}>Load</button><output>{text}</output></>`,
    defect: ['typeof n==="number"&&Number.isSafeInteger(n)&&n>=0', "n!=null"],
    why: "Validate the field before arithmetic. A type assertion is erased during compilation.",
    change: "How would a generic Result<T> preserve a distinct missing versus invalid state?",
  },
  delegation: {
    brief:
      "Use index.html for a shelf of two buttons with nested labels, style.css for a wrapping layout and shelf.js for event delegation. Clicking the inner Tea or Bun label shows Picked Tea or Picked Bun. Keep both visible on a phone.",
    code: "return null;",
    defect: ["return null", "return null"],
    why: "The event target can be a nested span. Find the containing button within the shelf.",
    change: "How can a delegated handler support controls inserted after initial paint?",
  },
  escape: {
    brief:
      "Render the note returned by GET /fixture/note as literal text. Its angle brackets are customer data. Do not interpret them as markup.",
    code: `const [note,set]=useState("");
useEffect(()=>{fetch("/fixture/note").then(r=>r.json()).then(set)},[]);
return <p>{note}</p>`,
    defect: ["<p>{note}</p>", "<p>{note.replace(/<[^>]*>/g,'')}</p>"],
    why: "Keep the original string. Use a text node to display punctuation and markup literally.",
    change: "Which fields should be redacted before a customer screenshot leaves the support team?",
  },
  receiver: {
    brief:
      "The counter class receives the update function. Call its record method with the correct receiver. Record must increase the displayed number of calls each time.",
    code: `const [n,set]=useState(0);
class Meter{
 increment=()=>set(i=>i+1);
 record(){this.increment()}
}
const meter=new Meter();
return <><button onClick={()=>meter.record()}>Record</button><output>{n} calls</output></>`,
    defect: ["()=>meter.record()", "meter.record"],
    why: "Passing an unbound method loses its receiver. A wrapper keeps the invocation on the object.",
    change: "Where would you keep a stable handler to clean up a DOM event listener?",
  },

  queue: {
    brief:
      "Queue adds a delayed update. Rapidly press Queue twice before either callback runs. Show 2 pending, then Reset to 0 pending.",
    code: `const [n,set]=useState(0);
return <><button onClick={()=>setTimeout(()=>set(v=>v+1),350)}>Queue</button>
<button onClick={()=>set(0)}>Reset</button><output>{n} pending</output></>`,
    defect: ["set(v=>v+1)", "set(n+1)"],
    why: "Both callbacks can capture the same render. Update from the last committed value.",
    change: "How should Reset handle work still in flight?",
  },
  identity: {
    brief:
      "Preserve a draft by receipt ID when sorting. Inputs Note A and Note B start empty. Reverse flips the row order without moving note text to the wrong receipt.",
    code: `const [rows,set]=useState(["A","B"]);
return <><button onClick={()=>set([...rows].reverse())}>Reverse</button>
{rows.map((id,i)=><label key={id}>Note {id}<input/></label>)}</>`,
    defect: ["key={id}", "key={i}"],
    why: "Positional identity preserves the wrong input when a list moves. Keep a stable key or control values by ID.",
    change: "What survives if a filtered row unmounts?",
  },
  mutate: {
    brief:
      "Assign adds one technician to a job. Use an immutable state transition. Show 0 assigned initially and update for every click.",
    code: `const [team,set]=useState<number[]>([]);
return <><button onClick={()=>set([...team,team.length])}>Assign</button><output>{team.length} assigned</output></>`,
    defect: ["set([...team,team.length])", "{team.push(team.length);set(team)}"],
    why: "React can skip updates when the next state is the same object. Copy the changing branch.",
    change: "Show how to undo one assignment without modifying a previous snapshot.",
  },
  subscribe: {
    brief:
      "The supplied subscribe(listener) returns an unsubscribe function. Show 0 deliveries and count Deliver A events only while connected. Disconnect pauses counting. Connect resumes without duplicate listeners.",
    code: `const [on,set]=useState(true),[n,count]=useState(0);
useEffect(()=>{if(on)return subscribe(()=>count(i=>i+1))},[on,subscribe]);
return <><button onClick={()=>set(!on)}>{on?"Disconnect":"Connect"}</button><output>{n} deliveries</output></>`,
    defect: ["if(on)return subscribe", "if(on)subscribe"],
    why: "Changing dependencies re-runs an effect. Remove the old listener before attaching another.",
    change: "What if two feeds can deliver the same event ID?",
  },
  pager: {
    brief:
      "Fetch GET /fixture/page1 once on mount and GET /fixture/page2 once on Next. The JSON body is a string. Render Loading then PAGE1 or PAGE2. Editing the Note field must not fetch again.",
    code: `const [page,move]=useState(1),[note,type]=useState(""),[data,set]=useState("Loading");
useEffect(()=>{const c=new AbortController();set("Loading");
fetch("/fixture/page"+page,{signal:c.signal}).then(r=>r.json()).then(set).catch(()=>{});
return ()=>c.abort()},[page]);
return <><output>{data}</output><button onClick={()=>move(2)}>Next</button><label>Note<input value={note} onChange={e=>type(e.target.value)}/></label></>`,
    defect: ["[page]);", "[note]);"],
    why: "List only values that select a different resource. Cancel obsolete requests on page change.",
    change: "How would you keep the previous page usable during a slow fetch?",
  },
  toast: {
    brief:
      "Save shows Saved in a status region. Dismiss hides it. A later save should disappear automatically after one second.",
    code: `const [shown,set]=useState(false);
useEffect(()=>{if(shown){const timer=setTimeout(()=>set(false),1000);return ()=>clearTimeout(timer)}},[shown]);
return <><button onClick={()=>set(true)}>Save</button>{shown&&<><p role="status">Saved</p><button onClick={()=>set(false)}>Dismiss</button></>}</>`,
    defect: ["set(false),1000", "set(true),1000"],
    why: "Timers require a cleanup path as well as an expiry transition.",
    change: "How would a screen reader distinguish two successive notifications?",
  },
  route: {
    brief:
      "Client routing exercise. Start on Receipts. Open details pushes #receipt-A, displays heading Receipt A, and Back restores the list through browser history.",
    code: `const [detail,set]=useState(false);
useEffect(()=>{const sync=()=>set(location.hash==="#receipt-A");window.addEventListener("popstate",sync);return ()=>window.removeEventListener("popstate",sync)},[]);
return detail?<><h2>Receipt A</h2><button onClick={()=>history.back()}>Back</button></>:<><h2>Receipts</h2><button onClick={()=>{history.pushState({},"","#receipt-A");set(true)}}>Open details</button></>`,
    defect: ["set(true)", "set(false)"],
    why: "pushState updates the URL without emitting popstate. Update local state on forward navigation too.",
    change:
      "In an App Router project, which values belong in URL parameters, a client component or the server loader?",
  },
};
export function repairSources(task: Bug, seed: string) {
  const source =
    `import {useState,useEffect} from "react";
export default function Solution(` +
    (seed === "subscribe" ? "{subscribe}:{subscribe:(listener:()=>void)=>()=>void}" : "") +
    `){
 ` +
    task.code +
    `
}`;
  return { solution: source, starter: source.replace(...task.defect) };
}
