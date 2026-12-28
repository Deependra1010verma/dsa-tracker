// Public sign-in only. No persistent profile, credentials, login or health/seed requests.
import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
const url="https://dsa-deependra.vercel.app/";
const browser=await chromium.launch({channel:"chrome"});
const samples=[];
try{
 for(let i=0;i<5;i++){
  const context=await browser.newContext({serviceWorkers:"block"});
  const p=await context.newPage();
  const cdp=await context.newCDPSession(p);
  await cdp.send("Network.enable");
  let responses;
  cdp.on("Network.responseReceived",({response:r})=>{
    const u=new URL(r.url);
    if(u.origin!==new URL(url).origin)return;
    responses.push({path:u.pathname,status:r.status,protocol:r.protocol,disk:r.fromDiskCache,headers:Object.fromEntries(Object.entries(r.headers).filter(([k])=>/^(content-type|content-encoding|cache-control|age|x-vercel-id|x-vercel-cache|server|etag|vary|server-timing)$/i.test(k)))});
  });
  for(const phase of ["cold","warm"]){
    responses=[];
    const start=performance.now();
    const response=await p.goto(url,{waitUntil:"commit",timeout:20000});
    await p.waitForFunction(()=>!!document.querySelector(".auth-form button"),null,{timeout:12000}).catch(()=>{});
    const ms=Math.round(performance.now()-start);
    const row=await p.evaluate(()=>{
      const nav=performance.getEntriesByType("navigation")[0];
      return {login:!!document.querySelector(".auth-form button"),disabled:document.querySelector(".auth-form button")?.disabled,
        dns:nav.domainLookupEnd-nav.domainLookupStart,tls:nav.secureConnectionStart?nav.connectEnd-nav.secureConnectionStart:0,
        ttfb:nav.responseStart,html:nav.transferSize,resources:performance.getEntriesByType("resource").map(r=>({path:new URL(r.name).pathname,start:r.startTime,duration:r.duration,transfer:r.transferSize,decoded:r.decodedBodySize,blocking:r.renderBlockingStatus}))};
    });
    samples.push({phase,i,ms,...row,responses,hash:createHash("sha256").update(await response.body()).digest("hex")});
    await writeFile(process.argv[2],JSON.stringify(samples));
    console.log(i,phase,ms,row.login,response.status());
    if(!row.login)throw Error("Sign-in UI unavailable");
  }
  await context.close();
 }
}finally{await browser.close();}
