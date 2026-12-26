import assert from "node:assert/strict";
export async function journey({ open, programs, view }) {
  const shots = process.env.FRONT_SHOTS || "docs/images/batch-49l32";
  for (const width of [1366, 390]) {
    const p = await open(width, "#practice?id=frontend%3Atesting&exercise=ui-form-checks");
    p.setDefaultTimeout(30000);
    await p.emulateMedia({ reducedMotion: "reduce" });
    const launch = p
      .getByRole("button", { name: /Open browser lab · Test a quantity form/ })
      .first();
    await launch.waitFor({ timeout: 12000 }).catch(async (error) => {
      console.log(p.url(), (await p.locator("body").innerText()).slice(0, 1000));
      throw error;
    });
    if (width === 390) await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    if (width === 390) await launch.tap();
    else {
      await launch.focus();
      await p.keyboard.press("Enter");
    }
    const lab = p.locator(".java-work"),
      src = lab.locator(".cm-content");
    const button = (name) => lab.getByRole("button", { name, exact: true });
    await src.waitFor();
    const files = lab.getByLabel("Active browser file");
    assert.equal(await files.inputValue(), "Checks.json");
    const snap = async (name) => {
      assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      await p.screenshot({ path: shots + "/" + name + ".png", animations: "disabled" });
    };
    await src.focus();
    await p.keyboard.press("ControlOrMeta+a");
    const plan = programs.get("ui-form-checks").reference["Checks.json"];
    await p.keyboard.insertText(plan + "\n".repeat(200));
    await lab.getByText("Saved", { exact: true }).first().waitFor();
    assert.ok((await view("ui-form-checks")).source.files["Checks.json"].length > 200);
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.press("ArrowLeft");
    if (width === 1366) {
      await p.keyboard.press("Escape");
      await button("Return to lesson").waitFor();
      const dpr = await p.evaluate(() => devicePixelRatio);
      for (let n = 0; n < 5; n++) await p.keyboard.press("ControlOrMeta+=");
      const zoom = (await p.evaluate(() => devicePixelRatio)) / dpr;
      console.log("native zoom ratio", zoom);
      if (zoom !== 2) await p.setViewportSize({ width: 683, height: 480 });
      await snap("compact-tests");
      await p.keyboard.press("ControlOrMeta+0");
      await p.setViewportSize({ width, height: 960 });
      await button("Run my tests").focus();
      await p.keyboard.press("Enter");
      await lab
        .getByText(/Healthy fixture passed/)
        .first()
        .waitFor();
      await button("Submit").click();
      await lab
        .getByText(/4\/4 injected/)
        .first()
        .waitFor();
      await lab
        .getByText(/4\/4 injected/)
        .first()
        .scrollIntoViewIfNeeded();
      await snap("desktop-tests");
    } else {
      await button("Preview").tap();
      await lab.locator(".browser-preview img").waitFor();
      await button("Tab").tap();
      await lab.getByText(/1 action/).waitFor();
      await lab.getByLabel("Text for focused control").fill("4");
      await button("Type").tap();
      await lab.getByText(/2 actions/).waitFor();
      await button("Enter").tap();
      await lab.getByText(/3 actions/).waitFor();
      await lab.getByText("Text preview and controls").tap();
      const tree = lab.locator(".browser-preview pre").first();
      await tree.filter({ hasText: "Invalid" }).waitFor();
      await tree.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await snap("mobile-tree");
    }
    await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await window.axe.run(".java-work")).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
    await button("Return to lesson").click();
    await lab.waitFor({ state: "detached" });
    if (width === 1366) assert.ok(await launch.evaluate((e) => e.matches(":focus")));
    await p.close();
    console.log("access", width, "passed");
  }
}
