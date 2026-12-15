import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { join } from "node:path";

export async function centerJourney({
  page,
  context,
  launch,
  username,
  password,
  login,
  btn,
  link,
  label,
  go,
  api,
  career,
  saved,
  project,
  stage,
  width,
  output,
}) {
  const root = "career/mission",
    open = async (text) =>
      page().locator("summary").filter({ hasText: text }).first().click();
  const box = (name) => page().getByRole("combobox", { name, exact: true });
  const field = (name) => page().getByLabel(name, { exact: true });
  const day = (n) =>
    new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
  const track = async (kind) =>
    (await career()).items.filter((i) => i.kind === kind).at(-1);
  async function capture(name) {
    const p = page();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      name + " overflow",
    );
    if (process.env.DSA_AXE_PATH) {
      if (!(await p.evaluate(() => !!window.axe)))
        await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      const violations = await p.evaluate(async () =>
        (await window.axe.run(".career-hub")).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      );
      assert.deepEqual(
        violations,
        [],
        name + JSON.stringify(violations).slice(0, 500),
      );
    }
    if (output)
      await p.screenshot({
        path: join(output, "center-" + name + "-" + width + ".png"),
        fullPage: true,
      });
  }
  const data = await career(),
    m = data.studios[project].stages[0],
    a = m.artifacts[0],
    doc = randomUUID();
  const source = {
    stage,
    edit: m.edits.at(-1).id,
    changes: m.history.length,
    artifact: a.id,
    version: a.versions.at(-1).id,
  };
  const version = randomUUID();
  await api("career", {
    id: version,
    expected: data.revision,
    action: "studio",
    data: {
      op: "paper",
      key: doc,
      base: "",
      project,
      value: {
        kind: "resume",
        title: "Lending design",
        sections: [
          {
            id: "s0",
            heading: "Design",
            body: "Compared two ownership checks for a lending service.",
            basis: "Learner declaration",
            source,
          },
          {
            id: "s1",
            heading: "Internal",
            body: "PRIVATE-REDACT-ME",
            basis: "Recollection",
            source: null,
          },
        ],
      },
    },
  });
  await go(root);
  await page().reload();
  await link("Goals").press("Enter");
  await link("New additional goal").click();
  await field("Name").fill("Backend transition");
  await field("Role").fill("Java developer");
  await box("Focus skill").selectOption("spring:transactions");
  await box("Priority").selectOption("spring");
  await saved("Save additional goal");
  await link("Add target for goal").waitFor();
  await capture("goal");
  assert.match(
    await page().locator(".cc-focus").innerText(),
    /Not independently assessed/i,
  );
  await link("Add target for goal").click();
  await field("Company").fill("Example Library");
  assert.equal(await field("Role").inputValue(), "Java developer");
  await open("Research and job description");
  await field("Job URL").fill("https://example.invalid/jobs/lending");
  await box("Source type").selectOption("Employer posting");
  await field("Source date").fill(day(-3));
  await box("Verification").selectOption("Checked by learner");
  await field("Requirements").fill(
    "Synthetic role brief · reason about transaction boundaries.",
  );
  await box("Project").selectOption(project);
  await saved("Save target company");
  await link("Start application record").click();
  assert.equal(await field("Company").inputValue(), "Example Library");
  await box("Status").selectOption("Referral requested");
  await open("Referral");
  await field("Contact reference").fill("PRIVATE-CONTACT-FIXTURE");
  await box("Referral status").selectOption("Requested");
  await field("Request date").fill(day(-2));
  await open("Interview and dates");
  await field("Follow-up date").fill(day(1));
  await saved("Save application");
  const app = (await track("application")).id,
    path = root + "/" + app;
  await link("Plan · Review a referral follow-up").click();
  assert.equal(await box("Day context").inputValue(), "career");
  await field("Time cap in minutes (0 uses availability)").fill("30");
  await btn("Generate week").click();
  await saved("Confirm proposed blocks");
  const planned = (await career()).blocks;
  assert.deepEqual(planned.slice(0, data.blocks.length), data.blocks);
  assert.equal(planned.at(-1).keys[0], "career/" + app + "/referral");
  await go(path);
  await link("Edit application").click();
  await box("Status").selectOption("Interview scheduled");
  await open("Job source and requirements");
  await field("Applied date").fill(day(-1));
  await open("Interview and dates");
  await field("Interview date").fill(day(1));
  await box("Format").selectOption("Technical");
  await open("Résumé and project");
  await box("Document edition").selectOption(doc);
  await page()
    .getByLabel(/Include Design/)
    .check();
  await page()
    .getByLabel(/I reviewed these claims/)
    .check();
  await capture("edition");
  await saved("Save application");
  await open("Reviewed claims");
  assert.doesNotMatch(
    await page().locator(".cc").innerText(),
    /PRIVATE-REDACT-ME/,
  );
  assert.equal((await track("application")).values.Claims, "s0");
  await capture("interview");
  console.log(
    width,
    "A–E & H goals, source, career plan, referral, edition and interview",
  );
  await link("Prepare in Tutor").click();
  await label("Available time").selectOption("5");
  await label("Session context").selectOption("focused");
  await page()
    .locator(".tutor-next")
    .getByRole("heading", {
      name: "Rehearse Transactions and proxies",
      exact: true,
    })
    .waitFor();
  const recommendation = await page().locator(".tutor-next").innerText();
  assert.match(recommendation, /Est. 5 min/);
  assert.match(
    recommendation,
    /Interview in 1 day\. Focus on Transactions and proxies\./,
  );
  assert.doesNotMatch(
    await page().locator(".tutor-next").innerText(),
    /Example Library|PRIVATE-/,
  );
  await go(path);
  await link("Record interview round").click();
  await field("Round").fill("Design review");
  await field("Round date").fill(day(0));
  await box("Focus skill").selectOption("spring:testing");
  await field("Next objective").fill(
    "Explain which integration test can catch a rollback.",
  );
  await open("Private reflection");
  await field("Interviewer feedback").fill("PRIVATE-FEEDBACK-FIXTURE");
  await field("My interpretation").fill(
    "Review what the test actually observes.",
  );
  await saved("Save interview round");
  await link("Inspect skill evidence").waitFor();
  await capture("feedback");
  await link("Inspect skill evidence").click();
  await page().locator(".km-evidence").first().waitFor();
  assert.equal((await api("knowledge?id=spring:testing")).detail.count, 0);
  await go(path + "/edit");
  await box("Status").selectOption("Interview completed");
  await saved("Save application");
  await link("Edit application").click();
  await box("Status").selectOption("Rejected");
  await open("Outcome and notes");
  await field("Outcome date").fill(day(0));
  await field("Outcome").fill("Decision recorded without inferring a cause.");
  await saved("Save application");
  await open("Chronological history");
  await capture("history");
  const row = (await career()).centerHistory[app];
  assert.deepEqual(
    row.map((h) => h.values.Status),
    [
      "Referral requested",
      "Interview scheduled",
      "Interview completed",
      "Rejected",
    ],
  );
  await go(root + "/new/application");
  await field("Company").fill("Second example");
  await field("Role").fill("Software engineer");
  await box("Status").selectOption("Offer received");
  await saved("Save application");
  await link("Weekly review").click();
  await page()
    .getByText(/2 active records including final outcomes/)
    .waitFor();
  await capture("weekly");
  await link("Rehearse a question").click();
  await btn("Start this question").waitFor();
  assert.doesNotMatch(
    JSON.stringify(await api("career/home")),
    /PRIVATE-|Example Library/,
  );
  console.log(
    width,
    "F–I five-minute focused rehearsal, feedback, practice, rejection and separate offer",
  );
  await go(path + "/edit");
  await open("Outcome and notes");
  await field("Notes").fill("Retain offline");
  await page().reload();
  await open("Outcome and notes");
  assert.equal(await field("Notes").inputValue(), "Retain offline");
  await context().close();
  await launch(path + "/edit", "Edit application");
  await open("Outcome and notes");
  assert.equal(await field("Notes").inputValue(), "Retain offline");
  await context().setOffline(true);
  await btn("Save application").click();
  await btn("Retry original request").waitFor();
  await context().setOffline(false);
  await saved("Retry original request");
  await page()
    .getByText(/Saved to server · Edits/)
    .waitFor();
  await field("Notes").fill("Retry after expiry");
  await context().clearCookies();
  await btn("Save application").click();
  await login();
  await saved("Retry original request");
  await page()
    .getByText(/Saved to server · Edits/)
    .waitFor();
  const peer = await context().browser().newContext();
  const other = await peer.newPage();
  other.setDefaultTimeout(10000);
  await other.goto(page().url());
  await other.getByLabel("Username", { exact: true }).fill(username);
  await other.getByLabel("Password", { exact: true }).fill(password);
  await other.locator(".auth-form button").click();
  await other.getByText("Outcome and notes", { exact: true }).click();
  await other.getByLabel("Notes", { exact: true }).fill("Remote edit");
  await open("Outcome and notes");
  await field("Notes").fill("Retain confirmed version");
  await page().route(
    "**/api/career",
    async (r) => {
      const res = await r.fetch();
      assert.ok(res.ok());
      await r.abort("failed");
    },
    { times: 1 },
  );
  await btn("Save application").click();
  await saved("Retry original request");
  assert.equal((await career()).centerHistory[app].length, 7);
  await other
    .getByRole("button", { name: "Save application", exact: true })
    .click();
  await other
    .getByRole("button", { name: "Discard request and compare saved state" })
    .click();
  await other.getByText("The saved version changed", { exact: true }).waitFor();
  assert.equal(
    await other.getByLabel("Notes", { exact: true }).inputValue(),
    "Remote edit",
  );
  await other.getByRole("button", { name: "Use saved version" }).click();
  assert.equal(
    await other.getByLabel("Notes", { exact: true }).inputValue(),
    "Retain confirmed version",
  );
  await peer.close();
  const final = await career();
  assert.equal(
    final.items.find((i) => i.id === app).values["Applied date"],
    day(-1),
  );
  assert.deepEqual(final.blocks, planned);
  console.log(
    width,
    "J restart, offline, expiry, lost response, idempotence and cross-device conflict",
  );
}
