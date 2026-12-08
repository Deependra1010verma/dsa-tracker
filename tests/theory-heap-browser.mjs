import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
export async function checkHeapEpisode({
  first,
  second,
  mobile,
  base,
  button,
  login,
}) {
  const go = (page, suffix) => page.goto(base + "/#theory/" + suffix);
  const ready = (p) => p.locator(".heap-tools").waitFor();
  const saved = (p) =>
    p.getByText("Saved to your workspace.", { exact: true }).waitFor();
  const lab = (p) => p.locator(".heap-episode");
  async function shot(p, name, selector) {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(
          async (s) =>
            (await window.axe.run(s)).violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target, n.failureSummary]),
            ]),
          selector,
        ),
        [],
      );
    }
    if (process.env.THEORY_HEAP_SCREENSHOTS) {
      await mkdir(process.env.THEORY_HEAP_SCREENSHOTS, { recursive: true });
      await p
        .locator(selector)
        .evaluate((el) =>
          window.scrollTo(0, scrollY + el.getBoundingClientRect().top - 76),
        );
      await p.screenshot({
        path: process.env.THEORY_HEAP_SCREENSHOTS + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  await go(first, "jvm");
  await ready(first);
  await button(first, "Create the job →").focus();
  await first.keyboard.press("Enter");
  await lab(first).getByText("Give a new job an identity").waitFor();
  await button(first, "Link").click();
  await button(first, "Inspect B1").click();
  await first.getByLabel("Trace from").selectOption("alias");
  await lab(first)
    .getByText(/alias → J1 · Export job → B1 · Buffer/)
    .waitFor();
  await button(first, "Clear").click();
  assert.equal(
    await first.getByText("Prediction matched", { exact: false }).count(),
    0,
  );
  assert.ok(await button(first, "Play").isDisabled());
  await first
    .getByRole("radio", { name: "Still reachable", exact: true })
    .check();
  await button(first, "Check prediction").click();
  await first.getByRole("heading", { name: /Prediction matched/ }).waitFor();
  await button(first, "Return").click();
  await first.getByLabel("Trace from").selectOption("all");
  await button(first, "Save progress").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  await shot(first, "service-retains-desktop", ".heap-episode");
  await go(second, "jvm");
  await ready(second);
  await lab(second)
    .getByRole("heading", { name: "The request frame is gone" })
    .waitFor();
  await button(second, "Inspect B1").tap();
  await second.getByLabel("Ownership").selectOption("local");
  await lab(second)
    .getByText(/unreachable in this model/)
    .waitFor();
  await button(second, "Back").tap();
  await second
    .getByRole("radio", { name: "Eligible for collection" })
    .waitFor();
  await button(second, "Step forward").tap();
  await shot(second, "unreachable-cycle-mobile", ".heap-figure");
  await button(second, "Narration and captions").tap();
  await second.getByLabel("Language").selectOption("hinglish");
  await second.getByText("Scene transcript", { exact: true }).tap();
  await second.getByText(/Dono local raaste/).waitFor();
  await button(second, "Evict").tap();
  await button(second, "Try independent recall").tap();
  await second.getByLabel("How many job objects? Enter a number.").fill("1");
  await button(second, "Save for later").tap();
  await saved(second);
  await go(first, "recall/jvm/diagram");
  assert.equal(
    await first
      .getByLabel("How many job objects? Enter a number.")
      .inputValue(),
    "1",
  );
  await button(first, "Show label choices").click();
  await first.getByRole("combobox").first().waitFor();
  for (const [i, v] of ["1", "latest", "yes", "no"].entries())
    await first.locator(".recall-track select").nth(i).selectOption(v);
  await button(first, "Submit first response").click();
  await first
    .getByText("Recognition with supplied choices.", { exact: false })
    .waitFor();
  await button(second, "Save for later").tap();
  await button(second, "Compare latest save").tap();
  await second.getByText(/Server version loaded/).waitFor();
  await button(second, "Use server response").tap();
  await button(second, "Transfer").tap();
  await second.getByLabel(/Which scheduler field/).fill("pending");
  await second.getByLabel(/Once unlinked/).fill("no");
  await mobile.clearCookies();
  await button(second, "Submit first response").tap();
  await login(second);
  await button(second, "Retry saved operation").tap();
  await second.getByText(/The pending field retains/).waitFor();
  await second.reload();
  await second.getByText(/The pending field retains/).waitFor();
  await button(second, "Practice again").tap();
  await second.getByLabel(/Which scheduler field/).fill("metrics");
  await second.getByLabel(/Once unlinked/).fill("yes");
  await button(second, "Check practice response").tap();
  await second.getByText(/Revisit answer 1/).waitFor();
  await button(second, "Interview").tap();
  await second
    .getByLabel("Your explanation in English")
    .fill("Follow every live root. Cycles can be unreachable.");
  await button(second, "Submit first response").tap();
  await second.getByText("Optional self-review").waitFor();
  assert.equal(await second.getByText("Matched ·", { exact: true }).count(), 0);
  await button(second, "All episodes").tap();
  await second
    .getByRole("region", { name: "Suggested next activity" })
    .waitFor();
  await button(second, "Dismiss").tap();
  assert.equal(
    await second
      .getByRole("region", { name: "Suggested next activity" })
      .count(),
    0,
  );
  await button(second, "JVM recall").tap();
  await second
    .getByText("Recognition with supplied choices.", { exact: false })
    .waitFor();
  console.log(
    "JVM browser passed keyboard and reverse stepping, root inspection, dark mobile, narration transcript, prediction, cross-device resume, stale compare, expiry/retry, transfer replay, interview self-review entry and dismissal.",
  );
}
