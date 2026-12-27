import {caseVersion} from "../src/api/theory/assessmentPolicy.ts";
import { destination } from "./fixtures/context-navigation.mjs";
// Exercise the owner's actual npm command against a separately bound temporary checkout.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {randomUUID} from "node:crypto";
import {mkdtemp, mkdir, cp, copyFile, symlink, readFile, writeFile, rm, access} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import mongoose from "mongoose";

const port=process.env.DSA_TEST_MONGO_PORT;
assert.match(port || "",/^[1-9]\d{0,4}$/);
const root=process.cwd(), dir=await mkdtemp(path.join(tmpdir(),"careeros-launch-"));
const uri="mongodb://127.0.0.1:"+port+"/legacy_launch_"+randomUUID().replaceAll("-","");
const client=new mongoose.mongo.MongoClient(uri);
const db=client.db(), password=randomUUID(), username="temporary-owner";
try {
  await mkdir(path.join(dir,"scripts"));
  await copyFile("scripts/dev.mjs",path.join(dir,"scripts/dev.mjs"));
  await cp("src",path.join(dir,"src"),{recursive:true});
  await copyFile("scripts/private-assessments.ts",path.join(dir,"scripts/private-assessments.ts"));
  await copyFile("scripts/public-lessons.ts",path.join(dir,"scripts/public-lessons.ts"));
  await copyFile("vite.config.ts",path.join(dir,"vite.config.ts"));
  for(const name of ["package.json","node_modules","index.html"])
    await symlink(path.join(root,name),path.join(dir,name));
  await writeFile(path.join(dir,".env"),"MONGODB_URI="+uri+"\nLOGIN_USERNAME="+username+"\nLOGIN_PASSWORD="+password+"\n",{mode:0o600});
  await db.collection("topics").insertOne({slug:"foundation",name:"Foundation",problemSet:"set1"});
  const topic=(await db.collection("topics").insertOne({slug:"historic",name:"Historic topic",problemSet:"set4"})).insertedId;
  const due=new Date("2021-01-01T00:00:00Z");
  const problem=(await db.collection("problems").insertOne({topic,title:"Historical example",problemSet:"set4",status:"shaky",nextRevisionAt:due,platformName:"Example",platformUrl:"https://example.org/problem"})).insertedId;
  const absent = new mongoose.Types.ObjectId();
  await db.collection("activities").insertOne({topic,problem:absent,kind:"revision",occurredAt:due});
  let cookie="";
  for(let attempt=0;attempt<2;attempt++) {
    const env={PATH:process.env.PATH,HOME:process.env.HOME,NO_COLOR:"1",MONGODB_URI:"mongodb://127.0.0.1:1/stale",USERNAME:"stale",PASSWORD:"stale"};
    const started=performance.now();
    const child=spawn("npm",["run","dev:workspace"],{cwd:dir,detached:true,env,stdio:["ignore","pipe","pipe"]});
    const exit=once(child,"close");
    const timer=setTimeout(()=>{try{process.kill(-child.pid,"SIGTERM");}catch{}},30000);
    try {
      const base=await Promise.race([exit.then(()=>{throw Error("Launcher stopped before readiness");}),new Promise(resolve=>{
        let output="";child.stdout.on("data",s=>{output+=s;const match=output.match(/Local:\s+(http:\/\/localhost:\d+)/);if(match)resolve(match[1]+"/api");});
      })]);
      console.log("Workspace launcher ready ms",Math.round(performance.now()-started));
      async function request(route,method="GET",body) {return fetch(base+route,{method,headers:{cookie,"content-type":"application/json"},body:body?JSON.stringify(body):undefined});}
      assert.equal((await (await request("/auth/status")).json()).demo,false);
      if(!cookie){const r=await request("/auth/login","POST",{username,password});assert.equal(r.status,200);cookie=r.headers.get("set-cookie").split(";")[0];}
      assert.equal((await request("/auth/check")).status,200);
      assert.equal((await (await request("/topics?set=set4")).json()).topics[0].slug,"historic");
      assert.equal((await (await request("/problems?set=set4&topic="+topic)).json()).problems[0]._id,String(problem));
      // A versioned case must remain private in development and durable across restarts.
      const records=new Map();
      for(const edition of ["java.alias@1","flow.nulls@1","flow.context@1"]){
      const endpoint="/theory/"+edition;
      const readCase=async()=> (await request(endpoint+"/transfer/initial")).json();
      if (!attempt) {
        for (const filename of ["personal-practice.json","last-ticket-fixture.json"]) {
          await writeFile(path.join(dir,filename),"{}");
          assert.equal((await fetch(base.slice(0,-4)+"/"+filename+"?raw")).status,403);
        }
        for (const suffix of ["","?raw","?url"]) {
          const source=edition.startsWith("flow.")?"flowFeedback":"javaFeedback";
          const blocked=await fetch(base.slice(0,-4)+"/src/api/theory/"+source+".ts"+suffix);
          assert.equal(blocked.status,403);
        }
        const initial=await readCase();
        const version=caseVersion(edition,"initial");
        assert.equal(initial.caseVersion,version);
        assert.deepEqual(Object.keys(initial).sort(),version?["caseVersion","prompt","revision"]:["prompt","revision"]);
        const submit = n => request(endpoint,"PUT",{operation:randomUUID(),expected:null,change:{transfer:{
          stage:"initial",caseVersion:version,first:{prediction:n,mechanism:n,before:0,assisted:false,explanation:"Disposable concurrent response "+n}
        }}});
        const writes=await Promise.all([submit(0),submit(1)]);
        assert.deepEqual(writes.map(r=>r.status).sort(),[200,409]);
        assert.equal((await request(endpoint+"/transfer/delayed")).status,404);
      }
      const persisted=await db.collection("theoryprogress").findOne({_id:edition});
      const current=await readCase();
      assert.deepEqual(current.saved,persisted.pilot.initial);
      assert.equal(current.revision,persisted.revision);
      records.set(edition,persisted.pilot);
      assert.ok(current.review);
      }
      const mixed="/dsa-evidence/mixed";
      if(!attempt){
        for(const suffix of ["","?raw"]){
          assert.equal((await fetch(base.slice(0,-4)+"/src/api/dsaChallenge/mixedFeedback.ts"+suffix)).status,403);
        }
        for(const suffix of ["","?raw","?url"]){
          for(const path of ["src/api/dsaChallenge/rotationFeedback.ts","src/api/dsaChallenge/deck.ts","src/api/engineering/judgment.ts","src/api/engineering/production.ts","src/api/career/assessment.ts","src/api/engineering/work.ts","src/api/engineering/operations.ts","src/api/engineering/backend.ts","src/api/engineering/investigations.ts","src/api/engineering/cases.ts"]){
            assert.equal((await fetch(base.slice(0,-4)+"/"+path+suffix)).status,403);
          }
        }
        const begin=await request(mixed,"POST",{operation:randomUUID(),revision:null,action:"start"});
        const first=await begin.json();
        assert.equal(first.stage,"predict");
        const predict=n=>request(mixed,"POST",{operation:randomUUID(),revision:first.revision,action:{
          output:String(n),reasoning:"Disposable mixed practice",assisted:false,confident:false
        }});
        const writes=await Promise.all([predict(0),predict(1)]);
        assert.deepEqual(writes.map(r=>r.status).sort(),[200,409]);
      }
      const deck=await (await request(mixed)).json();
      assert.equal(deck.stage,"compare");
      assert.equal(deck.saved.reasoning,"Disposable mixed practice");
      assert.equal((await request(mixed+"?review=0")).status,404);
      const dashboard=await (await request("/theory")).json();
      assert.ok(!JSON.stringify(dashboard).includes("dsa.mixed@1"));
      const snapshot=await (await request("/backup")).json();
      assert.ok(snapshot.features.includes("dsa-mixed-v1"));
      assert.equal(snapshot.records.theory.find(r=>r.mixed).mixed.entries[0].output,deck.saved.output);
      assert.ok(snapshot.features.includes("java-transfer-v1"));
      assert.ok(snapshot.features.includes("theory-flow-v1"));
      for(const [edition,attempts] of records)
        assert.deepEqual(snapshot.records.theory.find(r=>r._id===edition).pilot,attempts);
      const stats=(await (await request("/stats?set=set4")).json()).stats;
      assert.equal(stats.totalProblems,1);assert.equal(stats.solvedProblems,0);assert.equal(stats.unsolvedProblems,0);
      if (!attempt) {
        const duplicate = spawn("npm", ["run", "dev:workspace"], { cwd: dir, env, stdio: ["ignore","ignore","pipe"] });
        let reason = "";
        duplicate.stderr.on("data", chunk => { reason += chunk; });
        assert.equal((await once(duplicate,"close"))[0], 1);
        assert.match(reason, /launcher lock already exists/);
        const mismatch = await fetch(base + "/problems/" + problem, {
          method: "PATCH",
          headers: {cookie,"content-type":"application/json","x-careeros-workspace-version":"older-fixture"},
          body: JSON.stringify({ longNote: "Must not be saved through a mismatched page" }),
        });
        assert.equal(mismatch.status,412);
        assert.match((await mismatch.json()).message, /different versions/);
        assert.equal((await db.collection("problems").findOne({_id:problem})).longNote, undefined);
      }
      if (process.env.LEGACY_BROWSER === "1" && !attempt) {
        const {chromium} = await import("playwright-core");
        const browser = await chromium.launch({channel:"chrome"});
        try {
          const page = await browser.newPage({viewport:{width:1366,height:850}});
          page.setDefaultTimeout(12000);
          const diagnostics=[];
          page.on("pageerror",e=>diagnostics.push(e.name+": "+e.message));
          page.on("response",r=>{if(r.status()>=400)diagnostics.push(r.status()+" "+new URL(r.url()).pathname);});
          await page.goto(base.slice(0,-4));
          try {await page.getByLabel("Username").fill(username);}
          catch(error){console.error("Disposable launcher browser diagnostics",diagnostics);throw error;}
          await page.getByLabel("Password",{exact:true}).fill(password);
          await page.locator(".auth-form button").click();
          await destination(page, "DSA", "Problems & roadmap");
          await page.getByLabel("Curriculum",{exact:true}).selectOption("set4");
          await page.locator(".topic-header-content").filter({hasText:"Historic topic"}).click();
          await page.getByText("Shaky",{exact:true}).first().waitFor();
          await page.getByTitle("Edit Note").click();
          const note=page.getByLabel("Problem note",{exact:true});
          await note.waitFor();
          const entryPoint=path.join(dir,"src/api/index.ts");
          const source=await readFile(entryPoint,"utf8");
          async function waitForApi(status) {
            for (let i=0;i<80;i++) {
              if ((await request("/auth/check")).status===status) return;
              await delay(100);
            }
            throw new Error("Workspace API did not reach HTTP "+status);
          }
          await writeFile(entryPoint,source+"\nconst = ;\n");
          await waitForApi(503);
          const attemptedSave=page.waitForRequest(request=>request.method()==="PATCH" && request.url().endsWith(String(problem)));
          await note.fill("Draft written during the API restart");
          await page.getByText("Save failed",{exact:true}).waitFor();
          assert.equal((await attemptedSave).headers()["x-careeros-workspace-version"], "30");
          assert.equal((await db.collection("problems").findOne({_id:problem})).longNote,undefined);
          await writeFile(entryPoint,source+"\n// Watcher recovery fixture\n");
          await waitForApi(200);
          await page.reload();
          await note.waitFor();
          assert.equal(await note.inputValue(),"Draft written during the API restart");
          await page.locator(".workspace-save-saved").waitFor();
          assert.equal((await db.collection("problems").findOne({_id:problem})).longNote,"Draft written during the API restart");
          console.log("Chrome recovered the offline API draft through a real backend compile failure and restart on the same origin.");
          await destination(page, "Today", /^Due revision/);
          await page.getByRole("button",{name:"Activity",exact:true}).click();
          await page.getByText("Historical activity with unavailable problems",{exact:true}).click();
          const entry = page.getByText(String(absent),{exact:true});
          await entry.waitFor();
          assert.equal(await entry.locator("..").getByRole("link").count(),0);
          console.log("Chrome displayed Set 4, historical confidence and the dated unresolved activity without a problem link.");
        } finally {await browser.close();}
      }
      if(!attempt){
        assert.equal((await request("/problems/"+problem,"PATCH",{shortNote:"Saved on the disposable copy"})).status,200);
        assert.equal((await request("/problems/"+problem,"PATCH",{status:"shaky"})).status,400);
        assert.equal((await request("/activity","POST",{problemId:String(new mongoose.Types.ObjectId()),topicId:String(topic),kind:"solved"})).status,400);
      }
      const saved=await db.collection("problems").findOne({_id:problem});
      assert.equal(saved.status,"shaky");assert.equal(saved.shortNote,"Saved on the disposable copy");assert.equal(+saved.nextRevisionAt,+due);
      assert.equal(await db.collection("problems").countDocuments(),1);
    } finally {clearTimeout(timer);try{process.kill(-child.pid,"SIGTERM");}catch{}await exit;}
    await assert.rejects(access(path.join(dir,".env.workspace.pid")), {code:"ENOENT"});
  }
  console.log("Two plain npm launches and shutdowns passed with stale shell aliases, durable login, historical topic navigation and field-preserving note edits.");
} finally {await client.close();await rm(dir,{recursive:true,force:true});}
