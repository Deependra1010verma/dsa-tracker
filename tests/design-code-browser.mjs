import assert from "node:assert/strict";
import { spec } from "../dist/api/execution/java.js";
export async function journey({ open, buttons, base, api }) {
  const launch = "Code in Java · Group ticket booking";
  const dialog = (p) => p.locator(".java-work");
  const source = (p) => dialog(p).locator(".cm-content");
  const shot = async (p, name) => {
    assert.ok(await dialog(p).evaluate((x) => x.scrollWidth <= x.clientWidth + 1));
    await p.screenshot({ path: "docs/images/batch-49k3/" + name + ".png", animations: "disabled" });
  };
  const replace = async (p, text) => {
    await source(p).click();
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.insertText(text);
  };
  const status = (p, label) =>
    dialog(p).locator("summary").filter({ hasText: label }).first().waitFor({ timeout: 25000 });
  const d = await open(1366, "#learn/topic/lld:factory/pattern-builder-write");
  await buttons(d, "Code in Java · Builder").click();
  await source(d).waitFor();
  await dialog(d).getByText("Build from scratch").click();
  await shot(d, "editorial");
  d.once("dialog", (modal) => modal.accept());
  await buttons(d, "Start with empty Main").click();
  await dialog(d).locator("summary").filter({ hasText: "Files" }).click();
  await buttons(d, "Undo replacement").click();
  await dialog(d).locator("summary").filter({ hasText: "Files" }).click();
  await dialog(d).getByText("Build from scratch").click();
  await dialog(d).getByText("Help and reference").click();
  await buttons(d, "Reveal hint").click();
  await dialog(d).getByText(spec("builder").hints[0]).waitFor();
  await buttons(d, "Submit").click();
  await status(d, "Wrong answer");
  await replace(d, spec("builder").reference["Main.java"]);
  await buttons(d, "Submit").click();
  await status(d, "Protected tests passed");
  assert.ok((await api(d, "builder")).history[0].assisted);
  await buttons(d, "Return to lesson").click();
  await d.goto(base + "#career/interviews/external/lld:concurrency");
  await d.getByLabel("Guided external practice").uncheck();
  await buttons(d, "Start timed machine coding").click();
  await d.getByRole("radio").first().check();
  await d
    .getByLabel("Clarification, plan and edge cases")
    .fill(
      "One booking owns its seats. Use a monitor for the set validation and claim. Reject partial overlap.",
    );
  await buttons(d, "Lock plan").click();
  await buttons(d, launch).click();
  await source(d).waitFor();
  await shot(d, "coding");
  assert.equal(await buttons(d, "Reveal hint").count(), 0);
  const initial = await api(d, "desk-concurrency");
  assert.ok(initial.restricted && initial.until);
  assert.equal((await d.request.get(base + "api/code/change-desk-concurrency")).status(), 403);
  await replace(d, "package project;\npublic class Solution {\n  int broken = ;\n}");
  await buttons(d, "Compile").click();
  await status(d, "Compilation error");
  await dialog(d).locator("details[open] pre").last().scrollIntoViewIfNeeded();
  await shot(d, "failure");
  await d.getByRole("button", { name: /Go to project\/Solution.java line 3/ }).click();
  const solution = `package project;
import java.util.*;

public class Solution {
 private final Map<Integer,Set<Integer>> claims=new TreeMap<>();
 public synchronized boolean book(int id,List<Integer> seats){
   Set<Integer> requested=new TreeSet<>(seats);
   if(id<1||seats.isEmpty()||requested.size()!=seats.size())return false;
   for(int seat:seats)if(seat<1||seat>8)return false;
   if(claims.containsKey(id))return claims.get(id).equals(requested);
   for(Set<Integer> taken:claims.values())
     if(!Collections.disjoint(taken,requested))return false;
   claims.put(id,requested);
   return true;
 }
}`;
  await replace(d, solution);
  await d.keyboard.press("Control+Enter");
  await status(d, "Sample passed");
  const round = d.url();
  await d.reload();
  await buttons(d, launch).click();
  await source(d).waitFor();
  assert.equal((await api(d, "desk-concurrency")).until, initial.until);
  await buttons(d, "Submit").click();
  await status(d, "Protected tests passed");
  const snapshot = (await api(d, "desk-concurrency")).history[0];
  assert.ok(snapshot.withinTime && !snapshot.assisted && snapshot.round);
  await shot(d, "success");
  await buttons(d, "Return to lesson").click();
  assert.equal(d.url(), round);
  const phone = await open(390, "#career/interviews/external/lld:concurrency");
  await phone.getByRole("link", { name: "Resume saved round" }).click();
  await phone
    .getByLabel("Implementation and test observations")
    .fill(
      "Two synchronized claims for the last seat produced one winner. Invalid groups left the set unchanged.",
    );
  await buttons(phone, "Lock report and open change").click();
  await phone.getByText(/Add owner-keyed cancellation/).waitFor();
  await phone.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  await buttons(phone, launch).click();
  await buttons(phone, "Apply changed constraints").click();
  await dialog(phone)
    .getByText(/Add owner-keyed cancellation/)
    .waitFor();
  assert.deepEqual(
    (await api(phone, "change-desk-concurrency")).source.files,
    snapshot.source.files,
  );
  await dialog(phone).getByText("Requirements", { exact: true }).click();
  await source(phone).waitFor();
  await dialog(phone).getByText("Copied from accepted submission").waitFor();
  await shot(phone, "mobile");
  await buttons(phone, "Return to lesson").click();
  const t = await open(820, "#career/interviews/external/lld:concurrency");
  await t.getByRole("link", { name: "Resume saved round" }).click();
  await buttons(t, launch).click();
  await buttons(t, "Apply changed constraints").click();
  await dialog(t)
    .getByText(/Add owner-keyed cancellation/)
    .waitFor();
  await shot(t, "change");
  const broken =
    solution.slice(0, -1) + " public boolean cancel(int id){return claims.remove(id)!=null;}\n}";
  await replace(t, broken);
  await buttons(t, "Submit").click();
  await status(t, "Wrong answer");
  const fixed =
    solution.slice(0, -1) +
    ` public synchronized boolean cancel(int id){
   if(claims.getOrDefault(id,Set.of()).isEmpty())return false;
   claims.put(id,Set.of());
   return true;
 }
}`;
  await replace(t, fixed);
  await buttons(t, "Submit").click();
  await status(t, "Protected tests passed");
  const passed = (await api(t, "change-desk-concurrency")).history[0];
  assert.equal(passed.previous, snapshot.op);
  const locked = await api(t, "change-desk-concurrency");
  assert.ok(!locked.reference && !locked.canReview && !locked.hints.length);
  assert.ok(passed.withinTime && !passed.assisted);
  await t.getByText(/Submission history/).click();
  await dialog(t)
    .locator("details details summary")
    .filter({ hasText: "Wrong answer" })
    .first()
    .click();
  await buttons(t, "Restore this version").click();
  await dialog(t).getByText("Files", { exact: true }).click();
  await buttons(t, "Undo replacement").click();
  await buttons(t, "Return to lesson").click();
  await t
    .getByLabel("Changed implementation and regression tests")
    .fill(
      "A tombstone prevents stale cancellation from releasing a new booking. One lock avoids partial changes. Compare with database isolation.",
    );
  await buttons(t, "Lock changed report").click();
  await buttons(t, "Finish and reveal debrief").click();
  await t.getByText(/Reference implementation · author-tested/).waitFor();
  assert.equal((await api(t, "change-desk-concurrency")).canReview, true);
  const backup = await (await d.request.get(base + "api/backup")).json();
  assert.equal(
    (await d.request.post(base + "api/backup/preview", { data: { backup } })).status(),
    200,
  );
  console.log(
    "Guided pattern, timed independent project, compiler jump, source restore, desktop-phone-tablet change, regression, defense and v5 passed",
  );
}
