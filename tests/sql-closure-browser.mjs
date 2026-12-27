import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password=randomUUID();
Object.assign(process.env, {
  NODE_ENV:"test", USERNAME:"", PASSWORD:"", JWT_SECRET:"", SESSION_SECRET:"",
  VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"", RAILWAY_ENVIRONMENT:"", DSA_DEMO:"",
  PREVIEW_MONGODB_URI:"", MONGODB_URI:"", DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"sql-closure", LOGIN_PASSWORD:password,
  CAREER_RECEIPT_KEY:randomBytes(32).toString("hex"),
  CAREER_WORKER_TOKEN:randomBytes(32).toString("hex"),
});
const { default:app }=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const persistence=process.argv.includes("--persistence");
const screenshots="docs/images/"+(persistence?"batch-49n4251":"batch-49n4");
await mkdir(screenshots,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const errors=[];
let jdbcDraft;
try {
  for(const width of [1366,390]) {
    const page=await browser.newPage({viewport:{width,height:width===390?844:960},isMobile:width===390,hasTouch:width===390});
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(base+"#learn/topic/db:relational/overview");
    await page.getByLabel("Username").fill("sql-closure");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await page.getByRole("heading",{name:"Start with one table"}).waitFor();
    await page.getByText("Check your prediction",{exact:true}).click();
    await page.locator("summary").filter({hasText:"Select columns from one table"}).click();
    await page.getByRole("heading",{name:"Start with one table"}).evaluate(el=>el.scrollIntoView({block:"start"}));
    await page.screenshot({path:screenshots+"/first-select-"+width+".png",animations:"disabled"});
    await page.getByRole("link",{name:"Write PostgreSQL →",exact:true}).first().click();
    await page.getByRole("button",{name:"Open SQL workspace",exact:true}).first().click();
    const editor=page.locator(".pg-work .cm-content");
    await editor.waitFor();
    await editor.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText("SELECT sku, aisle FROM supplies ORDER BY sku");
    const run=page.getByRole("button",{name:"Submit",exact:true});
    if(process.env.CAREER_PG_IMAGE) {
      const submitted=page.waitForResponse(r=>r.url().endsWith("/api/postgres/pg17-first-select-1@1") && r.request().postDataJSON()?.mode==="submit");
      await run.click();
      const response=await submitted;
      assert.equal((await response.json()).out?.status,"passed");
      await page.locator(".pg-result strong").filter({hasText:"Protected datasets passed"}).waitFor();
    }
    assert.ok(await page.locator(".pg-work").evaluate(el=>el.scrollWidth<=el.clientWidth+2));
    await page.screenshot({path:screenshots+"/workspace-"+width+".png",animations:"disabled"});
    await page.reload();
    await page.getByRole("button",{name:"Open SQL workspace",exact:true}).first().click();
    await editor.locator(".cm-line").filter({hasText:"FROM supplies"}).waitFor();
    if(process.env.CAREER_PG_IMAGE) {
      const saved=await (await page.request.get(base+"api/postgres/pg17-first-select-1@1")).json();
      assert.ok(saved.history.some(attempt=>attempt.mode==="submit" && attempt.result.status==="passed"));
    }
    for(const id of ["inspection","inspection-return","delivery-match","delivery-match-return"])
      assert.equal((await page.request.get(base+"api/postgres/"+id)).status(),403);
    await page.goto(base+"#practice?topic=db%3Afiltering");
    await page.getByText("Build a restock shortlist",{exact:true}).first().waitFor();
    await page.goto(base+"#learn/topic/db:transactions/overview/reference");
    await page.getByText("From SQL to JDBC and Hibernate",{exact:true}).waitFor();
    await page.getByRole("button",{name:/Save a receipt and its dispatch/}).waitFor();
    if(persistence) {
      for(const id of ["orm-jdbc-batch","orm-jdbc-retry","orm-claim","orm-audit"])
        assert.equal((await page.request.get(base+"api/code/"+id)).status(),403,id);
      await page.getByRole("button",{name:/Save a receipt and its dispatch/}).click();
      await page.getByRole("heading",{name:/Save a receipt and its dispatch/}).waitFor();
      const jdbc=await (await page.request.get(base+"api/code/orm-jdbc")).json();
      assert.ok(jdbc.persistence && !jdbc.solution);
      if(width===1366) {
        jdbcDraft={...jdbc.source,files:{...jdbc.source.files,"Main.java":jdbc.source.files["Main.java"]+"\n// synthetic desktop draft"}};
        const saved=await page.request.post(base+"api/code/orm-jdbc",{data:{action:"save",op:randomUUID(),expected:jdbc.version,source:jdbcDraft}});
        assert.equal(saved.status(),200,await saved.text());
      } else {
        assert.deepEqual(jdbc.source,jdbcDraft);
        const exportResult=await page.request.get(base+"api/backup");
        assert.equal(exportResult.status(),200,await exportResult.text());
        const backup=await exportResult.json();
        assert.ok(JSON.stringify(backup).includes("synthetic desktop draft"));
        const preview=await page.request.post(base+"api/backup/preview",{data:{backup}});
        assert.equal(preview.status(),200,await preview.text());
      }
      await page.screenshot({path:screenshots+"/jdbc-"+width+".png",animations:"disabled"});
      await page.goto(base+"#learn/topic/hibernate:entities/overview/reference");
      await page.getByText("From a JDBC receipt to a managed entity",{exact:true}).waitFor();
      const bridge=page.getByText("From a JDBC receipt to a managed entity",{exact:true});
      await bridge.evaluate(el=>el.scrollIntoView({block:"start"}));
      await page.screenshot({path:screenshots+"/hibernate-"+width+".png",animations:"disabled"});
      await page.goto(base+"#practice?topic=hibernate%3Atransactions");
      await page.getByText("Fresh independent case",{exact:true}).first().waitFor();
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Desktop and mobile SQL lesson, workspace, transfer locks, Practice Hub and JDBC launch verified.");
} finally {
  await browser.close();
  server.close();
}
