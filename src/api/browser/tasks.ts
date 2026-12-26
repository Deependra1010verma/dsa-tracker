import { refined } from "./refined.js";
import { coaching, followup } from "./coaching.js";
import { repairs, repairSources } from "./repairs.js";
import { ledger, ledgerBrief } from "./ledger.js";
import { uiSources } from "../theory/uiSources.js";
import { uiFeedback } from "../theory/uiFeedback.js";
import type { Spec } from "../execution/java.js";
import { browserPilots, connected } from "./catalog.js";

// Task label, visible interaction, targeted starter defect, progressive repair cue.
const tests: Record<string, [string, string, string, string]> = {
  forms: [
    "Amount in cents → Confirm → N cents accepted. Clear confirmation on edit.",
    "min={1}",
    "min={-10}",
    "Browser validation runs before onSubmit. Check both limits.",
  ],
  responsive: [
    "Use headings Parts, Orders, Returns. Each panel shows SKU repeated 20 times.",
    "min(100%,16rem)",
    "32rem",
    "The minimum track must fit its container.",
  ],
  focus: [
    "Menu opens Navigation with a Close button. Test both exit paths.",
    "showModal()",
    "show()",
    "Inspect focus and the Escape event in a real dialog.",
  ],
  closures: [
    "City combobox with Bengaluru, Berlin, Pune. Arrow keys wrap. Escape hides results. Show No locations on a miss.",
    "i + 1",
    "i + 2",
    "Decide which option comes first when no option is active.",
  ],
  promises: [
    "Label Directory. find returns uppercase text or rejects for bad. Show Search failed. Type a then ab.",
    "if (!c.signal.aborted) set(text);",
    "set(text);",
    "Guard both fulfillment and rejection with the current signal.",
  ],
  unions: [
    "Use load for Paid and Pending. Offer Retry Pending for invalid counts. Keep Paid visible.",
    'typeof v === "number" && Number.isSafeInteger(v) && v >= 0',
    "v != null",
    "An API type assertion cannot validate external data.",
  ],
  architecture: [
    "Table headings Ref and Amount. Button Amount toggles aria-sort. Filter by ID. Show No rows on a miss. Input A 9, B 20, C 9.",
    "asc ? 1 : -1",
    "1",
    "Derive ordering from state without mutating props.",
  ],
  keys: [
    "Buttons Proposal → Reply reveal Agreed. Collapse either ancestor.",
    "toggle(!open)",
    "toggle(false)",
    "Keep expansion local to each stable entry.",
  ],
  state: [
    "Add Tea, Remove Tea, Add Bun and Remove Bun. Prices 125 and 80. Display N cents.",
    "Math.max(0, old[k] + n)",
    "old[k] + n",
    "Compute each update from the previous quantities.",
  ],
  effects: [
    "subscribe receives repeated IDs. Show N unread. Mark read resets the count. Use the delivery controls.",
    "old.includes(id) ? old : ",
    "",
    "Keep stable IDs separate from the read marker.",
  ],
  races: [
    "Reviewed toggles aria-pressed immediately, locks during save, then reports Rejected. Try again. or Confirmed.",
    "set(flag);",
    "set(!flag);",
    "On rejection restore the pre-click snapshot.",
  ],
  storage: [
    "Contact → Continue → Confirm NAME. Back preserves text. Confirm clears the session draft.",
    "sessionStorage.removeItem(key);",
    "",
    "Clear persisted and in-memory values together.",
  ],
  "http-cache": [
    "load first, then second. On failure show Retry. Append unique IDs and announce End of activity.",
    "Array.from(new Set([...old, ...batch.ids]))",
    "[...old, ...batch.ids]",
    "Retry the same cursor. Remove duplicate rows by ID.",
  ],
  performance: [
    "Note edits keep N entries unchanged. Add entry increments it. Explain render counts separately.",
    "inc((n) => n + 1)",
    "inc(count)",
    "Do not skip updates to changing props.",
  ],
};
const extras: Record<string, [string, string, string]> = {
  todo: [
    "Add two named tasks using Task and Add. Render list items with Remove NAME buttons. Remove only that task.",
    "Use a stable identifier for duplicate labels.",
    `const [q,type]=useState(""),[list,set]=useState<{id:number,name:string}[]>([]),[next,advance]=useState(0);
return <><label>Task<input value={q} onChange={e=>type(e.target.value)}/></label><button onClick={()=>{set([...list,{id:next,name:q}]);advance(next+1);type("")}}>Add</button><ul>{list.map(x=><li key={x.id}>{x.name}<button onClick={()=>set(list.filter(item=>item.id!==x.id))}>Remove {x.name}</button></li>)}</ul></>`,
  ],
  tabs: [
    "Open and Closed tabs show Active jobs or Archived jobs. Change selection and focus with left/right arrow keys.",
    "Use aria-selected and keep only the active tab in tab order.",
    `const [active,set]=useState(0);
return <><div role="tablist">{["Open","Closed"].map((x,i)=><button key={x} role="tab" aria-selected={active===i} tabIndex={active===i?0:-1} onClick={()=>set(i)} onKeyDown={e=>{if(["ArrowRight","ArrowLeft"].includes(e.key)){set(1-i);(e.currentTarget.parentElement!.children[1-i] as HTMLElement).focus()}}}>{x}</button>)}</div><div role="tabpanel">{active?"Archived jobs":"Active jobs"}</div></>`,
  ],
  clock: [
    "Start counts from 2 seconds to 0 seconds. Show elapsed progress with max 2.",
    "Clean up your timeout on each tick and stop at zero.",
    `const [left,set]=useState(2),[running,start]=useState(false);
useEffect(()=>{if(!running||!left)return;const t=setTimeout(()=>set(left-1),1000);return ()=>clearTimeout(t)},[left,running]);
return <><button onClick={()=>start(true)}>Start</button><output>{left} seconds</output><progress max={2} value={2-left}/></>`,
  ],
  theme: [
    "Start Light. Switch theme toggles Dark and Light. Preserve the selection across refresh.",
    "Read storage once when mounting.",
    `const [t,set]=useState(()=>localStorage.theme||"Light");
return <section style={{background:t==="Dark"?"#122":"white",color:t==="Dark"?"white":"#122"}}><output>{t}</output><button onClick={()=>set(localStorage.theme=t==="Dark"?"Light":"Dark")}>Switch theme</button></section>`,
  ],
  stock: [
    "Start at 0 parts. Add or Use one part. Clamp the counter between 0 and 3.",
    "Apply both limits to the next count.",
    `const [n,set]=useState(0);return <><button onClick={()=>set(Math.min(3,n+1))}>Add</button><button onClick={()=>set(Math.max(0,n-1))}>Use</button><output>{n} parts</output></>`,
  ],
};
const style =
  "body{font:16px/1.5 Arial,sans-serif;color:#173c37;padding:1rem;margin:0}\nlabel,output{display:block;margin:.6rem 0}\nbutton,input{font:inherit;padding:.45rem .7rem;margin:.25rem .4rem .25rem 0;max-width:100%;box-sizing:border-box;border:1px solid #718887;border-radius:6px}\ninput{display:block}\nbutton{cursor:pointer;color:white;background:#126254;border-color:#126254}\nbutton:disabled{background:#edf2ef;color:#506662;border-color:#c2ccc8}\ntd,th{padding:.35rem}";
const blank = `import {useState,useEffect} from "react";
export default function Solution(){
 return <main>Start here</main>
}`;
const receipt = `import {useEffect,useState} from "react";
type Row={stock:number,revision:number};
export default function Receipts(){
 const [row,set]=useState<Row>(),[q,search]=useState(""),[n,units]=useState(""),[status,say]=useState("");
 async function refresh(signal?:AbortSignal){
  const r=await fetch("/api/stock",{signal});
  if(!r.ok){say("Sign in again");return}
  set(await r.json());
 }
 useEffect(()=>{const c=new AbortController();refresh(c.signal).catch(()=>{});return ()=>c.abort()},[]);
 async function save(){
  const r=await fetch("/api/stock?n="+Number(n)+"&v="+row!.revision+"&key=R1",{method:"POST"});
  if(r.status===409)return say("Version changed");
  if(r.status===422)return say("Insufficient stock");
  say(r.status===201?"Saved":"Already saved");await refresh();
 }
 if(!row)return <p>{status||"Loading"}</p>;
 return <><label>Search<input onChange={e=>search(e.target.value)}/></label>
 <p>{"A".includes(q.toUpperCase())?"A · "+row.stock:"No receipts"}</p>
 <p>Revision {row.revision}</p><label>Units<input value={n} onChange={e=>units(e.target.value)}/></label>
 <button onClick={save}>Save</button><button onClick={()=>refresh()}>Refresh</button>
 <button onClick={save}>Replay</button><output>{status}</output></>
}`;
export const programs = new Map<string, Spec>();
for (const [id, , , title] of browserPilots) {
  const s = id.slice(3),
    base =
      s === "tree"
        ? "keys"
        : s === "basket"
          ? "state"
          : ["limit", "tickets"].includes(s)
            ? "forms"
            : s;
  const f = uiFeedback["ui-" + base + "@1"],
    t = tests[base],
    example = uiSources["ui-" + base + "@1"];
  let solution = example,
    starter = blank,
    brief = "",
    hint = "",
    change =
      followup[s] ??
      f?.change ??
      "How would you handle two simultaneous changes and explain failure to a customer?";
  const practice=refined(s,style);
  if(practice){programs.set(id,practice);continue}
  if (repairs[s]) {
    const repair = repairs[s];
    ({ starter, solution } = repairSources(repair, s));
    brief = repair.brief;
    hint = repair.why;
    change = repair.change;
  } else if (t) {
    brief = f.task + " " + t[0];
    hint = t[3];
    starter = example.replace(t[1], t[2]);
    if (s === "closures")
      starter = example.replace(
        '=== "ArrowDown"\n                    ? 0',
        '=== "ArrowDown"\n                    ? 1',
      );
    if (s !== base) {
      starter = blank;
      if (s === "tree") {
        solution = example
          .replaceAll("Proposal", "Workspace")
          .replaceAll("Reply", "Reports")
          .replaceAll("Agreed", "May.csv");
        brief =
          "Render a collapsible file explorer. Workspace → Reports reveals May.csv. Collapsing a folder hides its contents.";
      }
      if (s === "basket") {
        solution = example.replace("cart[k], 0)", "cart[k], 0) - (cart.Tea && cart.Bun ? 20 : 0)");
        brief += " Deduct 20 cents once whenever both products are present.";
      }
      if (s === "limit") {
        solution = example.replace("5000", "100");
        brief = brief.replace("5000", "100");
      }
      if (s === "tickets") {
        solution = example
          .replace("5000", "8")
          .replace("Amount in cents", "Tickets")
          .replace(" cents accepted", " tickets accepted");
        brief =
          "Tickets accepts integers 1–8. Confirm or Enter displays N tickets accepted. Clear confirmation on edit.";
      }
    }
  } else if (id === "ui-ledger") {
    solution = ledger;
    brief = ledgerBrief;
    hint =
      "Treat the session as an API concern. Clear stale rows when access ends, then reload from the first page.";
  } else if (connected(id)) {
    solution = receipt;
    brief =
      "Build a typed stock client for receipt A. " +
      (s === "reserve"
        ? "Keep at least five units. Show Insufficient stock on 422."
        : s === "return"
          ? "Return units up to a stock cap of 100."
          : "Reserve positive units.") +
      " GET /api/stock returns {stock,revision}. Show A · N and Revision N. Filter via Search with No receipts for a miss. Save posts /api/stock?n=UNITS&v=REVISION&key=R1. On 409 show Version changed. Refresh the revision, retry and show Saved on 201. Replay with the same key shows Already saved on 200. Use buttons Save, Refresh, Replay and label Units.";
    hint =
      "The server owns inventory. Refresh a stale version before retrying. Preserve the request key.";
  } else {
    const [task, tip, code] = extras[s];
    brief = task;
    hint = tip;
    solution = blank.replace("return <main>Start here</main>", code);
  }
  const files = (body: string) => ({
    "Solution.tsx": body,
    "index.html": '<main id="root"></main>',
    "style.css": style,
  });
  if (s === "delegation") {
    const scaffold = {
      "index.html":
        '<section id="shelf"><button><span>Tea</span></button><button><span>Bun</span></button><output></output></section><div id="root"></div>',
      "Solution.tsx": 'import "./shelf.js";export default function App(){return null}',
      "style.css": style + "#shelf{display:flex;flex-wrap:wrap}",
    };
    const script =
      'document.querySelector("#shelf").addEventListener("click",e=>{\\n const button=e.target.closest("button");\\n if(button)document.querySelector("output").textContent="Picked "+button.textContent;\\n});'.replaceAll(
        "\\n",
        "\n",
      );
    programs.set(id, {
      brief,
      format: "Edit shelf.js and index.html. The component entry imports the script.",
      sample: ["Click Tea, then Bun.", "Picked Bun"],
      starter: {
        input: "",
        files: {
          ...scaffold,
          "shelf.js": script.replace(
            'e.target.closest("button")',
            'e.target.matches("button")?e.target:null',
          ),
        },
      },
      reference: { ...scaffold, "shelf.js": script },
      hints: [hint, "Button ke andar span ho toh target check karo."],
      review: { why: hint, change },
      driver: "",
      checks: [],
    });
    continue;
  }
  programs.set(id, {
    brief,
    format:
      "Export a default React component. " +
      (f?.signature ?? "Use local component state.") +
      " Import local modules with ./ and edit style.css. Predict the first failing interaction before testing.",
    starter: { files: files(starter), input: "" },
    reference: files(solution),
    sample: [s === base && f ? f.test : title, t?.[0] && s === base ? t[0] : brief],
    hints: [hint, coaching[base]],
    review: { why: f?.repair ?? hint, change },
    driver: "",
    checks: [],
  });
}
