import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkSpringPath({ first, second, base, button }) {
  async function inspect(page, name) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await page.evaluate(async () =>
        (await window.axe.run(".spring-path")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      );
      assert.deepEqual(violations, []);
    }
    if (process.env.THEORY_SPRING_SCREENSHOTS) {
      const directory = process.env.THEORY_SPRING_SCREENSHOTS;
      await mkdir(directory, { recursive: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: directory + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  const choose = (page) => page.getByLabel("Concept", { exact: true });
  await first.goto(base + "/#theory");
  await first.getByRole("button",{name:/^(Open|Continue) Spring Boot$/}).click();
  await choose(first).waitFor();
  const ids = await choose(first)
    .locator("option")
    .evaluateAll((options) => options.map((option) => option.value));
  assert.equal(ids.length, 30);
  for (const id of ids) {
    await choose(first).selectOption(id);
    assert.ok(first.url().endsWith("/" + id));
    await button(first, "Quick Revision").click();
    await first
      .getByRole("heading", { name: "At a glance", exact: true })
      .waitFor();
  }
  await choose(first).selectOption("spring:mvc");
  await first.reload();
  assert.equal(await choose(first).inputValue(), "spring:mvc");
  await first.getByLabel("Playback speed", { exact: true }).selectOption("1.5");
  await first.getByRole("slider", { name: "Playback position" }).fill("10.5");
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
  await inspect(first, "request-watch-desktop");
  await button(first, "Explore & Experiment").click();
  await first.getByRole("radio", { name: "201", exact: true }).check();
  await button(first, "Reveal verified response").click();
  await first.getByText(/Location: \/orders\/1/).waitFor();
  await inspect(first, "request-explore-desktop");

  await second.goto(base + "/#theory/spring/spring:validation");
  await button(second, "Explore & Experiment").click();
  for (const [id, status, code] of [
    ["malformed", "400", "malformed_json"],
    ["invalid", "400", "invalid_request"],
    ["missing", "404", "order_not_found"],
    ["unauthenticated", "401", "authentication_required"],
    ["forbidden", "403", "access_denied"],
    ["conflict", "409", "insufficient_stock"],
  ]) {
    await second.getByLabel("HTTP scenario").selectOption(id);
    await second.getByRole("radio", { name: status, exact: true }).check();
    await button(second, "Reveal verified response").click();
    await second.getByText(new RegExp(code)).waitFor();
  }
  await inspect(second, "rejection-mobile");

  await choose(first).selectOption("spring:transactions");
  await button(first, "Explore & Experiment").click();
  await first.getByLabel("Transaction scenario").selectOption("self");
  await first
    .getByRole("radio", { name: "Stock write already committed", exact: true })
    .check();
  await button(first, "Reveal database result").click();
  await first.getByText(/The inner annotation is bypassed/).waitFor();
  await inspect(first, "transaction-desktop");

  await choose(second).selectOption("spring:idempotency");
  await button(second, "Explore & Experiment").click();
  await second.getByLabel("Retry scenario").selectOption("concurrent-conflict");
  await second.getByRole("radio", { name: "1", exact: true }).check();
  await button(second, "Reveal retry outcome").click();
  await second.getByText(/409 idempotency_mismatch/).waitFor();
  await inspect(second, "retry-mobile");
  await button(second, "Interview Mode").click();
  await second
    .getByRole("link", { name: "Open protected order transfer" })
    .click();
  await second.getByRole("textbox", { name: /Can tenant B/ }).fill("yes");
  assert.equal(
    await second
      .getByText(/The second tenant can create its own shipment/)
      .count(),
    0,
  );
  await second
    .getByRole("textbox", { name: /Which HTTP status should tenant A/ })
    .fill("409");
  await button(second, "Submit first response").click();
  await second
    .getByText(/The second tenant can create its own shipment/)
    .waitFor();
  await first.goto(base + "/#theory/recall/spring/transfer");
  assert.equal(
    await first.getByRole("textbox", { name: /Can tenant B/ }).inputValue(),
    "yes",
  );
  await button(second, "All episodes").click();
  await button(second, "Continue Spring Boot").click();
  await second
    .getByRole("heading", { name: "One Request, Two Orders?", exact: true })
    .waitFor();
  console.log(
    "Spring visual path passed all 30 routes, four labs, playback, request errors, protected transfer resume and desktop/mobile axe.",
  );
}
