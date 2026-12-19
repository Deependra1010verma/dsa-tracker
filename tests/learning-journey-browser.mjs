import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
const port = process.env.DSA_TEST_MONGO_PORT;
if (port) assert.match(port, /^[1-9]\d{0,4}$/);
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: port ? "mongodb://127.0.0.1:" + port + "/batch49b_" + randomUUID().replaceAll("-","") : "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "journey-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
const topic = "#theory/java/java:equality";
const practice = "#learn/lesson/java-equality@1/Practice/collision-invoices/2";
let browser;
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  for (const width of [1366,390]) {
    const phone = width === 390;
    const p = await browser.newPage({viewport: {width,height:844}, hasTouch:phone, isMobile:phone});
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", error => errors.push(error.message));
    const reads = [];
    p.on("request", r => { if (r.url().includes("/api/learning/journey/")) reads.push(r.method()); });
    const press = target => phone ? target.tap() : target.click();
    const button = name => p.getByRole("button", {name, exact:true});
    const guide = p.locator(".topic-guide");
    const resume = async (hash, home = false) => {
      await p.goto(base + (home ? "#home" : "#theory/curriculum"));
      const link = p.locator((home ? "" : ".curriculum-resume ") + 'a[href="' + hash + '"]').first();
      await press(link);
      await p.waitForURL(base + hash);
    };
    const api = base + "api/learning/journey/";
    assert.equal((await p.request.get(api + "java")).status(), 401);
    await p.goto(base + "#theory/curriculum");
    await p.getByLabel("Username").fill("journey-browser");
    await p.getByLabel("Password", {exact:true}).fill(password);
    await p.locator(".auth-form button").click();
    await p.getByRole("searchbox").fill("hash keys");
    await press(p.locator('.curriculum-results a[href="' + topic + '"]'));
    await press(button("Trace lab"));
    const chapter = p.getByLabel("Chapter", {exact:true});
    await chapter.selectOption("2");
    assert.deepEqual(reads, []);
    await press(guide.locator("summary"));
    const remaining = phone ? 6 : 7;
    await guide.getByText(new RegExp(remaining + " required steps remaining")).waitFor();
    assert.equal((await p.request.get(api + "invalid")).status(), 404);
    const status = await p.request.get(api + "java");
    assert.match(status.headers()["cache-control"], /no-store/);
    assert.doesNotMatch(await status.text(), /"(first|prompt|answer|review|mechanism|prediction|explanation)":/);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.DSA_AXE_PATH) {
      await p.addScriptTag({path:process.env.DSA_AXE_PATH});
      assert.deepEqual(await p.evaluate(async () => (await window.axe.run(".topic-guide")).violations
        .map(v => [v.id,v.nodes.map(n => n.target)])), []);
    }
    await press(guide.locator('p a[href="#theory/java/java:collections"]'));
    await p.waitForURL(base + "#theory/java/java:collections/reference");
    await press(button("Quick Revision"));
    await resume(topic + "/trace");
    assert.equal(await chapter.inputValue(), "2");
    await press(button("Try unseen case"));
    const reason = p.locator(".pilot-lab textarea");
    assert.equal(await reason.inputValue(), "");
    await reason.fill("Synthetic reasoning " + width);
    await p.reload();
    assert.equal(await reason.inputValue(), "Synthetic reasoning " + width);
    await resume(topic + "/transfer", true);
    assert.equal(await reason.inputValue(), "Synthetic reasoning " + width);
    await press(guide.locator("summary"));
    await press(guide.getByRole("link",{name:"Repair a missing lookup", exact:true}));
    const options = p.locator(".java-options label");
    await options.first().waitFor();
    assert.ok(await options.evaluateAll(rows => rows.every(row => row.scrollWidth <= row.clientWidth + 1)));
    await p.getByLabel("Exercise",{exact:true}).selectOption("collision-invoices");
    await p.getByLabel("Exercise seed").selectOption("2");
    const draft = p.getByLabel("Predicted output");
    await draft.fill("Synthetic answer " + width);
    await p.reload();
    assert.equal(await draft.inputValue(), "Synthetic answer " + width);
    await resume(practice);
    assert.equal(await draft.inputValue(), "Synthetic answer " + width);
    assert.equal(await p.getByLabel("Exercise",{exact:true}).inputValue(),"collision-invoices");
    assert.equal(await p.getByLabel("Exercise seed").inputValue(),"2");
    await press(button("Check answer"));
    await p.getByText("Incorrect · Saved attempt", {exact:true}).waitFor();
    await press(p.getByRole("link", {name:"HashMap study steps"}));
    await press(guide.locator("summary"));
    await guide.getByText(/Practiced · 6 required steps remaining/).waitFor();
    await press(guide.getByRole("link", {name:"Open the timed Collections bank"}));
    await p.getByRole("heading", {name:"Set up an interview"}).waitFor();
    await p.reload();
    await p.getByRole("heading", {name:"Set up an interview"}).waitFor();
    if (phone) {
      await p.goto(base + topic + "/transfer");
      await press(guide.locator("summary"));
      await guide.getByText(/Practiced · 6 required steps remaining/).waitFor();
      for (const name of ["Predict the outcome","Which mechanism fits?","Confidence before feedback"])
        await p.getByRole("group",{name, exact:true}).getByRole("radio").first().check();
      await p.getByLabel("I used help or had seen this solution").check();
      await press(button("Save first response & compare"));
      await guide.getByText(/first check used help/).waitFor();
      const result = (await (await p.request.get(api + "java")).json()).summaries["java:equality"];
      assert.equal(result.initial,"assisted");
      assert.equal(result.independentlyAssessed,false);
      assert.ok(result.remaining.includes("check"));
      if (!port) {
        // Only the synthetic in-process first answer is advanced past the due boundary.
        const { memoryTheory } = await import("../dist/api/theory/progress.js");
        const first = memoryTheory.get("flow.keys@1").pilot.initial;
        first.at = new Date(Date.now() - 8 * 86400000).toISOString();
        await p.reload();
        await press(button("Open seven-day follow-up"));
        assert.equal(await reason.inputValue(), "");
        await reason.fill("Changed case draft");
        await resume(topic + "/transfer/delayed");
        assert.equal(await reason.inputValue(), "Changed case draft");
        await press(button("First case"));
        await press(button("Review first response"));
        assert.equal(await p.locator(".pilot-lab blockquote").innerText(), "Synthetic reasoning " + width);
        assert.equal(memoryTheory.get("flow.keys@1").pilot.delayed, undefined);
      }
    }
    assert.ok(reads.every(m => m === "GET"));
    assert.deepEqual(errors, []);
    console.log("Passed device resume, references, isolated drafts and confirmed HashMap practice at", width);
    await p.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  if (port) await (await import("mongoose")).default.disconnect();
}
