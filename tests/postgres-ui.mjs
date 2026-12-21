import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
export async function journey({
  p,
  open,
  buttons,
  age,
  lessons,
  execute,
  post,
  view,
  endpoint,
  restore,
}) {
  const dialog = (q) => q.locator(".pg-work"),
    editor = (q) => dialog(q).locator(".cm-content");
  const launch = async (q) => {
    await buttons(q, "Open SQL workspace").first().click();
    await editor(q).waitFor();
  };
  const fill = async (q, text) => {
    await editor(q).click();
    await q.keyboard.press("ControlOrMeta+a");
    await q.keyboard.insertText(text);
  };
  const status = (q, text) =>
    dialog(q).locator(".pg-result strong").filter({ hasText: text }).waitFor({ timeout: 18000 });
  const shot = async (q, name) => {
    assert.ok(await dialog(q).evaluate((x) => x.scrollWidth <= x.clientWidth + 2));
    await q.screenshot({ path: "docs/images/batch-49l1/" + name + ".png", animations: "disabled" });
  };
  const id = "pg17-joins-1@1",
    correct = lessons.get(id).sql;
  const start = Date.now();
  await launch(p);
  console.log("editor ms", Date.now() - start);
  await buttons(p, "Inspect tables").click();
  await status(p, "Executed");
  await dialog(p).locator(".pg-result").scrollIntoViewIfNeeded();
  await shot(p, "schema");
  await fill(p, "select 1;\nselect 42;");
  await p.keyboard.press("Shift+Home");
  await buttons(p, "Run").click();
  await dialog(p).getByRole("cell", { name: "42", exact: true }).waitFor();
  assert.equal((await view(id)).history[0].source, "select 42;");
  await buttons(p, "Format").click();
  await dialog(p).locator(".cm-content").getByText("SELECT", { exact: true }).first().waitFor();
  await buttons(p, "Undo replacement").click();
  await fill(p, "select id,count(*) from customers group by id order by id");
  await p.keyboard.press("Control+Shift+Enter");
  await status(p, "Example mismatch");
  await shot(p, "failure");
  await fill(p, correct);
  await buttons(p, "Submit").click();
  await status(p, "Protected datasets passed");
  await buttons(p, "Submit").focus();
  await shot(p, "success");
  const root = endpoint.replace("postgres/", "");
  const hub = await (
    await p.request.get(root + "practice?question=" + encodeURIComponent(id + "/write"))
  ).json();
  assert.ok(hub.history.some((x) => x.outcome === "passed"));
  const map = await (await p.request.get(root + "knowledge?id=db:joins")).json();
  assert.ok(map.detail.sqlWork.some((x) => x.independent));
  const home = await (await p.request.get(root + "career/home")).json();
  assert.ok(home.decision.sqlWork.some((x) => x.id === id && x.independent));
  await dialog(p)
    .getByText(/Query history/)
    .click();
  await dialog(p).locator("summary").filter({ hasText: "submit · wrong" }).click();
  await buttons(p, "Restore query").click();
  await buttons(p, "Undo replacement").click();
  assert.equal((await view(id)).source, correct);
  await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  console.log(
    "axe",
    await p.evaluate(async () =>
      (await window.axe.run(".pg-work")).violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target),
      ]),
    ),
  );
  const saved = await view(id);
  const m = await open(390, "#learn/topic/db:joins/sql-pg17-joins-1-write");
  await m.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  await launch(m);
  assert.ok((await editor(m).innerText()).includes("LEFT JOIN"));
  await m.context().setOffline(true);
  await fill(m, correct + " -- phone");
  await dialog(m)
    .getByText(/Offline · local/)
    .waitFor();
  await post(id, { action: "save", source: correct + " -- laptop", expected: saved.version });
  await m.context().setOffline(false);
  await buttons(m, "Use saved query").waitFor();
  await shot(m, "mobile-conflict");
  await buttons(m, "Use saved query").click();
  await buttons(m, "Submit").click();
  await status(m, "Protected datasets passed");
  await dialog(m).locator(".pg-result").scrollIntoViewIfNeeded();
  await shot(m, "mobile");
  await m.reload();
  await launch(m);
  assert.ok((await editor(m).innerText()).includes("laptop"));
  await buttons(m, "Return to activity").click();
  await m.goto(
    endpoint.split("api/postgres/")[0] + "#learn/topic/db:windows/sql-pg17-windows-1-write",
  );
  await launch(m);
  await fill(m, lessons.get("pg17-windows-1@1").sql);
  await buttons(m, "Submit").click();
  await status(m, "Protected datasets passed");
  await buttons(m, "Try changed requirement").click();
  await editor(m).waitFor();
  await fill(
    m,
    "select team,id,pay from (select *,rank() over(partition by team order by pay desc) r from staff) x where r=1 order by team,id",
  );
  await buttons(m, "Submit").click();
  await status(m, "Protected datasets passed");
  await dialog(m)
    .getByText(/Independent revision opens/)
    .waitFor();
  assert.equal((await p.request.get(endpoint + "staff-return")).status(), 403);
  await age(["pg17-windows-1@1", "leaders"]);
  await buttons(m, "Return to activity").click();
  await launch(m);
  await buttons(m, "Try changed requirement").click();
  await buttons(m, "Start delayed SQL").click();
  await editor(m).waitFor();
  await fill(m, lessons.get("staff-return").sql);
  await buttons(m, "Submit").click();
  await status(m, "Protected datasets passed");
  await shot(m, "delayed");
  const tablet = await open(820, "#learn/topic/db:query-plan/sql-pg17-query-plan-1-write");
  await launch(tablet);
  await dialog(tablet).getByText("Plans and controls").click();
  await buttons(tablet, "Compare active product index").click();
  await dialog(tablet).locator(".pg-result pre").filter({ hasText: "After" }).waitFor();
  console.log(
    (await dialog(tablet).locator(".pg-result pre").innerText())
      .split("\n")
      .filter((x) => x.includes("Scan"))
      .slice(0, 4),
  );
  await dialog(tablet).locator(".pg-result").scrollIntoViewIfNeeded();
  await shot(tablet, "plan");
  await dialog(tablet).getByText("Two-session investigation").click();
  await buttons(tablet, "Record A and B").click();
  await buttons(tablet, "Show outcome").click();
  await shot(tablet, "sessions");
  const backup = await (await p.request.get(endpoint.replace("postgres/", "backup"))).json();
  const replica = restore();
  try {
    const [other] = await once(replica, "message");
    const q = await p.context().browser().newPage();
    await q.goto(other.base + "#home");
    await q.getByLabel("Username").fill("journey-browser");
    await q.getByLabel("Password", { exact: true }).fill(other.password);
    await q.locator(".auth-form button").click();
    await q.locator(".home-feature").waitFor();
    const read = async () => (await q.request.get(other.base + "api/postgres/" + id)).json();
    assert.equal((await read()).source, "");
    const preview = await q.request.post(other.base + "api/backup/preview", { data: { backup } });
    assert.equal(preview.status(), 200, await preview.text());
    const { token } = await preview.json();
    const apply = await q.request.post(other.base + "api/backup/apply", {
      data: { backup, token },
    });
    assert.equal(apply.status(), 200, await apply.text());
    assert.equal((await read()).source, correct + " -- laptop");
    assert.equal((await read()).history.length, 0);
  } finally {
    replica.disconnect();
  }
  const prompt = "salary";
  const opened = await view(prompt);
  const noReference = await p.request.post(endpoint + prompt, {
    data: { op: randomUUID(), action: "reference", expected: opened.version },
  });
  assert.equal(noReference.status(), 400);
  await post(prompt, { action: "hint", expected: opened.version });
  await execute(prompt, lessons.get(prompt).sql);
  assert.equal((await view(prompt)).history[0].assisted, true);
  const slow = randomUUID();
  const run = execute(id, "select pg_sleep(8)", "run", slow);
  for (let i = 0; i < 60; i++) {
    if ((await view(id)).busy === slow) break;
    await new Promise((r) => setTimeout(r, 50));
  }
  await post(id, { action: "cancel", op: slow });
  assert.equal((await run).status, "cancelled");
  const timeout = await execute(id, "select pg_sleep(5)", "run");
  assert.match(timeout.note, /57014/);
  assert.equal((await execute(id, "delete from customers", "run")).status, "error");
  const fake = await execute(id, "values (1,2),(2,1),(3,0),(4,0)");
  console.log("hardcoded", fake.status);
  assert.equal(fake.status, "sample");
  assert.ok(!fake.note.includes("UPDATE"));
  const cells = await execute(id, "select null,'','NULL',0", "run");
  assert.deepEqual(cells.table.rows[0], [null, "", "NULL", "0"]);
  console.log(
    "PostgreSQL launch, compiler, conflict, history, plans, sessions, delayed task, backup and outage checks passed",
  );
}
