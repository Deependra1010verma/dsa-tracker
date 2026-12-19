import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkDesignPaths({ first, second, base, button }) {
  const select = (page) => page.getByLabel("Concept", { exact: true });
  async function inspect(page, name) {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const axe = process.env.DSA_AXE_PATH;
    if (axe) {
      await page.addScriptTag({path:axe});
      const violations = await page.evaluate(async () =>
        (await window.axe.run(".design-path")).violations.map((item) => [item.id, item.nodes.map((node) => node.target)]));
      assert.deepEqual(violations,[],name);
    }
    const screenshots = process.env.THEORY_DESIGN_SCREENSHOTS;
    if (screenshots) {
      await mkdir(screenshots,{recursive:true});
      await page.evaluate(() => scrollTo(0,0));
      await page.screenshot({path:screenshots + "/" + name + ".png",animations:"disabled",fullPage:true});
    }
  }
  async function go(page, area, id) {
    await page.goto(base + "/#theory/" + area + "/" + area + ":" + id);
    await select(page).waitFor();
    return page;
  }
  async function explore(page) {
    await button(page,"Explore & Experiment").click();
    await page.locator(".design-experiment").waitFor();
  }
  async function predict(page, name, action) {
    await page.getByRole("radio",{name,exact:true}).check();
    await button(page,action).click();
    await page.getByRole("heading",{name:"Prediction matched · " + name,exact:true}).waitFor();
  }
  for (const [page, title, count] of [
    [first,"Low-Level Design",20],
    [second,"High-Level Design",25],
  ]) {
    await page.goto(base + "/#theory");
    await button(page,"Open " + title).click();
    await select(page).locator("option").first().waitFor({state:"attached"});
    const ids = await select(page).locator("option").evaluateAll((rows) => rows.map((row) => row.value));
    assert.equal(ids.length,count);
    for (const id of ids) {
      await select(page).selectOption(id);
      assert.ok(page.url().endsWith("/"+id));
      await page.reload();
      try {await select(page).waitFor();}
      catch(error){throw new Error("Reloading "+id+" at "+page.url()+"; visible page: "+(await page.locator("body").innerText()).slice(0,600),{cause:error});}
      assert.equal(await select(page).inputValue(),id);
      await button(page,"Quick Revision").click();
      await page.getByRole("heading",{name:"At a glance",exact:true}).waitFor();
      assert.equal(await page.locator(".design-path .story-diagram").count(),1);
      await button(page,"Interview Mode").click();
      await page.getByRole("link",{name:"Open protected interview"}).waitFor();
    }
  }

  await go(first,"lld","strategy");
  await first.getByLabel("Playback speed",{exact:true}).selectOption("1.5");
  await first.getByRole("slider",{name:"Playback position"}).fill("13");
  await first.getByLabel("Language",{exact:true}).selectOption("hinglish");
  assert.equal(await first.locator(".film-caption").getAttribute("lang"),"hi-Latn");
  await first.locator(".design-path .story-diagram").waitFor();
  await inspect(first,"payment-watch-desktop");
  await explore(first);
  await predict(first,"Unsupported method","Run fake payment");
  await first.getByLabel("Register a fake voucher adapter").check();
  await predict(first,"Approved","Run fake payment");
  await first.getByLabel("Inject an approving fake").uncheck();
  await predict(first,"Declined","Run fake payment");
  await first.getByLabel("Dispatch design").selectOption("switch");
  await predict(first,"Unsupported method","Run fake payment");

  await go(second,"lld","reservation");
  await explore(second);
  await predict(second,"Allocated A","Show state transition");
  await second.getByLabel("Allocation policy").selectOption("first");
  await predict(second,"No compatible bay","Show state transition");
  await second.getByLabel("Parking event").selectOption("duplicate-exit");
  await predict(second,"Ticket already closed","Show state transition");
  await second.getByText("CAR-2",{exact:true}).first().waitFor();
  await second.getByText("Inspect class and sequence diagrams",{exact:true}).click();
  await inspect(second,"parking-mobile");

  await go(first,"hld","scaling");
  await explore(first);
  await predict(first,"App and database","Calculate request flow");
  await first.getByText("Completed (req/s)",{exact:true}).waitFor();
  assert.equal(await first.locator("meter").count(),3);
  await first.getByLabel("Failed component").selectOption("app");
  await predict(first,"Application fleet","Calculate request flow");
  assert.equal(await first.locator("meter").count(),2);
  await inspect(first,"traffic-desktop");

  await go(second,"hld","invalidation");
  await explore(second);
  await predict(second,"1","Reveal origin reads");
  await button(second,"Apply cache operation").click();
  await second.getByLabel("Cache operation").selectOption("write");
  await button(second,"Apply cache operation").click();
  await second.getByLabel("Cache operation").selectOption("read");
  await predict(second,"0","Reveal origin reads");
  await second.getByText("Cache hit · 10",{exact:true}).waitFor();
  await second.getByLabel("Cache operation").selectOption("advance");
  await button(second,"Apply cache operation").click();
  await second.getByLabel("Cache operation").selectOption("burst");
  await predict(second,"4","Reveal origin reads");
  await second.getByLabel("Coalesce simultaneous misses").check();
  await predict(second,"1","Reveal origin reads");
  await inspect(second,"cache-mobile");

  await go(first,"hld","queues");
  await explore(first);
  await predict(first,"1","Reveal delivery trace");
  await first.getByLabel("Commit consumer receipt with effect").uncheck();
  await predict(first,"2","Reveal delivery trace");
  await first.getByLabel("Delivery scenario").selectOption("recover");
  await predict(first,"1","Reveal delivery trace");
  await first.getByText("Operator repairs input handling and replays the same event identity.",{exact:true}).waitFor();
  await inspect(first,"delivery-desktop");

  await go(second,"hld","hld-interview");
  await explore(second);
  await predict(second,"307","Show identifier and redirect result");
  await second.getByText("H → 10 → 12",{exact:true}).waitFor();
  await second.getByLabel("Resolve scenario").selectOption("outage");
  await predict(second,"503","Show identifier and redirect result");
  await inspect(second,"shortener-mobile");

  await first.goto(base + "/#theory/recall/lld/transfer");
  const lldFirst = first.getByRole("textbox",{name:/Could Desk B/});
  await lldFirst.fill("no");
  await first.getByRole("textbox",{name:/Which loan remains/}).fill("8");
  assert.equal(await first.getByText(/The repeated close checks loan 7/).count(),0);
  await button(first,"Submit first response").click();
  await first.getByText(/The repeated close checks loan 7/).waitFor();
  await second.goto(base + "/#theory/recall/lld/transfer");
  assert.equal(await second.getByRole("textbox",{name:/Could Desk B/}).inputValue(),"no");

  await second.goto(base + "/#theory/recall/hld/transfer");
  const hldFirst = second.getByRole("textbox",{name:/How many export results/});
  await hldFirst.fill("1");
  await second.getByRole("textbox",{name:/Does E9 count/}).fill("no");
  assert.equal(await second.getByText(/Only one export result is committed/).count(),0);
  await button(second,"Submit first response").click();
  await second.getByText(/Only one export result is committed/).waitFor();
  await second.reload();
  assert.equal(await hldFirst.inputValue(),"1");
  await button(second,"All episodes").click();
  await button(second,"Continue High-Level Design").click();
  await second.waitForURL(base + "/#theory/hld/hld:hld-interview/explore");
  await second.getByLabel("Resolve scenario").waitFor();
  console.log("Design paths passed all 45 concepts, six lab workflows, protected LLD/HLD transfers, reload and desktop/mobile accessibility.");
}
