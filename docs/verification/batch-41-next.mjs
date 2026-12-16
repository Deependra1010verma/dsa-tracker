// Run with a temporary prefix containing next@16.2.9, react@19.2.6 and react-dom@19.2.6.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

const prefix=process.argv[2];
assert.ok(prefix,"Supply the temporary dependency prefix.");
const app=await mkdtemp(join(prefix,"frontend-next-"));
let price=10, reads=0;
const origin=createServer((_req,res)=>{
  reads++;
  res.writeHead(200,{"content-type":"application/json"});
  res.end(JSON.stringify({price}));
}).listen(0,"127.0.0.1");
await once(origin,"listening");
const url="http://127.0.0.1:"+origin.address().port;
const files={
  "package.json": JSON.stringify({name:"local-next-fixture",private:true}),
  "next.config.mjs":"export default {cacheComponents:false};",
  "app/layout.jsx":`import Link from 'next/link'; import Toggle from './toggle';
    export default function Layout({children}){return <html lang="en"><body><Toggle/>
      <Link prefetch={false} href="/catalog">Catalog</Link> <Link prefetch={false} href="/live">Live</Link>{children}</body></html>}`,
  "app/toggle.jsx":`"use client"; import {useState} from "react";
    export default function Toggle(){const [n,set]=useState(0);return <button onClick={()=>set(n+1)}>Count {n}</button>}`,
  "app/catalog/page.jsx":`import {cookies} from "next/headers";
    export default async function Page(){
      await cookies();
      const r=await fetch("${url}/catalog",{cache:"force-cache"});
      return <h1>Cached price {(await r.json()).price}</h1>;
    }`,
  "app/live/page.jsx":`import {cookies} from "next/headers";
    export default async function Page(){
      await cookies();
      const r=await fetch("${url}/catalog",{cache:"no-store"});
      return <h1>Live price {(await r.json()).price}</h1>;
    }`,
};
const next=join(prefix,"node_modules/next/dist/bin/next");
function start(args){
  return spawn(process.execPath,[next,...args],{cwd:app,env:{PATH:process.env.PATH,NEXT_TELEMETRY_DISABLED:"1"},stdio:["ignore","pipe","pipe"]});
}
async function pausedServer(){
  const socket=createServer().listen(0,"127.0.0.1");
  await once(socket,"listening");
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  return port;
}
let server, browser;
try{
  for(const [name,content] of Object.entries(files)){
    const file=join(app,name);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,content);
  }
  const compile=start(["build","--webpack"]);
  let output="";
  for(const pipe of [compile.stdout,compile.stderr])pipe.on("data",d=>{output+=d;});
  const [result]=await once(compile,"close");
  assert.equal(result,0,output);
  const port=await pausedServer();
  server=start(["start","--hostname","127.0.0.1","--port",String(port)]);
  let logs="";
  for(const pipe of [server.stdout,server.stderr])pipe.on("data",d=>{logs+=d;});
  const base="http://127.0.0.1:"+port;
  let response;
  for(let n=0;n<100;n++){
    try{response=await fetch(base+"/catalog");break;}catch{await delay(100);}
  }
  assert.ok(response?.ok,logs);
  assert.match(await response.text(),/Cached price <!-- -->10/);
  const afterFirst=reads;
  price=12;
  assert.match(await (await fetch(base+"/catalog")).text(),/Cached price <!-- -->10/);
  assert.equal(reads,afterFirst);
  assert.match(await (await fetch(base+"/live")).text(),/Live price <!-- -->12/);
  assert.ok(reads>afterFirst);
  browser=await chromium.launch({channel:"chrome"});
  const p=await browser.newPage();
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(base+"/catalog");
  await p.getByRole("button",{name:"Count 0",exact:true}).click();
  await p.getByRole("button",{name:"Count 1",exact:true}).waitFor();
  await p.getByRole("link",{name:"Live",exact:true}).click();
  await p.getByRole("heading",{name:"Live price 12",exact:true}).waitFor();
  assert.equal(await p.getByRole("button",{name:"Count 1",exact:true}).count(),1);
  await p.reload();
  await p.getByRole("button",{name:"Count 0",exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Next.js 16.2.9 production fixture verified request-time HTML, force-cache vs no-store, shared-layout retention and reload");
}finally{
  await browser?.close();
  if(server && server.exitCode===null){const closed=once(server,"close");server.kill("SIGTERM");await closed;}
  await new Promise(resolve=>origin.close(resolve));
  await rm(app,{recursive:true,force:true});
}
