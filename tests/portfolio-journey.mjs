import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Invoked by studio-browser.mjs after the complete synthetic lending journey.
// The same isolated workspace is then restored twice by the caller.
export async function portfolioJourney({
  page,
  context,
  launch,
  username,
  password,
  login,
  wait,
  shot,
  btn,
  link,
  label,
  go,
  api,
  career,
  saved,
  project,
  stage,
  home,
  direct,
  width,
}) {
  const root = home + "/docs",
    body = () => label("Section text"),
    box = (name) => page().getByRole("combobox", { name, exact: true });
  const [adr, report] = (await career()).studios[project].stages[0].artifacts;
  async function start(name) {
    await go(root);
    await link(name).click();
    await body().waitFor();
  }
  async function cite(artifact) {
    await box("Milestone").selectOption(stage);
    if (artifact) await box("Supporting artifact").selectOption(artifact.id);
  }
  async function finish(title) {
    await label("Document title").fill(title);
    await saved("Save document version");
    await link("Preview & export").waitFor();
    return new URL(page().url()).hash.slice(1);
  }
  const part = async (name) =>
    page().locator(".folio-list button").filter({ hasText: name }).click();
  await go(home);
  await link("Documentation & portfolio").press("Enter");
  await wait("Saved documents");
  await shot("docs-library");
  await link("Repository README").click();
  await btn("Use project brief").click();
  assert.match(await body().inputValue(), /loan/);
  assert.equal(await box("Claim basis").inputValue(), "Proposed");
  await cite(adr);
  await body().fill(
    "Fictional lending desk for readers. Internal alias Maple.\n\n[Guide](docs/setup.md)",
  );
  await part("Problem");
  await body().fill("PRIVATE-ONLY-SCOPE");
  await part("Environment");
  await body().fill("FAKE_SECRET=demo-only");
  await part("Overview");
  await shot("docs-readme");
  const readme = await finish("Shared books guide");
  await start("Requirements & SRS");
  await part("Acceptance criteria");
  await cite();
  await box("Claim basis").selectOption("Proposed");
  await body().fill(
    "Given another reader’s receipt, a request by this reader must reveal no receipt details.",
  );
  await finish("Receipt visibility");
  assert.match(
    await page().locator(".ps-prompt").first().innerText(),
    /foreign read/,
  );
  await start("Architecture");
  await part("Data flow diagram");
  await cite(adr);
  await body().fill(
    "```text\nReader → API → owner-scoped lookup → receipt\n```",
  );
  await box("Claim basis").selectOption("Proposed");
  await finish("Proposed request path");
  await start("Decision record");
  await cite(adr);
  await body().fill(
    "Filtering in a controller risks a missed check in another adapter. Compare an owner predicate at the repository boundary.",
  );
  await part("Decision");
  await body().fill(
    "Use one owner-scoped lookup. A second adapter must reuse the same predicate.",
  );
  await box("Claim basis").selectOption("Proposed");
  await finish("Where to enforce ownership");
  await page()
    .getByText("Rehearse this claim", { exact: true })
    .first()
    .click();
  await page()
    .getByText(/Which rejected alternative/)
    .waitFor();
  await shot("docs-decision");
  await start("API contract");
  await cite();
  await body().fill("GET /receipts/{id} reads the caller’s receipt.");
  await box("Claim basis").selectOption("Proposed");
  await finish("Receipt API");
  await page()
    .getByText(/No implementation artifact/)
    .waitFor();
  await start("Engineering case study");
  await cite(report);
  await box("Claim basis").selectOption("Simulated");
  await body().fill(
    "A foreign read could disclose another reader’s details. The denial check was missing from the review.",
  );
  await part("Investigation");
  await body().fill(
    "Compare the owner and a second caller using the same receipt ID.",
  );
  await box("Claim basis").selectOption("Proposed");
  await finish("Privacy review");
  await start("Portfolio summary");
  await cite(adr);
  await box("Claim basis").selectOption("Learner declaration");
  await body().fill(
    "Designed a checkout exercise around the risk of disclosing another reader’s receipt.",
  );
  await finish("Reader privacy");
  await shot("docs-portfolio");
  await start("Résumé claims");
  await cite(adr);
  await body().fill(
    "Compared two locations for a receipt ownership check in a lending service design.",
  );
  await box("Claim basis").selectOption("Learner declaration");
  const resume = await finish("Lending design");
  assert.doesNotMatch(await page().locator(".folio-code").innerText(), /\d/);
  await shot("docs-resume");
  await start("Interview notes");
  await cite(adr);
  await body().fill(
    "Explain how two adapters can enforce the same ownership boundary.",
  );
  await finish("Ownership rehearsal");
  await btn("Start project interview").click();
  assert.equal(await box("Project context").inputValue(), project);
  assert.equal((await api("knowledge?id=hld:requirements")).detail.count, 0);
  console.log(
    width,
    "A–H documentation, claims, decision rehearsal and interview context",
  );
  await go(readme);
  await link("Preview & export").click();
  const include = (name) =>
    page().getByRole("checkbox", { name: new RegExp("Include " + name) });
  await include("Environment").check();
  await page()
    .getByText(/Possible credential/)
    .waitFor();
  assert.equal(await btn("Download README.md").count(), 0);
  await include("Environment").uncheck();
  await include("Overview").check();
  await label("Redact exact text").fill("Maple");
  const preview = await page().locator(".folio-code").innerText();
  assert.match(preview, /\[redacted\]/);
  assert.doesNotMatch(
    preview,
    /PRIVATE|Maple|FAKE_SECRET|Owner boundary|adapter|LendingTest/,
  );
  assert.ok(await btn("Download README.md").isDisabled());
  await page()
    .getByLabel(/I reviewed each claim/)
    .check();
  await shot("docs-export");
  const pending = page().waitForEvent("download");
  await btn("Download README.md").click();
  const file = await pending;
  assert.equal(file.suggestedFilename(), "README.md");
  assert.equal(
    (await readFile(await file.path(), "utf8")).trim(),
    preview.trim(),
  );
  await go(resume + "/edit");
  const draft =
    "Compared ownership checks at the controller and query boundaries.";
  await body().fill(draft);
  await page()
    .getByText(/Local draft only/)
    .waitFor();
  await go(readme + "/edit");
  assert.match(await body().inputValue(), /Maple/);
  await go("career/projects/new/custom");
  await label("Project name").fill("Second project");
  await saved("Create project");
  await link("Documentation & portfolio").click();
  await link("Résumé claims").click();
  assert.equal(await body().inputValue(), "");
  await go(resume + "/edit");
  await page().reload();
  assert.equal(await body().inputValue(), draft);
  await context().close();
  await launch(resume + "/edit", "Résumé claims");
  assert.equal(await body().inputValue(), draft);
  await context().setOffline(true);
  await btn("Save document version").click();
  await btn("Retry original request").waitFor();
  await context().setOffline(false);
  await saved("Retry original request");
  async function confirmRetry(text) {
    await page()
      .getByText(/Saved to server · Edits autosave/)
      .waitFor();
    assert.equal(await body().inputValue(), text);
    assert.equal(
      await page()
        .getByText("The saved version changed", { exact: true })
        .count(),
      0,
    );
  }
  await confirmRetry(draft);
  await body().fill(draft + " Recorded a trade-off.");
  await context().clearCookies();
  await btn("Save document version").click();
  await login();
  await saved("Retry original request");
  await confirmRetry(draft + " Recorded a trade-off.");
  const peer = await context().browser().newContext();
  const remote = await peer.newPage();
  remote.setDefaultTimeout(10000);
  await remote.goto(page().url());
  await remote.getByLabel("Username", { exact: true }).fill(username);
  await remote.getByLabel("Password", { exact: true }).fill(password);
  await remote.locator(".auth-form button").click();
  const field = remote.getByLabel("Section text", { exact: true });
  assert.match(await field.inputValue(), /Recorded a trade-off/);
  await field.fill("Other device edit");
  await body().fill(draft + " Revisit on a new adapter.");
  await page().route(
    "**/api/career",
    async (route) => {
      const reply = await route.fetch();
      assert.ok(reply.ok());
      await route.abort("failed");
    },
    { times: 1 },
  );
  await btn("Save document version").click();
  await saved("Retry original request");
  await confirmRetry(draft + " Revisit on a new adapter.");
  const current = (await career()).studios[project].papers.find((d) =>
    resume.endsWith(d.id),
  );
  assert.equal(current.versions.length, 4);
  await remote.getByRole("button", { name: "Save document version" }).click();
  await remote
    .getByRole("button", { name: "Discard request and compare saved state" })
    .click();
  await remote
    .getByText("The saved version changed", { exact: true })
    .waitFor();
  assert.equal(await field.inputValue(), "Other device edit");
  await peer.close();
  // A second client reopens the milestone after export review. Refuse that
  // stale preview, then verify source replacement and withdrawal on reload.
  async function commit(data) {
    await api("career", {
      action: "studio",
      id: randomUUID(),
      expected: (await career()).revision,
      data: { project, stage, ...data },
    });
  }
  await go(readme + "/export");
  await include("Overview").check();
  await page()
    .getByLabel(/I reviewed each claim/)
    .check();
  await commit({
    op: "status",
    status: "In progress",
    note: "New adapter review",
  });
  await btn("Download README.md").click();
  await page()
    .getByText(/Workspace changed/)
    .waitFor();
  await page().reload();
  await page()
    .getByText(/Milestone reopened since citation/)
    .waitFor();
  await commit({
    op: "artifact",
    key: adr.id,
    base: adr.versions.at(-1).id,
    value: { ...adr.versions.at(-1).value, body: "Revised adapter boundary" },
  });
  await page().reload();
  await page()
    .getByText(/Source superseded/)
    .waitFor();
  const source = (await career()).studios[project].stages[0].artifacts[0];
  await commit({
    op: "withdraw",
    key: adr.id,
    base: source.versions.at(-1).id,
  });
  await page().reload();
  await page()
    .getByText(/Source withdrawn or unavailable/)
    .waitFor();
  await include("Overview").check();
  await page()
    .getByText(/Resolve changed or withdrawn/)
    .waitFor();
  assert.equal(await btn("Download README.md").count(), 0);
  await shot("docs-withdrawal");
  await commit({
    op: "status",
    status: "Self-review",
    note: "Recheck scope after withdrawal",
  });
  await commit({
    op: "status",
    status: "Learner completed",
    note: "Synthetic recheck only",
  });
  await page().reload();
  await go(direct);
  await wait("Learner completed · Learner managed");
  console.log(
    width,
    "I–J exact redacted download, project switch, restart, offline, expiry, lost response and fresh device conflict",
  );
}
