import "./fixtures/test-environment.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright-core";
const password=randomUUID(), user="acceptance";
Object.assign(process.env,{LOGIN_USERNAME:user,LOGIN_PASSWORD:password,MONGODB_URI:""});
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const dir=process.env.ACCEPTANCE_SHOTS;
if(dir)await mkdir(dir,{recursive:true});
try{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium?{channel:"chrome"}:{});
    try{
      for(const width of [1366,390]){
        const page=await browser.newPage({viewport:{width,height:width===390?844:900},colorScheme:width===390?"dark":"light",reducedMotion:"reduce"});
        const timings={};
        const errors=[];
        page.on("pageerror",err=>errors.push(err.message));
        page.setDefaultTimeout(16000);
        async function check(name){
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
          if(dir)await page.screenshot({path:dir+"/"+engine.name()+"-"+width+"-"+name+".png"});
        }
        async function open(name,hash,selector){
          const start=performance.now();
          await page.goto(base+hash);
          await page.locator(selector).first().waitFor();
          timings[name]=Math.round(performance.now()-start);
          await check(name);
        }
        await page.goto(base+"#home");
        await page.getByLabel("Username").fill(user);
        await page.getByLabel("Password",{exact:true}).fill(password);
        await page.locator(".auth-form button").click();
        await page.locator(".home-feature").waitFor();
        await check("today");
        if(width===390) await page.route("**/api/career/home",route=>route.abort(),{times:2});
        await page.getByText("Weekly review and skill gaps",{exact:true}).press("Enter");
        if(width===390) for(let i=0;i<2;i++){
          const retry=page.getByRole("button",{name:/Weekly review unavailable/});
          await retry.waitFor();
          assert.ok(await page.locator(".home-feature").isVisible());
          await retry.click();
        }
        await page.getByText("Investigate mistakes",{exact:true}).waitFor();
        const start=performance.now();
        await page.keyboard.press("Control+k");
        await page.getByLabel("Search learning material").fill("hashmap");
        await page.locator(".finder-results button").first().waitFor();
        timings.search=Math.round(performance.now()-start);
        await page.keyboard.press("Escape");
        await page.locator(".finder-results").waitFor({state:"hidden"});
        await open("learn","#learn",".course-library");
        await open("practice","#practice",".hub-count");
        const count=await page.locator(".hub-count").textContent();
        const filter=performance.now();
        await page.getByLabel("Search questions",{exact:true}).fill("hashmap");
        await page.waitForFunction(text=>document.querySelector(".hub-count")?.textContent!==text,count);
        await page.locator(".hub-title").first().waitFor();
        timings.filter=Math.round(performance.now()-filter);
        await open("lesson","#learn/topic/java:types/begin-values",".foundation-lesson");
        await page.goto(base+"#learn/topic/java:types/foundation-start");
        await page.getByRole("button",{name:/Code in Java · Print/}).waitFor();
        if(width===1366){
          const before=await page.evaluate(()=>[innerWidth,devicePixelRatio]);
          for(let i=0;i<5;i++)await page.keyboard.press("Meta+=");
          console.log("zoom",engine.name(),before,await page.evaluate(()=>[innerWidth,devicePixelRatio]));
          await page.keyboard.press("Meta+0");
        }
        const editor=performance.now();
        await page.getByRole("button",{name:/Code in Java · Print/}).click();
        await page.locator(".cm-content").first().waitFor();
        timings.editor=Math.round(performance.now()-editor);
        await check("editor");
        assert.deepEqual(errors,[]);
        console.log(engine.name(),browser.version(),width,JSON.stringify(timings));
        await page.close();
      }
    } finally {await browser.close();}
  }
} finally {server.close();}
