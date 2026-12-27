import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { once } from "node:events";
Object.assign(process.env, {
  NODE_ENV: "development",
  DSA_DEMO: "1",
  DOTENV_CONFIG_PATH: "/dev/null",
  MONGODB_URI: "",
  PREVIEW_MONGODB_URI: "",
  VERCEL: "",
  VERCEL_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  LOGIN_USERNAME: "",
  LOGIN_PASSWORD: "",
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "chrome" });
const shots = process.env.DSA_PRODUCT_SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });
try {
  for (const [view, width, scheme] of [
    ["desktop", 1366, "light"],
    ["tablet", 820, "light"],
    ["mobile", 390, "dark"],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 860 },
      colorScheme: scheme,
      reducedMotion: "reduce",
      hasTouch: width < 900,
    });
    const p = await context.newPage();
    const errors = [],
      requests = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => requests.push(r.url()));
    const shot = async (name, selector) => {
      const root = p.locator(selector).first();
      await root.waitFor();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        view + " " + name + " reflow",
      );
      if (process.env.DSA_AXE_PATH) {
        await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
        const findings = await p.evaluate(
          async (sel) =>
            (await window.axe.run(sel)).violations.map((x) => [
              x.id,
              x.nodes.map((n) => n.target),
            ]),
          selector,
        );
        assert.deepEqual(
          findings,
          [],
          view + " " + name + " accessibility " + JSON.stringify(findings),
        );
      }
      if (shots)
        await p.screenshot({
          path: shots + "/after-" + name + "-" + view + ".png",
          animations: "disabled",
        });
    };
    if (view === "desktop") {
      const interrupted = await context.newPage();
      await interrupted.route("**/assets/Workspace-*.js",route=>route.abort());
      await interrupted.goto(base);
      await interrupted.getByRole("button",{name:"Open Demo Workspace"}).click();
      await interrupted.getByText(/Could not open the workspace/).waitFor();
      await interrupted.unroute("**/assets/Workspace-*.js");
      await interrupted.getByRole("button",{name:"Reload",exact:true}).click();
      await interrupted.locator(".home-feature").waitFor();
      await interrupted.close();
      await context.clearCookies();
    }
    await p.goto(base);
    await p.getByRole("button", { name: "Open Demo Workspace" }).click();
    const start = performance.now();
    await p.locator(".home-feature").waitFor();
    console.log(
      view,
      "post-login Home ms",
      Math.round(performance.now() - start),
    );
    assert.ok(
      !requests.some((u) =>
        /WorkspaceStudio-|DatabasePath-|StudyTutor-|\/api\/discovery/.test(u),
      ),
    );
    await shot("home", ".learning-home");
    await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      view + " Home 200% font reflow",
    );
    await p.evaluate(() =>
      document.documentElement.style.removeProperty("font-size"),
    );
    const trigger = p.getByRole("button", { name: "Search workspace" });
    await trigger.focus();
    await p.keyboard.press("Control+k");
    await p.getByLabel("Search learning material").waitFor();
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Escape");
    assert.ok(await trigger.evaluate((el) => el === document.activeElement));
    await p.getByRole("button", { name: "Open activity" }).click();
    await p.locator(".learning-home").waitFor({ state: "detached" });
    // Today's recommendation may change. Open a specific chapter before testing reference detours.
    const javaChapter="#learn/topic/java:types/begin-values";
    await p.goto(base + "/" + javaChapter);
    await p.locator(".foundation-lesson").waitFor();
    await p.getByRole("button", { name: "Search workspace" }).click();
    await p
      .getByLabel("Search learning material")
      .fill("db:conditional-update");
    await p
      .locator(".finder-results button")
      .filter({ hasText: "Concept" })
      .first()
      .click();
    await p.locator(".course-activities").getByRole("link",{name:"Explanation"}).click();
    await p.getByRole("button", { name: "Trace the result" }).click();
    await p.getByText("0 rows updated", { exact: true }).waitFor();
    if (shots) {
      await p.locator(".concept-case").scrollIntoViewIfNeeded();
      await p.screenshot({ path: shots + "/case-" + view + ".png" });
    }
    await p.locator(".course-sections").getByRole("link",{name:"Revision",exact:true}).click();
    await p.locator(".film-sheet").waitFor();
    await p.getByRole("button", { name: "Search workspace" }).focus();
    await p.keyboard.press("Control+k");
    const search = p.getByLabel("Search learning material");
    await search.fill("db:conditional-update interview");
    await p
      .locator(".finder-results button")
      .filter({ hasText: "Interview prompt" })
      .click();
    await p
      .locator(".course-activities [aria-current=step]")
      .filter({ hasText: "Interview" })
      .waitFor();
    await p.keyboard.press("Control+k");
    await search.fill("knapsack");
    await p
      .locator(".finder-results button")
      .filter({ hasText: "Pattern family" })
      .click();
    await p.locator(".finder-results button").first().click();
    await p.locator(".workspace-finder").waitFor({ state: "detached" });
    await p.goto(base + "/#home");
    // Finder opens a reference while Learn retains the exact chapter.
    await p.locator(`.home-strip a[href="${javaChapter}"]`).first().waitFor();
    await p.keyboard.press("Control+k");
    await p
      .locator(".workspace-finder [role=status]")
      .filter({ hasText: "matches" })
      .waitFor();
    const queryStart = performance.now();
    await search.fill("behavior:conflict");
    const promptResult = p
      .locator(".finder-results button")
      .filter({ hasText: "Describe a disagreement" });
    await promptResult.waitFor();
    console.log(
      view,
      "public prompt search ms",
      Math.round(performance.now() - queryStart),
    );
    await promptResult.click();
    await p.getByRole("button", { name: "Start this question" }).click();
    await p.getByRole("heading", { name: /Describe a disagreement/ }).waitFor();
    await p.getByRole("button", { name: "Focus on response" }).click();
    await p.keyboard.press("Escape");
    await p.getByRole("button", { name: "Focus on response" }).waitFor();
    if (view === "desktop") {
      for (const [id, result] of [
        ["java:reference-copy", "caller → [A, B]"],
        ["oop:dispatch", "EmailReceipt.send()"],
        ["hibernate:n-plus-one", "1 + 8 = 9 queries"],
        ["os:faults", "Translation can proceed"],
        ["net:dns-cache", "40 s of TTL remain"],
        ["spring:transactions", "Inner call stays on the target"],
        ["lld:value-objects", "Reject the currency mismatch"],
        ["hld:queues", "Job 42 may arrive again"],
        ["devops:ci", "Staging uses the same bytes"],
      ]) {
        const area = id.split(":")[0];
        await p.goto(
          base + "/#theory/" + (area === "oop" ? "java" : area) + "/" + id,
        );
        await p.getByRole("button", { name: "Visual overview", exact: true })
          .or(p.locator(".course-activities").getByRole("link",{name:"Explanation"})).first().click();
        const experiment = p.locator(".concept-case");
        await experiment
          .getByRole("button", { name: "Trace the result" })
          .click();
        await experiment.getByText(result, { exact: true }).waitFor();
      }
      const measured = await p.evaluate(async () => {
        const out = {};
        for (const path of ["/api/career/home", "/api/discovery"]) {
          const samples = [];
          let bytes = 0;
          for (let i = 0; i < 6; i++) {
            const start = performance.now();
            const r = await fetch(path);
            bytes = (await r.arrayBuffer()).byteLength;
            samples.push(performance.now() - start);
          }
          out[path] = {
            bytes,
            warmMedianMs: samples.slice(1).sort((a, b) => a - b)[2],
          };
        }
        return out;
      });
      console.log("Demo read measurements", JSON.stringify(measured));
    }
    await p.goto(base + "/#theory/isolation/watch");
    const supplemental = p.getByRole("button", {
      name: "Open supplemental video",
    });
    await supplemental.waitFor();
    assert.ok(
      !requests.some(
        (u) => u.includes("snapshot-replay") && u.includes(".mp4"),
      ),
    );
    await p.getByRole("button", { name: "Play film", exact: true }).click();
    await supplemental.click();
    await p
      .getByRole("button", { name: /^(Resume film|Play film)$/ })
      .waitFor();
    const timeline = p.getByRole("slider", { name: "Playback position" });
    const stoppedAt = await timeline.inputValue();
    const video = p.locator(".film-script video");
    await video.waitFor();
    const media = await video.evaluate(async (el) => {
      await el.play();
      el.currentTime = 9;
      await new Promise((resolve) =>
        el.addEventListener("seeked", resolve, { once: true }),
      );
      el.pause();
      return {
        duration: el.duration,
        width: el.videoWidth,
        height: el.videoHeight,
        cues: el.textTracks[0].cues?.length,
      };
    });
    assert.equal(await timeline.inputValue(), stoppedAt);
    assert.deepEqual(media, { duration: 16, width: 840, height: 420, cues: 4 });
    if (shots) {
      await video.scrollIntoViewIfNeeded();
      await p.screenshot({ path: shots + "/snapshot-replay-" + view + ".png" });
    }
    await p.getByRole("button", { name: "Close supplemental video" }).click();
    if (view === "desktop") {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await p.goto(base + "/#theory/indexes/watch");
      await p.getByRole("button", { name: "Play film", exact: true }).click();
      const frames = await p.evaluate(async () => {
        const times = [];
        await new Promise((resolve) => {
          const frame = (t) => {
            times.push(t);
            if (times.length < 61) requestAnimationFrame(frame);
            else resolve();
          };
          requestAnimationFrame(frame);
        });
        return times
          .slice(1)
          .map((t, i) => t - times[i])
          .sort((a, b) => a - b);
      });
      console.log(
        "Index animation 60 frame intervals ms",
        JSON.stringify({ median: frames[30], p95: frames[56] }),
      );
      await p.getByRole("button", { name: "Pause film", exact: true }).click();
      await p.emulateMedia({ reducedMotion: "reduce" });
    }
    await p.goto(base + "/#settings");
    await p
      .getByRole("button", { name: "Backup and restore", exact: true })
      .click();
    await p.getByRole("dialog", { name: "Backup and restore" }).waitFor();
    await p.keyboard.press("Escape");
    await p.getByRole("dialog").waitFor({ state: "detached" });
    for (const [id, hash, selector] of [
      ["theory", "theory", ".theory-catalog"],
      ["interview", "career/interviews", ".career-hub"],
      ["planner", "career/planner", ".career-hub"],
      ["tutor", "tutor", ".tutor"],
    ]) {
      await p.goto(base + "/#" + hash);
      await p.locator(selector).waitFor();
      if (hash.startsWith("career")) await p.locator(".career-lead").waitFor();
      if (hash === "tutor") await p.locator(".tutor-next").waitFor();
      await shot(id, selector);
    }
    await p.goto(base + "/#home");
    const plan = p.locator(".personal-practice");
    const action = (name) => plan.getByRole("button", { name, exact: true });
    await plan.locator("summary").click();
    await plan.getByLabel("Target solves").fill("12");
    await action("Save target").click();
    await plan.locator("summary").filter({ hasText: "/12" }).waitFor();
    const month = await plan.getByLabel("Study month").inputValue();
    await plan.getByLabel("Study month").fill("2031-03");
    await plan.getByLabel("Target solves").fill("24");
    await action("Save target").click();
    await plan.locator("summary").filter({ hasText: "/24" }).waitFor();
    await plan.getByLabel("Saved targets").selectOption(month);
    assert.equal(await plan.getByLabel("Target solves").inputValue(), "12");
    await plan.getByLabel("New collection").fill("Weekend drills");
    await action("Create collection").click();
    const add = plan.getByRole("button", { name: /^Add / }).first();
    await add.click();
    await plan.locator("li").waitFor();
    await add.click();
    await plan.locator("li").nth(1).waitFor();
    await shot("practice", ".personal-practice");
    const file = p.waitForEvent("download");
    await action("Export private plan").click();
    const data = JSON.parse(
      await (await file).createReadStream().then(async (stream) => {
        let text = "";
        for await (const chunk of stream) text += chunk;
        return text;
      }),
    );
    assert.equal(data.collections[0].ids.length, 2);
    assert.equal(data.targets[month], 12);
    assert.equal(data.targets["2031-03"], 24);
    data.collections[0].ids.unshift("archived");
    await p.reload();
    await plan.locator("summary").filter({ hasText: "/12" }).click();
    await plan.getByLabel("Restore private plan").setInputFiles({
      name: "restore.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await action("Confirm replacement").click();
    await plan.getByText(/Unavailable · archived/).waitFor();
    if (view === "desktop") {
      const sibling = await p.context().newPage();
      await sibling.goto(base + "/#home");
      const peer = sibling.locator(".personal-practice");
      await peer.locator("summary").click();
      await plan.getByLabel("Target solves").fill("13");
      await action("Save target").click();
      await plan.locator("summary").filter({ hasText: "/13" }).waitFor();
      await peer.getByLabel("Target solves").fill("14");
      await peer.getByRole("button", { name: "Save target" }).click();
      await peer.getByText(/Another tab changed/).waitFor();
      await peer.getByRole("button", { name: "Reload saved plan" }).click();
      assert.equal(await peer.getByLabel("Target solves").inputValue(), "13");
      await sibling.close();
    }
    await p.goto(base + "/#settings");
    await p
      .getByRole("button", { name: "Backup and restore", exact: true })
      .click();
    const dialog = p.getByRole("dialog", { name: "Backup and restore" });
    const include = dialog.getByLabel(
      "Include monthly targets and collections",
    );
    assert.equal(await include.isChecked(), false);
    await include.check();
    await shot("backup",'.gnote-modal-backdrop [role="dialog"]');
    const downloading = p.waitForEvent("download");
    await dialog
      .getByRole("button", { name: "Download workspace backup" })
      .click();
    const backup = await downloading;
    const chunks = [];
    for await (const chunk of await backup.createReadStream())
      chunks.push(chunk);
    const buffer = Buffer.concat(chunks);
    const snapshot = JSON.parse(buffer.toString());
    const key = "personal-practice:" + data.set;
    assert.ok(snapshot.features.includes("device-practice-plans-v1"));
    const saved = snapshot.devicePreferences[key];
    assert.deepEqual(JSON.parse(saved).collections, data.collections);
    // Only remove the verified synthetic preference in this isolated browser.
    const slot = await p.evaluate(
      ([key, saved]) => {
        const slot = Object.keys(localStorage).find(
          (k) => k.endsWith(":" + key) && localStorage.getItem(k) === saved,
        );
        if (slot) localStorage.removeItem(slot);
        return slot;
      },
      [key, saved],
    );
    assert.ok(slot);
    const newer = JSON.parse(saved);
    newer.targets[month] = 37;
    const changed = JSON.stringify(newer);
    for (let pass = 0; pass < 3; pass++) {
      await dialog
        .getByLabel("Preview a workspace backup")
        .setInputFiles({
          name: "v5.json",
          mimeType: "application/json",
          buffer,
        });
      await dialog.getByText(/This backup includes personal plans/).waitFor();
      // A second tab can save a different target after preview but before apply.
      if (pass === 2)
        await p.evaluate(([k, v]) => localStorage.setItem(k, v), [slot, changed]);
      await dialog.getByRole("button", { name: "Confirm restore" }).click();
      await dialog.getByText(/Restore completed/).waitFor();
      assert.equal(
        await p.evaluate((k) => localStorage.getItem(k), slot),
        pass === 2 ? changed : saved,
      );
    }
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
    await p.keyboard.press("Escape");
    await dialog.waitFor({state:"detached"});
    await p.goto(base + "/#home");
    await plan.locator("summary").click();
    await plan.getByText(/Unavailable · archived/).waitFor();
    await action("Start collection").click();
    await p
      .locator(".problem-workspace .workspace-nav-meta")
      .filter({ hasText: /[12] \/ 2/ })
      .waitFor();
    const pos = p.locator(".problem-workspace .workspace-nav-meta");
    const first = (await pos.innerText()).includes("1 /");
    await p
      .locator(".problem-workspace")
      .getByRole("button", { name: first ? "Next" : "Previous", exact: true })
      .click();
    await pos.filter({ hasText: first ? "2 / 2" : "1 / 2" }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(
    "Three viewport journeys passed Home action, curriculum search, case walkthrough, revision, interview deep link, pattern-to-occurrence navigation, continuation, backup dialog and module inspection.",
  );
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
