// Synthetic preview only. Run with node --import tsx after npm run vercel-build.
// Supply a temporary TLS directory, an installed @vercel/routing-utils directory,
// and optionally Batch 50's web build for a client-only comparison.
import "./fixtures/test-environment.mjs";
import assert from "node:assert/strict";
import {createSecureServer as createServer} from "node:http2";
import http from "node:http";
import {once} from "node:events";
import {randomUUID} from "node:crypto";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {brotliCompressSync,constants} from "node:zlib";
import {setTimeout as delay} from "node:timers/promises";
import {chromium} from "playwright-core";
import mongoose from "mongoose";
const [dir,routing,before]=process.argv.slice(2);
const require=createRequire(import.meta.url);
const {routes,error}=require(routing).getTransformedRoutes(require("../vercel.json"));
assert.equal(error,null);
const cache=path=>routes.find(r=>r.headers?.["Cache-Control"] && RegExp(r.src).test(path))?.headers["Cache-Control"];
for(const path of ["/","/index.html","/assets/index.js","/assets/releases.json"])assert.equal(cache(path),undefined);
assert.match(cache("/api/auth/status"),/no-store/);
assert.ok(!routes.some(r=>r.dest==="/index.html" && RegExp(r.src).test("/assets/missing-12345678.js")));
const port=process.env.DSA_TEST_MONGO_PORT;
assert.match(port??"",/^[1-9]\d{3,4}$/);
const db="hosted51_"+randomUUID().replaceAll("-","");
const username="sample51",password=randomUUID(),host="127.0.0.1:"+port;
Object.assign(process.env,{NODE_ENV:"production",VERCEL:"1",VERCEL_ENV:"preview",PREVIEW_MONGODB_URI:"mongodb://"+host+"/"+db,LOGIN_USERNAME:username,LOGIN_PASSWORD:password});
const {default:handler}=await import("../api/index.ts");
const web="dist/web";
let root=web,latency=0;
const bodies=new Map(),rows=[];
const api=http.createServer(handler);
api.listen(0,"127.0.0.1");
await once(api,"listening");
const server=createServer({allowHTTP1:true,key:readFileSync(dir+"/test.key"),cert:readFileSync(dir+"/test.crt")},async(req,res)=>{
 const path=req.url.split("?")[0];
 if(path.startsWith("/api/")){
   await delay(latency);
   if(res.destroyed || !api.listening) return;
   const headers=Object.fromEntries(Object.entries(req.headers).filter(([k])=>!k.startsWith(":")));
   headers.host=req.headers[":authority"]??headers.host;
   const proxy=http.request({hostname:"127.0.0.1",port:api.address().port,path:req.url,method:req.method,headers},reply=>{
     delete reply.headers.connection;
     delete reply.headers["keep-alive"];
     delete reply.headers["transfer-encoding"];
     if(res.destroyed){reply.resume();return;}
     res.writeHead(reply.statusCode,reply.headers);
     reply.pipe(res);
   });
   req.pipe(proxy);
   return;
 }
 const file=path==="/"?"/index.html":path;
 const body=bodies.get(root+file);
 if(!body){res.writeHead(404);return res.end();}
 const type={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",svg:"image/svg+xml"}[file.split(".").pop()];
 const tag='"'+file+'"';
 if(req.headers["if-none-match"]===tag){res.writeHead(304,{etag:tag});return res.end();}
 res.writeHead(200,{etag:tag,"Content-Length":body.length,"Content-Type":type,"Content-Encoding":"br","Cache-Control":root===web&&cache(file)||"public, max-age=0, must-revalidate"});
 res.end(body);
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
const base="https://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({channel:"chrome"});
try{
 for(root of [before,web].filter(Boolean)){
  for(const file of ["/index.html",...readdirSync(root+"/assets").filter(f=>!f.endsWith(".br")).map(f=>"/assets/"+f)]){
   if(file!=="/index.html")assert.match(cache(file),/immutable/,file);
   const data=readFileSync(root+file);
   bodies.set(root+file,brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}));
  }
  for(const mobile of [false,true])for(let i=0;i<5;i++){
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:mobile?{width:390,height:844}:{width:1366,height:900},isMobile:mobile,hasTouch:mobile});
   const p=await context.newPage(),cdp=await context.newCDPSession(p);
   const rtt=mobile?120:50;
   latency=245;
   await cdp.send("Network.enable");
   await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:rtt,downloadThroughput:mobile?625000:2500000,uploadThroughput:500000});
   await cdp.send("Emulation.setCPUThrottlingRate",{rate:mobile?4:1});
   const row={build:root===web?"51":"50",mobile,i},calls=[],errors=[];
   p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,150));});
   p.on("requestfailed",r=>{if(r.failure().errorText!=="net::ERR_ABORTED")errors.push(r.failure().errorText);});
   p.on("response",r=>{if(r.status()>=400)console.error(r.status(),r.url());});
   p.on("pageerror",e=>errors.push(e.message));
   p.on("request",r=>{const u=new URL(r.url());if(u.origin!==base) errors.push(u.origin);calls.push(u.pathname);});
   p.on("response",r=>{if(r.url().startsWith(base+"/api/")&&!r.headers()["cache-control"]?.includes("no-store"))errors.push("cache "+r.url());});
   const click=s=>()=>p.evaluate(selector=>document.querySelector(selector).click(),s);
   async function step(name,action,selector){
    const start=performance.now();
    if(typeof action==="string")await p.evaluate(hash=>{location.hash=hash;},action);
    else await action();
    await p.waitForFunction(s=>!!document.querySelector(s)?.getClientRects().length,selector,{timeout:12000}).catch(async e=>{console.error(name,(await p.locator("body").innerText()).slice(-350),errors);throw e;});
    row[name]=Math.round(performance.now()-start);
   }
   await step("cold",()=>p.goto(base+"/#home",{waitUntil:"commit"}),".auth-form button");
   if(!i&&!mobile&&root===(before||web))assert.equal(mongoose.connection.readyState,0);
   await step("warm",()=>p.reload({waitUntil:"commit"}),".auth-form button");
   row.warmAssetBytes=await p.evaluate(()=>performance.getEntriesByType("resource").filter(r=>/\.(css|js)$/.test(r.name)).reduce((n,r)=>n+r.transferSize,0));
   if(root===web)assert.equal(row.warmAssetBytes,0);
   await p.getByLabel("Username").fill(username);
   await p.getByLabel("Password",{exact:true}).fill(password);
   await step("login",click(".auth-form button"),".home-feature");
   await step("restore",()=>p.reload({waitUntil:"commit"}),".home-feature");
   assert.equal(calls.filter(p=>p==="/api/auth/status").length,3);
   for(const prefix of ["first","repeat"]){
    await step(prefix+"Learn","#learn",".course-subjects a");
    await step(prefix+"Java","#learn/subject/java",".course-syllabus summary");
    await step(prefix+"Lesson","#learn/topic/java:types/begin-values",".foundation-lesson");
    await step(prefix+"Practice","#practice",".hub-title");
    if(root===web && prefix==="repeat") {
      // Distinguish public browsing from the server-confirmed state.
      const start=performance.now();
      await p.waitForSelector(".hub-star:enabled");
      row.personalWait=Math.round(performance.now()-start);
      row.server=await p.evaluate(()=>Object.fromEntries(performance.getEntriesByName(location.origin+"/api/practice")
        .at(-1).serverTiming.map(t=>[t.name,t.duration])));
      for(const name of ["connect","session","storage","queries","evidence","json"])assert.ok(row.server[name]>=0,name);
    }
    const count=await p.locator(".hub-count").textContent();
    const start=performance.now();
    await p.locator(".hub-search input").fill("HashMap");
    await p.waitForFunction(old=>document.querySelector(".hub-count")?.textContent!==old,count);
    row[prefix+"Filter"]=Math.round(performance.now()-start);
    await step(prefix+"Question",click(".hub-title"),".hub-current .hub-detail");
    await step(prefix+"Search",async()=>{await p.keyboard.press("Control+k");await p.locator(".workspace-finder input").fill("Koko Eating Bananas");await p.waitForFunction(()=>document.querySelector(".finder-results")?.textContent.includes("Koko"));},".finder-results button");
    assert.match(await p.locator(".finder-results").innerText(),/Koko/i);
    await p.keyboard.press("Escape");
   }
   row.authMs=await p.evaluate(()=>Math.round(performance.getEntriesByName(location.origin+"/api/auth/status")[0].duration));
   for(const path of ["/api/practice/catalog","/api/discovery"])row[path]=calls.filter(x=>x===path).length;
   if(!i&&root===web){
    // A full document restart must restore only the exact public projection.
    await step("reopen","#practice",".hub-title");
    await p.waitForSelector(".hub-star:enabled");
    row.publicBytes=await p.evaluate(async()=>{
      const db=await new Promise(resolve=>{
        const request=indexedDB.open("careeros-public");
        request.onsuccess=()=>resolve(request.result);
      });
      const read=db.transaction("catalog").objectStore("catalog").get("current");
      const value=await new Promise(resolve=>{read.onsuccess=()=>resolve(read.result);});
      db.close();
      if(Object.keys(JSON.parse(value.body)).sort().join()!=="extra,items")throw Error("Unexpected projection");
      return new TextEncoder().encode(value.body).length;
    });
    assert.ok(row.publicBytes>0 && row.publicBytes<=2*1024*1024);
    const restart=()=>p.reload({waitUntil:"commit"});
    await step("persisted",restart,".hub-title");
    await p.waitForSelector(".hub-star:enabled");
    assert.equal(calls.filter(x=>x==="/api/practice/catalog").length,1);
    await p.evaluate(async()=>{
      const db=await new Promise(resolve=>{
        const request=indexedDB.open("careeros-public");
        request.onsuccess=()=>resolve(request.result);
      });
      const tx=db.transaction("catalog","readwrite");
      tx.objectStore("catalog").put({digest:"obsolete",body:"{}"},"current");
      await new Promise(resolve=>{tx.oncomplete=resolve;});
      db.close();
    });
    await step("obsolete",restart,".hub-title");
    await p.waitForSelector(".hub-star:enabled");
    assert.equal(calls.filter(x=>x==="/api/practice/catalog").length,2);
    await p.addInitScript(()=>Object.defineProperty(window,"indexedDB",{get(){throw Error("Disabled");}}));
    await step("disabled",restart,".hub-title");
    await p.waitForSelector(".hub-star:enabled");
    assert.equal(calls.filter(x=>x==="/api/practice/catalog").length,3);
    await step("task","#learn/topic/java:types/foundation-start",".coding-link button");
    await step("editor",click(".coding-link button"),".java-work .cm-content[contenteditable=true]");
    await p.waitForFunction(()=>!document.querySelector(".java-work [data-checking]"));
    assert.equal((await context.request.post(base+"/api/auth/logout")).status(),200);
    assert.equal((await context.request.get(base+"/api/practice")).status(),401);
   }
   assert.equal(row["/api/practice/catalog"],1);
   assert.equal(row["/api/discovery"],1);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify(row));rows.push(row);
   writeFileSync(dir+"/synthetic.json",JSON.stringify(rows));
   await context.close();
  }
 }
}finally{
 await browser.close();server.close();api.close();
 if(mongoose.connection.name===db)await mongoose.connection.dropDatabase();
 await mongoose.disconnect();
}
