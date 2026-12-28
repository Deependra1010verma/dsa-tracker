// Run from repository root with node --import tsx, after npm run build.
// Each engine gets one append-only journal. Run at most one process per engine.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { contracts } from "../docs/question-audit-inventory.mts";
import { JavaContainer } from "../dist/api/execution/sandbox.js";
import { gradingEdition, allPilots } from "../dist/api/execution/contract.js";
import { tasks } from "../dist/api/postgres/contract.js";
import { execute as postgres } from "../dist/api/postgres/engine.js";
import { execute as orm } from "../dist/api/persistence/engine.js";
import { execute as spring } from "../dist/api/boot/engine.js";
import { execute as web, available } from "../dist/api/browser/provider.js";
import { connected } from "../dist/api/browser/catalog.js";

const engines = ["spring","hibernate","sql","java","browser","assessment"];
const ids = [...allPilots.map(([id])=>id),...tasks.map(t=>"sql/"+t.id)];
assert.equal(ids.length,contracts.size);
for(const id of ids) assert.ok(contracts.has(id),id);
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const env = process.env;
env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
for (const [key,name] of Object.entries({IMAGE:"careeros-sandbox:21",PG_IMAGE:"postgres:17.12-bookworm",
  ORM_IMAGE:"careeros-hibernate:6.6.15",BOOT_IMAGE:"careeros-operations:3.5.8",BROWSER_IMAGE:"careeros-browser:delivery1"})) {
  env["CAREER_"+key]=execFileSync("docker",["image","inspect","--format","{{.Id}}",name],{encoding:"utf8"}).trim();
}
const images = [env.CAREER_IMAGE,env.CAREER_PG_IMAGE,env.CAREER_ORM_IMAGE,env.CAREER_BOOT_IMAGE,env.CAREER_BROWSER_IMAGE];
const build = hash([images,...["execution","postgres","persistence","boot","browser"].flatMap(dir=>
  readdirSync("dist/api/"+dir).filter(f=>f.endsWith(".js")).sort().map(f=>hash(readFileSync("dist/api/"+dir+"/"+f,"utf8"))))]);
// The second build changes only the grading-edition entry and guarded
// submission check for java-inventory-race. Keep every other build strict.
const original="4cfff7bb1216b7e5766242e57851f5c962d1c061217addeda50ff27ded09bde4";
const compatible="efc350daa0d48b8e23213fb5b8725451e75cb0eb79b27874eab73d837f58626d";
console.log("Build",build);
const runner = new JavaContainer(env.CAREER_IMAGE);
const selected = {};
const chosen = process.argv.slice(2);
assert.equal(chosen.length,new Set(chosen).size);
if(env.ONLY)for(const id of env.ONLY.split(","))assert.ok(chosen.includes(contracts.get(id)?.category),id);
assert.ok(chosen.length && chosen.every(k=>engines.includes(k)));
function defectiveSQL(sql) {
  if (/^update .*returning/i.test(sql)) return sql.replace("qty-2","qty-1");
  const parts=sql.split(";");
  const index=parts.findLastIndex(s=>/\bselect\b/i.test(s));
  assert.ok(index>=0);
  parts[index]="select * from ("+parts[index]+") as truncated_result offset 1";
  return parts.join(";");
}
for (const engine of chosen) {
  env.CAREER_ORM_IMAGE=engine==="spring"?env.CAREER_BOOT_IMAGE:images[2];
  const path=(env.ONLY && env.TRIAL_DIR ? env.TRIAL_DIR + "/" : "docs/verification/49p/")+engine+".jsonl";
  const prior = new Map((existsSync(path)?readFileSync(path,"utf8").trim().split("\n").filter(Boolean):[]).map(line=>{
    const row=JSON.parse(line);
    return [row.fingerprint,row];
  }));
  if(engine==="java") await runner.probe();
  if(["assessment","browser"].includes(engine)) assert.equal(await available(true),env.CAREER_BROWSER_IMAGE);
  const cases=[...contracts.values()].filter(c=>c.category===engine&&(!env.ONLY||env.ONLY.split(",").includes(c.id)));
  const worker=async()=>{
    while(cases.length){
      const {id,task}=cases.shift();
      const files=engine==="assessment" ? {...task.starter.files,...(await import(env.DESK_FIXTURE)).solution(id==="ui-routing")} : task.reference;
      const inputs=engine==="sql"?{reference:task.sql,defect:defectiveSQL(task.sql)}:
        {reference:{...task.starter,files},defect:task.starter};
      if(id==="ui-architecture"){
        env.CAREER_BROWSER_IMAGE=execFileSync("docker",["image","inspect","--format","{{.Id}}","careeros-browser:49p"],{encoding:"utf8"}).trim();
        const body=files["Solution.tsx"].replace("(a.amount - b.amount) * (asc ? 1 : -1)","(a.amount - b.amount) * (asc ? 1 : -1) || b.id.localeCompare(a.id)");
        inputs.defect={...inputs.reference,files:{...files,"Solution.tsx":body}};
      }else env.CAREER_BROWSER_IMAGE=images[4];
      if(id==="java-inventory-race"){
        const main = code=>({...task.starter,files:{"Main.java":code}});
        inputs.alternative=main(files["Main.java"].replace(/boolean reserve\(\) \{[^]*?return true;/,
          "synchronized boolean reserve() { if(stock.get()==0)return false; stock.decrementAndGet(); return true;"));
        inputs.race=main(task.starter.files["Main.java"].replace("boolean reserve() {",
          "private final CyclicBarrier gate=new CyclicBarrier(2); boolean reserve() {")
          .replace("stock.decrementAndGet();","try{gate.await(1,TimeUnit.SECONDS);}catch(Exception e){throw new IllegalStateException(e);} stock.decrementAndGet();"));
      }
      if(id==="java-aggregate"){
        inputs.defect={...inputs.reference,files:{...files,"Main.java":files["Main.java"].replace("if(!a.isDone()) a.cancel(true);","")}};
      }
      if(id==="sum"){
        const java=files["Main.java"];
        const source=code=>({...task.starter,files:{"Main.java":code}});
        inputs.defect=source(java.replace("target-x","(long)(int)(target-x)"));
        inputs.alternative=source(java.replace("Map<Long,Integer> seen=new HashMap<>();","List<Long> seen=new ArrayList<>();")
          .replace("seen.containsKey(target-x)","seen.contains(target-x)").replace("seen.get(target-x)","seen.indexOf(target-x)").replace("seen.putIfAbsent(x,i)","seen.add(x)"));
      }
      if(id==="fix-pool") inputs.defect={...inputs.reference,files:{...files,"Main.java":files["Main.java"].replace("r.getInt(1)","(r.getInt(1)+1)")}};
      if(engine==="assessment") inputs.defect={...inputs.reference,files:{...files,"Api.java":files["Api.java"].replace("n<1||n>3","n<0||n>3")}};
      const baseline=id==="ui-routing"?{files:(await import(env.DESK_FIXTURE)).solution(false),input:""}:undefined;
      assert.notDeepEqual(inputs.reference,inputs.defect,id);
      for(const [kind,source] of Object.entries(inputs)){
        const effective=build===compatible&&id!=="java-inventory-race"?original:build;
        const fingerprint=hash([effective,...(id==="ui-architecture"?[env.CAREER_BROWSER_IMAGE]:[]),engine,id,task,kind,source,...(baseline?[baseline]:[])]);
        selected[engine+"/"+id+"/"+kind]=fingerprint;
        const saved=prior.get(fingerprint);
        if(saved?.outcome==="pass"&&saved.id===id&&saved.engine===engine&&saved.kind===kind)continue;
        if(env.CHECK_ONLY)throw Error("Missing valid case "+engine+"/"+id+"/"+kind);
        const start=Date.now();
        const signal=AbortSignal.timeout(95000);
        let result;
        try {
          const job={id,baseline,source,mode:"submit",op:randomUUID(),edition:gradingEdition(id)};
          if(engine==="java") result=await runner.execute({...job,runtime:"java21"},signal);
          else if(engine==="sql") result=await postgres({...job,id:id.slice(4)},env.CAREER_PG_IMAGE,signal);
          else if(engine==="hibernate") result=await orm({...job,runtime:"hibernate"},signal);
          else if(engine==="spring") result=await spring({...job,runtime:"spring"},signal);
          else result=await web({...job,runtime:"browser"},env.CAREER_BROWSER_IMAGE,signal);
        } catch(error){ console.error(id,error.name); result={status:"infrastructure"}; }
        const status=signal.aborted?"timeout":result.status;
        const known = {
          "ui-receiver":/Cannot read properties of undefined .*increment/,jupiter:/JUnit Jupiter:BudgetTest:boundary/,observer:/ConcurrentModificationException.*Main\$Bus\.fire/s,
          "bug-ports":/NoSuchBeanDefinitionException: No qualifying bean of type 'api.Port'/,
          "bug-budget":/Could not resolve placeholder 'missing.limit'/,
          "fix-batching":/EntityExistsException: A different object with the same identifier value/,
          "fix-fetch":/LazyInitializationException: failed to lazily initialize a collection of role: model.Receipt.jobs/,
          "fix-associations":/PropertyValueException: not-null property references a null or transient value: model.Dispatch.receipt/,
          "orm-entities":/AnnotationException: Entity 'model.Receipt' has no identifier/,
          "bug-di":/required a single bean|NoUniqueBeanDefinitionException/,
          "bug-autoconfig":/required a single bean|NoUniqueBeanDefinitionException|already been defined/,
          "bug-profiles":/could not be found|NoSuchBeanDefinitionException/,
          "bug-configuration":/Could not resolve placeholder 'missing.limit'/,
        }[id];
        const diagnosed=status==="runtime"&&known?.test([result.stdout,result.stderr].join(" "));
        const ok=["defect","race"].includes(kind)?diagnosed||status==="wrong"||(engine==="sql"&&status==="sample"):status===(engine==="sql"?"passed":"accepted");
        const failure=ok?null:["memory","timeout","infrastructure","cancelled","output"].includes(status)?status:
          ["defect","race"].includes(kind)?"check-defect":"reference-failed";
        const row={engine,id,kind,build,fingerprint,status,outcome:ok?"pass":"review",failure,ms:Date.now()-start};
        if(diagnosed)row.diagnostic=known.source;
        if(engine==="browser"){row.connected=connected(id);row.image=env.CAREER_BROWSER_IMAGE;}
        appendFileSync(path,JSON.stringify(row)+"\n");
        console.log(id,kind,status,row.ms,ok?"":JSON.stringify(result).slice(0,220));
        if(!ok)process.exitCode=1;
      }
    }
  };
  await Promise.all(Array.from({length:engine==="java"?2:1},worker));
}
if(env.CHECK_ONLY && !env.ONLY && chosen.length===engines.length){
  assert.equal(Object.keys(selected).length,contracts.size*2+3);
  writeFileSync("docs/verification/49p/selected.json",JSON.stringify(selected,null,2)+"\n");
}
