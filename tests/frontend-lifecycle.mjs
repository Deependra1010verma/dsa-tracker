import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { execFileSync } from "node:child_process";

export async function journey({ view, post, programs, execute, p, endpoint }) {
  const id = "ui-forms";
  let version = (await view(id)).version;
  const files = { ...programs.get(id).reference };
  const src = () => ({ files, input: "" });
  const save = async () => {
    version = (await post(id, { action: "save", expected: version, source: src() })).version;
  };
  const render = async (session, actions = [], width = 360) => {
    const start = Date.now();
    const r = await post(id, {
      action: "preview",
      session,
      expected: version,
      source: src(),
      width,
      actions,
    });
    console.log(
      "frame",
      r.status,
      actions[0]?.key || actions[0]?.text || "paint",
      Date.now() - start,
      r.ms,
    );
    return r;
  };
  await save();
  const active = async () => {
    const r = await render();
    assert.ok(r.session && r.frame);
    return r.session;
  };
  const s = await active();
  assert.equal((await render(crypto.randomUUID())).status, "cancelled");
  const other = await view("ui-responsive");
  const wrong = await post("ui-responsive", {
    action: "preview",
    expected: other.version,
    source: other.source,
    session: s,
    width: 360,
    actions: [],
  });
  assert.equal(wrong.status, "cancelled");
  await render(s, [{ key: "Tab" }]);
  await render(s, [{ text: "250" }]);
  const confirmed = await render(s, [{ key: "Enter" }]);
  assert.match(confirmed.tree, /250 cents accepted/);
  for (const color of ["orange", "teal"]) {
    files["style.css"] += "\nbody{background:" + color + "}";
    await save();
    const changed = await render(s);
    assert.match(changed.tree, /250 cents accepted/);
    assert.notEqual(changed.frame, confirmed.frame);
  }
  for (const label of ["Apply", "Send"]) {
    files["Solution.tsx"] = files["Solution.tsx"].replace(/Confirm|Apply/g, label);
    await save();
    const changed = await render(s, [], 768);
    assert.ok(changed.tree.includes(label), changed.tree);
  }
  const list = () =>
    execFileSync(
      "docker",
      ["ps", "--filter", "ancestor=" + process.env.CAREER_BROWSER_IMAGE, "--format", "{{.Names}}"],
      { encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .filter((n) => /^career-browser-[a-f0-9-]{36}$/.test(n));
  const names = list();
  if (names.length === 1)
    console.log(
      "resident",
      execFileSync("docker", ["stats", "--no-stream", "--format", "{{.MemUsage}}", names[0]], {
        encoding: "utf8",
      }),
    );
  await delay(12800);
  assert.equal((await render(s)).status, "cancelled");
  assert.ok(!list().some((n) => names.includes(n)));
  console.log("idle reclaimed");
  const fresh = await active();
  await post(id, { action: "release", session: fresh });
  assert.equal((await render(fresh)).status, "cancelled");
  const restart = await active();
  assert.notEqual(fresh, restart);
  const stale = await p.request.post(endpoint + id, {
    data: {
      action: "preview",
      op: crypto.randomUUID(),
      session: restart,
      actions: [],
      source: src(),
      expected: crypto.randomUUID(),
      width: 360,
    },
  });
  assert.equal(stale.status(), 409);
  const publicRun = await execute(id, { files: programs.get(id).reference, input: "" }, "run");
  assert.equal(publicRun.status, "sample");
  version = (await view(id)).version;
  Object.assign(files, programs.get(id).reference);
  assert.equal((await render(restart)).status, "cancelled");
  console.log(
    "scope, lease preemption, idle, reset, stylesheet continuity, code refresh, stale writes and protected separation passed",
  );
}
