import type { Spec } from "../execution/java.js";
// Contract, public interaction, repair cue, explanation, interview question, reference body.
type Lesson = [string, string, string, string, string, string];
const lessons: Record<string, Lesson> = {
  overlap: [
    "Connect with POST /api/session. Enable First and Second for GET /api/receipts?page=0 or 1. Display the newest selection as ID · AMOUNT even if the first reply arrives last. Independently load GET /api/summary on connect. Show Summary unavailable on 503 and Retry summary for Count N. Keep the selected receipt visible.",
    "Connect, quickly select First then Second. Retry only the summary.",
    "Give each read a generation number. Separate the summary state from the selected receipt.",
    "Purana request baad mein aaya toh latest page ko replace mat karo. Summary fail ho toh receipt ko rehne do.",
    "When should a partial response block the entire workflow?",
    `const [ready,enable]=useState(false),[summary,say]=useState(""),[row,show]=useState("");
 const generation=useRef(0);
 async function count(){const r=await fetch("/api/summary");say(r.ok?"Count "+(await r.json()).count:"Summary unavailable")}
 async function load(i:number){
 const key=++generation.current;
 const [item]=await (await fetch("/api/receipts?page="+i)).json();
 if(key===generation.current)show(item.id+" · "+item.amount)
 }
 return <><button disabled={ready} onClick={async()=>{await fetch("/api/session",{method:"POST"});enable(true);void count()}}>Connect</button>
 <button disabled={!ready} onClick={()=>load(0)}>First</button><button disabled={!ready} onClick={()=>load(1)}>Second</button>
 <output>{row}</output><p>{summary}</p>{summary==="Summary unavailable"&&<button onClick={count}>Retry summary</button>}</>`,
  ],
  radio: [
    "Provide a radiogroup Shipping with Standard selected and Express second. Arrow keys wrap and change selection and focus. Click also selects.",
    "Standard → Left → Express → Right → Standard.",
    "Native radios need one shared name and an accessible group.",
    "Har option Tab stop ho toh group se nikalna mushkil hai.",
    "What does a native control give you for free?",
    `return <div role="radiogroup" aria-label="Shipping">{["Standard","Express"].map((s,i)=><label key={s}><input type="radio" name="shipping" defaultChecked={!i}/>{s}</label>)}</div>`,
  ],
  menu: [
    "Actions opens a menu with Edit and Archive menuitems. Focus Edit. Up and Down wrap. Escape closes and restores focus. Selecting closes and announces the chosen name.",
    "Enter Actions → Down → Escape. Reopen and select Edit.",
    "Store trigger and item references separately.",
    "Menu band hone par focus trigger par wapas lao.",
    "What if the selected action removes the trigger?",
    `const trigger=useRef<HTMLButtonElement>(null),[i,set]=useState(-1),[msg,say]=useState("");
 const refs=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{if(i>=0)refs.current[i]?.focus()},[i]);
 function close(){set(-1);trigger.current?.focus()}
 return <><button ref={trigger} aria-haspopup="menu" aria-expanded={i>=0} onClick={()=>set(0)}>Actions</button>
 {i>=0&&<div role="menu" onKeyDown={e=>{if(e.key==="Escape")close();if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();set(1-i)}}}>
 {["Edit","Archive"].map((s,n)=><button role="menuitem" key={s} ref={b=>{refs.current[n]=b}} onClick={()=>{say(s);close()}}>{s}</button>)}</div>}
 <output>{msg}</output></>`,
  ],
  undo: [
    "Batch adds one pending item. After 600 ms of silence commit pending items together. Undo cancels only pending work. Show N posted from zero.",
    "Batch twice, Undo, wait. Post another batch.",
    "Separate the committed total from the pending timer.",
    "Undo ke baad purana timer chale toh cancelled items bhi post ho jaayenge.",
    "How would you persist a retried batch exactly once?",
    `const [posted,set]=useState(0),[count,queue]=useState(0);
 useEffect(()=>{if(!count)return;const t=setTimeout(()=>{set(x=>x+count);queue(0)},600);return ()=>clearTimeout(t)},[count]);
 return <><button onClick={()=>queue(n=>n+1)}>Batch</button><button onClick={()=>queue(0)}>Undo</button><output>{posted} posted</output></>`,
  ],
  flush: [
    "Tea or Bun queues a notification. Within 500 ms publish only the latest. Flush publishes immediately and cancels the timer. Start at 0 sent then show N sent · NAME.",
    "Tea → Bun → Flush. Wait for duplicates. Try without Flush.",
    "Clear pending work on both delivery paths.",
    "Flush ke baad timer bhi chale toh message do baar jaayega.",
    "How does throttling change which messages arrive?",
    `const [q,type]=useState(""),[n,inc]=useState(0),[last,say]=useState("");
 function publish(){if(q){inc(i=>i+1);say(q);type("")}}
 useEffect(()=>{if(!q)return;const t=setTimeout(publish,500);return ()=>clearTimeout(t)},[q]);
 return <>{["Tea","Bun"].map(x=><button key={x} onClick={()=>type(x)}>{x}</button>)}<button onClick={publish}>Flush</button><output>{n} sent{last?" · "+last:""}</output></>`,
  ],
  envelope: [
    "Decode JSON from Payload on Decode. For kind ok and a positive safe integer id show Order N. For kind error and a nonempty string reason show the trimmed reason. Otherwise show Invalid.",
    "Try malformed JSON, then a valid order and a server error.",
    "Narrow an unknown object by its tag and payload.",
    "Kind sahi ho phir bhi id ka type check karo.",
    "How would a pending response affect consumers?",
    `function decode(s:string){try{const v:unknown=JSON.parse(s);
 if(v&&typeof v==="object"&&"kind" in v){
 if(v.kind==="ok"&&"id" in v&&typeof v.id==="number"&&Number.isSafeInteger(v.id)&&v.id>0)return "Order "+v.id;
 if(v.kind==="error"&&"reason" in v&&typeof v.reason==="string"&&v.reason.trim())return v.reason.trim()
 }}catch{}return "Invalid"}`,
  ],
  totals: [
    "Decode a JSON array of non-negative safe integers from Payload on Decode. Show Total N. Empty means zero. Reject malformed input, fractions and unsafe sums with Invalid.",
    "Try [2,0,3], then [2,null].",
    "Check each entry and the running sum.",
    "Do safe numbers ka sum bhi safe range se bahar ho sakta hai.",
    "Would you change the wire format for very large amounts?",
    `function decode(s:string){try{const rows:unknown=JSON.parse(s);if(Array.isArray(rows)){
 let total=0;for(const n of rows){if(!Number.isSafeInteger(n)||n<0)return "Invalid";total+=n;if(!Number.isSafeInteger(total))return "Invalid"}return "Total "+total
 }}catch{}return "Invalid"}`,
  ],
  product: [
    "Next.js exported /products/[sku]/ with a shared header. Use the sku prop. GET /fixture/price-SKU returns {price:number}. Show Loading then SKU · N cents. Link Bun to /products/bun/. Bun fails once with 503. Show Unavailable and Retry.",
    "Navigate to Bun, retry and go back.",
    "Check response.ok before reading the value.",
    "Static page aa gayi phir bhi price request fail ho sakta hai.",
    "Which data belongs on the server for frequently changing prices?",
    `const [price,set]=useState<number>(),[failed,fail]=useState(false);
 async function load(){fail(false);try{const r=await fetch("/fixture/price-"+sku);if(!r.ok)throw Error();set((await r.json()).price)}catch{fail(true)}}
 useEffect(()=>{void load()},[sku]);
 return <>{failed?<><output>Unavailable</output><button onClick={load}>Retry</button></>:<output>{price===undefined?"Loading":sku+" · "+price+" cents"}</output>}<a href="/products/bun/">Bun</a></>`,
  ],
  revalidate: [
    "The exported page supplies sku. GET /fixture/price-SKU returns {price:number}. Show N cents. Refresh keeps the old price visible with Updating. On 503 show Stale. Next Refresh replaces it. Disable Refresh in flight.",
    "Refresh twice. Compare snapshot with live data.",
    "Keep data and refresh status separate.",
    "Refresh fail hua toh purane rate ke saath stale label lagao.",
    "How would you invalidate a server cache after an edit?",
    `const [price,set]=useState<number>(),[status,say]=useState("");
 async function load(){say("Updating");try{const r=await fetch("/fixture/price-"+sku);if(!r.ok)throw Error();set((await r.json()).price);say("")}catch{say("Stale")}}
 useEffect(()=>{void load()},[sku]);
 return <>{price!==undefined&&<output>{price} cents</output>}<p>{status}</p><button disabled={status==="Updating"} onClick={load}>Refresh</button></>`,
  ],
  profile: [
    "Render supplied Rows with numeric prop revision from zero. Edit Note without rerendering the expensive list. Refresh increments revision and must update the list. Test interactions reports actual renders.",
    "Edit Note four times, then Refresh once. The supplied Change rate button must update the memoized list through context and keep the draft.",
    "Move draft state to a sibling or memoize a child with stable props.",
    "Context ki value badli toh memo bhi update ko nahi rokega. Draft state ko list se door rakho.",
    "When is moving state cheaper than caching an expensive calculation?",
    `const [revision,set]=useState(0);
 return <><Note/><button onClick={()=>set(x=>x+1)}>Refresh</button><Rows revision={revision}/></>`,
  ],
};

function connectedLesson(cancel: boolean): Lesson {
  return [
    "GET /api/stock returns {stock,revision}. Show N units. Reserve posts /api/stock?n=2&v=REVISION&key=R1 and disables during save. " +
      (cancel
        ? "Cancel must abort the pending fetch. The server may already have committed. Show Unknown on abort. Reconcile by reading stock again and show Verified without posting twice."
        : "Immediately subtract two on screen. The acknowledgement is lost. Roll back the display, show Unknown and offer Retry with the same key and version. After HTTP 200 replay reload stock and show Verified."),
    cancel
      ? "Reserve → Cancel → Reconcile. Wait for the late reply."
      : "Reserve → interrupted response → Retry. Check one receipt.",
    "Client abort cannot undo a database commit. Use durable request identity.",
    "Response nahi aaya toh transaction fail hua, aisa assume mat karo. Server ka record check karo.",
    "What can support safely promise before reconciliation finishes?",
    `const [row,set]=useState<{stock:number,revision:number}>(),[status,say]=useState("");
 const controller=useRef<AbortController|null>(null);
 async function reload(){set(await (await fetch("/api/stock")).json())}
 useEffect(()=>{void reload()},[]);
 async function save(){if(!row)return; say("Saving");controller.current=new AbortController();
 ${cancel ? "" : "set({...row,stock:row.stock-2});"}
 try{const r=await fetch("/api/stock?n=2&v="+row.revision+"&key=R1",{method:"POST",signal:controller.current.signal});
 if(!r.ok)throw Error();await reload();say("Verified")}catch{set(row);say("Unknown")}}
 return <>{row&&<output>{row.stock} units</output>}<button disabled={!row||!!status} onClick={save}>Reserve</button><p>{status}</p>
 ${cancel ? '{status==="Saving"&&<button onClick={()=>controller.current?.abort()}>Cancel</button>}{status==="Unknown"&&<button onClick={async()=>{await reload();say("Verified")}}>Reconcile</button>}' : '{status==="Unknown"&&<button onClick={save}>Retry</button>}'}</>`,
  ];
}

export function refined(seed: string, style: string): Spec | undefined {
  const base = { "style.css": style, "index.html": '<div id="root"></div>' };
  const form = seed === "form-checks";
  if (form || seed === "feed-checks") {
    const plan = form
      ? [
          ["text", "Limit 3"],
          ["fill", "Units", "4"],
          ["key", "Units", "Enter"],
          ["status", "Invalid"],
          ["fill", "Units", "2"],
          ["key", "Units", "Enter"],
          ["status", "Saved 2"],
        ]
      : [
          ["click", "Load"],
          ["status", "Loading"],
          ["status", "Unavailable"],
          ["click", "Retry"],
          ["status", "Ready"],
          ["click", "Reconnect"],
          ["click", "Deliver"],
          ["status", "1 unread"],
        ];
    const files = (rows: string[][]) => ({
      ...base,
      "Solution.tsx":
        "// Supplied component. Edit Checks.json.\nexport default function App(){return null}",
      "Checks.json": JSON.stringify(rows, null, 2),
    });
    const tip = form
      ? "Test rejection and acceptance separately. Submit by keyboard."
      : "Wait for each transition. Reconnect before delivering one event.";
    return {
      brief: form
        ? "Test a form with limit prop 3. Verify Limit 3, Units above 3 → Invalid, then 2 → Saved 2 by Enter. Require accessible status output."
        : "Test a feed. Load → Loading → Unavailable. Retry → Ready. Reconnect once then Deliver once → 1 unread. Verify listener cleanup and accessible status.",
      format:
        'Edit Checks.json. Write a JSON array of steps. Use ["text","exact text"], ["status","message"], ["click","button"], ["fill","label","value"] or ["key","label","Enter"]. Preview shows the supplied component. Submission runs your steps against healthy and faulty versions.',
      sample: [
        "Test the healthy component first.",
        "The same checks must detect the faulty components.",
      ],
      hints: [
        tip,
        form
          ? "Click se pass hua toh bhi Enter ka path check karo."
          : "Reconnect ke baad ek event se count do toh purana listener bach gaya.",
      ],
      review: { why: tip, change: "Which regression would still escape these tests?" },
      starter: { files: files(plan.slice(0, 2)), input: "" },
      reference: files(plan),
      checks: [],
      driver: "",
    };
  }
  const lesson = ["uncertain", "abort"].includes(seed)
    ? connectedLesson(seed === "abort")
    : lessons[seed];
  if (!lesson) return;
  const [brief, interaction, hint, why, change, body] = lesson;
  const profile = seed === "profile",
    product = ["product", "revalidate"].includes(seed);
  const lead = `import {useState,useRef,useEffect,memo} from "react";
${profile ? 'function Note(){const [text,set]=useState("");return <label>Note<input value={text} onChange={e=>set(e.target.value)}/></label>}' : ""}
export default function Solution(${profile ? "{Rows}:{Rows:React.ComponentType<{revision:number}>}" : product ? "{sku}:{sku:string}" : ""}){
`;
  const tail = ["envelope", "totals"].includes(seed)
    ? `
 const [s,type]=useState(""),[value,set]=useState("");
 return <><label>Payload<input value={s} onChange={e=>type(e.target.value)}/></label><button onClick={()=>set(decode(s))}>Decode</button><output>{value}</output></>`
    : "";
  const files = (content: string) => ({ ...base, "Solution.tsx": lead + content + tail + "\n}" });
  const starter = profile
    ? body
        .replace("const [revision", "const [draft,type]=useState('');const [revision")
        .replace(
          "<Note/>",
          "<label>Note<input value={draft} onChange={e=>type(e.target.value)}/></label>",
        )
    : tail
      ? 'function decode(s:string){return "Invalid"}'
      : "return <main>Start here</main>";
  return {
    brief,
    format: "Edit Solution.tsx. Use the visible names in the brief.",
    sample: [interaction, hint],
    starter: { input: "", files: files(starter) },
    reference: files(body),
    review: { why: hint, change },
    hints: [hint, why],
    driver: "",
    checks: [],
  };
}
