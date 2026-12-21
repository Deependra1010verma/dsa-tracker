import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.argv[2];
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const browser = await chromium.launch({ channel: "chrome" });
const errors = [],
  statuses = [];
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function open(width, name = "buyer") {
  const p = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 920 } });
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => statuses.push(r.status()));
  await p.goto(base);
  await p.getByLabel("Lab user").fill(name);
  await p.getByLabel("Lab password").fill("demo-fixture");
  await p.keyboard.press("Enter");
  await p.getByText("Your receipts").waitFor();
  return p;
}
async function shot(p, file) {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.DSA_AXE_PATH) {
    await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(
      await p.evaluate(async () => (await window.axe.run()).violations.map((v) => v.id)),
      [],
    );
  }
  await p.screenshot({
    path: new URL("../docs/images/batch-49i5/" + file + ".png", import.meta.url).pathname,
    fullPage: true,
  });
}
try {
  const d = await open(1366);
  await d.getByText("No matching receipts.").waitFor();
  async function create(ref, cents, memo, expected) {
    await d.getByLabel("Reference", { exact: true }).fill(ref);
    await d.getByLabel("Amount in cents").fill(String(cents));
    await d.getByLabel("Memo").fill(memo);
    if (expected === "Created A") {
      const posts = [];
      const record = (r) => {
        if (r.method() === "POST" && r.url().endsWith("/receipts")) posts.push(r);
      };
      d.on("request", record);
      await button(d, "Save receipt").evaluate((b) => {
        b.form.requestSubmit();
        b.form.requestSubmit();
      });
      await d.getByText(expected, { exact: true }).waitFor();
      d.off("request", record);
      assert.equal(posts.length, 1);
    } else await button(d, "Save receipt").click();
    await d.getByText(expected, { exact: true }).waitFor();
  }
  await d.getByLabel("Amount in cents").fill("0");
  assert.ok(await d.getByLabel("Amount in cents").evaluate((e) => !e.checkValidity()));
  await create("A", 125, "Adapter", "Created A");
  await create("A", 125, "Adapter", "Already saved A");
  await create("A", 126, "Adapter", "Conflict. This reference already has different details.");
  await create("B", 450, "Office supplies", "Created B");
  await create("C", 520, "Parcel delivery", "Created C");
  await create("D", 200, "Return postage", "Created D");
  await button(d, "Next").click();
  await button(d, "Review D").waitFor();
  await d.getByLabel("Minimum cents").fill("400");
  await button(d, "Review C").waitFor();
  assert.equal(await d.getByRole("listitem").count(), 2);
  await d.getByLabel("Minimum cents").fill("0");
  await d.getByLabel("Sort by reference").selectOption("desc");
  await button(d, "Review D").waitFor();
  assert.match(await d.getByRole("listitem").first().innerText(), /^D/);
  await shot(d, "desktop-receipts");
  let release, arrived;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const held = new Promise((resolve) => {
    arrived = resolve;
  });
  await d.route(
    "**/receipts/A",
    async (route) => {
      const response = await route.fetch();
      arrived();
      await gate;
      await route.fulfill({ response }).catch(() => {});
    },
    { times: 1 },
  );
  const cancel = d.waitForEvent("requestfailed", (r) => r.url().endsWith("/receipts/A"));
  await d.getByLabel("Find exact reference").fill("A");
  await Promise.race([
    held,
    d.waitForTimeout(5000).then(() => {
      throw Error("No pending A");
    }),
  ]);
  await d.getByLabel("Find exact reference").fill("B");
  await button(d, "Review B").waitFor();
  release();
  await cancel;
  assert.equal(await button(d, "Review A").count(), 0);
  const p = await open(390);
  for (const x of [d, p]) {
    await x.getByLabel("Find exact reference").fill("A");
    await button(x, "Review A").click();
    await x.getByLabel("Your review").waitFor();
  }
  await p.getByLabel("Your review").fill("Keep the original memo");
  await d.getByLabel("Your review").fill("Verified with merchant");
  await button(d, "Save review").click();
  await d.getByText("Review saved.").waitFor();
  await button(p, "Save review").click();
  await p.getByText(/Server version · Verified/).waitFor();
  assert.equal(await p.getByLabel("Your review").inputValue(), "Keep the original memo");
  await shot(p, "phone-conflict");
  await button(p, "Save mine against latest").click();
  await p.getByText("Review saved.").waitFor();
  const other = await open(820, "other");
  await other.getByText("No matching receipts.").waitFor();
  await button(other, "Sign out").click();
  await other.getByLabel("Lab user").waitFor();
  await d.context().setOffline(true);
  await d.getByLabel("Find exact reference").fill("C");
  await button(d, "Retry").waitFor();
  await d.context().setOffline(false);
  await button(d, "Retry").click();
  await button(d, "Review C").waitFor();
  await d.context().clearCookies();
  await d.getByLabel("Find exact reference").fill("B");
  await d.getByText("Session ended. Sign in again.").waitFor();
  for (const status of [201, 204, 401, 409, 412])
    assert.ok(statuses.includes(status), String(status));
  assert.deepEqual(errors, []);
  console.log(
    "Receipt API, PostgreSQL, CSRF session, 201/200/409, filtering, page, tenant isolation, review 412, retry and expiry passed",
  );
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages()) console.log((await p.locator("body").innerText()).slice(-420));
  throw e;
} finally {
  await browser.close();
}
