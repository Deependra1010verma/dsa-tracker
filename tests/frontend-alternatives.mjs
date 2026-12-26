import assert from "node:assert/strict";

// Independent choices of semantics, state ownership and testing strategy.
export async function journey({ execute, programs, age }) {
  const variants = {
    "ui-revalidate": `import {useState,useEffect} from "react";
 export default function Client({sku}:{sku:string}){
 const [data,set]=useState({value:"",state:""});
 async function refresh(){set(d=>({...d,state:"Updating"}));
 const r=await fetch("/fixture/price-"+sku);
 if(!r.ok)return set(d=>({...d,state:"Stale"}));
 set({state:"",value:(await r.json()).price+" cents"})}
 useEffect(()=>{void refresh()},[sku]);
 return <><div>{data.value}</div><output>{data.state}</output><button disabled={data.state==="Updating"} onClick={refresh}>Refresh</button></>}`,
    "ui-profile": `import {memo,useMemo,useState} from "react";
 export default function App({Rows}:{Rows:React.ComponentType<{revision:number}>}){
 const Grid=useMemo(()=>memo(Rows),[Rows]);
 const [version,increment]=useState(0),[note,set]=useState("");
 return <section><input aria-label="Note" value={note} onChange={e=>set(e.target.value)}/>
 <button onClick={()=>increment(v=>v+1)}>Refresh</button>
 <Grid revision={version}/></section>}`,
    "ui-product": `import {useState,useEffect} from "react";
 export default function Price({sku}:{sku:string}){
 const [attempt,retry]=useState(0),[label,show]=useState("Loading");
 useEffect(()=>{let live=true;show("Loading");
 fetch("/fixture/price-"+sku).then(r=>r.ok?r.json():Promise.reject()).then(data=>{if(live)show(sku+" · "+data.price+" cents")}).catch(()=>{if(live)show("Unavailable")});
 return ()=>{live=false}},[sku,attempt]);
 return <><nav><a href="/products/bun/">Bun</a></nav><p role="status">{label}</p>{label==="Unavailable"&&<button onClick={()=>retry(n=>n+1)}>Retry</button>}</>}`,
    "ui-overlap": `import {useState,useRef} from "react";
 export default function Search(){
 const [started,set]=useState(false),[info,put]=useState(""),[receipt,show]=useState("");
 const current=useRef<AbortController|null>(null);
 async function summary(){const r=await fetch("/api/summary");put(r.ok?"Count "+(await r.json()).count:"Summary unavailable")}
 async function read(page:number){current.current?.abort();const a=current.current=new AbortController();
 try{const [row]=await fetch("/api/receipts?page="+page,{signal:a.signal}).then(x=>x.json());show(row.id+" · "+row.amount)}catch{if(!a.signal.aborted)show("Error")}}
 return <><button onClick={()=>fetch("/api/session",{method:"POST"}).then(()=>{set(true);void summary()})}>Connect</button>
 {started&&<><button onClick={()=>read(0)}>First</button><button onClick={()=>read(1)}>Second</button>
 <button onClick={summary}>Retry summary</button></>}<p>{receipt}</p><output>{info}</output></>}`,
  };
  for (const [id, code] of Object.entries(variants)) {
    const source = { files: { ...programs.get(id).reference, "Solution.tsx": code }, input: "" };
    const r = await execute(id, source);
    console.log("alternative", id, r.status, r.stdout, r.trace);
    assert.equal(r.status, "accepted", JSON.stringify(r));
  }
  for (const id of ["ui-form-checks", "ui-feed-checks"]) {
    const files = { ...programs.get(id).reference };
    const plan = JSON.parse(files["Checks.json"]);
    if (id === "ui-form-checks") {
      plan[1][2] = "8";
      plan.push(["text", "Limit 3"]);
    } else plan.splice(5, 0, ["click", "Reconnect"]);
    files["Checks.json"] = JSON.stringify(plan);
    const r = await execute(id, { files, input: "" });
    assert.equal(r.status, "accepted", JSON.stringify(r));
    console.log("alternate checks", id, r.stdout);
  }
  const groups = [
    ["focus", "radio", "menu"],
    ["queue", "undo", "flush"],
    ["guard", "envelope", "totals"],
    ["ledger", "uncertain", "abort"],
  ];
  for (const [base, change, late] of groups) {
    for (const key of [base, change, late]) {
      if (key === late) await age(["ui-" + change]);
      const id = "ui-" + key,
        files = { ...programs.get(id).reference };
      const source = files["Solution.tsx"];
      const changes = {
        radio: `import {useState,useRef} from "react";
export default function Shipping(){
 const [value,set]=useState(0),ref=useRef<HTMLButtonElement[]>([]);
 function move(i:number){set(i);ref.current[i].focus()}
 return <section role="radiogroup" aria-label="Shipping">{["Standard","Express"].map((name,i)=><button role="radio" aria-checked={i===value} tabIndex={i===value?0:-1} ref={el=>{if(el)ref.current[i]=el}} key={name} onClick={()=>move(i)} onKeyDown={e=>{if(e.key.startsWith("Arrow")){e.preventDefault();move(1-i)}}}>{name}</button>)}</section>}`,
        menu: source
          .replace("set(1-i)", "set(current=>(current+1)%2)")
          .replace("useEffect(", "useLayoutEffect(")
          .replace("import {useState", "import {useLayoutEffect,useState"),
        undo: `import {useRef,useState} from "react";
export default function Batch(){const ref=useRef({n:0,timer:0}),[total,set]=useState(0);
 function cancel(){clearTimeout(ref.current.timer);ref.current.n=0}
 function enqueue(){let q=ref.current;clearTimeout(q.timer);q.n++;q.timer=window.setTimeout(()=>{const n=q.n;cancel();set(x=>x+n)},600)}
 return <><button onClick={enqueue}>Batch</button><button onClick={cancel}>Undo</button><p>{total} posted</p></>}`,
        flush: source.replace("inc(i=>i+1)", "inc(n+1)").replace("if(q){", "if(q.length>0){"),
        envelope: source
          .replace("v.id>0", "v.id>=1")
          .replace("v.reason.trim())", "v.reason.trim().length>0)"),
        totals: source.replace(
          /let total=0;for.*?return "Total "\+total/,
          'if(!rows.every(x=>Number.isSafeInteger(x)&&x>=0))return "Invalid";const n=rows.reduce((a,b)=>a+b,0);return Number.isSafeInteger(n)?"Total "+n:"Invalid"',
        ),
        uncertain: source.replace(
          '"/api/stock?n=2&v="+row.revision+"&key=R1"',
          '"/api/stock?key=R1&n=2&v="+row.revision',
        ),
        abort: source.replace(
          '"/api/stock?n=2&v="+row.revision+"&key=R1"',
          '"/api/stock?key=R1&v="+row.revision+"&n=2"',
        ),
      };
      if (key !== base) {
        assert.ok(changes[key] && changes[key] !== source, key);
        files["Solution.tsx"] = changes[key];
      }
      const result = await execute(id, { files, input: "" });
      console.log("transfer", id, result.status);
      assert.equal(result.status, "accepted", JSON.stringify(result));
    }
  }
}
