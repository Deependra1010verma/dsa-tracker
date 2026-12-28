// Local benchmark. Only a generated database and synthetic HOME are writable by launchers.
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {once} from "node:events";
import {mkdtemp,cp,symlink,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import mongoose from "mongoose";
import {chromium} from "playwright-core";
import {applyProgress,TheoryProgress} from "../dist/api/theory/progress.js";
import {caseVersion} from "../dist/api/theory/assessmentPolicy.js";
import {journey} from "../dist/api/learning/catalog.js";

assert.ok(process.argv[2] && process.argv[3], "Supply output path and npm launcher names.");
const port=process.env.DSA_TEST_MONGO_PORT;
assert.match(port??"",/^[1-9]\d{3,4}$/);
const host="127.0.0.1:"+port, name="speed50_"+randomUUID().replaceAll("-","");
const uri="mongodb://"+host+"/"+name;
const home=await mkdtemp(tmpdir()+"/speed50-");
const conn=await mongoose.createConnection(uri).asPromise(),db=conn.db;
const hello=await db.admin().command({hello:1});
assert.ok(hello.primary===host&&hello.hosts.length===1&&db.databaseName===name);
const username="study50",password=randomUUID(),report={node:process.version,runs:[]};
let browser,child;
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode)return;
  const exit=once(child,"close");
  process.kill(-child.pid,"SIGTERM");
  await exit;
}
async function launch(mode){
  const start=performance.now();
  const dev=mode==="dev:workspace"||mode==="start:workspace";
  child=spawn("npm",["run",mode],{cwd:home,env:{PATH:process.env.PATH,HOME:home,NO_COLOR:"1"},detached:true,stdio:["ignore","pipe","inherit"]});
  let output="";
  const url=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error("Launcher timeout")),30000);
    child.on("close",()=>{clearTimeout(timeout);reject(Error("Launcher exited"));});
    child.stdout.on("data",s=>{
      output+=s;
      const match=output.match(dev?/Local:\s+(http:\/\/localhost:\d+)/:/API running on port (\d+)/);
      if(match){clearTimeout(timeout);resolve((dev?match[1]:"http://127.0.0.1:"+match[1])+"/");}
    });
  });
  return {mode,url,listen:Math.round(performance.now()-start),samples:[]};
}
async function populate(){
  const {url}=await launch("start");
  const res=await fetch(url+"api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username,password})});
  assert.equal(res.status,200);
  const headers={"content-type":"application/json",cookie:res.headers.get("set-cookie").split(";")[0]};
  const {items}=await (await fetch(url+"api/practice/catalog",{headers})).json();
  assert.equal(items.length,2612);
  let expected=null;
  for(const {id} of items.slice(0,20)){
    const r=await fetch(url+"api/practice",{headers,method:"POST",body:JSON.stringify({expected,command:{action:"mark",mark:{id,star:true,note:"Synthetic bookmark",mistake:""}}})});
    assert.equal(r.status,200); expected=(await r.json()).version;
  }
  const now=Date.now();
  const problems=await db.collection("problems").find({problemSet:"set1"}).toArray();
  assert.equal(await db.collection("problems").countDocuments(),938);
  await db.collection("activities").insertMany(Array.from({length:12000},(_,i)=>{
    const p=problems[i%problems.length];return {problem:p._id,topic:p.topic,kind:"solved",occurredAt:new Date(now-i*3600000)};
  }));
  await db.collection("problems").updateMany({_id:{$in:problems.slice(0,64).map(p=>p._id)}},{$set:{status:"shaky",nextRevisionAt:new Date(now-86400000)}});
  await db.collection("generalnotes").insertMany(Array.from({length:80},(_,i)=>({title:"Synthetic note "+i,content:"Generated benchmark content. ".repeat(256),tags:[],category:"Other",updatedAt:new Date(now-i*1000)})));
  const rows=[...journey.topics.values()].slice(0,48).map(({edition})=>applyProgress(edition,null,{operation:randomUUID(),expected:null,change:{transfer:{stage:"initial",caseVersion:caseVersion(edition,"initial"),first:{prediction:0,mechanism:0,assisted:true,before:1,explanation:"Synthetic attempt."}}}},new Date(now-864000000)));
  await db.collection(TheoryProgress.collection.name).insertMany(rows);
  const plan=await db.collection("activities").aggregate([
    {$sort:{problem:1,occurredAt:-1}},{$group:{_id:"$problem",at:{$first:"$occurredAt"}}}
  ]).explain("executionStats");
  report.activityPlan={distinct:JSON.stringify(plan).includes("DISTINCT_SCAN"),keys:plan.executionStats?.totalKeysExamined,docs:plan.executionStats?.totalDocsExamined};
  await stop();
}
async function profile(mode){
  const run=await launch(mode);
  report.runs.push(run);
  const context=await browser.newContext({viewport:{width:1366,height:900}});
  const p=await context.newPage();
  p.on("response",r=>{if(r.status()>=400)console.error(r.status(),new URL(r.url()).pathname)});
  p.on("requestfailed",r=>{if(!r.url().includes("/api/"))console.error(r.failure()?.errorText,new URL(r.url()).pathname)});
  p.setDefaultTimeout(4000);
  p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,600));});
  p.on("pageerror",e=>console.error("Page error",e.message.slice(0,150)));
  let catalogs=0;
  p.on("request", req=>{if(new URL(req.url()).pathname==="/api/practice/catalog")catalogs++;});
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const metrics=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  async function resources(label){
    const stats=await metrics();
    const rows=execFileSync("ps",["-axo","pgid=,rss=,%cpu="],{encoding:"utf8"}).trim().split("\n").map(line=>line.trim().split(/\s+/).map(Number)).filter(row=>row[0]===child.pid);
    (run.resources??=[]).push({label,heapMiB:Math.round(stats.JSHeapUsedSize/1048576),nodes:stats.Nodes,
      taskMs:Math.round(stats.TaskDuration*1000),rssMiB:Math.round(rows.reduce((n,r)=>n+r[1],0)/1024),cpu:rows.reduce((n,r)=>n+r[2],0)});
  }
  const base=run.url;delete run.url;
  for(let pass=0;pass<Number(process.env.PASSES??5);pass++){
    async function step(label,action,selector,contains=""){
      const before=await metrics();
      const reload=label==="login page"||label==="refresh";
      if(!reload)await p.evaluate(()=>performance.clearResourceTimings());
      const start=performance.now();
      if(typeof action==="string")await p.evaluate(hash=>{location.hash=hash;},action);
      else await action();
      await p.waitForFunction(([sel,text])=>Array.from(document.querySelectorAll(sel)).some(el=>el.getClientRects().length&&el.textContent.includes(text)),[selector,contains],{polling:"raf",timeout:4500});
      const ms=Math.round(performance.now()-start);
      const after=await metrics();
      const network=await p.evaluate(reload=>{
        const entries=[...performance.getEntriesByType("resource"),...(reload?performance.getEntriesByType("navigation"):[])];
        const api=entries.filter(e=>e.name.includes("/api/"));
        return {requests:entries.length,bytes:entries.reduce((n,e)=>n+e.transferSize,0),api:api.length,apiMs:Math.max(0,...api.map(e=>Math.round(e.duration)))};
      },reload);
      const delta=k=>Math.round(1000*(after[k]-before[k]));
      run.samples.push({label,pass,ms,...network,task:delta("TaskDuration"),render:delta("LayoutDuration")+delta("RecalcStyleDuration"),heap:Math.round(after.JSHeapUsedSize/1048576)});
      if(!pass)console.log(mode,label,ms);
    }
    const click=sel=>()=>p.evaluate(s=>document.querySelector(s).click(),sel);
    const press=text=>()=>p.evaluate(t=>Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes(t)).click(),text);
    try{
      if(!pass){
        await step("login page",()=>p.goto(base+"#home",{waitUntil:"commit"}),".auth-form button");
        await p.getByLabel("Username").fill(username);await p.getByLabel("Password",{exact:true}).fill(password);
        await step("sign in",click(".auth-form button"),".home-feature");
      }
      if(!pass || !process.env.STEADY) await step("refresh",()=>p.reload({waitUntil:"commit"}),".home-feature");
      if(!pass && process.env.STEADY){
        await p.waitForTimeout(1200);
        await resources("idle");
      }
      await step("Learn","#learn",".course-subjects a");
      await step("Java","#learn/subject/java",".course-syllabus summary");
      await step("module",click(".course-syllabus details:not([open])>summary"),".course-syllabus details[open] li a");
      await step("lesson","#learn/topic/java:types/begin-values",".foundation-lesson");
      await step("simulation","#learn/topic/frontend:event-loop/simulate",'.system-sim select');
      await step("Practice","#practice",".hub-title");
      await step("question",click(".hub-title"),".hub-current .hub-detail");
      await step("next question",click("li:not(.hub-current)>.hub-line .hub-title"),".hub-current .hub-detail");
      await step("DSA","#dsa/problems",".library-table tbody tr");
      await step("revision","#revision",".revision-dashboard");
      if(!pass && process.env.STEADY)await resources("revision");
      await step("analytics",press("Analytics"),".analytics-dashboard");
      await step("Knowledge","#knowledge",".km-list li");
      await step("Tutor","#tutor",".tutor-next");
      await step("Planner","#career/planner",".career-lead","Find time");
      await step("search",async()=>{await p.keyboard.press("Control+k");await p.waitForFunction(()=>!!document.querySelector(".workspace-finder input"));await p.keyboard.insertText("Koko Eating Bananas");},".finder-results button","Koko");
      await p.keyboard.press("Escape");
      await step("notes","#notes","main","Synthetic note");
      await step("Interview","#career/interviews",".career-body .career-lead");
      await step("Engineering","#engineering?path=investigation",".el-grid");
      await step("Projects","#career/projects",".career-body .career-lead");
      await step("FDE","#career/projects/fde/dispatch",".fieldwork");
      for(const [label,hash] of [["Java","#learn/topic/java:types/foundation-start"],["SQL","#learn/topic/db:joins/sql-pg17-joins-1-write"],["Hibernate","#practice?id=orm66-context%401%2Fwrite"],["Spring","#practice?id=boot35-mvc%401%2Fwrite"],["frontend","#practice?id=ui-promises%401%2Fwrite"]]){
        await step(label+" task",hash,".coding-link button");
        await step(label+" editor",click(".coding-link button"),".java-work .cm-content[contenteditable=true]");
        if(!pass && label==="Java" && process.env.STEADY)await resources("editor");
        if(process.env.RUNTIME){
          const t=performance.now();
          await p.waitForFunction(()=>!document.querySelector(".java-work [data-checking]"),null,{timeout:15000});
          const sample=run.samples.at(-1);
          sample.probeWait=Math.round(performance.now()-t);
          sample.unavailable=await p.locator(".java-work").getByText(/Execution unavailable/).count();
        }
        await p.evaluate(()=>Array.from(document.querySelectorAll(".java-work button")).find(b=>b.textContent.includes("Return to")).click());
        await p.waitForFunction(()=>!document.querySelector(".java-work"));
        await p.evaluate(()=>{location.hash="#settings";});
        await p.waitForFunction(()=>!!document.querySelector(".home-settings"));
      }
      await step("Today","#home",".home-feature");
      await step("settings","#settings",".home-settings");
      await step("backup",press("Backup and restore"),".backup-form");
      await click('[aria-label="Close backup dialog"]')();
      await step("return","#home",".home-feature");
    }catch(e){if(mode==="dev:workspace")console.error(await p.evaluate(()=>import("/src/Workspace.tsx").then(()=>"loaded",e=>e.stack)));console.error(p.url(),(await p.locator("body").innerText()).slice(-490));throw e;}
    if(process.env.STEADY){
      await cdp.send("HeapProfiler.collectGarbage");
      await resources("round "+pass);
    }
    await writeFile(process.argv[2],JSON.stringify(report));
  }
  run.catalogs=catalogs;
  if(process.env.GATE){
    const budgets={"question":150,"next question":150,lesson:200,Java:300,search:100,notes:100,"Java editor":300,"SQL editor":300};
    for(const [label,budget] of Object.entries(budgets)){
      const samples=run.samples.filter(x=>x.label===label&&x.pass>0).map(x=>x.ms).sort((a,b)=>a-b);
      assert.ok(samples.length>=3 && samples[Math.floor(samples.length/2)]<=budget,label+" "+samples);
    }
    if(process.env.STEADY)assert.equal(catalogs,1,"Stable metadata should load once per document");
  }
  if (process.env.STEADY) {
    const second=await p.context().newPage();
    await second.goto(base+"#practice");
    await second.locator(".hub-count").waitFor({timeout:6000});
    await resources("second task");
    await second.close();
  }
  await writeFile(process.argv[2],JSON.stringify(report));
  await context.close();await stop();
}
try{
  for(const f of ["src","scripts","dist","index.html","package.json","vite.config.ts","tsconfig.json","tsconfig.node.json"])await cp(f,home+"/"+f,{recursive:true});
  await symlink(process.cwd()+"/node_modules",home+"/node_modules");
  let cfg="MONGODB_URI="+uri+"\nLOGIN_USERNAME="+username+"\nLOGIN_PASSWORD="+password+"\nPORT=0\nCAREEROS_WEB_PORT=0\n";
  if(process.env.RUNTIME){
    cfg+="CAREER_WORKER_TOKEN="+randomUUID().replaceAll("-","").repeat(2)+"\nCAREER_RECEIPT_KEY="+randomUUID().replaceAll("-","").repeat(2)+"\nCAREER_AUTO_WORKER=1\n";
    const endpoint=process.env.RUNTIME==="absent"?"unix://"+home+"/missing.sock":execFileSync("docker",["context","inspect","--format","{{.Endpoints.docker.Host}}"],{encoding:"utf8"}).trim();
    assert.ok(endpoint.startsWith("unix://"));
    const local={env:{HOME:home,PATH:process.env.PATH,DOCKER_CONFIG:home+"/.docker"}};
    execFileSync("docker",["context","create","bench50","--docker","host="+endpoint],local);
    execFileSync("docker",["context","use","bench50"],local);
    for(const [k,image] of Object.entries({IMAGE:"careeros-sandbox:21",PG_IMAGE:"postgres:17.12-bookworm",ORM_IMAGE:"careeros-hibernate:6.6.15",BOOT_IMAGE:"careeros-operations:3.5.8",BROWSER_IMAGE:"careeros-browser:49p"})){
      const pin=execFileSync("docker",["image","inspect","--format","{{.Id}}",image],{encoding:"utf8"}).trim();
      assert.match(pin,/^sha256:[a-f0-9]{64}$/);
      cfg+="CAREER_"+k+"="+pin+"\n";
    }
  }
  for(const file of [".env",".careeros-java-local"])await writeFile(home+"/"+file,cfg,{mode:0o600});
  await populate();
  browser=await chromium.launch({channel:"chrome"});
  for(const mode of process.argv.slice(3)){assert.ok(["start","start:java","dev:workspace","start:workspace"].includes(mode));await profile(mode);}
}finally{
  await browser?.close();await stop();await conn.dropDatabase();await conn.close();await rm(home,{recursive:true,force:true});
}
