import assert from "node:assert/strict";
export async function journey({ open, view, programs, buttons }) {
  const shots = process.env.FRONT_SHOTS || "docs/images/batch-49l3";
  for (const [width, key, id, title] of [
    [1366, "desktop", "ui-ledger", "Session and paged receipts"],
    [390, "mobile", "ui-receipts", "Receipt inventory · connected API"],
  ]) {
    const field = process.env.FDE_CLIENT;
    const client = width === 1366 ? "receipts" : "inventory";
    const p = await open(
      width,
      field ? "#career/projects/fde/" + client : "#career/projects/receipts",
    );
    p.setDefaultTimeout(68000);
    if (field) {
      const save = async (name) => {
        const posted = p.waitForResponse(
          (r) =>
            r.url().endsWith("/api/career") && r.request().method() === "POST",
        );
        await buttons(p, name).click();
        assert.equal((await posted).status(), 200);
        await p.locator(".career-body:not([disabled])").waitFor();
      };
      await save("Meet the customer");
      await save("Who does what today?");
      await save("Which rows fail?");
      for (const [name, text] of [
        [
          "Send recap",
          "Confirm the process owner and the duplicate reporting window.",
        ],
        [
          "Submit proposal",
          "Reconcile by tenant. Report rejects and bound retry latency.",
        ],
        [
          "Save design",
          "Keep a scoped key and durable state. Alert on mismatched replay.",
        ],
      ]) {
        await p.locator(".fieldwork textarea").fill(text);
        await save(name);
      }
      await p.getByText("Implementation labs and evidence").click();
    } else {
      if (width === 1366) await buttons(p, "Start receipt project").click();
      else
        await p.evaluate(
          () => (document.documentElement.dataset.theme = "dark"),
        );
      await p
        .getByRole("link", {
          name: "Rehearse release and recovery",
          exact: true,
        })
        .click();
      await p.getByText("Connect the React client", { exact: true }).click();
    }
    const link = buttons(p, "Open browser lab · " + title);
    await link.waitFor();
    const resources = await p.evaluate(() =>
      performance.getEntriesByType("resource").map((e) => e.name),
    );
    assert.equal(
      resources.filter(
        (r) => r.includes("/api/code/") || /\/assets\/Lab-.*\.js/.test(r),
      ).length,
      0,
    );
    const started = Date.now();
    await link.click();
    const lab = p.locator(".java-work"),
      editor = lab.locator(".cm-content");
    await editor.waitFor();
    console.log(key, "cold editor", Date.now() - started);
    const code = programs
      .get(id)
      .reference["Solution.tsx"].replaceAll("!r.ok", "r.ok === false");
    await editor.click();
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.insertText(code);
    await lab.getByText("Saved", { exact: true }).waitFor();
    const preview = Date.now();
    await buttons(p, "Preview").click();
    const shot = lab.locator(".browser-preview img");
    await shot.waitFor();
    console.log(key, "connected preview", Date.now() - preview);
    if (width === 1366) {
      const warm = Date.now();
      await buttons(p, "Tab").click();
      await lab.getByText(/1 action/).waitFor();
      await buttons(p, "Enter").click();
      await lab.getByText(/2 actions/).waitFor();
      console.log("connected Tab and Enter", Date.now() - warm);
    }
    await shot.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.screenshot({
      path: shots + "/" + key + "-service.png",
      animations: "disabled",
    });
    await buttons(p, "Submit").click();
    await lab
      .locator("summary")
      .filter({ hasText: "Protected tests passed" })
      .first()
      .waitFor();
    const attempt = (await view(id)).history[0];
    assert.equal(attempt.assisted, false);
    assert.match(attempt.result.trace, /PostgreSQL/);
    console.log(id, attempt.result.ms, attempt.result.trace);
    const log = lab
      .locator("summary")
      .filter({ hasText: "Request log" })
      .first();
    await log.click();
    await log.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.screenshot({
      path: shots + "/" + key + "-evidence.png",
      animations: "disabled",
    });
    assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    if (field) {
      const res = await p.request.get(new URL("/api/career", p.url()).href);
      const s = await res.json();
      const record = s.field.find((x) => x.id === client);
      assert.equal(record.evidence.find((x) => x.key === id).independent, true);
      assert.equal(s.engagements[client].notes.length, 3);
      assert.equal(record.change, undefined);
    }
    await p.close();
  }
}
