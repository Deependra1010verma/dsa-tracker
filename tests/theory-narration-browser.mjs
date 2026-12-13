import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  configFile: "scripts/theory-vite.mjs",
  preview: { host: "127.0.0.1", port: 0 },
});
const base =
  "http://127.0.0.1:" + server.httpServer.address().port + "/?episode=journey";
let browser;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const shots = process.env.THEORY_SCREENSHOTS;
  if (shots) await mkdir(shots, { recursive: true });
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1360, height: 900 },
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    await context.addInitScript(() => {
      const trace = [];
      class FixtureEngine extends EventTarget {
        paused = false;
        getVoices() {
          return [
            {
              name: "Local English",
              voiceURI: "en",
              lang: "en-US",
              localService: true,
              default: true,
            },
            {
              name: "Local Indian English",
              voiceURI: "in",
              lang: "en-IN",
              localService: true,
            },
            {
              name: "Remote Indian English",
              voiceURI: "remote",
              lang: "en-IN",
              localService: false,
            },
          ].filter((voice) => !window.blockLocal || !voice.localService);
        }
        speak(item) {
          this.item = item;
          trace.push(["speak", item.text, item.voice.voiceURI, item.rate]);
          if (window.failVoice) queueMicrotask(() => item.onerror());
          else
            setTimeout(() => {
              trace.push(["start", performance.now()]);
              item.onstart();
            }, 35);
        }
        cancel() {
          if (this.item) {
            this.prior = this.item;
            this.item = null;
            trace.push(["cancel"]);
          }
        }
        pause() {
          this.paused = true;
          trace.push(["pause"]);
        }
        resume() {
          this.paused = false;
          trace.push(["resume"]);
        }
      }
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      const engine = new FixtureEngine();
      Object.defineProperty(window, "speechSynthesis", {
        value: engine,
        configurable: true,
      });
      window.voiceTrace = trace;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const requests = [];
    page.on("request", (req) => requests.push(req.url()));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const caption = page.locator(".narration-caption");
    const count = () =>
      page.evaluate(
        () => window.voiceTrace.filter(([kind]) => kind === "speak").length,
      );
    await page.goto(base);
    await button("Narration and captions").waitFor();
    assert.equal(await count(), 0);
    assert.ok(!requests.some((url) => /SceneNarration-/.test(url)));
    await button("Narration and captions").focus();
    await page.keyboard.press("Enter");
    await page.getByLabel("Language").selectOption(mobile ? "hinglish" : "en");
    assert.equal(await count(), 0);
    await page.getByLabel("Speed").selectOption("1.25");
    await button("Play narration").click();
    await caption.waitFor();
    const first = await caption.textContent();
    assert.match(first, mobile ? /Aap Enter/ : /You press Enter/);
    assert.equal(
      await page.evaluate(
        () => window.voiceTrace.find((row) => row[0] === "speak")[3],
      ),
      1.25,
    );
    await button("Pause narration").click();
    assert.equal(await page.evaluate(() => speechSynthesis.paused), true);
    await button("Resume narration").click();
    await page.evaluate(() => speechSynthesis.item.onend());
    await caption
      .getByText(mobile ? /Pehla message/ : /first message/)
      .waitFor();
    if (shots)
      await page.screenshot({
        path:
          shots + (mobile ? "/hinglish-mobile.png" : "/english-desktop.png"),
        animations: "disabled",
        fullPage: true,
      });
    await page.getByRole("button", { name: /Press Enter and trace/ }).click();
    await caption.waitFor({ state: "detached" });
    await page.evaluate(() => speechSynthesis.prior.onend());
    assert.equal(await count(), 2);
    await button("DNS").click();
    assert.equal(await button("Play").isDisabled(), true);
    await page.getByText("Scene transcript").click();
    assert.equal(
      await page.getByText(/The browser hands off name resolution/).count(),
      0,
    );
    await button("Play narration").click();
    await caption.waitFor();
    await button("Step forward").click();
    await button("Back").click();
    await caption.waitFor({ state: "detached" });
    await page.getByLabel("Language").selectOption(mobile ? "en" : "hinglish");
    assert.equal(await count(), 3);
    await page
      .getByRole("radio", {
        name: "The recursive resolver queries the root when needed",
      })
      .check();
    await button("Check prediction").click();
    await button("Connect").click();
    assert.equal(await button("Play").isDisabled(), true);
    if (mobile) assert.equal(await page.locator("animateMotion").count(), 0);
    await page.evaluate(() => {
      window.failVoice = true;
    });
    await button("Play narration").click();
    await page.getByText(/This voice did not start/).waitFor();
    await page.evaluate(() => {
      window.blockLocal = true;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    await page.getByText(/Read the transcript or continue silently/).waitFor();
    assert.equal(await button("Play narration").isDisabled(), true);
    await button("Close narration").click();
    await button("Render").click();
    await page.getByRole("button", { name: /Try independent recall/ }).click();
    assert.equal(
      await page.getByRole("region", { name: "Scene narration" }).count(),
      0,
    );
    assert.equal(
      await page.getByText(/Inspect certificate deployment/).count(),
      0,
    );
    await page.reload();
    await page
      .getByRole("heading", { name: "Explain the journey yourself." })
      .waitFor();
    assert.equal(await count(), 0);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.ok(
      requests.every((url) => new URL(url).origin === new URL(base).origin),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await page.evaluate(async () =>
          (await window.axe.run()).violations.map((x) => x.id),
        ),
        [],
      );
    }
    await page.goto(base.replace("episode=journey", "episode=indexes"));
    await page.getByLabel("Access path").selectOption("index");
    await page.getByLabel("Search scenario").selectOption("separator");
    await button("Root").click();
    await button("Narration and captions").click();
    await page.getByLabel("Language").selectOption(mobile ? "hinglish" : "en");
    await button("Play narration").click();
    await caption.getByText(mobile ? /prediction karo/ : /make a prediction/).waitFor();
    await page.getByRole("radio", { name: "L2", exact: true }).check();
    await button("Check prediction").click();
    await page.getByText(/Prediction matched/).waitFor();
    assert.equal(await page.evaluate(() => speechSynthesis.item), null,
      "Finishing the checkpoint must cancel its active prediction cue");
    await caption.waitFor({ state: "detached" });
    await page.evaluate(() => speechSynthesis.prior.onend());
    await button("Play narration").click();
    await caption.getByText(mobile ? /Root mein separators/ : /root stores separators/).waitFor();
    await context.close();
  }
  const failed = await browser.newPage();
  await failed.route("**/assets/SceneNarration-*.js", (route) => route.abort());
  await failed.goto(base);
  await failed.getByRole("button", { name: "Narration and captions" }).click();
  await failed
    .getByText("Narration controls could not load.", { exact: false })
    .waitFor();
  await failed.getByRole("button", { name: /Press Enter and trace/ }).click();
  await failed
    .getByRole("heading", { name: "Turn an address into a plan" })
    .waitFor();
  await failed.close();
  console.log(
    "Narration control fixtures passed on desktop and reduced-motion mobile.",
  );
  const native = await browser.newPage();
  await native.goto(base);
  await native.getByRole("button", { name: "Narration and captions" }).click();
  await native.getByRole("region", { name: "Scene narration" }).waitFor();
  const inventory = await native.evaluate(() =>
    speechSynthesis
      .getVoices()
      .filter((v) => v.localService && v.lang.startsWith("en"))
      .map((v) => ({ name: v.name, lang: v.lang })),
  );
  const nativeResults = [];
  for (const language of ["en", "hinglish"]) {
    await native.getByLabel("Language").selectOption(language);
    const play = native.getByRole("button", {
      name: "Play narration",
      exact: true,
    });
    if (!(await play.isEnabled())) {
      nativeResults.push({ language, unavailable: true });
      continue;
    }
    await native.evaluate(() => {
      window.nativeObserver?.disconnect();
      if (window.nativeSpeak) speechSynthesis.speak = window.nativeSpeak;
      window.nativeTimings = [];
      const original = speechSynthesis.speak.bind(speechSynthesis);
      window.nativeSpeak = original;
      speechSynthesis.speak = (utterance) => {
        const start = performance.now();
        utterance.addEventListener(
          "start",
          () => {
            window.nativeTimings.push({
              ready: performance.now() - start,
              startedAt: performance.now(),
            });
          },
          { once: true },
        );
        original(utterance);
      };
      const observer = new MutationObserver(() => {
        const current = window.nativeTimings.at(-1);
        if (
          current &&
          current.caption === undefined &&
          document.querySelector(".narration-caption")
        )
          current.caption = performance.now() - current.startedAt;
      });
      observer.observe(document.body, { subtree: true, childList: true });
      window.nativeObserver = observer;
    });
    await play.click();
    try {
      await native
        .locator(".narration-caption")
        .first()
        .waitFor({ timeout: 6000 });
      nativeResults.push({
        language,
        events: await native.evaluate(() => window.nativeTimings),
      });
      await native.getByRole("button", { name: "Stop audio" }).click();
    } catch {
      nativeResults.push({
        language,
        status: await native
          .getByRole("region", { name: "Scene narration" })
          .innerText(),
      });
    }
  }
  console.log("Native local voice inventory", JSON.stringify(inventory));
  console.log(
    "Native readiness and caption event alignment",
    JSON.stringify(nativeResults),
  );
} finally {
  await browser?.close();
  await server.close();
}
