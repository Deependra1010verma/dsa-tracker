const systems=process.argv.includes("--systems");
const orm=process.argv.includes("--orm");
const advanced=process.argv.includes("--advanced");
const spring=advanced||process.argv.includes("--spring");
const scenario=systems?{
  capstone:"os:scheduling",lesson:"os:scheduling",action:"Systems practice",label:"Your reasoning and result",
  draft:"A waits three ticks. B runs at two.",alternate:"Check B and C on a remaining-time tie.",
  setup:"Scenario assumptions",diagnosis:"Check runnable age by priority. Measure export progress under load and test aging.",
  title:"Calculate a preemptive schedule"
}:spring?{
  capstone:"spring:spring-interview",lesson:"spring:repositories",
  action:"Practice Spring →", label:"Your design, code and test",
  draft:"Optional<ReceiptView> findByTenantAndRef(String tenant, String ref);",
  alternate:"List<ReceiptView> report(String tenant, int min, Pageable page);",
  setup:"Service contract",diagnosis:"Project DTOs before serialization and measure the SELECT count.",
  title:"Project only receipt fields",project:"Receipt REST capstone"
}:orm?{
  "capstone": "hibernate:orm-interview",
  "lesson": "hibernate:queries",
  "action": "Practice Hibernate →",
  "label": "Your Java and reasoning",
  "draft": "var cb = s.getCriteriaBuilder();",
  "alternate": "var query = cb.createQuery(Summary.class);",
  "setup": "Model and fixture context",
  "diagnosis": "Bind parameters and project only the columns needed.",
  "title": "Project a tenant report",
  "project": "Receipt repository capstone"
}:{
  "capstone": "db:db-interview",
  "lesson": "db:windows",
  "action": "Write PostgreSQL →",
  "label": "Your SQL",
  "draft": "SELECT team,id FROM staff",
  "alternate": "SELECT id FROM staff ORDER BY id",
  "setup": "Schema and synthetic rows",
  "diagnosis": "Separate peers only for an exact row limit.",
  "title": "Top two salary bands",
  "project": "Receipt import capstone"
};
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const shots=systems?"docs/images/batch-49i1/":advanced?"docs/images/batch-49h4/":process.env.DSA_DB_SHOTS ?? `docs/images/batch-49h${spring?3:orm?2:1}/`;
const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49h1_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";


let browser;
const errors=[];



const buttons=(p,name)=>p.getByRole("button",{name,exact:true});
async function open(width,hash) {
  const p=await browser.newPage({viewport:{width,height:width===390?844:960},isMobile:width===390,hasTouch:width===390});
  p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.status()>=500)console.log(r.status(),new URL(r.url()).pathname);});
  await p.goto(base+hash);
  await p.getByLabel("Username").fill("journey-browser");
  await p.getByLabel("Password",{exact:true}).fill(password);
  await p.locator(".auth-form button").click();
  return p;
}
assert.ok(port);
const {TheoryProgress}=await import("../dist/api/theory/progress.js");
const {caseFile}=await import("../dist/api/theory/javaFeedback.js");
const {journey}=await import("../dist/api/learning/catalog.js");
const topic=scenario.capstone,ref=journey.topics.get(topic).edition;
const url="#learn/topic/"+topic+"/transfer";
const first=(prediction,mechanism)=>({prediction,mechanism,assisted:false,explanation:"Apply the contract to this group.",before:1});
function correct(stage) {
  for(let i=0;i<9;i++){
    const pair=[i%3,Math.floor(i/3)],at="2020-01-01T00:00:00Z";
    const a={first:first(...pair),at};
    const {review}=caseFile(ref,stage,{_id:ref,pilot:{initial:a,[stage]:a}},Date.now());
    if(review.outcome&&review.reason)return pair;
  }
  throw Error(stage);
}
async function submit(p,pair,help=false) {
  for(const [i,index] of [...pair,1].entries()) await p.locator(".pilot-lab fieldset fieldset").nth(i).getByRole("radio").nth(index).check();
  await p.locator(".pilot-lab textarea").fill("Apply the contract to this group.");
  if(help) await p.locator(".pilot-lab input[type=checkbox]").check();
  await buttons(p,"Save first response & compare").click();
  await p.locator(".pilot-lab blockquote").waitFor();
}
async function shot(p,name) {
  await p.locator(".pilot-lab").evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-80));
  await p.screenshot({path:shots+name+".png"});
}
try {
  browser=await chromium.launch({channel:"chrome"});
  const d=await open(1366,"#learn/topic/"+scenario.lesson+"/overview");
  const capture=async(page,name)=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.screenshot({path:shots+name+".png",animations:"disabled"});
  };
  if(systems){
    await d.getByText("Run a simulation →").click();
    await d.getByLabel("Simulation scenario").selectOption("3");
    await d.getByLabel("A burst").selectOption("7");
    await d.getByLabel("Your prediction").selectOption("2");
    const next=buttons(d,"Next step");
    await next.press("Enter");
    await next.click();
    await buttons(d,"Previous step").click();
    await next.click();
    await d.getByText(/Save A registers/).waitFor();
    await d.locator(".system-sim").evaluate(e=>e.scrollIntoView());
    await capture(d,"desktop-schedule");
    const {encodeSimulation}=await import("../dist/api/learning/simulation.js");
    async function confirmed(page,index){
      const expected=encodeSimulation("0712232",3,index,2);
      for(let n=0;n<50;n++){
        const saved=await (await page.request.get(base+"api/continuation")).json();
        if(saved.position?.chapter===expected)return;
        await page.waitForTimeout(100);
      }
      assert.fail("Simulation chapter did not sync");
    }
    await confirmed(d,2);
    const restored=await open(390,"#learn");
    await restored.locator('a.course-primary[href$="/simulate"]').click();
    await restored.getByText(/Save A registers/).waitFor();
    assert.equal(await restored.getByLabel("A burst").inputValue(),"7");
    await restored.locator(".system-sim").evaluate(e=>e.scrollIntoView());
    await capture(restored,"phone-schedule");
    for(let i=0;i<3;i++)await buttons(restored,"Next step").click();
    await restored.getByText(/You predicted B. The model gives B/).waitFor();
    await confirmed(restored,5);
    await restored.close();
    await d.reload();
    await d.locator(".system-sim").waitFor();
  }else await d.locator(".java-study-overview summary").filter({hasText:scenario.title}).click();
  if(systems)await d.getByRole("link",{name:"Work through a case →"}).click();
  else await d.getByText(scenario.action).first().click();
  const textarea=d.getByLabel(scenario.label);
  await textarea.fill(scenario.draft);
  await d.reload();
  assert.equal(await textarea.inputValue(),scenario.draft);
  assert.equal(await d.getByText(spring||systems?/Reference approach/:orm?/Reference Java/:/Reference SQL/).count(),0);
  await d.getByText(scenario.setup).click();
  await capture(d,"desktop-query");
  const phone=await open(390,"#learn");
  await phone.locator(".course-library").waitFor();
  await phone.locator('a.course-primary[href*="' + (systems?"systems-os-scheduling-write":spring?"spring-boot35-repositories-write":orm?"orm-orm66-queries-write":"sql-pg17-windows-1-write") + '"]').click();
  await phone.getByLabel(scenario.label).fill(scenario.alternate);
  await buttons(d,"Save for comparison").click();
  await d.getByText(spring||systems?/Reference approach/:orm?/Reference Java/:/Reference SQL/).waitFor();
  await buttons(phone,"Save for comparison").click();
  await buttons(phone,"Refresh saved work").click();
  await phone.getByText("Saved answers").click();
  await phone.getByText(scenario.draft,{exact:true}).waitFor();
  assert.equal(await phone.getByLabel(scenario.label).inputValue(),scenario.alternate);
  await buttons(phone,"Save for comparison").click();
  await phone.getByText(/2 attempts/).waitFor();
  const written=(await (await d.request.get(base+"api/learning/journey/"+(systems?"os":spring?"spring":orm?"hibernate":"db"))).json()).summaries[scenario.lesson];
  assert.ok(written.practiced && !written.complete && !written.independentlyAssessed && !written.masteryEvidence);
  await phone.getByText(spring||systems?/Reference approach/:orm?/Reference Java/:/Reference SQL/).click();
  await phone.getByText(spring||systems?/Reference approach/:orm?/Reference Java/:/Reference SQL/).evaluate(el=>scrollTo(0,scrollY+el.getBoundingClientRect().top-120));
  await capture(phone,"mobile-reference");
  await phone.getByText("Diagnose a changed requirement →").click();
  const diagnosis=phone.getByLabel("Diagnosis, repair, trade-off and verification");
  if(systems){
    assert.ok(await buttons(phone,"Save for comparison").isDisabled());
    const report=["Export remains ready under steady urgent traffic.","Compare class waits with disk time.","Priority starvation.","Age queued work at the cost of urgent latency.","Verify bounded export wait and urgent p99 under the same load."];
    await diagnosis.fill((await diagnosis.inputValue()).replace(/^(## .+)$/gm,h=>h+"\n"+report.shift()));
  }else await diagnosis.fill(scenario.diagnosis);
  await buttons(phone,"Save for comparison").click();
  await phone.getByText("Compare the diagnosis").waitFor();
  await d.goto(base+"#practice?view=history&topic="+encodeURIComponent(scenario.lesson));
  await d.locator(".hub-title strong").filter({hasText:new RegExp("^"+scenario.title)}).click();
  await d.getByText(scenario.alternate,{exact:true}).waitFor();
  await d.getByLabel("Bookmark "+scenario.title,{exact:true}).click();
  await d.locator('.hub-current .hub-star[aria-pressed="true"]').waitFor();
  await phone.goto(base+"#practice?view=stars");
  await phone.locator(".hub-title").filter({hasText:scenario.title}).waitFor();
  if(systems){
    await phone.goto(base+"#learn/topic/net:net-interview/simulate");
    await phone.getByLabel("Simulation scenario").selectOption("9");
    for(let i=0;i<7;i++) await buttons(phone,"Next step").click();
    await phone.getByText(/Two leases held/).waitFor();
    await phone.locator(".system-sim h2").evaluate(e=>e.scrollIntoView({block:"center"}));
    await capture(phone,"phone-receipt");
    await phone.getByRole("link",{name:"Inspect Spring and SQL"}).click();
    await phone.getByLabel("Request scenario").waitFor();
    for(const [id,scenario,steps,expected] of [
      ["os:faults",1,6,"4 faults"],["os:deadlock",0,4,"Circular wait"],
      ["os:paging",2,3,"49275"],["os:sync",0,4,"Final count 1"],
      ["net:dns",3,1,"20 s left"],["net:tcp-loss",1,8,"gap repair"]
    ]){
      await phone.goto(base+"#learn/topic/"+id+"/simulate/reference");
      await phone.getByLabel("Simulation scenario").selectOption(String(scenario));
      for(let i=0;i<steps;i++)await buttons(phone,"Next step").click();
      await phone.locator(".system-sim [aria-live]").getByText(new RegExp(expected)).first().waitFor();
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(id==="net:tcp-loss"){
        await phone.locator(".system-sim").evaluate(e=>e.scrollIntoView());
        await capture(phone,"phone-tcp");
      }
      await buttons(phone,"Reset").click();
      assert.ok(await buttons(phone,"Previous step").isDisabled());
    }
  }else{
  await phone.goto(base+"#learn/topic/"+topic+"/overview");
  await phone.locator(".java-study-overview summary").filter({hasText:scenario.project}).click();
  await phone.getByText(scenario.action).first().click();
  await phone.getByText(/Receipt project/).click();
  await capture(phone,"mobile-capstone");
  }
  await d.goto(base+url);
  await d.locator(".pilot-lab textarea").waitFor();
  const get=async(stage)=>d.request.get(base+"api/theory/"+ref+"/transfer/"+stage);
  assert.equal((await get("repair")).status(),404);
  const [a,b]=correct("initial");
  await submit(d,[(a+1)%3,b],true);
  await d.getByText("Try a fresh case independently →").click();
  await d.locator(".pilot-lab textarea").fill("Interrupted response");
  for(let i=0;i<50;i++) {
    const keep=d.getByRole("button",{name:/Keep this place/});
    if(await keep.isVisible()) await keep.click();
    if((await (await d.request.get(base+"api/continuation")).json()).position?.hash===url+"/repair") break;
    await d.waitForTimeout(100);
  }
  assert.equal((await (await d.request.get(base+"api/continuation")).json()).position?.hash,url+"/repair");
  await d.reload();
  assert.equal(await d.locator(".pilot-lab textarea").inputValue(),"Interrupted response");
  assert.equal((await (await get("repair")).json()).review,undefined);
  await shot(d,"desktop-repair");
  const p=await open(390,"#learn");
  await p.locator(".course-library").waitFor();
  await p.locator('a.course-primary[href="'+url+'/repair"]').click();
  await submit(p,correct("repair"));
  await shot(p,"phone-feedback");
  assert.equal((await get("delayed")).status(),404);
  await d.goto(base+"#practice?view=history&topic="+encodeURIComponent(topic));
  await d.locator(".hub-title").filter({hasText:"Fresh independent case"}).click();
  await d.getByText("Apply the contract to this group.").waitFor();
  assert.match(TheoryProgress.db.name,/^batch49h1_[a-f0-9]+$/);
  const row=await TheoryProgress.findById(ref);
  const earlier=new Date(Date.now()-8*86400000).toISOString();
  row.pilot.initial.at=earlier; row.pilot.repair.at=earlier;
  row.markModified("pilot");await row.save();
  await d.goto(base+"#practice?view=due&topic="+encodeURIComponent(topic));
  await d.locator(".hub-title").filter({hasText:"Delayed check"}).click();
  await buttons(d,"Open question").click();
  await submit(d,correct("delayed"));
  const progress=await (await d.request.get(base+"api/learning/journey/"+(systems?"os":spring?"spring":orm?"hibernate":"db"))).json();
  assert.equal(progress.summaries[topic].masteryEvidence,true);
  const backup=await (await d.request.get(base+"api/backup")).json();
  assert.ok(backup.features.includes("sql-practice-v1"));
  assert.ok(backup.features.includes("java-repair-v1"));
  assert.equal((await d.request.post(base+"api/backup/preview",{data:{backup}})).status(),200);
  if(advanced) {
    const path="#learn/topic/spring:events/incident";
    await d.goto(base+path);
    const incident=d.locator(".receipt-trace");
    await incident.getByText("Next event").click();
    await incident.getByText("Next event").click();
    await capture(d,"desktop-replay");
    for(let i=0;i<60;i++){
      const keep=d.getByRole("button",{name:/Keep this place/});
      if(await keep.isVisible()) await keep.click();
      const cursor=(await (await d.request.get(base+"api/continuation")).json()).position;
      if(cursor?.hash===path && cursor.chapter===2)break;
      await d.waitForTimeout(100);
    }
    const mobile=await open(390,"#learn");
    await mobile.locator('a.course-primary[href="'+path+'"]').click();
    await mobile.getByText(/Replay the effect/).waitFor();
    await mobile.reload();
    await mobile.getByText(/Replay the effect/).waitFor();
    await capture(mobile,"phone-replay");
    await mobile.getByText("Next event").click();
    await mobile.getByText("Practice this incident →").click();
    await mobile.getByLabel(scenario.label).fill("Deduplicate by tenant and receipt before committing the offset.");
    await buttons(mobile,"Save for comparison").click();
    await mobile.getByText(/Reference approach/).click();
    await mobile.getByText(/PostgreSQL retained one notification/).waitFor();
    await mobile.getByText(/Measured in the author fixture/).evaluate(e=>e.scrollIntoView({block:"center"}));
    await capture(mobile,"phone-measurement");
    await d.goto(base+"#practice?topic=spring%3Aevents");
    await d.getByLabel("Search questions").fill("Recover a duplicated notification");
    await d.locator(".hub-title strong").filter({hasText:/^Recover a duplicated/}).click();
    await d.getByText(/Deduplicate by tenant and receipt before/).waitFor();
    for(const slug of ["cache","security-filters","async","metrics","resilience","deployment","actuator"]){
      await d.goto(base+"#learn/topic/spring:"+slug+"/incident");
      await incident.getByText(/1 \/ 4/).waitFor();
      for(let i=0;i<3;i++)await incident.getByText("Next event").click();
      await incident.getByText("Practice this incident →").click();
      await d.getByLabel(scenario.label).waitFor();
      assert.ok(d.url().includes("spring-boot35-ops-"));
      if(slug==="cache")await capture(d,"desktop-cache");
    }
    const snapshot=await (await d.request.get(base+"api/backup")).json();
    assert.equal((await d.request.post(base+"api/backup/preview",{data:{backup:snapshot}})).status(),200);
    console.log("Eight incident routes, cross-device event recovery, Hub history and advanced backup passed");
  } else if(spring) {
    const path="#learn/topic/spring:mvc/request";
    await d.goto(base+path);
    const trace=d.locator(".receipt-trace");
    const forward=trace.getByText("Next step");
    for(let i=0;i<9;i++)await forward.click();
    await trace.getByText(/select rr1_0.ref/).waitFor();
    await capture(d,"desktop-request");
    await trace.getByText("Back",{exact:true}).click();
    await trace.getByText("Spring Data repository",{exact:true}).waitFor();
    await trace.getByText("Reset").click();
    await trace.getByLabel("Request scenario").selectOption("7");
    await trace.getByText("Compare with creation").click();
    await trace.getByText("Go to the difference").click();
    await forward.click();
    for(let i=0;i<60;i++){
      const keep=d.getByRole("button",{name:/Keep this place/});
      if(await keep.isVisible()) await keep.click();
      const cursor=(await (await d.request.get(base+"api/continuation")).json()).position;
      if(cursor?.hash===path && cursor.chapter===95)break;
      await d.waitForTimeout(100);
    }
    await d.reload();
    await trace.getByText("Transaction rollback",{exact:true}).waitFor();
    const mobile=await open(390,"#learn");
    await mobile.locator('a.course-primary[href="'+path+'"]').click();
    await mobile.locator(".receipt-trace").getByText("Transaction rollback",{exact:true}).waitFor();
    await capture(mobile,"mobile-rollback");
    for(let i=0;i<8;i++){
      await trace.getByLabel("Request scenario").selectOption(String(i));
      while(await forward.isEnabled()) await forward.click();
      await trace.locator("pre").filter({hasText:[/201 Created/,/400/,/400/,/ReceiptService/,/200 OK/,/409/,/503/,/503/][i]}).waitFor();
    }
  }
  if(orm) {
    await phone.goto(base+"#learn/topic/hibernate:pool/overview");
    await phone.getByText("Compare two cases",{exact:true}).click();
    await buttons(phone,"Check my reasoning").click();
    await phone.getByText(/waiting worker can acquire/).waitFor();
    await buttons(phone,"Keep both past the acquisition deadline").click();
    await buttons(phone,"Check my reasoning").click();
    await phone.getByText(/third checkout fails/).waitFor();
    await phone.locator(".comparison").evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-80));
    await capture(phone,"mobile-pool");
    await phone.goto(base+"#learn/topic/hibernate:pool/transfer");
    await phone.locator(".pilot-lab textarea").waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log("Assisted miss, local recovery, mobile continuation, independent repair, history, delay and v5 passed");
} catch(e) {
  for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator("main").innerText()).slice(-450));
  throw e;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await (await import("mongoose")).default.disconnect();
}
