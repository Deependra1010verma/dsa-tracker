import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkHybrid({ first, second, base, button }) {
  const screenshots = process.env.HYBRID_SCREENSHOTS;
  async function inspect(page, selector, shot) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await page.evaluate(
          async (target) =>
            (await window.axe.run(target)).violations.map(({ id, nodes }) => [
              id,
              nodes.map(({ failureSummary }) => failureSummary),
            ]),
          selector,
        ),
        [],
      );
    }
    if (screenshots) {
      await mkdir(screenshots, { recursive: true });
      if (selector === ".visual-lesson") {
        await page
          .locator(selector)
          .evaluate((element) => element.scrollIntoView({ block: "start" }));
      } else await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: screenshots + "/" + shot + ".png",
        animations: "disabled",
      });
    }
  }
  const specs = [
    {
      slug: "last-ticket",
      last: "5",
      page: first,
      shot: "last-ticket-desktop",
      interview: false,
    },
    {
      slug: "journey",
      last: "6",
      page: second,
      shot: "journey-mobile",
      interview: true,
    },
    {
      slug: "jvm",
      last: "7",
      page: first,
      shot: "jvm-desktop",
      interview: true,
    },
  ];
  for (const { slug, last, page, shot, interview } of specs) {
    await page.goto(base + "/#theory/" + slug + "/watch");
    const chapters = page.getByLabel("Chapter", { exact: true });
    await chapters.selectOption("0");
    const slider = page.getByRole("slider", { name: "Playback position" });
    await slider.fill(slug === "jvm" ? "9.5" : "8.5");
    await page.getByLabel("Playback speed", { exact: true }).selectOption("1.5");
    await button(page, "Resume film").click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Chapter"]')?.value === "1");
    await button(page, "Pause film").click();
    await chapters.selectOption(last);
    await page.getByLabel("Language", { exact: true }).selectOption("hinglish");
    assert.equal(
      await page.locator(".film-caption").getAttribute("lang"),
      "hi-Latn",
    );
    await page.getByRole("checkbox", { name: "Subtitles" }).uncheck();
    await button(page, "Save progress").click();
    await page.getByText("Progress saved.", { exact: true }).waitFor();
    const bookmark = await chapters.inputValue();
    await page.reload();
    assert.equal(await chapters.inputValue(), bookmark);
    assert.equal(
      await page.getByLabel("Language", { exact: true }).inputValue(),
      "hinglish",
    );
    assert.equal(await page.locator(".film-caption").count(), 0);
    await page.getByRole("checkbox", { name: "Subtitles" }).check();
    await inspect(page, ".index-film", shot);
    await button(page, "Quick Revision").click();
    await page.getByRole("heading", { name: /At a glance/ }).waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "Interview Mode", exact: true })
        .count(),
      interview ? 1 : 0,
    );
    if (interview) {
      await button(page, "Interview Mode").click();
      await page.getByLabel("Your explanation in English").waitFor();
      await page.goto(base + "/#theory/" + slug + "/watch");
      await chapters.waitFor();
    }
    await button(page, "Explore & Experiment").click();
    await page.locator(".theory-studio").waitFor();
  }

  const lessons = [
    {
      page: first,
      name: "One order, two names",
      output: "[placed, packed]",
      shot: "java-references-desktop",
    },
    {
      page: second,
      name: "Freeze an order snapshot",
      output: "[placed, packed]\n[placed]",
      shot: "java-records-mobile",
    },
  ];
  for (const { page, name, output, shot } of lessons) {
    await page.goto(base + "/#theory");
    await button(page, name).click();
    const lab = page.getByRole("region", { name: "Visual micro-lesson" });
    await lab.getByRole("heading", { name, exact: true }).waitFor();
    await page.getByLabel("Chapter", { exact: true }).selectOption("1");
    assert.ok(await lab.locator(".film-code").isVisible());
    await inspect(page, ".visual-lesson", shot);
    await lab
      .getByRole("button", { name: "Quick Revision", exact: true })
      .click();
    await lab.getByRole("heading", { name: /At a glance/ }).waitFor();
    const worked = lab.getByText("Reveal the worked output", { exact: true });
    await worked.click();
    assert.equal(
      await worked.locator("..").locator("code").textContent(),
      output,
    );
    await lab.getByRole("button", { name: "Assessed practice" }).click();
    await page.getByRole("region", { name: /^Practice / }).waitFor();
  }
  console.log(
    "Hybrid episodes and Java micro-lessons passed direct routes, all available modes, confirmed resume, persisted language and captions, JDK example walkthroughs and accessible desktop/mobile layouts.",
  );
}
