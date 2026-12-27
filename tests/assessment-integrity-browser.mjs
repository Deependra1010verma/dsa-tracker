import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  LOGIN_USERNAME: "journey-browser",
  LOGIN_PASSWORD: password,
  MONGODB_URI: "",
  PREVIEW_MONGODB_URI: "",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  DOTENV_CONFIG_PATH: "/dev/null",
});
const { default: app } = await import("../dist/api/index.js");
const { applyProgress, memoryTheory } = await import("../dist/api/theory/progress.js");
const { revisedCase } = await import("../dist/api/theory/reassessment.js");
const { caseVersion } = await import("../dist/api/theory/assessmentPolicy.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
const { journey } = await import("../dist/api/learning/catalog.js");
const topic=process.env.ASSESSMENT_TOPIC??"java:types";
const route="#learn/topic/"+topic;
const edition=journey.topics.get(topic)?.edition;
assert.ok(edition,topic);
const day = 86400000;
const now = Date.now();
const draft = (prediction, mechanism, assisted) => ({
  prediction,
  mechanism,
  assisted,
  before: 1,
  explanation: "Synthetic assessment browser check.",
});
const save = (row, stage, first, at) =>
  applyProgress(
    edition,
    row,
    {
      operation: randomUUID(),
      expected: row?.revision ?? null,
      change: { transfer: { stage, caseVersion: caseVersion(edition, stage), first } },
    },
    new Date(at),
  );
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [1366, 390]) {
    const first = save(null, "initial", draft(0, 0, true), now - 10 * day);
    const second = save(first, "repair", draft(0, 0, true), now - 9 * day);
    const third = save(second, "delayed", draft(0, 0, true), now - 2 * day);
    assert.ok(third);
    memoryTheory.set(edition, third);
    const p = await browser.newPage({ viewport: { width, height: 880 }, isMobile: width === 390 });
    await p.goto(base + route + "/overview");
    await p.getByLabel("Username").fill("journey-browser");
    await p.getByLabel("Password", { exact: true }).fill(password);
    await p.locator(".auth-form button").click();
    const fresh = p.getByRole("link", { name: "Fresh reassessment", exact: true }).first();
    await fresh.waitFor();
    if (process.env.ASSESSMENT_SHOTS) {
      await mkdir(process.env.ASSESSMENT_SHOTS, { recursive: true });
      await p.screenshot({
        path: process.env.ASSESSMENT_SHOTS + "/recovery-" + width + ".png",
        fullPage: true,
        animations: "disabled",
      });
    }
    await fresh.click();
    await p.getByRole("heading", { name: /Fresh reassessment/ }).waitFor();
    await p.reload();
    await p.getByRole("heading", { name: /Fresh reassessment/ }).waitFor();
    const url = base + "api/theory/" + edition;
    const open = await (await p.request.get(url + "/transfer/reassessment")).json();
    assert.equal(open.caseVersion, 2);
    assert.equal(open.review, undefined);
    const [a, b] = revisedCase(edition, "reassessment").key;
    assert.ok(
      (
        await p.request.put(url, {
          data: {
            operation: randomUUID(),
            expected: open.revision,
            change: { transfer: { stage: "reassessment", caseVersion: 2, first: draft(a, b, false) } },
          },
        })
      ).ok(),
    );
    assert.equal((await p.request.get(url + "/transfer/retention")).status(), 404);
    await p.goto(base + "#practice?id=" + encodeURIComponent(edition + "/reassessment"));
    await p.locator(".hub-current").waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.close();
  }
  console.log("Desktop and mobile reassessment, reload, signed-in history and retention gate passed.");
} finally {
  memoryTheory.clear();
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
