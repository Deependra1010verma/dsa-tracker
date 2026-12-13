import assert from "node:assert/strict";
import {once} from "node:events";
import {chromium} from "playwright-core";

Object.assign(process.env,{NODE_ENV:"development", DSA_DEMO:"1", DOTENV_CONFIG_PATH:"/dev/null", MONGODB_URI:"", PREVIEW_MONGODB_URI:"", VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"", RAILWAY_ENVIRONMENT:"", LOGIN_USERNAME:"",LOGIN_PASSWORD:"",USERNAME:"",PASSWORD:""});
if(!process.env.DSA_AXE_PATH) throw new Error("Provide DSA_AXE_PATH for the contrast assertion.");
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const browser=await chromium.launch({channel:"chrome"});
try {
  for(const [width,theme] of [[1366,"light"],[820,"dark"],[390,"light"],[390,"dark"]]) {
    const page=await browser.newPage({viewport:{width,height:844},colorScheme:theme,reducedMotion:"reduce"});
    const base="http://127.0.0.1:"+server.address().port;
    await page.goto(base);
    await page.getByRole("button",{name:"Open Demo Workspace"}).click();
    await page.locator(".home-feature").waitFor();
    await page.evaluate(theme=>{localStorage.setItem("dsa-theme",theme);document.documentElement.dataset.theme=theme;},theme);
    await page.addScriptTag({path:process.env.DSA_AXE_PATH});
    let allow;
    const gate=new Promise(r=>allow=r);
    await page.route("**/api/theory",async route=>{await gate;await route.continue();});
    await page.goto(base+"/#theory");
    const cta=page.locator(".studio-watch");await cta.waitFor();
    assert.ok(await cta.isDisabled());allow();await page.waitForFunction(()=>!document.querySelector(".studio-watch")?.disabled);
    for(const state of ["enabled","focus","hover"]) {
      if(state==="focus") await cta.focus();
      if(state==="hover") await cta.hover();
      assert.equal(await cta.evaluate(el=>getComputedStyle(el).opacity),"1");
      assert.ok((await cta.boundingBox()).height>=44);
      const issues=await cta.evaluate(async el=>(await window.axe.run(el,{runOnly:["color-contrast"]})).violations.map(v=>v.id));
      assert.deepEqual(issues,[],theme+" "+width+" "+state);
    }
    await page.close();
  }
  console.log("Watch loading-to-enabled, focus and hover passed at four theme/viewport combinations.");
} finally {await browser.close();await new Promise(ok=>server.close(ok));}
