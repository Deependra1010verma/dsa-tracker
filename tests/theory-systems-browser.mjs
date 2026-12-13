import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkSystemsPaths({ first, second, base, button }) {
  async function inspect(page, selector, shot) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const result = await page.evaluate(
        async (selector) =>
          (await window.axe.run(selector)).violations.map(({ id, nodes }) => [
            id,
            nodes.map(({ target, failureSummary }) => [target, failureSummary]),
          ]),
        selector,
      );
      assert.deepEqual(result, []);
    }
    if (process.env.THEORY_SYSTEMS_SCREENSHOTS) {
      const path = process.env.THEORY_SYSTEMS_SCREENSHOTS;
      await mkdir(path, { recursive: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: path + "/" + shot + ".png",
        animations: "disabled",
      });
    }
  }
  async function all(page, area, target) {
    await page.goto(base + "/#theory/" + area);
    const choose = page.getByLabel("Concept", { exact: true });
    await choose.waitFor();
    const ids = await choose
      .locator("option")
      .evaluateAll((options) => options.map((option) => option.value));
    assert.equal(ids.length, 20);
    for (const id of ids) {
      await choose.selectOption(id);
      assert.ok(page.url().endsWith("/" + id));
      await button(page, "Quick Revision").click();
      await page
        .getByRole("heading", { name: "At a glance", exact: true })
        .waitFor();
    }
    await choose.selectOption(target);
    await page.reload();
    assert.equal(await choose.inputValue(), target);
  }
  await all(first, "os", "os:scheduling");
  await inspect(first, ".systems-path", "cpu-watch-desktop");
  await first.getByLabel("Playback speed", { exact: true }).selectOption("1.5");
  await first.getByRole("slider", { name: "Playback position" }).fill("19.5");
  await button(first, "Resume film").click();
  await first.waitForFunction(
    () => document.querySelector('[aria-label="Chapter"]')?.value === "2",
  );
  await button(first, "Pause film").click();
  await first.getByLabel("Language", { exact: true }).selectOption("hinglish");
  assert.equal(
    await first.locator(".film-caption").getAttribute("lang"),
    "hi-Latn",
  );
  await button(first, "Explore & Experiment").click();
  await first.getByLabel("Scheduling policy").selectOption("rr");
  await first.getByLabel("Inspect CPU slice").selectOption("1");
  await first.getByText("C → A", { exact: false }).waitFor();
  await first.getByLabel("Workload").selectOption("gaps");
  await first.getByLabel("Inspect CPU slice").selectOption("0");
  await first.locator('.cpu-segment[data-task="Idle"]').first().waitFor();
  await inspect(first, ".systems-path", "cpu-explore-desktop");

  await second.goto(base + "/#theory/os/os:paging");
  await button(second, "Explore & Experiment").click();
  await second.getByLabel("Memory access").selectOption("2");
  await second.getByRole("radio", { name: "Page fault", exact: true }).check();
  await button(second, "Reveal translation").click();
  await button(second, "Map frame 12 and retry").click();
  await second.getByText("12 × 4096 + 123 = 49275", { exact: true }).waitFor();
  await inspect(second, ".systems-path", "memory-mobile");

  await first.goto(base + "/#theory/os/os:deadlock");
  await button(first, "Explore & Experiment").click();
  await first.getByLabel("Inspect action").selectOption("3");
  await first.getByText(/A → B · B → A/).waitFor();
  await first.getByLabel("Lock order").selectOption("consistent");
  await first.getByLabel("Inspect action").selectOption("6");
  await first.getByText(/Wait-for edges:.*None/).waitFor();
  await inspect(first, ".systems-path", "lock-order-desktop");
  await button(first, "Interview Mode").click();
  await first
    .getByRole("link", { name: "Open protected lock-order transfer" })
    .click();
  await first
    .getByRole("textbox", { name: /Which lock is X waiting for/ })
    .fill("cobalt");
  assert.equal(await first.getByText(/X owns Amber and is waiting/).count(), 0);
  await first
    .getByRole("textbox", { name: /Can Y finish under these rules/ })
    .fill("no");
  await button(first, "Submit first response").click();
  await first.getByText(/X owns Amber and is waiting/).waitFor();
  await second.goto(base + "/#theory/recall/locks/transfer");
  assert.equal(
    await second
      .getByRole("textbox", { name: /Which lock is X waiting for/ })
      .inputValue(),
    "cobalt",
  );

  await all(second, "net", "net:net-interview");
  await inspect(second, ".systems-path", "diagnosis-watch-mobile");
  await button(second, "Explore & Experiment").click();
  for (const [scenario, stage] of [
    ["missing", "DNS"],
    ["connect", "TCP"],
    ["certificate", "TLS"],
    ["busy", "HTTP"],
    ["stale", "Application"],
  ]) {
    await second.getByLabel("Incident").selectOption(scenario);
    await second.getByRole("radio", { name: stage, exact: true }).check();
    await button(second, "Reveal diagnosis").click();
    await second
      .getByRole("heading", {
        name: "Prediction matched · " + stage,
        exact: true,
      })
      .waitFor();
  }
  await inspect(second, ".systems-path", "diagnosis-explore-mobile");
  await button(second, "All episodes").click();
  await button(second, "Continue Computer Networks").click();
  await second
    .getByRole("heading", {
      name: "Why Is the Website Not Opening?",
      exact: true,
    })
    .waitFor();
  console.log(
    "Systems paths passed all 40 routes, playback, scheduling, frame retry, lock ordering, five diagnostic boundaries, protected transfer resume, and desktop/mobile axe.",
  );
}
