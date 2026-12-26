import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import mongoose from "mongoose";
export async function fieldJourney({
  p,
  link,
  saved,
  shot,
  api,
  career,
  base,
  username,
  password,
  width,
  name,
}) {
  await link("Customer engagements · FDE").focus();
  await p.keyboard.press("Enter");
  await link("Start · Store stock reconciliation").waitFor();
  await shot("path");
  await link("Start · Store stock reconciliation").click();
  await p
    .getByRole("combobox", { name: "Session", exact: true })
    .selectOption("90");
  await saved("Meet the customer");
  const initial = (await career()).engagements.inventory.end;
  await saved("Which rows fail?");
  await saved("Who does what today?");
  await shot("discover");
  const box = p.locator(".fieldwork textarea");
  const answer =
    "Warehouse needs a safe retry for the same hold. Confirm impact and owner.";
  await p.context().setOffline(true);
  await box.fill(answer);
  await p.context().setOffline(false);
  await p.reload();
  assert.equal(await box.inputValue(), answer);
  await saved("Sync draft");
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const q = await browser.newPage({
      viewport: { width: width === 390 ? 1366 : 390, height: 850 },
    });
    await q.goto(base + "/#career/projects/fde/inventory");
    await q.getByLabel("Username", { exact: true }).fill(username);
    await q.getByLabel("Password", { exact: true }).fill(password);
    await q.locator(".auth-form button").click();
    const other = q.locator(".fieldwork textarea");
    assert.equal(await other.inputValue(), answer);
    await other.fill(answer + " Remote");
    await q.getByRole("button", { name: "Sync draft" }).click();
    await q.getByText(/Draft synced/).waitFor();
    await p.reload();
    assert.equal(await box.inputValue(), answer + " Remote");
  } finally {
    await browser.close();
  }
  assert.equal((await career()).engagements.inventory.end, initial);
  for (const [i, phase] of [
    "discover",
    "define",
    "design",
    "build",
    "test",
    "handle change",
    "demonstrate",
    "review",
  ].entries()) {
    const row = (await career()).field.find((x) => x.id === "inventory");
    assert.equal(!!row.change, i >= 5);
    assert.equal(!!row.comparison, i >= 6);
    assert.equal(row.transfer, undefined);
    if (i === 3) {
      await p.getByRole("radio").nth(1).check();
      await p.getByText("Implementation labs and evidence").click();
      await p
        .getByText(/Open SQL workspace/)
        .first()
        .waitFor();
      assert.equal(await p.locator(".fieldwork .coding-link").count(), 5);
      if (process.env.DELIVERY_UI) {
        await p.getByRole("button", { name: /Open browser lab/ }).click();
        const lab = p.locator(".java-work");
        await lab.getByText(/Connected delivery ·/).click();
        await lab.getByRole("button", { name: "Add project files" }).click();
        await lab.getByText("Saved", { exact: true }).waitFor();
        const files = (await api("code/ui-receipts")).source.files;
        assert.equal(files["Api.java"], "package api;\n");
        assert.equal(Object.keys(files).length, 8);
        if(width===1366){
          const second=await chromium.launch({channel:"chrome"})
          try{
            const remote=await second.newPage({viewport:{width:390,height:844}})
            await remote.goto(base+"/#career/projects/fde/inventory")
            await remote.getByLabel("Username",{exact:true}).fill(username)
            await remote.getByLabel("Password",{exact:true}).fill(password)
            await remote.locator(".auth-form button").click()
            await remote.getByText("Implementation labs and evidence").click()
            await remote.getByRole("button",{name:/Open browser lab/}).click()
            await remote.locator(".java-work").getByText(/your Spring service/).waitFor()
            const current=await remote.request.get(base+"/api/code/ui-receipts")
            assert.deepEqual((await current.json()).source.files,files)
            await remote.locator(".java-work").getByRole("combobox",{name:"Active browser file"}).selectOption("Runbook.md")
            await remote.locator(".java-work .cm-content").click()
            await remote.keyboard.insertText("Verify retry before dispatch.")
            await remote.locator(".java-work").getByText("Saved",{exact:true}).waitFor()
            assert.match((await api("code/ui-receipts")).source.files["Runbook.md"],/Verify retry/)
          }finally{await second.close()}
        }
        await lab
          .getByText(/Connected delivery ·/)
          .evaluate((x) => x.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: process.env.DSA_STUDIO_SHOTS + "/stack-" + width + ".png",
        });
        await lab.getByRole("button", { name: "Return to lesson" }).click();
      }
      await p.getByText("Implementation labs and evidence").click();
    }
    if (i === 5) await shot("change");
    if (i) await box.fill(phase + " • " + answer);
    await saved(
      [
        "Send recap",
        "Submit proposal",
        "Save design",
        "Submit build",
        "File incident report",
        "Submit revision",
        "Save demonstration",
        "Hand over project",
      ][i],
    );
  }
  assert.equal((await career()).engagements.inventory.notes.length, 8);
  const backup = await api("backup");
  assert.equal(mongoose.connection.name, name);
  const { Career } = await import("../dist/api/career/model.js");
  assert.equal((await Career.deleteOne({ _id: "career@1" })).deletedCount, 1);
  for (let i = 0; i < 2; i++) {
    const { token } = await api("backup/preview", { backup });
    await api("backup/apply", { backup, token });
    assert.deepEqual((await api("backup")).records, backup.records);
  }
  await p.reload();
  await p.getByText(/Independent transfer opens/).waitFor();
  console.log(
    width,
    "branches, offline, timer, bidirectional sync, 8 submissions, gates, v5 recovery",
  );
}
