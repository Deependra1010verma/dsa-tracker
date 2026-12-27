import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV:"test", LOGIN_USERNAME:"advanced-java-browser", LOGIN_PASSWORD:password,
  MONGODB_URI:"", PREVIEW_MONGODB_URI:"", USERNAME:"", PASSWORD:"", JWT_SECRET:"",
  SESSION_SECRET:"", VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"",
  RAILWAY_ENVIRONMENT:"", DSA_DEMO:"", DOTENV_CONFIG_PATH:"/dev/null",
});
const { default:app } = await import("../dist/api/index.js");
const { inventory } = await import("../dist/api/learning/practiceCatalog.js");
const server = app.listen(0,"127.0.0.1");
await once(server,"listening");
const url = "http://127.0.0.1:"+server.address().port+"/";
const shots = process.env.JAVA_ADVANCED_SHOTS;
if (shots) await mkdir(shots,{recursive:true});
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  for (const width of [1366,390]) {
    const page = await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(url+"#learn/topic/java:string-building/begin-objects");
    await page.getByLabel("Username").fill("advanced-java-browser");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await page.getByRole("heading",{name:"Create two independent objects"}).waitFor();
    await page.goto(url+"#learn/topic/java:generics/overview");
    await page.getByText(/^Prerequisites · /).first().click();
    const records = page.getByRole("link",{name:"Records and defensive copies",exact:true}).first();
    await records.click();
    await page.waitForURL(/oop:records\/overview\/reference$/);
    await page.getByText("Value identity and record-key ownership",{exact:true}).click();
    await page.getByText("Expected output and reasoning",{exact:true}).click();
    await page.getByText("received",{exact:false}).last().waitFor();
    await page.goBack();
    await page.waitForURL(/java:generics\/overview$/);

    await page.goto(url+"#learn/topic/oop:constructors/overview");
    await page.getByText("Constructor chaining and initialization",{exact:true}).click();
    await page.getByText("Predict and step through the example",{exact:true}).click();
    await page.getByLabel("Construction path").selectOption("1");
    await page.getByRole("button",{name:"Next step",exact:true}).click();
    await page.getByText(/Base is already initialized/).waitFor();
    await page.getByRole("button",{name:"Back one step",exact:true}).click();
    await page.getByRole("button",{name:"Next step",exact:true}).click();
    if(shots) await page.screenshot({path:`${shots}/constructor-${width}.png`,animations:"disabled"});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));

    const item = inventory.get("java-advanced@1/top-k");
    await page.goto(url+item.route);
    const code = page.getByRole("button",{name:"Code in Java · Find the highest-priority customers",exact:true});
    await code.click();
    await page.locator(".java-work .cm-content").waitFor();
    if(shots) await page.screenshot({path:`${shots}/queue-practice-${width}.png`,animations:"disabled"});
    await page.getByRole("button",{name:"Return to lesson",exact:true}).click();
    const current = await (await page.request.get(url+"api/theory/flow.ordering@1/transfer/initial")).json();
    assert.ok(current.prompt);
    assert.equal(current.review,undefined);
    for (const blocked of ["java-top-k-latest","java-top-k-cutoff"]) {
      assert.equal((await page.request.get(url+"api/code/"+blocked)).status(),403);
    }
    const delayed = await page.request.get(url+"api/theory/flow.ordering@1/transfer/delayed");
    assert.equal(delayed.ok(),false);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Verified beginner continuation, record prerequisite round trip, constructor trace, Practice Hub workspace and delayed eligibility on desktop and mobile.");
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
