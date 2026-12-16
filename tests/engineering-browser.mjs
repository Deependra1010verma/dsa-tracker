import { destination } from "./fixtures/context-navigation.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const username = "tutor-fixture",
  password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  LOGIN_USERNAME: username,
  LOGIN_PASSWORD: password,
});
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import mongoose from "mongoose";
const port = process.env.DSA_TEST_MONGO_PORT;
assert.match(port ?? "", /^\d{1,5}$/);
const name = "engineering_" + randomUUID().replaceAll("-", "");
process.env.MONGODB_URI = "mongodb://127.0.0.1:" + port + "/" + name;
const { default: app } = await import("../dist/api/index.js");
const { validProgress } = await import("../dist/api/theory/contract.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const profile = await mkdtemp(join(tmpdir(), "engineering-"));
const width = Number(process.argv[2] || 390);
const output = process.env.DSA_LAB_SHOTS;
const errors = [];
let browser, p;
const btn = (name) => p.getByRole("button", { name, exact: true });
const label = (name) =>
  [
    "Learning path",
    "Session context",
    "Available time",
    "Confidence",
    "Outside help",
  ].includes(name)
    ? p.getByRole("combobox", { name, exact: true })
    : name === "Password"
      ? p.getByLabel(name, { exact: true })
      : p.getByRole("textbox", { name, exact: true });
const wait = (text) => p.getByText(text, { exact: true }).first().waitFor();
const go = (hash) => p.goto(base + "/#" + hash);
async function login() {
  const field = label("Username");
  await field.fill(username);
  await label("Password").fill(password);
  await p.locator(".auth-form button").click();
}
async function launch(hash) {
  browser = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    viewport: { width, height: width === 390 ? 844 : 900 },
    hasTouch: width === 390,
    isMobile: width === 390,
    colorScheme: width === 390 ? "dark" : "light",
    reducedMotion: "reduce",
  });
  p = browser.pages()[0];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await go(hash);
  await label("Username").or(p.locator(".elab")).first().waitFor();
  if (await label("Username").isVisible()) await login();
  await p.locator(".elab h2").waitFor();
  assert.ok(
    await p.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  );
}
async function api(path, body) {
  const resp = await p.request.fetch(base + "/api/" + path, {
    method: body ? "POST" : "GET",
    data: body,
    headers: { origin: base },
  });
  assert.equal(resp.status(), 200, path + " " + resp.status());
  return resp.json();
}
async function shot(title) {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    title + " overflow",
  );
  if (process.env.DSA_AXE_PATH) {
    if (!(await p.evaluate(() => !!window.axe)))
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
    const results = await p.evaluate(async () =>
      (await window.axe.run(".elab")).violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
    );
    assert.deepEqual(
      results,
      [],
      title + " axe " + JSON.stringify(results).slice(0, 900),
    );
  }
  if (output) {
    await mkdir(output, { recursive: true });
    await p.evaluate(() => window.scrollTo(0, 0));
    if (width === 1366) {
      if (title === "library")
        await p.screenshot({ path: join(output, "workspace-1366.png") });
      await p
        .locator(".elab")
        .screenshot({ path: join(output, title + "-" + width + ".png") });
    } else
      await p.screenshot({
        fullPage: true,
        path: join(output, title + "-" + width + ".png"),
      });
  }
}
async function open(id, second = false) {
  await go("engineering/" + id + (second ? "/return" : ""));
  await btn("Begin investigation").click();
  await btn("Inspect evidence").click();
  await wait("Reconstruct the failure");
}
async function fill([first, second], diagnosis, evidence, change, trade, test) {
  for (const [k, v] of Object.entries({
    "Initial hypothesis": diagnosis,
    Diagnosis: diagnosis,
    "Supporting evidence": evidence,
    "Proposed correction": change,
    "Reasoning and alternative": trade,
    "Regression test": test,
  }))
    await label(k).fill(v);
  for (const [n, v] of [first, second].entries())
    await p.getByPlaceholder("Whole number").nth(n).fill(String(v));
  await label("Confidence").selectOption("Medium");
  await label("Outside help").selectOption("On my own");
}
const submit = async () => {
  await btn("Lock first response & compare").click();
  await wait("Mechanism");
};
const detail = async (id) => (await api("knowledge?id=" + id)).detail;
try {
  if(process.argv.includes("--mock")||process.argv.includes("--mock-return")){
    await launch("engineering");
    assert.equal(mongoose.connection.name,name);
    const fixture=await import("./fixtures/mock.mjs");
    const verifyMock=process.argv.includes("--mock-return")?fixture.verifyMockReturn:fixture.verifyMock;
    await verifyMock({p,btn,label,shot,api,wait,submit,go,validProgress,coll:mongoose.connection.collection("theoryprogress")});
    assert.deepEqual(errors,[]);
    console.log(width,"mock passed",browser.browser().version());
  }else if(process.argv.includes("--handoff")||process.argv.includes("--investigate")||process.argv.includes("--backend")||process.argv.includes("--operations")||process.argv.includes("--work")){
    const fixture=await import("./fixtures/investigations.mjs");
    const verifyInvestigations=process.argv.includes("--handoff")?fixture.verifyHandoff:process.argv.includes("--work")?fixture.verifyWork:process.argv.includes("--operations")?fixture.verifyOperations:process.argv.includes("--backend")?fixture.verifyBackend:fixture.verifyInvestigations;
    await launch("engineering");
    assert.equal(mongoose.connection.name,name);
    await verifyInvestigations({p,btn,label,shot,api,go,wait,submit,detail,validProgress,width,coll:mongoose.connection.collection("theoryprogress")});
    assert.deepEqual(errors,[]);
    console.log(width,"investigations passed",browser.browser().version());
  }else{
  await launch("engineering");
  assert.equal(mongoose.connection.name, name);
  await destination(p, "Practice", "Engineering Lab");
  await shot("library");
  await label("Learning path").selectOption("Database performance");
  assert.equal(await p.locator(".el-grid article").count(), 1);
  await p
    .getByRole("link", { name: "The growing circulation report" })
    .press("Enter");
  await btn("Begin investigation").click();
  await label("Initial hypothesis").fill("One query for each collection");
  await btn("Save draft").click();
  await wait("Draft saved");
  await p.reload();
  await btn("Inspect evidence").waitFor();
  assert.equal(
    await label("Initial hypothesis").inputValue(),
    "One query for each collection",
  );
  await btn("Inspect evidence").click();
  await wait("Reconstruct the failure");
  await shot("trace");
  await go("tutor");
  await label("Available time").selectOption("5");
  await label("Session context").selectOption("engineering");
  await p
    .locator(".tutor-next")
    .getByText(/Trace one failure in/)
    .waitFor();
  await p
    .locator(".tutor-next")
    .getByText(/Est. 5 min/)
    .waitFor();
  console.log(width, "E five-minute trace and unfinished activity");
  await go("engineering/report");
  await wait("Reconstruct the failure");
  await fill(
    [101, 13],
    "Opening each collection triggers another read",
    "One repeated SELECT per branch",
    "Project grouped counts",
    "Left join keeps empty branches. Fetch join transfers extra rows.",
    "Check empty and populated branches in fresh sessions.",
  );
  await p.route(
    "**/api/engineering/report",
    async (route) => {
      const r = await route.fetch();
      assert.ok(r.ok());
      await route.abort("failed");
    },
    { times: 1 },
  );
  await btn("Lock first response & compare").click();
  await btn("Retry save").click();
  await wait("Both predictions matched");
  await p
    .getByRole("combobox", { name: "Branches, one loan each" })
    .selectOption("2");
  await wait("101 SELECTs");
  await shot("review");
  await p.getByRole("link", { name: "Inspect concept evidence" }).click();
  await p
    .locator(".km-evidence")
    .getByText("Independent match", { exact: true })
    .first()
    .waitFor();
  assert.equal((await detail("db:joins")).count, 0);
  console.log(width, "A D diagnosis, dropped-response replay, scoped evidence");
  await open("access");
  await fill(
    [403, 2],
    "Identity alone cannot grant access to this resource",
    "Green read a Blue loan and the log captured the object",
    "Require the authenticated member in the query and remove payload logging",
    "A policy guard must cover every read route",
    "Read the same ID under both identities, compare foreign and absent responses",
  );
  await submit();
  await wait("Recheck the trace");
  await btn("Schedule changed case · 3 days after submission").click();
  await p.getByText(/Changed case available/).waitFor();
  assert.equal((await detail("spring:security-boundary")).scheduled, 1);
  await shot("access");
  console.log(
    width,
    "B reviewed missing ownership check, wrong denial contract recorded",
  );
  // Simulate elapsed time only on the generated disposable record, keeping assessment data intact.
  assert.equal(mongoose.connection.name, name);
  const coll = mongoose.connection.collection("theoryprogress");
  const row = await coll.findOne({ _id: "engineering.access@1" });
  const shift = (t) => new Date(Date.parse(t) - 4 * 86400000).toISOString();
  for (const k of ["opened", "inspected", "submitted", "exposed"])
    row.lab.initial[k] = shift(row.lab.initial[k]);
  row.updatedAt = shift(row.updatedAt);
  row.lab.due = shift(row.lab.due);
  assert.ok(validProgress(row));
  assert.equal(
    (await coll.replaceOne({ _id: row._id, revision: row.revision }, row))
      .matchedCount,
    1,
  );
  await go("revision");
  await p.getByRole("link", { name: "Engineering returns" }).click();
  await p
    .getByRole("link", { name: "A reader sees another member’s loan" })
    .click();
  await btn("Begin investigation").click();
  await btn("Inspect evidence").click();
  await wait("Reconstruct the failure");
  await fill(
    [7, 3],
    "The aggregate is unscoped",
    "The count uses only open",
    "Share the authorized predicate",
    "A cursor can avoid totals if clients permit",
    "Add foreign loans and assert an unchanged count",
  );
  await submit();
  const after = await detail("spring:security-boundary");
  assert.equal(after.scheduled, 0);
  assert.equal(after.state, "Delayed match");
  assert.ok(after.events.some((e) => e.kind === "Mismatch"));
  await shot("return");
  console.log(width, "F distinct delayed case, one reminder removed");
  await open("merge");
  await fill(
    [576, 48],
    "The merge converts units twice",
    "Caller and normalizer both multiply by 24",
    "Convert once",
    "Typed durations avoid mixing units",
    "Run the public contract against merged code",
  );
  await submit();
  await wait("Implement outside CareerOS");
  await p.getByText("Starter and verification instructions").click();
  // Only the fixed, authored Git/Java fixture runs in this separate maintainer process.
  const result = execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/verify-engineering.ts"],
    { encoding: "utf8" },
  );
  assert.match(result, /repaired 24\/48/);
  await label("Implementation notes").fill(
    "Ran the isolated local Java 21 renewal fixture.",
  );
  await label("Test results").fill(result.trim());
  await label("Engineering decision").fill(
    "The caller consumes hours. The normalizer owns conversion.",
  );
  await label("Interview rehearsal").fill(
    "I would audit historic expiry dates separately.",
  );
  await btn("Save work record").click();
  await wait("Work record saved");
  await p.reload();
  await wait("Implement outside CareerOS");
  assert.equal(await label("Test results").inputValue(), result.trim());
  assert.ok(
    (await detail("devops:git")).events.some(
      (e) => e.kind === "Learner report",
    ),
  );
  await shot("external");
  await p.getByRole("link", { name: "Interview practice" }).click();
  await btn("Start this question").waitFor();
  assert.ok(p.url().endsWith("/devops:git"));
  console.log(
    width,
    "C external Java and Git fixture executed, record remains a report",
  );
  for (const [id, numbers, reasons] of [
    [
      "rollback",
      [2, 3],
      [
        "A normal callback commits",
        "False and verify pass after UPDATE",
        "Mark rollback only",
        "Throw outside or use an outbox with a changed contract",
        "Read stock after transaction exit",
      ],
    ],
    [
      "counter",
      [1, 2],
      [
        "Split read and write",
        "Both read zero",
        "Use atomic increment",
        "Lock for multiple invariants",
        "Synchronize reads then join",
      ],
    ],
    [
      "client",
      [2, 1],
      [
        "Retry changes key",
        "K1 then K2",
        "Retain a command snapshot",
        "Receipt lookup needs authoritative state",
        "Lose a committed reply and retry with Enter",
      ],
    ],
  ]) {
    await open(id);
    await fill(numbers, ...reasons);
    await shot(id + "-trace");
    await submit();
    await shot(id + "-review");
    await p.getByText("Starter and verification instructions").click();
    if (id === "client") {
      await label("Implementation notes").fill(
        "Check retry identity separately from editable input",
      );
      await p.reload();
      await wait("Implement outside CareerOS");
      assert.equal(
        await label("Implementation notes").inputValue(),
        "Check retry identity separately from editable input",
      );
      await btn("Save work record").click();
      await wait("Work record saved");
    }
    console.log(width, id, "trace, alternative review and external brief");
  }
  await go("engineering?path=production");
  await p.getByRole("heading", { name: "Production engineering" }).waitFor();
  assert.equal(await p.locator(".el-grid article").count(), 4);
  await shot("production");
  await p.getByRole("link", { name: "Green image, empty desk" }).press("Enter");
  await btn("Begin investigation").click();
  await btn("Inspect evidence").click();
  await wait("Reconstruct the failure");
  await label("Initial hypothesis").fill("Compare runtime settings");
  await btn("Save draft").click();
  await wait("Draft saved");
  await go("tutor");
  await label("Available time").selectOption("5");
  await label("Session context").selectOption("engineering");
  await p
    .locator(".tutor-next")
    .getByText(/Green image, empty desk/)
    .waitFor();
  await p
    .locator(".tutor-next")
    .getByText(/Est. 5 min/)
    .waitFor();
  await go("engineering/dock");
  await wait("Reconstruct the failure");
  assert.equal(
    await label("Initial hypothesis").inputValue(),
    "Compare runtime settings",
  );
  await fill(
    [2, 1],
    "Three failure boundaries",
    "A exits, B loops back, C lacks hours",
    "Validate settings and schema",
    "Do not restart for DB outage",
    "Smoke test the contract after admission",
  );
  await shot("dock");
  await submit();
  await btn("3 · C · old schema").click();
  await wait("500 · missing column");
  await p.getByRole("link", { name: "Inspect concept evidence" }).click();
  await p
    .locator(".km-evidence")
    .getByText("Independent match", { exact: true })
    .first()
    .waitFor();
  await p
    .getByRole("link", { name: "Investigate · Green image, empty desk" })
    .click();
  await wait("Mechanism");
  console.log(
    width,
    "23 A D G delivery inspection, five-minute resume and concept link",
  );
  await open("rollout");
  await fill(
    [3, 1],
    "Old version expects whole days",
    "L2 is fractional",
    "Keep hours reader and stop writes",
    "Dual-write representable durations or delay rollout",
    "Test both readers before promotion",
  );
  await submit();
  await btn("P2 · Expanded").click();
  await wait("Can revert code");
  await btn("P3 · First write").click();
  await wait("Stop incompatible writes");
  await shot("rollout");
  await p.getByText("Starter and verification instructions").click();
  const release = execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/verify-release.ts"],
    { encoding: "utf8" },
  ).trim();
  assert.match(release, /Bridge preserved 24\/48 and gated 36/);
  await label("Test results").fill(release);
  await label("Engineering decision").fill(
    "Retain mixed reads until retirement. Gate 36 hours.",
  );
  await btn("Save work record").click();
  await wait("Work record saved");
  await p.reload();
  await wait("Implement outside CareerOS");
  assert.equal(await label("Test results").inputValue(), release);
  console.log(
    width,
    "23 E F compatibility timeline and separate Git reproduction",
  );
  await open("surge");
  await fill(
    [120, 60],
    "Both layers retry",
    "Q4 repeats six times",
    "One bounded owner",
    "Shed load if saturated",
    "Test exact fit with a virtual clock",
  );
  await submit();
  await wait("Recheck the trace");
  await btn("3 · 429 ms").click();
  await wait("40 calls");
  await btn("4 · 430 ms").click();
  await wait("60 calls");
  await p.getByText(/Practice after feedback/).click();
  const practice = p.locator(".el-practice");
  await practice.locator("input").first().fill("120");
  await practice.locator("input").last().fill("40");
  await practice.locator("select").selectOption("High");
  await btn("Save guided retry").click();
  await p.getByText(/Practice after feedback · 1 saved/).waitFor();
  const result23 = await api("engineering/surge/initial");
  assert.equal(result23.entry.answer.second, "60");
  assert.equal(result23.entry.answer.confidence, "Medium");
  assert.equal(result23.entry.practice[0].response.confidence, "High");
  assert.equal((await detail("net:timeouts")).state, "Check missed");
  await shot("surge");
  console.log(width, "23 C bounded retry and separate confidence");
  await open("relay");
  await fill(
    [3, 1],
    "The relay republishes the same event",
    "D1 redelivered and D2 shares E9",
    "Claim per subscriber",
    "Wait for replica or query owner",
    "Lose confirm and crash after commit",
  );
  await submit();
  await btn("t3 · Worker crash").click();
  await wait("v8 / v7");
  await shot("relay");
  await btn("t7 · Caught up").click();
  await wait("v8 / v8");
  await btn("2 · Between steps").click();
  await wait("No redelivery → 0 credits");
  await btn("Schedule changed case · 3 days after submission").click();
  await p.getByText(/Changed case available/).waitFor();
  assert.equal((await detail("hld:streaming")).scheduled, 1);
  const event = await coll.findOne({ _id: "engineering.relay@1" });
  assert.equal(mongoose.connection.name, name);
  for (const k of ["opened", "inspected", "submitted", "exposed"])
    event.lab.initial[k] = shift(event.lab.initial[k]);
  event.updatedAt = shift(event.updatedAt);
  event.lab.due = shift(event.lab.due);
  assert.ok(validProgress(event));
  assert.equal(
    (await coll.replaceOne({ _id: event._id, revision: event.revision }, event))
      .matchedCount,
    1,
  );
  await go("engineering?resume=due");
  await p.getByRole("link", { name: "One loan, two publications" }).click();
  await btn("Begin investigation").click();
  await btn("Inspect evidence").click();
  await wait("Reconstruct the failure");
  await fill(
    [5, 6],
    "New ID can be older",
    "E5 follows E6",
    "Update only if newer",
    "Buffer gaps for deltas",
    "Reverse order and quarantine invalid payload",
  );
  await submit();
  await wait("Both predictions matched");
  assert.equal((await detail("hld:streaming")).scheduled, 0);
  assert.equal((await detail("hld:streaming")).state, "Delayed match");
  await shot("snapshot");
  console.log(
    width,
    "23 B H lag, acknowledgement order and unfamiliar snapshot assessment",
  );
  await open("replay");
  await btn("Request hint · assisted").click();
  await wait("Assisted");
  const other = await browser.newPage();
  other.setDefaultTimeout(10000);
  await other.goto(base + "/#engineering/replay");
  await other
    .getByRole("textbox", { name: "Initial hypothesis" })
    .fill("Competing draft");
  await label("Initial hypothesis").fill("Compare both commits");
  await btn("Save draft").click();
  await wait("Draft saved");
  await other.getByRole("button", { name: "Save draft" }).click();
  await other.getByRole("button", { name: "Reload saved work" }).click();
  await other.getByText("Another save arrived first").waitFor();
  await other.getByText("Compare drafts").click();
  await other
    .getByText(/Competing draft/)
    .first()
    .waitFor();
  await other.getByRole("button", { name: "Use saved work" }).click();
  assert.equal(
    await other
      .getByRole("textbox", { name: "Initial hypothesis" })
      .inputValue(),
    "Compare both commits",
  );
  await other.close();
  console.log(width, "G stale-tab draft rejected and compared");
  await label("Supporting evidence").fill("R17 and R18 committed");
  await browser.close();
  await launch("engineering/replay");
  assert.equal(
    await label("Initial hypothesis").inputValue(),
    "Compare both commits",
  );
  assert.equal(
    await label("Supporting evidence").inputValue(),
    "R17 and R18 committed",
  );
  await browser.clearCookies();
  await btn("Save draft").click();
  await login();
  await btn("Retry save").click();
  await wait("Draft saved");
  assert.equal(
    (await api("engineering/replay/initial")).entry.answer.evidence,
    "R17 and R18 committed",
  );
  const backup = await api("backup");
  assert.ok(backup.features.includes("engineering-lab-v1"));
  assert.equal(mongoose.connection.name, name);
  assert.equal(
    (
      await coll.deleteMany({
        _id: {
          $in: [
            "engineering.dock@1",
            "engineering.rollout@1",
            "engineering.relay@1",
            "engineering.surge@1",
            "engineering.client@1",
            "engineering.counter@1",
            "engineering.rollback@1",
            "engineering.access@1",
            "engineering.merge@1",
            "engineering.replay@1",
            "engineering.report@1",
          ],
        },
      })
    ).deletedCount,
    11,
  );
  const { token } = await api("backup/preview", { backup });
  await api("backup/apply", { backup, token });
  assert.deepEqual((await api("backup")).records, backup.records);
  assert.deepEqual(await detail("spring:security-boundary"), after);
  await p.reload();
  await wait("Assisted");
  assert.equal(
    await label("Supporting evidence").inputValue(),
    "R17 and R18 committed",
  );
  assert.deepEqual(errors, []);
  console.log(
    width,
    "G restart, local draft, expired login, retry, full v5 Mongo restore, no page errors",
    browser.browser().version(),
  );
  }
} catch (e) {
  console.error(
    p && !p.isClosed()
      ? [
          new URL(p.url()).hash,
          errors,
          (await p.locator("body").innerText()).slice(-480),
        ]
      : errors,
  );
  throw e;
} finally {
  await browser?.close();
  server.close();
  await mongoose.disconnect();
  await rm(profile, { recursive: true, force: true });
}
