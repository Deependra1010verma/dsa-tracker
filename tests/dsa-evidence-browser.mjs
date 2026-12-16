import { destination } from "./fixtures/context-navigation.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test", USERNAME: "", PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  VERCEL: "", VERCEL_ENV: "", VERCEL_TARGET_ENV: "", RAILWAY_ENVIRONMENT: "", DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "", MONGODB_URI: "", DOTENV_CONFIG_PATH: "/dev/null",
  LOGIN_USERNAME: "dsa-evidence-browser", LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;

const graph = "Number of Islands";
const dp = "Unique Paths II";
const edge = "Boundary or edge-case failure";
const practice = (page) => page.getByRole("region", { name: "Practice attempts", exact: true });
const mistakes = (page) => practice(page).locator(".attempt-mistakes");
const overview = (page) => page.locator(".pilot-overview");
const saveLabel = (page) => mistakes(page).getByRole("button", { name: "Save mistake labels" });
const route = "**/api/problems/*/attempts";

async function signIn(page) {
  await page.getByLabel("Username").fill("dsa-evidence-browser");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator(".auth-form button").click();
  await page.getByLabel("Search problems").or(practice(page)).first().waitFor();
}
async function enter(page, title) {
  const search = page.getByLabel("Search problems");
  await search.or(practice(page)).first().waitFor();
  if (await practice(page).isVisible()) {
    await page.getByRole("heading", { name: title, exact: true }).first().waitFor();
    return;
  }
  await search.fill(title);
  await page.locator(".table-problem-row").filter({ has: page.getByText(title, { exact: true }) }).getByTitle("Open Problem Workspace").click();
  const detail = page.getByRole("button", { name: /Open Full Workspace/i });
  await detail.or(practice(page)).first().waitFor();
  if (await detail.isVisible()) await detail.click();
  await practice(page).waitFor();
}
async function openMistakes(page) {
  const panel = practice(page);
  const history = panel.getByText(/Attempt history \(1\)/);
  if (!(await panel.locator("details").first().evaluate((element) => element.open))) await history.click();
  const editor = mistakes(page);
  await editor.waitFor();
  if (!(await editor.evaluate((element) => element.open))) await editor.locator("summary").click();
  await editor.getByLabel("Evidence note (optional)").waitFor();
}
async function a11y(page, name, target) {
  await page.locator(target).scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (process.env.DSA_AXE_PATH) {
    await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(await page.evaluate(async (selector) => (await window.axe.run(selector)).violations
      .map(({ id, nodes }) => ({ id, selectors: nodes.map(({ target }) => target) })), target), []);
  }
  if (process.env.DSA_JAVA_SCREENSHOTS) {
    await page.locator(target).evaluate(el=>el.scrollIntoView({block:"start"}));
    await page.screenshot({ path: process.env.DSA_JAVA_SCREENSHOTS + "/" + name });
  }
}

try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 880 }, colorScheme: "light" });
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const page = await desktop.newPage();
  const phone = await mobile.newPage();
  const errors = [];
  for (const tab of [page, phone]) {
    tab.setDefaultTimeout(12_000);
    tab.on("pageerror", (error) => errors.push(error.message));
  }
  let summaryRequests = 0;
  page.on("request", (request) => { if (request.url().endsWith("/api/dsa-evidence/pilot")) summaryRequests++; });
  await page.goto(base);
  await page.getByLabel("Username").fill("dsa-evidence-browser");
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.locator(".auth-form button").click();
  await destination(page, "DSA", "Problems & roadmap");
  assert.equal(summaryRequests, 0);
  await overview(page).locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await overview(page).getByText(/0 of 16 available/).waitFor();
  assert.equal(summaryRequests, 1);
  await enter(page, graph);
  await practice(page).getByRole("button", { name: "Start attempt" }).click();
  await practice(page).getByLabel("Outcome", { exact: true }).selectOption("Solved independently");
  await practice(page).getByText("Add optional evidence").click();
  await practice(page).getByLabel("Pattern identification").selectOption("Recognized independently");
  await practice(page).getByLabel("Pattern you chose (optional)").fill("Component traversal");
  await practice(page).getByLabel("Implementation difficulty").selectOption("Needed rework");
  await practice(page).getByLabel("Edge-case handling").selectOption("Missed a case");
  await practice(page).getByLabel("Attempt confidence").selectOption("Low");
  await practice(page).getByLabel("Reflection (optional)").fill("I missed an isolated land cell.");
  await page.route(route, (route) => route.abort("internetdisconnected"));
  await practice(page).getByRole("button", { name: "Record outcome" }).click();
  await practice(page).getByRole("alert").waitFor();
  assert.equal(await practice(page).getByText("Attempt recorded.", { exact: true }).count(), 0);
  await page.unroute(route);
  await page.reload();
  await practice(page).waitFor();
  await practice(page).getByText("Add optional evidence").click();
  assert.equal(await practice(page).getByLabel("Reflection (optional)").inputValue(), "I missed an isolated land cell.");
  await practice(page).getByRole("button", { name: "Retry recording" }).click();
  await practice(page).getByText("Attempt recorded.", { exact: true }).waitFor();
  await openMistakes(page);
  await practice(page).getByText(/Hint count unknown/).waitFor();
  await practice(page).getByText("Reported pattern · Component traversal").waitFor();
  await mistakes(page).getByLabel(edge).focus();
  await page.keyboard.press("Space");
  await mistakes(page).getByLabel("Evidence note (optional)").fill("Need a test with a single isolated cell.");
  await saveLabel(page).click();
  await mistakes(page).getByText("Mistake labels saved.", { exact: true }).waitFor();
  await a11y(page, "pilot-graph-desktop.png", ".attempt-mistakes");

  await phone.goto(base+"/#dsa");
  await signIn(phone);
  await enter(phone, graph);
  await openMistakes(phone);
  await mistakes(phone).getByLabel("Incorrect graph traversal").check();
  await mistakes(phone).getByLabel("Evidence note (optional)").fill("Phone draft survives conflict.");
  await mistakes(page).getByLabel("Missing base case").check();
  await saveLabel(page).click();
  await mistakes(page).getByText("Mistake labels saved.", { exact: true }).waitFor();
  await saveLabel(phone).click();
  await mistakes(phone).getByText("Saved labels changed. Your draft is available for comparison.").waitFor();
  await phone.reload();
  await practice(phone).waitFor();
  await openMistakes(phone);
  await mistakes(phone).getByRole("button", { name: "Compare saved mistake labels" }).click();
  await mistakes(phone).getByText("Phone draft survives conflict.", { exact: true }).waitFor();
  await mistakes(phone).getByRole("button", { name: "Keep my mistake draft" }).click();
  await saveLabel(phone).click();
  await mistakes(phone).getByText("Mistake labels saved.", { exact: true }).waitFor();
  assert.equal(await mistakes(phone).getByLabel("Missing base case").isChecked(), false);
  await phone.getByRole("button", { name: "Back to list" }).click();
  await enter(phone, dp);
  const quickStart = performance.now();
  const quickSave = phone.waitForResponse((response) => response.url().endsWith("/attempts") && response.request().method() === "POST");
  await practice(phone).getByRole("button", { name: "Quick log" }).click();
  await practice(phone).getByText("Quick log · untimed", { exact: true }).waitFor();
  await practice(phone).getByLabel("Outcome", { exact: true }).selectOption("Solved after explanation");
  await practice(phone).getByRole("button", { name: "Record outcome" }).click();
  const quickReceipt = await quickSave;
  assert.equal(quickReceipt.status(), 200);
  const { attempt: untimed } = await quickReceipt.json();
  assert.equal(untimed.report.timing, "unrecorded");
  assert.equal(untimed.evidence[0].source, "learner");
  await practice(phone).getByText("Attempt recorded.", { exact: true }).waitFor();
  console.log("Quick log confirmed after three input actions in " + Math.round(performance.now() - quickStart) + " ms of automation.");
  await openMistakes(phone);
  await practice(phone).getByText(/Duration unrecorded · Learner reported · Hint count unknown/).waitFor();
  // Verify a real explicit workspace action while suppressing the external navigation in this local test.
  await phone.evaluate(() => document.addEventListener("click", (event) => {
    if (event.target.closest?.("a[target=_blank]")) event.preventDefault();
  }, { capture: true }));
  await phone.route("**/api/problems/*/attempts/*/evidence", (request) => request.abort("internetdisconnected"));
  await practice(phone).getByRole("link", { name: "Open external problem from this attempt" }).click();
  await practice(phone).getByRole("button", { name: "Retry link report" }).waitFor();
  assert.equal(await practice(phone).getByText("Link request recorded.", { exact: true }).count(), 0);
  await phone.unroute("**/api/problems/*/attempts/*/evidence");
  await practice(phone).getByRole("button", { name: "Retry link report" }).click();
  await practice(phone).getByText("Link request recorded.", { exact: true }).waitFor();
  await practice(phone).getByText(/CareerOS · practice link requested/).waitFor();
  await mistakes(phone).getByLabel(edge).check();
  await mistakes(phone).getByLabel("Evidence note (optional)").fill("Check a blocked starting cell first.");
  await mobile.clearCookies({ name: "dsa_session" });
  const expired = phone.waitForResponse((response) => response.url().endsWith("/mistakes") && response.status() === 401);
  await saveLabel(phone).click();
  await expired;
  await phone.getByText("Your session expired. Sign in again to continue.").waitFor();
  await signIn(phone);
  await practice(phone).waitFor();
  await phone.getByRole("heading", { name: dp, exact: true }).first().waitFor();
  await openMistakes(phone);
  assert.equal(await mistakes(phone).getByLabel("Evidence note (optional)").inputValue(), "Check a blocked starting cell first.");
  await mistakes(phone).getByRole("button", { name: "Retry mistake save" }).click();
  await mistakes(phone).getByText("Mistake labels saved.", { exact: true }).waitFor();
  await phone.getByRole("button", { name: "Back to list" }).click();
  await overview(phone).locator(":scope > summary").click();
  await overview(phone).getByText(/2 of 16 available/).waitFor();
  await overview(phone).getByLabel("Filter confirmed mistakes").selectOption("edge");
  await overview(phone).getByText(/was confirmed on 2 separate attempts/).waitFor();
  await a11y(phone, "pilot-overview-mobile.png", ".pilot-overview");
  await overview(phone).getByRole("button", { name: "Open suggested practice" }).click();
  await practice(phone).getByText("Solved after explanation", { exact: true }).waitFor();
  assert.equal(await phone.evaluate(() => document.activeElement?.tagName), "LI");
  // Reuse the same local workspace, mobile emulation, draft storage and auth flow for both challenge anchors.
  const lab = (tab) => tab.getByRole("region", { name: "Pattern and transfer lab" });
  const challenge = (tab) => tab.getByRole("region", { name: "Active DSA challenge" });
  async function reopenLab(tab) {
    const panel = overview(tab);
    await panel.locator("summary").first().waitFor();
    if (!(await panel.evaluate((element) => element.open))) await panel.locator("summary").first().click();
    const toggle = panel.getByText("Mastery evidence and pattern challenges", { exact: true });
    if (!(await toggle.evaluate((element) => element.parentElement.open))) await toggle.click();
    await lab(tab).waitFor();
  }
  for (const [tab, context, title, pattern, invariant, output] of [
    [page, desktop, "Course Schedule", "Topological ordering", /Freeze the ready set/, "3"],
    [phone, mobile, "Partition Equal Subset Sum", "0/1 knapsack reachability", /Update the capacity table from high/, "14"],
  ]) {
    await tab.getByRole("button", { name: "Back to list" }).click();
    await enter(tab, title);
    const source = practice(tab);
    await source.getByRole("button", { name: "Quick log" }).click();
    await source.getByLabel("Outcome", { exact: true }).selectOption("Solved independently");
    await source.getByRole("button", { name: "Record outcome" }).click();
    await source.getByText("Attempt recorded.", { exact: true }).waitFor();
    await tab.getByRole("button", { name: "Back to list" }).click();
    await reopenLab(tab);
    const receipt = tab.waitForResponse((response) => response.url().endsWith("/challenges") && response.request().method() === "POST");
    await lab(tab).getByRole("button", { name: "Start " + title + " challenge" }).click();
    const response = await receipt;
    const payload = await response.json();
    assert.equal(response.status(), 200, JSON.stringify(payload));
    assert.equal(payload.challenge.stage, "blind");
    try { await challenge(tab).getByRole("heading", { name: "Contextual pattern check" }).waitFor({ timeout: 4000 }); }
    catch (error) { throw new Error(JSON.stringify({ title, errors, text: await overview(tab).innerText() }), { cause: error }); }
    assert.equal(await challenge(tab).getByText("Expected approach", { exact: false }).count(), 0);
    assert.equal(await challenge(tab).getByText("C++ reference and edge cases", { exact: true }).count(), 0);
    const pick = challenge(tab).getByRole("radio", { name: pattern, exact: true });
    if (tab === page) { await pick.focus(); await tab.keyboard.press("Space"); }
    else await pick.check();
    await challenge(tab).getByLabel("Confidence before feedback (optional)").selectOption("confident");
    await challenge(tab).getByLabel("Your reasoning (optional, ungraded)").fill("Reasoning draft survives interruption.");
    if (tab === page) await tab.route("**/api/problems/*/challenges/*", (request) =>
      request.request().method() === "POST" ? request.abort("internetdisconnected") : request.continue());
    else await context.clearCookies({ name: "dsa_session" });
    await challenge(tab).getByRole("button", { name: "Submit pattern answer" }).click();
    if (tab === page) {
      await challenge(tab).getByRole("button", { name: "Retry challenge save" }).waitFor();
      await tab.unroute("**/api/problems/*/challenges/*");
      await tab.reload();
    } else {
      await tab.getByText("Your session expired. Sign in again to continue.").waitFor();
      await signIn(tab);
    }
    await reopenLab(tab);
    const blind = challenge(tab);
    await blind.getByLabel("Your reasoning (optional, ungraded)").waitFor();
    assert.equal(await blind.getByLabel("Your reasoning (optional, ungraded)").inputValue(), "Reasoning draft survives interruption.");
    await blind.getByRole("button", { name: "Retry challenge save" }).click();
    await challenge(tab).getByText(/Correct pattern choice/).waitFor();
    await challenge(tab).getByRole("button", { name: "Open transfer exercise" }).click();
    await challenge(tab).getByRole("heading", { name: "Transfer exercise" }).waitFor();
    assert.equal(await challenge(tab).getByText("C++ reference and edge cases", { exact: true }).count(), 0);
    if (tab === phone) {
      await challenge(tab).getByRole("button", { name: "Reveal solution for practice" }).click();
      await challenge(tab).getByText("C++ reference and edge cases", { exact: true }).waitFor();
    }
    await challenge(tab).getByRole("radio", { name: invariant }).check();
    await challenge(tab).getByLabel("Predicted integer output").fill(output);
    await challenge(tab).getByRole("button", { name: "Submit transfer answer" }).click();
    await challenge(tab).getByText(tab === page ? /Held-out objective evidence/ : /Practice evidence/).waitFor();
    await challenge(tab).getByText("C++ reference and edge cases", { exact: true }).click();
    await challenge(tab).getByLabel("C++ reference").waitFor();
    await a11y(tab, tab === page ? "challenge-graph-desktop.png" : "challenge-dp-mobile.png", ".dsa-challenge-lab");
  }
  for(const [tab,layout] of [[page,"desktop"],[phone,"mobile"]]){
    await tab.goto(base + "/#dsa");
    await tab.reload();
    const insights=tab.getByRole("region",{name:"DSA Intelligence overview"});
    await insights.getByText("Tracked occurrences").waitFor();
    await insights.getByText("Find my external practice problem",{exact:true}).click();
    await insights.getByLabel("Problem URL").fill("https://leetcode.com/problems/number-of-islands/description/?source=test");
    await insights.getByRole("button",{name:"Find catalog matches"}).click();
    assert.ok(await insights.getByRole("button",{name:/Number of Islands · set/}).first().waitFor().then(()=>true));
    const map=insights.getByText("Pattern knowledge map",{exact:true});
    await map.click();
    await insights.getByText("Browse sliding window",{exact:true}).click();
    await insights.locator(".dsa-map").getByRole("button",{name:/ · set/}).first().waitFor();
    await map.click();
    await insights.getByText("Recognition, retention and confidence",{exact:true}).click();
    await insights.getByText(/2 rated first-pass answers/).waitFor();
    await a11y(tab,"intelligence-"+layout+".png",".dsa-insights");
    await insights.getByRole("button",{name:"Open timed DSA interview"}).click();
    const lab=tab.getByRole("region",{name:"DSA Problem Solving interview lab"});
    await lab.getByRole("button",{name:"Start interview"}).click();
    await lab.getByLabel("Your response",{exact:true}).fill("First clarify the input bounds.");
    await lab.getByRole("button",{name:"Save answer"}).click();
    await lab.getByText(/1 saved ·/).waitFor();
    await tab.reload();
    await lab.getByRole("heading",{name:/Question [12] of 5/}).waitFor();
    await lab.getByLabel("Show timed checkpoints").check();
    await lab.getByText(/Suggested checkpoint/).waitFor();
    await a11y(tab,"interview-"+layout+".png",".interview-session");
    await lab.getByRole("button",{name:"Finish interview",exact:true}).click();
    await lab.getByRole("button",{name:"Complete interview"}).click();
    await lab.getByLabel("One thing to try next time").fill("Try an empty input before coding.");
    await lab.getByRole("button",{name:"Save reflection"}).click();
    await lab.getByText("Try an empty input before coding.",{exact:true}).waitFor();
    await tab.reload();
    await lab.getByText("Try an empty input before coding.",{exact:true}).waitFor();
  }
  await page.goto(base+"/#dsa");
  await page.reload();
  await enter(page,"Koko Eating Bananas");
  await practice(page).getByRole("button",{name:"Quick log"}).click();
  await practice(page).getByLabel("Outcome",{exact:true}).selectOption("Unsuccessful");
  await practice(page).getByRole("button",{name:"Record outcome"}).click();
  await practice(page).getByText("Attempt recorded.",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Back to list"}).click();
  await reopenLab(page);
  if(await challenge(page).isVisible())await lab(page).getByRole("button",{name:"Back to challenge overview"}).click();
  await lab(page).getByRole("button",{name:"Start Koko Eating Bananas challenge"}).click();
  await challenge(page).getByRole("radio",{name:"Binary search a monotone feasibility predicate"}).check();
  await challenge(page).getByRole("button",{name:"Submit pattern answer"}).click();
  await challenge(page).getByRole("button",{name:"Open transfer exercise"}).click();
  await challenge(page).getByRole("radio",{name:/Greedily fill days/}).check();
  await challenge(page).getByLabel("Predicted integer output").fill("5");
  await challenge(page).getByRole("button",{name:"Submit transfer answer"}).click();
  await challenge(page).getByText(/Held-out objective evidence/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Desktop and mobile passed pilot evidence, retry, refresh, conflict, session loss, filtering, linked follow-up and both challenge flows.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
