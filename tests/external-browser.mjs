// Run against a disposable replica after both builds.
import assert from "node:assert/strict";
import { rm, readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { Career } from "../src/api/career/model.ts";
import { TutorSession } from "../src/api/tutor/session.ts";
import { briefs } from "../src/api/career/external.ts";
import { journalFixture } from "./fixtures/growth.ts";
import {
  base,
  browser,
  dir,
  errors,
  launch,
  enter,
  click,
  visible,
  audit,
  read,
  scan,
  start,
  stop,
  width,
  uri,
} from "./fixtures/interview-browser.mjs";

async function privacy(p) {
  await scan(p);
  const data = JSON.stringify(await read(p, "discovery"));
  for (const b of Object.values(briefs))
    for (const text of [
      b.stem,
      b.change,
      b.comparison,
      b.changeHint,
      b.hint,
      b.repair,
      ...b.acceptance,
      ...b.options.flat(),
    ])
      assert.ok(!data.includes(text));
  assert.ok(!data.includes("local-check.txt"));
}
async function download(p, name) {
  const event = p.waitForEvent("download");
  await click(p, name);
  const text = await readFile(await (await event).path(), "utf8");
  assert.ok(!text.includes("PRIVATE") && !text.includes("local-check.txt"));
  return text;
}
try {
  assert.match(
    uri,
    /^mongodb:\/\/127\.0\.0\.1:\d+\/growth_browser_[a-f0-9]{32}$/,
  );
  const f = journalFixture();
  f.mix();
  const prior = f.add("defense", {
    op: "start",
    external: true,
    edition: 1,
    key: "spring:idempotency",
    minutes: 1,
    guided: false,
  });
  const past = f.add("defense", {
    op: "draft",
    round: prior,
    step: "first",
    choice: 0,
    text: "Historic draft",
    confidence: "Certain",
    help: false,
    base: "",
  });
  await mongoose.connect(uri);
  await Career.collection.insertOne(f.j);
  await TutorSession.collection.insertOne(f.rows.tutor[0]);
  await mongoose.disconnect();
  await start();
  let p = await launch();
  const field = (name) => p.getByLabel(name, { exact: true });
  const latest = async () => (await read(p, "career")).rounds.at(-1);
  assert.equal((await p.request.get(base + "/api/career")).status(), 401);
  await enter(p);
  await privacy(p);
  await visible(p, "Time elapsed. Unsubmitted work stays ungraded.");
  assert.equal((await latest()).decision.alternatives, undefined);
  assert.equal(
    await p.getByRole("button", { name: "Lock plan" }).isDisabled(),
    true,
  );
  await click(p, "Close expired round and reveal reference");
  await visible(p, "Last workspace draft");
  assert.equal((await latest()).defense.draft.version, past);
  await click(p, "Round setup");
  const key = "lld:reservation",
    b = briefs[key];
  const before = JSON.stringify(await read(p, "career"));
  assert.ok(!before.includes(b.stem));
  await audit(p, "external-setup");
  await field("External task").selectOption(key);
  const startBtn = p.getByRole("button", {
    name: "Start timed machine coding",
  });
  await startBtn.focus();
  await p.keyboard.press("Enter");
  await visible(p, b.stem);
  const r = await latest();
  assert.equal(Date.parse(r.end) - Date.parse(r.start), 90 * 60000);
  const file = await download(p, "Download coding brief");
  assert.ok(
    file.includes(b.stem) &&
      !file.includes(b.change) &&
      !file.includes(b.comparison),
  );
  await p.getByRole("radio").first().focus();
  await p.keyboard.press("Space");
  await field("Clarification, plan and edge cases").fill(
    "PRIVATE-TRACE. Test the same tick twice with a clock and a lock.",
  );
  await click(p, "Lock plan");
  await visible(p, "Implement and test outside CareerOS");
  assert.equal((await latest()).decision.prompt, undefined);
  await browser.route("https://vscode.dev/**", (route) => {
    assert.equal(route.request().url(), "https://vscode.dev/");
    assert.equal(route.request().headers().referer, undefined);
    return route.fulfill({
      contentType: "text/html",
      body: "Synthetic external editor",
    });
  });
  const tab = browser.waitForEvent("page");
  await p.getByText("Open external editor in new tab").click();
  const other = await tab;
  await visible(other, "Synthetic external editor");
  await other.close();
  await field("Implementation and test observations").fill(
    "First attempt failed the expiry boundary.",
  );
  await field("Local tests").selectOption("Tests failed");
  await field("Reported mistake").selectOption("boundary");
  await field("Project Studio reference").selectOption({ index: 1 });
  await p.getByLabel(/Private file name/).fill("local-check.txt");
  await click(p, "Save workspace draft");
  await visible(p, "Draft saved to workspace");
  await audit(p, "external-return");
  const peer = await browser.browser().newContext();
  const login = await peer.newPage();
  await enter(login);
  await visible(login, "Draft saved to workspace");
  await login
    .getByLabel("Implementation and test observations")
    .fill("Other device draft");
  await click(login, "Save workspace draft");
  await visible(login, "Draft saved to workspace");
  await field("Implementation and test observations").fill("My local changes");
  await click(p, "Save workspace draft");
  await click(p, "Discard request and compare saved state");
  await p
    .locator(".decision [role=alert]")
    .getByText(/Other device draft/)
    .waitFor();
  await click(p, "Keep device version");
  await peer.close();
  await click(p, "Save workspace draft");
  await visible(p, "Draft saved to workspace");
  const draft = (await latest()).defense.draft;
  assert.ok(draft.work.citation.version);
  await browser.close();
  await stop();
  await start();
  p = await launch();
  await enter(p);
  await visible(p, "Draft saved to workspace");
  assert.equal(
    await field("Project Studio reference").inputValue(),
    draft.work.citation.version,
  );
  assert.equal((await latest()).end, r.end);
  assert.equal(
    await field("Implementation and test observations").inputValue(),
    "My local changes",
  );
  const sent = [];
  await p.route("**/api/career", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    sent.push(route.request().postData());
    if (sent.length === 1) {
      assert.equal((await route.fetch()).status(), 200);
      return route.abort();
    }
    return route.continue();
  });
  await click(p, "Lock report and open change");
  await click(p, "Retry original request");
  await visible(p, b.change);
  assert.equal(sent.length, 2);
  assert.equal(sent[0], sent[1]);
  await p.unroute("**/api/career");
  const second = await download(p, "Download changed brief");
  assert.ok(second.includes(b.change) && !second.includes(b.comparison));
  await field("Changed implementation and regression tests").fill(
    "Check confirm then cancel, and reverse.",
  );
  await p.reload();
  await visible(p, "Device draft only");
  assert.match(
    await field("Changed implementation and regression tests").inputValue(),
    /reverse/,
  );
  await field("Local tests").selectOption("Tests passed");
  await click(p, "Lock changed report");
  await visible(p, "Finish and reveal debrief");
  const hidden = await latest();
  assert.ok(!hidden.decision.comparison && !hidden.decision.alternatives);
  await click(p, "Finish and reveal debrief");
  await visible(p, "External rehearsal debrief");
  const saved = await latest();
  assert.equal(saved.decision.comparison, b.comparison);
  assert.deepEqual(saved.defense.external.run.work, draft.work);
  assert.ok(saved.decision.debrief.pending);
  await audit(p, "external-debrief");
  await privacy(p);
  await p.locator(".decision").getByText("Concept evidence").click();
  await click(p, "Rehearse the changed constraint");
  await visible(p, "External rehearsal debrief");
  await field("Failure, trade-off and next test").fill(
    "Exercise token reuse against a replacement hold.",
  );
  await browser.setOffline(true);
  await click(p, "Save reflection");
  await visible(p, "Retry original request");
  await browser.setOffline(false);
  await click(p, "Retry original request");
  await visible(
    p,
    "Reflection · Exercise token reuse against a replacement hold.",
  );
  await click(p, "Round setup");
  await p.getByRole("button", { name: /Equipment holds.*Review/ }).click();
  await visible(
    p,
    "Reflection · Exercise token reuse against a replacement hold.",
  );
  assert.equal((await latest()).decision.debrief.pending, false);
  await click(p, "Round setup");
  await field("Guided external practice").check();
  await click(p, "Start timed online assessment");
  await visible(p, briefs["dsa:prefix"].stem);
  await p.getByRole("radio").last().check();
  await field("Clarification, plan and edge cases").fill(
    "Sort prefix totals and count pairs.",
  );
  await click(p, "Lock plan");
  await field("Implementation and test observations").fill(
    "I did not complete the baseline.",
  );
  await click(p, "Lock report and open change");
  await field("Changed implementation and regression tests").fill(
    "Outline the length filter with two pointers.",
  );
  await click(p, "Lock changed report");
  await click(p, "Finish and reveal debrief");
  await visible(p, "External rehearsal debrief");
  const oa = await latest();
  assert.ok(oa.defense.follow.assisted && oa.defense.external.run.assisted);
  assert.equal(oa.defense.follow.work.citation, null);
  await audit(p, "oa-debrief");
  await click(p, "Round setup");
  await click(p, "Start timed online assessment");
  await visible(p, briefs["dsa:prefix"].stem);
  assert.deepEqual((await latest()).prior, ["dsa:prefix"]);
  assert.deepEqual(errors, []);
  console.log(
    "External handoff, private reports, clock, receipt retry, revision, history, assisted OA and retake passed",
    width,
    browser.browser().version(),
  );
} catch (e) {
  const current = browser?.pages()?.[0];
  if (current)
    console.log(
      (
        await current
          .locator(".career-hub")
          .innerText({ timeout: 800 })
          .catch(() => "Outside Interview Lab")
      ).slice(-1300),
    );
  throw e;
} finally {
  await browser?.close();
  await stop();
  await mongoose.disconnect();
  await rm(dir, { recursive: true, force: true });
}
