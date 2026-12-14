import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
try {
  await server.listen();
  for (const path of [
    "src/api/engineering/cases.ts",
    "scripts/lending-client.html",
    "dist/api/engineering/cases.js",
    "tests/engineering.test.ts",
    "docs/sprint-batch-21-software-engineering-lab.md",
  ]) {
    const response = await fetch(server.resolvedUrls.local[0] + path);
    assert.ok(
      [403, 404].includes(response.status),
      path + " " + response.status,
    );
  }
  console.log("private paths denied");
} finally {
  await server.close();
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366])
    for (const broken of [true, false]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      await page.goto(
        new URL(
          "../scripts/lending-client.html?" + (broken ? "broken" : "fixed"),
          import.meta.url,
        ).href,
      );
      const input = page.getByLabel("Book number"),
        mode = page.getByLabel("Next reply");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.ok(await input.evaluate((el) => el === document.activeElement));
      const send = async (book, reply = "ok") => {
        await mode.selectOption(reply);
        await input.fill(book);
        await input.press("Enter");
      };
      const count = () => page.locator("li").count();
      for (const value of ["", "0", "1000"]) {
        await send(value);
        assert.equal(await input.getAttribute("aria-invalid"), "true");
        assert.equal(await count(), 0);
      }
      await send("42", "lost");
      assert.equal(await input.inputValue(), "42");
      await input.press("Enter");
      assert.equal(await count(), broken ? 2 : 1);
      await send("43");
      assert.equal(await count(), broken ? 3 : 2);
      assert.equal(
        await page.locator("output").innerText(),
        "Confirmed book 43",
      );
      await page.reload();
      await send("42", "late");
      await send("43");
      await input.fill("44");
      await page
        .getByRole("button", { name: "Deliver held replies" })
        .press("Enter");
      assert.equal(
        await page.locator("output").innerText(),
        "Confirmed book " + (broken ? 42 : 43),
      );
      assert.equal(await input.inputValue(), "44");
      assert.equal(await count(), 2);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.waitForFunction(
        () => performance.getEntriesByType("measure").length === 2,
      );
      console.log(
        width,
        broken ? "broken" : "fixed",
        await page.evaluate(() =>
          performance.getEntriesByType("measure").map((e) => e.duration),
        ),
      );
      if (!broken) {
        if (process.env.DSA_AXE_PATH) {
          await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
          assert.deepEqual(
            await page.evaluate(async () =>
              (await window.axe.run()).violations.map((v) => v.id),
            ),
            [],
          );
        }
        if (process.env.DSA_LAB_SHOTS)
          await page.screenshot({
            fullPage: true,
            path: process.env.DSA_LAB_SHOTS + "/offline-" + width + ".png",
          });
      }
      await page.close();
    }
} finally {
  await browser.close();
}
