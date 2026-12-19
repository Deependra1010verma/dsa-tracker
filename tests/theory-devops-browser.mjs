import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile(new URL("../src/theory/curriculum-index.json", import.meta.url), "utf8"));
const route = (id) => {
  const area = id.split(":")[0];
  return "#theory/" + (area === "oop" ? "java" : area) + "/" + id;
};
const episodes = ["jvm","indexes","last-ticket","journey","isolation"];
const recall = ["jvm","indexes","isolation","locks","spring","lld","hld","devops"];
const available = new Set([
  "#theory", "#theory/curriculum", "#theory/java", "#theory/db", "#theory/hibernate", "#theory/devops",
  ...manifest.flatMap(group => group.concepts.flatMap(({id}) => ["", "/overview", "/watch", "/explore", "/trace", "/quick", "/interview", "/transfer", "/transfer/delayed"].map(mode => route(id) + mode))),
  ...episodes.flatMap((name) => ["","/watch","/quick"].map((mode) => "#theory/" + name + mode)),
  ...["diagram","transfer","interview","delayed"].map((mode) => "#theory/recall/" + mode),
  ...recall.flatMap((name) => ["diagram","transfer","interview"].map((mode) => "#theory/recall/" + name + "/" + mode)),
]);

export async function checkEveryConcept(page, base, button) {
  let count = 0;
  let labs = 0;
  let referenceCount = 0;
  for (const group of manifest) {
    for (const entry of group.concepts) {
      await page.goto(base + "/" + route(entry.id));
      await page.waitForFunction((id) => document.querySelector('select[aria-label="Concept"]')?.value === id,entry.id);
      const modes = page.getByRole("navigation",{name:"Concept modes"});
      assert.equal(await modes.getByText("Watch & Learn",{exact:true}).count(),Number(entry.interactive),entry.id + " watch");
      assert.equal(await modes.getByText("Explore & Experiment",{exact:true}).count(),Number(entry.interactive),entry.id + " explore");
      if (entry.id.startsWith("frontend:")) await modes.getByRole("button",{name:"Trace lab",exact:true}).waitFor();
      labs += Number(entry.interactive);
      await button(page,"Visual overview").click();
      assert.equal(await page.locator(".java-study-overview .story-diagram").count(),1,entry.id + " visual");
      assert.ok((await page.locator(".java-study-overview").innerText()).length > 80,entry.id + " teaching body");
      await button(page,"Quick Revision").click();
      await page.getByRole("heading",{name:"At a glance",exact:true}).waitFor();
      assert.equal(await page.locator(".java-study-path .story-diagram").count(),1,entry.id + " revision");
      await button(page,"Interview Mode").click();
      const interview = page.locator(".java-study-overview > p").first();
      assert.ok((await interview.innerText()).length > 18,entry.id + " interview prompt");
      const links = await page.locator('.java-study-path a[href^="#theory"]').evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute("href")));
      for (const href of links) assert.ok(available.has(href),`${entry.id} has an unavailable prerequisite or related link: ${href}`);
      referenceCount += links.length;
      count++;
    }
  }
  assert.equal(count,239);
  assert.equal(labs,29);
  console.log(`Curriculum route audit passed ${count} objectives, ${labs} Watch/Explore routes, ${count} visual revisions and interview prompts, and ${referenceCount} internal link instances.`);
}

export async function checkDevopsPaths({first,second,base,button}) {
  async function inspect(page,name,scope=".devops-path") {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true,name);
    const axe = process.env.DSA_AXE_PATH;
    if (axe) {
      await page.addScriptTag({path:axe});
      const violations = await page.evaluate(async (selector) =>
        (await window.axe.run(selector)).violations.map((row) => [row.id,row.nodes.map((node) => node.target)]),scope);
      assert.deepEqual(violations,[],name);
    }
    if (process.env.THEORY_DEVOPS_SCREENSHOTS) {
      const dir = process.env.THEORY_DEVOPS_SCREENSHOTS;
      await mkdir(dir,{recursive:true});
      await page.evaluate(() => scrollTo(0,0));
      await page.screenshot({path:dir+"/"+name+".png",fullPage:true,animations:"disabled"});
    }
  }
  async function go(page,key) {
    await page.goto(base + "/#theory/devops/devops:" + key);
    await page.waitForFunction((id) => document.querySelector('select[aria-label="Concept"]')?.value === id,"devops:"+key);
  }
  async function explore(page) {
    await button(page,"Explore & Experiment").click();
    await page.locator(".devops-lab").waitFor();
  }
  async function predict(page, value, action) {
    await page.getByRole("radio",{name:value,exact:true}).check();
    await button(page,action).click();
    await page.getByRole("heading",{name:"Prediction matched · " + value,exact:true}).waitFor();
  }

  await first.goto(base + "/#theory");
  await first.getByRole("link",{name:"Browse and search the curriculum"}).click();
  await first.getByRole("heading",{name:"Theory curriculum",exact:true}).waitFor();
  assert.equal(await first.getByLabel("Curriculum subject").locator("option").count(),12);
  await first.getByText("Java Backend Engineer",{exact:true}).click();
  await first.getByText("Full Backend Engineering Journey",{exact:true}).click();
  await first.getByRole("link",{name:"The Deployment That Went Wrong",exact:true}).click();
  await first.getByRole("heading",{name:"The Deployment That Went Wrong",exact:true}).waitFor();
  await first.goto(base + "/#theory/curriculum");
  await first.getByRole("link",{name:"Continue The Deployment That Went Wrong",exact:true}).waitFor();
  await first.getByLabel("Curriculum subject").selectOption("devops");
  await first.getByRole("searchbox").fill("Kubernetes");
  await first.getByText("1 objective found",{exact:true}).waitFor();
  await first.getByRole("link",{name:"Kubernetes: Why Did My Application Restart?",exact:true}).waitFor();
  await first.getByRole("searchbox").fill("no-concept-matches-this");
  await first.getByText("0 objectives found",{exact:true}).waitFor();
  await first.getByRole("searchbox").fill("");
  await inspect(first,"curriculum-desktop",".curriculum-browser");
  await second.goto(base + "/#theory/curriculum");
  await second.getByRole("heading",{name:"Theory curriculum",exact:true}).waitFor();
  await second.getByText("Computer Science Interview Foundations",{exact:true}).click();
  await second.getByText("System Design Preparation",{exact:true}).click();
  await inspect(second,"curriculum-mobile",".curriculum-browser");

  await go(first,"release");
  await first.getByRole("link",{name:"User-facing reliability and SLOs",exact:true}).click();
  await first.waitForFunction(() => document.querySelector('select[aria-label="Concept"]')?.value === "hld:reliability");
  await first.goto(base + "/#theory/hld/hld:hld-interview");
  await first.getByRole("link",{name:"Continue to DevOps and Cloud",exact:true}).click();
  await first.waitForFunction(() => document.querySelector('select[aria-label="Concept"]')?.value === "devops:git");
  await go(first,"ci");
  await first.getByRole("link",{name:"Spring integration fixtures",exact:true}).click();
  await first.waitForFunction(() => document.querySelector('select[aria-label="Concept"]')?.value === "spring:integration-tests");
  await go(first,"ci");
  await first.getByLabel("Playback speed",{exact:true}).selectOption("1.5");
  await first.getByRole("slider",{name:"Playback position"}).fill("13");
  await first.getByLabel("Language",{exact:true}).selectOption("hinglish");
  assert.equal(await first.locator(".film-caption").getAttribute("lang"),"hi-Latn");
  await inspect(first,"pipeline-watch-desktop");
  await explore(first);
  await predict(first,"Integration test failed","Run pipeline trace");
  await first.locator('.devops-steps [data-state="failed"]').getByText("Integration test",{exact:true}).waitFor();
  await first.getByLabel("Injected failure").selectOption("build");
  await predict(first,"Compile failed","Run pipeline trace");
  await first.getByLabel("Injected failure").selectOption("none");
  await predict(first,"Needs approval","Run pipeline trace");
  await first.getByLabel("Grant release approval").check();
  await predict(first,"Deployed in the model","Run pipeline trace");
  await inspect(first,"pipeline-lab-desktop");

  await go(second,"containers");
  await explore(second);
  await predict(second,"Order lost","Show container lifecycle");
  await second.getByLabel("Mount a named volume",{exact:false}).check();
  await predict(second,"Order remains","Show container lifecycle");
  await inspect(second,"container-mobile");
  await second.getByLabel("Inspect boundary").selectOption("build");
  await predict(second,"2","Inspect image stages");

  await go(first,"probes");
  await explore(first);
  await first.getByRole("heading",{name:"Readiness fails, endpoint withdrawn"}).waitFor();
  await first.getByLabel("Kubernetes event").selectOption("liveness");
  await predict(first,"3","Check next state");
  await first.getByText("Container restarts · 1",{exact:true}).waitFor();
  await inspect(first,"kubernetes-desktop");
  await first.getByLabel("Kubernetes event").selectOption("deleted");
  await button(first,"Next state").click();
  await first.getByText("Pod 4",{exact:true}).waitFor();

  await go(second,"release");
  await explore(second);
  await predict(second,"Paused at the error gate","Inspect release evidence");
  await second.getByText("2.45%",{exact:true}).waitFor();
  await second.getByLabel("Error gate compares").selectOption("overall");
  await predict(second,"Paused at the error gate","Inspect release evidence");
  await second.getByText("8.25%",{exact:true}).waitFor();
  await second.getByLabel("Database migration").selectOption("incompatible");
  await predict(second,"Paused at the error gate","Inspect release evidence");
  await button(second,"Attempt traffic rollback").click();
  await second.getByText(/Rollback blocked by incompatible schema/).waitFor();
  await inspect(second,"release-mobile");
  await second.getByLabel("Database migration").selectOption("compatible");
  await predict(second,"Paused at the error gate","Inspect release evidence");
  await button(second,"Attempt traffic rollback").click();
  await second.getByText(/Traffic returned to the previous version/).waitFor();

  await first.goto(base + "/#theory/recall/devops/transfer");
  const answer = first.getByRole("textbox",{name:/Can a traffic switch alone/});
  await answer.fill("no");
  await first.getByRole("textbox",{name:/Should you verify compatibility/}).fill("yes");
  assert.equal(await first.getByText(/Route reversal alone cannot make/).count(),0);
  await button(first,"Submit first response").click();
  await first.getByText(/Route reversal alone cannot make/).waitFor();
  await first.reload();
  assert.equal(await answer.inputValue(),"no");
  await second.goto(base + "/#theory/recall/devops/transfer");
  assert.equal(await second.getByRole("textbox",{name:/Can a traffic switch alone/}).inputValue(),"no");
  await second.getByText(/Route reversal alone cannot make/).waitFor();
  console.log("DevOps browser passed four labs, curriculum search, four learning paths, last-opened continuation, cross-context protected transfer, refresh and desktop/mobile axe.");
}
