import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { installCrashProbe } from "./desk-interrupt.mjs";

// Private fixtures are supplied by the operator, outside the learner bundle.
export async function journey({ open, view, execute, p, endpoint, base }) {
  const { solution } = await import(process.env.DESK_FIXTURE);
  const path = "#career/projects/fde/dispatch";
  const career = async () => (await p.request.get(base + "api/career")).json();
  async function submit(step, task, fields = {}) {
    const expected = (await career()).revision;
    const r = await p.request.post(base + "api/career", {
      data: {
        action: "studio",
        expected,
        id: randomUUID(),
        data: {
          op: "engage",
          client: "dispatch",
          edition: 1,
          task,
          step,
          ...fields,
        },
      },
    });
    assert.equal(r.status(), 200, await r.text());
  }
  const note = {
    answer:
      "Confirm one durable escalation, agent scope and reconciliation with the shift supervisor.",
  };
  const first = "ui-intake",
    change = "ui-routing";
  const locked = async (id) =>
    assert.equal((await p.request.get(endpoint + id)).status(), 403);
  await locked(first);
  await submit(0, "start", { guided: false, minutes: 0 });
  for (const probe of [0, 2, 1, 3, 5, 4]) await submit(0, "ask", { probe });
  for (const i of [0, 1, 2]) await submit(i, "commit", note);
  const initial = await view(first);
  assert.equal(initial.restricted, true);
  assert.ok(!JSON.stringify(initial).includes("Rapid desk"));
  await locked(change);
  const source = {
    ...initial.source,
    files: { ...initial.source.files, ...solution(false) },
  };
  const crash = installCrashProbe();
  try {
    if (process.env.DESK_CRASH)
      for (const phase of [
        "database",
        "compile",
        "startup",
        "interaction",
        "verification",
      ]) {
        crash.arm(phase);
        const result = await execute(first, source);
        await crash.verify();
        const r = await view(first);
        assert.deepEqual(r.source, source);
        assert.ok(!r.pending);
        assert.equal(result.status, "infrastructure");
        await locked(change);
        console.log("interrupted", phase, result.status);
      }
  } finally {
    crash.close();
  }
  const bad = await execute(first, {
    ...source,
    files: {
      ...source.files,
      "Api.java": source.files["Api.java"].replace("n<1", "n<0"),
    },
  });
  assert.equal(bad.status, "wrong", JSON.stringify(bad));
  await locked(change);
  const pass = async (id, src) => {
    const result = await execute(id, src);
    console.log(
      id,
      result.status,
      result.group,
      result.time,
      result.trace?.slice(-180),
      result.stderr?.slice(0, 140),
    );
    assert.equal(result.status, "accepted");
    return result;
  };
  const faulty = await pass(first, {
    ...source,
    files: { ...source.files, "Checks.json": '{"invalid":200}' },
  });
  assert.match(faulty.trace, /Healthy run rejected/);
  const good = await pass(first, source);
  assert.match(good.trace, /8\/8/);
  await locked(change);
  await submit(3, "commit", note);
  await locked(change);
  await submit(4, "commit", note);
  const changed = await view(change);
  assert.equal(changed.source.files["Api.java"], source.files["Api.java"]);
  assert.match(changed.brief, /queue/);
  const updated = {
    ...changed.source,
    files: { ...changed.source.files, ...solution(true) },
  };
  const release = await pass(change, updated);
  assert.match(release.trace, /Previous service restored/);
  assert.match(release.trace, /10\/10/);
  const stale = await p.request.post(endpoint + change, {
    data: { op: randomUUID(), action: "save", expected: null, source },
  });
  assert.equal(stale.status(), 409);
  const dir = process.env.DESK_SHOTS;
  await mkdir(dir, { recursive: true });
  for (const width of [1366, 820, 390]) {
    const q = await open(width, path);
    await q.locator(".fieldwork").waitFor();
    if (width === 390)
      await q.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    const summary = q
      .locator("summary")
      .filter({ hasText: "Operator handover" });
    await summary.focus();
    await q.keyboard.press("Enter");
    if (process.env.DSA_AXE_PATH) {
      await q.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await q.evaluate(async () =>
        (await window.axe.run(".fieldwork")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      );
      assert.deepEqual(violations, []);
    }
    assert.match(await summary.innerText(), /8\/8/);
    await summary.evaluate((el) => el.blur());
    await q.evaluate(() => window.scrollTo(0, 0));
    await q.screenshot({
      fullPage: true,
      path: dir + "/desk-" + width + ".png",
    });
    assert.ok(
      await q.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(
      (await (await q.request.get(endpoint + change)).json()).source,
      updated,
    );
    await q.getByRole("button", { name: /Open browser lab · Changed delivery/ }).click();
    const file = q.getByLabel("Active browser file");
    await file.selectOption("Checks.json");
    await q.reload();
    await file.waitFor();
    assert.equal(await file.inputValue(), "Checks.json");
    await q.getByRole("button", { name: "Return to lesson" }).click();
    await q.locator(".java-work").waitFor({ state: "hidden" });
    if (width === 390) {
      const draft = q.locator(".fieldwork textarea");
      await q.context().setOffline(true);
      await draft.fill("Retry only after reconciling the previous escalation");
      await q.context().setOffline(false);
      await q.reload();
      await q.locator(".fieldwork textarea").waitFor();
      assert.match(await draft.inputValue(), /Retry only/);
    }
    await q.close();
  }
  for (const i of [5, 6]) await submit(i, "commit", note);
  const releaseId = (await view(change)).history[0].op;
  await submit(7, "commit", { ...note, release: releaseId });
  const item = (await career()).field.find((x) => x.id === "dispatch");
  assert.equal(item.stack[1].handover, 8);
  assert.ok(item.stack.every((x) => x.effective && x.current));
  assert.equal(item.transfer, undefined);
  assert.ok(item.stack[1].linked);
  const backup = await (await p.request.get(base + "api/backup")).json();
  const preview = await p.request.post(base + "api/backup/preview", {
    data: { backup },
  });
  assert.equal(preview.status(), 200);
  const restored = await p.request.post(base + "api/backup/apply", {
    data: { backup, token: (await preview.json()).token },
  });
  assert.equal(restored.status(), 200);
  assert.deepEqual((await view(change)).source, updated);
  console.log(
    "verified release, handover and locked delayed transfer",
    JSON.stringify(updated).length,
  );
}
