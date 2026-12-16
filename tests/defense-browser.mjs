// Run with --import ./tests/fixtures/test-environment.mjs --import tsx after building.
import assert from "node:assert/strict";
import { newProfile, newSpec } from "../src/api/career/studio.ts";
import { cases } from "../src/api/career/defenses.ts";
import {rm} from "node:fs/promises";
import {base,browser,dir,errors,launch,enter,click,visible,audit,read,scan,start,stop,width} from "./fixtures/interview-browser.mjs";
try {
  await start();
  let p = await launch();
  assert.equal((await p.request.get(base + "/api/career")).status(), 401);
  await enter(p);
  const project = crypto.randomUUID();
  async function seed(action, data) {
    const expected = (await read(p, "career")).revision;
    const result = await p.request.post(base + "/api/career", {
      headers: { origin: base },
      data: { id: crypto.randomUUID(), expected, action, data },
    });
    assert.equal(result.status(), 200, await result.text());
  }
  await seed("availability", {
    zone:"UTC", minutes:30, light:10, blackouts:[],
    rules:Array.from({length:7}, (_,day)=>({day, kind:"Study", start:"08:00", end:"09:00"})),
  });
  await seed("studio", {op:"create", project, value:{...newProfile(), name:"Synthetic ledger"},
    seeds:[{id:crypto.randomUUID(),spec:{...newSpec(),name:"Review",objective:"Test",criterion:"Compare"}}]});
  await p.reload();
  await scan(p);
  const label = (name) => p.getByLabel(name, { exact: true });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const java = cases["java:atomicity"],
    branch = java.branches[0];
  await label("Private project for this decision").waitFor();
  await audit(p, "setup");
  await label("Private project for this decision").selectOption(project);
  await button("Start decision round").focus();
  await p.keyboard.press("Enter");
  await visible(p, java.stem);
  assert.equal(
    JSON.stringify(await read(p, "career")).includes(branch[2]),
    false,
  );
  await p.getByRole("radio").first().focus();
  await p.keyboard.press("Space");
  await label("My reasoning").fill(
    "PRIVATE-TRACE. The atomic operation assigns 8 then 9.",
  );
  await label("Confidence").selectOption("Certain");
  await click(p, "Save workspace draft");
  await visible(p, "Draft saved to workspace");
  await p.reload();
  await visible(p, "Draft saved to workspace");
  assert.match(await label("My reasoning").inputValue(), /PRIVATE-TRACE/);
  await click(p, "Lock first response");
  await visible(p, branch[2]);
  const active = (await read(p, "career")).rounds[0];
  assert.equal(active.project, project);
  await p.getByText(/Which project component would change/).waitFor();
  assert.ok(!active.decision.alternatives && !active.decision.comparison);
  assert.equal(active.answers["java:atomicity"].assisted, false);
  await label("My response to the change").fill(
    "A writes last. Use one lock for both values.",
  );
  await p.reload();
  await visible(p, "Device draft only");
  assert.match(
    await label("My response to the change").inputValue(),
    /one lock/,
  );
  await audit(p, "follow");
  const requests = [];
  await p.route("**/api/career", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    requests.push(route.request().postData());
    if (requests.length === 1) {
      const done = await route.fetch();
      assert.equal(done.status(), 200);
      return route.abort();
    }
    return route.continue();
  });
  await click(p, "Lock follow-up");
  await click(p, "Retry original request");
  await button("Finish and reveal debrief").waitFor();
  assert.equal(requests.length, 2);
  assert.equal(requests[0], requests[1]);
  await p.unroute("**/api/career");
  await click(p, "Finish and reveal debrief");
  await visible(p, "Defensible decision");
  assert.ok((await p.locator(".decision").innerText()).includes(branch[4]));
  await audit(p, "debrief");
  console.log(
    "Unaided response, draft reload, lost reply and identical retry passed",
  );
  await p.getByText("Continue with another area").click();
  assert.equal(await label("Private project for this decision").inputValue(), project);
  await label("Decision case").selectOption("db:conditional-update");
  await label("Decision minutes").selectOption("15");
  await label("Guided decision practice").check();
  await click(p, "Start decision round");
  await click(p, "Request hint");
  await visible(p, "Hint · " + cases["db:conditional-update"].hint);
  await p.getByRole("radio").nth(2).check();
  await label("My reasoning").fill("I read one available seat.");
  await click(p, "Save workspace draft");
  await visible(p, "Draft saved to workspace");
  const peer = await browser.browser().newContext();
  const other = await peer.newPage();
  other.setDefaultTimeout(10000);
  await enter(other);
  await visible(other, "Draft saved to workspace");
  await other.getByLabel("My reasoning").fill("Peer copy");
  await click(other, "Save workspace draft");
  await visible(other, "Draft saved to workspace");
  await label("My reasoning").fill("Device copy");
  await click(p, "Save workspace draft");
  await click(p, "Discard request and compare saved state");
  await p
    .locator(".decision [role=alert]")
    .getByText(/Peer copy/)
    .waitFor();
  await click(p, "Keep device version");
  await peer.close();
  await label("Confidence").selectOption("Uncertain");
  await click(p, "Lock first response");
  await visible(p, cases["db:conditional-update"].branches[2][2]);
  await click(p, "Reveal reference and mark exposure");
  await visible(p, "One way to handle the change");
  await label("My response to the change").fill(
    "Both transactions can store zero.",
  );
  await click(p, "Save workspace draft");
  await visible(p, "Draft saved to workspace");
  await browser.close();
  await stop();
  await start();
  p = await launch();
  await enter(p);
  await visible(p, "Draft saved to workspace");
  assert.match(
    await label("My response to the change").inputValue(),
    /store zero/,
  );
  await click(p, "Lock follow-up");
  await click(p, "Finish and reveal debrief");
  await visible(p, "Decision misses a constraint");
  await audit(p, "guided");
  const saved = (await read(p, "career")).rounds.at(-1);
  assert.equal(saved.answers["db:conditional-update"].text, "Device copy");
  assert.ok(
    saved.defense.follow.exposed &&
      saved.defense.follow.assisted &&
      saved.decision.debrief.pending,
  );
  await scan(p);
  await p.getByRole("link", { name: "Plan five minutes for this gap" }).click();
  assert.equal(await label("Interview gap").inputValue(), "defense/"+saved.id);
  await click(p, "Generate week");
  await click(p, "Confirm proposed blocks");
  await p.getByText("Return to interview debrief").waitFor();
  const blocks = (await read(p, "career")).blocks;
  assert.deepEqual(blocks.map(b=>[b.minutes,b.keys]), [[5,["defense/"+saved.id]]]);
  await audit(p,"gap");
  await p.getByText("Return to interview debrief").click();
  await visible(p, "Decision misses a constraint");
  await p.getByRole("link", { name: "Concept evidence" }).click();
  await click(p, "Rehearse the changed constraint");
  await visible(p, "Decision debrief");
  await p.getByRole("link", { name: "Revision checks" }).click();
  await p.locator('.kmap a[href="#knowledge/db:conditional-update"]').click();
  await click(p, "Rehearse the changed constraint");
  await p
    .locator(".decision")
    .getByRole("link", { name: "Study Tutor" })
    .click();
  await visible(p, "Rehearse again · SQL & transactions");
  await click(p, "Open activity only");
  await visible(p, "Decision debrief");
  const reviewContext = await browser.browser().newContext();
  const reviewer = await reviewContext.newPage();
  reviewer.setDefaultTimeout(12000);
  await enter(reviewer);
  await reviewer.getByLabel("My revised explanation").fill("Compare this peer draft.");
  await label("My revised explanation").fill(
    "Use a guarded update and check affected rows.",
  );
  await browser.setOffline(true);
  await click(p, "Save reflection");
  await button("Retry original request").waitFor();
  await browser.setOffline(false);
  await click(p, "Retry original request");
  await visible(
    p,
    "Reflection · Use a guarded update and check affected rows.",
  );
  assert.equal(
    (await read(p, "career")).rounds.at(-1).decision.debrief.pending,
    false,
  );
  await click(reviewer, "Save reflection");
  await click(reviewer, "Discard request and compare saved state");
  await visible(reviewer, "Reflection · Use a guarded update and check affected rows.");
  await reviewer.getByText(/Compare this peer draft/).first().waitFor();
  await reviewContext.close();
  await click(p, "Round setup");
  await visible(p, "Start decision round");
  await click(p, "Start decision round");
  await visible(p, java.stem);
  assert.ok(
    (await read(p, "career")).rounds.at(-1).prior.includes("java:atomicity"),
  );
  await p.getByRole("link",{name:"Assessment sessions",exact:true}).click();
  const section = p.locator(".mock-desk select").filter({has:p.locator("option", {hasText:"Choose an exercise"})});
  for (const key of ["frontend:races","behavior:conflict"]) {
    await section.selectOption("decision/"+key);
    await label("Decision project").selectOption(project);
    await click(p,"Add section");
  }
  await click(p,"Start session");
  for (const key of ["frontend:races","behavior:conflict"]) {
    await click(p,"Launch next section");
    await p.getByRole("link",{name:"Open section",exact:true}).click();
    await visible(p,cases[key].stem);
    await p.getByRole("radio").first().check();
    await label("My reasoning").fill("Trace the disputed boundary.");
    await click(p,"Lock first response");
    await visible(p,cases[key].branches[0][2]);
    await label("My response to the change").fill("Show the contrary evidence.");
    await click(p,"Lock follow-up");
    await click(p,"Finish and reveal debrief");
    await visible(p,"Decision debrief");
    await p.getByRole("link",{name:"Session budget"}).click();
  }
  await p.getByRole("link",{name:"Review source",exact:true}).nth(1).waitFor();
  const summary = (await read(p,"career")).mocks.at(-1);
  assert.ok(summary.sections.every(x=>x.project===project && x.completed && x.round));
  await audit(p,"mixed");
  assert.deepEqual(errors, []);
  console.log(width, "passed", browser.browser().version());
} catch (e) {
  const current = browser?.pages()?.[0];
  if (current)
    console.log(
      (
        await current
          .locator(".career-hub")
          .innerText({ timeout: 800 })
          .catch(() => "Outside lab")
      ).slice(-1300),
    );
  throw e;
} finally {
  await browser?.close();
  await stop();
  await rm(dir, { recursive: true, force: true });
}
