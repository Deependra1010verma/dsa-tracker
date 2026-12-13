import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkIndexes({
  first,
  second,
  mobile,
  base,
  button,
  login,
}) {
  const url = base + "/#theory/";
  const version = encodeURIComponent("dbms.finding-one-in-a-million@1");
  const section = ".index-episode";
  const visited = (p) => p.locator(".index-ledger");
  const done = (p) =>
    p.getByText("Saved to your workspace.", { exact: true }).waitFor();
  async function inspect(p, name, selector = section) {
    await p.locator(selector).waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(
          async (selector) =>
            (await window.axe.run(selector)).violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target, n.failureSummary]),
            ]),
          selector,
        ),
        [],
      );
    }
    if (process.env.THEORY_INDEX_SCREENSHOTS) {
      await mkdir(process.env.THEORY_INDEX_SCREENSHOTS, { recursive: true });
      await p
        .locator(selector)
        .evaluate((el) =>
          window.scrollTo(0, scrollY + el.getBoundingClientRect().top - 72),
        );
      await p.screenshot({
        path: process.env.THEORY_INDEX_SCREENSHOTS + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  await first.goto(url + "indexes");
  await button(first, "Run query").focus();
  await first.keyboard.press("Enter");
  assert.match(await visited(first).innerText(), /Visited T0/);
  await button(first, "Result").click();
  await first.getByText("Matching order IDs: 73.", { exact: true }).waitFor();
  await first.getByText(/Sorting work is outside the counters/).waitFor();
  assert.match(await visited(first).innerText(), /T0 → T1 → T2 → T3/);
  await button(first, "Compare index lookup").click();
  await first.getByLabel("Search scenario").selectOption("separator");
  await button(first, "Play").click();
  await first.getByRole("radio", { name: "L2", exact: true }).waitFor();
  assert.ok(await button(first, "Play").isDisabled());
  assert.equal(await first.getByText(/Equality goes right/).count(), 0);
  assert.match(await visited(first).innerText(), /Visited I0/);
  assert.equal(
    await first.locator(".index-page[data-visited=true]").count(),
    1,
  );
  await first.getByRole("radio", { name: "L1", exact: true }).check();
  await button(first, "Check prediction").click();
  await first.getByText(/Prediction differed/).waitFor();
  await first.getByText(/50 = 50 · 50 < 73 → L2/).waitFor();
  await button(first, "Leaf").click();
  await first.getByText("This page contributes 50.", { exact: true }).waitFor();
  await first.getByLabel("Search scenario").selectOption("gap");
  await button(first, "Result").click();
  await first
    .getByText("No orders match this query.", { exact: true })
    .waitFor();
  await first.getByLabel("Search scenario").selectOption("range");
  await button(first, "Leaf").click();
  await first.getByRole("radio", { name: "Read the linked leaf L2" }).check();
  await button(first, "Check prediction").click();
  await first.getByText(/Prediction matched/).waitFor();
  await button(first, "Last leaf").click();
  await first.getByText("This page contributes 73. Stop at the excluded upper bound 84.", { exact: true }).waitFor();
  await inspect(first, "excluded-bound-desktop", ".index-layout");
  await button(first, "Right link").click();
  await first.getByText(/65 → T0:3/).waitFor();
  assert.match(await visited(first).innerText(), /I0 → L1 → L2/);
  const receipt = first.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().includes("/api/theory/" + version),
  );
  await button(first, "Save progress").click();
  const response = await receipt;
  assert.equal(response.status(), 200);
  assert.deepEqual((await response.json()).record.position, {
    scene: "index",
    scenario: "range",
    frame: "next",
  });
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  await inspect(first, "linked-range-desktop");
  await second.goto(url + "indexes");
  await second.reload();
  await second
    .getByRole("heading", { name: "Follow the right link", exact: true })
    .waitFor();
  assert.match(await visited(second).innerText(), /I0 → L1 → L2/);
  await button(second, "Back").tap();
  assert.match(await visited(second).innerText(), /Visited I0 → L1\n/);
  await button(second, "Step forward").tap();
  await second.getByLabel("Assume visited pages are cached").tap();
  await second.getByText(/each visited page is a hit/).waitFor();
  assert.match(await visited(second).innerText(), /I0 → L1 → L2/);
  assert.ok(
    await second
      .locator(".index-page")
      .first()
      .evaluate(
        (el) =>
          matchMedia("(prefers-reduced-motion: reduce)").matches &&
          getComputedStyle(el)
            .transitionDuration.split(",")
            .every((seconds) => parseFloat(seconds) <= 0.001),
      ),
  );
  await inspect(second, "cached-leaf-mobile", ".index-map");

  await button(second, "Narration and captions").tap();
  await second.getByLabel("Language").selectOption("hinglish");
  await second.getByText("Scene transcript", { exact: true }).tap();
  await second.getByText(/Leaf khatam ho jaaye/).waitFor();
  await button(second, "Close narration").tap();
  await button(second, "Result").tap();
  await second
    .getByText("Matching order IDs: 33, 42, 50, 60, 65, 73.", { exact: true })
    .waitFor();
  await button(second, "Try independent recall").tap();
  for (const [index, answer] of ["root", "leaf", "right", "no"].entries())
    await second.locator(".recall-track input").nth(index).fill(answer);
  await button(second, "Save for later").tap();
  await done(second);
  await first.goto(url + "recall/indexes/diagram");
  await first.reload();
  assert.equal(
    await first.locator(".recall-track input").first().inputValue(),
    "root",
  );
  await button(first, "Show label choices").click();
  await first.locator(".recall-track select").first().waitFor();
  await button(first, "Submit first response").click();
  await first.getByText(/Recognition with supplied choices/).waitFor();
  await button(second, "Save for later").tap();
  await button(second, "Compare latest save").tap();
  await second.getByText(/Server version loaded/).waitFor();
  await button(second, "Use server response").tap();
  await button(first, "Transfer").click();
  await first.getByText("CREATE INDEX orders_by_time ON orders (created_at);", { exact: true }).waitFor();
  assert.equal(await first.getByText(/Payloads are stored in the table/).count(), 0);
  const reference = first.getByText(/dispatch job projects payloads/);
  assert.equal(await reference.count(), 0);
  const withheld = await first.evaluate(
    async (v) =>
      await (
        await fetch("/api/theory/" + v + "/feedback/transfer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        })
      ).json(),
    version,
  );
  assert.deepEqual(withheld, {});
  await first.getByLabel(/Where must an index-driven plan/).fill("table");
  await first.getByLabel(/Do inserts also maintain/).fill("yes");
  await button(first, "Submit first response").click();
  await reference.waitFor();
  await first.getByText(/Response submitted without in-task help/).waitFor();
  await button(first, "Practice again").click();
  await first.getByLabel(/Where must an index-driven plan/).fill("index");
  await first.getByLabel(/Do inserts also maintain/).fill("no");
  await button(first, "Check practice response").click();
  await first.getByText(/Revisit answer 1/).waitFor();
  await first.reload();
  await reference.waitFor();
  assert.equal(
    await first.getByLabel(/Where must an index-driven plan/).inputValue(),
    "table",
  );
  await second.goto(url + "recall/indexes/interview");
  await second.reload();
  await second
    .getByLabel("Your explanation in English")
    .fill(
      "Use separators for a narrow lookup. A broad scan can avoid scattered payload fetches.",
    );
  await mobile.clearCookies();
  await button(second, "Submit first response").tap();
  await login(second);
  await button(second, "Retry saved operation").tap();
  await second.getByText("Optional self-review").waitFor();
  assert.equal(await second.getByText("Matched ·", { exact: true }).count(), 0);
  console.log(
    "Index browser passed table and tree traces, both checkpoints, reverse stepping, warm-cache labeling, assisted and unaided evidence, stale drafts, withheld feedback, replay and expiry recovery.",
  );
}
