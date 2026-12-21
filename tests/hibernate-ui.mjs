import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
export async function journey({ open, view, execute, p, post, base, programs, buttons }) {
  const id = "fix-n-plus-one",
    route = "#learn/topic/hibernate:n-plus-one/orm-orm66-n-plus-one-debug";
  async function shot(page, name) {
    const dlg = page.locator(".java-work");
    assert.ok(await dlg.evaluate((e) => e.clientWidth + 1 >= e.scrollWidth));
    await page.screenshot({ path: "docs/images/batch-49l21/" + name + ".png" });
  }
  async function launch(page) {
    page.setDefaultTimeout(24000);
    const link = page.getByRole("button", { name: /Run Hibernate · Repair/ }).first();
    await link.waitFor();
    const start = Date.now();
    await link.click();
    await page.locator(".java-work .cm-content").waitFor();
    console.log("editor", page.viewportSize().width, Date.now() - start);
  }
  await p.goto(base + route);
  await launch(p);
  await shot(p, "desktop");
  await buttons(p, "Submit").click();
  const diag = p.locator(".java-work summary").filter({ hasText: "Inspect SQL" });
  await diag.click();
  await diag.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await shot(p, "failure");
  const v = await view(id);
  assert.equal(v.history[0].result.group, "Read budget");
  assert.ok(v.history[0].assisted);
  const alt = {
    ...v.source,
    files: {
      ...v.source.files,
      "Main.java": programs
        .get(id)
        .reference["Main.java"].replace("left join fetch", "left outer join fetch"),
    },
  };
  await buttons(p, "Return to lesson").click();
  const good = await execute(id, alt);
  console.log("alternative", good);
  assert.equal(good.status, "accepted");
  for (const [width, name] of [
    [1366, "success"],
    [820, "tablet"],
    [390, "mobile"],
  ]) {
    const page = await open(width, route);
    await launch(page);
    const detail = page.locator(".java-work summary").filter({ hasText: "Inspect SQL" });
    await detail.click();
    await detail.evaluate((e) => e.scrollIntoView({ block: "center" }));
    assert.ok(
      (await page.locator(".java-work .cm-content").innerText()).includes("left outer join"),
    );
    await shot(page, name);
    if (width === 820) {
      await page.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await page.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
    }
    if (width === 390) {
      await page.context().setOffline(true);
      await page.locator(".cm-content").click();
      await page.keyboard.insertText("// offline draft\n");
      await page.getByText("Offline · local draft").waitFor();
      const current = await view(id);
      const remote = {
        ...current.source,
        files: {
          ...current.source.files,
          "Main.java": "// desktop draft\n" + current.source.files["Main.java"],
        },
      };
      await post(id, { action: "save", expected: current.version, source: remote });
      await page.context().setOffline(false);
      await page.getByText(/Another saved version/).waitFor();
      assert.ok((await page.locator(".cm-content").innerText()).includes("offline draft"));
      await buttons(page, "Use saved copy").click();
      await page
        .getByText(/desktop draft/)
        .first()
        .waitFor();
      console.log("offline divergence and explicit saved copy recovery passed");
    }
    await page.close();
  }
  const task = programs.get("orm-context");
  const code = { ...task.starter, files: task.reference };
  for (const mode of ["compile", "custom", "run"]) {
    const result = await execute("orm-context", code, mode);
    console.log(mode, result.status, result.time, result.stderr);
    assert.equal(result.status, { compile: "compiled", custom: "ran", run: "sample" }[mode]);
  }
  const uid = "orm-context",
    op = randomUUID();
  await post(uid, {
    op,
    action: "start",
    expected: (await view(uid)).version,
    mode: "submit",
    source: code,
    assisted: false,
  });
  await new Promise((r) => setTimeout(r, 1100));
  await post(uid, { op, action: "stop" });
  for (let i = 0; i < 60 && (await view(uid)).pending; i++)
    await new Promise((r) => setTimeout(r, 300));
  assert.equal((await view(uid)).history[0].result.status, "cancelled");
  const wrong = {
    ...code,
    files: { ...code.files, "Main.java": code.files["Main.java"].replace("after.cents", "100") },
  };
  const hidden = await execute(uid, wrong);
  assert.equal(hidden.group, "Protected behavior");
  assert.ok(!JSON.stringify(hidden).includes("231"));
  const loop = {
    ...code,
    files: {
      ...code.files,
      "Main.java": task.starter.files["Main.java"].replace('return "TODO";', "while(true){}"),
    },
  };
  assert.equal((await execute(uid, loop, "run")).status, "timeout");
  delete process.env.CAREER_ORM_IMAGE;
  assert.equal((await view(uid)).ready, false);
  assert.equal((await view(uid)).source.files["Main.java"], loop.files["Main.java"]);
  console.log("cancel, restart, protected output, timeout and offline editor passed");
}
