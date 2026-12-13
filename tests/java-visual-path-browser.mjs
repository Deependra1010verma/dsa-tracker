import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkJavaVisualPath({ first, second, base, button }) {
  const runScreenshots = process.env.JAVA_VISUAL_SCREENSHOTS;
  async function inspect(page, screenshot) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await page.evaluate(async () =>
        (await window.axe.run(".java-study-path")).violations.map(
          ({ id, nodes }) => [
            id,
            nodes.map(({ failureSummary }) => failureSummary),
          ],
        ),
      );
      assert.deepEqual(violations, []);
    }
    if (runScreenshots) {
      await mkdir(runScreenshots, { recursive: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: runScreenshots + "/" + screenshot + ".png",
        animations: "disabled",
      });
    }
  }
  async function open(page, id) {
    await page.goto(base + "/#theory/java/" + id);
    await page
      .getByRole("region", { name: "Core Java and OOPs visual path" })
      .waitFor();
  }
  async function predict(page, scenario, answer, result) {
    await button(page, "Explore & Experiment").click();
    await page
      .getByLabel("Scenario", { exact: true })
      .selectOption({ label: scenario });
    await page.getByRole("radio", { name: answer, exact: true }).check();
    await button(page, "Reveal trace").click();
    await page.getByRole("heading", { name: result }).waitFor();
  }

  await first.goto(base + "/#theory");
  await button(first, "Open Java visual path").click();
  const concepts = first.getByLabel("Concept", { exact: true });
  await concepts.waitFor();
  assert.equal(await concepts.locator("option").count(), 40);
  assert.equal(await concepts.locator('option[value^="oop:"]').count(), 15);
  await button(first, "Next concept").click();
  await first
    .getByRole("heading", { name: "Variables and scope", exact: true })
    .waitFor();
  await first.reload();
  assert.equal(await concepts.inputValue(), "java:scope");
  await button(first, "All episodes").click();
  await button(first, "Continue Java visual path").click();
  await first
    .getByRole("heading", { name: "Variables and scope", exact: true })
    .waitFor();
  await first
    .getByText("Written reference and sources", { exact: true })
    .click();
  await button(first, "Primitive values and references").click();
  await first
    .getByRole("heading", {
      name: "Primitive values and references",
      exact: true,
    })
    .waitFor();
  await inspect(first, "visual-overview-desktop");
  const objectiveIds = await concepts.locator("option").evaluateAll((options) =>
    options.map((option) => option.value),
  );
  for (const id of objectiveIds) {
    await concepts.selectOption(id);
    assert.ok(first.url().endsWith("/" + id));
    await first.locator(".java-study-path .story-diagram").waitFor();
  }

  await open(first, "oop:dispatch");
  const speed = first.getByLabel("Playback speed", { exact: true });
  const position = first.getByRole("slider", { name: "Playback position" });
  await speed.selectOption("1.5");
  await position.fill("8.6");
  await button(first, "Resume film").click();
  await first.waitForFunction(
    () => document.querySelector('[aria-label="Chapter"]')?.value === "1",
  );
  await button(first, "Pause film").click();
  await first.getByLabel("Language", { exact: true }).selectOption("hinglish");
  assert.equal(
    await first.locator(".film-caption").getAttribute("lang"),
    "hi-Latn",
  );
  await first
    .locator(".film-code")
    .getByText(/Email:Object/)
    .waitFor();
  await inspect(first, "dispatch-watch-desktop");
  await predict(
    first,
    "Email receiver and Object argument",
    "Email:Object",
    /Prediction matched/,
  );
  await first.getByText(/String overload is inapplicable/).waitFor();

  await open(second, "java:equality");
  await second.getByLabel("Chapter", { exact: true }).selectOption("2");
  await inspect(second, "hash-watch-mobile");
  await predict(
    second,
    "Key changes after insertion",
    "null",
    /Prediction matched/,
  );
  await second.getByText(/No matching entry in bucket 4/).waitFor();
  await inspect(second, "hash-experiment-mobile");

  await open(first, "java:atomicity");
  assert.equal(await speed.inputValue(), "1.5");
  await predict(
    first,
    "Volatile with both reads first",
    "1",
    /Prediction matched/,
  );
  await first.getByText(/Both have read before either writes/).waitFor();
  await first
    .getByLabel("Scenario", { exact: true })
    .selectOption({ label: "Atomic increment" });
  await first.getByRole("radio", { name: "2", exact: true }).check();
  await button(first, "Reveal trace").click();
  await first.getByRole("heading", { name: /Prediction matched/ }).waitFor();
  await inspect(first, "atomic-experiment-desktop");

  await open(second, "oop:composition");
  await button(second, "Explore & Experiment").click();
  await second.getByRole("radio", { name: /trace:82 email:82 trace:82 sms:82/ }).check();
  await button(second, "Reveal trace").click();
  assert.equal(
    await second.getByLabel("Program output").textContent(),
    "trace:82\nemail:82\ntrace:82\nsms:82",
  );
  await predict(
    second,
    "Share validation in a base class",
    "email:82",
    /Prediction matched/,
  );
  await button(second, "Quick Revision").click();
  await second.getByText("Explain the rule", { exact: true }).click();
  await second.getByText(/Inject Sender/).waitFor();
  await button(second, "Interview Mode").click();
  await second.getByText(/Try a 60-second spoken answer/).waitFor();
  await second.getByText("Open a self-review guide", { exact: true }).click();
  await button(second, "Open assessed practice").click();
  await second.getByRole("region", { name: /^Practice / }).waitFor();

  await open(first, "oop:model-interview");
  await button(first, "Interview Mode").click();
  await first.getByText(/retryable versus permanent outcomes/).waitFor();
  await button(first, "Open timed interview bank").click();
  await first.locator(".interview-lab").waitFor();
  console.log(
    "Java visual path verified 40 selectable objectives, prerequisite and next links, account-local continuation, four focused experiments, timed interview and assessed practice handoffs.",
  );
}
