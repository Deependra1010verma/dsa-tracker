import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { cases, programs } from "../../dist/api/learning/keyFeedback.js";
import { labPath } from "../../dist/api/learning/keyLab.js";

async function confirmed(page,base,hash) {
  let cursor;
  for (let i=0;i<50;i++) {
    cursor=(await (await page.request.get(base+"api/continuation")).json()).position;
    if (cursor?.hash===hash) break;
    await delay(100);
  }
  assert.equal(cursor?.hash,hash);
}

function controls({page,base,phone,reflow,click}) {
  const lab=page.locator(".key-lab");
  const activity=lab.locator(".key-select select");
  const button=name=>lab.getByRole("button",{name,exact:true});
  const read=async id=>(await page.request.get(base+"api/learning/java-equality@1/lab/"+id)).json();
  async function shot(name,selector=".key-lab") {
    await page.locator(selector).waitFor();
    await page.waitForLoadState("networkidle");
    await reflow(name);
    if (!phone && name==="revision") {
      const due=page.locator(".course-outline .here small");
      assert.ok(await due.evaluate(el=>el.clientHeight<parseFloat(getComputedStyle(el).lineHeight)*1.5));
    }
    await page.locator(selector).evaluate(el=>scrollTo(0,scrollY+el.getBoundingClientRect().top-(innerWidth<600?68:112)));
    await page.screenshot({path:"docs/images/batch-49e/"+(phone?"mobile":"desktop")+"-"+name+".png",animations:"disabled"});
    if(process.env.DSA_AXE_PATH) {
      await page.addScriptTag({path:process.env.DSA_AXE_PATH});
      assert.deepEqual(await page.evaluate(async()=> (await window.axe.run(".key-lab")).violations.map(v=>[v.id,v.nodes[0].failureSummary])),[],name);
    }
  }
  async function check(id,verdict,retry=false) {
    await page.waitForURL("**/lab/"+id);
    await lab.locator('select option[value="'+id+'"]:checked').waitFor({state:"attached"});
    if (retry) await click(button("Try again for practice"));
    const [choice,reason]=cases[id].key;
    await lab.locator("input[name=choice]").nth(choice).check();
    await lab.locator("input[name=reason]").nth(reason).check();
    await lab.getByLabel("Defend your reasoning").fill("Separate logical identity from the operation on the value.");
    await click(button(retry?"Save practice retry":"Check response"));
    await lab.locator(".key-feedback h3").filter({hasText:verdict}).waitFor();
  }
  return {lab,activity,button,read,shot,check};
}

export async function practiceLab(ctx) {
  const {page,click,base,browser,phone,password}=ctx;
  const {lab,activity,button,read,shot,check}=controls(ctx);
  await click(page.locator('.course-suggestion a[href$="/lab/snapshot"]'));
  await button("Hint 1 of 2").waitFor();
  const guest=await browser.newContext();
  assert.equal((await guest.request.get(base+"api/learning/java-equality@1/lab/snapshot")).status(),401);
  await guest.close();
  const unseen=await read("snapshot");
  assert.deepEqual(unseen.hints,[]);
  assert.ok(!unseen.feedback && !unseen.correction && !unseen.key);
  assert.ok((await read("claim")).locked);
  await click(button("Hint 1 of 2"));
  await button("Hint 2 of 2").waitFor();
  await page.reload();
  await check("snapshot","With help");
  await shot("repair");
  await click(lab.getByText("Review the prerequisite"));
  await click(page.locator(".course-return a").first());
  await click(lab.locator('.key-feedback a[href$="/lab/rename"]'));
  await lab.getByRole("heading",{name:"Re-key a renamed user"}).waitFor();
  const defense=lab.getByLabel("Defend your reasoning");
  await defense.fill("Check the destination before the move.");
  await lab.getByText("Draft on this device.").waitFor();
  await page.reload();
  assert.equal(await defense.inputValue(),"Check the destination before the move.");
  const hash=labPath+"rename";
  await confirmed(page,base,hash);
  const other=await browser.newPage({viewport:phone?{width:1366,height:900}:{width:390,height:844},isMobile:!phone});
  other.setDefaultTimeout(8000);
  await other.goto(base+"#learn");
  await other.getByLabel("Username").fill("journey-browser");
  await other.getByLabel("Password",{exact:true}).fill(password);
  await other.locator(".auth-form button").click();
  await other.locator('.course-primary[href="'+hash+'"]').click();
  assert.equal(await other.getByLabel("Defend your reasoning").inputValue(),"");
  await other.getByLabel("Defend your reasoning").fill("Another device");
  await check("rename","Independent match");
  await other.locator(".key-lab input[name=choice]").first().check();
  await other.locator(".key-lab input[name=reason]").first().check();
  await other.getByRole("button",{name:"Check response"}).click();
  await other.locator(".key-lab [role=alert]").filter({hasText:"draft"}).waitFor();
  assert.equal(await other.getByLabel("Defend your reasoning").inputValue(),"Another device");
  await other.getByText("Check saved work").click();
  await other.locator(".key-feedback h3").filter({hasText:"Independent match"}).waitFor();
  await other.close();
  await check("rename","Repeat",true);
  assert.deepEqual((await read("rename")).history.map(e=>e.verdict),["independent","repeat"]);
  for(const id of ["build","solo"]) {
    await activity.selectOption(id);
    await lab.getByRole("heading",{name:id==="build"?"Repair the retry store":"Build a regional importer"}).waitFor();
    const code=lab.getByLabel("Your Java implementation");
    await code.waitFor();
    assert.equal((await read(id)).solution,undefined);
    if (id==="build") await shot("build");
    await code.fill(programs[id].solution);
    await page.reload();
    assert.equal(await code.inputValue(),programs[id].solution);
    await lab.getByLabel("Local test result").selectOption("not-run");
    await lab.getByLabel(/run output/).fill("Synthetic local report, no execution in this browser.");
    await click(button("Save local report"));
    await lab.getByText("Not run · unverified").waitFor();
    assert.equal((await read(id)).history.at(-1).verdict,"reported");
  }
  await click(lab.locator('.key-feedback a[href$="/lab/range"]'));
  await button("Check response").waitFor();
  await shot("transfer");
  await check("range","Independent match");
  console.log("Changed practice, draft, cross-device resume, stale response, build and design passed");
}

export async function repairLab(ctx) {
  const {page,click,database}=ctx;
  const {lab,button,read,shot,check}=controls(ctx);
  await click(page.locator('.course-suggestion a[href$="/lab/claim"]'));
  await button("Hint 1 of 2").waitFor();
  assert.equal(await button("Reveal solution").count(),0);
  await click(button("Hint 1 of 2"));
  await button("Hint 2 of 2").waitFor();
  await check("claim","With help");
  await click(lab.locator('.key-feedback a[href$="/lab/adjust"]'));
  const unseen=await read("adjust");
  assert.ok(!unseen.feedback && !unseen.correction && !unseen.key);
  await button("Check response").waitFor();
  await shot("assessment");
  await check("adjust","Independent match");
  await page.getByText(/Independently assessed · Required work complete/).waitFor();
  assert.ok((await read("recall")).locked);
  await confirmed(page,ctx.base,labPath+"adjust");
  const exported=await page.request.get(ctx.base+"api/backup");
  assert.equal(exported.status(),200);
  const backup=await exported.json();
  assert.ok(backup.features.includes("request-keys-v1"));
  const preview=await page.request.post(ctx.base+"api/backup/preview",{data:{backup}});
  assert.equal(preview.status(),200);
  const {report}=await preview.json();
  assert.deepEqual(report.conflicts,[]);
  assert.equal(report.added,0);
  assert.equal(backup.records.positions[0].position.hash,labPath+"adjust");
  // Advance only this fixture's records. No session clock changes.
  const {LearningModel}=await import("../../dist/api/learning/model.js");
  const {TheoryProgress}=await import("../../dist/api/theory/progress.js");
  assert.equal(LearningModel.db.name,database);
  assert.equal(TheoryProgress.db.name,database);
  const ago=new Date(Date.now()-8*86400000).toISOString();
  await TheoryProgress.updateOne({_id:"flow.keys@1"},{$set:{"pilot.initial.at":ago}});
  await LearningModel.updateOne({_id:"java-equality@1"},{$set:{"keyWork.$[].at":ago}});
  await page.reload();
  await click(page.getByRole("link",{name:"Revision due"}));
  await button("Check response").waitFor();
  await shot("revision");
  await check("recall","Independent match");
  await page.getByText(/Retained · Required work complete/).waitFor();
  console.log("Miss, help, fresh independent match and delayed changed case passed");
}
