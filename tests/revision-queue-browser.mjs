import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";
const password=randomUUID();
Object.assign(process.env,{
  NODE_ENV:"test",USERNAME:"",PASSWORD:"",JWT_SECRET:"",SESSION_SECRET:"",
  VERCEL:"",VERCEL_ENV:"",VERCEL_TARGET_ENV:"",RAILWAY_ENVIRONMENT:"",DSA_DEMO:"",
  MONGODB_URI:"",PREVIEW_MONGODB_URI:"",DOTENV_CONFIG_PATH:"/dev/null",
  LOGIN_USERNAME:"education-closure",LOGIN_PASSWORD:password,
});
const {default:app}=await import("../dist/api/index.js");
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port+"/";
const browser=await chromium.launch({channel:"chrome"});
try {
  const page=await browser.newPage({viewport:{width:360,height:760},hasTouch:true});
  page.setDefaultTimeout(8000);
  await page.goto(base+"#practice?view=due");
  await page.getByLabel("Username").fill("education-closure");
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.locator(".auth-form button").click();
  await page.locator(".hub-count").waitFor();
  const items=(await (await page.request.get(base+"api/practice/catalog")).json()).items.slice(0,48);
  await page.route("**/api/practice",async route=>{
    const response=await route.fetch();
    const data=await response.json();
    items.forEach((item,index)=>{
      data.status[item.id]={...data.status[item.id],due:new Date(data.now-(48-index)*86400000).toISOString()};
    });
    await route.fulfill({response,json:data});
  });
  await page.reload();
  await page.getByText(/Oldest due first/).waitFor();
  await page.locator(".hub-title").nth(19).click();
  await page.getByRole("button",{name:"Next due question →"}).click();
  await page.getByText(/Page 2 of 3/).waitFor();
  assert.equal(new URLSearchParams(new URL(page.url()).hash.split("?")[1]).get("id"),items[20].id);
  await page.locator(".hub-current .hub-detail").waitFor();
  await page.goto(base+"#learn/topic/java:types/foundation-start");
  await page.getByRole("button",{name:/Code in Java · Print/}).click();
  await page.locator(".cm-content").first().waitFor();
  await page.getByText("Jump to editor ↓").click();
  assert.ok(await page.locator(".cm-content").first().evaluate(el=>el===document.activeElement));
  await page.keyboard.insertText("// Long draft example\n".repeat(160));
  await page.locator(".java-work").getByText("Saved",{exact:true}).waitFor();
  console.log("48 due items, page boundary, keyboard focus and long offline-worker draft passed");
}finally{await browser.close();server.close();}
