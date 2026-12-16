// Fixed author-only browser and compiler fixtures. No learner inputs or workspace API.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
import { build } from "esbuild";
import { renderToString } from "react-dom/server";
import { createElement } from "react";

const require = createRequire(import.meta.url);
const scratch = await mkdtemp(join(tmpdir(), "careeros-frontend-"));
const root = fileURLToPath(new URL("../../", import.meta.url));
const source = join(scratch, "boundary.ts");
await writeFile(source, `
type Save = {kind:"done"; receipt:number} | {kind:"failed"; reason:string};
export function decode(input: unknown): Save {
  if (typeof input !== "object" || input === null || !("qty" in input)
      || typeof input.qty !== "number" || !Number.isFinite(input.qty)) {
    return {kind:"failed",reason:"invalid quantity"};
  }
  return {kind:"done",receipt:input.qty};
}
export function checked(input: Save) {
  switch (input.kind) {
    case "done": return input.receipt;
    case "failed": return input.reason;
    default: { const missing: never = input; return missing; }
  }
}
`);
function tsc(status) {
  const cmd = spawnSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--strict",
    "--skipLibCheck", "--target", "ES2022", "--module", "ES2022", source],
  {encoding:"utf8", cwd:scratch});
  assert.equal(cmd.status,status,cmd.stdout+cmd.stderr);
  return cmd.stdout;
}
tsc(0);
const { decode, checked } = await import(join(scratch,"boundary.js"));
assert.equal(checked(decode({qty:2})),2);
assert.equal(checked(decode({qty:"2"})),"invalid quantity");
assert.equal(checked(decode(null)),"invalid quantity");
const original = `type Save = {kind:"done";receipt:number} | {kind:"failed";reason:string} | {kind:"conflict"};
function result(value:Save){switch(value.kind){case "done":return 1;case "failed":return 0;default:{const missing:never=value;return missing}}}`;
await writeFile(source, original);
assert.match(tsc(2),/conflict.*not assignable to type 'never'/);
console.log("TypeScript accepted the decoder, rejected an unhandled union member and runtime rejected the text quantity");

const {outputFiles:[asset]} = await build({
  stdin: { resolveDir:root, sourcefile:"fixture.jsx", loader:"jsx", contents:`
    import React,{useEffect,useState} from "react";
    import {createRoot,hydrateRoot} from "react-dom/client";
    const events=window.lifecycle=[];
    function Item(){const [value,set]=useState("");return <input aria-label="Draft" value={value} onChange={e=>set(e.target.value)}/>}
    function App(){
      const [count,set]=useState(0),[rows,order]=useState(["A","B"]),[room,change]=useState("A");
      useEffect(()=>{events.push("open "+room);return()=>events.push("close "+room)},[room]);
      return <><button onClick={()=>{set(count+1);set(count+1)}}>Replace twice</button>
      <button onClick={()=>{set(n=>n+1);set(n=>n+1)}}>Update twice</button><output>{count}</output>
      <button onClick={()=>order(["C",...rows])}>Prepend</button>
      <button onClick={()=>change("B")}>Switch room</button>
      {rows.map(row=><div key={row} data-row={row}>{row}<Item/></div>)}</>;
    }
    createRoot(document.querySelector("#react")).render(<App />);
    function HydratedAction(){
      useEffect(()=>{window.hydrated=true},[]);
      return <button onClick={()=>window.clicked=true}>Hydrated action</button>;
    }
    document.querySelector("#hydrate").addEventListener("click",()=>{
      hydrateRoot(document.querySelector("#ssr"),<HydratedAction/>);
    });
  `},
  bundle:true, write:false, platform:"browser", define:{"process.env.NODE_ENV":'"production"'},
});
const received=[];
let release;
const server=createServer(async(req,res)=>{
  if(req.url==="/assets.js"){res.setHeader("Content-Type","text/javascript");return res.end(asset.text);}
  if(req.url==="/save"){
    let body="";
    for await(const chunk of req) body+=chunk;
    received.push(body);
    if(received.length===1) await new Promise(resolve=>{release=resolve;});
    const outcome=received.length===1?503:200;
    res.writeHead(outcome,{"Content-Type":"application/json"});
    return res.end(JSON.stringify({ok:outcome===200}));
  }
  if(req.url==="/client.js"){res.setHeader("Content-Type","text/javascript");return res.end(`
    const form=document.querySelector("form"), status=document.querySelector("#status");
    let pending;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if(status.textContent==="Saving") return;
      pending ??= JSON.stringify({qty:Number(form.units.value),operation:"fixture-1",expected:4});
      status.textContent="Saving";
      const response=await fetch("/save",{method:"POST",body:pending});
      status.textContent=response.ok?"Confirmed":"Retry";
    });
    document.querySelector("#label").textContent="<b>Loan</b>";
  `);}
  res.writeHead(200,{"Content-Type":"text/html"});
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Loan fixture</title>
    <style>main{width:100%;max-width:600px} .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow-wrap:anywhere}@media(max-width:500px){.grid{grid-template-columns:minmax(0,1fr)}} input{max-width:100%;box-sizing:border-box}</style>
    <main><form class="grid"><label for="units">Quantity</label><input id="units" name="units" required type="number" min="1">
    <button>Save</button></form><p id="status" role="status"></p><p id="label"></p>
    <div id="react"></div><div id="ssr">${renderToString(createElement("button",null,"Hydrated action"))}</div>
    <button id="hydrate">Attach handler</button></main>
    <script src="/client.js"></script><script src="/assets.js"></script></html>`);
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({channel:"chrome"});
try{
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const p=await context.newPage();
  await p.goto(base);
  const button=(name)=>p.getByRole("button",{name,exact:true});
  const qty=p.getByRole("spinbutton",{name:"Quantity"});
  await p.keyboard.press("Tab");
  assert.equal(await qty.evaluate(n=>n===document.activeElement),true);
  await qty.fill("0");
  await qty.press("Enter");
  assert.equal(received.length,0);
  await qty.fill("2");
  const pending = p.waitForRequest(r => r.url().endsWith("/save"));
  await qty.press("Enter");
  await pending;
  assert.equal(await p.locator("#status").innerText(),"Saving");
  await p.waitForFunction(()=>document.querySelector("#status").textContent==="Saving");
  assert.equal(typeof release,"function");
  release();
  await p.getByText("Retry",{exact:true}).waitFor();
  assert.equal(await qty.inputValue(),"2");
  await qty.press("Enter");
  await p.getByText("Confirmed",{exact:true}).waitFor();
  assert.deepEqual(received,[received[0],received[0]]);
  const packet=JSON.parse(received[0]);
  assert.deepEqual(packet,{qty:2,operation:"fixture-1",expected:4});
  assert.equal(await p.locator("#label b").count(),0);
  assert.equal(await p.locator("#label").innerText(),"<b>Loan</b>");
  for(const width of [390,820,1366]){
    await p.setViewportSize({width,height:844});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator("form").evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(" ").length),width===390?1:2);
  }
  console.log("Native Enter, validation, delayed failure, unchanged retry, text sink and responsive layouts verified");
  await button("Replace twice").click();
  assert.equal(await p.locator("#react output").innerText(),"1");
  await button("Update twice").click();
  assert.equal(await p.locator("#react output").innerText(),"3");
  await p.locator('[data-row="A"] input').fill("keep A");
  await button("Prepend").click();
  assert.equal(await p.locator('[data-row="A"] input').inputValue(),"keep A");
  assert.equal(await p.locator('[data-row="C"] input').inputValue(),"");
  await button("Switch room").click();
  await p.waitForFunction(()=>window.lifecycle.length===3);
  assert.deepEqual(await p.evaluate(()=>window.lifecycle),["open A","close A","open B"]);
  await button("Hydrated action").click();
  assert.equal(await p.evaluate(()=>window.clicked),undefined);
  await button("Attach handler").click();
  await p.waitForFunction(()=>window.hydrated===true);
  await button("Hydrated action").click();
  assert.equal(await p.evaluate(()=>window.clicked),true);
  console.log("React snapshots, updater queue, keyed drafts, effect cleanup and real hydration verified");
  assert.deepEqual(await p.evaluate(async()=>{
    const result=[];
    let selected="A";
    const snap=selected;
    const task=new Promise(resolve=>setTimeout(()=>{result.push("timer");resolve();},0));
    queueMicrotask(()=>result.push(selected,snap));
    selected="B";result.push("sync");
    await task;
    let finished=false;
    let done;
    const late=new Promise(resolve=>{done=resolve;}).then(()=>{finished=true;});
    await Promise.all([Promise.reject(new Error("fixture")),late]).catch(()=>result.push("rejected",finished));
    done();
    await late;
    return [...result,finished];
  }),["sync","B","A","timer","rejected",false,true]);
  await p.evaluate(()=>{sessionStorage.setItem("draft","A");localStorage.setItem("draft","A");});
  await p.reload();
  assert.equal(await p.evaluate(()=>sessionStorage.getItem("draft")),"A");
  const p2=await context.newPage();await p2.goto(base);
  assert.deepEqual(await p2.evaluate(()=>[sessionStorage.getItem("draft"),localStorage.getItem("draft")]),[null,"A"]);
  const cdp=await context.newCDPSession(p);
  await cdp.send("Performance.enable");
  const before=await cdp.send("Performance.getMetrics");
  const widths=await p.evaluate(()=>{
    const box=document.querySelector("main");
    return [180,200,220,240].map(width=>{box.style.width=width+"px";return box.getBoundingClientRect().width;});
  });
  const after=await cdp.send("Performance.getMetrics");
  const count=o=>o.metrics.find(m=>m.name==="LayoutCount").value;
  assert.deepEqual(widths,[180,200,220,240]);
  assert.ok(count(after)-count(before)>=4);
  console.log("Browser callback order, uncancelled sibling, storage partitions and forced layout measured");
}finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
  await rm(scratch,{recursive:true,force:true});
}
