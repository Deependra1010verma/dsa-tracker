import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

export async function checkVisualRecall({
  first,
  second,
  mobile,
  base,
  button,
  login,
}) {
  const go = (p, task) => p.goto(base + "/#theory/recall/" + task);
  const saved = (p) =>
    p.getByText("Saved to your workspace.", { exact: true }).waitFor();
  const lab = ".recall-lab";
  async function inspect(p, name) {
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    if (process.env.DSA_AXE_PATH) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(
          async (s) =>
            (await window.axe.run(s)).violations.map((v) => [
              v.id,
              v.nodes.map((n) => n.target),
            ]),
          lab,
        ),
        [],
      );
    }
    if (process.env.THEORY_REVISION_SCREENSHOTS) {
      await mkdir(process.env.THEORY_REVISION_SCREENSHOTS, { recursive: true });
      if (name === "diagram-mobile")
        await p
          .locator(".recall-track")
          .evaluate((el) =>
            window.scrollBy(0, el.getBoundingClientRect().top - 100),
          );
      else await p.evaluate(() => window.scrollTo(0, 0));
      await p.screenshot({
        path: process.env.THEORY_REVISION_SCREENSHOTS + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  await go(first, "diagram");
  await first.getByLabel("Stage 1", { exact: true }).fill("DNS");
  await first.keyboard.press("Tab");
  await first.keyboard.type("TCP");
  await first.keyboard.press("Tab");
  await first.keyboard.type("HTTP");
  await inspect(first, "diagram-desktop");
  await button(first, "Save for later").click();
  await saved(first);
  await go(second, "diagram");
  assert.equal(
    await second.getByLabel("Stage 2", { exact: true }).inputValue(),
    "TCP",
  );
  await button(second, "Show label choices").tap();
  await second.getByRole("combobox", { name: "Stage 1" }).waitFor();
  await second.getByLabel("Stage 4", { exact: true }).selectOption("TLS");
  await button(second, "Use a hint").tap();
  await second.getByText(/Hint · Name resolution/).waitFor();
  await button(second, "Submit first response").tap();
  await second.getByText(/Revisit stage 3/).waitFor();
  await second
    .getByText("Recognition with supplied choices.", { exact: false })
    .waitFor();
  await inspect(second, "diagram-mobile");
  await button(second, "Remind me in three days").tap();
  await second.getByText(/Optional recall ·/).waitFor();
  await button(second, "Follow-up").tap();
  await second.getByText(/Your follow-up opens/).waitFor();
  await button(second, "Postpone one day").tap();
  await saved(second);
  await button(second, "Skip follow-up").tap();
  await second.getByText(/Complete or review the diagram/).waitFor();
  await go(first, "interview");
  const explanation =
    "A cold request needs an address, a transport connection and a protected exchange.";
  await first.getByLabel("Your explanation in English").fill(explanation);
  await button(first, "Save for later").click();
  await saved(first);
  await go(second, "interview");
  assert.equal(
    await second.getByLabel("Your explanation in English").inputValue(),
    explanation,
  );
  await second
    .getByLabel("Your explanation in English")
    .fill(explanation + " I would also discuss reuse.");
  await mobile.setOffline(true);
  await button(second, "Submit first response").tap();
  await button(second, "Retry saved operation").waitFor();
  // Expire the session after reconnect reads, so the retry itself encounters the 401.
  await Promise.all([
    second.waitForResponse(r => r.url().endsWith("/api/study-preferences") && r.ok()),
    mobile.setOffline(false),
  ]);
  await mobile.clearCookies();
  await button(second, "Retry saved operation").tap();
  await login(second);
  await button(second, "Retry saved operation").tap();
  await second.getByRole("group", { name: "Optional self-review" }).waitFor();
  const rubricSave = second.waitForResponse(
    (r) => r.request().method() === "PUT" && r.url().includes("/api/theory/"),
  );
  await second.getByRole("checkbox").first().tap();
  assert.equal((await rubricSave).status(), 200);
  await saved(second);
  await second.reload();
  await second.getByRole("checkbox").first().waitFor();
  assert.ok(await second.getByRole("checkbox").first().isChecked());
  await first
    .getByLabel("Your explanation in English")
    .fill("Stale device response");
  await button(first, "Save for later").click();
  await button(first, "Compare latest save").click();
  await first
    .getByText(/Your device response · Stale device response/)
    .waitFor();
  await button(first, "Use server response").click();
  assert.equal(
    await first.getByLabel("Your explanation in English").inputValue(),
    explanation + " I would also discuss reuse.",
  );
  await go(first, "transfer");
  await first.getByLabel(/Which protocol produced/).fill("HTTP");
  await first.getByLabel(/Does the trace alone/).fill("no");
  await first
    .getByLabel(/Which two records/)
    .fill("Correlate ingress and handler logs.");
  assert.equal(
    await first.getByRole("heading", { name: "Compare the evidence" }).count(),
    0,
  );
  let op;
  await first.route(
    "**/api/theory/networks.journey-of-a-click%401",
    async (route) => {
      op = route.request().postDataJSON().operation;
      const committed = await route.fetch();
      assert.equal(committed.status(), 200);
      await route.abort();
    },
    { times: 1 },
  );
  await button(first, "Submit first response").click();
  await button(first, "Retry saved operation").waitFor();
  assert.equal(
    await first.getByRole("heading", { name: "Compare the evidence" }).count(),
    0,
  );
  const retry = first.waitForRequest((r) => r.method() === "PUT");
  await button(first, "Retry saved operation").click();
  assert.equal((await retry).postDataJSON().operation, op);
  await first.getByText(/Correlate the request ID across/).waitFor();
  await inspect(first, "transfer-desktop");
  await button(first, "Practice again").click();
  await first.getByLabel(/Which protocol produced/).fill("TCP");
  await first.getByLabel(/Does the trace alone/).fill("yes");
  await button(first, "Check practice response").click();
  await first.getByText(/Revisit answer 1/).waitFor();
  await first.reload();
  assert.equal(
    await first.getByLabel(/Which protocol produced/).inputValue(),
    "HTTP",
  );
  assert.equal(
    await first.getByLabel(/Does the trace alone/).inputValue(),
    "no",
  );
  const resources = await first.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => r.name),
  );
  assert.ok(resources.some((u) => /Revision-.*js/.test(u)));
  // Seed an already-due record only in this test process's isolated memory store.
  const { memoryTheory, applyProgress } =
    await import("../dist/api/theory/progress.js");
  const { networkRef } = await import("../dist/api/theory/contract.js");
  const earlier = new Date(Date.now() - 4 * 86400000);
  let fixture = applyProgress(
    networkRef,
    null,
    {
      expected: null,
      operation: crypto.randomUUID(),
      change: {
        visual: {
          edition: "journey.visual-recall@1",
          task: "diagram",
          action: "submit",
          answers: ["DNS", "TCP", "TLS", "HTTP"],
        },
      },
    },
    earlier,
  );
  fixture = applyProgress(
    networkRef,
    fixture,
    {
      expected: fixture.revision,
      operation: crypto.randomUUID(),
      change: {
        visual: {
          edition: "journey.visual-recall@1",
          task: "delayed",
          action: "schedule",
        },
      },
    },
    earlier,
  );
  memoryTheory.set(networkRef, fixture);
  await go(second, "delayed");
  await second.getByLabel("Stage 1", { exact: true }).fill("DNS");
  await button(second, "Save for later").tap();
  await saved(second);
  await go(first, "delayed");
  for (const [i, label] of ["TCP", "TLS", "HTTP"].entries())
    await first.getByLabel("Stage " + (i + 2), { exact: true }).fill(label);
  await button(first, "Submit first response").click();
  await first.getByRole("heading", { name: "Trace the connections" }).waitFor();
  assert.equal(await first.getByText("Matched ·", { exact: true }).count(), 4);
  assert.ok(memoryTheory.get(networkRef).visual.attempts.delayed.submittedAt);
  console.log(
    "Visual recall passed keyboard sequencing, mobile choices and hint, follow-up controls, cross-device draft and rubric, offline expiry recovery, lost receipt, replay and immutable results.",
  );
}
