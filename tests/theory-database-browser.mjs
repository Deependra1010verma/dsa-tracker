import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkDatabasePath({ first, second, base, button }) {
  async function inspect(page, selector, file) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await page.evaluate(
        async (s) =>
          (await window.axe.run(s)).violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]),
          ]),
        selector,
      );
      assert.deepEqual(violations, []);
    }
    const directory = process.env.THEORY_DATABASE_SCREENSHOTS;
    if (directory) {
      await mkdir(directory, { recursive: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: directory + "/" + file + ".png",
        animations: "disabled",
      });
    }
  }
  async function checkPath(page, subject, size, target) {
    await page.goto(base + "/#theory/" + subject);
    const chooser = page.getByLabel("Concept", { exact: true });
    await chooser.waitFor();
    const ids = await chooser
      .locator("option")
      .evaluateAll((options) => options.map((option) => option.value));
    assert.equal(ids.length, size);
    for (const id of ids) {
      await chooser.selectOption(id);
      assert.ok(page.url().endsWith("/" + id));
      await button(page, "Quick Revision").click();
      await page
        .getByRole("heading", { name: "At a glance", exact: true })
        .waitFor();
    }
    await chooser.selectOption(target);
    await page.reload();
    assert.equal(await chooser.inputValue(), target);
  }
  await checkPath(first, "db", 25, "db:joins");
  await inspect(first, ".database-path", "joins-watch-desktop");
  await button(first, "Explore & Experiment").click();
  await first.getByLabel("Join type", { exact: true }).selectOption("FULL");
  await first.getByRole("radio", { name: "5", exact: true }).check();
  await button(first, "Reveal joined rows").click();
  await button(first, "Bo · Fulfillment").click();
  await first
    .getByText("Source trace: Bo and Fulfillment.", { exact: true })
    .waitFor();
  assert.equal(await first.locator("tr[data-highlight]").count(), 2);
  await first
    .getByRole("button", { name: "NULL · Finance", exact: true })
    .waitFor();

  await checkPath(second, "hibernate", 16, "hibernate:states");
  await inspect(second, ".database-path", "lifecycle-watch-mobile");
  await button(second, "Explore & Experiment").click();
  await button(second, "Flushed").click();
  await second
    .getByLabel("Transaction ending", { exact: true })
    .selectOption("rollback");
  await second.getByRole("radio", { name: "No row", exact: true }).check();
  await button(second, "Reveal visibility").click();
  await second.getByText(/flushed insert is rolled back/).waitFor();

  await second
    .getByLabel("Concept", { exact: true })
    .selectOption("hibernate:n-plus-one");
  await button(second, "Explore & Experiment").click();
  await second.getByRole("radio", { name: "101", exact: true }).check();
  await button(second, "Reveal verified count").click();
  await second
    .getByText(
      "One parent SELECT and one collection SELECT per accessed order.",
      { exact: true },
    )
    .waitFor();
  await inspect(second, ".database-path", "n-plus-one-mobile");
  await second
    .getByLabel("Fetch strategy", { exact: true })
    .selectOption("fetch");
  await second.getByRole("radio", { name: "1", exact: true }).check();
  await button(second, "Reveal verified count").click();
  await second.getByText(/Parent data can repeat/).waitFor();

  await first.goto(base + "/#theory/isolation/watch");
  await first.getByLabel("Chapter", { exact: true }).selectOption("3");
  await inspect(first, ".film-session", "isolation-desktop");
  await button(first, "Save progress").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  await second.goto(base + "/#theory/isolation/watch");
  assert.equal(
    await second.getByLabel("Chapter", { exact: true }).inputValue(),
    "3",
  );
  await button(second, "Explore & Experiment").click();
  await second
    .getByLabel("Writer outcome", { exact: true })
    .selectOption("rollback");
  for (let i = 0; i < 3; i++) await button(second, "Next statement").click();
  await second.getByRole("radio", { name: "12", exact: true }).check();
  await button(second, "Check isolation prediction").click();
  await second.getByRole("heading", { name: /Prediction matched/ }).waitFor();
  await button(second, "Next statement").click();
  await second.getByText("Quantity 12", { exact: true }).waitFor();
  await second.goto(base + "/#theory/recall/isolation/transfer");
  await second
    .getByRole("textbox", { name: /What status does the first reader/ })
    .fill("paid");
  assert.equal(
    await second.getByText(/first snapshot includes PAID/).count(),
    0,
  );
  await second
    .getByRole("textbox", { name: /Can another ordinary SELECT/ })
    .fill("no");
  await button(second, "Submit first response").click();
  await second.getByText(/first snapshot includes PAID/).waitFor();
  console.log(
    "Database visual paths passed all 41 routes, desktop/mobile axe, verified predictions in all four labs, cross-context episode bookmark and protected transfer.",
  );
}
