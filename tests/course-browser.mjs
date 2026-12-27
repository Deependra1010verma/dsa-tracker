import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
const lab=process.argv.includes("--key-lab");
const port=process.env.DSA_TEST_MONGO_PORT;
if (lab) assert.match(port??"",/^[1-9]\d{0,4}$/,"Key lab needs a disposable loopback Mongo replica");
const database="batch49e_"+randomUUID().replaceAll("-","");

Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: lab ? "mongodb://127.0.0.1:"+port+"/"+database : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
const target = Number(process.argv.find(s=>s.startsWith("--width="))?.split("=")[1]);
const full = !!target && process.argv.includes("--full");
const before = process.argv.includes("--before");
const folder = "docs/images/batch-49c/" + (before ? "before" : "after");
const topic = "#theory/java/java:equality";
const practice = "#learn/lesson/java-equality@1/Practice/debug-customer/0";
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  for (const width of target ? [target] : before ? [1366,390] : [1366,390,820,320,683]) {
    const phone = width < 600;
    const page = await browser.newPage({viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone});
    const errors = [], reads = [];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",request=>reads.push(new URL(request.url()).pathname));
    if (width === 683) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setDeviceMetricsOverride",{width,height:450,deviceScaleFactor:2,mobile:false});
      await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});
    }
    page.setDefaultTimeout(8000);
    const go = hash => page.goto(base + hash);
    async function shot(name) {
      if (![1366,390].includes(width) || target) return;
      await page.waitForLoadState("networkidle");
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:folder+"/"+(phone?"mobile":"desktop")+"-"+name+".png",animations:"disabled"});
    }
    await go(before?"#theory":"#learn");
    await page.getByLabel("Username").fill("journey-browser");
    await page.getByLabel("Password", {exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    if(before){
      await page.locator(".theory-catalog").waitFor();
      await shot("learn");
      await go("#theory/curriculum");
      await page.getByLabel("Curriculum subject").selectOption("java");
      await shot("java");
      await go(topic + "/overview");
      await page.locator(".java-study-overview").waitFor();
      await shot("lesson");
      await go(practice);
      await page.locator(".java-options").waitFor();
      await shot("practice");
    }
    else {
      const click = async target => phone ? target.tap() : target.click();
      const link = name => page.getByRole("link",{name,exact:true});
      const section = name => page.locator(".course-sections").getByRole("link",{name,exact:true});
      const choose = page.getByLabel("Exercise",{exact:true});
      const reflow = async name => {
        const sizes = await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
        if (sizes[0]>width+1) console.log("Overflow",await page.evaluate(w=>Array.from(document.querySelectorAll(".course *")).filter(e=>e.getBoundingClientRect().right>w+1).slice(0,7).map(e=>[e.tagName,e.className,e.clientWidth]),width));
        assert.ok(sizes[0]<=width+1 && sizes[1] <= width+1,width+" "+name+" "+sizes);
      };
      const check = async name => {
        await page.waitForLoadState("networkidle");
        await reflow(name);
        if (process.env.DSA_AXE_PATH && [1366,390].includes(width)) {
          await page.addScriptTag({path:process.env.DSA_AXE_PATH});
          assert.deepEqual(await page.evaluate(async ()=>(await window.axe.run(".course")).violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])])),[],name);
        }
        await shot(name);
      };
      await page.locator(".course-library").waitFor();
      await check("learn");
      assert.ok(!reads.some(r=>/JavaStudyPath-|JavaLearningView-|WorkspaceStudio-|theory-narration-|DatabasePath-|SpringPath-|SystemsPath-|DesignPath-|DevopsPath-|FrontendPath-|^\/api\/(theory|problems|discovery)/.test(r)),reads.join(" "));
      if (full) {
        await page.getByRole("link",{name:"Start learning"}).press("Enter");
        await page.waitForURL("**/#learn/topic/java:types/overview");
        await page.locator(".java-study-overview").waitFor();
        await page.goBack();
        await page.locator(".course-library").waitFor();
      }
      await click(page.locator('.course-subjects a[href="#learn/subject/java"]'));
      await page.locator(".course-subject").waitFor();
      await click(page.locator(".course-syllabus summary").filter({hasText:"Collections"}).first());
      await check("java");
      await click(page.locator('.course-syllabus a[href="#learn/topic/java:equality/overview"]').first());
      await page.locator(".java-study-overview").waitFor();
      await check("lesson");
      assert.ok(!reads.some(r=>/JavaLearningView-|DatabasePath-|SystemsPath-|DesignPath-|SpringPath-|FrontendPath-/.test(r)));
      if(width<=980) {
        const drawer = page.getByRole("dialog",{name:"Course syllabus"});
        const toggle = page.getByRole("button",{name:"☰ Syllabus"});
        await click(toggle);
        await drawer.waitFor();
        await page.keyboard.press("Tab");
        assert.ok(await drawer.evaluate(el=>el.contains(document.activeElement)));
        await page.keyboard.press("Escape");
        await drawer.waitFor({state:"hidden"});
        await reflow("closed");
      } else {
        await page.getByRole("button",{name:"Close syllabus"}).press("Enter");
        await page.getByRole("button",{name:"☰ Syllabus"}).press("Enter");
      }
      if(full) {
        await click(link("Watch"));
        const chapter = page.getByLabel("Chapter",{exact:true});
        await chapter.selectOption("1");
        await reflow("visualization");
        await click(link("Experiment"));
        await page.locator(".standard-trace").getByRole("radio").first().check();
        await click(page.getByRole("button",{name:"Reveal trace"}));
        await page.getByLabel("Program states").waitFor();
        await reflow("experiment");
        await page.goBack();
        assert.equal(await chapter.inputValue(),"1");
        await click(link("Trace"));
        await page.locator(".trace-scene").waitFor();
        await chapter.selectOption("2");
        assert.equal(await chapter.inputValue(),"2");
        await page.locator(".course-prep summary").click();
        await click(page.locator(".course-prep").getByText("Collection selection and ArrayList"));
        await page.locator(".course-return").waitFor();
        assert.ok((await page.locator(".course-return a").first().getAttribute("href")).endsWith("/trace"));
        await click(page.locator(".course-return a").first());
        await page.locator(".trace-scene").waitFor();
        assert.equal(await chapter.inputValue(),"2");
        await page.reload();
        assert.equal(await chapter.inputValue(),"2");
        await click(section("Notes"));
        await page.locator(".java-review").waitFor();
        await click(page.locator(".course-return a"));
        await page.locator(".trace-scene").waitFor();
        assert.equal(await chapter.inputValue(),"2");
        await click(page.locator('.course-location a[href="#learn/subject/java/collections"]'));
        await page.getByLabel("Preview without changing my place").check();
        await click(page.locator('.course-syllabus a[href="#learn/topic/java:comparators/overview/reference"]').first());
        await click(page.locator(".course-return a").first());
        await page.locator(".trace-scene").waitFor();
        assert.equal(await chapter.inputValue(),"2");
      }
      await click(section("Practice"));
      await choose.selectOption("debug-customer");
      await page.locator(".java-options").waitFor();
      await check("practice");
      assert.equal(await choose.inputValue(),"debug-customer");
      assert.ok(await page.locator(".java-options label").evaluateAll(list=>list.length>1 && list.every(e=>e.scrollWidth<=e.clientWidth+1)));
      if(full) {
        const answer = page.getByLabel("Predicted output");
        await choose.selectOption("collision-invoices");
        await page.getByLabel("Exercise seed").selectOption("2");
        await page.waitForURL("**/collision-invoices/2");
        await answer.fill("Synthetic invoice draft");
        await page.reload();
        assert.equal(await answer.inputValue(),"Synthetic invoice draft");
        await go("#learn");
        await click(link("Continue learning"));
        assert.equal(await answer.inputValue(),"Synthetic invoice draft");
        assert.equal(await page.getByLabel("Exercise seed").inputValue(),"2");
        for(const id of ["collision-invoices","compare-identity","hash-contract","debug-customer","record-scenario","key-interview","key-rubric"]){
          if(id!=="collision-invoices") {
            await choose.selectOption(id);
            await page.waitForURL("**/Practice/"+id+"/0");
          }
          const form=page.locator(".java-exercise form");
          await form.waitFor();
          if(id==="key-interview"){
            assert.equal(await page.locator(".java-followups summary").count(),3);
            await page.getByLabel("Your interview response").fill("Use immutable tenant and request identifiers.");
          } else if(id==="compare-identity") await answer.fill("Synthetic prediction");
          else if(id!=="collision-invoices") await form.getByRole("radio").nth(lab && id==="debug-customer" ? 1 : 0).check();
          await click(form.locator("button[type=submit]"));
          await page.locator(".java-evidence h3").waitFor();
          await reflow(id);
          if(lab && id==="debug-customer") {
            const {practiceLab}=await import("./fixtures/key-lab.mjs");
            await practiceLab({page,browser,base,password,phone,reflow,click});
            await click(link("Exercises"));
          }
        }
        await page.getByText(/Practiced · 1 required step left/).waitFor();
      }
      await click(link("Interview"));
      await page.getByText("Explain it in English").waitFor();
      if (full) {
        await click(link("Independent check"));
        const reason = page.locator(".pilot-lab textarea");
        await reason.fill("Synthetic response about immutable keys");
        await page.reload();
        assert.match(await reason.inputValue(),/immutable keys/);
        const {caseFile} = await import("../dist/api/theory/javaFeedback.js");
        const {memoryTheory} = await import("../dist/api/theory/progress.js");
        const submit = async stage => {
          // Derive a matching pair inside the isolated server fixture only.
          const ref="flow.keys@1";
          const pilot=memoryTheory.get(ref)?.pilot ?? {};
          let selection;
          for(const prediction of [0,1,2]) for(const mechanism of [0,1,2]){
            const entry = {at:new Date().toISOString(),first:{prediction,mechanism}};
            const review=caseFile(ref,stage,{pilot:{...pilot,[stage]:entry}},Date.now()).review;
            if(review.outcome && review.reason) selection=[prediction,mechanism,1];
          }
          if (lab) selection[0]=(selection[0]+1)%3;
          for(const [i,index] of selection.entries()) await page.locator(".pilot-lab fieldset fieldset").nth(i).getByRole("radio").nth(index).check();
          await click(page.getByRole("button",{name:"Save first response & compare"}));
          await page.getByRole("button",{name:"Rebuild the mechanism"}).waitFor();
        };
        await submit("initial");
        if (lab) {
          const {repairLab}=await import("./fixtures/key-lab.mjs");
          await repairLab({page,base,phone,reflow,click,database});
        } else {
        await page.getByText(/Concept matched · Further evidence pending/).waitFor();
        await click(section("Revision"));
        await page.getByRole("heading",{name:"At a glance"}).waitFor();
        await click(link("Review attempts"));
        await page.locator(".java-review").waitFor();
        memoryTheory.get("flow.keys@1").pilot.initial.at = new Date(Date.now()-8*86400000).toISOString();
        await page.reload();
        await click(link("Revision due"));
        assert.equal(await reason.inputValue(),"");
        await reason.fill("Separate retrieval draft");
        await submit("delayed");
        }
        await page.getByText(/Delayed concept match · Concept checks complete/).waitFor();
        await click(page.locator(".course-turn").getByText(/Comparator contracts/));
        await page.getByRole("heading",{name:"Comparator contracts"}).waitFor();
      }
      await go("#learn");
      await page.getByLabel("Find a topic").fill("hash keys");
      await click(page.locator(".course-list a").first());
      await page.waitForURL(/#learn\/topic\/java:equality\/overview(?:\/reference)?$/);
      await page.locator(".java-study-overview").waitFor();
      if (full) {
        await go("#learn");
        await page.locator(".course-library").waitFor();
        await click(page.getByRole("button",{name:"Switch to dark theme"}));
        await page.getByRole("button",{name:"Switch to light theme"}).waitFor();
        assert.equal(await page.evaluate(()=>localStorage.getItem("dsa-theme")),"dark");
        await page.keyboard.press("Control+k");
        const finder = page.getByLabel("Search learning material");
        await finder.fill("hash keys");
        await finder.press("Enter");
        await page.waitForURL(/#learn\/topic\/java:equality\/overview(?:\/reference)?$/);
        await page.locator(".java-study-overview").waitFor();
        await page.reload();
        await page.locator(".java-study-overview").waitFor();
        assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
        await check("dark lesson");
        await click(link("Example"));
        await page.getByText("Part 1 of 3",{exact:true}).waitFor();
        for (const i of [1,2]) {
          await click(page.locator('[aria-label="Lesson sequence"] li button').nth(i));
          await page.getByText("Part "+(i+1)+" of 3",{exact:true}).waitFor();
          await reflow("written example "+i);
        }
        await page.reload();
        await page.getByText("Part 3 of 3",{exact:true}).waitFor();
      }
      if (process.argv.includes("--routes")) {
        const {journey}=await import("../dist/api/learning/catalog.js");
        for(const t of journey.topics.values()){
          await go("#learn/topic/"+t.id+"/overview");
          await page.getByRole("heading",{name:t.title,exact:true,level:1}).waitFor();
          await page.locator(".course .java-study-overview .story-diagram").first().waitFor();
          await reflow(t.id);
          const anchors = page.locator(".course-turn a");
          if(t.next) assert.ok((await anchors.last().getAttribute("href")).includes(t.next));
        }
        console.log(journey.topics.size,"course routes passed");
      }
      assert.deepEqual(errors,[]);
      console.log(width, "course journey passed",full?"including full HashMap and delayed retention":"");

    }
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  if (lab) await (await import("mongoose")).default.disconnect();
}
