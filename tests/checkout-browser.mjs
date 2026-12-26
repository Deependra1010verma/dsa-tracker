import assert from "node:assert/strict";
export async function journey({ open, view, post, programs, buttons }) {
  const home = "#career/projects/receipts";
  for (const [width, name] of [
    [1366, "desktop"],
    [390, "mobile"],
    [820, "tablet"],
  ]) {
    const p = await open(width, home);
    p.setDefaultTimeout(60000);
    if (name === "mobile")
      await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    if (name === "desktop") await buttons(p, "Start receipt project").click();
    await p.getByRole("link", { name: "Rehearse release and recovery", exact: true }).click();
    await p.getByText("Build the receipt REST service", { exact: true }).click();
    await p.getByText("Recover a checkout across services", { exact: true }).click();
    await p.getByRole("button", { name: /Run Spring Boot · Receipt checkout/ }).click();
    const lab = p.locator(".java-work"),
      code = lab.locator(".cm-content");
    await code.waitFor();
    const shot = async (key) => {
      assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      await p.screenshot({
        path: "docs/images/batch-49l24/" + name + "-" + key + ".png",
        animations: "disabled",
      });
    };
    if (name === "tablet") {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
      await shot("workspace");
      await p.close();
      continue;
    }
    const id = "web-checkout",
      task = programs.get(id);
    const replace = async (s) => {
      await code.click();
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.insertText(s);
    };
    const alt = task.reference["api/Api.java"].replace(
      'Map.of("stock",Integer.valueOf(v))',
      'Collections.singletonMap("stock",Integer.parseInt(v))',
    );
    if (name === "mobile") {
      assert.equal((await view(id)).source.files["api/Api.java"], alt);
      await replace(task.starter.files["api/Api.java"]);
    }
    const summary = (x) => lab.locator("summary").filter({ hasText: x }).first();
    await summary("API client").click();
    await buttons(p, "Send request").click();
    await summary("Run complete").waitFor();
    assert.match((await view(id)).history[0].result.stdout, /stock/);
    await buttons(p, "Submit").click();
    await summary("Wrong answer").waitFor();
    assert.equal((await view(id)).history[0].result.group, "Cache value or TTL");
    await summary("Order timeline and SQL").click();
    await lab
      .locator(".order-trace li")
      .last()
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("failure");
    await replace(alt);
    await buttons(p, "Submit").click();
    await summary("Protected tests passed").waitFor();
    const saved = (await view(id)).history[0];
    assert.ok(saved.assisted);
    assert.match(saved.result.trace, /notify offset unset · unacknowledged 2/);
    assert.match(saved.result.trace, /notify offset 2 · unacknowledged 0/);
    console.log(name, saved.result.ms, saved.result.trace.split("Build and socket readiness")[0]);
    if (!(await summary("Order timeline and SQL").evaluate((e) => e.parentElement.open)))
      await summary("Order timeline and SQL").click();
    await lab
      .locator(".order-trace li")
      .last()
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("replay");
    await summary("Last request and database rows").click();
    await summary("Last request and database rows").evaluate((e) =>
      e.scrollIntoView({ block: "center" }),
    );
    await shot("database");
    if (name === "mobile") {
      const legacy = await view(id);
      await p.context().setOffline(true);
      await replace("// offline draft\n" + alt);
      await p.getByText("Offline · local draft").waitFor();
      await post(id, {
        action: "save",
        expected: legacy.version,
        source: {
          ...legacy.source,
          files: { ...legacy.source.files, "api/Api.java": "// other device\n" + alt },
        },
      });
      await p.context().setOffline(false);
      await p.getByText(/Another saved version/).waitFor();
      // CodeMirror only mounts visible lines. Move to the first line of the long file.
      await code.click();
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.press("ArrowLeft");
      await code
        .getByText(/offline draft/)
        .first()
        .waitFor();
      await buttons(p, "Use saved copy").click();
      await code
        .getByText(/other device/)
        .first()
        .waitFor();
    }
    await buttons(p, "Apply changed constraints").click();
    await lab
      .getByText(/Reserve inventory while retaining/)
      .first()
      .waitFor();
    const changed = programs.get("web-backorder");
    await replace(changed.reference["api/Api.java"]);
    const previous = (await view("web-backorder")).history[0]?.op;
    await buttons(p, "Submit").click();
    await summary("Protected tests passed").waitFor();
    for (let i = 0; i < 120 && (await view("web-backorder")).history[0]?.op === previous; i++)
      await new Promise((r) => setTimeout(r, 500));
    const attempt = (await view("web-backorder")).history[0];
    assert.notEqual(attempt.op, previous);
    assert.equal(attempt.result.status, "accepted");
    assert.ok(!attempt.assisted);
    await p.close();
  }
}
