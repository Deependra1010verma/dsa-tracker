import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test", USERNAME:"", PASSWORD:"", JWT_SECRET:"", SESSION_SECRET:"",
  VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"", RAILWAY_ENVIRONMENT:"", DSA_DEMO:"",
  PREVIEW_MONGODB_URI:"", MONGODB_URI:"", DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"spring-closure", LOGIN_PASSWORD:password,
  CAREER_RECEIPT_KEY:randomBytes(32).toString("hex"),CAREER_WORKER_TOKEN:randomBytes(32).toString("hex"),
});
const {default:app}=await import("../dist/api/index.js");
const {programs}=await import("../dist/api/boot/cases.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const notes="docs/images/batch-49n552";
await mkdir(notes,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const errors=[];
try {
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:970},isMobile:width===390,hasTouch:width===390});
    page.setDefaultTimeout(12000);
    page.on("pageerror",e=>errors.push(e.message));
    const shot=async(selector,name)=>{
      await selector.evaluate(el=>el.scrollIntoView({block:"start"}));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.screenshot({path:notes+"/"+name+"-"+width+".png",animations:"disabled"});
    };
    await page.goto(base+"#learn/topic/spring:boot/overview");
    await page.getByLabel("Username").fill("spring-closure");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    const boot=page.getByText("Start the receipt API",{exact:true});
    await boot.waitFor();
    await shot(boot,"boot");
    await page.goto(base+"#learn/topic/spring:mvc/overview");
    const trace=page.getByText("Trace a receipt HTTP request",{exact:true});
    await trace.click();
    await shot(trace,"mvc");
    await page.goto(base+"#learn/topic/spring:transactions/overview");
    const transactions=page.getByText("Follow a rejected debit through rollback",{exact:true});
    await transactions.waitFor();
    await shot(transactions,"rollback");
    await page.getByRole("link",{name:/Open the transaction exercise/}).click();
    await page.getByRole("button",{name:/Run Spring Boot/}).first().click();
    await page.getByRole("dialog").getByRole("heading").first().waitFor();
    await page.screenshot({path:notes+"/workspace-"+width+".png",animations:"disabled"});
    const endpoint=base+"api/code/";
    const read=async(id)=>(await page.request.get(endpoint+id)).json();
    const view=await read("web-transactions");
    assert.equal(view.ready,true);
    assert.equal(view.reference,undefined);
    if(width===1366){
      for(const id of ["web-receipt-batch","web-receipt-correction"])
        assert.equal((await page.request.get(endpoint+id)).status(),403,id);
      const task=programs.get("web-transactions");
      const source={...task.starter,files:task.reference};
      const saved=await page.request.post(endpoint+"web-transactions",{data:{action:"save",expected:view.version,op:randomUUID(),source}});
      assert.equal(saved.status(),200,await saved.text());
      const op=randomUUID();
      const start=await page.request.post(endpoint+"web-transactions",{data:{action:"start",expected:(await saved.json()).version,op,source,mode:"submit",assisted:false}});
      assert.equal(start.status(),202,await start.text());
      const deadline=Date.now()+65000;
      let receipt;
      while(!receipt&&Date.now()<deadline){
        receipt=(await read("web-transactions")).history.find(a=>a.op===op);
        if(!receipt)await new Promise(resolve=>setTimeout(resolve,300));
      }
      assert.equal(receipt?.result.status,"accepted");
      assert.equal(receipt?.edition,2);
      assert.equal((await page.request.get(endpoint+"web-receipt-batch")).status(),200);
      assert.equal((await page.request.get(endpoint+"web-receipt-correction")).status(),403);
    } else {
      assert.ok(view.history.some(a=>a.result.status==="accepted" && a.edition===2));
      const exported=await page.request.get(base+"api/backup");
      assert.equal(exported.status(),200);
      const backup=await exported.json();
      const preview=await page.request.post(base+"api/backup/preview",{data:{backup}});
      assert.equal(preview.status(),200,await preview.text());
    }
    await page.goto(base+"#practice?topic=spring%3Atransactions");
    await page.getByText("Independent · Adjust several receipts",{exact:true}).first().waitFor();
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Verified desktop and mobile Spring foundations, request path, protected rollback, signed continuation and backup preview.");
} finally {
  await browser.close();
  server.close();
}
