import assert from "node:assert/strict";
export async function journey({ open, view, execute, post, programs, buttons }) {
  const ops = !!process.env.BOOT_OPS_UI;
  const id = ops ? "bug-cache" : "bug-transactions",
    route = ops
      ? "#learn/topic/spring:cache/spring-boot35-cache-debug"
      : "#learn/topic/spring:transactions/spring-boot35-transactions-debug";
  for (const [width, label] of process.env.API_ONLY
    ? []
    : [
        [1366, "desktop"],
        [390, "mobile"],
        [820, "tablet"],
      ]) {
    const p = await open(width, route);
    p.setDefaultTimeout(48000);
    const link = p.getByRole("button", { name: /Run Spring Boot · Repair/ }).first();
    await link.waitFor();
    assert.equal(
      await p.evaluate(
        () =>
          performance.getEntriesByType("resource").filter((x) => x.name.includes("/api/code/"))
            .length,
      ),
      0,
    );
    if (width === 390) await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    const start = Date.now();
    await link.click();
    const dlg = p.locator(".java-work"),
      code = dlg.locator(".cm-content");
    await code.waitFor();
    console.log(width, "workspace ms", Date.now() - start);
    const summary = (text) => dlg.locator("summary").filter({ hasText: text }).first();
    const shot = async (name) => {
      assert.ok(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      await p.screenshot({
        path:
          (ops ? "docs/images/batch-49l23/" : "docs/images/batch-49l22/") +
          label +
          "-" +
          name +
          ".png",
      });
    };
    const replace = async (source) => {
      await code.click();
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.insertText(source);
    };
    await summary("API client").click();
    const path = p.getByLabel("Path and query");
    if (width === 820) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((x) => [x.id, x.nodes[0].target]),
        ),
        [],
      );
      await shot("client");
      await p.close();
      continue;
    }
    const task = programs.get(id);
    if (width === 390) {
      if (ops) {
        const expected = task.reference["api/Api.java"].replace(
          'Map.of("amount",p.price())',
          'Collections.singletonMap("amount",p.price())',
        );
        assert.equal((await view(id)).source.files["api/Api.java"], expected);
        // CodeMirror renders only a viewport on small screens.
        await code.click();
        await dlg
          .getByLabel("Scrollable Java editor")
          .evaluate((e) => (e.scrollTop = e.scrollHeight));
        await code
          .getByText(/singletonMap/)
          .first()
          .waitFor({ state: "attached" });
      } else assert.ok((await code.innerText()).includes("rollbackFor"));
      await replace(task.starter.files["api/Api.java"]);
    }
    if (ops) {
      await summary("Investigate a failure").click();
      await path.fill("/api/price");
    } else await path.fill("/api/orders/A?n=13");
    await path.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("client");
    await buttons(p, "Send request").click();
    await summary("Run complete").waitFor();
    assert.ok((await view(id)).history[0].result.stdout.includes(ops ? "HTTP 200" : "HTTP 409"));
    await buttons(p, "Submit").click();
    await summary("Wrong answer").waitFor();
    assert.equal(
      (await view(id)).history[0].result.group,
      ops ? "Response body" : "Committed rows",
    );
    await summary("Inspect SQL").click();
    await summary("Inspect SQL").evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("failure");
    await replace(
      ops
        ? task.reference["api/Api.java"].replace(
            'Map.of("amount",p.price())',
            'Collections.singletonMap("amount",p.price())',
          )
        : task.reference["api/Api.java"].replace(
            "@Transactional public",
            "@Transactional(rollbackFor=RuntimeException.class) public",
          ),
    );
    await buttons(p, "Submit").click();
    await summary("Protected tests passed").waitFor();
    const submitted = (await view(id)).history[0];
    assert.ok(
      submitted.assisted && submitted.result.trace.includes(ops ? "1 read" : "rollbacks 1"),
    );
    console.log(label, submitted.result.trace.slice(0, 210));
    if (!(await summary("Inspect SQL").evaluate((e) => e.parentElement.open)))
      await summary("Inspect SQL").click();
    await summary("Inspect SQL").evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("passed");
    await summary("Interview and revision").click();
    if (width === 390) {
      await p.context().setOffline(true);
      await code.click();
      await p.keyboard.insertText("// offline draft\n");
      await p.getByText("Offline · local draft").waitFor();
      const current = await view(id);
      await post(id, {
        action: "save",
        expected: current.version,
        source: {
          ...current.source,
          files: {
            ...current.source.files,
            "api/Api.java": "// other device\n" + current.source.files["api/Api.java"],
          },
        },
      });
      await p.context().setOffline(false);
      await p.getByText(/Another saved version/).waitFor();
      assert.ok((await code.innerText()).includes("offline draft"));
      await buttons(p, "Use saved copy").click();
      await buttons(p, "Return to lesson").click();
      await link.waitFor();
    }
    await p.close();
  }
  const uid = "web-mvc",
    task = programs.get(uid),
    source = { ...task.starter, files: task.reference };
  for (const mode of ["compile", "custom", "run"]) {
    const result = await execute(uid, source, mode);
    console.log(
      mode,
      result.status,
      result.time,
      result.stdout?.slice(0, 130),
      result.stderr?.slice(0, 180),
    );
    assert.equal(result.status, { compile: "compiled", custom: "ran", run: "ran" }[mode]);
  }
  const tests = {
    ...source,
    files: {
      ...source.files,
      "api/Checks.java": source.files["api/Checks.java"].replace(
        ".andExpect(status()",
        '.andExpect(jsonPath("$.id").value(2)).andExpect(status()',
      ),
    },
  };
  const testResult = await execute(uid, tests, "custom");
  console.log("test comparison", testResult.group);
  assert.equal(testResult.group, "Edited tests failed on the repair starter");
  const pending = execute(uid, source);
  for (let i = 0; i < 50; i++) {
    const v = await view(uid);
    if (v.pending) {
      await post(uid, { action: "stop", op: v.pending });
      break;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal((await pending).status, "cancelled");
  const privateFail = {
    ...source,
    files: {
      ...source.files,
      "api/Api.java": source.files["api/Api.java"].replace('"id",id', '"id",id==18?7:id'),
    },
  };
  const hidden = await execute(uid, privateFail);
  assert.equal(hidden.group, "Protected API or database behavior");
  assert.ok(!hidden.stdout.includes('"id": 18'));
  const bad = await execute(
    uid,
    {
      ...source,
      input: JSON.stringify({ ...JSON.parse(source.input), path: "https://example.org" }),
    },
    "run",
  );
  assert.equal(bad.status, "wrong");
  const flood = {
    ...source,
    files: {
      ...source.files,
      "Main.java":
        'public class Main {public static void main(String[] args){System.out.print("x".repeat(65536));}}',
    },
  };
  assert.equal((await execute(uid, flood, "run")).status, "output");
  delete process.env.CAREER_BOOT_IMAGE;
  assert.equal((await view(uid)).ready, false);
  console.log(
    "cancellation, recovery, protected case, destination restriction, missing image passed",
  );
}
