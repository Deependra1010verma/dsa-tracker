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
    const p = await browser.newPage({
      viewport: { width, height: 860 },
      colorScheme: scheme,
      reducedMotion: "reduce",
      hasTouch: width < 900,
    });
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
    await p.getByRole("button", { name: "Search workspace" }).click();
    await p
      .getByLabel("Search learning material")
      .fill("db:conditional-update");
    await p
      .locator(".finder-results button")
      .filter({ hasText: "Concept" })
      .first()
      .click();
    await p.getByRole("button", { name: "Visual overview" }).click();
    await p.getByRole("button", { name: "Trace the result" }).click();
    await p.getByText("0 rows updated", { exact: true }).waitFor();
    if (shots) {
      await p.locator(".concept-case").scrollIntoViewIfNeeded();
      await p.screenshot({ path: shots + "/case-" + view + ".png" });
    }
    await p
      .getByRole("button", { name: "Quick Revision", exact: true })
      .click();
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
      .locator(".film-modes [aria-current=page]")
      .filter({ hasText: "Interview Mode" })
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
    await p.locator(".home-strip a[href*=conditional-update]").waitFor();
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
        await p
          .getByRole("button", { name: "Visual overview", exact: true })
          .click();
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
    await p.getByRole("button",{name:"Play film",exact:true}).click();
    await supplemental.click();
    await p.getByRole("button",{name:/^(Resume film|Play film)$/}).waitFor();
    const timeline=p.getByRole("slider",{name:"Playback position"});
    const stoppedAt=await timeline.inputValue();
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
    assert.equal(await timeline.inputValue(),stoppedAt);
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
    assert.deepEqual(errors, []);
    await p.close();
  }
  console.log(
    "Three viewport journeys passed Home action, curriculum search, case walkthrough, revision, interview deep link, pattern-to-occurrence navigation, continuation, backup dialog and module inspection.",
  );
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
