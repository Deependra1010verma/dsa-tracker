import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "node:net";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";

const directory = await mkdtemp(join(tmpdir(),"careeros-owner-rehearsal-"));
const probe = createServer();probe.listen(0,"127.0.0.1");await once(probe,"listening");
const port=probe.address().port;await new Promise(ok=>probe.close(ok));
const env={PATH:process.env.PATH,HOME:process.env.HOME,MONGOD_BINARY:process.env.MONGOD_BINARY||"mongod",CAREEROS_LOCAL_DB_DIR:directory,CAREEROS_LOCAL_DB_PORT:String(port),LOGIN_USERNAME:"local-fixture",LOGIN_PASSWORD:randomUUID(),DOTENV_CONFIG_PATH:"/dev/null",PORT:"0",NO_COLOR:"1"};
function run(args,pattern) {
  const child=spawn(process.execPath,args,{env,stdio:["ignore","pipe","pipe"]});
  const done=once(child,"exit");let output="";
  child.stdout.on("data",chunk=>output+=chunk);child.stderr.on("data",chunk=>output+=chunk);
  return {done,stop:()=>child.kill("SIGTERM"),ready:async()=>{
    for(let i=0;i<200;i++){const match=output.match(pattern);if(match)return match;if(child.exitCode!==null)break;await delay(100);}
    throw new Error("Startup failed: "+output.slice(-1000));
  }};
}
let note, cookie;
for(let i=0;i<2;i++){
  const db=run(["scripts/local-db.mjs"],/Local database ready:/);
  let app;
  try {
    await db.ready();
    app=run(["scripts/dev.mjs","--local"],/Local:\s+(http:\/\/localhost:\d+)\//);
    const [,url]=await app.ready();
    const api=(path,body)=>fetch(url+"/api/"+path,{method:body?"POST":"GET",headers:{"content-type":"application/json",...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});
    assert.equal((await(await api("health")).json()).storageMode,"mongo");
    if(!i){
      const login=await api("auth/login",{username:env.LOGIN_USERNAME,password:env.LOGIN_PASSWORD});
      assert.equal(login.status,200);cookie=login.headers.get("set-cookie").split(";")[0];
      note=(await(await api("general-notes",{title:"Shutdown rehearsal",content:"Survives a complete restart."})).json()).note;
      assert.ok(note._id);
      if(process.env.PLANNER_BROWSER==="1"){
        const child=spawn(process.execPath,["tests/planner-recovery-browser.mjs"],{env:{...env,DSA_TEST_MONGO_PORT:String(port),DSA_AXE_PATH:process.env.DSA_AXE_PATH,DSA_CAREER_SCREENSHOTS:"docs/images/sprint-batch-13"},stdio:"inherit"});
        assert.equal((await once(child,"exit"))[0],0);
      }
    }else{
      assert.equal((await api("auth/check")).status,200);
      const notes=(await(await api("general-notes")).json()).notes;
      assert.equal(notes.find(n=>n._id===note._id).content,note.content);
      assert.equal((await api("backup")).status,200);
    }
  }finally{
    if(app){app.stop();await app.done;}
    db.stop();await db.done;
  }
}
assert.ok((await readFile(join(directory,"mongod.log"),"utf8")).includes("mongod shutdown complete"));
console.log("Two clean durable loopback launches and shutdowns, saved note identity, previous session and full application export verified.");
