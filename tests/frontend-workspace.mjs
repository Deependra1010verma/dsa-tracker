import assert from "node:assert/strict";
export async function journey({ open, view, execute, post, programs, endpoint, base, p: account }) {
  const guest = await account.context().browser().newContext();
  try {
    assert.equal((await guest.request.get(endpoint + "ui-forms")).status(), 401);
    assert.equal(
      (
        await guest.request.post(endpoint + "ui-forms", {
          data: { action: "preview", op: crypto.randomUUID() },
        })
      ).status(),
      401,
    );
  } finally {
    await guest.close();
  }
  const seed = async (data) => {
    const expected = (await (await account.request.get(base + "api/career")).json()).revision;
    const id = crypto.randomUUID();
    const result = await account.request.post(base + "api/career", {
      headers: { origin: new URL(base).origin },
      data: { id, expected, action: "defense", data },
    });
    assert.equal(result.status(), 200, (await result.text()).slice(0, 180));
    return id;
  };
  const race = "ui-races";
  const round = await seed({
    op: "start",
    key: "frontend:races",
    minutes: 5,
    guided: false,
    edition: 1,
  });
  assert.equal((await account.request.get(endpoint + race)).status(), 403);
  await seed({
    op: "submit",
    round,
    step: "first",
    choice: 0,
    help: false,
    base: "",
    confidence: "Certain",
    text: "Associate each completion with its request generation.",
  });
  const locked = await view(race);
  assert.ok(locked.timed && !locked.reference && !locked.repair);
  const hint = await account.request.post(endpoint + race, {
    data: { op: crypto.randomUUID(), expected: locked.version, action: "hint" },
  });
  assert.equal(hint.status(), 400);
  assert.equal(
    (await execute(race, { files: programs.get(race).reference, input: "" })).status,
    "accepted",
  );
  const attempt = (await view(race)).history[0];
  assert.ok(attempt.withinTime && !attempt.assisted && attempt.round === round);
  console.log("Timed browser assessment and locked hints passed");
  if (process.env.TIMED_ONLY) return;
  const task = programs.get("ui-forms"),
    id = "ui-forms";
  const alt = task.reference["Solution.tsx"]
    .replace("min={1}", 'min="1"')
    .replace("max={5000}", 'max="5000"');
  const shots = process.env.FRONT_SHOTS || "docs/images/batch-49l3";
  for (const [width, name] of [
    [1366, "desktop"],
    [390, "mobile"],
    [820, "tablet"],
  ]) {
    const p = await open(width, "#learn/topic/frontend:forms/ui-forms-debug");
    p.setDefaultTimeout(26000);
    if (width === 390) await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await p
      .getByRole("button", { name: /Open browser lab · Amount validation/ })
      .first()
      .click();
    const lab = p.locator(".java-work"),
      code = lab.locator(".cm-content");
    await code.waitFor();
    const shot = async (s) => {
      assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      await p.screenshot({ path: shots + "/" + name + "-" + s + ".png", animations: "disabled" });
    };
    const button = (n) => lab.getByRole("button", { name: n, exact: true });
    const replace = async (v) => {
      await code.click();
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.insertText(v);
    };
    const summary = (s) => lab.locator("summary").filter({ hasText: s }).first();
    const preview = lab.locator(".browser-preview img");
    if (width === 1366) {
      assert.ok(!(await view(id)).repair);
      await button("Unlock guided repair").click();
      await button("Load faulty example").click();
      await lab.getByText("Saved", { exact: true }).first().waitFor();
      await code
        .getByText(/min=/)
        .first()
        .waitFor({ timeout: 1800 })
        .catch(() => {});
    }
    if (width === 1366) {
      const select = lab.getByLabel("Active browser file");
      await select.selectOption("style.css");
      await p.reload();
      await code.waitFor();
      assert.equal(await select.inputValue(), "style.css");
      await select.selectOption("Solution.tsx");
    }
    await shot("editor");
    if (width === 390) assert.equal((await view(id)).source.files["Solution.tsx"], alt);
    const start = Date.now();
    await button("Preview").click();
    await preview.waitFor();
    console.log(name, "preview ms", Date.now() - start);
    await preview.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot("preview");
    if (width === 820) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(async () =>
          (await window.axe.run(".java-work")).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
      await p.close();
      continue;
    }
    if (width === 1366) {
      const select = lab.getByLabel("Active browser file");
      await select.selectOption("style.css");
      await replace(task.starter.files["style.css"] + "\nbody { line-height: 1.4 }");
      await lab.getByText("Saved", { exact: true }).first().waitFor();
      const rebuild = Date.now();
      await p.waitForResponse(
        (r) =>
          r.url().endsWith("/api/code/" + id) &&
          r.request().method() === "POST" &&
          r.request().postDataJSON().action === "preview",
      );
      await p.waitForFunction(() => !document.querySelector('.browser-preview [aria-busy="true"]'));
      console.log("stylesheet rebuild ms", Date.now() - rebuild);
      await select.selectOption("Solution.tsx");
      const warm = Date.now();
      await button("Tab").click();
      await lab.getByText(/1 action/).waitFor();
      await p.getByLabel("Text for focused control").fill("250");
      await button("Type").click();
      await lab.getByText(/2 actions/).waitFor();
      await button("Enter").click();
      await lab.getByText(/3 actions/).waitFor();
      console.log("three live steps ms", Date.now() - warm);
      await preview.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await shot("confirmation");
      await button("Submit").click();
      await summary("Wrong answer").waitFor();
      await replace(alt);
      await button("Compile").click();
      await summary("Compiled").waitFor();
      await button("Test interactions").click();
      await summary("Sample passed").waitFor();
      await button("Submit").click();
      await summary("Protected tests passed").waitFor();
      assert.ok((await view(id)).history[0].assisted);
      await summary("Protected tests passed").evaluate((e) =>
        e.scrollIntoView({ block: "center" }),
      );
      await shot("passed");
      await summary("Submission history").click();
      const original = lab
        .locator("details")
        .filter({ has: p.locator("summary").filter({ hasText: "Wrong answer" }) })
        .last();
      await original.locator("summary").first().click();
      await original.getByRole("button", { name: "Restore this version" }).click();
      await lab.getByText("Saved", { exact: true }).first().waitFor();
      assert.equal(
        (await view(id)).source.files["Solution.tsx"],
        task.starter.files["Solution.tsx"],
      );
      await replace(alt);
      await lab.getByText("Saved", { exact: true }).first().waitFor();
    } else {
      const saved = await view(id);
      await p.context().setOffline(true);
      await replace("// phone draft\n" + alt);
      await p.getByText("Offline · local draft").waitFor();
      await post(id, {
        action: "save",
        expected: saved.version,
        source: {
          ...saved.source,
          files: { ...saved.source.files, "Solution.tsx": "// new desktop copy\n" + alt },
        },
      });
      await p.context().setOffline(false);
      await p.getByText(/Another saved version/).waitFor();
      await code.click();
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.press("ArrowLeft");
      await code.getByText(/phone draft/).waitFor();
      await button("Use saved copy").click();
      await code.getByText(/new desktop copy/).waitFor();
    }
    await p.close();
  }
  const previous = await view(id);
  const bad = await account.request.post(endpoint + id, {
    data: {
      action: "start",
      op: crypto.randomUUID(),
      expected: previous.version,
      mode: "submit",
      assisted: false,
      source: task.starter,
    },
  });
  assert.equal(bad.status(), 409);
  const source = (code) => ({ files: { ...task.reference, "Solution.tsx": code }, input: "" });
  for (const [code, mode, status] of [
    ["export default function (", "compile", "compile"],
    ["const v:string=3;\n" + alt, "compile", "compile"],
    ['export default function Solution(){throw Error("Broken mount")}', "run", "runtime"],
  ]) {
    const result = await execute(id, source(code), mode);
    console.log(status, result.status, result.stderr?.slice(0, 120));
    assert.equal(result.status, status);
  }
  const independent = source(`import {useState} from "react";
import {valid} from "./amount";
export default function Alternative(){
  const [raw, edit] = useState("");
  const [message, display] = useState("");
  return <form onSubmit={event=>{
    event.preventDefault();
    display(valid(raw) ? Number(raw)+" cents accepted" : "Invalid");
  }}>
    <label>Amount in cents<input value={raw} onChange={event=>{
      edit(event.target.value); display("");
    }}/></label>
    <button>Confirm</button><output>{message}</output>
  </form>
}`);
  independent.files["amount.ts"] =
    "export function valid(s:string){const n=Number(s);return Number.isInteger(n)&&n>=1&&n<=5000}";
  const pinned = process.env.CAREER_BROWSER_IMAGE;
  try {
    delete process.env.CAREER_BROWSER_IMAGE;
    const stopped = await view(id);
    assert.equal(stopped.ready, false);
    const { version } = await post(id, {
      action: "save",
      expected: stopped.version,
      source: independent,
    });
    const disabled = await account.request.post(endpoint + id, {
      data: {
        op: crypto.randomUUID(),
        action: "preview",
        expected: version,
        source: independent,
        actions: [],
        width: 360,
      },
    });
    assert.equal(disabled.status(), 503);
    assert.deepEqual((await view(id)).source, independent);
  } finally {
    process.env.CAREER_BROWSER_IMAGE = pinned;
  }
  assert.equal((await execute(id, independent, "compile")).status, "compiled");
  assert.equal((await execute(id, independent)).status, "accepted");
  assert.ok((await view(id)).history[0].assisted);
  console.log(
    "Unavailable worker, saved files, alternate multi-file form and assistance history passed",
  );
  const unsafe = source(
    'export default function App(){console.log("storage",localStorage.length,sessionStorage.length,window.parent===window,document.cookie);fetch("https://not-allowed.invalid/test").catch(()=>console.log("blocked"));return <p>Test</p>}',
  );
  const { version } = await post(id, {
    action: "save",
    expected: (await view(id)).version,
    source: unsafe,
  });
  const frame = await post(id, {
    action: "preview",
    expected: version,
    source: unsafe,
    width: 360,
    actions: [],
  });
  assert.match(frame.stdout, /storage 0 0 true/);
  assert.match(frame.stdout, /blocked/);
  const op = crypto.randomUUID(),
    loop = source("export default function App(){while(true){} }");
  const v = await post(id, { action: "save", expected: version, source: loop });
  await post(id, {
    action: "start",
    source: loop,
    mode: "run",
    op,
    assisted: false,
    expected: v.version,
  });
  await new Promise((r) => setTimeout(r, 800));
  await post(id, { action: "stop", op });
  for (let i = 0; i < 35 && (await view(id)).pending; i++)
    await new Promise((r) => setTimeout(r, 300));
  assert.equal((await view(id)).history[0].result.status, "cancelled");
  assert.equal((await execute(id, source(alt), "run")).status, "sample");
  console.log(
    "Offline conflict, stale submission, syntax, type, runtime, isolation, cancellation and retry passed",
  );
}
