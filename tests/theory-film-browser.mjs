import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

async function checkEnding(context, base) {
  const page = await context.newPage();
  try {
    await page.goto(base + "/#theory/indexes/watch");
    await page.getByLabel("Chapter", { exact: true }).selectOption("0");
    await page.clock.install();
    await page.getByRole("button", { name: "Play film", exact: true }).click();
    for (const [i, seconds] of [8, 10, 10, 8, 12, 10].entries()) {
      assert.equal(
        await page.getByLabel("Chapter", { exact: true }).inputValue(),
        String(i),
      );
      await page.clock.runFor(seconds * 1000 + 140);
    }
    await page
      .getByRole("button", { name: "Replay film", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Investigate missing order 54" })
      .click();
    assert.equal(await page.getByLabel("Search scenario").inputValue(), "gap");
  } finally {
    await page.close();
  }
}

async function checkPlayback(context, base) {
  const page = await context.newPage();
  try {
    // Controlled native API double. Keep stale event handlers to simulate browser callbacks
    // that arrive after cancellation. The main journey also exercises installed voices.
    await page.addInitScript(() => {
      let active;
      const voice = (lang) => ({ lang, localService: true, default: true });
      window.transportSpeech = {
        starts: [],
        overlaps: 0,
        cancelled: [],
        active: false,
      };
      const trace = window.transportSpeech;
      class Utterance {
        constructor(text) {
          this.text = text;
        }
      }
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: Utterance,
      });
      Object.defineProperty(window, "speechSynthesis", {
        value: Object.assign(new EventTarget(), {
          getVoices: () => [voice("en-US"), voice("en-IN")],
          speak(utterance) {
            if (active) trace.overlaps++;
            active = utterance;
            if (!trace.stall) utterance.onstart?.();
            trace.active = true;
            trace.starts.push([utterance.rate, utterance.lang, utterance.text]);
          },
          cancel() {
            if (active) trace.cancelled.push(active);
            active = undefined;
            trace.active = false;
          },
        }),
      });
    });
    await page.goto(base + "/#theory/indexes/watch");
    const chapter = page.getByLabel("Chapter", { exact: true });
    const speed = page.getByLabel("Playback speed");
    const timeline = page.getByRole("slider", { name: "Playback position" });
    const position = async () => Number(await timeline.inputValue());
    const near = (value, expected, tolerance = 0.15) =>
      assert.ok(
        Math.abs(value - expected) <= tolerance,
        `${value} near ${expected}`,
      );
    const controls = (name) => page.getByRole("button", { name, exact: true });
    const caption = page.locator(".film-caption");

    await speed.waitFor();
    assert.deepEqual(
      await speed
        .locator("option")
        .evaluateAll((options) => options.map((option) => option.value)),
      ["0.5", "0.75", "1", "1.25", "1.5", "1.75", "2"],
    );
    await chapter.selectOption("0");
    assert.match(
      await timeline.getAttribute("aria-valuetext"),
      /0:00 elapsed, 0:58 remaining/,
    );
    await page
      .getByRole("checkbox", { name: "Narration", exact: true })
      .check();
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    const press = (name) => controls(name).evaluate((el) => el.click());
    await press("Play film");
    await page.clock.runFor(2000);
    near(await position(), 2);
    await controls("Pause film").evaluate((element) => {
      element.click();
      element.click();
    });
    await speed.selectOption("2");
    near(await position(), 2);
    assert.equal(
      await page.evaluate(() => window.transportSpeech.active),
      false,
    );
    await page.clock.runFor(4000);
    near(await position(), 10);
    assert.equal(await chapter.inputValue(), "1");
    assert.match(await caption.innerText(), /first page/);
    assert.deepEqual(
      await page.evaluate(() =>
        window.transportSpeech.starts.map(([rate, lang]) => [rate, lang]),
      ),
      [
        [1, "en-US"],
        [2, "en-US"],
      ],
    );
    await page.getByLabel("Language", { exact: true }).selectOption("hinglish");
    assert.match(await caption.innerText(), /pehle page/);
    await press("+5 s · Forward 5 seconds");
    near(await position(), 15);
    await press("−5 s · Back 5 seconds");
    near(await position(), 10);
    await press("Pause film");
    await page.evaluate(() => {
      for (const stale of window.transportSpeech.cancelled)
        stale.onerror?.(new Event("error"));
    });
    await page.clock.runFor(750);
    near(await position(), 10);
    assert.ok(
      await page
        .getByRole("checkbox", { name: "Narration", exact: true })
        .isChecked(),
    );
    assert.equal(await page.evaluate(() => window.transportSpeech.overlaps), 0);

    await timeline.fill("37.5");
    near(await position(), 37.5, 0.01);
    assert.equal(await chapter.inputValue(), "4");
    assert.match(await caption.innerText(), /Leaf links/);
    await timeline.press("ArrowRight");
    near(await position(), 42.5);
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press("ArrowLeft");
    near(await position(), 37.5);
    await page.keyboard.press("k");
    await page.clock.runFor(1000);
    near(await position(), 39.5);
    await page.keyboard.press("Space");
    await page.clock.runFor(1000);
    near(await position(), 39.5);
    await timeline.fill("57.9");
    await press("+5 s · Forward 5 seconds");
    near(await position(), 58, 0);
    await timeline.press("Home");
    near(await position(), 0, 0);
    await press("Play film");
    assert.deepEqual(
      await page.evaluate(() =>
        window.transportSpeech.starts.at(-1).slice(0, 2),
      ),
      [2, "en-IN"],
    );
    await press("Pause film");
    await page.evaluate(() => { window.transportSpeech.stall = true; });
    await timeline.fill("11");
    await press("Restart chapter for narration");
    near(await position(), 8);
    assert.equal(await page.evaluate(() => window.transportSpeech.active), true);
    await speed.selectOption("1");
    await press("Restart chapter for narration");
    await page.clock.runFor(5100);
    await page.getByText(/The voice stopped/).waitFor();
    assert.equal(await page.getByLabel("Narration", {exact:true}).isChecked(), false);
    assert.ok(await caption.isVisible());
    await speed.selectOption("2");
    await press("Pause film");
    // At 2× the eight-second opening ends before a five-second watchdog.
    await timeline.fill("2");
    await page.getByLabel("Subtitles", { exact: true }).uncheck();
    await page.getByLabel("Narration", { exact: true }).check();
    await press("Restart chapter for narration");
    await page.clock.runFor(5100);
    near(await position(), 10.2);
    assert.equal(await page.getByLabel("Narration", { exact: true }).isChecked(), false);
    assert.ok(await caption.isVisible());
    await press("Pause film");
    await page.clock.resume();

    await controls("Fullscreen").click();
    assert.ok(
      await page.evaluate(() =>
        document.fullscreenElement?.classList.contains("index-film"),
      ),
    );
    await controls("Exit fullscreen").click();
    await controls("Fullscreen").waitFor();
    await page.evaluate(() => {
      document.querySelector(".index-film").requestFullscreen = () =>
        Promise.reject(new Error("denied"));
    });
    await controls("Fullscreen").click();
    await page
      .getByRole("status")
      .filter({ hasText: /player is expanded/ })
      .waitFor();
    await page.keyboard.press("Escape");
    await controls("Fullscreen").waitFor();

    await page.reload();
    assert.equal(await speed.inputValue(), "2");
    // Fallback affects the current player only. Restore the shared test preference.
    const subtitles = page.getByLabel("Subtitles", { exact: true });
    assert.equal(await subtitles.isChecked(), false);
    await subtitles.check();
    await speed.selectOption("1");
    console.log(
      "Film transport passed speed continuity, cue cancellation and stale speech events, pauses, mixed seeking, keyboard, fullscreen, fallback and speed persistence.",
    );
  } finally {
    await page.close();
  }
}

export async function checkFilm({ first, second, base, button }) {
  const shots = process.env.THEORY_FILM_SCREENSHOTS;
  async function inspect(page, name, selector) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await page.evaluate(
        async (region) =>
          (await window.axe.run(region)).violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.failureSummary),
          ]),
        selector,
      );
      assert.deepEqual(violations, []);
    }
    if (shots) {
      await mkdir(shots, { recursive: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: shots + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  await first.goto(base + "/#theory");
  await button(first, "▶ Watch the episode").waitFor();
  await inspect(first, "catalog-desktop", ".theory-catalog");
  await button(first, "▶ Watch the episode").click();
  await button(first, "Play film").waitFor();
  assert.ok(first.url().endsWith("#theory/indexes/watch"));
  await inspect(first, "watch-desktop", ".film-session");
  await button(first, "Play film").focus();
  await first.keyboard.press("Enter");
  await first.waitForFunction(
    () => document.querySelector('select[aria-label="Chapter"]')?.value === "1",
    {},
    { timeout: 12000 },
  );
  await button(first, "Pause film").click();
  await first.getByLabel("Chapter", { exact: true }).selectOption("2");
  await button(first, "Save progress").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  const getRecord = () =>
    first.evaluate(async () =>
      (await (await fetch("/api/theory")).json()).records.find(
        (r) => r._id === "dbms.finding-one-in-a-million@1",
      ),
    );
  const saved = await getRecord();
  assert.deepEqual(saved.position, {
    scene: "index",
    scenario: "hit",
    frame: "root",
  });
  assert.ok(!saved.visual && !saved.completedAt);
  await second.goto(base + "/#theory/indexes/watch");
  await button(second, "Resume film").waitFor();
  assert.equal(
    await second.getByLabel("Chapter", { exact: true }).inputValue(),
    "2",
  );
  await second.getByLabel("Language", { exact: true }).selectOption("hinglish");
  assert.match(
    await second.locator(".film-caption").innerText(),
    /Root ne keys/,
  );
  await inspect(second, "watch-mobile", ".film-session");
  // Observe actual installed voices if available. The test does not judge sound quality.
  await second.evaluate(() => {
    window.filmVoices = [];
    const original = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (utterance) => {
      utterance.addEventListener(
        "start",
        () =>
          window.filmVoices.push({
            name: utterance.voice.name,
            language: utterance.lang,
            local: utterance.voice.localService,
            matches:
              utterance.text ===
              document.querySelector(".film-caption")?.textContent,
          }),
        { once: true },
      );
      original(utterance);
    };
  });
  for (const language of ["en", "hinglish"]) {
    await second.getByLabel("Language", { exact: true }).selectOption(language);
    const narration = second.getByRole("checkbox", {
      name: "Narration",
      exact: true,
    });
    if (await narration.isEnabled()) {
      await narration.check();
      const previous = await second.evaluate(() => window.filmVoices.length);
      await second.locator(".film-play").tap();
      await second.waitForFunction(
        (n) => window.filmVoices.length > n,
        previous,
      );
      await button(second, "Pause film").tap();
      const observation = await second.evaluate(() => window.filmVoices.at(-1));
      assert.ok(observation.local && observation.matches);
      console.log("Film voice started", language, observation.name);
      await narration.uncheck();
    } else console.log("Film voice unavailable", language);
  }
  const mobileSpeed = second.getByLabel("Playback speed");
  await second.getByLabel("Chapter", { exact: true }).selectOption("2");
  await mobileSpeed.selectOption("0.75");
  await button(second, "+5 s · Forward 5 seconds").tap();
  assert.equal(Number(await second.getByRole("slider").inputValue()), 23);
  await button(second, "−5 s · Back 5 seconds").tap();
  assert.equal(Number(await second.getByRole("slider").inputValue()), 18);
  await second.reload();
  assert.equal(await mobileSpeed.inputValue(), "0.75");
  assert.equal(await first.getByLabel("Playback speed").inputValue(), "1");
  await button(second, "Quick Revision").tap();
  await second.getByText("Where is the row?", { exact: true }).tap();
  await second.getByText(/The leaf points to page T0/).waitFor();
  await button(second, "Interview Mode").tap();
  await second.getByLabel("Your explanation in English").waitFor();
  await checkEnding(first.context(), base);
  await checkPlayback(first.context(), base);
  assert.deepEqual(await getRecord(), saved);
  await button(first, "Explore & Experiment").click();
  assert.equal(await first.getByLabel("Access path").inputValue(), "index");
  await first.getByLabel("Search scenario").selectOption("range");
  await button(first, "Result").click();
  await first
    .getByText("Matching order IDs: 33, 42, 50, 60, 65, 73.", { exact: true })
    .waitFor();
  await button(first, "Reset bookmark").click();
  await button(first, "Confirm reset").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  console.log(
    "Film passed desktop/mobile discovery, continuous silent playback, keyboard pause, chapter resume on a second device, Hinglish captions, revision, experiment and protected interview without implicit evidence.",
  );
}
