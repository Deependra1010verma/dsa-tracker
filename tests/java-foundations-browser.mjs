import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV:"test", LOGIN_USERNAME:"foundation-browser", LOGIN_PASSWORD:password,
  MONGODB_URI:"", PREVIEW_MONGODB_URI:"", USERNAME:"", PASSWORD:"", JWT_SECRET:"",
  SESSION_SECRET:"", VERCEL:"", VERCEL_ENV:"", VERCEL_TARGET_ENV:"",
  RAILWAY_ENVIRONMENT:"", DSA_DEMO:"", DOTENV_CONFIG_PATH:"/dev/null",
});
const image = process.env.FOUNDATION_JAVA_IMAGE;
if (image) {
  process.env.CAREER_WORKER_TOKEN = randomBytes(32).toString("hex");
  process.env.CAREER_RECEIPT_KEY = randomBytes(32).toString("hex");
}
const { default:app } = await import("../dist/api/index.js");
const { foundationSteps } = await import("../dist/api/learning/javaFoundations.js");
const { memoryPositions } = await import("../dist/api/learning/position.js");
const { inventory } = await import("../dist/api/learning/practiceCatalog.js");
const appServer = app.listen(0,"127.0.0.1");
await once(appServer,"listening");
const base = "http://127.0.0.1:"+appServer.address().port+"/";
const root = "#learn/topic/";
const folder = process.env.FOUNDATION_SHOTS;
if (folder) await mkdir(folder,{recursive:true});
async function waitSaved(page,hash) {
  let saved;
  for (let i=0;i<40;i++) {
    saved = (await (await page.request.get(base+"api/continuation")).json()).position?.hash;
    if (saved===hash) return;
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(saved,hash);
}
let browser;
let worker;
try {
  if (image) {
    worker = spawn(process.execPath,["dist/api/execution/worker.js"],{
      env:{HOME:process.env.HOME,PATH:process.env.PATH,CAREER_IMAGE:image,CAREER_WORKER_TOKEN:process.env.CAREER_WORKER_TOKEN},
      stdio:["ignore","pipe","inherit"],
    });
    await Promise.race([once(worker.stdout,"data"),once(worker,"exit").then(()=>{throw Error("Java worker failed");})]);
  }
  browser = await chromium.launch({channel:"chrome"});
  for (const width of [1366,390]) {
    memoryPositions.clear();
    const page = await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
    const exceptions = [];
    page.on("pageerror", error=>exceptions.push(error.message));
    page.setDefaultTimeout(8000);
    const shot = async name => {
      if (folder) await page.screenshot({path:`${folder}/${name}-${width}.png`,animations:"disabled"});
    };
    await page.goto(base+"#learn");
    await page.getByLabel("Username").fill("foundation-browser");
    await page.getByLabel("Password",{exact:true}).fill(password);
    await page.locator(".auth-form button").click();
    await page.getByRole("link",{name:/Start learning/i}).first().click();
    await page.getByRole("heading",{name:"Run your first Java program"}).waitFor();
    await shot("first-program");
    await page.getByRole("link",{name:"Try the coding exercise →",exact:true}).click();
    await page.getByRole("button",{name:/Code in Java · Print the first greeting/}).click();
    await page.locator(".java-work .cm-content").waitFor();
    assert.match(await page.locator(".java-work").innerText(),/Hello, Java!/);
    await shot("first-exercise");
    const editor = page.locator(".java-work .cm-content");
    await editor.click();
    await page.keyboard.press("ControlOrMeta+Home");
    const draft = "// Disposable beginner draft " + width;
    await page.keyboard.insertText(draft+"\n");
    await page.locator(".java-work").getByText("Saved",{exact:true}).waitFor();
    await waitSaved(page,root+"java:types/foundation-start");
    await page.reload();
    await page.getByRole("button",{name:/Code in Java · Print the first greeting/}).click();
    await editor.getByText(draft,{exact:true}).first().waitFor();
    if (image && width===1366) {
      const dialog = page.locator(".java-work");
      const submit = dialog.getByRole("button",{name:"Submit",exact:true});
      await submit.click();
      await dialog.locator("summary").filter({hasText:"Wrong answer"}).first().waitFor({timeout:20000});
      await editor.click();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.insertText('public class Main { public static void main(String[] args) { System.out.println("Hello, Java!"); } }');
      await submit.click();
      await dialog.locator("summary").filter({hasText:"Protected tests passed"}).first().waitFor({timeout:20000});
      const history = await (await page.request.get(base+"api/practice?question=java-foundations%401%2Ffirst-program")).json();
      assert.ok(history.history.some(row=>row.counted && row.outcome==="Protected tests passed"));
      console.log("Verified protected Java 21 submission and Practice Hub history");
    }
    await page.getByRole("button",{name:"Return to lesson",exact:true}).click();
    await page.getByRole("link",{name:/Continue to Read input/}).click();
    await waitSaved(page,root+"java:types/begin-values");
    await page.reload();
    await page.getByRole("heading",{name:"Read input and calculate a result"}).waitFor();
    await page.getByRole("link",{name:/Next topic/}).click();
    await page.getByRole("heading",{name:"Choose a branch"}).waitFor();
    await page.getByRole("link",{name:"Repeat work with loops",exact:true}).last().click();
    await page.getByText("Predict and step through the example",{exact:true}).click();
    await page.getByRole("button",{name:"Next step",exact:true}).click();
    await page.getByText("Step 1 of 7. total = 0",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Back one step",exact:true}).click();
    await page.getByLabel("Inclusive upper bound").selectOption("1");
    await page.getByRole("button",{name:"Next step",exact:true}).click();
    await page.getByText("Step 1 of 4. total = 0",{exact:true}).waitFor();
    await shot("loop-trace");
    await page.getByRole("button",{name:"Reset trace",exact:true}).click();
    for (const [topic, chapters] of Object.entries(foundationSteps)) {
      for (const [i,[id,title]] of chapters.entries()) {
        await page.goto(base+root+topic+(i ? "/begin-"+id : "/overview"));
        await page.getByRole("heading",{name:title,exact:true}).waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title);
      }
    }
    if (width === 390) {
      await page.getByRole("button",{name:/Syllabus/}).first().click();
      await page.getByRole("button",{name:/Close syllabus/i}).waitFor();
      await page.keyboard.press("Escape");
    }
    const item = inventory.get("java-foundations@1/text-analysis");
    await page.goto(base+item.route);
    await page.getByRole("button",{name:/Code in Java · Count and compare text/}).waitFor();
    await page.goto(base+root+"java:method-calls/transfer");
    await page.getByText(/without revealing the outcome|independent/i).first().waitFor();
    assert.deepEqual(exceptions,[]);
    if (width===1366) {
      const resume = root+"java:string-building/begin-objects";
      await page.evaluate(hash=>{location.hash=hash;},resume);
      await page.getByRole("heading",{name:"Create two independent objects"}).waitFor();
      await waitSaved(page,resume);
      const phone = await browser.newPage({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
      try {
        await phone.goto(base+"#learn");
        await phone.getByLabel("Username").fill("foundation-browser");
        await phone.getByLabel("Password",{exact:true}).fill(password);
        await phone.locator(".auth-form button").click();
        const resumeLink = phone.locator(`a.course-primary[href="${resume}"]`);
        await resumeLink.click({timeout:8000});
        await phone.getByRole("heading",{name:"Create two independent objects"}).waitFor({timeout:8000});
      } finally {
        await phone.close();
      }
    }
    await page.close();
  }
  console.log("Verified beginner lessons, reload, loop controls, coding launch, reference route, cross-device continuation and mobile syllabus.");
} finally {
  await browser?.close();
  if (worker && worker.exitCode===null) {
    const exited = once(worker,"exit");
    worker.kill();
    await exited;
  }
  await new Promise(resolve=>appServer.close(resolve));
}
