// Learner plans are inert data. Only this module controls Playwright and the fixture.
export function plan(files) {
  const rows = JSON.parse(files["Checks.json"]);
  if (!Array.isArray(rows) || !rows.length || rows.length > 20) throw Error();
  for (const r of rows)
    if (
      !Array.isArray(r) ||
      !r.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
      !(
        (["text", "click", "status"].includes(r[0]) && r.length === 2) ||
        (r[0] === "fill" && r.length === 3) ||
        (r[0] === "key" && r.length === 3 && r[2] === "Enter")
      )
    )
      throw Error();
  return rows;
}
export const component = `import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
const fault=new URLSearchParams(location.search).get("fault");
const Status=fault==="announce"?"span":"output";
function Order({limit}){
 const [n,set]=useState(""),[msg,say]=useState("");
 return <form onSubmit={e=>{e.preventDefault();say(+n>limit&&fault!=="limit"?"Invalid":"Saved "+n)}}>
 <p>Limit {fault==="prop"?limit+1:limit}</p>
 <label>Units<input value={n} onKeyDown={e=>{if(fault==="key"&&e.key==="Enter")e.preventDefault()}} onChange={e=>set(e.target.value)}/></label>
 <button>Save</button><Status>{msg}</Status></form>
}
const listeners=new Set();
function Feed(){
 const [msg,say]=useState(""),[n,inc]=useState(0),[connection,connect]=useState(0);
 useEffect(()=>{const fn=()=>inc(x=>x+1);listeners.add(fn);return ()=>{if(fault!=="cleanup")listeners.delete(fn)}},[connection]);
 async function load(){
 if(fault!=="loading")say("Loading");
 const r=await fetch("/fixture/feed");
 say(r.ok&&fault!=="retry"?"Ready":"Unavailable")
 }
 return <><button onClick={load}>{msg==="Unavailable"?"Retry":"Load"}</button>
 <button onClick={()=>connect(x=>x+1)}>Reconnect</button>
 <button onClick={()=>listeners.forEach(fn=>fn())}>Deliver</button>
 <Status>{n?n+" unread":msg}</Status></>
}
createRoot(document.getElementById("root")).render(FORM?<Order limit={3}/>:<Feed/>);`;

export async function evaluatePlan(p, rows, form, submit, origin) {
  const faults = form
    ? ["limit", "key", "prop", "announce"]
    : ["cleanup", "retry", "loading", "announce"];
  const scenarios = ["", ...faults.slice(0, submit ? 4 : 1)];
  let detected = 0;
  for (const fault of scenarios) {
    await p.goto(origin + "/?fault=" + fault);
    let index = 0;
    try {
      for (const [op, name, value] of rows) {
        index++;
        const opts = { timeout: 900 };
        if (op === "text") await p.getByText(name, { exact: true }).waitFor(opts);
        if (op === "click") await p.getByRole("button", { name, exact: true }).click(opts);
        if (op === "status")
          await p
            .getByRole("status")
            .filter({ hasText: new RegExp("^" + name.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + "$") })
            .waitFor(opts);
        if (op === "fill") await p.getByLabel(name, { exact: true }).fill(value, opts);
        if (op === "key") await p.getByLabel(name, { exact: true }).press(value, opts);
      }
    } catch {
      if (!fault)
        return {
          status: "wrong",
          group: "Healthy fixture",
          stderr: "Checks.json · step " + index + " failed on the working component.",
        };
      detected++;
    }
  }
  const summary =
    "Healthy fixture passed · " +
    detected +
    "/" +
    (scenarios.length - 1) +
    " injected defects detected";
  return detected === scenarios.length - 1
    ? { status: submit ? "accepted" : "sample", stdout: summary }
    : { status: "wrong", group: "Missing regression coverage", stderr: summary };
}
