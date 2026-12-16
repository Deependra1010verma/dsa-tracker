import assert from "node:assert/strict";
export async function verifyInvestigations({
  p,
  btn,
  label,
  shot,
  api,
  go,
  wait,
  submit,
  detail,
  validProgress,
  width,
  coll,
}) {
  const board = p.locator(".inv-board");
  await p
    .getByRole("link", { name: "Company assessment lab", exact: true })
    .click();
  await wait("Engineering investigations");
  await shot("guided");
  await btn("Next step").press("Enter");
  await wait("Try to disprove a theory");
  await btn("Isolate L7").click();
  await btn("allowed · Policy.java:13").press("Enter");
  assert.equal(
    await board
      .locator("code[aria-current]")
      .innerText()
      .then((s) => s.includes("active < limit")),
    true,
  );
  await btn("The apparent traffic spike").click();
  await board.getByRole("searchbox").fill("start");
  await wait("4 of 9 events");
  await btn("Browse timed cases ↓").click();
  assert.equal(
    await p.locator("#inv-list").evaluate((e) => e === document.activeElement),
    true,
  );
  assert.equal((await api("engineering")).filter((x) => x.started).length, 0);
  for (const [id, focus, claim, value, topic] of [
    ["decode", "R17", 2, "0", "java:exceptions"],
    ["signal", "P80", 3, "120", "net:timeouts"],
  ]) {
    const endpoint = "engineering/" + id;
    const read = () => api(endpoint + "/initial");
    if (id === "decode")
      await p.locator('a[href="#engineering/decode"]').first().click();
    else await go(endpoint);
    await btn("Begin investigation").waitFor();
    assert.ok(!(await read()).task);
    await btn("Begin investigation").click();
    await btn("Inspect evidence").waitFor();
    const initial = await read();
    assert.equal(initial.task.board, undefined);
    assert.equal(
      initial.clock.deadline - Date.parse(initial.entry.opened),
      900000,
    );
    await label("Initial hypothesis").fill("Synthetic competing causes");
    await btn("Inspect evidence").click();
    await board.waitFor();
    assert.equal(await p.getByRole("timer").count(), 1);
    const inspected = await read();
    assert.equal(inspected.review, undefined);
    assert.equal(inspected.task.hint, undefined);
    assert.equal(inspected.entry.lead, "Synthetic competing causes");
    await btn("Isolate " + focus).click();
    const log = board.locator("li");
    assert.ok((await log.count()) >= 4);
    await board.getByLabel("Severity").selectOption("ERROR");
    await board.getByRole("searchbox").fill("impossible");
    await wait("0 of 9 events");
    await board
      .getByRole("searchbox")
      .fill(id === "decode" ? "illegalstate" : "deadline");
    assert.equal(await log.count(), 1);
    await btn("Clear filters").click();
    assert.equal(await log.count(), 9);
    if (id === "decode") {
      await btn("days · Periods.java:17").click();
      await btn("Cite selected line").click();
      assert.match(
        await label("Supporting evidence").inputValue(),
        /Periods.java:17/,
      );
      await btn("Cite E05").click();
      await btn("Cite E05").click();
      assert.equal(
        (await label("Supporting evidence").inputValue()).split("E05").length,
        2,
      );
      await btn("E03").click();
      await btn("E06").click();
      await wait("E03 → E06 · 4 ms · different requests");
    } else {
      await btn("E04").click();
      await btn("E08").click();
      await wait("E04 → E08 · 120 ms · same request");
      await btn("Cite E08").click();
    }
    await shot(id + "-desk");
    const local = await label("Supporting evidence").inputValue();
    await p.reload();
    assert.equal(await label("Supporting evidence").inputValue(), local);
    assert.equal((await read()).clock.deadline, initial.clock.deadline);
    if (id === "decode") {
      const requests = [];
      p.on("request", (r) => {
        if (r.method() === "POST" && r.url().endsWith(endpoint))
          requests.push(r.postData());
      });
      await p.route(
        "**/api/" + endpoint,
        async (route) => {
          await route.fetch();
          await route.abort();
        },
        { times: 1 },
      );
      await btn("Save draft").click();
      await btn("Retry save").waitFor();
      await p.reload();
      await btn("Retry save").click();
      await wait("Draft saved");
      assert.equal(requests.length, 2);
      assert.equal(requests[0], requests[1]);
      assert.equal((await read()).entry.answer.evidence, local);
    } else {
      await btn("Request hint · assisted").click();
      await wait("Assisted");
    }
    for (const key of [
      "Diagnosis",
      "Proposed correction",
      "Reasoning and alternative",
      "Regression test",
    ])
      await label(key).fill("Synthetic " + key);
    await p
      .locator(".inv-claim button")
      .nth(claim - 1)
      .click();
    await p.getByPlaceholder("Whole number").fill(value);
    await label("Confidence").selectOption("High");
    await label("Outside help").selectOption("On my own");
    await submit();
    await wait("Diagnostic debrief");
    const locked = await read();
    assert.equal(locked.review.matched, true);
    assert.equal(locked.review.assisted, id === "signal");
    assert.equal(
      (await detail(topic)).state,
      id === "signal" ? "Assisted practice" : "Independent match",
    );
    await shot(id + "-review");
    await btn("Schedule changed case · 3 days after submission").click();
    await p.getByText(/Changed case available/).waitFor();
    const _id = "engineering." + id + "@1";
    const row = await coll.findOne({ _id });
    const earlier = (t) => new Date(Date.parse(t) - 4 * 86400000).toISOString();
    for (const key of ["opened", "inspected", "hint", "submitted", "exposed"])
      if (row.lab.initial[key])
        row.lab.initial[key] = earlier(row.lab.initial[key]);
    row.lab.due = earlier(row.lab.due);
    assert.ok(validProgress(row));
    assert.equal(
      (await coll.replaceOne({ _id, revision: row.revision }, row))
        .matchedCount,
      1,
    );
    assert.equal((await detail(topic)).scheduled, 1);
    await go(endpoint + "/return");
    await btn("Begin investigation").click();
    await btn("Inspect evidence").waitFor();
    await label("Initial hypothesis").fill("New synthetic lead");
    await btn("Inspect evidence").click();
    await board.waitFor();
    assert.equal(await label("Supporting evidence").inputValue(), "");
    await btn("Cite E01").click();
    if (id === "signal") {
      await board.getByLabel("Source line").selectOption("27");
      await btn("Cite selected line").click();
      assert.match(
        await label("Supporting evidence").inputValue(),
        /Search.java:27 · logStart/,
      );
    }
    for (const key of [
      "Diagnosis",
      "Proposed correction",
      "Reasoning and alternative",
      "Regression test",
    ])
      await label(key).fill("Return " + key);
    await p.locator(".inv-claim button").nth(1).click();
    await p.getByPlaceholder("Whole number").fill("999");
    await label("Confidence").selectOption("Low");
    await label("Outside help").selectOption("On my own");
    await submit();
    await wait("Recheck the trace");
    const result = await api(endpoint + "/return");
    assert.equal(result.review.repair.length, 2);
    assert.equal((await detail(topic)).scheduled, 0);
    assert.deepEqual((await read()).entry.answer, locked.entry.answer);
    assert.equal((await detail(topic)).state, "Check missed");
    await shot(id + "-return");
    await p
      .getByRole("link", { name: "Review the concept in Theory Studio" })
      .click();
    await wait("At a glance");
    assert.equal(
      new URL(p.url()).hash,
      "#theory/" + topic.split(":")[0] + "/" + topic + "/quick",
    );
    console.log(width, id, "inspection, evidence, debrief and retest passed");
  }
  const data = await api("backup");
  assert.ok(data.features.includes("investigation-v1"));
  assert.equal(data.records.theory.length, 2);
}

export const verifyWork = (ctx) => verifyBackend(ctx, false, true);
export const verifyOperations = (ctx) => verifyBackend(ctx, true);
export async function verifyBackend(
  {
    p,
    btn,
    label,
    shot,
    api,
    go,
    wait,
    submit,
    detail,
    validProgress,
    width,
    coll,
  },
  operations = false,
  work = false,
) {
  await go("engineering?path=investigation");
  if (work) await btn("Code and tickets").click();
  for (const name of work
    ? [
        "Read · Trace a request",
        "Debug · Smallest failing case",
        "Review · A missing tie rule",
        "Tests · Shared fixture",
        "Refactor · Preserve a zero",
        "Git · Read three versions",
        "Ticket · Define done",
      ]
    : operations
      ? [
          "Concurrency · One remaining slot",
          "JVM · The sawtooth",
          "Latency · Parallel branches",
          "Freshness · Local caches",
          "Resilience · Synchronized retries",
          "Release · Compare cohorts",
          "Messaging · Two envelopes",
        ]
      : [
          "REST · Follow a conflict",
          "Spring · A surviving audit",
          "SQL · Missing or unknown",
          "Hibernate · After close",
          "Network · Before connect",
          "Cross-layer · Late success",
        ]) {
    await btn(name).press("Enter");
    await btn("Next step").click();
    await btn("Next step").click();
    await btn("Replay walkthrough").waitFor();
  }
  await shot(
    work ? "work-guides" : operations ? "operations-guides" : "backend-guides",
  );
  for (const [id, topic, target, one, two] of work
    ? [
        ["tracework", "java:method-calls", "java:streams", [2, 960], [1, 1]],
        ["patchwork", "java:types", "java:iteration", [3, 2500], [2, 2]],
        [
          "reviewwork",
          "spring:security-boundary",
          "db:pagination",
          [1, 2],
          [3, 1],
        ],
        ["testwork", "spring:testing", "db:constraints", [2, 0], [1, 2]],
        ["evolve", "hld:apis", "spring:validation", [3, 3], [2, 1]],
        ["integrate", "devops:git", "devops:ci", [1, 1], [2, 10]],
        ["ticket", "hld:requirements", "spring:idempotency", [3, 2], [1, 2]],
      ]
    : operations
      ? [
          ["progress", "os:deadlock", "java:executors", [1, 2], [3, 2]],
          [
            "runtime",
            "java:reachability",
            "os:observability",
            [2, 49152],
            [1, 820],
          ],
          ["tail", "hld:requirements", "hld:overload", [3, 360], [2, 20]],
          ["freshness", "hld:invalidation", "db:replication", [1, 7], [2, 35]],
          ["cascade", "spring:resilience", "hld:reliability", [2, 18], [3, 1]],
          ["canary", "devops:config", "devops:probes", [2, 70], [1, 1]],
          ["delivery", "hld:outbox", "hld:streaming", [3, 0], [2, 21]],
        ]
      : [
          [
            "boundary",
            "spring:security-filters",
            "spring:validation",
            [2, 0],
            [3, 10],
          ],
          ["wiring", "spring:di", "spring:transactions", [1, 2], [3, 8]],
          ["grain", "db:aggregation", "db:query-plan", [2, 21], [1, 49999]],
          [
            "fetching",
            "hibernate:n-plus-one",
            "hibernate:states",
            [2, 13],
            [3, 0],
          ],
          ["transport", "net:tls", "net:tcp", [2, 0], [1, 200]],
          ["checkout", "net:timeouts", "spring:errors", [3, 80], [2, 1]],
        ]) {
    const path = "engineering/" + id;
    for (const stage of ["initial", "return"]) {
      const first = stage === "initial",
        skill = first ? topic : target;
      await go(path + (first ? "" : "/return"));
      await btn("Begin investigation").click();
      await label("Initial hypothesis").fill("Compare boundaries");
      await btn("Inspect evidence").click();
      await btn("Cite E01").click();
      if (work) {
        const fileNames = await p
          .locator(".inv-files button")
          .allTextContents();
        assert.ok(fileNames.length >= 2);
        await btn(fileNames[1]).press("Enter");
        await p.getByLabel("Compare with file").selectOption(fileNames[0]);
        assert.ok(
          (await p.locator(".inv-comparison").innerText()).includes(
            fileNames[0],
          ),
        );
        await btn("Cite selected line").click();
        assert.ok(
          (await label("Supporting evidence").inputValue()).includes(
            fileNames[1] + ":1",
          ),
        );
        await shot(id + "-" + stage + "-comparison");
      }
      const note = await label("Supporting evidence").inputValue();
      await p.reload();
      assert.equal(await label("Supporting evidence").inputValue(), note);
      const current = await api(path + "/" + stage);
      assert.ok(current.task.board.provenance);
      assert.equal(
        await p.locator(".inv-context").textContent(),
        current.task.code,
      );
      assert.equal(current.review, undefined);
      await shot(id + "-" + stage);
      for (const k of [
        "Diagnosis",
        "Proposed correction",
        "Reasoning and alternative",
        "Regression test",
      ])
        await label(k).fill("Synthetic " + k);
      const [claim, n] = first ? one : two;
      await p
        .locator(".inv-claim button")
        .nth(claim - 1)
        .click();
      await p.getByPlaceholder("Whole number").fill(String(n));
      await label("Confidence").selectOption("Medium");
      await label("Outside help").selectOption("On my own");
      await submit();
      await wait("Diagnostic debrief");
      if (work && first) {
        assert.equal(
          await p
            .getByRole("link", { name: "Project Studio artifacts" })
            .getAttribute("href"),
          "#career/projects",
        );
        assert.equal(
          await p
            .getByRole("link", { name: "Machine-coding rehearsal" })
            .getAttribute("href"),
          "#career/interviews",
        );
      }
      assert.equal((await api(path + "/" + stage)).review.matched, true);
      assert.equal(
        (await detail(skill)).state,
        first ? "Independent match" : "Delayed match",
      );
      if (first) {
        await btn("Schedule changed case · 3 days after submission").click();
        await p.getByText(/Changed case available/).waitFor();
        const _id = "engineering." + id + "@1";
        const row = await coll.findOne({ _id });
        const earlier = (t) =>
          new Date(Date.parse(t) - 4 * 86400000).toISOString();
        for (const key of ["opened", "inspected", "submitted", "exposed"])
          row.lab.initial[key] = earlier(row.lab.initial[key]);
        row.lab.due = earlier(row.lab.due);
        assert.ok(validProgress(row));
        assert.equal(
          (await coll.replaceOne({ _id, revision: row.revision }, row))
            .matchedCount,
          1,
        );
        assert.equal((await detail(target)).scheduled, 1);
      }
      await p
        .getByRole("link", { name: "Review the concept in Theory Studio" })
        .click();
      await wait("At a glance");
      assert.equal(
        new URL(p.url()).hash,
        "#theory/" + skill.split(":")[0] + "/" + skill + "/quick",
      );
      console.log(width, id, stage, "verified");
    }
  }
  assert.equal(
    (await api("backup")).records.theory.length,
    work || operations ? 7 : 6,
  );
}

export async function verifyHandoff({
  p,
  btn,
  go,
  api,
  wait,
  label,
  submit,
  detail,
}) {
  await go("engineering?path=investigation");
  await btn("Code and tickets").click();
  assert.equal(await p.locator(".el-grid article h3 a").count(), 7);
  await p.locator('h3 a[href="#engineering/ticket"]').click();
  await btn("Begin investigation").click();
  await label("Initial hypothesis").fill("Check snapshot and batching");
  await btn("Inspect evidence").click();
  await p.getByLabel("Compare with file").selectOption("issue.txt");
  await btn("Swap files").click();
  assert.equal(
    await p.getByLabel("Compare with file").inputValue(),
    "Picker.tsx",
  );
  await btn("Cite selected line").click();
  await btn("Request hint · assisted").click();
  await wait("Assisted");
  for (const name of [
    "Diagnosis",
    "Proposed correction",
    "Reasoning and alternative",
    "Regression test",
  ])
    await label(name).fill("Synthetic " + name);
  await p.locator(".inv-claim button").first().click();
  await p.getByPlaceholder("Whole number").fill("0");
  await label("Confidence").selectOption("Low");
  await label("Outside help").selectOption("On my own");
  await submit();
  const before = await api("engineering/ticket/initial");
  assert.equal(before.review.repair.length, 2);
  assert.equal(before.review.assisted, true);
  await label("Implementation notes").fill("Synthetic unverified local result");
  await btn("Save work record").click();
  await wait("Work record saved");
  await p.getByRole("link", { name: "Project Studio artifacts" }).click();
  await wait("Start a custom project");
  await go("engineering/ticket");
  await p.getByRole("link", { name: "Machine-coding rehearsal" }).click();
  await wait("External coding rehearsal");
  await p.getByLabel("External task").selectOption("spring:idempotency");
  await btn("Start timed machine coding").waitFor();
  await go("engineering/ticket");
  assert.equal(
    await label("Implementation notes").inputValue(),
    "Synthetic unverified local result",
  );
  assert.deepEqual(
    (await api("engineering/ticket/initial")).entry,
    before.entry,
  );
  const history = await detail("hld:requirements");
  assert.ok(history.events.some((e) => e.kind === "Learner report"));
  assert.ok(
    !JSON.stringify(history).includes("Synthetic unverified local result"),
  );
  assert.ok(!history.events.some((e) => e.kind === "Independent match"));
}
