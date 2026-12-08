import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  configFile: "scripts/theory-vite.mjs",
  preview: { host: "127.0.0.1", port: 0 },
});
const base = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: mobile ? 320 : 1360, height: 900 },
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (req) => requests.push(req.url()));
    async function inspect() {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.DSA_AXE_PATH) {
        await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
        const violations = await page.evaluate(async () =>
          (await window.axe.run()).violations.map(({ id, nodes }) => [
            id,
            nodes.map((n) => n.target),
          ]),
        );
        assert.deepEqual(violations, []);
      }
    }
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.clock.setFixedTime(new Date("2027-01-08T04:00:00Z"));
    await page.goto(base);
    await page.getByRole("heading", { name: "The Last Ticket" }).waitFor();
    assert.ok(!requests.some((url) => /assets\/Evaluation-/.test(url)));
    await page.goto(base + "?evaluation");
    await page
      .getByRole("heading", { name: "Evaluate The Last Ticket" })
      .waitFor();
    await inspect();
    await page
      .getByLabel("Learning format")
      .selectOption(mobile ? "written" : "interactive");
    await page.getByLabel("Transfer order").selectOption(mobile ? "BA" : "AB");
    await page
      .getByLabel("Prior exposure")
      .selectOption(mobile ? "known" : "none");
    await page.getByRole("checkbox").check();
    await button("Start learning").click();
    if (mobile) {
      await page.getByText("Inspect the two receipts").click();
      await page.getByRole("table", { name: "Two confirmations" }).waitFor();
      await inspect();
    } else {
      assert.equal(await button("Recall").count(), 0);
      await page.getByRole("button", { name: /The race/ }).click();
      await button("Read 2").click();
      await page.reload();
      await page
        .getByRole("heading", { name: "B sees an open seat" })
        .waitFor();
      await page.getByRole("button", { name: /Field card/ }).click();
    }
    await button("I could explain it now").click();
    await page.getByRole("button", { name: /Continue to assessment/ }).click();
    await page
      .getByRole("heading", { name: "Independent assessment" })
      .waitFor();
    await inspect();
    assert.equal(
      await page.getByText("Compare with the rubric", { exact: true }).count(),
      0,
    );
    assert.equal(await page.getByText(/RETURNING id/).count(), 0);
    assert.equal(
      await page
        .getByText(mobile ? /Cleanup workers reclaim/ : /A kiosk uses/, {
          exact: false,
        })
        .count(),
      0,
    );
    const fields = page.getByRole("textbox");
    await fields.nth(0).fill("SYNTHETIC answer");
    await page.reload();
    assert.equal(await fields.nth(0).inputValue(), "SYNTHETIC answer");
    for (const i of [1, 2]) await fields.nth(i).fill("SYNTHETIC answer " + i);
    for (const [name, value] of [
      [/How mentally demanding/, "3"],
      [/How enjoyable/, "4"],
      [/Would you start/, "Unsure"],
    ])
      await page.getByLabel(name).selectOption(value);
    await page.getByRole("checkbox", { name: /I received help/ }).check();
    await button("Submit immediate responses").click();
    await page
      .getByRole("heading", { name: "Return for the follow-up" })
      .waitFor();
    assert.equal(await fields.count(), 0);
    await page.clock.setFixedTime(new Date("2027-01-15T03:59:59Z"));
    await page.reload();
    await page
      .getByRole("heading", { name: "Return for the follow-up" })
      .waitFor();
    await page.clock.setFixedTime(new Date("2027-01-15T04:00:00Z"));
    await page.getByRole("heading", { name: "Seven-day follow-up" }).waitFor();
    const followUp = page.getByText(
      mobile ? /Cleanup workers reclaim/ : /A kiosk uses/,
    );
    await followUp.waitFor();
    for (const i of [0, 1])
      await fields.nth(i).fill("SYNTHETIC follow-up " + i);
    assert.equal(
      await page.getByRole("checkbox", { name: /I received help/ }).isChecked(),
      false,
    );
    await button("Submit follow-up responses").click();
    await page.getByRole("heading", { name: "Session complete" }).waitFor();
    const downloading = page.waitForEvent("download");
    await button("Export JSON").click();
    const exported = JSON.parse(
      await readFile(await (await downloading).path(), "utf8"),
    );
    assert.equal(exported.format, mobile ? "written" : "interactive");
    assert.equal(exported.priorExposure, mobile ? "known" : "none");
    assert.equal(exported.delayed.at - exported.immediate.at, 7 * 86_400_000);
    assert.equal(exported.immediate.responses.assisted, "yes");
    assert.equal(exported.immediate.responses.interview, "SYNTHETIC answer");
    assert.equal(
      exported.delayed.responses[mobile ? "lease" : "voucher"],
      "SYNTHETIC follow-up 1",
    );
    assert.ok(
      exported.readyAt >= exported.startedAt &&
        exported.studyEndedAt >= exported.readyAt,
    );
    await page.getByRole("link", { name: "Return to sessions" }).click();
    await button("Delete session").click();
    await button("Confirm local deletion").click();
    await page.getByText("No sessions yet.").waitFor();
    assert.equal(
      await page.evaluate(
        (id) => Object.keys(localStorage).some((key) => key.endsWith(id)),
        exported.id,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    assert.ok(
      requests.every(
        (url) => new URL(url).origin === base && !url.includes("/api/"),
      ),
    );
    await context.close();
  }
  console.log(
    "Both formats completed synthetic browser sessions, including reload, seven-day assessment, export and deletion.",
  );
} finally {
  await browser?.close();
  await server.close();
}
