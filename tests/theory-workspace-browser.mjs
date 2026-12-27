import { destination } from "./fixtures/context-navigation.mjs";
import { checkDevopsPaths, checkEveryConcept } from "./theory-devops-browser.mjs";
import { checkDesignPaths } from "./theory-design-browser.mjs";
import { checkSpringPath } from "./theory-spring-browser.mjs";
import { checkSystemsPaths } from "./theory-systems-browser.mjs";
import { checkDatabasePath } from "./theory-database-browser.mjs";
import { checkJavaVisualPath } from "./java-visual-path-browser.mjs";
import {checkHybrid} from "./hybrid-curriculum-browser.mjs";
import {checkFilm} from "./theory-film-browser.mjs";
import {checkIndexes} from "./theory-indexes-browser.mjs";
import {checkHeapEpisode} from "./theory-heap-browser.mjs";
import {checkVisualRecall} from "./theory-visual-browser.mjs";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  DSA_DEMO: "",
  LOGIN_USERNAME: "theory-test",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  const desktop = await browser.newContext({
    viewport: { width: 1360, height: 900 },
    colorScheme: "light",
  });
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const path = process.env.THEORY_SCREENSHOTS;
  if (path) await mkdir(path, { recursive: true });
  const errors = [];
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  async function login(p) {
    await p.getByLabel("Username").fill("theory-test");
    await p.getByLabel("Password", { exact: true }).fill(password);
    await p.locator(".auth-form button").click();
  }
  async function open(p, start) {
    await p.goto(base + start);
    await login(p);
  }
  async function check(p, region, name) {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.DSA_AXE_PATH) {
      await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
      assert.deepEqual(
        await p.evaluate(
          async (region) =>
            (await window.axe.run(region)).violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target,n.failureSummary]),
            ]),
          region,
        ),
        [],
      );
    }
    if (path && name) {
      await p.locator(region).scrollIntoViewIfNeeded();
      await p.screenshot({
        path: path + "/" + name + ".png",
        animations: "disabled",
      });
    }
  }
  const first = await desktop.newPage();
  const second = await mobile.newPage();
  for (const p of [first, second]) {
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => errors.push(e.message));
  }
  const springDesign = process.argv.includes("--spring-design-only");
  const architecture = process.argv.includes("--architecture-only");
  const frontend = process.argv.includes("--frontend-only");
  const affectedOnly = process.argv.includes("--affected-only");
  if (frontend || architecture || springDesign || process.argv.includes("--systems-only")) {
    for (const [page,subject,id] of (frontend ? [[first,"frontend","forms"],[second,"frontend","forms"]] : architecture ? [[first,"hld","requirements"],[second,"devops","git"]] : springDesign ? [[first,"spring","boot"],[second,"lld","requirements"]] : [[first,"os","processes"],[second,"net","layers"]])) {
      await open(page,"/#theory/"+subject);
      await button(page,"Trace lab").click();
      assert.equal(page.url(),base+"/#theory/"+subject+"/"+subject+":"+id+"/trace");
      await page.reload();
      await page.locator(".trace-scene").waitFor();
      await button(page,"Try unseen case").click();
      await page.locator(".pilot-lab textarea").waitFor();
      await page.reload();
      assert.equal(await page.locator(".pilot-lab textarea").inputValue(),"");
      await button(page,"Visual overview").click();
      assert.equal(page.url(),base+"/#theory/"+subject+"/"+subject+":"+id);
    }
    if (frontend) {
      await first.goto(base+"/#theory");
      await first.getByRole("link",{name:"Continue Frontend Engineering",exact:true}).click();
      await first.getByRole("heading",{name:"Semantic HTML and forms",exact:true}).waitFor();
      await first.getByRole("link",{name:"Investigate the loan form",exact:true}).click();
      await first.getByRole("heading",{name:"The second Enter key",exact:true}).waitFor();
      await first.goto(base+"/#theory/curriculum");
      await first.getByLabel("Curriculum subject").selectOption("frontend");
      await first.getByText(/24 objectives found/).waitFor();
      await first.getByRole("searchbox").fill("hydration");
      await first.getByText("1 objective found",{exact:true}).waitFor();
      await checkEveryConcept(first,base,button);
    } else if (architecture) {
      await checkDesignPaths({first,second,base,button});
      await checkDevopsPaths({first,second,base,button});
      if(!affectedOnly)await checkEveryConcept(first,base,button);
    } else if (springDesign) {
      await checkSpringPath({first,second,base,button});
      await checkDesignPaths({first,second,base,button});
    } else await checkSystemsPaths({first,second,base,button});
    assert.deepEqual(errors,[]);
  } else {
  const requests = [];
  first.on("request", (r) => requests.push(r.url()));
  await open(first, "/");
  await first
    .getByRole("heading", { name: "Today", exact: true })
    .waitFor();
  assert.ok(
    !requests.some((url) =>
      /WorkspaceStudio-|\/api\/theory|Journey-|LastTicket-|IndexEpisode-/.test(url),
    ),
  );
  await destination(first, "Theory", "Theory Studio");
  const catalog = first.getByRole("region", { name: /Finding One/ });
  await catalog
    .getByRole("button", { name: "Start The Last Ticket" })
    .waitFor();
  assert.ok(!requests.some((url) => /Journey-|LastTicket-|IndexEpisode-|Revision-/.test(url)));
  await catalog.getByLabel("Subject").selectOption("Networking");
  assert.equal(
    await catalog.getByRole("heading", { name: "The Last Ticket" }).count(),
    0,
  );
  await catalog.getByLabel("Subject").selectOption("All subjects");
  await check(first, ".theory-catalog", "catalog-desktop");
  await button(first, "Start The Last Ticket").focus();
  await first.keyboard.press("Enter");
  await first.getByRole("button", { name: /Trace the requests/ }).click();
  await button(first, "Read 2").click();
  assert.equal(
    await first.getByText(/second can overwrite the first/).count(),
    0,
  );
  await first.getByRole("radio", { name: "Both callers" }).check();
  const writeReply = first.waitForResponse(
    (res) =>
      res.request().method() === "PUT" && res.url().includes("/api/theory/"),
  );
  await button(first, "Check prediction").click();
  assert.equal((await writeReply).status(), 200);
  await first.getByText(/Prediction matched/).waitFor();
  assert.ok(!requests.some((url) => /Journey-/.test(url)));
  await first.getByRole("button", { name: /Recall/ }).click();
  await first
    .getByRole("textbox", { name: /Two workers/ })
    .fill("The winner must commit before confirming.");
  await button(first, "Mark episode complete").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  await check(first, ".theory-player-field", "ticket-desktop");
  await button(first, "All episodes").click();

  await open(second, "/#theory");
  await button(second, "Resume episode").click();
  assert.equal(
    await second.getByRole("textbox", { name: /Two workers/ }).inputValue(),
    "The winner must commit before confirming.",
  );
  await second.getByRole("button", { name: /The race/ }).click();
  await button(second, "Read 2").click();
  await second.getByText(/Prediction matched/).waitFor();
  await button(second, "Save progress").click();
  await second.getByText("Progress saved.", { exact: true }).waitFor();

  await button(first, "Resume episode").click();
  await first
    .getByRole("textbox", { name: /Two workers/ })
    .fill("This draft is newer on this device.");
  await button(first, "Save progress").click();
  await button(first, "Compare saved progress").click();
  await first.getByText("Saved version loaded.", { exact: false }).waitFor();
  await button(first, "Keep my edits").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  const beforeReset = await first.evaluate(
    async () => (await (await fetch("/api/theory")).json()).records[0],
  );
  await button(first, "Reset bookmark").click();
  await button(first, "Confirm reset").click();
  await first.getByText("Progress saved.", { exact: true }).waitFor();
  const afterReset = await first.evaluate(
    async () => (await (await fetch("/api/theory")).json()).records[0],
  );
  assert.equal(afterReset.position, null);
  assert.deepEqual(afterReset.predictions, beforeReset.predictions);
  assert.deepEqual(afterReset.recall, beforeReset.recall);
  assert.equal(afterReset.completedAt, beforeReset.completedAt);
  await button(first, "All episodes").click();

  await second.reload();
  assert.ok(second.url().endsWith("#theory/last-ticket"));
  await button(second, "All episodes").click();
  await button(second, "Start The Journey of a Click").click();
  await second.getByRole("button", { name: /Press Enter/ }).click();
  await second.getByLabel("Scenario").selectOption("warm");
  await button(second, "DNS").click();
  await second.getByRole("radio", { name: "A new DNS referral chain" }).check();
  let operation, actual;
  await second.route(
    "**/api/theory/**",
    async (route) => {
      if (route.request().method() !== "PUT") {
        await route.continue();
        return;
      }
      operation = route.request().postDataJSON().operation;
      actual = await (await route.fetch()).json();
      await route.abort();
    },
    { times: 1 },
  );
  await button(second, "Check prediction").click();
  await button(second, "Retry saved draft").waitFor();
  assert.equal(
    await second.getByText(/The cached address saves the lookup/).count(),
    0,
  );
  const retry = second.waitForRequest(
    (r) => r.method() === "PUT" && r.url().includes("/api/theory/"),
  );
  await button(second, "Retry saved draft").click();
  assert.equal((await retry).postDataJSON().operation, operation);
  await second.getByText(/Prediction matched/).waitFor();
  const saved = await second.evaluate(async () =>
    (await (await fetch("/api/theory")).json()).records.find((row) =>
      row._id.includes("journey"),
    ),
  );
  assert.deepEqual(actual.record, saved);
  await button(second, "Connect").click();
  await button(second, "Step forward").click();
  assert.equal(await second.locator("animateMotion").count(), 0);
  await check(second, ".theory-session", "network-mobile-dark");
  await button(second, "Render").click();
  await second.getByRole("button", { name: /Try independent recall/ }).click();
  const recall = second.getByRole("textbox", {
    name: /Reconstruct the cold path/,
  });
  await recall.fill("Recovered from the same private draft.");
  await mobile.setOffline(true);
  await button(second, "Save progress").click();
  await button(second, "Retry saved draft").waitFor();
  await mobile.setOffline(false);
  await mobile.clearCookies();
  await button(second, "Retry saved draft").click();
  await second.getByLabel("Username").waitFor();
  await login(second);
  assert.ok(second.url().endsWith("#theory/journey"));
  assert.equal(
    await recall.inputValue(),
    "Recovered from the same private draft.",
  );
  await button(second, "Retry saved draft").click();
  await second.getByText("Progress saved.", { exact: true }).waitFor();
  await second
    .getByRole("button", { name: "Review reference answers" })
    .click();
  await second.getByText(/Inspect certificate deployment/).waitFor();
  await button(second, "All episodes").click();
  await check(second, ".theory-catalog", "catalog-mobile-dark");
  await first.reload();
  await first.getByRole("button", { name: "Resume episode" }).waitFor();
  await first.getByLabel("Workspace actions").click();
  await button(first, "Sign out").click();
  await login(first);
  await button(first, "Resume episode").click();
  assert.equal(
    await first
      .getByRole("textbox", { name: /Reconstruct the cold path/ })
      .inputValue(),
    "Recovered from the same private draft.",
  );
  await first.getByRole("button", { name: "Review reference answers" }).click();
  await first.getByText(/Inspect certificate deployment/).waitFor();
  await checkVisualRecall({first,second,mobile,base,button,login});
  await checkHeapEpisode({first,second,mobile,base,button,login});
  await checkFilm({first,second,base,button});
  await checkIndexes({first,second,mobile,base,button,login});
  await checkHybrid({first,second,base,button});
  await checkJavaVisualPath({ first, second, base, button });
  await checkDatabasePath({ first, second, base, button });
  await checkSystemsPaths({ first, second, base, button });
  await checkSpringPath({ first, second, base, button });
  await checkDesignPaths({ first, second, base, button });
  await checkDevopsPaths({ first, second, base, button });
  await checkEveryConcept(first, base, button);
  assert.deepEqual(errors, []);
  console.log(
    "Authenticated theory workflows passed on desktop light and mobile dark, including stale merge, interrupted save, expiry and isolated draft recovery.",
  );
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
