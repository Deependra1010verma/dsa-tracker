import assert from "node:assert/strict";
export async function verifyMock({ p, btn, label, shot, api, wait, submit }) {
  const link = (name) =>
    p.getByRole("link", { name, exact: true }).first().press("Enter");
  await link("Assessment sessions");
  await wait("Build a rehearsal");
  await p.locator(".mock-desk summary").first().press("Enter");
  await btn("Redacted source and accepted IDs").click();
  await shot("guide");
  await p.getByLabel("Company alias (optional)").fill("Synthetic");
  for (const key of ["escalate", "dsa:prefix"]) {
    await p
      .getByRole("combobox", { name: "Section", exact: true })
      .selectOption(key);
    await btn("Add section").click();
  }
  await p.reload();
  await btn("Remove section 2").waitFor();
  await shot("builder");
  const requests = [];
  await p.route("**/api/career", async (route) => {
    if (route.request().method() === "POST") {
      requests.push(route.request().postData());
      if (requests.length === 1) {
        await route.fetch();
        return route.abort();
      }
    }
    return route.continue();
  });
  await btn("Start session").click();
  await btn("Retry original request").waitFor();
  await p.reload();
  await btn("Retry original request").click();
  await btn("Launch next section").waitFor();
  assert.equal(requests.length, 2);
  assert.equal(requests[0], requests[1]);
  await btn("Launch next section").click();
  await wait("Open section");
  const before = await api("career");
  const clock = await api("career/assessment-clock");
  assert.deepEqual(Object.keys(clock).sort(), ["end", "serverNow"]);
  assert.equal(clock.end, before.mocks[0].end);
  assert.equal(before.rounds.length, 0);
  assert.equal(before.mocks.length, 1);
  assert.equal(
    JSON.stringify(before).includes("A deadline during an outage"),
    false,
  );
  await link("Open section");
  await btn("Begin investigation").click();
  await label("Initial hypothesis").fill("Synthetic private lead");
  await btn("Inspect evidence").click();
  await p.locator(".inv-claim button").first().waitFor();
  await p.reload();
  await p.locator(".inv-claim button").nth(1).click();
  await p.getByPlaceholder("Whole number").fill("7");
  for (const k of [
    "Diagnosis",
    "Proposed correction",
    "Reasoning and alternative",
    "Supporting evidence",
    "Regression test",
  ])
    await label(k).fill("Private observation " + k);
  await label("Confidence").selectOption("High");
  await label("Outside help").selectOption("On my own");
  await shot("judgment");
  await submit();
  await link("Assessment sessions");
  await wait("Preparation plan");
  const after = await api("career");
  assert.deepEqual(after.mocks[0].sections[0].checks, [true, false]);
  assert.ok(!JSON.stringify(after.mocks).includes("Private observation"));
  await btn("Launch next section").click();
  await link("Open section");
  await btn("End early and reveal reference").click();
  await p
    .getByText(
      /unassessed|no locked|unanswered|ended early|no response|no first/i,
    )
    .first()
    .waitFor();
  await link("Assessment sessions");
  await btn("Close session").click();
  await wait("Build a rehearsal");
  await p.reload();
  await p
    .locator(".mock-desk summary")
    .filter({ hasText: "Debrief" })
    .first()
    .click();
  await wait("Preparation plan");
  await shot("debrief");
  await p.getByText("Reuse a profile", { exact: true }).click();
  await p
    .getByRole("button", { name: /^Reuse / })
    .first()
    .click();
  await btn("Remove section 1").waitFor();
  assert.equal(await btn("Remove section 2").count(), 0);
  assert.equal(
    await p.getByLabel("Company alias (optional)").inputValue(),
    "Synthetic",
  );
  const end = await api("career");
  assert.ok(end.mocks[0].closed);
  assert.equal(end.rounds.length, 1);
  assert.equal(end.mocks[0].sections[1].checks.length, 0);
}

export async function verifyMockReturn({
  p,
  btn,
  label,
  shot,
  api,
  wait,
  submit,
  go,
  validProgress,
  coll,
}) {
  const link = (name) =>
    p.getByRole("link", { name, exact: true }).first().click();
  async function respond(index, n, help) {
    await btn("Begin investigation").click();
    await btn("Inspect evidence").click();
    await p.locator(".inv-claim button").first().waitFor();
    assert.equal(await label("Supporting evidence").inputValue(), "");
    if (help) {
      await btn("Request hint · assisted").click();
      await wait("Assisted");
    }
    for (const k of [
      "Initial hypothesis",
      "Diagnosis",
      "Proposed correction",
      "Reasoning and alternative",
      "Supporting evidence",
      "Regression test",
    ])
      await label(k).fill("Review " + k);
    await p.locator(".inv-claim button").nth(index).click();
    await p.getByPlaceholder("Whole number").fill(n);
    await label("Confidence").selectOption("Medium");
    await label("Outside help").selectOption("On my own");
    await submit();
    await wait("Both predictions matched");
  }
  await go("engineering/align");
  await respond(1, "1", true);
  await btn("Schedule changed case · 3 days after submission").click();
  await p.getByText(/Changed case available/).waitFor();
  const _id = "engineering.align@1",
    row = await coll.findOne({ _id });
  const shift = (t) => new Date(Date.parse(t) - 4 * 86400000).toISOString();
  for (const k of ["opened", "inspected", "hint", "submitted", "exposed"])
    row.lab.initial[k] = shift(row.lab.initial[k]);
  row.lab.due = shift(row.lab.due);
  assert.ok(validProgress(row));
  assert.equal(
    (await coll.replaceOne({ _id, revision: row.revision }, row)).matchedCount,
    1,
  );
  await link("Assessment sessions");
  await wait("Build a rehearsal");
  const select = p.getByRole("combobox", { name: "Section", exact: true });
  assert.match(
    await select.locator("option").nth(1).innerText(),
    /Team decisions.*Scheduled retest/,
  );
  for (const key of ["align", "lld:reservation"]) {
    await select.selectOption(key);
    await btn("Add section").click();
  }
  await btn("Start session").click();
  await btn("Launch next section").click();
  await link("Open section");
  await p.waitForURL("**/#engineering/align/return");
  await respond(2, "2", false);
  await link("Assessment sessions");
  await wait("Preparation plan");
  await btn("Launch next section").click();
  await link("Open section");
  await btn("End early and reveal reference").waitFor();
  await p.reload();
  await btn("End early and reveal reference").waitFor();
  const s = await api("career");
  const [first, machine] = s.mocks[0].sections;
  assert.equal(first.assisted, false);
  assert.equal(first.stage, "return");
  assert.deepEqual(first.checks, [true, true]);
  assert.equal(first.topic, "devops:release");
  assert.equal(machine.round, s.rounds[0].id);
  assert.equal(s.rounds[0].config.Mode, "Machine coding");
  assert.equal(s.rounds[0].decision.alternatives, undefined);
  assert.equal((await api("engineering/align/initial")).review.assisted, true);
  await link("Assessment sessions");
  await btn("End early").click();
  await btn("Close session").click();
  await wait("Build a rehearsal");
  await p.locator(".mock-desk summary").filter({ hasText: "Debrief" }).click();
  await wait("Unassessed at close");
  await shot("changed");
}
